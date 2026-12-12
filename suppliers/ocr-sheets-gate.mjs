// Chốt kiểm giai đoạn 2 của OCR tờ PDF (soát #1483, mục "Đề xuất chốt kiểm"): chạy sau MỖI lượt đọc của sheets-ocr.yml.
//   node suppliers/ocr-sheets-gate.mjs --ncc keypower --dir ocr-data/keypower --run <số lượt> [--keep <thư mục ảnh cắt>] [--summary <tệp md>]
//   node suppliers/ocr-sheets-gate.mjs --ncc keypower --dir <thư mục 48 tờ> --baseline <mã,mã,…>   (in mốc `gate` cho khung tờ)
// Lượt = các tờ `done` của `<dir>/_status.json` chưa chốt (`gated`). Tự động: số tờ loại, số ô nhận theo trường, số tờ "không thấy
// nhãn / lưới", nhãn lạ, số tờ có `eye`. Danh sách soát mắt: 100 % ô `eye` + ô định danh của tờ bị loại; 3 tờ ngẫu nhiên đủ ô (khác
// hãng); 30 ô ngẫu nhiên của các trường có khoảng hợp lý (C2); tờ đầu tiên của mỗi hãng / mẫu tờ chưa có trong 48 tờ: đủ ô.
// Ngẫu nhiên theo số lượt (chạy lại ra cùng danh sách). Ảnh cắt không thuộc danh sách bị xoá (chỉ đẩy ảnh cần soát).
// Điều kiện DỪNG (ghi `_dung.json`, ocr-sheets-run không đọc tiếp): tờ loại > 10 % lượt; một trường tụt > 25 điểm % so với 32 tờ
// giai đoạn 1; ≥ 3 tờ "không thấy nhãn / lưới"; nhãn lạ trên ≥ 2 tờ; lượt dừng vì 401 / 403 / 429 / CAPTCHA. Không dừng thì ghi
// `_cho-soat.json`: lượt kế chỉ chạy khi người soát xoá tệp này; thấy 1 số sai trong mẫu soát thì đổi tên thành `_dung.json`.
import fs from "node:fs";
import path from "node:path";
import { TEMPLATES, plain, dist } from "./ocr-sheets.mjs";

const RAND_SHEETS = 3, RAND_CELLS = 30;
// Hãng của tờ: ô hãng động cơ đã nhận, không có thì chữ trước "Engine" trong tiêu đề trang máy.
export const makeOf = (rec) => String(rec.judge?.keep?.engineMake?.[0] ?? (String(rec.web?.title ?? "").match(/([A-Za-z][\w-]*)\s+Engine/i) || [])[1] ?? "?").replace(/[®°]/g, "").trim().toUpperCase();
const missing = (why) => /^không thấy (nhãn|lưới)/.test(why ?? "");
// Mẫu tờ = tập khoá có hàng trên tờ (nhãn thấy được), xếp chữ cái.
export const shapeOf = (rec, T) => T.blocks.flatMap((b) => b.rows.map((r) => r.key)).filter((k) => !missing(rec.sheet?.bad?.[k])).sort().join(",");
// Nhãn đọc được của lưới mà không phải nhãn nào của khối (luật nhận nhãn như readImages).
export function strangeLabels(rec, T) {
  const out = [];
  T.blocks.forEach((b, j) => { for (const t of rec.sheet?.grid?.[j]?.labels ?? []) { const p = plain(t); if (p && !b.rows.some((r) => dist(p, plain(r.label)) <= Math.max(1, plain(r.label).length * 0.15))) out.push(p); } });
  return [...new Set(out)];
}
const filled = (rec, k) => (rec.judge?.keep?.[k] ?? []).some((x) => x != null);
// Mốc từ các tờ đã soát (giai đoạn 1): tỉ lệ có giá trị theo trường trên các tờ nhận, khoá luôn có nhãn, nhãn lạ đã biết, hãng, mẫu tờ.
// `fillIds`: tờ dùng tính tỉ lệ có giá trị (32 tờ gốc giai đoạn 1); các mục khác tính trên mọi tờ đưa vào.
export function baselineOf(recs, T, fillIds = null) {
  const read = recs.filter((r) => r.sheet), ok = read.filter((r) => !r.judge.reject && (!fillIds || fillIds.includes(r.id))), keys = T.blocks.flatMap((b) => b.rows.map((r) => r.key));
  return {
    fillSheets: ok.map((r) => r.id), fill: Object.fromEntries(keys.map((k) => [k, +(ok.filter((r) => filled(r, k)).length / ok.length).toFixed(3)])),
    core: keys.filter((k) => read.every((r) => !missing(r.sheet.bad?.[k]))), knownLabels: [...new Set(read.flatMap((r) => strangeLabels(r, T)))].sort(),
    makes: [...new Set(read.map(makeOf))].sort(), shapes: [...new Set(read.map((r) => shapeOf(r, T)))].sort(),
  };
}
// Số giả ngẫu nhiên theo hạt (mulberry32), trộn danh sách.
const rng = (seed) => { let a = [...String(seed)].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261); return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const shuffle = (xs, r) => { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cellsOf = (rec) => Object.entries(rec.sheet?.boxes ?? {}).flatMap(([k, bs]) => bs.map((b, i) => b && { id: rec.id, key: k, col: i + 1 }).filter(Boolean));

// Chốt một lượt. recs: bản ghi của các tờ trong lượt; status: `_status.json` của lượt; base: mốc (`T.gate`).
export function gateOf(recs, T, status, base, seed) {
  const r = rng(seed), read = recs.filter((x) => x.sheet), ok = read.filter((x) => !x.judge.reject), rejected = read.filter((x) => x.judge.reject);
  const review = [], add = (c, why) => { if (!review.some((x) => x.id === c.id && x.key === c.key && x.col === c.col)) review.push({ ...c, why }); };
  const full = (rec, why) => cellsOf(rec).forEach((c) => add(c, why));
  // 100 % ô eye (công suất tờ khác web) và ô định danh của tờ bị loại.
  for (const x of ok) for (const k of x.judge.eye ?? []) add({ id: x.id, key: "power", col: k === "standby" ? 2 : 1 }, "eye: công suất tờ khác web");
  for (const x of rejected) for (const c of cellsOf(x)) if (["model", "power", "hz", "engine", "fuel"].includes(c.key)) add(c, `tờ bị loại: ${x.judge.reject}`);
  // Tờ đầu tiên của mỗi hãng / mẫu tờ chưa có trong mốc: đủ ô.
  const newMake = new Map(), newShape = new Map();
  for (const x of read) { const m = makeOf(x), s = shapeOf(x, T); if (!base.makes.includes(m) && !newMake.has(m)) newMake.set(m, x); if (!base.shapes.includes(s) && !newShape.has(s)) newShape.set(s, x); }
  for (const [m, x] of newMake) full(x, `hãng mới ${m}: tờ đầu tiên, đủ ô`);
  for (const [, x] of newShape) full(x, "mẫu tờ mới (tập hàng khác 48 tờ): tờ đầu tiên, đủ ô");
  // 3 tờ ngẫu nhiên đủ ô, khác hãng.
  const seen = new Set(), picks = [];
  for (const x of shuffle(ok, r)) { if (picks.length >= RAND_SHEETS) break; if (seen.has(makeOf(x))) continue; seen.add(makeOf(x)); picks.push(x); }
  for (const x of picks) full(x, "tờ ngẫu nhiên: đủ ô");
  // 30 ô ngẫu nhiên của các trường C2 (có khoảng hợp lý) đã nhận.
  const c2 = ok.flatMap((x) => Object.keys(T.ranges ?? {}).flatMap((k) => (x.judge.keep[k] ?? []).map((v, i) => v != null && { id: x.id, key: k, col: i + 1 }).filter(Boolean)));
  for (const c of shuffle(c2, r).slice(0, RAND_CELLS)) add(c, "ô C2 ngẫu nhiên");
  // Số liệu tự động + điều kiện dừng.
  const keys = T.blocks.flatMap((b) => b.rows.map((x) => x.key)), fill = Object.fromEntries(keys.map((k) => [k, ok.length ? +(ok.filter((x) => filled(x, k)).length / ok.length).toFixed(3) : 0]));
  const noLabel = read.filter((x) => Object.entries(x.sheet.bad ?? {}).some(([k, w]) => /^không thấy lưới/.test(w) || (base.core.includes(k) && missing(w))));
  const strange = new Map(); for (const x of read) for (const l of strangeLabels(x, T)) if (!base.knownLabels.includes(l)) strange.set(l, [...(strange.get(l) ?? []), x.id]);
  const stop = [];
  if (status?.stop) stop.push(`lượt dừng: ${status.stop}`);
  if (read.length && rejected.length / read.length > 0.1) stop.push(`tờ bị loại ${rejected.length} / ${read.length} > 10 %`);
  for (const k of keys) if ((base.fill[k] ?? 0) - fill[k] > 0.25) stop.push(`trường ${k} tụt ${Math.round((base.fill[k] - fill[k]) * 100)} điểm % (32 tờ giai đoạn 1: ${Math.round(base.fill[k] * 100)} %, lượt: ${Math.round(fill[k] * 100)} %)`);
  if (noLabel.length >= 3) stop.push(`${noLabel.length} tờ "không thấy nhãn / lưới" (mẫu tờ mới?): ${noLabel.map((x) => x.id).join(" ")}`);
  for (const [l, ids] of strange) if (ids.length >= 2) stop.push(`nhãn lạ "${l}" trên ${ids.length} tờ: ${ids.join(" ")}`);
  return {
    sheets: read.length, accepted: ok.length, rejected: rejected.map((x) => ({ id: x.id, why: x.judge.reject, model: x.sheet.raw?.model?.[0] ?? null })),
    failed: status?.failed ?? [], fill, cellsByField: Object.fromEntries(keys.map((k) => [k, ok.reduce((a, x) => a + (x.judge.keep[k] ?? []).filter((v) => v != null).length, 0)])),
    noLabel: noLabel.map((x) => x.id), strangeLabels: Object.fromEntries(strange), eye: ok.filter((x) => x.judge.eye?.length).map((x) => x.id),
    newMakes: [...newMake.keys()], newShapes: [...newShape.values()].map((x) => x.id), review, stop,
  };
}

export function markdownOf(g, run) {
  const L = [`## Chốt kiểm OCR lượt ${run}`, "", `- Tờ đọc: ${g.sheets}, nhận ${g.accepted}, loại ${g.rejected.length}${g.rejected.length ? ": " + g.rejected.map((x) => `${x.id} (${x.why})`).join("; ") : ""}`,
    `- Tờ lỗi tải: ${g.failed.length}; tờ có eye: ${g.eye.join(" ") || "0"}; tờ không thấy nhãn / lưới: ${g.noLabel.join(" ") || "0"}`,
    `- Nhãn lạ: ${Object.entries(g.strangeLabels).map(([l, ids]) => `"${l}" (${ids.join(" ")})`).join("; ") || "0"}; hãng mới: ${g.newMakes.join(" ") || "0"}; mẫu tờ mới: ${g.newShapes.join(" ") || "0"}`,
    `- Ô nhận theo trường: ${Object.entries(g.cellsByField).filter(([, n]) => n).map(([k, n]) => `${k} ${n}`).join(", ")}`,
    `- Soát mắt: ${g.review.length} ô (ảnh ở nhánh tạm của lượt)`, "", g.stop.length ? `**DỪNG:** ${g.stop.join("; ")}` : "Không chạm điều kiện dừng; chờ soát mắt (`_cho-soat.json`)."];
  return L.join("\n") + "\n";
}

const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > 0 ? process.argv[i + 1] : d; };
if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("ocr-sheets-gate.mjs")) {
  const T = TEMPLATES[arg("ncc")], dir = arg("dir"), load = (id) => JSON.parse(fs.readFileSync(path.join(dir, `${id}.json`), "utf8"));
  if (!T) { console.error("không có khung tờ"); process.exit(2); }
  if (arg("baseline")) { console.log(JSON.stringify(baselineOf(arg("baseline").split(",").map(load), T, arg("phase1")?.split(",")), null, 1)); process.exit(0); }
  const stFile = path.join(dir, "_status.json"), status = fs.existsSync(stFile) ? JSON.parse(fs.readFileSync(stFile, "utf8")) : null, run = arg("run", "local");
  if (!status || status.gated || !status.done?.length) { console.log("không có lượt mới để chốt"); process.exit(0); }
  if (!T.gate) { console.error("khung tờ chưa có mốc `gate`"); process.exit(2); }
  const g = gateOf(status.done.map(load), T, status, T.gate, run), md = markdownOf(g, run);
  fs.writeFileSync(path.join(dir, `_gate-${run}.json`), JSON.stringify({ run, at: new Date().toISOString(), ids: status.done, ...g }, null, 1) + "\n");
  fs.writeFileSync(path.join(dir, g.stop.length ? "_dung.json" : "_cho-soat.json"), JSON.stringify({ run, stop: g.stop, review: g.review.length, note: g.stop.length ? "Chạm điều kiện dừng: chỉ xoá khi điều phối / Khoa cho chạy tiếp." : `Soát ${g.review.length} ô của _gate-${run}.json (ảnh: nhánh tmp/${arg("ncc")}-crops-${run}). Đúng hết: xoá tệp này rồi push. Có 1 số sai: đổi tên thành _dung.json.` }, null, 1) + "\n");
  fs.writeFileSync(stFile, JSON.stringify({ ...status, gated: run }, null, 1) + "\n");
  const keep = arg("keep");
  if (keep && fs.existsSync(keep)) for (const id of fs.readdirSync(keep)) {
    const d = path.join(keep, id); if (!fs.statSync(d).isDirectory()) { fs.rmSync(d); continue; }
    for (const f of fs.readdirSync(d)) { const m = f.match(/^(\w+)-c(\d+)-p\d+-x\d+-y\d+\.png$/); if (!m || !g.review.some((c) => c.id === id && c.key === m[1] && c.col === Number(m[2]))) fs.rmSync(path.join(d, f)); }
    if (!fs.readdirSync(d).length) fs.rmdirSync(d);
  }
  if (arg("summary")) fs.appendFileSync(arg("summary"), md);
  console.log(md);
}
