# Ghép kết quả đọc ảnh vào v1out.tsv → keypower-23-khac-model.tsv
import csv, json, sys
out = sys.argv[1]
m = json.load(open("work2/map.json"))
r1 = {l.split("\t")[0]: l.rstrip("\n").split("\t")[1] for l in open("r1K-doc.tsv") if l.strip()}
r2 = {l.split("\t")[0]: l.rstrip("\n").split("\t")[2] for l in open("r2K-doc.tsv") if l.strip()}
eye = {}
for c, x in m.items():
    f = x["file"].split("/")[1]; fld = f.split("-c")[0]; col = int(f.split("-c")[1].split("-")[0])
    v = r1[c] if r1[c] == r2[c] else f"KHÁC: {r1[c]} / {r2[c]}"
    if " | " in v:  # hàng hai cột: lấy đúng cột
        v = v.split(" | ")[col - 1]
    eye[(x["id"], fld, col)] = v
rows = list(csv.reader(open("v1out.tsv"), delimiter="\t"))
h = rows[0][:11] + ["đọc ảnh 14/12 (hai người trùng)"] + rows[0][11:]
o = [h]
for r in rows[1:]:
    fld = "model" if r[6] == "model" else r[6]
    o.append(r[:11] + [eye.get((r[0], fld, int(r[7])), "")] + r[11:])
# ô model không có trong v1out (không thuộc FIELDS) → thêm dòng
for (pid, fld, col), v in sorted(eye.items()):
    if fld == "model" and pid in {r[0] for r in rows[1:]}:
        d = next(r for r in rows[1:] if r[0] == pid)
        o.append([pid, d[1], d[2], d[3], d[4], d[5], "model", "1", d[3], "", "", v] + [""] * 6)
csv.writer(open(out, "w"), delimiter="\t", lineterminator="\n").writerows(o)
print(len(o) - 1)
