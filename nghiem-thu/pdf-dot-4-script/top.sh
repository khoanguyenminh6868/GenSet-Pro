#!/bin/bash
# top.sh <tag> <branch worktree> : đo top 30 gốc (main, một lần, lưu bidhist) rồi nhánh, tuần tự
S=/tmp/claude-0/s/954585241785/scratchpad/top; TAG=$1; WT=$2
mkdir -p $S
cd /home/user/wt-main
if [ ! -f $S/base.json ]; then
  NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs /home/user/wt-main /home/user/wt-main/suppliers/cn $S/base.json --save-bidhist $S/bidhist.json > $S/base.log 2>&1 || { echo "base lỗi"; exit 1; }
fi
cd $WT
NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs $WT $WT/suppliers/cn $S/$TAG.json --bidhist $S/bidhist.json > $S/$TAG.log 2>&1 || { echo "$TAG lỗi"; exit 1; }
echo xong
