// node thu-memo.cjs <repoDir> : THỬ (không sửa repo) — nhớ kết quả các hàm thuần trên chuỗi của catalog.js, so md5 build() với bản gốc.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const repo = process.argv[2];
const src = fs.readFileSync(path.join(repo, "web", "catalog.js"), "utf8");
const memo = (name) => `\n  { const __f = ${name}, __m = new Map(); ${name} = (x) => { const k = typeof x === "string" ? x : String(x ?? ""); let r = __m.get(k); if (r === undefined) { r = __f(x); __m.set(k, r); } return Array.isArray(r) ? r.slice() : r; }; }\n`;
let patched = src
  .replace("  const cellsOf = (line) =>", "  let cellsOf = (line) =>")
  .replace("  const undot = (x) =>", "  let undot = (x) =>")
  .replace("  const unitsOfTitle = (x) =>", "  let unitsOfTitle = (x) =>")
  .replace("  const rateOfTitle = (x) =>", "  let rateOfTitle = (x) =>");
// cài bộ nhớ ngay trước `function build(`; cellsOf / undot... là let nên mọi nơi gọi đều qua bản nhớ (isCode là function: gán lại cũng được).
patched = patched.replace("  function build(suppliers) {", memo("cellsOf") + memo("undot") + memo("unitsOfTitle") + memo("rateOfTitle") + memo("isCode") + "  function build(suppliers) {");
const load = (code) => { delete globalThis.GenbidCatalog; new Function("module", code)(undefined); return globalThis.GenbidCatalog; };
const dir = path.join(repo, "suppliers", "cn");
const read = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const run = (code, label) => {
  const C = load(code), sups = read();
  const a = Date.now(); const cat = C.build(sups); const b = Date.now();
  const h = crypto.createHash("md5").update(JSON.stringify(cat, (k, v) => (v instanceof Set ? [...v] : v))).digest("hex");
  console.log(label, ((b - a) / 1000).toFixed(1) + " s", h);
};
run(src, "gốc ");
run(patched, "nhớ ");
