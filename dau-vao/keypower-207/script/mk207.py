# keypower-207.tsv: mỗi ô soát mắt (việc 2, 3, 4) + kết quả nạp. python3 -I mk207.py <out>
import csv, json, sys
out = sys.argv[1]
load = {r[0]: r for r in csv.reader(open("loadB.tsv"), delimiter="\t")}
rows = [["việc", "tờ", "ô", "người 1", "người 2", "trang", "luật", "ảnh (lượt / tệp)", "kết quả bộ nạp", "n", "lý do / ghi chú", "URL trang", "URL PDF"]]
def ocr(pid): return json.load(open(f"kp/ocr-data/keypower/{pid}.json"))
for r in list(csv.reader(open("cmpE.tsv"), delimiter="\t"))[1:]:
    code, pid, crop, a, b, nb, page, same, exact, o, il, k = r
    L = load.get(pid, ["", "", "", "", ""]); d = ocr(pid)
    rule = " + ".join(x for x in ["0/O" if o else "", "I/l" if il else ""] if x)
    rows.append(["3", pid, "engine", a, b, page, rule, f"49332243948-1 {crop}", L[3], L[2], L[4] if L[3] != "nạp" else k, d["url"], d["pdf"]])
for pid, why in [("p799", "ngoại lệ tường minh: tờ 6KTAA25-G321 ↔ trang 6KTAA25-G32.1 (Khoa 14/12/2026)")]:
    L = load[pid]; d = ocr(pid)
    rows.append(["2", pid, "engine", "6KTAA25-G321", "6KTAA25-G321", d["web"]["engine"], "exception", "49104356111-1 engine-c1-p2-x83-y569.png", L[3], L[2], why, d["url"], d["pdf"]])
for pid in ["p401", "p538"]:
    L = load[pid]; d = ocr(pid)
    rows.append(["3", pid, "engine", "CA6DF2D - 14D" if pid == "p401" else "", "CA6DF2D - 14D" if pid == "p401" else "", d["web"]["engine"], "", "", "không nạp", "",
                 "bộ đọc catalog không nhận mã có dấu cách quanh gạch: 0 bản ghi, bù 0 ô" if pid == "p401" else "bộ đọc không thấy vạch chia cột: không có ô engine để cắt", d["url"], d["pdf"]])
eye = json.load(open("/home/user/wtB/suppliers/ocr-eye-keypower.json"))["cells"]
for e in eye:
    if e.get("run") == "49332675218-1" or e.get("config"):
        L = load.get(e["id"]); d = ocr(e["id"])
        rows.append(["4", e["id"], e["field"], e["reader1"], e["reader2"], d["web"]["model" if e["field"] == "model" else "engine"], "config" if e.get("config") else (e.get("rule", "")[:3] if e.get("rule") else ""),
                     f"{e['run']} {e['crop']}", L[3], L[2], L[4], d["url"], d["pdf"]])
d = ocr("p395")
rows.append(["4", "p395", "engine", "4DX21-45D", "4DX21-45D", d["web"]["engine"], "config (không ghi)", "49104356111-1 engine-c1-p2-x83-y569.png", "không nạp", "", "cấu hình KP-30P@4DX21-45D đã có trang p860 + tờ n1313; tờ p395 thêm 0 ô, bồn 80 L ↔ 90 L (C3)", d["url"], d["pdf"]])
csv.writer(open(out, "w"), delimiter="\t", lineterminator="\n").writerows(rows)
print(len(rows) - 1)
