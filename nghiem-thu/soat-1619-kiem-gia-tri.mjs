// Bộ kiểm riêng cho fdk-energy: KHÔNG dùng logic của fdkFDK; tự đọc sources/fdk-energy/N.md.
import fs from "node:fs";
import { loadSide } from "./wt-fdk/suppliers/spec-diff.mjs";
const root = process.argv[2], out = process.argv[3];
const side = loadSide(root); const C = side.C; const ws = side.S.find((x) => x.id === "fdk-energy");
const recs = C.fromSupplier(ws).filter((o) => /^Datasheet: FDK-\S+$/.test(o.title || ""));
const cache = new Map();
const src = (n) => { if (!cache.has(n)) { const t = fs.readFileSync(`${root}/suppliers/sources/fdk-energy/${n}.md`, "utf8").split("\n"); cache.set(n, t.map((l) => l.trim())); } return cache.get(n); };
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s+\|\s*/).map((c) => c.trim()) : []);
const res = []; const add = (r, loai, ok, ct) => res.push([r.n, r.kind, r.model, loai, ok ? "khớp" : "LỆCH", ct].join("\t"));
// khoá → nhãn (viết riêng)
const KEYLAB = { voltage: /^Rated Voltage$/, phase: /^Phase$/, disp: /^Displacement$/, cyl: /^Cylinder quantity$/, compr: /^Compression Ratio$/, asp: /^Aspiration$/, bore: /^Bore x Stroke/, gov: /^(Speed governor|Governor type)$/, start: /^Starter motor$/, engPower: /^(Prime power|Standby power)\s*\/ Speed/, speed: /^Rated speed$/, altPhase: /^Number of phases?$/, coolant: /^Coolant Capacity/, oil: /^Total Lubrication System Capacity/, pf: /^Power factor$/, vreg: /^Voltage regulation/, insul: /^Insulation grade$/, ip: /^Protection grade$/, excit: /^Exciter type$/, controller: /^Control System$/, dims: /^Overall Size:$/, weight: /^Weight ?\(kg\)$/ };
for (const r of recs) {
  const L = src(r.n); const end = L.indexOf("Sales Promises"); const T = end >= 0 ? L.slice(0, end) : L;
  const ei = T.findIndex((l) => /^\| Engine Specifications \|/.test(l)), ai = T.indexOf("Alternator Specifications");
  const pairs = []; // [dòng, ô nhãn, ô giá trị tiếp ngay]
  T.forEach((l, i) => { const c = cells(l); for (let k = 0; k + 1 < c.length; k++) pairs.push({ i, lab: c[k], val: c[k + 1], k }); if (c.length >= 3) for (let k = 0; k + 2 < c.length; k++) pairs.push({ i, lab: c[k] + " " + c[k + 1], val: c[k + 2], k }); });
  const find = (labRe, valEq, lo = 0, hi = T.length) => pairs.find((p) => p.i >= lo && p.i < hi && labRe.test(p.lab) && p.val === valEq);
  // ---- tên tổ máy
  const head = (T.find((l) => /^MODEL#/.test(l)) || "").slice(6);
  add(r, "genset=MODEL#", r.genset === head, `${r.genset} ↔ ${head}`);
  add(r, "genset=ô Genset Model", !!find(/^Genset Model$/, r.genset), r.genset);
  // ---- mã của bản ghi
  const ems = pairs.filter((p) => p.lab === "Engine Model" && p.k === 0).map((p) => p.val);
  const alts = pairs.filter((p) => p.lab === "Alternator model" && p.i > ai);
  if (r.kind === "engine") { add(r, "model động cơ=mọi ô Engine Model", ems.length >= 2 && ems.every((v) => v === r.model), `${r.model} ↔ ${[...new Set(ems)]}`); add(r, "đầu phát đi kèm(other)", alts.some((p) => p.val === r.other), `${r.other} ↔ ${alts.map((p) => p.val)}`); }
  else { add(r, "model đầu phát=ô Alternator model", alts.some((p) => p.val === r.model), `${r.model} ↔ ${alts.map((p) => p.val)}`); const setAlt = pairs.find((p) => p.lab === "Alternator model" && p.i < ei); add(r, "đầu phát khớp dòng tổ máy", !!setAlt && (setAlt.val === r.model || setAlt.val.endsWith(" " + r.model)), `${r.model} ↔ ${setAlt && setAlt.val}`); add(r, "động cơ đi kèm(other)", ems.includes(r.other), `${r.other} ↔ ${[...new Set(ems)]}`); }
  // ---- công suất: nhãn Prime ↔ prime, Standby ↔ standby
  const pw = (lab) => { const p = pairs.find((q) => q.i < ei && q.lab === lab); if (!p) return null; const m = p.val.match(/^(\d+(?:\.\d+)?)\s*KW\s*\/\s*(\d+(?:\.\d+)?)\s*KVA$/i); return m ? { kW: +m[1], kVA: +m[2] } : "?" + p.val; };
  for (const [lab, role] of [["Prime Power", "prime"], ["Standby Power", "standby"]]) {
    const s = pw(lab), got = r.power && r.power[role];
    if (s && typeof s === "object") add(r, "công suất " + role, !!got && got.kW === s.kW && got.kVA === s.kVA, JSON.stringify(got) + " ↔ " + JSON.stringify(s));
    else add(r, "công suất " + role + " (nguồn không đọc được → phải trống)", !got, JSON.stringify(got) + " ↔ " + JSON.stringify(s));
  }
  if (r.power) for (const role of Object.keys(r.power)) if (role !== "prime" && role !== "standby") add(r, "vai công suất lạ " + role, false, role);
  // ---- tần số
  const fp = pairs.find((p) => p.i < ei && p.lab === "Output Frequency / Rated speed"); const hm = (T.find((l) => /^(50|60)HZ\/\d{4}RPM$/.test(l)) || "");
  const fm = fp && fp.val.match(/^(50|60)Hz\/\d{4}rpm$/i);
  add(r, "tần số", !!fm && r.freq === +fm[1] && hm.startsWith(fm[1] + "HZ"), `${r.freq} ↔ ${fp && fp.val} / ${hm}`);
  // ---- hãng
  const mk = pairs.find((p) => p.i < ei && p.lab === "Engine Make"); const mkn = (r.makes && r.makes[0] && r.makes[0].name) || "";
  if (r.kind === "engine") add(r, "hãng động cơ", !!mk && mk.val.toLowerCase().replace(/\s/g, "") === mkn.toLowerCase().replace(/\s/g, ""), `${mkn} ↔ ${mk && mk.val}`);
  else { const ab = pairs.find((p) => p.i > ai && p.lab === "Alternator manufacturer"); add(r, "hãng đầu phát", !!ab && ab.val.toLowerCase() === mkn.toLowerCase().replace(/linz electric/, "linz"), `${mkn} ↔ ${ab && ab.val}`); }
  // ---- specs
  const hi = T.findIndex((l, k) => /^\| Open \| Soundproof$/.test(l) || l === "Open Soundproof Version");
  for (const [arr, bld] of [[r.specs || [], "open"], [r.encSpecs || [], "enclosed"]]) for (const s of arr) {
    const lab = KEYLAB[s.key]; const keyok = !!lab && lab.test(s.label.replace(/\s+/g, " ")) ;
    if (s.key === "engPower") { const pr = /^Prime/.test(s.label); }
    let ok = false, ct = "";
    if (s.key === "dims" || s.key === "weight") {
      const lines = T.map((l, i) => ({ l, i })).filter((x) => x.i > hi && hi >= 0 && cells(x.l).length === 2 && (s.key === "dims" ? /^Overall Size:$/.test(cells(x.l)[0]) : /^Weight ?\(kg\)$/.test(cells(x.l)[0])));
      const w = lines[(s.build || bld) === "open" ? 0 : 1]; ok = !!w && cells(w.l)[1] === s.value && (s.build || bld) === bld; ct = `${s.build} ${s.value} ↔ ${w && w.l}`;
    } else {
      const sec = s.key === "controller" ? [0, T.length] : r.kind === "alternator" && ["voltage", "phase"].includes(s.key) ? [0, ei] : [0, T.length];
      let p = find(new RegExp(s.label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s*")), s.value, ...sec);
      if (!p && ["bore", "cyl", "compr", "disp"].includes(s.key)) { // nhãn gãy dòng: giá trị là ô nguyên của dòng trong 3 dòng sau nhãn
        const li = T.findIndex((l) => new RegExp(s.label.split(" ")[0]).test(l)); p = pairs.find((q) => q.val === s.value && q.i >= li && q.i <= li + 3) ; ct = "gãy dòng: ";
      }
      if (!p && s.key === "controller") p = pairs.find((q) => /^Control System/.test(q.lab) && q.val === s.value);
      if (!p && s.key === "controller") { p = T.find((l) => l.includes(s.value)) ? { i: 0 } : null; ct = "(dòng Control System DSE…) "; }
      if (!p && s.key === "excit") p = T.includes("| Exciter type | Single bearing, Brushless,") ? { i: 0 } : null;
      ok = !!p; ct += `${s.key}: ${s.label} = ${s.value}`;
    }
    add(r, `spec ${s.key}${keyok ? "" : " (NHÃN LẠ)"}`, ok && keyok, ct + (s.label ? "" : ""));
    if (s.key === "engPower") { const m = /^(Prime|Standby)/i.exec(s.label)[1].toLowerCase(); const pl = pairs.find((q) => q.lab.toLowerCase().startsWith(m + " power") && q.val === s.value); add(r, "engPower vai↔nhãn " + m, !!pl, `${s.label} = ${s.value}`); }
  }
}
fs.writeFileSync(out, "n\tkind\tmodel\tloại\tkq\tchi_tiet\n" + res.join("\n"));
const tong = {}; for (const x of res) { const p = x.split("\t"); const k = p[3].replace(/ \(.*/, "").replace(/^spec \w+.*NHÃN LẠ\)/, "spec NHÃN LẠ"); tong[k] = tong[k] || { khop: 0, lech: 0 }; tong[k][p[4] === "khớp" ? "khop" : "lech"]++; }
console.log("bản ghi:", recs.length, "mục:", res.length, "lệch:", res.filter((x) => x.includes("\tLỆCH\t")).length);
for (const [k, v] of Object.entries(tong)) console.log(k, v.khop, v.lech);
