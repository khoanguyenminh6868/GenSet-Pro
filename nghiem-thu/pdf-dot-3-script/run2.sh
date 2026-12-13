#!/bin/bash
# run2.sh <worktree> <id> <cache dir> <urls file> : chọn tờ từ chữ (cache trỏ thẳng thư mục chữ nhánh tải), ins, check
set -e
WT=$1; ID=$2; CACHE=$3; U=$4; S=/tmp/claude-0/s/105496143948/scratchpad; SC=$S/s3
cd "$WT"
for p in suppliers/datasheets/$ID.json suppliers/cn/$ID.json suppliers/sources/$ID; do git cat-file -e HEAD:$p 2>/dev/null && git checkout -q HEAD -- $p || rm -rf $p; done
git clean -fdq suppliers/sources/$ID 2>/dev/null || true
mkdir -p suppliers/sources/$ID
node $SC/from.mjs . $ID $U > $S/$ID-urls.tsv
node suppliers/sheet-datasheets.mjs $ID --urls $S/$ID-urls.tsv --text-cache $CACHE --accessed 2026-12-13 --log $S/$ID-log.json | cut -c1-1500
node $SC/ins.mjs . $ID
node $SC/check.mjs . $ID | tail -6
