// Bộ kiểm riêng #1628 westinpower: TỰ đọc sources/westinpower/N.md, không dùng westinpowerT / sheetPick.
// node soat-1628-kiem-gia-tri.mjs <cây PR> <out.tsv>
import fs from "node:fs";
import { loadSide } from "./spec-diff.mjs";
const root = process.argv[2], out = process.argv[3];
const side = loadSide(root); const C = side.C; const ws = side.S.find((x) => x.id === "westinpower");
const sheetN = new Set(ws.specTables.filter((t) => String((t.rows || [])[0] || "").trim() === "Excellent Power Solution").map((t) => t.n));
const recs = C.fromSupplier(ws).filter((o) => sheetN.has(o.n));
const cache = new Map();
const src = (n) => { if (!cache.has(n)) cache.set(n, fs.readFileSync(`${root}/suppliers/sources/westinpower/${n}.md`, "utf8").split("\n").map((l) => l.trim())); return cache.get(n); };
const cells = (l) => (l.startsWith("|") ? l.replace(/^\|\s*/, "").split(/\s+\|\s*/).map((c) => c.trim()) : [l]);
const ws1 = (s) => String(s).replace(/\s+/g, " ").trim();
const res = []; const add = (r, loai, ok, ct) => res.push([r.n, r.kind, r.genset, loai, ok ? "khớp" : "LỆCH", ct].join("\t"));
const stat = {};
for (const r of recs) {
  const L = src(r.n);
  const ei = L.findIndex((l) => l === "ENGINE Specification");
  const ai = L.findIndex((l) => /^\|? ?ALTERNATOR \|? ?Specification$/.test(l));
  const sec = (i) => (i < ei ? "set" : i < ai ? "engine" : "alt");
  // đầu tờ
  const top = L.findIndex((l) => /^\|? ?T[A-Z]*\d+[A-Z]*(?:-\d)? \|? ?(50|60)Hz POWERED/.test(l));
  const hm = L[top].match(/^\|? ?(\S+) \|? ?(50|60)Hz/); const dgs = L[top + 2];
  add(r, "tên tổ máy = đầu tờ", r.genset === hm[1], `${r.genset} ↔ ${hm[1]}`);
  add(r, "Hz = đầu tờ", r.freq === +hm[2], `${r.freq} ↔ ${hm[2]}`);
  const dgm = dgs.match(/^DIESEL GENERATING SET (\d+)\/(\d+)V-(50|60)Hz/);
  add(r, "Hz = dòng DIESEL GENERATING SET", !!dgm && +dgm[3] === r.freq, `${dgs}`);
  // Hz ↔ tốc độ (set + engine)
  const rs = L.slice(0, ei).map(cells).find((c) => /^Rated rotation speed$/.test(c[0]));
  const es = L.slice(ei, ai).map(cells).find((c) => /^Engine speed Rated$/.test(c[0]));
  const rpm = (x) => (x ? +((x[x.length - 1].match(/\d{3,4}/) || [])[0]) : null);
  const want = r.freq === 50 ? 1500 : 1800;
  add(r, "tốc độ tờ ↔ Hz (1500 = 50, 1800 = 60)", [rpm(rs), rpm(es)].every((v) => v == null || v === want), `set ${rpm(rs)} · engine ${rpm(es)} · Hz ${r.freq}`);
  // công suất
  const esp = L.slice(0, ei).map(cells).find((c) => /^Power\(ESP\)$/.test(c[0])), prp = L.slice(0, ei).map(cells).find((c) => /^Power\(PRP\)$/.test(c[0]));
  const pw = (c) => { if (!c) return null; const m = c[c.length - 1].match(/^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/); return m && /^kVA\/kw$/i.test(c[1]) ? { kVA: +m[1], kW: +m[2] } : null; };
  for (const [role, c] of [["standby", esp], ["prime", prp]]) {
    const w = pw(c), g = r.power && r.power[role];
    add(r, `công suất ${role} (ESP = standby, PRP = prime; ô "kVA/kw" = kVA trước)`, w ? !!g && g.kVA === w.kVA && g.kW === w.kW : !g, `${JSON.stringify(g)} ↔ ${JSON.stringify(w)}`);
    if (w) {
      add(r, `kVA × 0,8 ≈ kW ${role} (7 %)`, Math.abs(w.kVA * 0.8 - w.kW) / w.kW < 0.07, `${w.kVA}/${w.kW}`);
    }
  }
  if (pw(esp) && pw(prp)) add(r, "standby ≥ prime", pw(esp).kVA >= pw(prp).kVA && pw(esp).kW >= pw(prp).kW, `${JSON.stringify(pw(esp))} ${JSON.stringify(pw(prp))}`);
  // dòng điện ↔ kVA / (√3 × V)
  const volt = dgm ? Math.max(+dgm[1], +dgm[2]) : null; // 3 pha 4 dây: số lớn là điện áp dây
  const cur = r.specs.find((s) => s.key === "current");
  const P = pw(esp) || pw(prp);
  if (cur && volt && P) { const I = +cur.value; const ok = [pw(esp), pw(prp)].some((p) => p && Math.abs(I / ((p.kVA * 1000) / (Math.sqrt(3) * volt)) - 1) <= 0.04); add(r, "dòng điện ↔ kVA / (√3 × V dòng tờ) ±4 %", ok, `${I} A ↔ ${P.kVA} kVA ${volt} V`); }
  const vs = r.specs.find((s) => s.key === "voltage"); if (vs && dgm) add(r, "Rated Voltage = V dây của dòng tờ", +vs.value === volt, `${vs.value} ↔ ${dgs}`);
  // mã động cơ / đầu phát
  const em = L.slice(ei, ai).map(cells).find((c) => c[0] === "Model" && c.length === 2), am = L.slice(ai).map(cells).find((c) => c[0] === "Type" && c.length === 2);
  const eN = em[1].normalize("NFKC"), aN = am[1];
  if (r.kind === "engine") { add(r, "mã động cơ = ô Model trang động cơ", r.model === eN, `${r.model} ↔ ${em[1]}`); add(r, "đầu phát đi kèm = ô Type trang đầu phát", r.other === aN, `${r.other} ↔ ${aN}`); }
  else { add(r, "mã đầu phát = ô Type trang đầu phát", r.model === aN, `${r.model} ↔ ${aN}`); add(r, "động cơ đi kèm = ô Model trang động cơ", r.other === eN, `${r.other} ↔ ${eN}`); }
  // từng spec
  for (const s of [...r.specs, ...(r.encSpecs || [])]) {
    const hits = [];
    L.forEach((l, i) => {
      const c = cells(l); if (c.length < 2) return;
      const lab = ws1(c[0]); const isBuild = s.build && /^(Open|Silent) Type$/.test(s.label);
      if (lab !== ws1(s.label)) return;
      let ok = false;
      if (c.length === 2 && c[1] === s.value && !s.unitCell) ok = true;
      else if (c.length === 3 && s.unitCell && ws1(c[1]) === ws1(s.unitCell) && c[2] === s.value) ok = true;
      else if (c.length === 3 && isBuild && (c[1] === s.value || c[2] === s.value) && !s.unitCell) ok = true;
      else if (c.length === 2 && s.unitCell && c[1] === s.value && /^(unit|%)/.test("")) ok = true;
      if (ok) hits.push(i);
    });
    // đúng cột: dims = ô 1, weight = ô 2 của dòng "Open/Silent Type"
    let colOK = true;
    if (s.build && hits.length) { const c = cells(L[hits[0]]); colOK = s.key === "dims" ? c[1] === s.value : s.key === "weight" ? c[2] === s.value : true; }
    // đúng vùng: khoá engine-page ở vùng engine, alt ở alt, set ở set
    const secs = [...new Set(hits.map(sec))];
    const expect = { speed: "engine", cyl: "engine", disp: "engine", bore: "engine", compr: "engine", gov: "engine", exhTemp: "engine", backPress: "engine", oil: "engine", coolant: "engine", freg: "engine", asp: "engine", intakeAir: "engine", fuel75: "engine", fuel50: "engine", poles: "alt", bearing: "alt", excit: "alt", insul: "alt", ip: "alt", avr: "alt", altitude: "alt", pitch: "alt", wires: "alt", voltage: "set", current: "set", pf: "set", dims: "set", weight: "set", elecv: "set" }[s.key];
    let secOK = !expect || secs.includes(expect) || (s.key === "fuel" && secs.length > 0);
    // khoá dùng chung (freg / fuel) trên bản ghi đầu phát: chấp nhận vùng engine (đã có cờ riêng)
    const ok = hits.length > 0 && colOK && secOK;
    stat[r.kind + ":" + s.key] = stat[r.kind + ":" + s.key] || [0, 0]; stat[r.kind + ":" + s.key][ok ? 0 : 1]++;
    add(r, `spec ${s.key} "${s.label}"${s.unitCell ? " [" + s.unitCell + "]" : ""}${s.build ? " (" + s.build + ")" : ""}`, ok, `${s.value} · vùng ${secs.join("/") || "KHÔNG THẤY"} · cột ${colOK}`);
  }
  // đơn vị: ô tiêu hao lít / giờ vs g/kWh; mọi giá trị fuel có unitCell hoặc đuôi
  for (const s of r.specs.filter((x) => /^fuel/.test(x.key))) {
    const txt = `${s.value} ${s.unitCell || ""}`; let kind = /g\s*\/\s*kw/i.test(txt) ? "g/kWh" : /(l|litre|liter)\s*\/?\s*(h|hour)|\bL\b|\dL/i.test(txt) ? "L/h" : "?";
    if (kind === "?") { const i = L.findIndex((l) => cells(l)[0].startsWith("Fuel consumption" + (s.key === "fuel" ? "100" : s.key.slice(4)) + "%")); const nx = L.slice(i + 1, i + 4).join(" "); if (/^\| L \| \/ h$|^\| \/ \| h|\| L \| \/ h/.test(nx.replace(/\s+/g, " ")) || /^\| ?L ?\| ?\/ h/.test(nx)) kind = "?(ô đơn vị L / h ở dòng dưới, không ghép)"; }
    add(r, `đơn vị tiêu hao ${s.key} đứng trong giá trị`, kind !== "?" && !kind.startsWith("?("), `${txt} → ${kind}`);
  }
}
fs.writeFileSync(out, "n\tloại\ttổ máy\tmục\tkết quả\tchi tiết\n" + res.join("\n") + "\n");
const bad = res.filter((x) => x.includes("\tLỆCH\t")); console.log("mục", res.length, "khớp", res.length - bad.length, "lệch", bad.length, "tờ", sheetN.size, "bản ghi", recs.length);
const grp = {}; for (const b of bad) { const k = b.split("\t")[3].replace(/".*$/, "").replace(/\s\[.*$/, ""); grp[k] = (grp[k] || 0) + 1; } console.log(grp);
console.log(bad.slice(0, 40).join("\n"));
