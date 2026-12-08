#!/bin/bash
# Render all frames of the 3D scene. Resumable: finished frames are skipped,
# empty placeholder files from an interrupted run are removed first.
# usage: render_frames.sh [blender] [processes] [threads_per_process]
set -e
cd "$(dirname "$0")/.."
BLENDER=${1:-/opt/blender/blender}
P=${2:-2}
TH=${3:-2}
mkdir -p out/frames3d
find out/frames3d -name '*.png' -size 0 -delete
for i in $(seq 1 $P); do
  "$BLENDER" -b out/kurukuru_bus_3d.blend -o "//frames3d/f_####" -F PNG -t $TH -a > "out/frames3d/log_$i.txt" 2>&1 &
  sleep 20
done
wait
echo "done: $(ls out/frames3d/*.png | wc -l) frames"
