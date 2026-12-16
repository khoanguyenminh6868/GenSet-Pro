#!/bin/bash
S=/tmp/claude-0/s/545631742043/scratchpad; W=$S/wt
run() { nohup $S/s/run.sh "$@" >/dev/null 2>&1 & }
wait_slot() { while [ "$(pgrep -fc '^node .*suppliers/do-gop.mjs')" -ge 2 ]; do sleep 20; done; sleep 5; }
wait_slot; run main-bot $W/p1783/suppliers/do-gop.mjs $W/main --text bot --hsmt $S/data/hsmt.json
wait_slot; run m1793 $W/main/suppliers/do-gop.mjs $W/m1793
wait_slot; run m1795 $W/main/suppliers/do-gop.mjs $W/m1795
wait_slot; run m1789 $W/main/suppliers/do-gop.mjs $W/m1789
wait_slot; run m1794 $W/main/suppliers/do-gop.mjs $W/m1794
echo queued > $S/out/QUEUE-DONE
