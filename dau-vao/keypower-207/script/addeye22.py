# Ô soát mắt 22 tờ "cùng máy, khác tên" (Khoa 15/12/2026). python3 -I addeye22.py <eye.json>
import sys, json
eyef = sys.argv[1]
S = "/tmp/claude-0/s/454121217950/scratchpad/"
d = json.load(open(eyef)); m = json.load(open(S + "work2/map.json"))
r1 = {l.split("\t")[0]: l.rstrip("\n").split("\t")[1] for l in open(S + "r1K-doc.tsv") if l.strip()}
r2 = {l.split("\t")[0]: l.rstrip("\n").split("\t")[2] for l in open(S + "r2K-doc.tsv") if l.strip()}
IDS = set("p41 p47 p50 p51 p59 p531 p679 p680 p681 p683 p80 p181 p223 p403 p440 p452 p497 p524 p779 p846 p1107 p1139".split())
assert len(IDS) == 22
have = {(c["id"], c["field"]) for c in d["cells"]}
APP = "Khoa 15/12/2026 (keypower-22: tờ cùng máy, khác tên; qua điều phối)"
new = []
for code, x in sorted(m.items(), key=lambda kv: (int(kv[1]["id"][1:]), kv[1]["file"])):
    pid, f = x["id"], x["file"].split("/")[1]; field = f.split("-c")[0]
    if pid not in IDS or field not in ("model", "engine"): continue
    a, b = r1[code], r2[code]
    assert a == b and (pid, field) not in have, (pid, field)
    page = json.load(open(f"{S}kp/ocr-data/keypower/{pid}.json"))["web"]
    c = {"id": pid, "field": field, "value": a, "reader1": a, "reader2": b, "crop": f, "run": "49332675218-1", "date": "14/12/2026"}
    r = []
    if any(ch in a for ch in "0O"): r.append("0/O cùng nét, Khoa 13/12/2026" + (": tên in trên tờ, chỉ ghi dấu vết (alias)" if field == "model" else ": hai người đọc trùng + khớp trang (chỉ Keypower)"))
    if any(ch in a for ch in "Il"): r.append("I/l cùng điều kiện như 0/O, Khoa 14/12/2026")
    if r: c["rule"] = "; ".join(r)
    if field == "model": c["alias"] = {"page": page["model"], "approved": APP}
    else: assert a == page["engine"], (pid, a, page["engine"])
    new.append(c)
assert len(new) == 44, len(new)
d["cells"] += new
d["note"] += " 15/12/2026 (keypower-22, Khoa duyệt qua điều phối): +ô model (tên in trên tờ, `alias` → model trang) + ô động cơ của 22 tờ cùng máy khác tên (keypower-23-khac-model.md)."
json.dump(d, open(eyef, "w"), ensure_ascii=False, indent=1)
print(len(new), len(d["cells"]))
