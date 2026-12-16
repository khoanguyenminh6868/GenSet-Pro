#!/bin/bash
cd /tmp/claude-0/s/719204560334/scratchpad
export NODE_USE_ENV_PROXY=1
t=$1
node $t/suppliers/do-gop.mjs $PWD/$t $PWD/$t/suppliers/cn out/$t.json --bidhist $PWD/out/bidhist.json > out/$t.log 2>&1
echo done > out/$t.DONE
