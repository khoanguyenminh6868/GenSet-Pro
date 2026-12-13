// So số của tab "Tổ máy" (web/to-may.js) với bản chuẩn trên MỌI model tổ máy (tab-to-may, Khoa duyệt 12/12/2026).
//   node suppliers/tab-to-may-so.mjs [--std <thư mục --out của spec-standard.mjs>] [--tsv <tệp lệch>]
// Danh sách của tab dựng từ danh mục trên máy (catalog.js build → GenbidToMay.indexOf), chi tiết đọc bản chuẩn: hai bên phải ra
// cùng tập model, cùng tên, cùng mục công suất (mức, kVA, kW, Hz), tần số, động cơ / đầu phát lắp kèm; chi tiết vẽ ĐỦ mọi mục của
// doc (mỗi mục một dòng, chữ số + đơn vị có trong HTML). In số lệch từng loại; 0 lệch thì thoát 0.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
for (const f of ["conversions.js", "catalog.js", "spec-norm.js", "to-may.js"]) await import(pathToFileURL(path.join(ROOT, "..", "web", f)).href);
const CAT = globalThis.GenbidCatalog, TM = globalThis.GenbidToMay;
const opt = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };

const dir = path.join(ROOT, "cn");
const list = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s && s.status !== "incomplete");
const t0 = Date.now();
// Trang dựng danh mục theo thứ tự TÊN NCC (supAll của index.html), bản chuẩn theo id: `--order ten` dựng như trang (tên tiếng Anh →
// tiếng Trung → id; tên gọi do người dùng đặt không có ở đây), `--order nguoc` đảo id, để thấy thứ tự NCC không đổi số trên màn.
const order = opt("--order");
const pageList = order === "ten" ? list.slice().sort((a, b) => String(a.names?.en || a.names?.zh || a.id).localeCompare(String(b.names?.en || b.names?.zh || b.id)))
  : order === "nguoc" ? list.slice().reverse() : list;
const built = CAT.build(pageList);
const rows = TM.indexOf(built, CAT.gensetKeyOf);
console.log(`danh mục: ${rows.length} dòng tổ máy (NCC + model + động cơ) = ${TM.countsOf(rows).models} model, ${new Set(rows.map((r) => r.sid)).size} NCC (${Date.now() - t0} ms)`);

let docs, partDocs = null;
if (opt("--std")) {
  docs = fs.readdirSync(opt("--std")).filter((f) => f.startsWith("genset-")).map((f) => JSON.parse(fs.readFileSync(path.join(opt("--std"), f), "utf8")));
} else {
  const { standardOf } = await import("./spec-standard.mjs");
  const all = standardOf(list, order ? {} : { built });
  docs = all.filter((d) => d.part === "genset");
  partDocs = new Map(all.filter((d) => d.part !== "genset").map((d) => [d.id, d]));
}
const std = new Map();
for (const d of docs) for (const [k, m] of Object.entries(d.models)) std.set(`${d.supplierId}|${k}`, m);
console.log(`bản chuẩn: ${std.size} model tổ máy, ${docs.length} doc`);

const bad = { chiCoDanhMuc: [], chiCoBanChuan: [], ten: [], congSuat: [], tanSo: [], dongCo: [], dauPhat: [], boDieuKhien: [], chiTiet: [] };
const set = (xs) => JSON.stringify([...new Set(xs)].sort());
const byId = new Map(rows.map((r) => [r.id, r]));
for (const id of byId.keys()) if (!std.has(id)) bad.chiCoDanhMuc.push(id);
let values = 0, shown = 0;
for (const [id, m] of std) {
  const r = byId.get(id);
  // Chi tiết: mọi mục của doc có một dòng, chữ của nó có trong HTML.
  const n = Object.values(m.fields).reduce((a, xs) => a + xs.length, 0), c = TM.shownCount(m);
  values += n; shown += c;
  const html = TM.detailHtml(r, m, { supName: (x) => x, country: (x) => x, srcUrl: () => "" });
  const miss = TM.FIELDS.flatMap((f) => TM.itemsOf(f.id, m.fields[f.id], { supName: (x) => x, country: (x) => x })).filter((x) => !html.includes(TM.esc(x.text)));
  const unknown = Object.keys(m.fields).filter((f) => !TM.FIELDS.some((x) => x.id === f));
  if (n !== c || miss.length || unknown.length) bad.chiTiet.push(`${id}\tmục ${n}, vẽ ${c}${miss.length ? `, thiếu chữ: ${miss.map((x) => x.text).join(" | ")}` : ""}${unknown.length ? `, trường lạ: ${unknown}` : ""}`);
  if (!r) { bad.chiCoBanChuan.push(id); continue; }
  if (r.model !== m.model) bad.ten.push(`${id}\t${r.model}\t${m.model}`);
  const pw = (m.fields.power || []).map((x) => `${x.value.rating} ${x.value.kva} ${x.value.kw} ${x.value.hz}`);
  if (set(pw) !== set(r.power.map((p) => `${p.rating} ${p.kva} ${p.kw} ${p.hz}`))) bad.congSuat.push(`${id}\t${set(r.power.map((p) => `${p.rating} ${p.kva} ${p.kw} ${p.hz}`))}\t${set(pw)}`);
  if (set((m.fields.frequency || []).map((x) => x.value)) !== set(r.freq)) bad.tanSo.push(`${id}\t${set(r.freq)}\t${set((m.fields.frequency || []).map((x) => x.value))}`);
  if (set((m.fields.engine_model || []).map((x) => TM.joinKey(x.value))) !== set(r.engines.map((x) => TM.joinKey(x.model)))) bad.dongCo.push(`${id}\t${set(r.engines.map((x) => x.model))}\t${set((m.fields.engine_model || []).map((x) => x.value))}`);
  if (set((m.fields.alternator_model || []).map((x) => TM.joinKey(x.value))) !== set(r.alternators.map((x) => TM.joinKey(x.model)))) bad.dauPhat.push(`${id}\t${set(r.alternators.map((x) => x.model))}\t${set((m.fields.alternator_model || []).map((x) => x.value))}`);
  if (set((m.fields.controller_model || []).map((x) => TM.joinKey(x.value))) !== set(r.controllers.map((x) => TM.joinKey(x.text)))) bad.boDieuKhien.push(`${id}\t${set(r.controllers.map((x) => x.text))}\t${set((m.fields.controller_model || []).map((x) => x.value))}`);
}
console.log(`chi tiết: ${values} giá trị bản chuẩn, vẽ ${shown}`);
// Khối thông số bộ phận của chi tiết (PR 2 to-may-tach-dong-co): mọi động cơ / đầu phát của mọi dòng có doc `<part>:<khoá>` (khoá danh
// mục = khoá doc), khối vẽ đủ mục của doc. Chỉ khi dựng bản chuẩn tại chỗ (không --std).
if (partDocs) {
  bad.boPhan = [];
  let refs = 0, items = 0, drawn = 0;
  const done = new Set();
  for (const r of rows) for (const [part, list] of [["engine", r.engines], ["alternator", r.alternators]]) for (const m of list) {
    refs++;
    const d = partDocs.get(`${part}:${m.key}`);
    if (!d) { bad.boPhan.push(`${r.id}\t${part}:${m.key} không có doc`); continue; }
    if (done.has(d.id)) continue;
    done.add(d.id);
    const html = TM.partHtml(part, d, { country: (x) => x });
    for (const f of TM.PART_FIELDS[part]) for (const it of d.fields[f.id] || []) { items++; if (html.includes(TM.esc(TM.partItem(part, f.id, it, { country: (x) => x }).text))) drawn++; else bad.boPhan.push(`${d.id}\t${f.id} thiếu chữ`); }
  }
  console.log(`bộ phận: ${refs} lượt động cơ / đầu phát trên ${rows.length} dòng, ${done.size} doc, ${items} mục, vẽ ${drawn}`);
}
let total = 0;
for (const [k, xs] of Object.entries(bad)) { total += xs.length; console.log(`lệch ${k}: ${xs.length}${xs.length ? `  vd. ${xs.slice(0, 3).join(" ¦ ")}` : ""}`); }
if (opt("--tsv")) fs.writeFileSync(opt("--tsv"), Object.entries(bad).flatMap(([k, xs]) => xs.map((x) => `${k}\t${x}`)).join("\n") + "\n");
process.exit(total ? 1 : 0);
