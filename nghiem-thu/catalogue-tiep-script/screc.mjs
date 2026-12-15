// senci: trước ↔ sau theo nội dung + soát mọi dòng mới với chữ PDF (11 ô nguồn đúng cột) và bản ghi
import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const WT = "/home/user/wt-senci", S = "/tmp/claude-0/s/785748801937/scratchpad";
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(WT, "web", f)).href);
const C = globalThis.GenbidCatalog;
const sig = (o) => JSON.stringify([o.kind, o.model, o.genset, o.freq, o.power, o.other, (o.specs || []).map((s) => [s.key, s.value]), (o.encSpecs || []).map((s) => [s.key, s.value])]);
const before = C.fromSupplier(JSON.parse(fs.readFileSync(`${S}/senci.before.json`, "utf8"))), after = C.fromSupplier(JSON.parse(fs.readFileSync(`${WT}/suppliers/cn/senci.json`, "utf8")));
const A = new Set(after.map(sig)), B = new Set(before.map(sig));
console.log("trước", before.length, "sau", after.length, "mất", before.filter((o) => !A.has(sig(o))).length, "thêm", after.filter((o) => !B.has(sig(o))).length);
const R = JSON.parse(fs.readFileSync(`${WT}/suppliers/cn/senci.json`, "utf8"));
const src = fs.readFileSync(`${S}/tai/pdf-dot-3/text/senci/202504287584.txt`, "utf8").split("\n").map((l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim()));
const keep = [0, 2, 3, 4, 5, 6, 7, 8, 9, 10];
let bad = 0, n = 0;
for (const t of R.specTables.filter((t) => t.n === 5001)) {
  const freq = /\((\d+)Hz\)$/.exec(t.title)[1] * 1;
  for (const r of t.rows) {
    n++;
    const c = r.replace(/^\|/, "").split("|").map((x) => x.trim());
    if (!src.some((s) => s.length === 11 && keep.every((k, j) => s[k] === c[j]))) { bad++; console.log("KHÔNG THẤY", r); }
    const e = after.find((o) => o.n === 5001 && o.kind === "engine" && o.genset === c[0] && o.model === c[3] && o.freq === freq && JSON.stringify((o.specs || []).find((s) => s.key === "dims")?.value) === JSON.stringify(c[6]));
    if (!e) { bad++; console.log("không có bản ghi", r, after.filter((o) => o.n === 5001 && o.model === c[3]).map((o) => o.genset)); continue; }
    if (JSON.stringify(e.power) !== JSON.stringify({ standby: { kW: +c[1] }, prime: { kW: +c[2] } })) { bad++; console.log("công suất", r, JSON.stringify(e.power)); }
    const got = Object.fromEntries(e.specs.map((s) => [s.key, s.value])), want = { cyl: c[4], disp: c[5], dims: c[6], weight: c[7] };
    for (const [k, v] of Object.entries(want)) if (got[k] !== v) { bad++; console.log("ô", k, v, "↔", got[k], r); }
    if (Object.keys(got).length !== 4) { bad++; console.log("khoá", Object.keys(got), r); }
    const enc = Object.fromEntries((e.encSpecs || []).map((s) => [s.key, s.value]));
    if (enc.dims !== c[8] || enc.weight !== c[9]) { bad++; console.log("enc", r, JSON.stringify(enc)); }
  }
}
console.log("soát", n, "lỗi", bad, "bản ghi mới không tổ máy", after.filter((o) => o.n === 5001 && !o.genset).length, "kinds", [...new Set(after.filter((o) => o.n === 5001).map((o) => o.kind))]);
// trùng tổ máy + động cơ + Hz với bản ghi cũ (bảng web n2002+)
const old = new Set(before.filter((o) => o.kind === "engine").map((o) => `${o.genset}|${C.keyOf ? C.keyOf(o.model) : o.model}|${o.freq}`));
const dup = after.filter((o) => o.n === 5001 && o.kind === "engine" && old.has(`${o.genset}|${C.keyOf ? C.keyOf(o.model) : o.model}|${o.freq}`));
console.log("cùng tổ máy + động cơ + Hz với bảng cũ:", dup.length, dup.slice(0, 8).map((o) => `${o.genset}/${o.model}/${o.freq}`).join(" "));
