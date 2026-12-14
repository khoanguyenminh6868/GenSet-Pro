// node mkshow.mjs <ocr/out/koten-power> > show.tsv — vùng bảng (theo hộp chữ lượt A của các dòng có mã tổ máy) của mọi trang catalogue,
// cả trang tờ đơn. Toạ độ điểm ảnh của ảnh A.
import fs from "node:fs";
import path from "node:path";
const dir = process.argv[2];
const out = [];
for (const s of fs.readdirSync(dir)) {
  const m = JSON.parse(fs.readFileSync(path.join(dir, s, "meta.json"), "utf8"));
  const name = decodeURIComponent(m.url.split("/").pop());
  for (let p = 1; p <= m.pages; p++) {
    const W = m.pageMeta[p - 1]?.A?.w, H = m.pageMeta[p - 1]?.A?.h;
    if (/Data Sheet/.test(name)) { out.push([`${name.slice(0, 6)}-p${p}`, "koten-power", s, p, 0, 0, W, Math.round(H * 0.62), 150]); continue; }
    const rows = fs.readFileSync(path.join(dir, s, `p${p}.A.tsv`), "utf8").split("\n").slice(1).map((l) => l.split("\t"))
      .filter((c) => c[11] && /^K[A-Za-z]{1,3}[0-9OoSsIl]{2,4}D[S56G]$/.test(c[11].replace(/[|]/g, "")));
    if (!rows.length) continue;
    const y0 = Math.min(...rows.map((c) => +c[7])), y1 = Math.max(...rows.map((c) => +c[7] + +c[9]));
    const x0 = Math.min(...rows.map((c) => +c[6]));
    out.push([`${name.replace(/ Silent Diesel Generator Set/, "").replace(/\W+/g, "_")}-p${p}`, "koten-power", s, p, Math.max(0, x0 - 40), Math.max(0, y0 - 140), W, Math.min(H, y1 + 30), 200]);
  }
}
console.log(out.map((r) => r.join("\t")).join("\n"));
