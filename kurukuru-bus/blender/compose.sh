#!/bin/bash
# Composite the 3D frames (upscaled to 1080p) + lyrics/title overlay + audio -> out/kurukuru_bus_3d.mp4
set -e
cd "$(dirname "$0")/../out"
ffmpeg -hide_banner -loglevel error -y \
  -framerate 24 -start_number 1 -i frames3d/f_%04d.png \
  -i overlay.mov -i audio.wav \
  -filter_complex "[0:v]scale=1920:1080:flags=lanczos,unsharp=5:5:0.4[b];[b][1:v]overlay=format=auto,format=yuv420p[v]" \
  -map "[v]" -map 2:a -c:v libx264 -preset slow -crf 18 -c:a aac -b:a 192k -shortest -movflags +faststart \
  ${OUT:-kurukuru_bus_3d.mp4}
echo "wrote ${OUT:-kurukuru_bus_3d.mp4}"
