#!/bin/bash
# 使い方: ./render.sh 終わりの秒 境目の秒 → p1.mp4 p2.mp4 を2本同時に書き出す（1分で約20分）。境目は場面の切り替わりに合わせる
rm -f p1.mp4 p2.mp4; M=$(python3 -c "print(round($2*30+.49))"); T=$(python3 -c "print(int($1*30))")
nohup node r.mjs v 0 $M p1.mp4 > p1.log 2>&1 &
nohup node r.mjs v $M $T p2.mp4 > p2.log 2>&1 &
echo "frames 0-$M-$T"
