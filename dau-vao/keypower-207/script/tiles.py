# Ghép ảnh cắt thành tấm, nhãn đỏ = mã ngẫu nhiên. python3 -I tiles.py <list.tsv: code\tpath> <outdir> <per-tile>
import sys, os
from PIL import Image, ImageDraw, ImageFont
lst, out, per = sys.argv[1], sys.argv[2], int(sys.argv[3])
items = [l.rstrip("\n").split("\t") for l in open(lst) if l.strip()]
os.makedirs(out, exist_ok=True)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 26)
except Exception:
    font = ImageFont.load_default()
for t in range(0, len(items), per):
    chunk = items[t:t + per]
    ims = [Image.open(p).convert("RGB") for _, p in chunk]
    W = max(i.width for i in ims) + 10
    H = sum(i.height + 40 for i in ims) + 10
    canvas = Image.new("RGB", (W, H), "white")
    d = ImageDraw.Draw(canvas)
    y = 5
    for (code, _), im in zip(chunk, ims):
        d.text((5, y), code, fill=(220, 0, 0), font=font)
        y += 34
        canvas.paste(im, (5, y))
        y += im.height + 6
    canvas.save(os.path.join(out, f"tile-{t // per + 1:02d}.png"))
print(len(items), "ô,", (len(items) + per - 1) // per, "tấm")
