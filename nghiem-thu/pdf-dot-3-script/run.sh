#!/bin/bash
# run.sh <worktree> <id> [urls file] : dựng cache chữ, chọn tờ (sheet-datasheets) + chèn cn (ins) + kiểm chữ (check)
set -e
WT=$1; ID=$2; S=/tmp/claude-0/s/105496143948/scratchpad; SC=$S/s3; T=/home/user/wt-tai/pdf-dot-3/text
cd "$WT"
for p in suppliers/datasheets/$ID.json suppliers/cn/$ID.json suppliers/sources/$ID; do git cat-file -e HEAD:$p 2>/dev/null && git checkout -q HEAD -- $p || rm -rf $p; done
git clean -fdq suppliers/sources/$ID 2>/dev/null || true
mkdir -p suppliers/sources/$ID
node $SC/mkcache.mjs $T $ID $S/cache/$ID $S/$ID-u0.txt | head -3
U=${3:-$S/$ID-u0.txt}
node $SC/from.mjs . $ID $U > $S/$ID-urls.tsv
node suppliers/sheet-datasheets.mjs $ID --urls $S/$ID-urls.tsv --text-cache $S/cache/$ID --accessed 2026-12-13 --log $S/$ID-log.json | cut -c1-1500
node $SC/ins.mjs . $ID
node $SC/check.mjs . $ID | tail -6
