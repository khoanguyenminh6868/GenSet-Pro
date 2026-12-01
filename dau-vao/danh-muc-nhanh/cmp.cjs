// node cmp.cjs <base catalog.js> <new catalog.js> <suppliers/cn>
// So md5 toàn bộ đầu ra build() (+ origin như worker) của mã gốc (dựng từ đầu) với mã mới dùng bản lưu từng NCC, ở mọi ca.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const [baseFile, newFile, dir] = process.argv.slice(2);
const load = (file) => { const g = {}; new Function("module", "globalThis", fs.readFileSync(file, "utf8").replace("})(typeof window !== \"undefined\" ? window : globalThis);", "})(globalThis);"))(undefined, g); return g.GenbidCatalog; };
const read = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const rep = (k, v) => (v instanceof Set ? [...v] : v);
const md5 = (x) => crypto.createHash("md5").update(JSON.stringify(x, rep)).digest("hex");
const withOrigin = (C, cat) => { for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) { const b = C.brandOf(e); e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) }; } return cat; };
const t0 = () => process.hrtime.bigint(), sec = (a) => (Number(process.hrtime.bigint() - a) / 1e9).toFixed(1) + " s";
const parts = (cat) => Object.fromEntries(Object.keys(cat).map((k) => [k, md5(cat[k])]));
let fails = 0;
const same = (label, a, b) => { const ok = a === b; if (!ok) fails++; console.log((ok ? "GIỐNG " : "KHÁC  ") + label, a, b); };

// Bản dựng gốc (một module mới mỗi lần, như một worker mới).
const baseBuild = (sups) => { const C = load(baseFile); const a = t0(); const cat = withOrigin(C, C.build(sups)); return { md5: md5(cat), parts: parts(cat), s: sec(a) }; };
// Bản mới: saved = Map id → reading (structuredClone, như IndexedDB); trả md5 + reading mới của từng NCC.
const newBuild = (sups, saved) => {
  const C = load(newFile); const a = t0(); let used = 0;
  for (const s of sups) if (saved?.has(s.id)) { C.useReads(s, structuredClone(saved.get(s.id))); used++; }
  const cat = withOrigin(C, C.build(sups));
  const reads = new Map(); for (const s of sups) { const r = C.readsOf(s); if (r) reads.set(s.id, structuredClone(r)); }
  return { md5: md5(cat), parts: parts(cat), s: sec(a), reads, used };
};

const all = read();
console.log(all.length, "NCC");
// fromSupplier từng NCC: gốc ↔ mới (mã đọc có ghi nhớ hàm chuỗi).
{
  const B = load(baseFile), N = load(newFile); let diff = 0;
  for (const s of all) if (md5(B.fromSupplier(s)) !== md5(N.fromSupplier(s)) || md5(B.gensetsOf(s)) !== md5(N.gensetsOf(s))) { diff++; console.log("fromSupplier khác:", s.id); }
  console.log("fromSupplier + gensetsOf mọi NCC khác:", diff); if (diff) fails++;
}
const A = baseBuild(all); console.log("gốc dựng từ đầu", A.s, JSON.stringify(A.parts));
const N0 = newBuild(all, null); same(`lưu trống (${N0.s})`, N0.md5, A.md5);
const N1 = newBuild(read(), N0.reads); same(`lưu đủ, dùng ${N1.used} (${N1.s})`, N1.md5, A.md5);
// Đọc riêng từng NCC (module mới cho mỗi NCC, không NCC nào khác) = đọc trong bản dựng đủ.
{
  let diff = 0;
  for (const s of all) { const C = load(newFile); const r = C.readsOf(s); if (md5(r) !== md5(N0.reads.get(s.id) ?? null)) { diff++; console.log("đọc riêng khác:", s.id); } }
  console.log("đọc riêng từng NCC ↔ trong bản dựng đủ, khác:", diff); if (diff) fails++;
}
// 1 NCC đổi: depco-power bỏ bảng cuối (đổi kết quả đọc); bản lưu của nó là bản cũ, không được dùng.
{
  const sups = read(), d = sups.find((s) => s.id === "depco-power"); d.specTables = d.specTables.slice(0, -1);
  const saved = new Map(N0.reads); saved.delete("depco-power");
  const B = baseBuild(sups), N = newBuild(sups, saved); same(`1 NCC đổi (${N.s}, gốc ${B.s})`, N.md5, B.md5);
}
// 1 NCC bị xoá.
{
  const sups = read().filter((s) => s.id !== "longkai-power");
  const B = baseBuild(sups), N = newBuild(sups, N0.reads); same(`1 NCC xoá (${N.s})`, N.md5, B.md5);
}
// 1 NCC mới: bản lưu thiếu nó.
{
  const saved = new Map(N0.reads); saved.delete("comappower");
  const N = newBuild(read(), saved); same(`1 NCC mới (${N.s})`, N.md5, A.md5);
}
// Bản lưu thiếu một nửa + vài bản hỏng (useReads bỏ qua bản sai dạng).
{
  const saved = new Map([...N0.reads].filter((_, i) => i % 2 === 0));
  let k = 0; for (const [id, r] of saved) { if (k++ % 25) continue; saved.set(id, k % 2 ? { rows: r.rows } : { ...r, ctrls: r.ctrls.slice(1) }); }
  saved.set("khong-co", N0.reads.values().next().value);
  const N = newBuild(read(), saved); same(`lưu thiếu nửa + hỏng (${N.s})`, N.md5, A.md5);
}
// Thứ tự NCC khác: lưu từ thứ tự xuôi, dựng theo thứ tự ngược.
{
  const rev = read().reverse();
  const B = baseBuild(rev), N = newBuild(read().reverse(), N0.reads); same(`thứ tự ngược (${N.s}, gốc ${B.s})`, N.md5, B.md5);
}
const json = JSON.stringify([...N0.reads]);
console.log("bản lưu từng NCC:", (json.length / 1e6).toFixed(1), "MB JSON,", N0.reads.size, "NCC");
console.log(fails ? `LỖI: ${fails} ca khác` : "TẤT CẢ GIỐNG HỆT");
process.exit(fails ? 1 : 0);
