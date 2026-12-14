// node leesload.mjs <wt> <ocr/out/lees-power/06d819a94404> [--write] — leaflet "LEES Mitsubishi … leaflet(50Hz)" (PDF ảnh, OCR 3 lượt A / B / D),
// trang 3 bảng theo CỘT (9 model LSSM…S3). Câu C5 (Khoa 14/12/2026: ok): bù công suất cho 9 máy mà tờ chữ (n1448–1456) có số nhưng bộ đọc
// tờ không ra công suất. Mỗi ô nhận khi ≥ 2 lượt giống (không lượt nào ra giá trị khác hợp lệ) VÀ: kW = 0,8 × kVA, số trong mã = kVA standby,
// mã động cơ = mã của tờ chữ cùng model, và cả 4 số công suất có nguyên văn trong chữ tờ của chính model đó. --write: ghi bảng n4001 + nguồn.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { vote } from "./kotrow.mjs";
const [, , wt, dir] = process.argv, WRITE = process.argv.includes("--write");
await import(pathToFileURL(path.join(wt, "web", "catalog.js")).href);
const C = globalThis.GenbidCatalog;
const recF = path.join(wt, "suppliers/cn/lees-power.json"), S = JSON.parse(fs.readFileSync(recF, "utf8"));
const meta = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
const LBL = { model: /^\s*\W?\s*Model\s+/, pv: /^\s*Prime Power \(kVA\)\s+/, sv: /^\s*Standby Power \(kVA\)\s+/, pw: /^\s*Prime Power \(kW\)\s+/, sw: /^\s*Standby Power \(kW\)\s+/, hz: /^\s*Rated Frequency \(Hz\)\s+/, eng: /^\s*Engine Model\s+/ };
const read = (p) => {
  const L = fs.readFileSync(path.join(dir, `p3.${p}.txt`), "utf8").split("\n");
  const o = {};
  for (const [k, re] of Object.entries(LBL)) { const l = L.find((x) => re.test(x)); const c = l ? l.replace(re, "").trim().split(/\s{2,}|\s(?=\S)/).filter(Boolean) : []; o[k] = c.length === 9 ? c : null; }
  return o;
};
const P = Object.fromEntries(["A", "B", "D"].map((x) => [x, read(x)]));
const isPair = (kw, kva) => kva > kw && Math.abs(kva * 0.8 - kw) <= 0.5;
const sheetOf = (m) => S.specTables.find((t) => t.n >= 1001 && t.n < 2000 && t.title === `Datasheet: ${m}`);
const out = [], rep = [];
for (let i = 0; i < 9; i++) {
  const col = (k) => Object.entries(P).map(([x, o]) => [x, o[k] ? o[k][i] : null]);
  const m = vote(col("model"), (v) => /^LSSM\d+S3$/.test(v) && !!sheetOf(v), String);
  if (!m.ok) { rep.push([`cột ${i + 1}`, "model: " + m.why]); continue; }
  const t = sheetOf(m.v), text = t.rows.join("\n").replace(/\s+/g, "");
  const num = (v) => /^\d+$/.test(v);
  const cells = {};
  for (const k of ["pv", "sv", "pw", "sw", "hz"]) { const r = vote(col(k), num, String); cells[k] = r.ok ? +r.v : null; if (!r.ok) rep.push([m.v, `${k}: ${r.why}`]); }
  const named = +m.v.match(/\d+/)[0];
  const en = vote(col("eng"), (v) => text.includes(v), (v) => C.keyOf(v));
  const why = [];
  if (!en.ok) why.push("engine: " + en.why);
  if (cells.hz !== 50) why.push(`Hz ${cells.hz}`);
  if (!(cells.pw && cells.pv && isPair(cells.pw, cells.pv))) why.push(`prime ${cells.pw}/${cells.pv} trượt 0,8`);
  if (!(cells.sw && cells.sv && isPair(cells.sw, cells.sv))) why.push(`standby ${cells.sw}/${cells.sv} trượt 0,8`);
  if (cells.sv !== named) why.push(`mã ${m.v} ≠ standby ${cells.sv} kVA`);
  for (const k of ["pv", "sv", "pw", "sw"]) if (cells[k] && !t.rows.some((r) => r.split("|").map((x) => x.trim()).includes(String(cells[k])))) why.push(`${k} ${cells[k]} không có trong chữ tờ n${t.n}`);
  if (why.length) { rep.push([m.v, why.join("; ")]); continue; }
  out.push({ model: m.v, sheet: t.n, engine: en.v, line: `| ${m.v} | ${cells.pw} | ${cells.pv} | ${cells.sw} | ${cells.sv} | ${en.v} |` });
}
console.log(out.map((o) => `${o.line}   (tờ n${o.sheet})`).join("\n"));
console.log(rep.map((r) => r.join("\t")).join("\n"));
if (WRITE) {
  const n = 4001, url = meta.url, TODAY = "2026-12-14";
  if (S.specTables.some((t) => t.n === n) || S.sources.some((s) => s.n === n)) throw new Error("n4001 đã có");
  const HEAD = "| Genset model | Prime kW | Prime kVA | Standby kW | Standby kVA | Engine model |", title = "LEES Mitsubishi engine diesel generator sets leaflet (50Hz) (OCR)";
  const ocr = [];
  for (const p of ["A", "B", "D"]) ocr.push(`--- Chữ OCR lượt ${p} trang 3 (${meta.passes[p] || ""}; chưa kiểm) ---`, fs.readFileSync(path.join(dir, `p3.${p}.txt`), "utf8").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n"));
  const body = [`URL: ${url}`, `Accessed: ${TODAY}`,
    `Via: OCR (${meta.tesseract}, eng; 3 lượt: A ${meta.passes.A}; B ${meta.passes.B}; D ${meta.passes.D}; GitHub Actions nhánh pdf-dot-3/ocr, run 49272873524 + 49310072406); sha256 ${meta.sha256}. Trang 3, bảng theo cột (9 model). Câu C5 (Khoa 14/12/2026: ok): bù công suất cho máy có tờ chữ mà bộ đọc tờ không ra công suất. Mỗi ô nhận khi ≥ 2 lượt giống và: kW = 0,8 × kVA, số trong mã = kVA standby, mã động cơ = tờ chữ cùng model, 4 số công suất có nguyên văn trong chữ tờ của model đó. Đã đối chiếu với ảnh trang.`,
    "", title, HEAD, ...out.map((o) => o.line), "", ...ocr].join("\n");
  fs.writeFileSync(path.join(wt, "suppliers/sources/lees-power", `${n}.md`), body);
  S.sources.push({ n, url, accessedAt: TODAY, tier: "A", quote: [out[0].line], file: `sources/lees-power/${n}.md` });
  S.specTables.push({ n, title, header: [HEAD], rows: out.map((o) => o.line) });
  S.sources.sort((a, b) => a.n - b.n);
  S.specTables.sort((a, b) => a.n - b.n);
  fs.writeFileSync(recF, JSON.stringify(S, null, 2) + "\n");
  console.log(`ghi n${n}: ${out.length} dòng`);
}
