#!/bin/bash
# 使い方: ./build.sh ep/名前   → main.js を組み立てる
cat core.js props.js "$1/scenes.js" foot.js > main.js && cp "$1/timing.json" timing.json
