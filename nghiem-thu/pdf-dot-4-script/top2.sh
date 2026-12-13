#!/bin/bash
# top2.sh <tag> <worktree> [base tag] : đo top 30 của một cây (tuần tự). Lượt đầu (không có bidhist) lưu bidhist dùng chung.
S=/tmp/claude-0/s/710776586862/scratchpad/top; TAG=$1; WT=$2
mkdir -p $S
cd $WT
if [ ! -f $S/bidhist.json ]; then
  NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs $WT $WT/suppliers/cn $S/$TAG.json --save-bidhist $S/bidhist.json > $S/$TAG.log 2>&1 || { echo "$TAG lỗi"; exit 1; }
else
  NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs $WT $WT/suppliers/cn $S/$TAG.json --bidhist $S/bidhist.json > $S/$TAG.log 2>&1 || { echo "$TAG lỗi"; exit 1; }
fi
echo xong $TAG
