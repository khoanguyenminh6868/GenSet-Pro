# Danh sách ảnh cắt → mã ngẫu nhiên, cắt bỏ phần nhãn (giữ cột giá trị). python3 -I mklist.py <crops dir> <prefix> <out dir> <rows csv> [ids file]
import sys, os, glob, random, json
from PIL import Image
src, prefix, out, rows = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(",")
only = set(open(sys.argv[5]).read().split()) if len(sys.argv) > 5 else None
os.makedirs(os.path.join(out, "cut"), exist_ok=True)
files = []
for pid in sorted(os.listdir(src), key=lambda x: int(x[1:])):
    if only and pid not in only: continue
    for f in sorted(glob.glob(os.path.join(src, pid, "*.png"))):
        row = os.path.basename(f).split("-c")[0]
        if row in rows: files.append((pid, f))
random.seed(20261214 + len(prefix))
codes = random.sample(range(100, 1000), len(files))
mp, lst = {}, []
for (pid, f), c in sorted(zip(files, codes), key=lambda z: z[1]):
    code = f"{prefix}{c}"
    im = Image.open(f)
    cut = im
    p = os.path.join(out, "cut", code + ".png"); cut.save(p)
    mp[code] = {"id": pid, "file": os.path.relpath(f, src)}
    lst.append(f"{code}\t{p}")
json.dump(mp, open(os.path.join(out, "map.json"), "w"), indent=1)
open(os.path.join(out, "list.tsv"), "w").write("\n".join(lst) + "\n")
print(len(lst))
