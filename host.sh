#!/bin/bash
# 動画の一時置き場。up 動画 → URL を表示 / down → 空にする（ブランチの削除は権限がなく失敗するので、空の内容で上書きする）。専用ブランチ tmp-taishoho だけを使う
cd "$(dirname "$0")"; B=tmp-taishoho; R=$(git remote get-url origin)
if [ "$1" = up ]; then D=$(mktemp -d); N=v$(date +%s).mp4; cp "$2" "$D/$N"; cd "$D"; git init -q -b $B; git add .; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "temporary place for a video"; git push -qf "$R" $B 2>/dev/null || exit 1
  U=https://raw.githubusercontent.com/mugi5157/mugi/$B/$N; sleep 5; curl -s -o c.chk "$U"; cmp c.chk "$N" && echo "URL $U"
else D=$(mktemp -d); cd "$D"; git init -q -b $B; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -q --allow-empty -m "empty (temporary place for a video)"; git push -qf "$R" $B 2>/dev/null; git ls-remote "$R" refs/heads/$B | grep -q "$(git rev-parse HEAD)" && echo removed; fi
