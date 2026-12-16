#!/bin/bash
S=/tmp/claude-0/s/545631742043/scratchpad; W=$S/wt
while [ "$(pgrep -fc '^node .*suppliers/do-gop.mjs')" -ge 2 ]; do sleep 20; done; sleep 5
nohup $S/s/run.sh m1794 $W/main/suppliers/do-gop.mjs $W/m1794 >/dev/null 2>&1 &
echo queued > $S/out/QUEUE2-DONE
