#!/bin/bash
# run3.sh <worktree> <id> [urls file] : dựng cache chữ, chọn tờ lại từ đầu + chèn cn + kiểm chữ
set -e
WT=$1; ID=$2; S=/tmp/claude-0/s/710776586862/scratchpad; SC=$S/s; T=/home/user/wt-tai/pdf-dot-4/text
cd "$WT"
for p in suppliers/datasheets/$ID.json suppliers/cn/$ID.json suppliers/sources/$ID; do git cat-file -e HEAD:$p 2>/dev/null && git checkout -q HEAD -- $p || rm -rf $p; done
git clean -fdq suppliers/sources/$ID 2>/dev/null || true
mkdir -p suppliers/sources/$ID
node $SC/mkcache.mjs $T $ID $S/cache/$ID $S/$ID-u0.txt | head -5
U=${3:-$S/$ID-u0.txt}
node $SC/from.mjs . $ID $U > $S/$ID-urls.tsv
node suppliers/sheet-datasheets.mjs $ID --urls $S/$ID-urls.tsv --text-cache $S/cache/$ID --accessed 2026-12-13 --log $S/$ID-log.json | cut -c1-1500
node $SC/ins.mjs . $ID
node $SC/check.mjs . $ID | tail -6
