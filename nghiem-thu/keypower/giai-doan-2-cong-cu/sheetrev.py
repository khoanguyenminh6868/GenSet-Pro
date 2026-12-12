# Ghép ảnh soát mắt của một lượt: python3 -I sheetrev.py <thư mục ảnh cắt> <ocr-data/keypower> <_gate-x.json> <thư mục ra> [ô/trang]
# Mỗi hàng: "mã trường cột: giá trị nhận" + lý do soát, dưới là ảnh cắt hàng bảng (thu 1/2). In danh sách ô thiếu ảnh.
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

crops, data, gate, out = sys.argv[1:5]
per = int(sys.argv[5]) if len(sys.argv) > 5 else 14
os.makedirs(out, exist_ok=True)
g = json.load(open(gate))
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 22)
except Exception:
    font = ImageFont.load_default()
recs = {}
def rec(i):
    if i not in recs:
        recs[i] = json.load(open(os.path.join(data, i + ".json")))
    return recs[i]
rows, missing = [], []
for c in g["review"]:
    i, k, col = c["id"], c["key"], c["col"]
    d = os.path.join(crops, i)
    files = [f for f in (os.listdir(d) if os.path.isdir(d) else []) if f.startswith(f"{k}-c{col}-")]
    j = rec(i).get("judge", {})
    keep = (j.get("keep", {}).get(k) or [None, None])
    v = keep[col - 1] if col - 1 < len(keep) else None
    if v is None and c.get("value") is not None:
        v = f"(pending) {c['value']}"
    if v is None:
        v = "∅ " + str(j.get("drop", {}).get(k + ("#2" if col == 2 else ""), j.get("drop", {}).get(k, "")))[:80]
    web = rec(i).get("web", {})
    label = f"{i} {k} c{col}: {v}    [{c['why'][:40]}]"
    if not files:
        missing.append(label)
        continue
    # Cùng hàng (mã + trường) đã có ảnh: ghép nhãn, không lặp ảnh (ảnh cắt chứa cả hai cột).
    if rows and rows[-1][2] == (i, k):
        rows[-1] = (rows[-1][0].split("    [")[0] + f" | c{col}: {v}", rows[-1][1], (i, k))
        continue
    im = Image.open(os.path.join(d, sorted(files)[0])).convert("RGB")
    im = im.resize((max(1, im.width // 2), max(1, im.height // 2)))
    rows.append((label, im, (i, k)))
# Hai cột mỗi trang, mỗi cột `per` ô; nhãn chữ nhỏ, ảnh cắt rộng tối đa 560 px.
CW, COLS = 680, 2
small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 17) if hasattr(font, "path") else font
pages = [rows[x:x + per * COLS] for x in range(0, len(rows), per * COLS)]
for n, page in enumerate(pages):
    cols = [page[c * per:(c + 1) * per] for c in range(COLS)]
    hs = [sum(24 + min(im.height, 140) + 6 for _, im, _ in col) for col in cols]
    sheet = Image.new("RGB", (CW * COLS, max(hs) or 10), "white")
    dr = ImageDraw.Draw(sheet)
    for c, col in enumerate(cols):
        y, x0 = 0, c * CW
        for label, im, _ in col:
            dr.text((x0 + 3, y), label[:78], fill=(200, 0, 0), font=small)
            y += 24
            sheet.paste(im.crop((0, 0, min(im.width, 560), min(im.height, 140))), (x0, y))
            y += min(im.height, 140) + 6
        dr.line([(x0 + CW - 2, 0), (x0 + CW - 2, sheet.height)], fill=(0, 0, 255), width=2)
    sheet.save(os.path.join(out, f"page{n:03d}.png"))
print(f"{len(rows)} ô có ảnh, {len(pages)} trang; {len(missing)} ô không có ảnh")
for m in missing:
    print("THIẾU ẢNH:", m)
