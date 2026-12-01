// node memo-size.cjs <new catalog.js> <suppliers/cn> : số chuỗi và kích thước ước của 5 bộ nhớ hàm chuỗi sau một lần build() đủ,
// với MEMO_MAX như mã và với MEMO_MAX vô hạn (bao nhiêu chuỗi khác nhau thật).
const fs = require("fs"), path = require("path");
const [file, dir] = process.argv.slice(2);
const read = () => fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"))).filter((s) => s?.id && s.status !== "incomplete");
const NAMES = ["cellsOf", "codeMemo(isCode)", "undot", "unitsOfTitle", "rateOfTitle"];
const run = (max) => {
  let src = fs.readFileSync(file, "utf8").replace("const m = new Map();", "const m = new Map(), st = { calls: 0, miss: 0 }; m.st = st; __memos.push(m);")
    .replace("const k = keyOf(x);", "const k = keyOf(x); m.st.calls++;").replace("r = f(x);", "r = f(x); m.st.miss++;");
  if (max) src = src.replace(/const MEMO_MAX = \d+;/, `const MEMO_MAX = ${max};`);
  const memos = [], g = {};
  new Function("module", "globalThis", "__memos", src.replace('})(typeof window !== "undefined" ? window : globalThis);', "})(globalThis);"))(undefined, g, memos);
  const a = process.cpuUsage(); g.GenbidCatalog.build(read()); const u = process.cpuUsage(a);
  const out = memos.map((m, i) => {
    let bytes = 0;
    for (const [k, v] of m) bytes += 2 * k.length + (Array.isArray(v) ? v.reduce((s, x) => s + 2 * String(x).length + 16, 32) : typeof v === "string" ? 2 * v.length : 8) + 64;
    return `${NAMES[i]}: ${m.size} chuỗi, ~${(bytes / 1e6).toFixed(1)} MB; gọi ${m.st.calls}, tính ${m.st.miss} (trúng ${(100 - 100 * m.st.miss / m.st.calls).toFixed(1)} %)`;
  });
  console.log(`MEMO_MAX=${max || "như mã"} CPU ${((u.user + u.system) / 1e6).toFixed(1)} s\n  ` + out.join("\n  "));
};
run(0);
run(1e9);
