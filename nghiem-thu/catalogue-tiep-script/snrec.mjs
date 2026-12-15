// bản ghi saonon trước ↔ sau; bản ghi mới cùng tổ máy (+ động cơ + Hz) với bản ghi cũ; soát từng ô mới với dòng nguồn
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const WT = "/home/user/wt-saonon";
for (const f of ["conversions.js", "catalog.js"]) await import(pathToFileURL(path.join(WT, "web", f)).href);
const C = globalThis.GenbidCatalog;
const before = C.fromSupplier(JSON.parse(fs.readFileSync("/tmp/claude-0/s/785748801937/scratchpad/saonon.before.json", "utf8")));
const after = C.fromSupplier(JSON.parse(fs.readFileSync(`${WT}/suppliers/cn/saonon.json`, "utf8")));
const sig = (o) => JSON.stringify([o.kind, o.model, o.genset, o.freq, o.power, o.other, (o.specs || []).map((s) => [s.key, s.value]), (o.encSpecs || []).map((s) => [s.key, s.value])]);
const A = new Set(after.map(sig)), B = new Set(before.map(sig));
console.log("trước", before.length, "sau", after.length, "mất", before.filter((o) => !A.has(sig(o))).length, "thêm", after.filter((o) => !B.has(sig(o))).length);
const neu = after.filter((o) => o.n >= 5001);
console.log("mới n5001+", neu.length, "engine", neu.filter((o) => o.kind === "engine").length, "alt", neu.filter((o) => o.kind === "alternator").length, "kinds", [...new Set(neu.map((o) => o.kind))]);
// tổ máy trùng tên với bản ghi cũ
const old = new Map(); for (const o of before) if (o.kind === "engine") old.set(`${o.genset}|${o.freq}`, o);
let same = 0;
for (const o of neu.filter((o) => o.kind === "engine")) { const p = old.get(`${o.genset}|${o.freq}`); if (p) { same++; console.log(`  ${o.genset} ${o.freq}Hz mới ${o.model} ${JSON.stringify(o.power)} | cũ n${p.n} ${p.model} ${JSON.stringify(p.power)}`); } }
console.log("tổ máy trùng tên + Hz với bảng cũ:", same);
// soát: mỗi ô số của bản ghi mới có trong dòng nguồn đúng vị trí cột
const S = JSON.parse(fs.readFileSync(`${WT}/suppliers/cn/saonon.json`, "utf8"));
let bad = 0, n = 0;
for (const t of S.specTables.filter((t) => t.n >= 5001)) {
  const md = fs.readFileSync(`${WT}/suppliers/sources/saonon/${t.n}.md`, "utf8").split("\n--- Toàn bộ chữ của PDF ---\n")[1];
  const src = md.split("\n").map((l) => l.trim().replace(/^\|/, "").split("|").map((c) => c.trim()));
  for (const r of t.rows) {
    n++;
    const c = r.replace(/^\|/, "").split("|").map((x) => x.trim());
    const keep = [0, 2, 3, 4, 5, 12, 15, 6, 7, 9, 8, 10, 11, 13];
    const ok = src.some((s) => { for (let i = 0; i + 16 <= s.length; i += 16) if (keep.every((k, j) => s[i + k] === c[j])) return true; return false; });
    if (!ok) { bad++; console.log("KHÔNG THẤY", t.n, r); }
    const recs = after.filter((o) => o.n === t.n && o.genset === c[0] && o.model === c[5]);
    const e = recs.find((o) => o.kind === "engine");
    if (!e) { bad++; console.log("không có bản ghi động cơ", r); continue; }
    const exp = { standby: { kVA: +c[1], kW: +c[2] }, prime: { kVA: +c[3], kW: +c[4] } };
    if (JSON.stringify(e.power) !== JSON.stringify(exp) || e.freq !== (/60Hz/.test(t.title) ? 60 : 50) || e.other !== c[6]) { bad++; console.log("lệch", r, JSON.stringify(e.power), e.freq, e.other); }
    const want = { fuel: c[7], dims: c[8], weight: c[9], tank: c[12], oil: c[13] };
    const got = Object.fromEntries((e.specs || []).map((s) => [s.key, s.value]));
    for (const [k, v] of Object.entries(want)) if (got[k] !== v) { bad++; console.log("ô", k, v, "↔", got[k], r); }
    const enc = Object.fromEntries((e.encSpecs || []).map((s) => [s.key, s.value]));
    if (enc.dims !== c[10] || enc.weight !== c[11]) { bad++; console.log("enc", r, JSON.stringify(enc)); }
    const extra = Object.keys(got).filter((k) => !(k in want)); if (extra.length) { bad++; console.log("khoá thừa", extra, r); }
  }
}
console.log("soát", n, "dòng, lỗi", bad);
