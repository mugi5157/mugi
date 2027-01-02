#!/bin/bash
# 使い方: ./finish.sh ep/名前 出力.mp4  （p1.mp4 p2.mp4 … が全部そろってから。番号順につなぐ）
node r.mjs q | tail -1 > q.json; cp "$1/voice.wav" voice.wav; PYTHONPATH=. python3 "$1/sfx.py" || exit 1
ls p[0-9].mp4 | sed "s/^/file /" > l.txt
ffmpeg -y -v error -f concat -i l.txt -i mix.wav -map 0:v -map 1:a -c:v copy -af "volume=8.5dB,alimiter=limit=0.84:level=false,aresample=48000" -c:a aac -b:a 192k -movflags +faststart -shortest "$2"
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration -of csv "$2"
ffmpeg -hide_banner -nostats -i "$2" -af ebur128=peak=true:framelog=quiet -f null - 2>&1 | grep -E "I:|Peak:"
rm -rf ck; mkdir ck; ffmpeg -v error -i "$2" -vf "fps=1,scale=300:-1" ck/%03d.jpg; python3 sheet.py m.jpg 11 ck/*.jpg
