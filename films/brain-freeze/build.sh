#!/bin/sh
# One command: Brain Freeze (Crayon World 3D, vertical 1080x1920 for Shorts)
#   sh films/brain-freeze/build.sh      (from anywhere; WORKERS=n, CRF=n to change the render / delivery encode)
# voice (Kokoro, offline) -> timeline.json -> score + foley + voice mix -> picture (12 drawings a second, 24 fps) -> master -> checks -> poster
# Needs the library's core, voice and music tiers and the vcsl + vsco2ce sample packs (setup.sh deps voice music; tools/fetch.sh instruments vcsl / vsco2ce).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$(cd "$HERE/../.." && pwd)}
PY="$LIB/.venv/bin/python"; NAME=brain-freeze
cd "$LIB"
[ -f "$HERE/voice/dur.json" ] || "$PY" core/tts/tts.py "$HERE/lines.json" "$HERE/voice"
(cd "$HERE" && python3 tools/timeline.py)
"$PY" "$HERE/tools/score.py"
# On Linux without a GPU, WebGL needs software rendering
[ "$(uname)" = Darwin ] || export LEMO_ANGLE=${LEMO_ANGLE:-swiftshader}
node core/render/video.mjs "$HERE" --size 1080x1920 --fps 24 --workers "${WORKERS:-4}" --out "$HERE/out/video.mp4"
# master: -14 LUFS (two-pass loudnorm), true peak <= -1 dBTP, no grain (STYLE.md 5).
# mux.sh needs ffmpeg 7+; with ffmpeg 6 the same master is made by tools/master.sh (it checks the audio length itself).
if [ "$(ffmpeg -version | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9]*\).*/\1/p')" -ge 7 ] 2>/dev/null; then
  sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/master.mp4" 24 0
else
  sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/master.mp4"
fi
ffmpeg -v error -y -i "$HERE/out/master.mp4" -map 0 -c:v libx264 -preset slow -crf "${CRF:-28}" -c:a copy -movflags +faststart "$HERE/$NAME.mp4"
"$PY" core/render/srt.py "$HERE/out/cues_sub.json" "$HERE/subtitles_en.srt"
node core/render/readcheck.mjs "$HERE" --size 1080x1920 > "$HERE/out/readcheck.txt" && echo "readcheck ok" || { cat "$HERE/out/readcheck.txt"; exit 1; }
ffmpeg -v error -y -ss 31.5 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 4 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
