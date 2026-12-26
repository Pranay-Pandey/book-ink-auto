#!/usr/bin/env python3
"""Find real archival pictures (public domain / CC0 only) for an episode and prepare them for Remotion.

Usage: python scripts/fetch_images.py episodes/epNN/episode.json
Out:   public/assets/img/S01.jpg (+ S01_bg.jpg) ... and public/assets/img/manifest.json  (read by build_audio.py)
       episodes/epNN/images.json  (which file went to which shot, source URL, licence, author; reused on re-render)

Sources: Wikipedia article images + Wikimedia Commons search (free, no key). Gemini (text, the same free key)
matches pictures to shots and rejects irrelevant or graphic ones. Shots without a good picture keep the cartoon.

This step is OPTIONAL by design: any error, timeout or empty result just means "no pictures" and the episode
renders with the classic cartoon visuals. It always exits 0.
Env: IMAGES=0 to skip, IMAGES_BUDGET seconds (default 120), GEMINI_API_KEY.
"""
from __future__ import annotations

import html
import io
import json
import os
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from episode_lib import ROOT, sanitize_episode  # noqa: E402

OUT = ROOT / "public" / "assets" / "img"
UA = "book-shorts-renderer/1.0 (automated, low volume; python-urllib)"
BUDGET = float(os.environ.get("IMAGES_BUDGET", "240"))
T0 = time.monotonic()
GEMINI_API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
# Lite models first: picking is easy, they answer in seconds and use a separate quota from the episode writer.
PICK_MODELS = [m.strip() for m in os.environ.get("GEMINI_PICK_MODELS", "gemini-flash-lite-latest,gemini-3.1-flash-lite,gemini-flash-latest").split(",") if m.strip()]

# Only licences that need no attribution and allow any reuse/modification.
FREE_LIC = re.compile(r"^(public domain|pd\b|pd-|cc0|cc-zero|no restrictions)", re.I)
SKIP_TITLE = re.compile(
    r"flag|logo|icon|coat[ _]of[ _]arms|emblem|seal[ _.]|signature|medal|ribbon|symbol|question[ _]book|commons-logo|wiki|"
    r"locator|location[ _]map|blank|button|stub|disambig|padlock|shackle|portal|template|barnstar|audio|speaker|"
    r"chart|graph|diagram|table|reserves|statistics|map[ _]of",
    re.I,
)

# Hard safety filter on file title + description (the Gemini picker is told the same, but never trusted alone).
GRAPHIC = re.compile(
    r"massacre|slaughter|execut|hang(ed|ing)\b|gallows|lynch|behead|decapitat|corpse|dead\b|death of|bodies|killing|killed|"
    r"murder|atrocit|tortur|mutilat|blood|\bgore\b|wounded|dying|skull|skeleton|from the guns|blown from|cannibal|nude|naked|"
    r"\bsex\b|brothel|suicide|victim|starv|attacked by|fugitive|captiv",
    re.I,
)


def left() -> float:
    return BUDGET - (time.monotonic() - T0)


def log(*a) -> None:
    print("[images]", *a, flush=True)


def http_json(url: str, *, data: bytes | None = None, headers: dict | None = None, timeout: float = 20) -> dict:
    req = urllib.request.Request(url, data=data, headers={"User-Agent": UA, **(headers or {})})
    with urllib.request.urlopen(req, timeout=max(3, min(timeout, left()))) as r:
        return json.loads(r.read())


def mw(host: str, params: dict) -> dict:
    p = {"action": "query", "format": "json", "formatversion": "2", "maxlag": "5", **params}
    return http_json(f"https://{host}/w/api.php?" + urllib.parse.urlencode(p))


INFO = dict(prop="imageinfo", iiprop="url|size|mime|extmetadata", iiurlwidth=1280,
            iiextmetadatafilter="LicenseShortName|License|AttributionRequired|Artist|ImageDescription|ObjectName|DateTimeOriginal")


def plain(s: str, n: int) -> str:
    s = re.sub(r"<[^>]+>", " ", html.unescape(s or ""))
    return re.sub(r"\s+", " ", s).strip()[:n]


def candidate(page: dict) -> dict | None:
    title = page.get("title", "")
    ii = (page.get("imageinfo") or [None])[0]
    if not ii or SKIP_TITLE.search(title):
        return None
    if ii.get("mime") not in ("image/jpeg", "image/png", "image/tiff", "image/webp"):
        return None
    w, h = int(ii.get("width") or 0), int(ii.get("height") or 0)
    if min(w, h) < 480 or not (0.35 <= w / max(h, 1) <= 2.8):
        return None
    md = {k: (v or {}).get("value", "") for k, v in (ii.get("extmetadata") or {}).items()}
    lic = plain(str(md.get("LicenseShortName", "")), 60)
    lic2 = plain(str(md.get("License", "")), 60)
    if not (FREE_LIC.match(lic) or FREE_LIC.match(lic2)) or str(md.get("AttributionRequired", "")).lower() == "true":
        return None
    desc = plain(str(md.get("ImageDescription", "")) or str(md.get("ObjectName", "")), 220)
    if GRAPHIC.search(title) or GRAPHIC.search(desc):
        return None
    return {
        "title": title,
        "w": w,
        "h": h,
        "url": ii.get("thumburl") or ii.get("url"),
        "page": ii.get("descriptionurl", ""),
        "license": lic or lic2,
        "artist": plain(str(md.get("Artist", "")), 120),
        "desc": desc,
        "date": plain(str(md.get("DateTimeOriginal", "")), 40),
    }


def gather(ep: dict, topic: str) -> list[dict]:
    seen: dict[str, dict] = {}

    def add(data: dict) -> None:
        for pg in (data.get("query") or {}).get("pages") or []:
            c = candidate(pg)
            if c and c["title"] not in seen:
                seen[c["title"]] = c

    short = re.sub(r"\s+", " ", re.sub(r"[()\"]", " ", topic.split(":")[0])).strip()[:90]
    slug_q = ep.get("slug", "").replace("-", " ")
    titles = [t for t in (ep.get("wiki") or []) if t][:3]
    for q in ([] if titles else [x for x in dict.fromkeys([short, slug_q]) if x]):
        try:
            res = mw("en.wikipedia.org", {"list": "search", "srsearch": q, "srlimit": 2})
            titles = [r["title"] for r in res.get("query", {}).get("search", [])]
        except Exception as e:  # noqa: BLE001
            log("wikipedia search failed:", e)
        if titles:
            break
    for t in titles:
        if left() < 30:
            break
        try:
            add(mw("en.wikipedia.org", {"generator": "images", "titles": t, "gimlimit": 50, **INFO}))
        except Exception as e:  # noqa: BLE001
            log(f"article {t!r} failed:", e)
    queries = titles[:2] + [s["image"] for s in ep["shots"] if s.get("image")][:6]
    if short:
        queries.append(short)
    for q in queries:
        if left() < 30 or len(seen) >= 40:
            break
        try:
            add(mw("commons.wikimedia.org", {"generator": "search", "gsrsearch": f"{q} filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 6, **INFO}))
        except Exception as e:  # noqa: BLE001
            log(f"commons search {q!r} failed:", e)
    log(f"{len(seen)} free-licence candidates from {len(titles)} article(s) + {len(queries)} search(es)")
    return list(seen.values())[:36]


def gemini_pick(ep: dict, topic: str, cands: list[dict]) -> dict[str, int]:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key or not cands:
        return {}
    shots = "\n".join(f"{s['id']}: " + " ".join(c["caption"] for c in s["clauses"]) for s in ep["shots"])
    lst = "\n".join(
        f"c{i}: {c['title'][5:]} | {c['desc'][:160]} | {c['date']} | {'portrait' if c['h'] > c['w'] else 'landscape'}"
        for i, c in enumerate(cands)
    )
    prompt = f"""You are the picture editor of a book/skill explainer short video. Topic: {topic or ep['title']}

SHOTS (narration of each shot):
{shots}

CANDIDATE PICTURES (public-domain archival files from Wikipedia/Wikimedia Commons):
{lst}

Assign at most one picture to each shot. Rules:
- Only assign a picture that clearly shows this shot's actual subject: the same event, person, place, object or era/region.
  If unsure, use null. A shot without a picture is fine (it gets an illustration instead).
- NEVER pick: graphic violence, corpses, executions, gore, nudity, or anything distressing; flags, logos, maps of
  unrelated places, modern unrelated photos, plain text documents.
- Maps are OK only if the shot is about where/geography. Portraits are great for shots about that person.
- Each picture at most twice in the whole video; prefer variety. Shot S01 (the hook) should get the strongest picture.
Return ONLY JSON like {{"S01": "c3", "S02": null, ...}} with every shot id."""
    body = json.dumps({"contents": [{"role": "user", "parts": [{"text": prompt}]}],
                       "generationConfig": {"temperature": 0.2, "responseMimeType": "application/json"}}).encode()
    for model in PICK_MODELS:
        if left() < 25:
            break
        try:
            d = http_json(GEMINI_API.format(model=model), data=body, headers={"Content-Type": "application/json", "x-goog-api-key": key}, timeout=60)
            text = "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"])
            raw = json.loads(re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M))
            ids = {s["id"] for s in ep["shots"]}
            out, uses = {}, {}
            for sid, cv in raw.items():
                m = re.fullmatch(r"c(\d+)", str(cv or "").strip())
                if sid in ids and m and int(m.group(1)) < len(cands):
                    i = int(m.group(1))
                    if uses.get(i, 0) < 2:
                        out[sid] = i
                        uses[i] = uses.get(i, 0) + 1
            log(f"{model} picked pictures for {len(out)}/{len(ids)} shots")
            return out
        except urllib.error.HTTPError as e:
            log(f"picker {model}: HTTP {e.code}")
        except Exception as e:  # noqa: BLE001
            log(f"picker {model}: {type(e).__name__} {e}")
    return {}


def download(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=max(3, min(30, left()))) as r:
                data = r.read(25_000_000)
            break
        except urllib.error.HTTPError as e:
            # upload.wikimedia.org rate-limits bursts: back off politely, then give up on this one picture.
            if e.code in (429, 503) and attempt < 2 and left() > 15:
                time.sleep(min(10, float(e.headers.get("Retry-After") or 0) or 4 * (attempt + 1)))
                continue
            raise
    if len(data) < 5000:
        raise ValueError("file too small")
    time.sleep(0.5)
    return data


LINK_WORDS = {"after", "von", "van", "de", "da", "del", "der", "di", "du", "la", "le", "and", "&", "y"}


def label(c: dict) -> str:
    """Small museum-style caption under the print, e.g. 'Carl Schütz · 1788'. Empty if nothing reliable."""
    artist = re.sub(r"\s*\(.*?\)", "", c.get("artist", "")).strip(" .,")
    words = artist.split()
    # Only something that looks like a person's name ("Carl Schütz after J. Petrich"); the Artist field is often junk.
    name_like = 1 <= len(words) <= 6 and all(w[:1].isupper() or w.lower() in LINK_WORDS for w in words) and words[0][:1].isupper()
    if not name_like or len(artist) > 36 or re.search(r"unknown|anonym|not stated|author|http|wikimedia|user|museum|library|archive", artist, re.I):
        artist = ""
    m = re.search(r"\b(1[0-9]{3})\b", c.get("date", ""))
    return " · ".join(x for x in (artist, m.group(1) if m else "") if x)


def prepare(data: bytes, sid: str) -> dict:
    """Validate + grade the picture so every source looks like one series (warm, slightly faded print)."""
    from PIL import Image, ImageEnhance, ImageFilter, ImageOps

    im = Image.open(io.BytesIO(data))
    im.load()
    im = ImageOps.exif_transpose(im).convert("RGB")
    im.thumbnail((2000, 2000), Image.LANCZOS)
    w, h = im.size
    g = ImageEnhance.Color(im).enhance(0.72)
    g = ImageOps.autocontrast(g, cutoff=0.6)
    g = ImageEnhance.Contrast(g).enhance(1.06)
    warm = Image.new("RGB", g.size, (196, 150, 92))
    g = Image.blend(g, warm, 0.10)
    g.save(OUT / f"{sid}.jpg", quality=88, optimize=True)
    bg = ImageOps.fit(g, (216, 384), Image.LANCZOS).filter(ImageFilter.GaussianBlur(9))
    bg = ImageEnhance.Brightness(bg).enhance(0.55).resize((540, 960), Image.BILINEAR)
    bg.save(OUT / f"{sid}_bg.jpg", quality=82)
    # Full-bleed only for tall pictures with enough pixels; everything else is a framed print over its own blur.
    layout = "full" if (w / h <= 0.8 and h >= 1150) else "card"
    return {"src": f"assets/img/{sid}.jpg", "bg": f"assets/img/{sid}_bg.jpg", "w": w, "h": h, "layout": layout}


AI_STYLE = (
    "vintage Indian historical oil and ink-wash painting, museum archival illustration, "
    "dramatic cinematic lighting, rich painterly textures, vertical composition, no text, no watermark, no frame"
)


def gemini_scene_prompts(ep: dict, topic: str, missing_sids: list[str]) -> dict[str, str]:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key or not missing_sids:
        return {}
    by_id = {s["id"]: s for s in ep["shots"]}
    lines = []
    for sid in missing_sids:
        s = by_id[sid]
        nar = " ".join(c["caption"] for c in s["clauses"])
        bd = (s.get("backdrop") or {}).get("kind", "")
        hint = s.get("image") or ""
        lines.append(f"{sid}: backdrop={bd} | hint={hint} | narration={nar}")
    prompt = f"""Write a short, vivid English painting description (12-18 words each) for an illustrator.
Topic: {topic or ep['title']}
Shots:
{chr(10).join(lines)}

Rules:
- Describe a concrete, visual scene that illustrates the idea: people, workplaces, objects or a clear visual metaphor.
- No text, no captions, no modern UI, no gore or violence.
Return ONLY JSON mapping each shot id to its English scene description."""
    body = json.dumps({"contents": [{"role": "user", "parts": [{"text": prompt}]}],
                       "generationConfig": {"temperature": 0.4, "responseMimeType": "application/json"}}).encode()
    for model in PICK_MODELS:
        if left() < 25:
            break
        try:
            d = http_json(GEMINI_API.format(model=model), data=body, headers={"Content-Type": "application/json", "x-goog-api-key": key}, timeout=45)
            text = "".join(p.get("text", "") for p in d["candidates"][0]["content"]["parts"])
            raw = json.loads(re.sub(r"^```(?:json)?|```$", "", text.strip(), flags=re.M))
            if isinstance(raw, dict):
                return {k: str(v).strip() for k, v in raw.items() if k in by_id and v}
        except Exception as e:  # noqa: BLE001
            log(f"scene-prompt {model}: {type(e).__name__} {e}")
    return {}


def generate_gemini_image(scene_desc: str) -> bytes | None:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        return None
    full = f"{scene_desc}, {AI_STYLE}"
    body = json.dumps({
        "contents": [{"role": "user", "parts": [{"text": full}]}],
        "generationConfig": {"responseModalities": ["IMAGE"]},
    }).encode()
    try:
        d = http_json(
            GEMINI_API.format(model="gemini-2.0-flash-exp-image-generation"),
            data=body,
            headers={"Content-Type": "application/json", "x-goog-api-key": key},
            timeout=45,
        )
        for part in d.get("candidates", [{}])[0].get("content", {}).get("parts", []):
            inline = part.get("inlineData") or part.get("inline_data")
            if inline and inline.get("data"):
                import base64
                return base64.b64decode(inline["data"])
    except Exception as e:  # noqa: BLE001
        log(f"gemini-image skipped: {type(e).__name__} {e}")
    return None


def generate_ai_image(scene_desc: str, seed: int) -> bytes:
    full = f"{scene_desc}, {AI_STYLE}"
    url = f"https://image.pollinations.ai/prompt/{urllib.parse.quote(full)}?width=768&height=1280&nologo=true&seed={seed}"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=max(5, min(35, left()))) as r:
        data = r.read(15_000_000)
    if len(data) < 10_000:
        raise ValueError("generated image too small")
    return data


def commons_fallback_candidates(queries: list[str]) -> list[dict]:
    found: list[dict] = []
    seen_t: set[str] = set()
    for q in queries:
        if left() < 12 or len(found) >= 12:
            break
        try:
            data = mw("commons.wikimedia.org", {"generator": "search", "gsrsearch": f"{q} filetype:bitmap", "gsrnamespace": 6, "gsrlimit": 6, **INFO})
            for pg in (data.get("query") or {}).get("pages") or []:
                c = candidate(pg)
                if c and c["title"] not in seen_t:
                    seen_t.add(c["title"])
                    found.append(c)
        except Exception as e:  # noqa: BLE001
            log(f"commons fallback {q!r} failed:", e)
    return found


def run(ep_json: Path) -> None:
    ep, _ = sanitize_episode(json.loads(ep_json.read_text()))
    topic_f = ep_json.parent / "topic.txt"
    topic = topic_f.read_text().strip() if topic_f.exists() else ""
    record = ep_json.parent / "images.json"
    picks: dict[str, dict] = {}
    if record.exists():
        try:
            prev = json.loads(record.read_text())
            picks = {k: v for k, v in (prev.get("shots") or {}).items() if isinstance(v, dict) and v.get("url")}
            log(f"re-using {len(picks)} picks from {record.name}")
        except Exception:  # noqa: BLE001
            picks = {}
    else:
        cands = gather(ep, topic)
        chosen = gemini_pick(ep, topic, cands)
        picks = {sid: cands[i] for sid, i in chosen.items()}

    shots_out: dict[str, dict] = {}
    cache: dict[str, bytes] = {}
    for sid in sorted(picks):
        if left() < 5:
            log("time budget used up; remaining shots stay cartoon")
            break
        c = picks[sid]
        try:
            if c["url"] not in cache:
                t = time.monotonic()
                cache[c["url"]] = download(c["url"])
                log(f"{sid}: {len(cache[c['url']]) // 1024} KB in {time.monotonic() - t:.1f}s")
            shots_out[sid] = {**prepare(cache[c["url"]], sid), "label": label(c)}
        except Exception as e:  # noqa: BLE001
            log(f"{sid}: skipped ({type(e).__name__}: {e})")
    if not record.exists():
        picks = {k: v for k, v in picks.items() if k in shots_out}

    missing = [s for s in ep["shots"] if s["id"] not in shots_out]
    if missing and left() > 15 and os.environ.get("AI_IMAGES", "1") != "0":
        ai_prompts = gemini_scene_prompts(ep, topic, [s["id"] for s in missing])
        slug_hint = ep.get("slug", "").replace("-", " ")
        pollinations_ok = True
        still_missing = []
        for i, s in enumerate(missing):
            if left() < 12:
                still_missing.extend(missing[i:])
                break
            sid = s["id"]
            bd = (s.get("backdrop") or {}).get("kind", "historical scene")
            desc = ai_prompts.get(sid) or s.get("image") or f"{slug_hint} {bd} in historical India"
            data = generate_gemini_image(desc)
            if not data and pollinations_ok:
                try:
                    t = time.monotonic()
                    data = generate_ai_image(desc, seed=ep["number"] * 100 + i + 1)
                    log(f"{sid} (illustrated): {len(data) // 1024} KB in {time.monotonic() - t:.1f}s")
                except urllib.error.HTTPError as e:
                    log(f"{sid} (illustrated): HTTP {e.code}")
                    if e.code == 402:
                        pollinations_ok = False
                except Exception as e:  # noqa: BLE001
                    log(f"{sid} (illustrated): skipped ({type(e).__name__}: {e})")
            if data:
                try:
                    shots_out[sid] = {**prepare(data, sid), "label": ""}
                except Exception as e:  # noqa: BLE001
                    log(f"{sid} (prepare): skipped ({e})")
                    still_missing.append(s)
            else:
                still_missing.append(s)

        # Last-resort free fallback: Wikimedia Commons search for topic/wiki/shot hints, then reuse archival picks
        if still_missing and left() > 12:
            used_urls = {c["url"] for c in picks.values()}
            wiki_hints = [t for t in (ep.get("wiki") or []) if t][:2]
            fb_queries = list(dict.fromkeys(
                [s["image"] for s in still_missing if s.get("image")]
                + wiki_hints
                + [slug_hint]
            ))
            fb_cands = [c for c in commons_fallback_candidates(fb_queries) if c["url"] not in used_urls]
            pool = fb_cands + list(picks.values())
            for idx_m, s in enumerate(still_missing):
                if not pool or left() < 8:
                    break
                c = pool[idx_m % len(pool)]
                sid = s["id"]
                try:
                    if c["url"] not in cache:
                        cache[c["url"]] = download(c["url"])
                    shots_out[sid] = {**prepare(cache[c["url"]], sid), "label": label(c)}
                    log(f"{sid} (commons fallback): {c['title'][5:45]}")
                except Exception as e:  # noqa: BLE001
                    log(f"{sid} (commons fallback): skipped ({e})")

    (OUT / "manifest.json").write_text(json.dumps({"number": ep["number"], "slug": ep["slug"], "shots": shots_out}, indent=1))
    if not record.exists() and picks:
        record.write_text(json.dumps({"note": "Archival pictures used (all public domain / CC0, from Wikimedia).",
                                      "shots": {k: picks[k] for k in sorted(picks)}}, ensure_ascii=False, indent=1) + "\n")
    log(f"done: {len(shots_out)}/{len(ep['shots'])} shots get archival/illustrated pictures ({time.monotonic() - T0:.1f}s)")


def main() -> None:
    if os.environ.get("IMAGES", "1") == "0":
        OUT.mkdir(parents=True, exist_ok=True)
        (OUT / "manifest.json").write_text("{}")
        log("disabled (IMAGES=0)")
        return
    shutil.rmtree(OUT, ignore_errors=True)
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "manifest.json").write_text("{}")
    try:
        run(Path(sys.argv[1]).resolve())
    except Exception as e:  # noqa: BLE001  never break the daily run
        log(f"failed ({type(e).__name__}: {e}); episode will use cartoon visuals")
        (OUT / "manifest.json").write_text("{}")


if __name__ == "__main__":
    main()
