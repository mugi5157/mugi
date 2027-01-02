#!/bin/bash
# 使い方: ./voice.sh ep/名前   台本から声と字幕の時刻を作る。表示される読み(k)を必ず目で確かめる
python3 mk.py "$1" && python3 tts.py && cp timing.json voice.wav script.json "$1/"
