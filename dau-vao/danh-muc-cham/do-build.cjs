// node do-build.cjs <repoDir> [--per] : đo GenbidCatalog.build trên suppliers/cn (như web: bỏ incomplete), kèm origin của worker.
const fs = require("fs"), path = require("path");
const repo = process.argv[2];
const per = process.argv.includes("--per");
const t0 = process.hrtime.bigint();
// Nạp như trình duyệt / worker: chạy nguyên văn với `module` không có, nên gán globalThis.GenbidCatalog.
new Function("module", fs.readFileSync(path.join(repo, "web", "catalog.js"), "utf8"))(undefined);
const C = globalThis.GenbidCatalog;
const ms = (a, b) => Number(b - a) / 1e6;
const dir = path.join(repo, "suppliers", "cn");
const t1 = process.hrtime.bigint();
const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const sups = all.filter((s) => s?.id && s.status !== "incomplete");
let perRows = null;
if (per) {
  // Đọc riêng từng NCC (fromSupplier + gensetsOf, phần rowsOf của builder), trên bản sao để bộ nhớ đệm WeakMap của build không dùng lại.
  perRows = [];
  for (const s0 of sups) { const s = JSON.parse(JSON.stringify(s0)); const a = process.hrtime.bigint(); C.fromSupplier(s); C.gensetsOf(s); const b = process.hrtime.bigint(); perRows.push([s.id, ms(a, b), (s.specTables || []).length, (s.specTables || []).reduce((x, t) => x + (t.rows || []).length, 0)]); }
}
const t2 = process.hrtime.bigint();
const cat = C.build(sups);
const t3 = process.hrtime.bigint();
for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) {
  const b = C.brandOf(e);
  e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) };
}
const t4 = process.hrtime.bigint();
const json = JSON.stringify(cat);
const t5 = process.hrtime.bigint();
const out = {
  suppliers: sups.length, engines: cat.engines.length, alternators: cat.alternators.length, controllers: cat.controllers.length,
  loadJs: ms(t0, t1), readJson: ms(t1, t2), build: ms(t2, t3), origin: ms(t3, t4), jsonMB: +(json.length / 1e6).toFixed(1), stringify: ms(t4, t5),
};
if (per) {
  // Thời gian dựng riêng từng NCC (build([s]) một mình, lần hai để JIT ấm).
  const rows = perRows;
  rows.sort((a, b) => b[1] - a[1]);
  out.perSum = rows.reduce((x, r) => x + r[1], 0);
  out.top10share = rows.slice(0, 10).reduce((x, r) => x + r[1], 0);
  out.median = rows[rows.length >> 1][1];
  out.top = rows.slice(0, 15).map((r) => `${r[0]} ${(r[1] / 1000).toFixed(2)}s bảng=${r[2]} dòng=${r[3]}`);
}
console.log(JSON.stringify(out, null, 1));
