#!/bin/bash
# 動画の一時置き場。up 動画 → URL を表示 / down → 消す。専用ブランチ tmp-taishoho だけを使う
cd "$(dirname "$0")"; B=tmp-taishoho; R=$(git remote get-url origin)
if [ "$1" = up ]; then D=$(mktemp -d); N=v$(date +%s).mp4; cp "$2" "$D/$N"; cd "$D"; git init -q -b $B; git add .; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "temporary place for a video"; git push -qf "$R" $B || exit 1
  U=https://raw.githubusercontent.com/mugi5157/mugi/$B/$N; sleep 5; curl -s -o c.chk "$U"; cmp c.chk "$N" && echo "URL $U"
else git push -q origin --delete $B && echo removed; fi
