# Chọn ô cần đọc lượt 2 → danh sách mã ngẫu nhiên. python3 -I sel2.py <crops2> <out>
import sys, os, glob, random, json
src, out = sys.argv[1:3]
V4 = "p93 p112 p113 p126 p127 p177 p228 p231 p270 p272 p286 p288 p289 p338 p340 p442 p455 p459 p503 p686 p765 p816 p989 p990 p991 p1006 p1008".split()
V1 = "p41 p47 p50 p51 p59 p80 p178 p181 p223 p403 p440 p452 p497 p524 p531 p679 p680 p681 p683 p779 p846 p1107 p1113 p1139".split()
extra = {"p50": ["engStandby"], "p51": ["engStandby"], "p80": ["fuel", "fuel100"], "p178": ["disp", "fuel50", "width-c1", "width-c2"], "p181": ["engStandby"],
         "p403": ["height-c2", "weight-c1", "fuel100"], "p440": ["length-c1", "fuel50"], "p497": ["bore", "fuel100"], "p524": ["tank-c1", "tank-c2", "fuel100"],
         "p531": ["power-c2", "engStandby", "fuel75"], "p680": ["engStandby"], "p681": ["engStandby"], "p683": ["width-c1", "disp", "fuel100"],
         "p779": ["tank-c1", "disp", "fuel100", "fuel75"], "p846": ["power-c1", "width-c1", "width-c2", "disp"], "p1107": ["height-c2", "fuel75"], "p1113": ["disp"], "p1139": ["power-c1"]}
pick = []
for pid in V4 + V1:
    want = ["model-c1", "engine-c1"] + extra.get(pid, [])
    for w in want:
        k = w if "-c" in w else w + "-c1"
        fs = glob.glob(os.path.join(src, pid, k + "-*.png"))
        if len(fs) != 1: print("thiếu", pid, k); continue
        pick.append((pid, fs[0]))
random.seed(1214)
codes = random.sample(range(100, 1000), len(pick))
os.makedirs(out, exist_ok=True)
mp = {}; lst = []
for (pid, f), c in sorted(zip(pick, codes), key=lambda z: z[1]):
    code = f"K{c}"; mp[code] = {"id": pid, "file": os.path.relpath(f, src)}; lst.append(f"{code}\t{f}")
json.dump(mp, open(os.path.join(out, "map.json"), "w"), indent=1)
open(os.path.join(out, "list.tsv"), "w").write("\n".join(lst) + "\n")
print(len(lst))
