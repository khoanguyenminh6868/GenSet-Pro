# Ô soát mắt việc 4. python3 -I addeye4.py <eye.json> <work2/map.json> <r1K> <r2K>
import sys, json
eyef, mapf, r1f, r2f = sys.argv[1:5]
d = json.load(open(eyef)); m = json.load(open(mapf))
r1 = {l.split("\t")[0]: l.rstrip("\n").split("\t")[1] for l in open(r1f) if l.strip()}
r2 = {l.split("\t")[0]: l.rstrip("\n").split("\t")[2] for l in open(r2f) if l.strip()}
V4 = set("p93 p112 p113 p126 p127 p177 p228 p231 p270 p272 p286 p288 p289 p338 p340 p442 p455 p459 p503 p686 p765 p816 p989 p990 p991 p1006 p1008".split())
have = {(c["id"], c["field"]) for c in d["cells"]}
RUN = "49332675218-1"
def rules(v):
    r = []
    if any(c in v for c in "0O"): r.append("0/O cùng nét, Khoa 13/12/2026: hai người đọc trùng + khớp trang (chỉ Keypower)")
    if any(c in v for c in "Il"): r.append("I/l cùng điều kiện như 0/O, Khoa 14/12/2026: hai người đọc trùng + khớp trang (chỉ Keypower)")
    return "; ".join(r)
new = []
for code, x in sorted(m.items(), key=lambda kv: (int(kv[1]["id"][1:]), kv[1]["file"])):
    pid, f = x["id"], x["file"].split("/")[1]
    field = f.split("-c")[0]
    if pid not in V4 or field not in ("model", "engine"): continue
    a, b = r1[code], r2[code]
    if a != b or (pid, field) in have: print("bỏ", pid, field, a, b); continue
    c = {"id": pid, "field": field, "value": a, "reader1": a, "reader2": b, "crop": f, "run": RUN, "date": "14/12/2026"}
    if rules(a): c["rule"] = rules(a)
    new.append(c)
CFG = {"approved": "Khoa 13/12/2026 (cấu hình riêng <model>@<động cơ>), mã duyệt 14/12/2026 (keypower-207 việc 4)"}
for pid, v in [("p410", "CA6DM3J-46DG33"), ("p489", "P158LC"), ("p496", "DP222CB")]:
    assert (pid, "engine") not in have
    new.append({"id": pid, "field": "engine", "value": v, "reader1": v, "reader2": v, "crop": "engine-c1-p2-x83-y569.png", "run": "49104356111-1", "date": "13/12/2026", "config": CFG})
d["cells"] += new
d["note"] += " 14/12/2026 (keypower-207 việc 4, Khoa duyệt): +ô model / động cơ của 27 tờ cổng loại vì đọc sai ô model (ảnh lượt 49332675218-1, nhánh tạm tmp/keypower-crops-power-49332675218-1; hai người đọc trùng): ô model thay chữ OCR rồi chạy lại cổng; +3 ô động cơ cấu hình riêng `config` (p410 p489 p496, soát #1644; p395 không: cấu hình KP-30P@4DX21-45D đã có tờ n1313, tờ p395 chỉ thêm bồn 80 L ↔ 90 L)."
json.dump(d, open(eyef, "w"), ensure_ascii=False, indent=1)
print(len(new), len(d["cells"]))
