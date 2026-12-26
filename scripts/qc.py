#!/usr/bin/env python3
"""Quality checks for a rendered episode. Exit 1 on failure.

Usage: python scripts/qc.py renders/ep07.mp4
Checks: 1080x1920, 30 fps, frame count == TOTAL_FRAMES, audio present + in sync, loudness, no long black runs, cover exists.
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main() -> None:
    mp4 = Path(sys.argv[1])
    gen = (ROOT / "src" / "generated" / "episode.ts").read_text()
    total = int(re.search(r"TOTAL_FRAMES = (\d+)", gen).group(1))
    fails, notes = [], []

    if not mp4.exists() or mp4.stat().st_size < 200_000:
        print("FAIL: video missing or tiny")
        sys.exit(1)
    info = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(mp4)], capture_output=True, text=True, check=True).stdout)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        fails.append("no video stream")
    else:
        if (v["width"], v["height"]) != (1080, 1920):
            fails.append(f"resolution {v['width']}x{v['height']}")
        num, den = map(int, v["r_frame_rate"].split("/"))
        if abs(num / den - 30) > 0.01:
            fails.append(f"fps {num}/{den}")
        frames = int(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-select_streams", "v:0", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", str(mp4)], capture_output=True, text=True).stdout.strip().strip(",") or 0)
        if frames != total:
            fails.append(f"frames {frames} != timeline {total}")
        notes.append(f"frames {frames}/{total}")
    if not a:
        fails.append("no audio stream")
    else:
        vd = float(v["duration"]) if v else 0
        ad = float(a["duration"])
        if abs(vd - ad) > 0.2:
            fails.append(f"audio {ad:.2f}s vs video {vd:.2f}s")
        notes.append(f"duration {vd:.2f}s")

    lo = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp4), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    m = re.findall(r"I:\s+(-?\d+\.\d+) LUFS", lo)
    if m:
        lufs = float(m[-1])
        notes.append(f"{lufs} LUFS")
        if not (-19 <= lufs <= -13):
            fails.append(f"loudness {lufs} LUFS")
    bl = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(mp4), "-vf", "blackdetect=d=0.5:pix_th=0.08", "-an", "-f", "null", "-"], capture_output=True, text=True).stderr
    blacks = re.findall(r"black_start", bl)
    if blacks:
        fails.append(f"{len(blacks)} black segment(s)")
    cover = mp4.with_name(mp4.stem + "_cover.jpg")
    if not cover.exists():
        fails.append("cover missing")

    print("QC", "PASS" if not fails else "FAIL", "·", " · ".join(notes))
    for f in fails:
        print("  -", f)
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()
