#!/bin/bash
# usage: run.sh <name> <script> <codeTree> [extra args]
S=/tmp/claude-0/s/545631742043/scratchpad; name=$1; script=$2; tree=$3; shift 3
cd $tree
NODE_USE_ENV_PROXY=1 python3 - "$S/out/$name.rusage" node "$script" "$tree" "$tree/suppliers/cn" "$S/out/$name.json" --bidhist "$S/data/bidhist.json" "$@" > "$S/out/$name.log" 2>&1 <<'PY'
import sys,subprocess,resource,json
r=subprocess.run(sys.argv[2:]); 
json.dump({"rc":r.returncode,"maxrss_kb":resource.getrusage(resource.RUSAGE_CHILDREN).ru_maxrss},open(sys.argv[1],"w"))
PY
