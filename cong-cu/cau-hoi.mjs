// Sổ câu hỏi chờ Khoa (Khoa 14/12/2026: câu hỏi của phiên con từng bị sót).
//   node cong-cu/cau-hoi.mjs              gộp cau-hoi/*.md → CAU-HOI-CHO-KHOA.md, liệt kê câu chưa hỏi / chưa đáp, báo cáo có câu chưa đưa vào
//   node cong-cu/cau-hoi.mjs --da-doc a.md b.md   đã đưa hết câu của báo cáo a.md, b.md vào cau-hoi/ (hoặc đã xét, không có câu nào)
//   node cong-cu/cau-hoi.mjs --moc        đánh dấu đã đọc MỌI báo cáo hiện có (chỉ dùng lúc lập sổ)
// Thoát 1 khi còn câu chưa hỏi Khoa hoặc còn báo cáo chưa xét.
//
// Mỗi phiên một tệp cau-hoi/<tên phiên>.md (tránh xung đột git), mỗi câu MỘT dòng:
//   - [ ] C1 | chặn: #1690 | câu hỏi, đủ nghĩa khi đọc riêng | đề xuất
// Điều phối đổi dấu: [ ] chưa hỏi → [h] đã hỏi, chờ đáp → [x] đã đáp, đã giao việc.
// Dòng [x] bị XOÁ ở lượt chạy kế (Khoa 14/12/2026: trả lời xong thì xoá); tệp hết câu thì xoá cả tệp. Câu trả lời phải nằm trong
// brief / sổ / bộ nhớ TRƯỚC khi đổi dấu.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "cau-hoi"), SEEN = path.join(DIR, "_da-doc.json"), OUT = path.join(ROOT, "CAU-HOI-CHO-KHOA.md");
const SCAN = ["nghiem-thu", "trang-thai"];
const HEAD = /câu[^\n]{0,40}(khoa|quyết)|chờ (khoa|quyết)/i;
const NONE = /(chờ khoa|câu[^\n:]{0,40})[^\n:]{0,20}:\s*\**\s*(không|chưa có|0 câu|–|-)\s*[.*]*\s*$/i;
const ITEM = /^\s*- \[( |h|x)\]\s*(.+)$/i;

// Phần câu hỏi của một báo cáo: từ dòng tiêu đề "Câu cần Khoa quyết" / "Chờ Khoa" tới tiêu đề kế hay tối đa 40 dòng.
export function questionText(text) {
  const lines = text.split(/\r?\n/), out = [];
  for (let i = 0; i < lines.length; i++) {
    if (!HEAD.test(lines[i]) || NONE.test(lines[i])) continue;
    out.push(lines[i].trim());
    let j = i + 1;
    for (; j < lines.length && j <= i + 40 && !/^(#|---)/.test(lines[j]); j++) if (lines[j].trim()) out.push(lines[j].trim());
    i = j - 1;
  }
  return out.join("\n");
}
const hashOf = (t) => crypto.createHash("sha1").update(t).digest("hex").slice(0, 16);

export function reportsOf(root = ROOT) {
  const out = [];
  for (const d of SCAN) {
    const p = path.join(root, d);
    if (!fs.existsSync(p)) continue;
    for (const f of fs.readdirSync(p)) {
      if (!f.endsWith(".md")) continue;
      const q = questionText(fs.readFileSync(path.join(p, f), "utf8"));
      if (q) out.push({ file: `${d}/${f}`, hash: hashOf(q) });
    }
  }
  return out;
}
export function itemsOf(dir = DIR) {
  const items = [], bad = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md")).sort()) {
    for (const line of fs.readFileSync(path.join(dir, f), "utf8").split(/\r?\n/)) {
      const m = ITEM.exec(line);
      if (m) items.push({ file: f, state: m[1].toLowerCase(), text: m[2].trim() });
      else if (/^\s*-\s/.test(line)) bad.push(`${f}: ${line.trim().slice(0, 100)}`);
    }
  }
  return { items, bad };
}

// Xoá câu đã đáp; trả về số dòng đã xoá.
export function dropAnswered(dir = DIR) {
  let n = 0;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".md"))) {
    const p = path.join(dir, f), lines = fs.readFileSync(p, "utf8").split(/\r?\n/), keep = lines.filter((l) => !/^\s*- \[x\]/i.test(l));
    if (keep.length === lines.length) continue;
    n += lines.length - keep.length;
    if (keep.some((l) => /^\s*- /.test(l))) fs.writeFileSync(p, keep.join("\n"));
    else fs.rmSync(p);
  }
  return n;
}

function main() {
  fs.mkdirSync(DIR, { recursive: true });
  const gone = dropAnswered();
  const seen = fs.existsSync(SEEN) ? JSON.parse(fs.readFileSync(SEEN, "utf8")) : {};
  const reports = reportsOf(), args = process.argv.slice(2);
  const save = () => fs.writeFileSync(SEEN, JSON.stringify(Object.fromEntries(Object.entries(seen).sort(([a], [b]) => (a < b ? -1 : 1))), null, 1) + "\n");
  if (args[0] === "--moc") { for (const r of reports) seen[r.file] = r.hash; save(); }
  if (args[0] === "--da-doc") {
    for (const a of args.slice(1)) {
      const hit = reports.filter((r) => r.file === a || r.file.endsWith("/" + a));
      if (!hit.length) console.log(`KHÔNG THẤY báo cáo có câu hỏi: ${a}`);
      for (const r of hit) seen[r.file] = r.hash;
    }
    save();
  }
  const { items, bad } = itemsOf(), by = (s) => items.filter((x) => x.state === s);
  const todo = reports.filter((r) => seen[r.file] !== r.hash);
  const list = (xs) => (xs.length ? xs.map((x) => `- ${x.file.replace(/\.md$/, "")} · ${x.text}`) : ["- (không có)"]);
  fs.writeFileSync(OUT, ["# Câu hỏi chờ Khoa", "", "Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.", "",
    `## Chưa hỏi Khoa (${by(" ").length})`, ...list(by(" ")), "", `## Đã hỏi, chờ Khoa đáp (${by("h").length})`, ...list(by("h")), "",
    `## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (${todo.length})`, ...(todo.length ? todo.map((r) => `- ${r.file}`) : ["- (không có)"]), ""].join("\n"));
  console.log(`chưa hỏi ${by(" ").length} · chờ đáp ${by("h").length} · vừa xoá ${gone} câu đã đáp · báo cáo chưa xét ${todo.length}`);
  for (const x of by(" ")) console.log(`  CHƯA HỎI ${x.file}: ${x.text.slice(0, 160)}`);
  for (const r of todo) console.log(`  CHƯA XÉT ${r.file}`);
  for (const b of bad) console.log(`  SAI MẪU ${b}`);
  process.exitCode = by(" ").length || todo.length || bad.length ? 1 : 0;
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
