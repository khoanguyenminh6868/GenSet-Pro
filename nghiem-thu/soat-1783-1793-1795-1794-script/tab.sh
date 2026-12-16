#!/bin/bash
S=/tmp/claude-0/s/545631742043/scratchpad
for t in m1795 m1794; do (cd $S/wt/$t && nice node suppliers/tab-to-may-so.mjs --tsv $S/out/tab-$t.tsv > $S/out/tab-$t.log 2>&1); done
echo done > $S/out/tab-DONE
