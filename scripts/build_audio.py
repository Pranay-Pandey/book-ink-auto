#!/usr/bin/env python3
"""episode.json -> Kokoro narration + music bed + SFX (public/assets/audio.wav) and src/generated/episode.ts.

Usage: python scripts/build_audio.py episodes/ep07/episode.json
Env:   KOKORO_DIR (default ./models/kokoro), VOICE (am_fenrir), PACE (1.0)
"""
from __future__ import annotations

import base64
import hashlib
import json
import math
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from episode_lib import ROOT, sanitize_episode  # noqa: E402

FPS = 30
SR = 48000
SPF = SR // FPS
VOICE = os.environ.get("VOICE", "am_fenrir")
PACE = float(os.environ.get("PACE", "1.0"))
SARVAM_VOICE = os.environ.get("SARVAM_VOICE", "shubh_enhi_ads")
SARVAM_PACE = float(os.environ.get("SARVAM_PACE", "1.05"))
SARVAM_TEMP = float(os.environ.get("SARVAM_TEMP", "0.55"))
SARVAM_MODEL = "bulbul:v4-flash"
KOKORO_DIR = Path(os.environ.get("KOKORO_DIR", ROOT / "models" / "kokoro"))

_K = None


def kokoro():
    global _K
    if _K is None:
        from kokoro_onnx import Kokoro
        _K = Kokoro(str(KOKORO_DIR / "kokoro-v1.0.onnx"), str(KOKORO_DIR / "voices-v1.0.bin"))
    return _K


class _SarvamError(Exception):
    pass


def synth_sarvam(text: str, cache: Path, key: str) -> Path:
    sig = hashlib.sha1(json.dumps({"m": SARVAM_MODEL, "l": "en-IN", "s": SARVAM_VOICE, "p": SARVAM_PACE, "temp": SARVAM_TEMP, "t": text}).encode()).hexdigest()[:12]
    out = cache / f"sarvam_{SARVAM_VOICE}_{sig}.wav"
    if out.exists() and out.stat().st_size > 4000:
        return out
    payload = json.dumps({
        "text": text, "target_language_code": "en-IN", "speaker": SARVAM_VOICE, "model": SARVAM_MODEL,
        "speech_sample_rate": SR, "pace": SARVAM_PACE, "temperature": SARVAM_TEMP, "enable_preprocessing": True,
    }).encode()
    req = urllib.request.Request("https://api.sarvam.ai/text-to-speech", data=payload,
                                 headers={"Content-Type": "application/json", "api-subscription-key": key})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                data = json.loads(r.read())
            out.write_bytes(base64.b64decode(data["audios"][0]))
            return out
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:300]
            if e.code in (429, 500, 502, 503) and attempt < 3:
                time.sleep(10 * (attempt + 1))
                continue
            raise _SarvamError(f"Sarvam HTTP {e.code}: {msg}") from e
        except urllib.error.URLError as e:
            if attempt < 3:
                time.sleep(10)
                continue
            raise _SarvamError(f"Sarvam network error: {e}") from e
    raise _SarvamError("Sarvam failed")


def synth(text: str, cache: Path) -> Path:
    cache.mkdir(parents=True, exist_ok=True)
    sarvam_key = os.environ.get("SARVAM_API_KEY", "").strip()
    if sarvam_key:
        try:
            return synth_sarvam(text, cache, sarvam_key)
        except _SarvamError as e:
            print(f"[audio] {e}; falling back to Kokoro", file=sys.stderr, flush=True)
    import soundfile as sf
    sig = hashlib.sha1(json.dumps({"m": "kokoro-v1.0", "s": VOICE, "p": PACE, "t": text}).encode()).hexdigest()[:12]
    out = cache / f"{VOICE}_{sig}.wav"
    if out.exists() and out.stat().st_size > 4000:
        return out
    samples, k_sr = kokoro().create(text, voice=VOICE, speed=PACE, lang="en-us")
    sf.write(str(out), samples, k_sr)
    return out


def polish(path: Path) -> np.ndarray:
    af = (
        "silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,"
        "areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.04,areverse,"
        "highpass=f=75,equalizer=f=160:t=q:w=1.1:g=1.2,equalizer=f=320:t=q:w=1.4:g=-1.0,"
        "equalizer=f=2700:t=q:w=1.4:g=0.9,equalizer=f=6500:t=q:w=1.3:g=-1.6,"
        "acompressor=threshold=-19dB:ratio=2.3:attack=8:release=140:makeup=1.3"
    )
    raw = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(path), "-af", af, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    v = np.frombuffer(raw, dtype=np.float32).copy()
    active = v[np.abs(v) > 0.015]
    rms = float(np.sqrt(np.mean(active**2))) if len(active) else 0.0
    if rms > 1e-6:
        v *= 0.155 / rms
    pk = float(np.max(np.abs(v))) if len(v) else 0.0
    if pk > 0.85:
        v = np.tanh(v / 0.85) * 0.85
    fade = min(int(0.012 * SR), len(v) // 4)
    if fade > 0:
        v[:fade] *= np.linspace(0, 1, fade, dtype=np.float32)
        v[-fade:] *= np.linspace(1, 0, fade, dtype=np.float32)
    return v


def drum() -> np.ndarray:
    t = np.arange(int(0.24 * SR), dtype=np.float32) / SR
    freq = 56.0 + 78.0 * np.exp(-t * 32.0)
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 14.0)
    click = np.sin(2 * np.pi * 195.0 * t) * np.exp(-t * 48.0) * 0.28
    return ((body + click) * 0.34).astype(np.float32)


def boom() -> np.ndarray:
    t = np.arange(int(0.6 * SR), dtype=np.float32) / SR
    f = 160.0 * np.exp(-12.0 * t) + 38.0
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-6.0 * t) * 0.5
    noise = np.random.default_rng(7).normal(0, 1, len(t)).astype(np.float32)
    noise = np.convolve(noise, np.ones(30, dtype=np.float32) / 30, mode="same") * np.exp(-9.0 * t) * 0.5
    return (body + noise).astype(np.float32)


def bed(n: int, seed: int) -> np.ndarray:
    rng = np.random.default_rng(seed)
    t = np.arange(n, dtype=np.float32) / SR
    noise = rng.normal(0, 1, n).astype(np.float32)
    b = np.convolve(noise, np.ones(46, dtype=np.float32) / 46.0, mode="same")
    roots = [98.0, 110.0, 87.3, 103.8]
    beat = t % 0.545
    bass_f = np.array(roots)[((t // 2.18).astype(int)) % 4]
    bass = np.sin(2 * np.pi * bass_f * t) * np.exp(-beat * 8.5) * 0.036
    pluck_t = t % 1.09
    pluck = np.sin(2 * np.pi * bass_f * 4 * t) * np.exp(-pluck_t * 11) * 0.012
    swell = 0.72 + 0.28 * np.sin(2 * np.pi * 0.21 * t)
    left = b * 0.038 * swell + bass + pluck
    right = np.roll(b, 1450) * 0.038 * swell + bass + pluck
    return np.stack([left, right], axis=1).astype(np.float32)


def chunk(text: str, start: int, frames: int) -> list[dict]:
    words = text.split()
    if not words:
        return []
    groups, i = [], 0
    while i < len(words):
        rem = len(words) - i
        if rem <= 4:
            take = rem
        elif rem == 5:
            take = 3
        else:
            take = 3
            if words[i + 1].endswith((",", "—", ".", "!", "?", ";", ":")):
                take = 2
            elif len(words[i + 2]) <= 2 and len(" ".join(words[i : i + 4])) <= 22:
                take = 4
        groups.append(" ".join(words[i : i + take]))
        i += take

    def weight(g: str) -> int:
        e = re.sub(r"[$0-9,.%]+", lambda m: "x" * max(8, len(m.group(0)) * 3), g)
        return max(len(e) + 4 * sum(e.count(p) for p in ",.!?"), 4)

    ws = [weight(g) for g in groups]
    tot = sum(ws)
    spans, cur, acc = [], start, 0
    for k, (g, w) in enumerate(zip(groups, ws)):
        acc += w
        end = start + max(frames, 1) if k == len(groups) - 1 else start + max(round(frames * acc / tot), cur - start + 4)
        end = max(end, cur + 4)
        spans.append({"text": g, "from": cur, "to": end})
        cur = end
    return spans


def load_images(ep: dict) -> dict:
    """Archival pictures from scripts/fetch_images.py. Anything missing/stale/broken -> {} (cartoon visuals)."""
    try:
        man = json.loads((ROOT / "public" / "assets" / "img" / "manifest.json").read_text())
        if man.get("number") != ep["number"] or man.get("slug") != ep["slug"]:
            return {}
        ids = {s["id"] for s in ep["shots"]}
        out = {}
        for sid, im in (man.get("shots") or {}).items():
            if sid in ids and all((ROOT / "public" / im[k]).is_file() for k in ("src", "bg")) and im.get("layout") in ("card", "full"):
                out[sid] = {"src": im["src"], "bg": im["bg"], "w": int(im["w"]), "h": int(im["h"]), "layout": im["layout"], "label": str(im.get("label") or "")[:48]}
        return out
    except Exception:  # noqa: BLE001
        return {}


def main() -> None:
    src = Path(sys.argv[1]).resolve()
    ep, warns = sanitize_episode(json.loads(src.read_text()))
    for w in warns:
        print("WARN", w)
    cache = ROOT / "voice_cache"

    cur = 0
    timeline, voice, cuts, booms = [], [], [2], []
    for idx, sh in enumerate(ep["shots"]):
        if idx > 0:
            cuts.append(cur)
        s0 = cur + (3 if idx == 0 else 5)
        c = s0
        subs, starts = [], []
        for cl in sh["clauses"]:
            v = polish(synth(cl["spoken"], cache))
            n = max(12, math.ceil(len(v) / SPF))
            starts.append(c)
            voice.append((c * SPF, v))
            subs.extend(chunk(cl["caption"], c, n))
            c += n + round(cl["gap"] * FPS)
        end = c + max(4, round(sh["pauseAfter"] * FPS))
        timeline.append({"id": sh["id"], "from": cur, "to": end, "speechFrom": s0, "speechTo": c, "clauseStarts": starts, "subs": subs})
        for e in sh["effects"]:
            if e["kind"] == "explosion":
                base = starts[e["clause"]] if "clause" in e else cur
                booms.append(base + round(e.get("at", 0.3) * (end - base)))
        cur = end

    total = cur + 18
    ns = total * SPF
    mix = bed(ns, ep["number"] or 1)
    vb = np.zeros(ns, dtype=np.float32)
    fx = np.zeros(ns, dtype=np.float32)
    for s, v in voice:
        e = min(s + len(v), ns)
        vb[s:e] += v[: e - s]
    d = drum()
    for f in cuts:
        s = f * SPF
        e = min(s + len(d), ns)
        fx[s:e] += d[: e - s] * 0.88
    b = boom()
    for f in booms:
        s = f * SPF
        e = min(s + len(b), ns)
        fx[s:e] += b[: e - s]
    win = int(0.08 * SR)
    smooth = np.convolve(np.abs(vb), np.ones(win, dtype=np.float32) / win, mode="same")
    duck = np.clip(1.0 - smooth * 2.2, 0.34, 1.0).astype(np.float32)
    for ch in (0, 1):
        mix[:, ch] = mix[:, ch] * duck + vb * 1.05 + fx

    out_wav = ROOT / "public" / "assets" / "audio.wav"
    out_wav.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "alimiter=limit=0.89:attack=5:release=80:level=disabled", "-c:a", "pcm_s16le", str(out_wav)],
        input=mix.astype(np.float32).tobytes(),
        check=True,
    )
    images = load_images(ep)
    gen = ROOT / "src" / "generated" / "episode.ts"
    gen.parent.mkdir(parents=True, exist_ok=True)
    gen.write_text(
        "// GENERATED by scripts/build_audio.py — do not edit.\n"
        "import type {EpisodeSpec, ShotImage, TimedShot} from '../lib/types';\n"
        f"export const TOTAL_FRAMES = {total};\n"
        f"export const EPISODE: EpisodeSpec = {json.dumps(ep, ensure_ascii=False, indent=1)};\n"
        f"export const TIMELINE: TimedShot[] = {json.dumps(timeline, ensure_ascii=False)};\n"
        f"export const IMAGES: Record<string, ShotImage> = {json.dumps(images)};\n",
        encoding="utf-8",
    )
    (src.parent / "episode.clean.json").write_text(json.dumps(ep, ensure_ascii=False, indent=2))
    print(f"images: {len(images)}/{len(ep['shots'])} shots use archival pictures")
    print(f"audio OK -> {total} frames ({total / FPS:.2f}s), {len(ep['shots'])} shots, {len(warns)} warnings")


if __name__ == "__main__":
    main()
