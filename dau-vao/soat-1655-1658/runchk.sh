#!/bin/bash
# usage: runchk.sh <tree>
cd /tmp/claude-0/s/888779305525/scratchpad/$1 || exit 1
L=/tmp/claude-0/s/888779305525/scratchpad/chk/$1
node suppliers/verify.mjs > $L.verify.txt 2>&1; echo "exit $?" >> $L.verify.txt
node --test --test-concurrency=2 suppliers/*.test.mjs > $L.suppliers.txt 2>&1; echo "exit $?" >> $L.suppliers.txt
node --test web/test/*.test.mjs > $L.web.txt 2>&1; echo "exit $?" >> $L.web.txt
node suppliers/quality.mjs --check > $L.quality.txt 2>&1; echo "exit $?" >> $L.quality.txt
node suppliers/tab-to-may-so.mjs > $L.tab.txt 2>&1; echo "exit $?" >> $L.tab.txt
