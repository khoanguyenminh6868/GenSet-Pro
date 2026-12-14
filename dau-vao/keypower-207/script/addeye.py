# Thêm ô soát mắt việc 2 + 3 vào ocr-eye-keypower.json. python3 -I addeye.py <eye.json> <cmpE.tsv>
import sys, json, csv
eyef, cmpf = sys.argv[1:3]
d = json.load(open(eyef))
have = {(c["id"], c["field"]) for c in d["cells"]}
RUN = "49332243948-1"
new = []
for r in list(csv.reader(open(cmpf), delimiter="\t"))[1:]:
    code, pid, crop, a, b, nb, page, same, exact, o, il, k = r
    if not k.startswith("nhận"): continue
    assert a == b and (pid, "engine") not in have
    c = {"id": pid, "field": "engine", "value": a, "reader1": a, "reader2": b, "crop": crop.split("/")[1], "run": RUN, "date": "14/12/2026"}
    rules = []
    if o: rules.append("0/O cùng nét, Khoa 13/12/2026: hai người đọc trùng + khớp trang (chỉ Keypower)")
    if il: rules.append("I/l cùng điều kiện như 0/O, Khoa 14/12/2026: hai người đọc trùng + khớp trang (chỉ Keypower)")
    if rules: c["rule"] = "; ".join(rules)
    new.append(c)
# p799: ngoại lệ tường minh một tờ (Khoa duyệt 14/12/2026, keypower-233 C3 / keypower-207 việc 2).
new.append({"id": "p799", "field": "engine", "value": "6KTAA25-G321", "reader1": "6KTAA25-G321", "reader2": "6KTAA25-G321", "crop": "engine-c1-p2-x83-y569.png", "run": "49104356111-1", "date": "13/12/2026",
            "exception": {"page": "6KTAA25-G32.1", "approved": "Khoa 14/12/2026", "note": "tờ in \"6KTAA25-G321\", trang \"6KTAA25-G32.1\": coi là cùng động cơ CHỈ cho tờ này; không nới luật dấu chấm chung"}})
d["cells"] += new
d["note"] += " 14/12/2026 (keypower-207 việc 2 + 3, Khoa duyệt): +ô động cơ của 203 tờ cổng nhận, ảnh lượt 49332243948-1 (nhánh tạm tmp/keypower-crops-power-49332243948-1), hai người đọc độc lập trùng từng ký tự; ô có I hoa / l thường nhận theo luật I/l (cùng điều kiện 0/O, chỉ Keypower); `run` / `date` của từng ô; p799 ngoại lệ tường minh `exception`."
json.dump(d, open(eyef, "w"), ensure_ascii=False, indent=1)
print(len(new), len(d["cells"]))
