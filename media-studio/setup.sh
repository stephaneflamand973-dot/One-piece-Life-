#!/bin/bash
# Installe les voix (Kokoro, Apache 2.0) et l'alignement des mots. Idempotent, ~1 min.
set -e
M="${STUDIO_MODELS:-$HOME/models}"; mkdir -p "$M"; cd "$M"
B=https://github.com/k2-fsa/sherpa-onnx/releases/download
get(){ [ -d "$2" ] || { curl -fsSL --retry 3 -o "$2.tar.bz2" "$B/$1/$2.tar.bz2" && tar xjf "$2.tar.bz2" && rm "$2.tar.bz2"; }; }
get tts-models kokoro-multi-lang-v1_0 & a=$!
get asr-models sherpa-onnx-zipformer-gigaspeech-2023-12-12 & b=$!
wait $a; wait $b
python3 -m pip install -q sherpa-onnx onnxruntime phonemizer-fork espeakng-loader soundfile scipy numpy
echo "Studio prêt : $M"
