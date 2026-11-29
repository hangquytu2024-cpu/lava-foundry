#!/bin/sh
# Renders each screenshot scene in headless Chrome at 1280x720 and writes screenshots/*.jpg.
# Needs the dev server: node serve.ts --port 8093
set -e
cd "$(dirname "$0")/.."
CHROME="${CHROME:-/c/Program Files/Google/Chrome/Application/chrome.exe}"
TMP="${TMPDIR:-/tmp}/lava-shots"
mkdir -p "$TMP"
for pair in "1-cover:funnel" "2-build:build" "3-collapse:collapse-heavy" "4-result:result"; do
  name="${pair%%:*}"; scene="${pair##*:}"
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,720 \
    --virtual-time-budget=4000 --screenshot="$TMP/$name.png" "http://localhost:8093/?shot=$scene" 2>/dev/null
  python -I tools/to-jpeg.py "$TMP/$name.png" "screenshots/$name.jpg"
done
ls -l screenshots
