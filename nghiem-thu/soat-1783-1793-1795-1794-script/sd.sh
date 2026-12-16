#!/bin/bash
S=/tmp/claude-0/s/545631742043/scratchpad; W=$S/wt
cd $W/m1793 && nice node suppliers/spec-diff.mjs $W/main $W/m1793 --out $S/out/sd/1793.txt --md $S/out/sd/1793.md > $S/out/sd/1793.log 2>&1
cd $W/m1795 && nice node suppliers/spec-diff.mjs $W/m1793 $W/m1795 --out $S/out/sd/1795.txt --md $S/out/sd/1795.md > $S/out/sd/1795.log 2>&1
cd $W/m1794 && nice node suppliers/spec-diff.mjs $W/m1789 $W/m1794 --out $S/out/sd/1794.txt --md $S/out/sd/1794.md > $S/out/sd/1794.log 2>&1
echo done > $S/out/sd/DONE
