#!/bin/sh
# Master for ffmpeg 6 (core/render/mux.sh wants 7+): two-pass loudnorm to -14 LUFS / -1.5 dBTP, AAC 192k, picture copied.
# Checks that the audio is as long as the picture (the problem ffmpeg 6 has with loudnorm) and fails if not.
set -e
V=$1; A=$2; OUT=$3
J=$(ffmpeg -hide_banner -i "$A" -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
g() { echo "$J" | sed -n "s/.*\"$1\" : \"\([^\"]*\)\".*/\1/p"; }
ffmpeg -v error -y -i "$A" -af "loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true,aresample=48000" -ar 48000 "$OUT.norm.wav"
VD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$V"); AD=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT.norm.wav")
python3 -c "import sys; v,a=float('$VD'),float('$AD'); print(f'picture {v:.3f}s audio {a:.3f}s'); sys.exit(0 if a >= v - 0.05 else 1)" || { echo "audio shorter than picture"; rm -f "$OUT.norm.wav"; exit 1; }
ffmpeg -v error -y -i "$V" -i "$OUT.norm.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t "$VD" -movflags +faststart "$OUT"
rm -f "$OUT.norm.wav"
ffmpeg -hide_banner -i "$OUT" -af ebur128=peak=true -f null - 2>&1 | sed -n '/Summary/,$p' | grep -E "I:|Peak:"
