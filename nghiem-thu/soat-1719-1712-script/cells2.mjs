// Tự viết (bản 2): đếm mọi DÒNG chữ OCR thô trong sources/koten-power (kể cả OCR ảnh cũ), bỏ khối "Cập nhật" do tác giả viết,
// khớp: mã máy + ≥ 3 / 4 số công suất + mã động cơ gần giống (cách ≤ 2) + ô mới ở các token sau số công suất cuối.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
const [,, root, tsv, jsonl, out] = process.argv;
const srcDir = path.join(root, "suppliers/sources/koten-power");
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const nz = (x) => x.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/O/g, "0");
const tok = (l) => l.split(/[^A-Za-z0-9.\-+*\/]+/).filter(Boolean);
const norm = (s) => s.replace(",", ".").replace(/[.,;]+$/, "").replace(/^(\d+\.\d*?)0+$/, "$1").replace(/\.$/, "");
// nạp: các vùng chữ OCR thô
const regions = []; // {id, file, label, lines}
const seenHash = new Set();
for (const f of fs.readdirSync(srcDir)) {
  const t = fs.readFileSync(path.join(srcDir, f), "utf8").split("\n");
  let skip = false, cur = null;
  const push = () => { if (cur && cur.lines.length) { const h = crypto.createHash("sha1").update(cur.lines.map((x) => x.replace(/\s+/g, " ")).join("\n")).digest("hex"); if (!seenHash.has(h)) { seenHash.add(h); regions.push(cur); } } cur = null; };
  cur = { file: f, label: "head", lines: [] };
  for (const ln of t) {
    if (/^Cập nhật 2026-12-14/.test(ln)) { skip = true; continue; }
    if (/^--- /.test(ln)) { skip = false; push(); cur = { file: f, label: (ln.match(/lượt (\w)/) || [, "x"])[1] + ":" + ln.slice(4, 30), lines: [] }; continue; }
    if (skip) continue;
    cur.lines.push(ln);
  }
  push();
}
console.log("vùng OCR duy nhất:", regions.length);
const B = new Map(); for (const l of fs.readFileSync(jsonl, "utf8").split("\n")) { if (!l) continue; const [k, o] = JSON.parse(l); B.set(k, o); }
const rows = [];
for (const l of fs.readFileSync(tsv, "utf8").split("\n")) {
  if (!l) continue; const c = l.split("\t");
  if (c[0] === "ADDED" || (c[0] === "CHANGED" && c[2] === "specs")) rows.push(c[1]);
}
const res = [];
for (const k of rows) {
  const rec = B.get(k); if (rec.kind !== "engine") continue;
  const g = rec.genset; const P = [rec.power.prime.kW, rec.power.prime.kVA, rec.power.standby.kW, rec.power.standby.kVA].map(String);
  const m = nz(rec.model);
  for (const s of rec.specs) {
    if (!["cyl", "disp", "gov"].includes(s.key)) continue;
    const hits = []; let engineLines = 0;
    for (const r of regions) {
      r.lines.forEach((ln, i) => {
        const t = tok(ln);
        if (!t.includes(g)) return;
        if (P.filter((x) => t.includes(x)).length < 3) return;
        const last = Math.max(...P.map((x) => t.indexOf(x)));
        const e1 = t.slice(last + 1, last + 2).join(""), e2 = t.slice(last + 1, last + 3).join("");
        if (Math.min(lev(nz(e1), m), lev(nz(e2), m)) > 2) return;
        engineLines++;
        const after = t.slice(last + 1);
        const v = s.value;
        const ok = s.key === "gov" ? after.some((x) => x.toLowerCase() === v.toLowerCase()) : s.key === "disp" ? after.some((x) => /^[\d.,]+$/.test(x.replace(/[.,;]+$/, "")) && norm(x) === norm(v)) : after.some((x) => x.replace(/[.,;]+$/, "") === v);
        if (ok) hits.push(`${r.file}/${r.label.split(":")[0]}:${i}`);
      });
    }
    res.push({ k, g, eng: rec.model, key: s.key, val: s.value, P: P.join("/"), nHit: hits.length, nLines: engineLines, hits: hits.join(",") });
  }
}
fs.writeFileSync(out, res.map((x) => [x.k, x.g, x.eng, x.key, x.val, x.P, x.nLines, x.nHit, x.hits].join("\t")).join("\n") + "\n");
const dist = {}; for (const x of res) { const b = x.nHit >= 2 ? "≥2" : String(x.nHit); dist[b] = (dist[b] || 0) + 1; }
console.log("ô mới:", res.length, dist);
