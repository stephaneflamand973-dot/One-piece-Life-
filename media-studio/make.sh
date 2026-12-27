#!/bin/bash
# ./make.sh <episode> [tiktok|youtube]
set -euo pipefail; cd "$(dirname "$0")"; ep=$1; v=${2:-tiktok}; mkdir -p build
python3 engine/voice.py "$ep" "$v" 2>&1 | grep -v "sherpa-onnx/csrc" || true
[ -s "build/$ep-$v/timeline.json" ]
node engine/render.mjs "$ep" "$v"
node engine/render.mjs "$ep" "$v" --cover
python3 engine/audio.py "$ep" "$v"
python3 engine/qc.py "$ep" "$v"
