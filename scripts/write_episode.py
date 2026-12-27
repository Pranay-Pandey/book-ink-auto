#!/usr/bin/env python3
"""Ask Gemini to pick a topic, research it (Google Search grounding) and write episodes/epNN/episode.json.

Usage: python scripts/write_episode.py [--topic "..."]
Env:   GEMINI_API_KEY (required), GEMINI_MODEL (default gemini-flash-latest)
Topic order: --topic  >  first line of topics/backlog.txt  >  Gemini picks one.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from episode_lib import CATALOG, ROOT, EpisodeError, sanitize_episode  # noqa: E402

MODEL = os.environ.get("GEMINI_MODEL", "gemini-flash-latest")
# Each model has its own free quota: if the main one is overloaded or out of quota, use the next.
FALLBACK_MODELS = [m for m in os.environ.get("GEMINI_FALLBACK_MODELS", "gemini-3.6-flash,gemini-flash-lite-latest,gemini-3-flash-preview,gemini-3.1-flash-lite").split(",") if m.strip()]
API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
SEARCH_OK = True  # free keys usually have no Google Search grounding quota; stop asking after the first 429


class _Busy(Exception):
    """This model can't answer right now (quota / overload / timeouts): try the next model."""


def _call(model: str, body: dict, key: str) -> str:
    req = urllib.request.Request(
        API.format(model=model),
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "x-goog-api-key": key},
    )
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=300) as r:
                data = json.loads(r.read())
            parts = data["candidates"][0]["content"]["parts"]
            return "".join(p.get("text", "") for p in parts)
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:600]
            if e.code == 429 and "tools" in body:
                raise
            if e.code == 429 and ("free_tier" in msg or "quota" in msg.lower()):
                raise _Busy(f"{model}: quota exceeded")  # retrying won't help; switch model
            if e.code in (429, 500, 503) and attempt < 2:
                time.sleep(20 * (attempt + 1))
                continue
            if e.code in (429, 500, 503):
                raise _Busy(f"{model}: HTTP {e.code}")
            raise SystemExit(f"Gemini HTTP {e.code} ({model}): {msg}")
        except (TimeoutError, urllib.error.URLError, ConnectionError) as e:
            if attempt < 2:
                print(f"Gemini network error ({e}), retrying", file=sys.stderr)
                time.sleep(10)
                continue
            raise _Busy(f"{model}: unreachable ({e})")
        except (KeyError, IndexError) as e:
            if attempt < 2:
                time.sleep(5)
                continue
            raise _Busy(f"{model}: no text ({e})")
    raise _Busy(f"{model}: failed")


def gemini(prompt: str, *, search: bool = False, json_out: bool = False, temperature: float = 0.8) -> str:
    global SEARCH_OK
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        raise SystemExit("GEMINI_API_KEY is not set")
    body: dict = {
        "contents": [{"role": "user", "parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": temperature},
    }
    if json_out:
        body["generationConfig"]["responseMimeType"] = "application/json"
    if search and SEARCH_OK:
        try:
            return _call(MODEL, {**body, "tools": [{"google_search": {}}]}, key)
        except urllib.error.HTTPError:
            SEARCH_OK = False
            print("search grounding unavailable (429), falling back to model knowledge", file=sys.stderr)
        except _Busy as e:
            print(f"search call failed ({e}); continuing without search", file=sys.stderr)
    problems = []
    models = [MODEL] + [m.strip() for m in FALLBACK_MODELS if m.strip() != MODEL]
    for rnd in range(2):  # every model busy at once is usually a short spike: wait once, then try all again
        if rnd:
            print("every Gemini model busy; waiting 3 min before one more round", file=sys.stderr)
            time.sleep(180)
        for model in models:
            try:
                return _call(model, body, key)
            except _Busy as e:
                problems.append(str(e))
                print(f"Gemini busy ({e}); trying the next model", file=sys.stderr)
    raise SystemExit("Gemini unavailable on every model: " + "; ".join(problems))


def used_topics() -> list[dict]:
    p = ROOT / "topics" / "used.json"
    return json.loads(p.read_text()) if p.exists() else []


def next_number() -> int:
    existing = [int(d.name[2:]) for d in (ROOT / "episodes").glob("ep[0-9]*") if d.name[2:].isdigit()]
    return max([u["ep"] for u in used_topics()] + existing + [0]) + 1


def pick_topic(cli: str | None) -> str:
    if cli:
        return cli
    bl = ROOT / "topics" / "backlog.txt"
    if bl.exists():
        for line in bl.read_text().splitlines():
            if line.strip() and not line.startswith("#"):
                return line.strip()
    used = "\n".join(f"- {u['topic']}" for u in used_topics())
    prompt = f"""You pick topics for "Book Ink", a short-form animated channel that breaks down ONE book chapter,
half-chapter, or practical high-income skill (sales, psychology, negotiation, habits, communication, focus) per ~55s Reel.
Already covered (do NOT repeat or pick something too similar):
{used}

Pick ONE new book-chapter or skill lesson that is: concrete, actionable, rooted in a real bestselling book or proven skill,
explainable in ~55 seconds with 1-2 memorable frameworks/numbers, and visual.
Reply with ONLY the topic as one line, e.g. "The Psychology of Selling by Brian Tracy — Ch 2: Set and Achieve All Your Sales Goals"."""
    return gemini(prompt, search=True, temperature=1.0).strip().splitlines()[0].strip(' "*-')


def research(topic: str) -> str:
    prompt = f"""Research this exact book section or skill lesson using Google Search: {topic}

The viewer is using these Reels to deeply learn and finish the ENTIRE book without skipping important ideas.
Return a rich, faithful study sheet for THIS specific section only:
- Book, author, chapter & exact section focus
- The core thesis and every important nuance, distinction, or sub-rule in this section
- The exact metaphors, stories, or numbers the author uses in this section (e.g. horse race, thermostat, 80/20 math)
- Any specific script, question, or practical exercise the author recommends here
- 2-4 reliable reference URLs
Be strictly faithful to the book. Never gloss over or summarize the whole book at a high level."""
    return gemini(prompt, search=True, temperature=0.2)


SPEC = """
EPISODE FORMAT (JSON). Vertical 1080x1920 animated book/skill study lesson, ~60-75 s, narrated by a clear male US voice.

{
  "number": <int>, "slug": "kebab-case-book-chapter-part", "title": "...",
  "shots": [  // 8-10 shots
    {
      "clauses": [ {"spoken": "...", "caption": "...", "gap": 0.2}, {"spoken": "...", "caption": "..."} ],   // 1-3 clauses
      "pauseAfter": 0.4,
      "backdrop": {"kind": <backdrop>, "mode": <mode>},
      "actors":  [ {"type": "person", "mood": <mood>, "x": <slot or px or [fromPx,toPx]>, "depth": "front|mid|back",
                    "look": {"body":..,"coat":<color>,"pants":<color>,"hat":..,"hatColor":<color>,"hair":..,"hairColor":<color>,"facial":..,"skin":..},
                    "flip": false, "enter": "pop|left|right|drop|none", "clause": <int, optional: appear when that clause starts>},
                   {"type": "animal", "kind": <animal>, "mood": "happy|shock|run|walk", "x": .., "depth": .., "color": <color>} ],   // 0-3
      "props":   [ {"kind": <prop>, "x": .., "depth": "mid|back|front", "size": 1.0, "state": .., "label": "SHORT", "color": .., "lift": <px above ground>, "clause": ..} ],  // 0-2
      "effects": [ {"kind": <effect>, ...params, "clause": ..} ],   // 0-2
      "banner":  {"text": "SHORT HEADLINE ≤ 40 CHARS", "color": <color>},          // optional, top of screen
      "stat":    [ {"l1": "KEY PRINCIPLE ≤ 26 CHARS", "l2": "takeaway ≤ 44 chars", "color": <color>, "clause": 0} ],  // optional, 1-2 cards
      "camera":  "calm|shake|zoom|push",
      "image":   "English Wikimedia Commons or illustration search words for this exact moment, e.g. 'Brian Tracy author portrait' or 'horse race finish line vintage painting'"
    }
  ],
  "cover": {"lines": [{"t":"≤ 16 CHARS"},{"t":"≤ 14 CHARS","color":"gold"},{"t":"≤ 16 CHARS"}], "pill": "BOOK · CH. X · PART Y",
            "pillColor": <color>, "backdrop": {...}, "actors": [...], "props": [...], "effects": [...]},
  "caption": "Study notes for Telegram/Instagram (700-1400 chars): summarize every key nuance, example, and the exact exercise from this section so the viewer can review it later without needing to buy the book.",
  "hashtags": ["#PsychologyOfSelling", "#BrianTracy", "#BookStudy", "#SalesSkills", ...],   // 7-10
  "sources": ["url", ...],
  "wiki": ["Exact English Wikipedia article title", ...]   // 1-3 articles about the author, book, or concept
}

NARRATION RULES
- Teach THIS ONE section deeply so the viewer genuinely learns it—never rush through the whole chapter or book.
- Shot 1 is the HOOK: a sharp insight or question from this section in ≤ 20 words.
- Total narration 120-160 words (~60-75 s). Clear, conversational, punchy sentences; end clauses with real punctuation so the voice pauses. Include the author's concrete example/metaphor AND end with the specific exercise or takeaway from this section.
- "spoken" is for TTS: write numbers/percentages as words ("eighty twenty rule", "three percent"), no symbols.
- "caption" is the on-screen text of the same words, with digits ("80/20 rule", "3%").
- Stay faithful to the book and author. Never invent fake quotes or studies.

STAGE RULES
- Ground is the bottom third; banner sits at the very top, stat card just under it, subtitles at the bottom.
- Front actors stand at slots left/center/right; never put two things in the same slot+depth.
- Use "clause" to make a prop/actor/stat appear exactly when the narration mentions it.
- Keep the same person looking the same across shots (same look object) so viewers recognise them.
- Prefer showing over telling: every shot needs at least one actor, prop, or vivid "image" description.
"""


def catalog_text() -> str:
    c = CATALOG
    props = "\n".join(f"  {k}: states={v['states']}{' label' if v.get('label') else ''}{' — ' + v['note'] if v.get('note') else ''}" for k, v in c["props"].items())
    fx = "\n".join(f"  {k}: {v}" for k, v in c["effects"].items())
    p = c["person"]
    return f"""CATALOG (use ONLY these values)
backdrops: {c['backdrops']}
modes: {c['backdrop_modes']}
slots: {c['slots']}  (or x in px 0-1080)
person moods: {p['moods']}
hats: {p['hats']} | hairs: {p['hairs']} | bodies: {p['bodies']} | facials: {p['facials']} | skins: {list(p['skins'])}
animals: {c['animal']['kinds']}
colors: {c['colors']}
props:
{props}
effects:
{fx}"""


def write(topic: str, number: int, out: Path) -> dict:
    facts = research(topic)
    (out.parent).mkdir(parents=True, exist_ok=True)
    (out.parent / "research.md").write_text(f"# {topic}\n\n{facts}\n")
    example = (ROOT / "episodes" / "example.json").read_text()
    base = f"""You write episodes for "Book Ink" (animated book & skill study lessons: one book section per episode, explained in depth).

TOPIC: {topic}
EPISODE NUMBER: {number}

FACT SHEET (only use facts from here):
{facts}

{SPEC}

{catalog_text()}

EXAMPLE EPISODE (an earlier episode — copy the style and structure; do NOT repeat its content):
{example}

Return ONLY the JSON object."""
    feedback = ""
    for attempt in range(3):
        raw = gemini(base + feedback, json_out=True, temperature=0.7)
        raw = re.sub(r"^```(?:json)?|```$", "", raw.strip(), flags=re.M)
        try:
            ep = json.loads(raw)
            if isinstance(ep, list) and len(ep) == 1:  # Gemini sometimes wraps the object in a list
                ep = ep[0]
            if not isinstance(ep, dict):
                raise EpisodeError(f"expected one JSON object, got {type(ep).__name__}")
            ep["number"] = number
            clean, warns = sanitize_episode(ep)
            out.write_text(json.dumps(ep, ensure_ascii=False, indent=1))
            for w in warns:
                print("WARN", w)
            return clean
        except (json.JSONDecodeError, EpisodeError) as e:
            print(f"attempt {attempt + 1} rejected: {e}")
            feedback = f"\n\nYOUR PREVIOUS ANSWER WAS REJECTED: {e}. Fix it and return the full JSON again."
    raise SystemExit("Gemini could not produce a valid episode")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--topic")
    ap.add_argument("--number", type=int)
    a = ap.parse_args()
    number = a.number or next_number()
    topic = pick_topic(a.topic)
    print(f"EP {number}: {topic}")
    out = ROOT / "episodes" / f"ep{number:02d}" / "episode.json"
    ep = write(topic, number, out)
    (out.parent / "topic.txt").write_text(topic + "\n")
    print(f"wrote {out} — {len(ep['shots'])} shots, '{ep['title']}'")
    gh = os.environ.get("GITHUB_OUTPUT")
    if gh:
        with open(gh, "a") as f:
            f.write(f"episode={out.relative_to(ROOT)}\nnumber={number}\n")


if __name__ == "__main__":
    main()
