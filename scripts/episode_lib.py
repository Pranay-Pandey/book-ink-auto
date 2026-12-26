"""Shared helpers: catalog, episode validation/sanitising, paths."""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CATALOG = json.loads((ROOT / "scripts" / "catalog.json").read_text())


class EpisodeError(ValueError):
    pass


def _pick(v, allowed, default):
    return v if v in allowed else default


def _num(v, lo, hi, default):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return default
    return max(lo, min(hi, f))


def _anim(v, lo, hi, default):
    if isinstance(v, list):
        out = [_num(x, lo, hi, default) for x in v[:3]]
        return out if out else default
    return _num(v, lo, hi, default)


def _x(v):
    if isinstance(v, str):
        return _pick(v, CATALOG["slots"], "center")
    return _anim(v, -300, 1380, 540)


def _clean_text(s: str, limit: int) -> str:
    s = re.sub(r"\s+", " ", str(s or "")).strip()
    return s[:limit]


def _placed(d: dict, warn: list, where: str) -> dict:
    out = {}
    if "x" in d:
        out["x"] = _x(d["x"])
    out["depth"] = _pick(d.get("depth"), CATALOG["depths"], d.get("_defdepth", "front"))
    if "size" in d:
        out["size"] = _num(d["size"], 0.3, 2.2, 1.0)
    if "lift" in d:
        out["lift"] = _anim(d["lift"], 0, 1400, 0)
    if "enter" in d:
        out["enter"] = _pick(d["enter"], CATALOG["enters"], "pop")
    for k in ("clause", "until"):
        if k in d:
            try:
                out[k] = int(d[k])
            except (TypeError, ValueError):
                warn.append(f"{where}: bad {k}")
    if d.get("flip"):
        out["flip"] = True
    return out


def sanitize_stage(sh: dict, warn: list, where: str) -> dict:
    out = {}
    bd = sh.get("backdrop") or {}
    out["backdrop"] = {
        "kind": _pick(bd.get("kind"), CATALOG["backdrops"], "city"),
        "mode": _pick(bd.get("mode"), CATALOG["backdrop_modes"], "day"),
    }
    if bd.get("kind") not in CATALOG["backdrops"]:
        warn.append(f"{where}: unknown backdrop {bd.get('kind')!r} -> city")

    actors = []
    for i, a in enumerate((sh.get("actors") or [])[:4]):
        typ = a.get("type", "person")
        w = f"{where}.actor{i}"
        base = _placed({**a, "_defdepth": "front"}, warn, w)
        if typ == "animal":
            kind = a.get("kind")
            if kind not in CATALOG["animal"]["kinds"]:
                warn.append(f"{w}: unknown animal {kind!r} -> dropped")
                continue
            actors.append({"type": "animal", "kind": kind, "mood": _pick(a.get("mood"), CATALOG["animal"]["moods"], "happy"), **({"color": a["color"]} if a.get("color") in CATALOG["colors"] else {}), **base})
        else:
            P = CATALOG["person"]
            look_in = a.get("look") or {}
            look = {}
            for key, allowed in (("hat", P["hats"]), ("hair", P["hairs"]), ("body", P["bodies"]), ("facial", P["facials"]), ("skin", list(P["skins"]))):
                if look_in.get(key) in allowed:
                    look[key] = look_in[key]
            for key in ("coat", "pants", "hatColor", "hairColor"):
                if look_in.get(key) in CATALOG["colors"]:
                    look[key] = look_in[key]
            actors.append({"type": "person", "mood": _pick(a.get("mood"), P["moods"], "happy"), "look": look, **base})
    out["actors"] = actors

    props = []
    for i, p in enumerate((sh.get("props") or [])[:4]):
        w = f"{where}.prop{i}"
        kind = p.get("kind")
        if kind not in CATALOG["props"]:
            warn.append(f"{w}: unknown prop {kind!r} -> dropped")
            continue
        q = {"kind": kind, **_placed({**p, "_defdepth": "mid"}, warn, w)}
        if p.get("state"):
            q["state"] = str(p["state"])
        if p.get("label") and CATALOG["props"][kind].get("label"):
            q["label"] = _clean_text(p["label"], 30)
        for c in ("color", "color2"):
            if p.get(c) in CATALOG["colors"]:
                q[c] = p[c]
        props.append(q)
    out["props"] = props

    effects = []
    for i, e in enumerate((sh.get("effects") or [])[:3]):
        kind = e.get("kind")
        if kind not in CATALOG["effects"]:
            warn.append(f"{where}.fx{i}: unknown effect {kind!r} -> dropped")
            continue
        q = {"kind": kind}
        if e.get("color") in CATALOG["colors"]:
            q["color"] = e["color"]
        if "height" in e:
            q["height"] = _anim(e["height"], 0, 1200, 600) if kind == "flood" else _anim(e["height"], 0.3, 2.0, 1.2)
        if "lead" in e:
            q["lead"] = _anim(e["lead"], -400, 1500, 540)
        if e.get("level"):
            q["level"] = True
        for k, lo, hi in (("at", 0, 1), ("x", 0, 1080), ("y", 0, 1920), ("intensity", 0, 1)):
            if k in e:
                q[k] = _num(e[k], lo, hi, (lo + hi) / 2)
        if "clause" in e:
            try:
                q["clause"] = int(e["clause"])
            except (TypeError, ValueError):
                pass
        effects.append(q)
    out["effects"] = effects
    return out


def sanitize_episode(ep: dict) -> tuple[dict, list[str]]:
    warn: list[str] = []
    shots_in = ep.get("shots") or []
    if not (5 <= len(shots_in) <= 14):
        raise EpisodeError(f"need 5-14 shots, got {len(shots_in)}")
    shots = []
    for si, sh in enumerate(shots_in):
        where = f"S{si + 1:02d}"
        clauses = []
        for c in sh.get("clauses") or []:
            spoken = _clean_text(c.get("spoken"), 220)
            caption = _clean_text(c.get("caption") or spoken, 220)
            if spoken:
                # Breathing room after each phrase: longer at a full stop than at a comma.
                end = spoken.rstrip()[-1:]
                floor = 0.34 if end in ".!?" else 0.2 if end in ",;:—-" else 0.14
                clauses.append({"spoken": spoken, "caption": caption, "gap": max(floor, _num(c.get("gap", 0.0), 0, 0.6, 0.0))})
        if not clauses:
            raise EpisodeError(f"{where}: no clauses")
        st = sanitize_stage(sh, warn, where)
        n = len(clauses)
        for lst in (st["actors"], st["props"], st["effects"]):
            for it in lst:
                for k in ("clause", "until"):
                    if k in it and not (0 <= it[k] < n):
                        del it[k]
        shot = {"id": where, "clauses": clauses, "pauseAfter": _num(sh.get("pauseAfter", 0.4), 0.3, 0.8, 0.4), **st}
        b = sh.get("banner")
        if isinstance(b, dict) and b.get("text"):
            shot["banner"] = {"text": _clean_text(b["text"], 46).upper(), **({"color": b["color"]} if b.get("color") in CATALOG["colors"] else {})}
        stats = sh.get("stat")
        if isinstance(stats, dict):
            stats = [stats]
        if isinstance(stats, list):
            clean = []
            for s in stats[:2]:
                if isinstance(s, dict) and s.get("l1"):
                    q = {"l1": _clean_text(s["l1"], 34).upper()}
                    if s.get("l2"):
                        q["l2"] = _clean_text(s["l2"], 48)
                    if s.get("color") in CATALOG["colors"]:
                        q["color"] = s["color"]
                    if isinstance(s.get("clause"), int) and 0 <= s["clause"] < n:
                        q["clause"] = s["clause"]
                    clean.append(q)
            if clean:
                shot["stat"] = clean
        shot["camera"] = _pick(sh.get("camera"), CATALOG["cameras"], "calm")
        if sh.get("image"):
            shot["image"] = _clean_text(sh["image"], 100)
        shots.append(shot)

    cov_in = ep.get("cover") or {}
    lines = [{"t": _clean_text(l.get("t"), 22).upper(), **({"color": l["color"]} if l.get("color") in CATALOG["colors"] else {})} for l in (cov_in.get("lines") or []) if isinstance(l, dict) and l.get("t")][:3]
    if not lines:
        raise EpisodeError("cover.lines missing")
    cover = {"lines": lines, "pill": _clean_text(cov_in.get("pill") or "100% REAL HISTORY", 44).upper(), **sanitize_stage(cov_in, warn, "cover")}
    if cov_in.get("pillColor") in CATALOG["colors"]:
        cover["pillColor"] = cov_in["pillColor"]

    caption = str(ep.get("caption") or "").strip()
    if len(caption) < 80:
        raise EpisodeError("caption too short")
    tags = [("#" + re.sub(r"[^A-Za-z0-9_]", "", t.lstrip("#"))) for t in (ep.get("hashtags") or []) if str(t).strip()]
    tags = [t for t in tags if len(t) > 1]
    for must in ("#OddlyTrueInk", "#WeirdHistory"):
        if must not in tags:
            tags.insert(0, must)
    out = {
        "number": int(ep.get("number") or 0),
        "slug": re.sub(r"[^a-z0-9-]", "", str(ep.get("slug") or "episode").lower().replace(" ", "-"))[:48] or "episode",
        "title": _clean_text(ep.get("title"), 80),
        "cover": cover,
        "caption": caption[:1900],
        "hashtags": tags[:12],
        "sources": [str(s) for s in (ep.get("sources") or [])][:8],
        "wiki": [_clean_text(t, 100) for t in (ep.get("wiki") or []) if isinstance(t, str) and t.strip()][:3],
        "shots": shots,
    }
    words = sum(len(c["spoken"].split()) for s in shots for c in s["clauses"])
    if not (70 <= words <= 200):
        raise EpisodeError(f"narration has {words} words; want ~100-150")
    return out, warn
