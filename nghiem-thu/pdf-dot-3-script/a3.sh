#!/bin/bash
# a3.sh <worktree>: lượt 1 mọi link (u0) → tờ nhận → lượt sau chỉ các tờ đó, tới khi tập tờ nhận không đổi (bảng tờ cũ cùng URL
# chỉ bị thay khi tờ của URL đó được nhận). Log lượt 1: lees-a3-log1.json, lượt cuối: lees-power-log.json.
set -e
WT=$1; S=/tmp/claude-0/s/672769130715/scratchpad; SC=$S/s3; T=/home/user/wt-tai/pdf-dot-3/text/lees-power
bash $SC/run2.sh $WT lees-power $T $S/lees-u0.txt | tail -3 | cut -c1-300
cp $S/lees-power-log.json $S/lees-a3-log1.json
prev=$S/lees-u0.txt
for i in 1 2 3 4 5 6; do
  node $SC/taken.mjs $S/lees-power-log.json $S/lees-a3-u$i.txt
  if cmp -s <(sort $prev) <(sort $S/lees-a3-u$i.txt); then echo "ổn định ở lượt $i"; break; fi
  bash $SC/run2.sh $WT lees-power $T $S/lees-a3-u$i.txt | tail -2 | cut -c1-300
  prev=$S/lees-a3-u$i.txt
done
