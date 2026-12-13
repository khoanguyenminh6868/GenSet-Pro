// #1643: TỰ kiểm từng ô của bản ghi longkai-power (160 tờ) với chữ tờ sources/longkai-power/N.md (không dùng bộ đọc longkaiLG).
// node lk-kiem.mjs <cây PR> <out.tsv>
import fs from "node:fs"; import { loadSide } from "./spec-diff.mjs";
const [root, OUT] = process.argv.slice(2);
const side = loadSide(root), C = side.C, ws = side.S.find((x) => x.id === "longkai-power");
const sheetN = new Set(ws.specTables.filter((t) => /^Datasheet: LG\d+[A-Z]+$/.test(t.title) && C.isSheetNo(t.n)).map((t) => t.n));
const recs = C.fromSupplier(ws).filter((o) => sheetN.has(o.n));
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s*\|\s*/).map((c) => c.trim()) : [l.trim()]);
const ws1 = (s) => String(s).replace(/\s+/g, " ").trim();
const cache = new Map(); const src = (n) => { if (!cache.has(n)) cache.set(n, fs.readFileSync(`${root}/suppliers/sources/longkai-power/${n}.md`, "utf8").split("\n").map((l) => l.trim())); return cache.get(n); };
const res = []; const stat = {};
const bump = (k, ok) => { stat[k] = stat[k] || [0, 0]; stat[k][ok ? 0 : 1]++; };
const add = (r, spec, how, ok, ct) => { res.push([r.n, r.kind, r.genset, spec.key, spec.label, spec.value, spec.unitCell || "", how, ok ? "khớp" : "CẦN SOÁT", ct || ""].join("\t")); bump(how, ok); };
for (const r of recs) {
  const L = src(r.n); const CL = L.map(cells);
  for (const sp of [...(r.specs || []), ...(r.encSpecs || [])]) {
    const v = ws1(sp.value), lab = ws1(sp.label || "");
    // 1. dòng "| nhãn | [đơn vị] | giá trị" nguyên văn
    let hit = CL.findIndex((c) => c.length >= 2 && ws1(c[0]) === lab && ws1(c[c.length - 1]) === v && (!sp.unitCell || c.length >= 3 && ws1(c[1]) === ws1(sp.unitCell)));
    if (hit >= 0) { add(r, sp, "dòng nhãn | (đơn vị) | giá trị nguyên văn", true, L[hit]); continue; }
    // 2. nhãn nằm giữa dòng ("| Engine-SDEC | Power factor | 0.8")
    hit = CL.findIndex((c) => c.length >= 3 && ws1(c[c.length - 2]) === lab && ws1(c[c.length - 1]) === v);
    if (hit >= 0) { add(r, sp, "nhãn ở ô áp cuối, giá trị ô cuối", true, L[hit]); continue; }
    // 3. nhãn cắt dòng: nhãn ở một dòng, giá trị dòng kế (hoặc ngược)
    hit = L.findIndex((l, i) => l.includes(lab.slice(0, 12)) && [L[i], L[i + 1], L[i + 2], L[i - 1]].some((x) => x && ws1(cells(x).slice(-1)[0]) === v));
    if (hit >= 0) { add(r, sp, "nhãn / giá trị lệch dòng (≤ 2 dòng)", false, `${L[hit]} ⏎ ${L[hit + 1] || ""}`); continue; }
    // 4. giá trị có trong chữ tờ
    const any = L.some((l) => cells(l).some((c) => ws1(c) === v));
    add(r, sp, any ? "giá trị có trong tờ, nhãn không cùng dòng" : "KHÔNG THẤY trong tờ", false, "");
  }
}
fs.writeFileSync(OUT, ["n\tloại\ttổ máy\tkey\tnhãn\tgiá trị\tđơn vị\tcách khớp\tkết quả\tdòng nguồn", ...res].join("\n") + "\n");
console.log("tờ:", sheetN.size, "bản ghi:", recs.length, "mục:", res.length); console.log(stat);
