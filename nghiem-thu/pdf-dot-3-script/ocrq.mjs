// node ocrq.mjs <text dir> <out tsv> — hàng đợi OCR đợt 3: mọi tờ tải được (HTTP 200) mà MỌI trang < 80 ký tự không trắng
// (tờ ảnh), và tờ trộn (một số trang ảnh) ghi riêng loại "tron". Cột: ncc, loai, url, sha256, so_trang, trang_anh, model_doan, ten_tep.
// model_doan = mã kiểu chữ + số trong tên tệp (đoán từ TÊN, chưa đọc tờ), rỗng khi tên không có mã.
import fs from "node:fs";
import path from "node:path";
const [, , dir, out] = process.argv;
const rows = [["ncc", "loai", "url", "sha256", "so_trang", "trang_anh", "model_doan", "ten_tep", "trung_voi"]];
const seen = new Map(); // sha256 → URL đầu tiên (bản trùng từng byte: OCR một lần)
const sum = {};
for (const id of fs.readdirSync(dir).sort()) {
  const f = path.join(dir, id, "_index.tsv");
  if (!fs.existsSync(f)) continue;
  for (const l of fs.readFileSync(f, "utf8").split("\n").filter(Boolean)) {
    const c = l.split("\t");
    if (c[1] !== "200") continue;
    const chars = (c[8] || "").split(",").filter((x) => x !== "").map(Number);
    const img = chars.map((n, i) => (n < 80 ? i + 1 : 0)).filter(Boolean);
    const s = (sum[id] = sum[id] || { tai: 0, chu: 0, anh: 0, tron: 0, anhTrang: 0 });
    s.tai++;
    const kind = !chars.length ? "anh" : img.length === chars.length ? "anh" : img.length ? "tron" : "chu";
    s[kind]++;
    if (kind === "chu") continue;
    if (kind === "anh") s.anhTrang += chars.length;
    const name = decodeURIComponent(new URL(c[0]).pathname.split("/").filter(Boolean).pop() || "");
    const guess = (name.replace(/-aid[A-Za-z]+\.pdf$/, "").match(/[A-Z]{1,6}-?\d+[A-Z0-9./-]*/i) || [""])[0].replace(/\.pdf$/i, "");
    const first = seen.get(c[3]);
    if (!first) seen.set(c[3], c[0]);
    rows.push([id, kind, c[0], c[3], chars.length, img.join(","), guess, c[6], first || ""]);
  }
}
fs.writeFileSync(out, rows.map((r) => r.join("\t")).join("\n") + "\n");
for (const [id, s] of Object.entries(sum)) console.log(`${id}\ttải ${s.tai}\tchữ ${s.chu}\tảnh ${s.anh} (${s.anhTrang} trang)\ttrộn ${s.tron}`);
