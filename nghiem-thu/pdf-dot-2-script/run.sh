#!/bin/bash
# run.sh <worktree> <id> : chọn tờ lại từ đầu + chèn cn + kiểm chữ + kiểm nhãn
set -e
WT=$1; ID=$2; S=/tmp/claude-0/s/885232372912/scratchpad; SC=$S/scr
cd "$WT"
for p in suppliers/datasheets/$ID.json suppliers/cn/$ID.json suppliers/sources/$ID; do git cat-file -e HEAD:$p 2>/dev/null && git checkout -q HEAD -- $p || rm -rf $p; done
git clean -fdq suppliers/sources/$ID 2>/dev/null || true
mkdir -p suppliers/sources/$ID
node $SC/from.mjs . $ID /home/user/wt-tai/pdf-dot-1b/links/$ID.tsv > $S/$ID-urls.tsv
node suppliers/sheet-datasheets.mjs $ID --urls $S/$ID-urls.tsv --text-cache /home/user/wt-tai/pdf-dot-1b/text/$ID --accessed 2026-12-12 --log $S/$ID-log.json
node $SC/ins.mjs . $ID
node $SC/check.mjs . $ID | tail -3
node $SC/label.mjs . $ID | tail -3
