// node thu-tang-dan.cjs <repoDir> : THỬ (không sửa repo) — bản lưu theo từng NCC.
// Lần 1: build() bình thường, giữ kết quả đọc của từng NCC (rows/ctrls/gensets) qua JSON (như cất vào IndexedDB rồi đọc lại).
// Lần 2: NCC đổi một hồ sơ (ở đây: depco-power, NCC nặng nhất về số bảng); mọi NCC khác lấy kết quả đọc đã lưu, chỉ NCC đổi đọc lại.
// So md5 toàn bộ danh mục (kể cả origin) với build() đọc lại từ đầu.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const repo = process.argv[2];
let src = fs.readFileSync(path.join(repo, "web", "catalog.js"), "utf8");
const hook = "    if (!rowsMemo.has(s)) {";
if (!src.includes(hook)) throw new Error("không thấy rowsOf");
src = src.replace(hook, "    if (!rowsMemo.has(s) && globalThis.__saved?.has(s.id)) rowsMemo.set(s, globalThis.__saved.get(s.id));\n" + hook);
new Function("module", src)(undefined);
const C = globalThis.GenbidCatalog;
const dir = path.join(repo, "suppliers", "cn");
const read = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const withOrigin = (cat) => { for (const e of [...cat.engines, ...cat.alternators, ...cat.controllers]) { const b = C.brandOf(e); e.origin = { brand: b.length ? b : ["?"], made: C.madeOf(e) }; } return cat; };
const md5 = (cat) => crypto.createHash("md5").update(JSON.stringify(cat, (k, v) => (v instanceof Set ? [...v] : v))).digest("hex");
const sec = (a) => ((Date.now() - a) / 1000).toFixed(1) + " s";

// Lần 1: đọc hết, rồi lấy kết quả rowsOf của từng NCC bằng cách gọi build([s]) trên CÙNG object (rowsMemo đã có).
let a = Date.now();
const sups1 = read();
const full1 = withOrigin(C.build(sups1));
console.log("dựng đầy đủ", sec(a), md5(full1));
a = Date.now();
// Lấy rows qua một bản dựng riêng (catalog.js không xuất rowsOf): đọc lại từng NCC ở bản sao → JSON. Đo riêng phần này.
globalThis.__saved = null;
const saved = new Map();
{
  // rowsOf nội bộ: dựng lại bằng chính các hàm xuất ra (fromSupplier, controllersIn, gensetsOf) — giống hệt rowsOf.
  for (const s of sups1) {
    if (!s.specTables?.length) continue;
    const rows = C.fromSupplier(s);
    saved.set(s.id, { rows, ctrls: rows.map((o) => (o.kind === "engine" && o.line ? C.controllersIn(o.line) : [])), gensets: C.gensetsOf(s) });
  }
}
const json = JSON.stringify([...saved]);
console.log("kết quả đọc từng NCC:", (json.length / 1e6).toFixed(1), "MB JSON, tính", sec(a));

// Lần 2: hồ sơ mới (object mới, như snapshot mới); depco-power coi như đã đổi (không có trong bản lưu).
const parsed = new Map(JSON.parse(json));
const changed = "depco-power";
parsed.delete(changed);
globalThis.__saved = parsed;
const sups2 = read();
a = Date.now();
const inc = withOrigin(C.build(sups2));
console.log(`dựng lại khi 1 NCC đổi (${changed}), NCC khác lấy bản lưu`, sec(a), md5(inc));
globalThis.__saved = null;
a = Date.now();
const full2 = withOrigin(C.build(read()));
console.log("đối chứng: dựng đầy đủ lần nữa", sec(a), md5(full2));
