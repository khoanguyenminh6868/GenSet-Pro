// Bộ kiểm riêng cho wintpower (n >= 1016): tự đọc sources/wintpower/N.md, không dùng logic bộ đọc wintpowerWT.
import fs from "node:fs";
import { loadSide } from "./wt-wt/suppliers/spec-diff.mjs";
const root = process.argv[2], out = process.argv[3];
const side = loadSide(root); const C = side.C; const ws = side.S.find((x) => x.id === "wintpower");
const recs = C.fromSupplier(ws).filter((o) => o.n >= 1016);
const cache = new Map();
const src = (n) => { if (!cache.has(n)) cache.set(n, fs.readFileSync(`${root}/suppliers/sources/wintpower/${n}.md`, "utf8").split("\n").map((l) => l.trim())); return cache.get(n); };
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s+\|\s*/).map((c) => c.trim()) : []);
const res = []; const add = (r, loai, ok, ct) => res.push([r.n, r.kind, r.model, loai, ok ? "khớp" : "LỆCH", ct].join("\t"));
const num = (s) => +String(s).replace(/,/g, "");
for (const r of recs) {
  const L = src(r.n); const isR = L.some((l) => /^\| GENSET MODEL NO\. \|/.test(l));
  const kind = isR ? "R" : "C";
  const find1 = (re) => L.find((l) => re.test(l));
  add(r, "mẫu " + kind, true, r.title);
  // tên tổ máy
  if (isR) add(r, "genset", cells(find1(/^\| GENSET MODEL NO\. \|/))[1] === r.genset, r.genset);
  else { const row = L.find((l) => l.startsWith("| " + r.genset + " |") && cells(l).length >= 6); add(r, "genset = ô đầu dòng tổ máy", !!row, r.genset); }
  // công suất
  let wantPower = {}, wantEngine = null, wantAlt = null, wantFreq = null;
  if (isR) {
    const sb = find1(/^\| Standby output/); const m = sb && cells(sb)[1].match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)$/); if (m) wantPower.standby = { kW: +m[1], kVA: +m[2] };
    const fq = find1(/^\| Rated speed \/ frequency/); const fm = fq && cells(fq)[1].match(/\/\s*(50|60)\s*Hz/i); wantFreq = fm ? +fm[1] : null;
    const em = find1(/^\| DIESEL ENGINE MODEL \|/); wantEngine = em && cells(em)[1].replace(/\(.*$/, "").trim();
    const al = find1(/^\| ALTERNATOR MODEL \|/); wantAlt = al && cells(al)[1].replace(/\s*\(.*$/, "").trim();
  } else {
    const gi = L.findIndex((l) => l.startsWith("| " + r.genset + " |") && cells(l).length >= 6); const row = cells(L[gi]);
    // thứ tự cột: đọc tiêu đề từ dòng chứa "Gensets" tới dòng tổ máy
    const hs = L.findIndex((l) => /^\| Gensets?\b/.test(l)); const head = L.slice(hs, gi).join(" ");
    const toks = [...head.matchAll(/\(KVA\)|\(KW\)|Prime|Standby|PRP|ESP/gi)].map((m) => ({prp:'prime',esp:'standby'}[m[0].toLowerCase()] || m[0].toLowerCase()));
    // KVA / KW marker xuất hiện trước 2 vai tương ứng
    const marks = toks.filter((t) => t === "(kva)" || t === "(kw)").map((t) => (t === "(kva)" ? "kVA" : "kW")), roles = toks.filter((t) => t === "prime" || t === "standby");
    const cols = roles.slice(0, 4).map((role, k) => [marks[k < 2 ? 0 : 1], role]);
    const nums = row.slice(1, 5).map(num);
    const o = {}; cols.slice(0, 4).forEach(([g, role], k) => { if (g && /prime|standby/.test(role)) { (o[role] = o[role] || {})[g] = nums[k]; } });
    wantPower = o; add(r, "tiêu đề cột: " + toks.join(","), cols.length >= 4, head.slice(0, 120));
    const sane = (p) => !p || !p.kVA || !p.kW || Math.abs(p.kVA * 0.8 - p.kW) / p.kW < 0.07; // kVA × 0,8 ≈ kW
    add(r, "kVA×0,8≈kW (prime)", sane(o.prime), JSON.stringify(o.prime)); add(r, "kVA×0,8≈kW (standby)", sane(o.standby), JSON.stringify(o.standby));
    add(r, "standby ≥ prime", !o.prime || !o.standby || o.standby.kVA >= o.prime.kVA, JSON.stringify(o));
    wantEngine = row[5]; wantAlt = row[6]; const fq = L.find((l) => /^(\| )?\d{2}HZ, ?\d{4}RPM/i.test(l)); const fm = fq && fq.match(/(\d{2})HZ/i); const fq2 = L.find((l) => /^\| Engine Speed\/Frequency/.test(l)); const f2 = fq2 && fq2.match(/\/(\d{2})HZ/i); wantFreq = fm && (!f2 || f2[1] === fm[1]) ? +fm[1] : null;
    const em = find1(/^\| Engine Model:/); add(r, "ô Engine Model: kết thúc bằng mã dòng tổ máy", !!em && cells(em)[1].replace(/[^A-Za-z0-9]/g, "").endsWith(wantEngine.replace(/[^A-Za-z0-9]/g, "")), `${em} ↔ ${wantEngine}`);
    const ai = L.findIndex((l) => /^Alternator Technical data/.test(l)); add(r, "dòng dưới Alternator Technical data kết thúc bằng mã", ai >= 0 && L[ai + 1].replace(/[^A-Za-z0-9]/g, "").endsWith(wantAlt.replace(/[^A-Za-z0-9]/g, "")), `${L[ai + 1]} ↔ ${wantAlt}`);
  }
  for (const role of ["prime", "standby"]) {
    const got = r.power && r.power[role], w = wantPower[role];
    if (w && w.kW != null && w.kVA != null) add(r, "công suất " + role, !!got && got.kW === w.kW && got.kVA === w.kVA, JSON.stringify(got) + " ↔ " + JSON.stringify(w));
    else add(r, "công suất " + role + " (nguồn không có → trống)", !got, JSON.stringify(got) + " ↔ " + JSON.stringify(w));
  }
  add(r, "tần số", r.freq === wantFreq, `${r.freq} ↔ ${wantFreq}`);
  if (r.kind === "engine") add(r, "mã động cơ", r.model === wantEngine, `${r.model} ↔ ${wantEngine}`); else add(r, "mã đầu phát", r.model === wantAlt, `${r.model} ↔ ${wantAlt}`);
  if (r.kind === "engine") add(r, "đầu phát đi kèm", r.other === wantAlt, `${r.other} ↔ ${wantAlt}`); else add(r, "động cơ đi kèm", r.other === wantEngine, `${r.other} ↔ ${wantEngine}`);
  // specs: nhãn + (ô đơn vị) + giá trị
  const labelsOf = L.map((l) => cells(l));
  for (const s of [...r.specs, ...(r.encSpecs || [])]) {
    let ok = false;
    for (const c of labelsOf) {
      const k = c.indexOf(s.label); if (k < 0) continue;
      const v1 = c[k + 1], v2 = c[k + 2];
      if (v1 === s.value) ok = true; else if (s.unitCell && v1 === s.unitCell && v2 === s.value) ok = true; else if (s.unitCell && v1 && v1.replace(/\s/g, "") === s.unitCell.replace(/\s/g, "") && v2 === s.value) ok = true;
      if (ok) break;
    }
    if (!ok && s.key === "controller") ok = L.includes(s.value);
    add(r, "spec " + s.key, ok, `${s.label} (${s.unitCell || ""}) = ${s.value}`);
  }
  // R: Continuous output không được thành prime
  if (isR && r.power && r.power.prime) add(r, "R có prime?", false, JSON.stringify(r.power));
}
fs.writeFileSync(out, "n\tkind\tmodel\tloại\tkq\tchi_tiet\n" + res.join("\n"));
const tong = {}; for (const x of res) { const p = x.split("\t"); const k = p[3].replace(/: .*|\(.*/, "").trim(); tong[k] = tong[k] || { khop: 0, lech: 0 }; tong[k][p[4] === "khớp" ? "khop" : "lech"]++; }
console.log("bản ghi:", recs.length, "mục:", res.length, "lệch:", res.filter((x) => x.includes("\tLỆCH\t")).length);
for (const [k, v] of Object.entries(tong)) console.log(k, v.khop, v.lech);
