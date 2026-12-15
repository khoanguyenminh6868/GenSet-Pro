// Tờ thông số perkins.com (87 PDF, Khoa duyệt 14/12/2026): node suppliers/perkins-sheets.mjs --index <_index.tsv> --text <thư mục chữ>
// rồi `merge-specs.mjs perkins` và `verify.mjs`. Chữ tách sẵn bằng `pdftotext -table -enc UTF-8` (<tên pdf>.txt); PDF không vào git.
//
// Ba mẫu tờ:
//   A "ElectropaK" một mã, một tốc độ (1206A: hai tốc độ): số đọc thẳng theo nhãn.
//   B "Electric Power Engines" một hay nhiều mã: hằng số chung một ô cho cả tờ; ô tách theo cột thì CHỈ theo `split` dưới đây (soát mắt
//     trên PDF, 14/12/2026); bảng công suất theo `blocks` (mã + tốc độ đúng thứ tự trên trang).
//   C tờ dòng máy 2 trang (2606C-E13TAG, 5012C-E46TAG, 5016…-E61TRG): chỉ hằng số, gán cho đúng mã tờ in (không có số TAG).
// Mỗi mã một bảng "Datasheet: <mã> — Perkins", các dòng viết lại từ dòng của tờ (mục "Theo từng mã" cuối tệp nguồn). Mã kiểm mọi số:
// số của dòng viết lại phải nằm trên dòng gốc; dòng ghi tên mã phải nằm trong khối của mã; kWe / kW net phải cùng tỉ lệ với các hàng
// khác của tờ (bắt lỗi in: 4012-46TAG2A standby 1500 v/p "1359 (1870)", `SKIP`). Câu lớp ổn tần ISO 8528-5 của tờ một mã: `govRows`. Chỉ công suất NET vào bảng (như volvo-penta: gross và
// net lệch > 3 % sẽ thành hai nguồn trái nhau); gross, kVA / kWe, baseload / COP / DCP ở nguyên trong chữ tờ.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { pdfText } from "./crawl-datasheets.mjs";
import { isSheetNo, nextSheetNo } from "./crawl-specs.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;

const both = (...m) => m.flatMap((x) => [[x, 1500], [x, 1800]]), at = (rpm, ...m) => m.map((x) => [x, rpm]);
const F4 = ["110", "100", "75", "50"], F5 = [...F4, "25"];
// Khoá = phần đầu tên tệp (trước "__"). `models` theo thứ tự cột; `split[nhãn]` = giá trị → các mã của ô đó; `blocks` = [mã, v/p] theo thứ
// tự hàng; `fuel` = mức tải của các cột tiêu hao (g/kWh), bỏ trống khi tờ ghi TBC; `provisional` = tờ có dấu chìm "Provisional".
const T = (p, ...s) => s.map((x) => p + x);
export const GROUP = {
  "1103A-33G": { blocks: both("1103A-33G", "1103A-33TG1", "1103A-33TG2"), fuel: F4, split: {
    compr: { "19.25:1": ["1103A-33G"], "17.25:1": ["1103A-33TG1", "1103A-33TG2"] }, asp: { "Naturally aspirated": ["1103A-33G"], Turbocharged: ["1103A-33TG1", "1103A-33TG2"] } } },
  "1104C-44G-TG-TAG": { models: T("1104C-44", "G1", "G2", "TG1", "TG2", "TG3", "TAG1", "TAG2"), fuel: F4,
    blocks: [...both("1104C-44G1"), ...at(1800, "1104C-44G2", "1104C-44TG1"), ...at(1500, "1104C-44TG2", "1104C-44TG3"), ...both("1104C-44TAG1", "1104C-44TAG2")], split: {
      compr: { "19.3:1": T("1104C-44", "G1", "G2"), "18.2:1": T("1104C-44", "TG1", "TG2", "TG3", "TAG1", "TAG2") },
      asp: { Turbocharged: T("1104C-44", "TG1", "TG2", "TG3") }, // ô G "Natuarally aspirated" (in sai chữ) và ô TAG hai dòng: không đọc
      oil: { "7 (2)": T("1104C-44", "G1", "G2"), "8.0 (2.1)": T("1104C-44", "TG1", "TG2", "TG3", "TAG1", "TAG2") },
      coolant: { "12.8 (3.4)": T("1104C-44", "G1", "G2"), "12.6 (3.3)": T("1104C-44", "TG1", "TG2", "TG3", "TAG1", "TAG2") } } },
  "1104D-E44TAG": { blocks: [...at(1800, "1104D-E44TG1"), ...both("1104D-E44TAG1", "1104D-E44TAG2")], fuel: F4, split: {
    asp: { Turbocharged: ["1104D-E44TG1"], "Turbocharged air-to-air chargecooled": ["1104D-E44TAG1", "1104D-E44TAG2"] }, coolant: { "16.5 (4.3)": ["1104D-E44TG1"], "17 (4.5)": ["1104D-E44TAG1", "1104D-E44TAG2"] } } },
  // TAG2 / TAG3 có bản Non-Switchable và Switchable (1.800 v/p lệch 1–2 kW): chỉ bản Non-Switchable, như brochure (#1418).
  "1106A-70TG-TAG": { blocks: [...both("1106A-70TG1", "1106A-70TAG2"), ["", 1500], ["", 1800], ...both("1106A-70TAG3"), ["", 1500], ["", 1800], ...at(1500, "1106A-70TAG4")], fuel: F4, split: {
    compr: { "18.2:1": ["1106A-70TG1", "1106A-70TAG2"], "16:1": ["1106A-70TAG3", "1106A-70TAG4"] }, asp: { Turbocharged: ["1106A-70TG1"], "Turbocharged aftercooled": ["1106A-70TAG2", "1106A-70TAG3", "1106A-70TAG4"] } } },
  "1106D-E70TAG": { blocks: [...both("1106D-E70TAG2", "1106D-E70TAG3", "1106D-E70TAG4"), ...at(1800, "1106D-E70TAG5")], fuel: F4 },
  "1204J-E44TTAG": { blocks: both("1204J-E44TTAG2"), fuel: F4, split: { asp: { "Series turbocharged and air-to-air chargecooled": ["1204J-E44TTAG2"] } } },
  "1206J-E70TTAG": { blocks: [...both("1206J-E70TTAG3"), ...at(1800, "1206J-E70TTAG4")], fuel: F4 },
  "1506A-E88TAG1-5": { blocks: [...at(1500, "1506A-E88TAG1"), ...both(...T("1506A-E88TAG", "2", "3", "4", "5"))], fuel: F4 },
  "1706A-E93TAG1": { blocks: at(1500, "1706A-E93TAG1"), fuel: F5 },
  "1706A-E93TAG2": { blocks: both("1706A-E93TAG2"), fuel: F5 },
  "1706D-E93TAG": { blocks: at(1800, "1706D-E93TAG1", "1706D-E93TAG2"), fuel: F5 },
  "1706J-E93TAG1": { blocks: at(1500, "1706J-E93TAG1"), fuel: F5 },
  "1706J-E93TAG2": { blocks: both("1706J-E93TAG2"), fuel: F5 },
  "2206A-E13TAG2-3-5-6": { blocks: both(...T("2206A-E13TAG", "2", "3", "5", "6")), fuel: F4 },
  "2206C-E13TAG2-3": { blocks: both("2206C-E13TAG2", "2206C-E13TAG3"), fuel: F4 },
  "2206D-E13TAG2-3_1800": { blocks: at(1800, "2206D-E13TAG2", "2206D-E13TAG3"), fuel: F4 },
  "2206D-E13TAG3_1500": { blocks: at(1500, "2206D-E13TAG3"), fuel: F4 },
  "2406J-E13TAG3": { blocks: both("2406J-E13TAG3"), fuel: F4 },
  "2806A-E18TAG-TTAG": { blocks: [...both(...T("2806A-E18", "TAG1A", "TAG2", "TAG3", "TTAG4", "TTAG5")), ...at(1800, "2806A-E18TTAG6", "2806A-E18TTAG7")], fuel: F4, split: {
    compr: { "14.5:1": T("2806A-E18", "TAG1A", "TAG2", "TAG3"), "14:1": T("2806A-E18", "TTAG4", "TTAG5", "TTAG6", "TTAG7") },
    oil: { "62 (16.4)": T("2806A-E18", "TAG1A", "TAG2", "TAG3"), "68 (18)": T("2806A-E18", "TTAG4", "TTAG5", "TTAG6", "TTAG7") },
    coolant: { "61 (16.1)": T("2806A-E18", "TAG1A", "TAG2", "TAG3"), "110 (29)": T("2806A-E18", "TTAG4", "TTAG5", "TTAG6", "TTAG7") } } },
  "2806C-E18TAG-TTAG": { blocks: [...both("2806C-E18TAG1A", "2806C-E18TAG3"), ...at(1800, "2806C-E18TTAG6", "2806C-E18TTAG7")], fuel: F4, split: {
    compr: { "14.5:1": T("2806C-E18", "TAG1A", "TAG3"), "14.0:1": T("2806C-E18", "TTAG6", "TTAG7") },
    oil: { "62 (16.4)": T("2806C-E18", "TAG1A", "TAG3"), "68 (18)": T("2806C-E18", "TTAG6", "TTAG7") },
    coolant: { "61 (16.1)": T("2806C-E18", "TAG1A", "TAG3"), "110 (29)": T("2806C-E18", "TTAG6", "TTAG7") } } },
  "2806F-E18TAG2_1800": { blocks: at(1800, "2806F-E18TAG2"), fuel: ["100", "75", "50", "25", "10"] },
  "2806FA-E18TAG1-2": { blocks: at(1500, "2806FA-E18TAG1", "2806FA-E18TAG2"), fuel: ["110", "100", "75", "70", "50", "25"], noGen: true },
  "2806J-E18TAG1": { blocks: both("2806J-E18TAG1"), fuel: F4 },
  "4008-30TAG": { blocks: at(1500, "4008-30TAG1", "4008-30TAG2", "4008-30TAG3"), fuel: F4 },
  "4012-46TAG": { blocks: [...at(1500, "4012-46TAG0A"), ...both("4012-46TAG1A", "4012-46TAG2A", "4012-46TAG3A")], fuel: F4, split: {
    coolant: { "223 (58.9)": T("4012-46", "TAG0A", "TAG1A", "TAG2A"), "233 (61.6)": ["4012-46TAG3A"] } } },
  "4012-46TWG": { blocks: both("4012-46TWG2A", "4012-46TWG3A", "4012-46TWG4A"), fuel: F4 },
  "4016-61TRG": { blocks: at(1500, "4016-61TRG1", "4016-61TRG2", "4016-61TRG3"), fuel: ["110", "100", "Baseload", "75", "50"] },
  "4016TAG": { blocks: at(1500, "4016TAG1A", "4016TAG2A"), fuel: ["110", "100", "Baseload", "75", "50"] },
  // Dung tích 07G / 11G in một chữ số lẻ ("0.7 (46.5)", "1.1 (69)"): lệch > 1 % so với chính số in³ của tờ → không đọc (luật 1,131 L).
  "403F-403J": { models: ["403J-07G", "403F-07G", "403J-11G", "403F-11G", "403F-15G"], blocks: [["403J-07G", 1500], ["403F-07G", 1800], ["403J-11G", 1500], ["403F-11G", 1800], ["403F-15G", 1800]], fuel: F4, split: {
    disp: { "1.5 (91)": ["403F-15G"] }, cyl: { 3: ["403J-07G", "403F-07G", "403J-11G", "403F-11G", "403F-15G"] },
    bore: { "67 x 72": ["403J-07G", "403F-07G"], "77 x 81": ["403J-11G", "403F-11G"], "84 x 90": ["403F-15G"] },
    compr: { "23.5:1": ["403J-07G", "403F-07G"], "23:1": ["403J-11G", "403F-11G"], "22.5:1": ["403F-15G"] },
    oil: { "3.1 (0.8)": ["403J-07G", "403F-07G"], "6.0 (1.6)": ["403F-15G"] }, coolant: { "2.6 (0.7)": ["403J-07G", "403F-07G"], "6.0 (1.6)": ["403F-15G"] } } },
  "404J-E22TAG": { blocks: both("404J-E22TAG"), fuel: F4 },
  "5006A-E23TAG": { blocks: at(1500, "5006A-E23TAG1", "5006A-E23TAG2"), fuel: ["ESP", "100", "75", "50"], provisional: true },
  "5006AC-E23TAG": { blocks: at(1500, "5006AC-E23TAG1", "5006AC-E23TAG2"), fuel: ["ESP", "100", "75", "50"], provisional: true },
  "5008A-E30TAG": { blocks: at(1500, "5008A-E30TAG1", "5008A-E30TAG2", "5008A-E30TAG3"), fuel: ["ESP", "100", "75", "50"], provisional: true },
  "5008AC-E30TAG": { blocks: at(1500, "5008AC-E30TAG1", "5008AC-E30TAG2", "5008AC-E30TAG3"), fuel: ["ESP", "100", "75", "50"], provisional: true },
  "5008C-E30TAG": { blocks: at(1800, "5008C-E30TAG4", "5008C-E30TAG5"), fuel: null }, // tiêu hao theo DCP, không phải prime
  "5012A-E46TAG": { blocks: at(1500, ...T("5012A-E46TAG", "1", "2", "3", "4")), fuel: null },
  "5012AC-E46TAG": { blocks: at(1500, ...T("5012AC-E46TAG", "1", "2", "3", "4")), fuel: null },
  "904J-E36TAG_a": { blocks: both("904J-E36TAG3"), fuel: null },
  "904J-E36TAG_b": { blocks: both("904J-E36TAG1"), fuel: null },
};
export const SERIES = { "2606C-E13TAG": "2606C-E13TAG", "5012C-E46TAG": "5012C-E46TAG", "5016A-E61TRG": "5016A-E61TRG", "5016AC-E61TRG": "5016AC-E61TRG", "5016C-E61TRG": "5016C-E61TRG" };
// Ô tờ in sai (tự mâu thuẫn trong chính tờ): không đọc. [tệp, mã, v/p, mức] + số in + căn cứ.
export const SKIP = [
  ["4012-46TAG", "4012-46TAG2A", 1500, "standby", "1359", "tờ in 1359 kWm (1870 hp); 1870 hp = 1394 kWm, mọi hàng khác gross − net = 72–81, hàng này 108; tờ cũ 1826/01/08 và Power Selector ghi 1395"],
];

const LABELS = [["cyl", /^(?:Number of cylinders|Cylinders)$/i], ["disp", /^Displacement(?:, litres \(in3\))?$/i], ["asp", /^Aspiration$/i], ["bore", /^Bore and stroke(?:, mm \(in\))?$/i],
  ["inject", /^Combustion system$/i], ["cycle", /^Cycle$/i], ["compr", /^Compression ratio$/i], ["oil", /^Total lubricating (?:oil )?capacity(?:, ?litres \(US gal\))?$/i],
  ["cooling", /^Cooling system$/i], ["coolant", /^Total coolant capacity(?:, litres \(US gal\))?\*?$/i]];
// Chữ PDF có ký tự điều khiển (\x07) trước ô "Turbocharged and air-to-air charge cooled" của các tờ 2506.
const clean = (s) => s.replace(/[\u0000-\u0008\u200b-\u200d\ufeff]/g, " ").replace(/×/g, "x").replace(/\s+/g, " ").trim();
const figs = (s) => clean(s).match(/\d+(?:\.\d+)?/g) || [];
const RATE = "(Continuous baseload|Baseload|COP|DCP|ESP|Prime\\/DCP\\/LTP|Prime\\/DCP|Prime power|Prime|Standby\\/ESP|Standby \\(maximum\\)|Emergency standby power|Standby power|Standby)";
const ratingOf = (t) => (/^prime/i.test(t) ? "prime" : /standby|^ESP/i.test(t) ? "standby" : null);

// Nhãn | giá trị của bảng "Specification" (chỉ trước bảng công suất / thiết bị). Nhãn gãy dòng ("Total lubricating oil capacity, litres" +
// "(US gal)") vẫn là một nhãn; đơn vị trong ngoặc bị tách cột ("(US   gal)") được ghép lại trước khi tách ô.
export function constants(raw) {
  const all = raw.split(/\r?\n/), i0 = Math.max(0, all.findIndex((l) => /^\s*(?:Specification|Number of cylinders)/.test(l)));
  const out = {};
  for (const l of all.slice(i0)) {
    if (/Technical [Ii]nformation|Standard [Ee]quipment/.test(l)) break;
    const c = l.replace(/\(US\s+gal\)/g, "(US gal)").replace(/(\d)\s+US\s+gal/g, "$1 US gal").split(/\s{3,}|\t/).map(clean).filter(Boolean);
    if (c.length < 2) continue;
    const k = LABELS.find(([, re]) => re.test(c[0]) || re.test(`${c[0]} (US gal)`));
    if (!k) continue;
    (out[k[0]] ||= []).push({ label: c[0].replace(/\*$/, ""), cells: c.slice(1), line: clean(l) });
  }
  return out;
}
// Hàng công suất của tờ, theo thứ tự trang: { type, gross, net, kVA, kWe, rest, line, i }.
export function powerRows(raw, { noGen = false } = {}) {
  const N = "(\\d+(?:\\.\\d+)?)", HP = "(?:\\s*\\(\\s*[\\d.]+\\))?";
  const re = new RegExp(`(?<![\\w/])${RATE}\\s+${N}${HP}\\s+${N}${HP}${noGen ? "()()" : `\\s+${N}\\s+${N}`}(?![\\d.])(.*)$`);
  return raw.split(/\r?\n/).map((l, i) => { const m = l.match(re); return m && { type: m[1], gross: +m[2], net: +m[3], netText: m[3], kVA: +m[4] || null, kWe: +m[5] || null, rest: m[6], line: clean(l), i }; }).filter(Boolean);
}

export function readGroup(raw, g, name) {
  const models = g.models || [...new Set(g.blocks.map(([m]) => m).filter(Boolean))], tables = new Map(models.map((m) => [m, []])), problems = [];
  const con = constants(raw);
  for (const [k] of LABELS) {
    const xs = con[k] || [];
    if (!xs.length) { if (k !== "cycle") problems.push(`${name}: không có dòng ${k}`); continue; }
    const x = xs[0], sp = g.split && k in g.split ? g.split[k] : undefined;
    if (sp === null) { problems.push(`${name}: ${k} tách cột, chưa gán (${x.line})`); continue; }
    if (sp) {
      for (const [v, ms] of Object.entries(sp)) {
        if (!x.line.includes(v)) throw new Error(`${name}: ${k} "${v}" không có trên dòng "${x.line}"`);
        for (const m of ms) tables.get(m).push({ row: `| ${x.label} | ${v}`, from: x.line });
      }
      continue;
    }
    if (x.cells.length !== 1) { problems.push(`${name}: ${k} nhiều ô, chưa gán (${x.line})`); continue; }
    for (const m of models) tables.get(m).push({ row: `| ${x.label} | ${x.cells[0]}`, from: x.line });
  }
  const em = raw.split(/\r?\n/).map(clean).find((l) => /^Emissions\s/.test(l) && /Stage|Tier/.test(l));
  if (em && name !== "403F-403J") for (const m of models) tables.get(m).push({ row: `| Emissions | ${em.replace(/^Emissions\s+/, "").replace(/\s*\*$/, "")}`, from: em });
  if (g.blocks) {
    const rows = powerRows(raw, g), unit = /kWm\s*\(hp\)/.test(raw) ? "kWm" : "kW", lines = raw.split(/\r?\n/);
    // Một khối = các hàng liền nhau; khối mới mở ở hàng đầu tiên của chuỗi Baseload → Prime → Standby (hoặc Prime → Standby → COP).
    const order = (t) => (/COP/.test(t) ? 3 : ratingOf(t) === "standby" ? 2 : /baseload/i.test(t) ? 0 : 1), blocks = [];
    for (const r of rows) { const b = blocks[blocks.length - 1]; if (!b || order(r.type) <= order(b[b.length - 1].type)) blocks.push([r]); else b.push(r); }
    if (blocks.length !== g.blocks.length) throw new Error(`${name}: ${blocks.length} khối công suất, khai ${g.blocks.length}`);
    const ratio = rows.filter((r) => r.kWe).map((r) => r.kWe / r.net).sort((a, b) => a - b), mid = ratio[ratio.length >> 1];
    blocks.forEach((b, j) => {
      const [m, rpm] = g.blocks[j], end = blocks[j + 1]?.[0].i ?? b[b.length - 1].i + 2, span = lines.slice(b[0].i - 1, end);
      // Dòng ghi tốc độ / tên mã trong khối phải là của khối.
      const sp = span.slice(1).join("\n").match(/(?<![\d(.])(1500|1800)(?!\d|\s*\()/);
      if (sp && Number(sp[1]) !== rpm && !b.some((r) => [r.gross, r.net, r.kVA, r.kWe].includes(Number(sp[1])))) throw new Error(`${name}: khối ${j + 1} khai ${rpm}, tờ in ${sp[1]}`);
      if (!m) return;
      for (const r of b) {
        const rate = ratingOf(r.type);
        if (!rate) continue;
        const bad = SKIP.find((s) => s[0] === name && s[1] === m && s[2] === rpm && s[3] === rate);
        if (bad) { if (r.netText !== bad[4]) throw new Error(`${name}: SKIP không khớp ${r.line}`); problems.push(`${name}: bỏ ${m} ${rpm} ${rate}: ${bad[5]}`); continue; }
        if (r.net >= r.gross) throw new Error(`${name}: net ≥ gross ${r.line}`);
        if (r.kWe && r.kWe < r.kVA && Math.abs(r.kWe / r.net / mid - 1) > 0.02 && r.net > 60) problems.push(`${name}: kWe/net lệch ${m} ${rpm} ${rate}: ${r.line}`);
        tables.get(m).push({ row: `| Net engine ${rate} power, ${unit}, ${rpm} rpm | ${r.netText} ${unit} / ${rpm} rpm`, from: r.line });
      }
      if (!g.fuel) return;
      // Tiêu hao: ô gộp hai / ba hàng, chữ rơi vào một dòng của khối: đúng một dòng có đủ số cột.
      const n = g.fuel.length, cand = lines.slice(b[0].i, end).map((l, k) => ({ l, r: b.find((q) => q.i === b[0].i + k) })).map(({ l, r }) => ({ l: clean(l), v: (r ? r.rest : l.replace(/\S*[A-Za-z]\S*/g, " ").replace(/(?<!\S)(1500|1800)(?!\S)/g, " ")).trim().split(/\s+/).filter(Boolean) }))
        .filter((x) => x.v.length === n && x.v.every((q) => /^(\d{3}(\.\d)?|-)$/.test(q)));
      const hit = cand[0];
      if (!hit || (cand.length > 1 && !g.noGen)) { problems.push(`${name}: tiêu hao ${m} ${rpm} đọc được ${cand.length} dòng`); return; }
      g.fuel.forEach((load, k) => { if (/^(100|75|50)$/.test(load) && hit.v[k] !== "-") tables.get(m).push({ row: `| Fuel consumption at ${load}% prime power, ${rpm} rpm, g/kWh | ${hit.v[k]}`, from: hit.l }); });
    });
    // Tên mã đầy đủ in ở cột Model phải nằm trong (hoặc kề) các khối của mã.
    const span = {};
    blocks.forEach((b, j) => { const m = g.blocks[j][0]; if (m) (span[m] ||= []).push(b[0].i, b[b.length - 1].i); });
    for (const m of Object.keys(span)) {
      const lo = Math.min(...span[m]) - 1, hi = Math.max(...span[m]) + 1;
      const hits = lines.map((l, i) => (new RegExp(`(?<![\\w-])${m}(?![\\w-])`).test(l) ? i : -1)).filter((i) => i >= rows[0].i - 1 && i <= rows[rows.length - 1].i + 1);
      if (!hits.some((i) => i >= lo && i <= hi)) problems.push(`${name}: nhãn ${m} không nằm trong khối của nó`);
    }
  }
  return { tables, problems };
}

export function readSingle(raw, name) {
  const model = (raw.match(/(?:Series\s+|^\s*)(\d{3,4}[A-Z]{0,2}-[A-Z0-9]+)/) || [])[1], problems = [], rows = [];
  if (!model || !name.startsWith(model.replace(/G1$/, "G").slice(0, 8))) throw new Error(`${name}: tiêu đề tờ ghi ${model}`);
  const con = constants(raw);
  for (const [k] of LABELS) {
    const x = (con[k] || [])[0];
    if (!x) { problems.push(`${name}: không có dòng ${k}`); continue; }
    // Ô thứ hai chỉ là cùng số theo hệ Anh (in, in3, US gal).
    if (x.cells.length > 2 || (x.cells[1] && !/(?:in|in3|US gal)$/.test(x.cells[1]))) { problems.push(`${name}: ${k} nhiều ô (${x.line})`); continue; }
    rows.push({ row: `| ${x.label} | ${x.cells[0]}`, from: x.line });
  }
  const lines = raw.split(/\r?\n/), speeds = [];
  const pw = [];
  let rpm = null, pending = null;
  // Cột: kVA | kWe | gross kWm | hp | net kWm | hp; tốc độ in cạnh hàng Prime (hoặc hàng giữa ba hàng).
  const re = new RegExp(`(?:(1500|1800)\\s+)?(?<![\\w/])${RATE}\\s+([\\d.]+)\\s+([\\d.]+)\\s+([\\d.]+|-)\\s+([\\d.]+|-)\\s+([\\d.]+)\\s+([\\d.]+)\\s*$`);
  for (const l of lines) {
    const m = l.match(re);
    if (!m) continue;
    if (m[1]) { rpm = Number(m[1]); speeds.push(rpm); if (pending) { pending.rpm = rpm; pending = null; } }
    const r = { type: m[2], kWe: +m[4], gross: +m[5], net: +m[7], hp: +m[8], netText: m[7], rpm: /baseload/i.test(m[2]) ? null : rpm, line: clean(l) };
    if (!r.rpm) pending = r;
    pw.push(r);
  }
  if (!pw.length) problems.push(`${name}: không đọc được công suất`);
  for (const r of pw) {
    const rate = ratingOf(r.type);
    if (!rate) continue;
    if (!r.rpm) throw new Error(`${name}: không có tốc độ: ${r.line}`);
    if (Math.abs(r.net * 1.341 / r.hp - 1) > 0.06) problems.push(`${name}: net kWm ↔ hp lệch: ${r.line}`);
    rows.push({ row: `| Net engine ${rate} power, kWm, ${r.rpm} rpm | ${r.netText} kWm / ${r.rpm} rpm`, from: r.line });
  }
  const sp = [...new Set(speeds)], tail = lines.slice(Math.max(0, lines.findIndex((l) => /Percent of prime power|Power rating/.test(l))));
  for (const l of tail) {
    if (sp.length === 1) {
      const m = clean(l).match(/^(Prime power|100%|75%|50%)(?: Prime)? (\d{3}(?:\.\d)?)(?: (\d+(?:\.\d+)?))?$/);
      // 1104A-44TG2: cột "g/kWh" của tờ in số US gal/hr ("100% 4.1 18.7"): chỉ đọc cột l/hr.
      const g = !m && clean(l).match(/^(100%|75%|50%) \d\.\d (\d+\.\d)$/);
      if (g) rows.push({ row: `| Fuel consumption at ${g[1]} prime power, ${sp[0]} rpm, l/hr | ${g[2]}`, from: clean(l) });
      if (!m) continue;
      const load = /^Prime|^100/.test(m[1]) ? "100%" : m[1];
      rows.push({ row: `| Fuel consumption at ${load} prime power, ${sp[0]} rpm, g/kWh | ${m[2]}`, from: clean(l) });
      if (m[3]) rows.push({ row: `| Fuel consumption at ${load} prime power, ${sp[0]} rpm, l/hr | ${m[3]}`, from: clean(l) });
    } else {
      const m = clean(l).match(/^(100|75|50) (\d{3}(?:\.\d)?) (\d+(?:\.\d+)?) (\d{3}(?:\.\d)?) (\d+(?:\.\d+)?)$/);
      if (m) sp.forEach((s, k) => rows.push({ row: `| Fuel consumption at ${m[1]}% prime power, ${s} rpm, g/kWh | ${m[2 + 2 * k]}`, from: clean(l) }, { row: `| Fuel consumption at ${m[1]}% prime power, ${s} rpm, l/hr | ${m[3 + 2 * k]}`, from: clean(l) }));
    }
  }
  if (!rows.some((r) => /Fuel consumption/.test(r.row))) problems.push(`${name}: không đọc được tiêu hao`);
  return { tables: new Map([[model, rows]]), problems };
}

// Tờ dòng máy 2 trang, hai cột chữ đan nhau: chỉ ô "nhãn | số" còn nguyên trên một dòng.
export function readSeries(raw, model) {
  const rows = [], lines = raw.split(/\r?\n/).map(clean);
  for (const [label, re] of [["Cylinders", /Cylinders (\d{1,2}(?: vee)?)$/], ["Displacement, litres (in3)", /Displacement,? litres \(in3\) ([\d.]+ \([\d.]+\))$/],
    ["Bore and stroke, mm (in)", /Bore and stroke, mm \(in\) (\d+ (?:\([\d.]+\) )?x \d+ \([\d.x ]+\))$/], ["Compression ratio", /Compression ratio ([\d.]+:1)$/]]) {
    const hit = lines.map((l) => ({ l, m: l.match(re) })).filter((x) => x.m);
    if (hit.length === 1) rows.push({ row: `| ${label} | ${hit[0].m[1]}`, from: hit[0].l });
  }
  return { tables: new Map([[model, rows]]), problems: rows.length < 3 ? [`${model}: chỉ ${rows.length} dòng`] : [] };
}

export function readSheet(raw, name) {
  if (SERIES[name]) return readSeries(raw, SERIES[name]);
  if (GROUP[name]) return readGroup(raw, GROUP[name], name);
  return readSingle(raw, name);
}

// Câu lớp ổn tần ISO 8528-5 của động cơ (C.govClassOf: "Governing to ISO 8528-5 class G3 with isochronous capability", 4006 "| l Digital
// governing to ISO 8528-5 | Class G2 with"; lop-g-con-sot, điều phối duyệt 16/12/2026) nằm ở mục thiết bị, ngoài bảng thông số: dòng của
// bảng là ĐOẠN NGUYÊN VĂN (`quote`, bỏ dấu đầu dòng "l\t" của PDF), không viết lại → không vào mục "Theo từng mã" của nguồn (test đối chiếu
// với "Chữ đầy đủ của tờ"). Chỉ gán khi tờ là của MỘT mã; tờ nhiều mã có câu thì báo, không gán (87 tờ 16/12/2026: không tờ nào).
// `full` = chữ tờ đã qua pdfText (chữ ghi vào nguồn). Mỗi đoạn một lần (tờ in lại câu ở trang 2 vẫn là một dòng).
export function govRows(full) {
  const out = [];
  for (const l of String(full).split(/\r?\n/)) {
    const g = C.govClassOf(l.replace(/[\u0000-\u0008]/g, ""));
    if (g && !out.some((r) => r.row === g.quote)) out.push({ row: g.quote, from: l, gov: g.value });
  }
  return out;
}

// Mọi số của dòng viết lại nằm trên dòng gốc (tốc độ và mức tải là chữ của tiêu đề bảng / khối, không xét).
export function strayFigures({ row, from }) {
  const have = new Set(figs(from)), value = row.split(" | ")[1].replace(/ \/ (1500|1800) rpm$/, "");
  return figs(value).filter((v) => !have.has(v));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
  const index = arg("--index"), textDir = arg("--text"), dry = process.argv.includes("--dry");
  if (!index || !textDir) { console.error("usage: perkins-sheets.mjs --index <_index.tsv> --text <dir> [--dry]"); process.exit(2); }
  const dsFile = path.join(ROOT, "datasheets", "perkins.json"), dir = path.join(ROOT, "sources", "perkins"), ds = JSON.parse(fs.readFileSync(dsFile, "utf8"));
  const asset = (u) => (u.match(/media_string_id=([^&]+)/) || u.match(/Caterpillar\/([^/?]+)$/) || [null, u])[1].replace(/-$/, "").toUpperCase();
  const nOf = new Map(ds.map((t) => [asset(t.url), t.n]));
  let n = nextSheetNo(Math.max(...fs.readdirSync(dir).map((f) => parseInt(f, 10)).filter(isSheetNo)));
  const known = new Set(ds.map((t) => t.n));
  for (const l of fs.readFileSync(index, "utf8").trim().split(/\r?\n/).slice(1)) {
    const c = l.split("\t"), url = c[2], date = c[3], base = path.basename(c[4], ".pdf"), name = base.split("__")[0], raw = fs.readFileSync(path.join(textDir, `${base}.txt`), "utf8");
    const { tables, problems } = readSheet(raw, name);
    for (const p of problems) console.log("!", p);
    for (const rows of tables.values()) for (const r of rows) { const bad = strayFigures(r); if (bad.length) throw new Error(`${name}: ${r.row} có số ${bad} không ở dòng "${r.from}"`); }
    const gov = govRows(pdfText(raw).trim());
    if (gov.length && tables.size !== 1) console.log("!", `${name}: câu lớp ổn tần trên tờ ${tables.size} mã, chưa gán (${gov.map((g) => g.row).join(" / ")})`);
    const old = nOf.get(asset(url)), num = old ?? n;
    if (!old) n = nextSheetNo(n);
    const head = "## Theo từng mã (tờ perkins.com tải 14/12/2026)";
    const derived = [...tables].map(([m, rows]) => `### ${m}\n\n${rows.map((r) => r.row).join("\n")}`).join("\n\n");
    const note = `Các dòng dưới đây do suppliers/perkins-sheets.mjs viết lại từ các dòng của tờ ở trên, mỗi mã đúng cột / khối của nó.${GROUP[name]?.provisional ? " Tờ có dấu chìm \"Provisional\" (số tạm của hãng)." : ""}`;
    const file = path.join(dir, `${num}.md`), full = pdfText(raw).trim();
    // Tờ đã có: giữ nguyên tệp cũ (dòng bảng cũ trích ở đó), thêm chữ đầy đủ của tờ tải 14/12 khi tệp cũ chỉ giữ dòng trích.
    const prev = old && fs.existsSync(file) ? fs.readFileSync(file, "utf8").split(`\n${head}`)[0].trimEnd() : null;
    const body = prev ? `${prev}\n\n${head}\n\n${note}\n\n${derived}\n\n## Chữ đầy đủ của tờ (tải ${date})\n\n${full}\n` : `URL: ${url}\nAccessed: ${date}\n\n${full}\n\n${head}\n\n${note}\n\n${derived}\n`;
    const made = [];
    for (const [m, rows] of tables) {
      // Tờ đã nạp đúng mã này: chỉ thêm khoá bảng cũ chưa có.
      const had = new Set(ds.filter((t) => t.n === num && !t.perkins && known.has(t.n) && !t.header.length && C.keyOf((t.title.match(/\d{3,4}[A-Z]{1,2}-\S+/) || [""])[0]) === C.keyOf(m)).flatMap((t) => t.rows.map((r) => C.specKey(C.cellsOf(r)[0]))).filter(Boolean));
      const add = rows.map((r) => r.row).filter((r) => { const k = C.specKey(C.cellsOf(r)[0]); return !(k && k !== "engPower" && !/^fuel/.test(k) && had.has(k)); });
      // Câu lớp ổn tần (govRows) sau các dòng viết lại; bảng cũ của đúng mã đã có câu (n1045, 1055…) thì thôi (khoá theo câu, không theo specKey:
      // specKey đọc "Governing to …" là `gov`, trùng dòng "Governor type").
      const oldGov = ds.some((t) => t.n === num && !/ — Perkins$/.test(t.title) && known.has(t.n) && !t.header.length && C.keyOf((t.title.match(/\d{3,4}[A-Z]{1,2}-\S+/) || [""])[0]) === C.keyOf(m) && t.rows.some((r) => C.govClassOf(r)));
      if (tables.size === 1 && !oldGov) add.push(...gov.map((g) => g.row));
      // Dòng đầu là tên mã (như makerSheet): merge-specs bỏ bảng trùng nguyên dòng, mà 1104D-44TG2 / TG3, 5016A / 5016AC có số y hệt.
      if (add.length) made.push({ n: num, url, title: `Datasheet: ${m} — Perkins`, from: url, header: [], rows: [m, ...add] });
    }
    for (let i = ds.length - 1; i >= 0; i--) if (ds[i].n === num && / — Perkins$/.test(ds[i].title)) ds.splice(i, 1);
    ds.push(...made);
    if (!dry) fs.writeFileSync(file, body, "utf8");
    console.log(old ? "=" : "+", num, name, made.map((t) => `${t.title.slice(11).replace(" — Perkins", "")} (${t.rows.length})`).join(", "));
  }
  ds.sort((a, b) => a.n - b.n);
  if (!dry) fs.writeFileSync(dsFile, JSON.stringify(ds, null, 1) + "\n", "utf8");
}
