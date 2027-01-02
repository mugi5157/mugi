#!/bin/bash
# まっさらな環境で最初に1回だけ実行する（数分）。音声ソフトと3Dライブラリをそろえる
set -e; cd "$(dirname "$0")"
pip install --break-system-packages -q https://github.com/VOICEVOX/voicevox_core/releases/download/0.16.0/voicevox_core-0.16.0-cp310-abi3-manylinux_2_34_x86_64.whl numpy scipy pillow 2>/dev/null
mkdir -p ort dic st
[ -d ort/voicevox_onnxruntime-linux-x64-1.17.3 ] || curl -sfL https://github.com/VOICEVOX/onnxruntime-builder/releases/download/voicevox_onnxruntime-1.17.3/voicevox_onnxruntime-linux-x64-1.17.3.tgz | tar xz -C ort
[ -d dic/open_jtalk_dic_utf_8-1.11 ] || curl -sfL https://github.com/r9y9/open_jtalk/releases/download/v1.11.1/open_jtalk_dic_utf_8-1.11.tar.gz | tar xz -C dic
[ -s 15.vvm ] || curl -sfL -o 15.vvm https://raw.githubusercontent.com/VOICEVOX/voicevox_vvm/0.16.0/vvms/15.vvm
[ -d node_modules/three ] || npm i --no-save three@0.170.0 playwright-core >/dev/null 2>&1
ls /opt/pw-browsers/chromium_headless_shell >/dev/null && which ffmpeg && echo SETUP_OK
