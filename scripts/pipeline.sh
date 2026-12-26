#!/usr/bin/env bash
# Full daily run: write (Gemini) -> voice -> render -> QC -> post -> notify.
# Usage: scripts/pipeline.sh [episodes/epNN/episode.json]   (omit to let Gemini write a new one)
set -euo pipefail
cd "$(dirname "$0")/.."
PY="${PYTHON:-python3}"

EP_JSON="${1:-}"
if [ -z "$EP_JSON" ]; then
  $PY scripts/write_episode.py ${TOPIC:+--topic "$TOPIC"} | tee out_write.log
  EP_JSON=$(grep -oE 'episodes/ep[0-9]+/episode.json' out_write.log | tail -1)
fi
EP_DIR=$(dirname "$EP_JSON")
NAME=$(basename "$EP_DIR")

$PY scripts/fetch_images.py "$EP_JSON" || echo "images step failed; using cartoon visuals"
$PY scripts/build_audio.py "$EP_JSON"
PYTHON="$PY" bash scripts/render.sh "renders/$NAME"
$PY scripts/qc.py "renders/$NAME.mp4"

set +e
$PY scripts/publish.py "renders/$NAME" "$EP_DIR/episode.clean.json"
CODE=$?
set -e
[ "$CODE" -le 2 ] || exit "$CODE"

# a dry run posts nothing, so it must not use up the topic either
if [ "${DRY_RUN:-0}" = "1" ] || [ "${DRY_RUN:-}" = "true" ]; then
  echo "dry run: $NAME rendered, topic NOT marked as used"; exit 0
fi

# remember the topic so Gemini never repeats it
$PY - "$EP_DIR" <<'PY'
import json, sys
from pathlib import Path
d = Path(sys.argv[1]); ep = json.loads((d / "episode.clean.json").read_text())
u = Path("topics/used.json"); used = json.loads(u.read_text())
topic = (d / "topic.txt").read_text().strip() if (d / "topic.txt").exists() else ep["title"]
if not any(x["ep"] == ep["number"] for x in used):
    used.append({"ep": ep["number"], "topic": topic})
    u.write_text(json.dumps(used, indent=2, ensure_ascii=False) + "\n")
bl = Path("topics/backlog.txt")
if bl.exists():
    lines = bl.read_text().splitlines()
    rest = [l for l in lines if l.strip() != topic]
    bl.write_text("\n".join(rest) + ("\n" if rest else ""))
PY
echo "done: $NAME (publish exit $CODE)"
