// Kiểm chéo TOÀN BỘ bản chuẩn (không lấy mẫu): node suppliers/spec-standard-check.mjs [--json <tệp>]
// Với MỌI thông số của MỌI dòng catalog, tính lại số gốc từ SN.normalizeRecord và so với giá trị bản chuẩn. Số đổi phải
// thuộc một luật gộp có tên; giá trị phải có mặt trong doc; `raw` phải nằm trong dòng nguồn. Thoát 1 khi có ca không giải thích được.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { standardOf, stable, joinKey, tidyText, enumOf, nextCellOf, stripBrushless, cutHeadOf, cutJoinOf, insulOptions, governorOptions, FIELDS, readOneSource, checkOneSourceValues, hpOfPower } from "./spec-standard.mjs";
import { checkCtlFeatureValues } from "./controllers-features.mjs";
import { checkManualValues } from "./ctl-manual.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CAT = globalThis.GenbidCatalog;
const dir = path.join(ROOT, "cn");
const all = fs.readdirSync(dir).filter((f) => f.endsWith(".json")).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
const c = { readings: 0, kept: 0, dropped: {}, identical: 0, byRule: {}, unexplained: 0, absent: 0, rawChecked: 0, rawNotInLine: 0, rawFixspec: 0, rawNoLine: 0 };
const bad = [], seen = [], rawBad = [], bySup = new Map(all.map((s) => [s.id, s]));
const bump = (o, k) => { o[k] = (o[k] || 0) + 1; };
const fieldDef = (part, id) => FIELDS.parts[part].find((f) => f.id === id);
// The figure the normalizer itself gives, as text, to compare with the standard value.
function normText(n) {
  if (!n) return null;
  if (n.count != null) return String(n.count);
  if (n.num != null) return String(n.num);
  if (n.bore) return n.bore.stroke != null ? `${n.bore.bore} × ${n.bore.stroke}` : String(n.bore.bore);
  if (n.dims) return (n.dims.asWritten || Object.values(n.dims)).join(" × ");
  if (n.range) return `${n.range[0]}-${n.range[1]}`;
  if (n.options) return stable(n.options);
  // Emission levels: compared as the set of scale + level the normalizer read, so a value that lost them (the old
  // String(n.enum) = "[object Object]", equal to itself) no longer passes.
  if (n.enum) return levelText(Array.isArray(n.enum) ? n.enum : [n.enum]);
  return null;
}
const levelText = (list) => `levels:${[...new Set(list.map((x) => `${x?.scale ?? ""}|${x?.level ?? ""}`))].sort().join(";")}`;
const isLevels = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => x && typeof x === "object" && "level" in x);
const audit = (a) => {
  c.readings++;
  if (a.drop) { bump(c.dropped, a.drop); return; }
  c.kept++;
  seen.push([a.part, a.key, a.fid, typeof a.value === "string" ? joinKey(a.value) : stable(a.value)]);
  const v = isLevels(a.value) ? levelText(a.value) : typeof a.value === "string" ? a.value : stable(a.value);
  const from = a.rules?.includes("hp-giu-nguyen") ? String(a.n.conv.from.num) : a.n ? normText(a.n) : tidyText(a.sp.value).text;
  const rules = a.rules || [];
  // An object written out as text anywhere in the value is never a reading of the source.
  if (JSON.stringify(a.value).includes("[object ")) { c.unexplained++; c.objectText = (c.objectText || 0) + 1; if (bad.length < 40) bad.push({ model: a.key, fid: a.fid, raw: a.sp.value, std: v, why: "[object …]" }); }
  // Số HP của ô "kW/Hp" (ban-chuan-hp): đúng số HP / PS spec-norm đọc từ chính ô (cond.hp / cond.PS), qua chốt tỉ số của hpOfPower.
  else if (rules.includes("hp-tu-o-kw-hp") && a.fid === "power_kwm" && a.n && hpOfPower(a.n)?.value === a.value && (a.n.cond.hp ?? a.n.cond.PS) === a.value) bump(c.byRule, "hp");
  // Ô khoảng công suất động cơ (ban-chuan-khoang): hai đầu {min, max} đúng hai số spec-norm đọc từ chính ô.
  else if (rules.includes("khoang-hai-dau") && a.fid === "power_kwm" && a.n?.range && a.value?.min === a.n.range[0] && a.value?.max === a.n.range[1]) bump(c.byRule, "khoang");
  else if (v === from) { if (!a.n && from === String(a.sp.value)) c.identical++; else if (a.n) c.identical++; else bump(c.byRule, "gon-khoang-trang"); }
  else if (!a.n && a.value === Number(tidyText(a.sp.value).text)) c.identical++;
  else if (!a.n && (rules.includes("same") || rules.includes("hoa-thuong"))) bump(c.byRule, "enum");
  // Luật enum có tên của enumOf: chỉ giải thích được khi chữ nguồn đúng dạng của luật, không tin tên luật.
  else if (!a.n && rules.includes("chu-class") && /^(?:class\s+[A-Z]|[A-Z]\s+class)$/i.test(tidyText(a.sp.value).text)) bump(c.byRule, "enum");
  else if (!a.n && rules.includes("tien-to-o") && /^\|\s*insulation\s+(?:class|system)\s*\|/i.test(tidyText(a.sp.value).text)) bump(c.byRule, "enum");
  // Ghép ô: chữ nguồn kết thúc bằng nối từ, ô ghép là ô KẾ TIẾP của chính dòng nguồn (u.line), và chữ đã ghép ra đúng giá trị chuẩn.
  else if (!a.n && rules.includes("ghep-o") && a.joined && /(?:\band\b|&|,|\+|\/)$/i.test(tidyText(a.sp.value).text) && nextCellOf(a.u.line, a.sp.value) === tidyText(a.joined).text
    && enumOf(fieldDef(a.part, a.fid), a.sp.value, a.joined)?.value === a.value) bump(c.byRule, "enum");
  // Ô kích từ ghi cả "brushless" (Khoa 24/11/2026): giá trị tách đôi. (1) excitation = ô bỏ chữ brushless, phần còn lại đúng là một giá trị chuẩn;
  // (2) brushless = có, chỉ khi chữ nguồn ghi brushless / brush less / 无刷.
  else if (!a.n && a.fid === "excitation" && rules.includes("tach-khong-choi-than") && /brush\s*-?\s*less|无刷/i.test(tidyText(a.sp.value).text)
    && enumOf(fieldDef(a.part, a.fid), stripBrushless(a.sp.value))?.value === a.value) bump(c.byRule, "enum");
  else if (a.fid === "brushless" && a.part === "alternator" && rules.includes("co-chu-khong-choi-than") && a.value === true && /brush\s*-?\s*less|无刷|không\s*chổi\s*than/i.test(tidyText(a.sp.value).text)) bump(c.byRule, "bool");
  // Ô kích từ chỉ ghi ổ đỡ + brushless ("Single bearing, Brushless,"): số ổ đỡ = bộ đọc ổ đỡ của spec-norm trên phần còn lại.
  else if (a.fid === "bearing" && a.part === "alternator" && !a.n && rules.includes("o-do-tu-o-kich-tu") && /brush\s*-?\s*less|无刷/i.test(tidyText(a.sp.value).text)
    && globalThis.GenbidSpecNorm.normalize({ key: "bearing", label: "", value: stripBrushless(a.sp.value) }, {})?.num === a.value) bump(c.byRule, "bearing");
  // Ô hai phương án "H /IP22 or F/IP21": giá trị là cấp / IP của một trong hai phương án ghi trong chữ nguồn.
  else if (!a.n && rules.includes("hai-phuong-an") && (a.fid === "insulation" || a.fid === "ip")
    && (insulOptions(fieldDef("alternator", "insulation"), a.sp.value) || []).some((o) => o[a.fid] === a.value)
    && tidyText(a.sp.value).text.replace(/\s+/g, "").toUpperCase().includes(String(a.value).toUpperCase())) bump(c.byRule, "enum");
  // Ô điều tốc hai kiểu "A / B": giá trị là MỘT phần tách theo "/" khớp trọn một giá trị chuẩn; phần một chữ cái thì bỏ.
  else if (!a.n && a.fid === "governor" && (rules.includes("hai-kieu") || rules.includes("bo-chu-tat"))
    && tidyText(a.sp.value).text.split("/").map((x) => x.trim()).some((p) => enumOf(fieldDef(a.part, a.fid), p)?.value === a.value)
    && (governorOptions(fieldDef(a.part, a.fid), a.sp.value)?.values || []).includes(a.value)) bump(c.byRule, "enum");
  // Ô nạp khí bị cắt ghép từ dòng kế của chính tệp nguồn (K1): ô có trong CUT_JOIN_LINES, tệp nguồn còn đúng các dòng đã liệt kê,
  // giá trị là giá trị chuẩn của trường.
  else if (!a.n && a.fid === "aspiration" && rules.includes("ghep-dong-ke") && a.joined
    && cutJoinOf(a.u.supplierId, a.u.n, a.sp.label ?? "", a.sp.value)?.value === a.value && fieldDef(a.part, a.fid).values.includes(a.value)) bump(c.byRule, "enum");
  // Ô bị cắt không có ô kế tiếp: phần trước nối từ đầu tiên là đúng một giá trị chuẩn. Không cho nạp khí (K1).
  else if (!a.n && rules.includes("o-cut") && a.fid !== "aspiration") {
    const m = /^(.+?)\s*(?:\band\b|&|,|\+|\/)/i.exec(tidyText(a.sp.value).text);
    if (m && enumOf(fieldDef(a.part, a.fid), m[1])?.value === a.value && cutHeadOf(fieldDef(a.part, a.fid), a.sp.value)?.value === a.value) bump(c.byRule, "enum");
    else { c.unexplained++; if (bad.length < 40) bad.push({ model: a.key, fid: a.fid, raw: a.sp.value, std: v, why: "o-cut" }); }
  }
  else { c.unexplained++; if (bad.length < 40) bad.push({ model: a.key, fid: a.fid, raw: a.sp.value, norm: from, std: v }); }
  for (const r of rules) bump(c.byRule, `luat:${r}`);
  const raw = a.sp.fixed?.from ?? a.sp.value;
  if (a.sp.fixed) c.rawFixspec++;
  // The record's own row, plus the rows and header of a label table (its figures sit on other lines than `line`).
  const text = [a.u.line, ...(a.u.lines?.rows || []), ...(a.u.lines?.header || []), ...(a.u.header || [])].filter(Boolean).join("\n");
  if (!text) c.rawNoLine++;
  else {
    c.rawChecked++;
    const flat = (s) => String(s).normalize("NFKC").replace(/[\s|]+/g, "");
    // A record with no row of its own (vertical sheet, src.row null) points at its table: the text is looked for there.
    // So does a listed engine row (ENGINE_LINES: `line` is its model row, the figures are on other rows of the table).
    const t = bySup.get(a.u.supplierId)?.specTables?.[a.u.table];
    const inTable = t && flat([...(t.header || []), ...(t.rows || [])].join("\n")).includes(flat(raw));
    // Cells the catalog joined ("lt | 3,3" → "3,3 L"): every figure of the value must stand in that table.
    const tableText = t ? [...(t.header || []), ...(t.rows || [])].join("\n") : "";
    const figs = String(raw).match(/\d+(?:[.,]\d+)?/g) || [];
    const joined = !!t && !inTable && figs.length > 0 && figs.every((x) => new RegExp(`(?<![\\d.,])${x.replace(".", "\\.")}(?![\\d])`).test(tableText));
    if (joined) c.rawJoinedFiguresInTable = (c.rawJoinedFiguresInTable || 0) + 1;
    else if (inTable && !text.includes(raw)) c.rawInTableOnly = (c.rawInTableOnly || 0) + 1;
    else if (!a.sp.fixed && !text.includes(raw) && !flat(text).includes(flat(raw))) { c.rawNotInLine++; if (rawBad.length < 8) rawBad.push({ s: a.u.supplierId, n: a.u.n, fid: a.fid, raw, line: String(a.u.line).slice(0, 90) }); }
  }
};
const docs = standardOf(all, { audit });
const have = new Set();
for (const d of docs) {
  const add = (key, fields) => { for (const [id, items] of Object.entries(fields)) for (const it of items) {
    const value = id === "power_kwm" ? (it.value.kwm ?? it.value.figure) : id === "power_hp" ? it.value.hp : it.value;
    have.add(stable([d.part, key, id === "power_hp" ? "power_kwm" : id, typeof value === "string" ? joinKey(value) : stable(value)]));
  } };
  if (d.part === "genset") for (const [k, m] of Object.entries(d.models)) add(`${d.supplierId}|${k}`, m.fields); else add(d.key, d.fields);
}
for (const s of seen) if (!have.has(stable(s))) { c.absent++; if (bad.length < 40) bad.push({ absent: s }); }
c.docs = docs.length;
// Giá trị một nguồn internet không đi qua `audit` (không phải dòng catalog): kiểm riêng, raw phải nằm trong tệp nguồn của bản ghi.
const one = checkOneSourceValues(docs, readOneSource(), (file) => { const p = path.join(ROOT, file); return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; });
c.oneSourceChecked = one.checked;
c.oneSourceBad = one.bad.length;
// Chức năng bộ điều khiển (origin ctl-sheet, PR G) cũng không qua `audit`: dòng nguồn phải là dòng datasheet của chính model.
const ctl = checkCtlFeatureValues(docs, all);
c.ctlSheetChecked = ctl.checked;
c.ctlSheetBad = ctl.bad.length;
// Kết luận đọc manual BĐK (origin ctl-manual, comap-manual-ket-luan): dòng manual "có sẵn" của chính khoá, raw = câu kết luận.
const man = checkManualValues(docs, all);
c.ctlManualChecked = man.checked;
c.ctlManualBad = man.bad.length;
console.log(JSON.stringify(c, null, 1));
if (bad.length) console.log(JSON.stringify(bad.slice(0, 6)));
if (rawBad.length) console.log(JSON.stringify(rawBad));
if (one.bad.length) console.log(JSON.stringify(one.bad.slice(0, 8)));
if (ctl.bad.length) console.log(JSON.stringify(ctl.bad.slice(0, 8)));
if (man.bad.length) console.log(JSON.stringify(man.bad.slice(0, 8)));
const i = process.argv.indexOf("--json");
if (i > 0) fs.writeFileSync(process.argv[i + 1], JSON.stringify({ c, bad, oneSourceBad: one.bad, ctlSheetBad: ctl.bad, ctlManualBad: man.bad }, null, 1));
void CAT;
process.exit(c.unexplained || c.absent || c.rawNotInLine || c.oneSourceBad || c.ctlSheetBad || c.ctlManualBad ? 1 : 0);
