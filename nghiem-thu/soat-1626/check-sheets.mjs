// Kiểm ĐỘC LẬP (không dùng bộ đọc của PR): mọi bản ghi tờ (long-gen / uleengen / mecca-power, n 1001+) của nhánh PR so với chữ PDF
// ở pdf-dot-1b/text/<id>/<tên>.txt: (a) mỗi dòng bảng lưu là một dòng nguyên văn của chữ; (b) công suất prime / standby, kW / kVA, tần số
// đọc lại bằng regex riêng từ chữ; (c) mỗi thông số: nhãn có trong chữ, giá trị là ô của đúng nhãn đó, khoá ↔ nhãn đúng nghĩa (bảng ngữ nghĩa viết tay).
import fs from "node:fs";
import path from "node:path";
const SC = "/tmp/claude-0/s/571872746876/scratchpad";
const TXT = `${SC}/wt-txt/pdf-dot-1b/text`;
const cn = (id) => JSON.parse(fs.readFileSync(`${SC}/wt-pr/suppliers/cn/${id}.json`, "utf8"));
const data = JSON.parse(fs.readFileSync(`${SC}/chk/new.json`, "utf8"));
const IDS = ["long-gen", "uleengen", "mecca-power"];
const fails = [], oks = { rows: 0, power: 0, freq: 0, spec: 0, model: 0 };
const bad = (...a) => fails.push(a.join(" "));
const cellsOf = (l) => String(l).trim().replace(/^\|/, "").split("|").map((c) => c.trim());
const nsp = (s) => String(s).replace(/^●\s*/, "").replace(/\s+/g, " ").trim();
// khoá → nhãn đúng nghĩa (viết tay, độc lập với SHEET_PICK)
const SEM = {
  cyl: /cylinder/i, bore: /bore/i, disp: /displacement/i, compr: /compression/i, coolant: /coolant/i, oil: /(lubrication|lub oil|oil capacity)/i,
  fuel: /fuel consumption.*100\s?%/i, fuel75: /fuel consumption.*75\s?%/i, fuel50: /fuel consumption.*50\s?%/i, speed: /(rated speed|rated rpm|engine speed)/i,
  pf: /power factor/i, ip: /protection/i, dims: /(size|dimension)/i, weight: /(n\.w\.|weight)/i, controller: /controller/i, voltage: /voltage/i,
  asp: /(air intake|aspiration)/i, gov: /governor/i, altPhase: /phase/i, insul: /insulation/i, altitude: /altitude/i, poles: /pole/i, bearing: /bearing/i,
  excit: /exciter/i, vreg: /voltage regulation/i, freg: /frequency regulation/i,
};
// khoá ở phần động cơ / đầu phát / tổ máy của tờ: phần chữ nào chứa nhãn
const PART_OF = { cyl: "engine", bore: "engine", disp: "engine", compr: "engine", coolant: "engine", oil: "engine", fuel: "engine", fuel75: "engine", fuel50: "engine", asp: "engine", gov: "engine" };
const out = [];
for (const id of IDS) {
  const j = cn(id);
  const idx = fs.readFileSync(`${TXT}/${id}/_index.tsv`, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t"));
  const byN = new Map();
  for (const s of j.sources || []) if (s.n >= 1001 && s.n < 2000) byN.set(s.n, s);
  for (const t of (j.specTables || []).filter((t) => t.n >= 1001 && t.n < 2000)) {
    const src = byN.get(t.n); const row = idx.find((r) => r[0] === (src && (src.from || src.url))) || idx.find((r) => r[0] === (src && src.url));
    if (!row) { bad(id, t.n, "không thấy URL trong _index.tsv", src && src.url); continue; }
    const text = fs.readFileSync(`${TXT}/${id}/${row[6]}.txt`, "utf8");
    const lines = new Set(text.split(/\r?\n/).map((l) => l.trim()));
    t.rows.forEach((r, i) => { if (!lines.has(String(r).trim())) bad(id, t.n, t.title, "dòng lưu KHÔNG là dòng nguyên văn của chữ:", JSON.stringify(r)); else oks.rows++; });
    t._text = text; t._file = row[6];
  }
}
// bản ghi
const recs = data.newAll.filter((o) => IDS.includes(o.sup) && o.n >= 1001 && o.n < 2000);
const tables = {}; for (const id of IDS) tables[id] = cn(id).specTables.filter((t) => t.n >= 1001 && t.n < 2000);
const textOf = (id, n) => { const t = tables[id].find((t) => t.n === n); const j = cn(id); const src = j.sources.find((s) => s.n === n); const idx = fs.readFileSync(`${TXT}/${id}/_index.tsv`, "utf8").split(/\r?\n/).filter(Boolean).map((l) => l.split("\t")); const row = idx.find((r) => r[0] === (src.from || src.url)) || idx.find((r) => r[0] === src.url); return fs.readFileSync(`${TXT}/${id}/${row[6]}.txt`, "utf8"); };
const num = (x) => +String(x).replace(/[^\d.]/g, "");
const powerOf = (text, which) => { // which: "prime" | "standby"
  const re = which === "prime" ? /\|\s*(?:General Features\s*\|\s*)?Prime\s*power(?:\(\d+HZ\))?\s*\|\s*([\d.]+)\s*kW\s*\/\s*([\d.]+)\s*kVA/i : /\|\s*(?:LONGEN Made in China\s*\|\s*)?Standby\s*power(?:\(\d+HZ\))?\s*\|\s*([\d.]+)\s*kW\s*\/\s*([\d.]+)\s*kVA/i;
  const m = text.match(re); return m ? { kW: +m[1], kVA: +m[2] } : null;
};
const freqOf = (id, text) => { let m;
  if (id === "long-gen") m = text.match(/\|\s*(\d\d)Hz\s*$/m); else if (id === "uleengen") m = text.match(/Power\((\d\d)HZ\)/i); else m = text.match(/Frequency\/Speed\s*\|\s*(\d\d)Hz\//i);
  return m ? +m[1] : null; };
const seen = new Map();
for (const o of recs) {
  const text = textOf(o.sup, o.n), lines = text.split(/\r?\n/).map((l) => l.trim());
  const tag = `${o.sup} n${o.n} ${o.genset}/${o.kind} ${o.model}`;
  // công suất
  for (const w of ["prime", "standby"]) {
    const want = powerOf(text, w), got = o.power && o.power[w];
    if (!want && got) bad(tag, w, "bản ghi có công suất nhưng chữ không có:", JSON.stringify(got));
    else if (want && !got) bad(tag, w, "chữ có", JSON.stringify(want), "mà bản ghi thiếu");
    else if (want && (got.kW !== want.kW || got.kVA !== want.kVA)) bad(tag, w, "LỆCH: chữ", JSON.stringify(want), "bản ghi", JSON.stringify(got));
    else if (want) oks.power++;
  }
  if (o.power && o.power.rated) bad(tag, "có mức rated mà chữ không ghi rated");
  const wf = freqOf(o.sup, text);
  if (o.freq !== wf) bad(tag, "tần số: chữ", wf, "bản ghi", o.freq); else oks.freq++;
  // model
  const mline = o.kind === "engine" ? (o.line || "") : "";
  if (o.genset && !lines.some((l) => cellsOf(l).includes(o.genset))) bad(tag, "tên tổ máy không có ở ô nào của chữ");
  else oks.model++;
  const modelOk = lines.some((l) => new RegExp(`(^|[\\s|/])${o.model.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[\\s|,)/])`).test(l));
  if (!modelOk) bad(tag, "model", o.model, "không có trong chữ");
  // thông số
  for (const s of [...o.specs, ...o.encSpecs]) {
    const sem = SEM[s.key];
    if (!sem) { bad(tag, "khoá chưa có luật ngữ nghĩa", s.key); continue; }
    if (!sem.test(s.label)) bad(tag, "khoá", s.key, "↔ nhãn lạ", JSON.stringify(s.label));
    const cand = lines.filter((l) => l.startsWith("|") && cellsOf(l).length >= 2).filter((l) => { const c = cellsOf(l); return nsp(c[c.length - 2]) === nsp(s.label) || nsp(c[c.length - 2]).replace(/^\d+\s*/, "") === nsp(s.label) || nsp(c[c.length - 3] || "") === nsp(s.label); });
    // long-gen: đánh số "| 7 | Bore×Stroke(mm×mm) | 104 x 132"; uleengen: "| Displacement | 5.88L"; kích thước: "| Size(L*W*H):…" / "Overall Size: …"
    let cell = null;
    for (const l of cand) { const c = cellsOf(l); const v = c[c.length - 1]; if (nsp(v).replace(/\s/g, "").includes(nsp(s.value).replace(/\s/g, ""))) { cell = v; break; } }
    if (!cell && /^(dims|weight)$/.test(s.key)) {
      const v = nsp(s.value).replace(/\s/g, "");
      const hit = lines.find((l) => l.replace(/\s/g, "").includes(v) && (s.key === "dims" ? /(size|dimension)/i.test(l) || /^\d+x\d+x\d+$/.test(l.trim()) || lines[lines.indexOf(l) - 1] && /Silent/i.test(lines[lines.indexOf(l) - 1]) : /(N\.W\.|Weight)/i.test(l)));
      if (hit) cell = hit;
    }
    if (!cell) bad(tag, "thông số", s.key, JSON.stringify(s.label), "=", JSON.stringify(s.value), "KHÔNG khớp ô nào của nhãn đó (ứng viên:", cand.length, ")");
    else oks.spec++;
  }
  seen.set(tag, 1);
}
console.log(JSON.stringify(oks), "bản ghi tờ:", recs.length, "(mới:", data.added.filter((a) => IDS.includes(a.sup)).length + ")");
console.log("SAI:", fails.length); for (const f of fails) console.log(" -", f.slice(0, 400));
