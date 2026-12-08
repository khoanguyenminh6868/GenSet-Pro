#!/bin/bash
S=/tmp/claude-0/s/591889989087/scratchpad; F=$S/wt/mut/suppliers/config-bot.mjs
git -C $S/wt/mut checkout -q -- suppliers/config-bot.mjs
python3 - "$F" "$2" "$3" <<'PY'
import sys; p,o,n=sys.argv[1:4]; s=open(p).read()
assert s.count(o)==1, ("count", s.count(o)); open(p,'w').write(s.replace(o,n))
PY
cd $S/wt/mut/suppliers && r=$(node --test --test-name-pattern="PR 3b" composed.test.mjs 2>&1 | grep -E "^# (pass|fail)|^not ok" | sed 's/ - PR 3b \(N[0-9]\).*/ \1/' | tr '\n' ' '); echo "$1: $r"
git -C $S/wt/mut checkout -q -- suppliers/config-bot.mjs
