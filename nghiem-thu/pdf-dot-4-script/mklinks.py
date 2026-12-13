import json, subprocess, sys, os
ids = open(sys.argv[1]).read().split()
out = sys.argv[2]
tot = 0
for i in ids:
    d = json.loads(subprocess.check_output(["git", "-C", "/home/user/GenSet-Pro", "show", f"origin/khao-sat/pdf-ncc:khao-sat/ket-qua/{i}.json"]))
    seen = set(); rows = []
    for p in d.get("pdf", []):
        u = p["url"]
        if u in seen: continue
        seen.add(u)
        rows.append(f"{u}\t{p.get('kind','')}\t{p.get('from','')}\t{p.get('size','')}")
    open(os.path.join(out, i + ".tsv"), "w").write("".join(r + "\n" for r in rows))
    mb = sum(int(p.get("size") or 0) for p in d.get("pdf", [])) / 1e6
    print(i, len(rows), round(mb, 1))
    tot += len(rows)
print("tong", tot)
