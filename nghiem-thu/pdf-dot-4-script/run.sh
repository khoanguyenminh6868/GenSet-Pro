#!/bin/bash
# run.sh <worktree> <id> : dựng cache chữ, chọn tờ lại từ đầu + chèn cn + kiểm chữ + kiểm nhãn
set -e
WT=$1; ID=$2; S=${S:-/tmp/scratchpad}; SC=$S/scr; T=/home/user/wt-tai/pdf-dot-4/text
cd "$WT"
for p in suppliers/datasheets/$ID.json suppliers/cn/$ID.json suppliers/sources/$ID; do git cat-file -e HEAD:$p 2>/dev/null && git checkout -q HEAD -- $p || rm -rf $p; done
git clean -fdq suppliers/sources/$ID 2>/dev/null || true
mkdir -p suppliers/sources/$ID
node $SC/mkcache.mjs $T $ID $S/cache/$ID $S/$ID-u0.txt | head -3
node $SC/from.mjs . $ID $S/$ID-u0.txt > $S/$ID-urls.tsv
node suppliers/sheet-datasheets.mjs $ID --urls $S/$ID-urls.tsv --text-cache $S/cache/$ID --accessed 2026-12-13 --log $S/$ID-log.json
node $SC/ins.mjs . $ID
node $SC/check.mjs . $ID | tail -4
node $SC/label.mjs . $ID | tail -3
