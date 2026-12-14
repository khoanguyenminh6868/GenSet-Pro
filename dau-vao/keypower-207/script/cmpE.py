# So hai người đọc + trang. python3 -I cmpE.py <work dir> <r1.tsv> <r2.tsv|-> <ocr dir> <field> <out.tsv>
import sys, json, csv
work, r1f, r2f, ocr, field, outf = sys.argv[1:7]
mp = json.load(open(f"{work}/map.json"))
rd = lambda f: {l.split("\t")[0]: l.rstrip("\n").split("\t")[1:] for l in open(f) if l.strip()} if f != "-" else {}
r1, r2 = rd(r1f), rd(r2f)
out = [["mã", "tờ", "ảnh", "người 1", "người 2", "nghi (người 2)", "trang", "hai người trùng", "= trang từng ký tự", "có 0/O", "có I/l", "kết luận"]]
cnt = {}
for code, m in sorted(mp.items(), key=lambda kv: int(kv[1]["id"][1:])):
    d = json.load(open(f"{ocr}/{m['id']}.json"))
    page = d["web"].get(field if field != "engine" else "engine")
    a = r1.get(code, [""])[0]; b = (r2.get(code) or [""])[0]; nb = (r2.get(code) or ["", ""])[1] if len(r2.get(code) or []) > 1 else ""
    same = a == b and a and a != "KHONG_RO"
    exact = a == page
    loose = a.replace(" ", "").upper() == str(page).replace(" ", "").upper()
    o = any(c in a for c in "0O"); il = any(c in a for c in "Il")
    if not same: k = "không nhận: hai người khác"
    elif (o or il) and not exact: k = "không nhận: có 0/O hoặc I/l mà ≠ trang từng ký tự"
    elif not loose: k = "đọc rõ, ≠ trang"
    else: k = "nhận" + (" (luật 0/O)" if o else "") + (" (luật I/l)" if il else "")
    cnt[k] = cnt.get(k, 0) + 1
    out.append([code, m["id"], m["file"], a, b, nb, page, "có" if same else "không", "có" if exact else ("bỏ dấu cách" if loose else "không"), "có" if o else "", "có" if il else "", k])
csv.writer(open(outf, "w"), delimiter="\t", lineterminator="\n").writerows(out)
print(cnt)
