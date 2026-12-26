#!/usr/bin/env python3
"""Post a rendered episode to Instagram (Reels) and tell Telegram afterwards.

Usage: python scripts/publish.py renders/ep07 episodes/ep07/episode.clean.json

If the Instagram secrets are missing, or posting fails, the video + caption are still sent to
Telegram so it can be posted by hand. Exit code 0 = posted, 2 = sent to Telegram only, 1 = error.

Env (GitHub secrets):
  TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID           — required for notifications
  IG_ACCESS_TOKEN                                — Instagram API with Unified Login: system-user token (never expires)
  IG_USERNAME     (default oddly.true.ink) — only this account is ever posted to
  IG_USER_ID      (optional; otherwise looked up by IG_USERNAME)
  IG_GRAPH_HOST   (default graph.facebook.com), IG_GRAPH_VERSION (default v27.0)
  TG_HOST, TG_API_KEY                            — teleblob (public HTTPS link Instagram downloads from)
  DRY_RUN=1                                      — do everything except the Instagram publish call
"""
from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
from pathlib import Path


def env(k: str) -> str:
    return os.environ.get(k, "").strip()


# ───────────── Telegram ─────────────

def tg(method: str, fields: dict, files: dict | None = None) -> dict:
    token = env("TELEGRAM_BOT_TOKEN")
    if not token:
        print("telegram: no token, skipping")
        return {}
    url = f"https://api.telegram.org/bot{token}/{method}"
    boundary = uuid.uuid4().hex
    body = bytearray()
    for k, v in fields.items():
        body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n".encode()
    for k, path in (files or {}).items():
        p = Path(path)
        body += f"--{boundary}\r\nContent-Disposition: form-data; name=\"{k}\"; filename=\"{p.name}\"\r\nContent-Type: application/octet-stream\r\n\r\n".encode()
        body += p.read_bytes() + b"\r\n"
    body += f"--{boundary}--\r\n".encode()
    req = urllib.request.Request(url, data=bytes(body), headers={"Content-Type": f"multipart/form-data; boundary={boundary}"})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        print("telegram error:", e.code, e.read().decode(errors="replace")[:300])
        return {}


def notify(text: str, video: Path | None = None) -> None:
    chat = env("TELEGRAM_CHAT_ID")
    if not chat:
        return
    if video and video.exists() and video.stat().st_size < 49_000_000:
        r = tg("sendVideo", {"chat_id": chat, "caption": text[:1000], "supports_streaming": "true"}, {"video": str(video)})
        if not r.get("ok"):  # caption too long etc. — fall back to video + separate text
            r = tg("sendMessage", {"chat_id": chat, "text": text[:4000], "disable_web_page_preview": "true"})
    else:
        r = tg("sendMessage", {"chat_id": chat, "text": text[:4000], "disable_web_page_preview": "true"})
    if env("TELEGRAM_BOT_TOKEN") and not r.get("ok"):
        # Make the GitHub run go red (GitHub emails you) instead of silently losing the message.
        print("telegram notification FAILED")
        sys.exit(1)


# ───────────── public hosting (teleblob, same protocol as tg-cli put --public) ─────────────

CHUNK = 19 * 1024 * 1024
MIME = {".mp4": "video/mp4", ".jpg": "image/jpeg", ".png": "image/png"}


def blob(method: str, path: str, headers: dict | None = None, body: bytes | None = None) -> dict:
    host, key = env("TG_HOST").rstrip("/"), env("TG_API_KEY")
    req = urllib.request.Request(f"{host}{path}", data=body, method=method,
                                 headers={"Authorization": f"Bearer {key}", "User-Agent": "oddly-true-auto", **(headers or {})})
    try:
        with urllib.request.urlopen(req, timeout=300) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"teleblob {e.code}: {e.read().decode(errors='replace')[:300]}")


def upload_public(path: Path, slug: str) -> str:
    missing = [k for k in ("TG_HOST", "TG_API_KEY") if not env(k)]
    if missing:
        raise RuntimeError(f"missing {', '.join(missing)}")
    data = path.read_bytes()
    meta = {"Content-Type": MIME.get(path.suffix.lower(), "application/octet-stream"),
            "X-File-Name": urllib.parse.quote(path.name), "X-File-Public": "true", "X-File-Slug": slug}
    if len(data) <= CHUNK:
        up = blob("POST", "/api/files", meta, data)
    else:
        sess = blob("POST", "/api/files/multipart", meta)
        uid = urllib.parse.quote(sess["upload_id"])
        try:
            for i in range(0, len(data), CHUNK):
                blob("PUT", f"/api/files/multipart/{uid}/parts/{i // CHUNK + 1}",
                     {"Content-Type": "application/octet-stream"}, data[i:i + CHUNK])
            up = blob("POST", f"/api/files/multipart/{uid}/complete")
        except Exception:
            try:
                blob("DELETE", f"/api/files/multipart/{uid}")
            except Exception:  # noqa: BLE001
                pass
            raise
    url = up.get("url")
    if not url:
        raise RuntimeError(f"teleblob returned no public url: {up}")
    return url


# ───────────── Instagram Graph API ─────────────

def ig(method: str, path: str, params: dict) -> dict:
    host = env("IG_GRAPH_HOST") or "graph.facebook.com"
    ver = env("IG_GRAPH_VERSION") or "v27.0"
    params = {**params, "access_token": env("IG_ACCESS_TOKEN")}
    url = f"https://{host}/{ver}/{path}"
    data = None
    if method == "GET":
        url += "?" + urllib.parse.urlencode(params)
    else:
        data = urllib.parse.urlencode(params).encode()
    req = urllib.request.Request(url, data=data, method=method)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return json.loads(r.read())
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"Instagram {e.code}: {e.read().decode(errors='replace')[:400]}")


def ig_account() -> tuple[str, str]:
    """(instagram account id, username) the token can publish to."""
    if env("IG_USER_ID"):
        info = ig("GET", env("IG_USER_ID"), {"fields": "username"})
        return env("IG_USER_ID"), info.get("username", "?")
    want = (env("IG_USERNAME") or "oddly.true.ink").lower().lstrip("@")
    accts = ig("GET", "me/assigned_instagram_accounts", {"fields": "id,username"}).get("data", [])
    for a in accts:
        if a.get("username", "").lower() == want:
            return a["id"], a["username"]
    names = ", ".join("@" + a.get("username", "?") for a in accts) or "none"
    raise RuntimeError(f"token can't post to @{want} (it has: {names})")


def warm(url: str) -> None:
    """Fetch the file once so it is hot at the edge before Instagram's crawler asks for it."""
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "facebookexternalhit/1.1"})
        with urllib.request.urlopen(req, timeout=120) as r:
            while r.read(1 << 20):
                pass
    except Exception as e:  # warming is best effort
        print(f"warm-up fetch failed ({e}); continuing")


def make_container(uid: str, params: dict) -> str:
    try:
        return ig("POST", f"{uid}/media", params)["id"]
    except RuntimeError as e:
        if "cover_url" not in params or "cover" not in str(e).lower():
            raise
        params.pop("cover_url")  # this API flavour may not accept a custom cover; fall back to the first frame
        return ig("POST", f"{uid}/media", params)["id"]


def wait_container(cid: str) -> None:
    for _ in range(60):  # up to ~10 min of processing
        st = ig("GET", cid, {"fields": "status_code,status"})
        code = st.get("status_code")
        if code == "FINISHED":
            return
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"container {code}: {st.get('status')}")
        time.sleep(10)
    raise RuntimeError("Instagram processing timed out")


def post_reel(video_url: str, cover_url: str | None, caption: str) -> str:
    uid, _ = ig_account()
    attempts = 3
    for n in range(1, attempts + 1):
        # Instagram sometimes fails to fetch the video (error 2207052 etc.): warm the URL, retry with a fresh container,
        # and drop the custom cover on the last try in case the cover fetch is what failed.
        warm(video_url)
        params = {"media_type": "REELS", "video_url": video_url, "caption": caption, "share_to_feed": "true"}
        if cover_url and n < attempts:
            params["cover_url"] = cover_url
        try:
            cid = make_container(uid, params)
            wait_container(cid)
            break
        except RuntimeError as e:
            if n == attempts or "container" not in str(e):
                raise
            print(f"attempt {n} failed ({e}); retrying in {60 * n}s")
            time.sleep(60 * n)
    if env("DRY_RUN") == "1":
        return "(dry run — not published)"
    mid = ig("POST", f"{uid}/media_publish", {"creation_id": cid})["id"]
    try:
        return ig("GET", mid, {"fields": "permalink"}).get("permalink", f"media id {mid}")
    except RuntimeError:
        return f"media id {mid}"


def main() -> None:
    if sys.argv[1:] == ["--whoami"]:
        uid, name = ig_account()
        print(f"token OK -> @{name} (id {uid})")
        return
    base = Path(sys.argv[1])
    ep = json.loads(Path(sys.argv[2]).read_text())
    video = base.with_suffix(".mp4")
    cover = Path(str(base) + "_cover.jpg")
    caption = ep["caption"].rstrip() + "\n\n" + " ".join(ep["hashtags"])
    title = f"🌀 Oddly True · Ep {ep['number']:02d} · {ep['title']}"

    if not env("IG_ACCESS_TOKEN"):
        notify(f"🎬 {title}\n\nInstagram isn't connected yet, so post this one manually. Caption:\n\n{caption}", video)
        print("telegram-only (Instagram not configured)")
        sys.exit(2)

    try:
        stamp = time.strftime("%Y%m%d%H%M")
        slug = f"oti-ep{ep['number']:02d}-{stamp}"[:58]
        vurl = upload_public(video, slug)
        curl = upload_public(cover, slug + "-cover") if cover.exists() else None
        link = post_reel(vurl, curl, caption)
    except Exception as e:  # noqa: BLE001
        print("posting failed:", e)
        notify(f"⚠️ {title}\n\nAuto-post FAILED: {e}\n\nPost it manually with this caption:\n\n{caption}", video)
        sys.exit(2)

    print("posted:", link)
    if env("DRY_RUN") == "1":
        notify(f"🧪 Dry run OK — Instagram accepted and processed the video, but it was NOT published.\n{title}", video)
    else:
        notify(f"✅ Posted to Instagram\n{title}\n{link}", video)
    gh = env("GITHUB_OUTPUT")
    if gh:
        with open(gh, "a") as f:
            f.write(f"permalink={link}\n")


if __name__ == "__main__":
    main()
