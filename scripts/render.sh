#!/usr/bin/env bash
# Render video + cover for the episode currently in src/generated/episode.ts
# Usage: scripts/render.sh <out_basename>    e.g. scripts/render.sh renders/ep07
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:?out basename}"
mkdir -p "$(dirname "$OUT")"
CONC="${CONCURRENCY:-$(( $(nproc) > 1 ? $(nproc) : 1 ))}"
npx remotion bundle src/index.ts --out-dir build --log=error
npx remotion render build Video "$OUT.mp4" --codec=h264 --crf=18 --concurrency="$CONC" --log=error
npx remotion still build Cover "${OUT}_cover.png" --log=error
"${PYTHON:-python3}" - "$OUT" <<'PY'
import sys
from PIL import Image
o=sys.argv[1]
Image.open(o+"_cover.png").convert("RGB").save(o+"_cover.jpg",quality=92)
PY
echo "rendered $OUT.mp4 + ${OUT}_cover.jpg"
