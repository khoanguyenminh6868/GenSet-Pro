// "Gợi ý" in the Cấu hình gợi ý tab, run on the Windows PC next to the GenBid bot:
//   node suppliers/config-bot.mjs run            answer every pending configreq/<TBMT> (one Claude agent per request)
//                                                and findreq/<TBMT> (Tìm NCC: Claude, find-prompt.md;
//                                                the suppliers it adds go into configmatch/<TBMT> in code, no agent)
//                                                and bidpricereq/<TBMT> (Gợi ý giá đấu, bidprice-bot.mjs)
//   node suppliers/config-bot.mjs merge-find --key <TBMT>          do that again from the stored findmatch
//   node suppliers/config-bot.mjs find-check --dir <dir>          check newCatalog.json of a Tìm NCC folder in code
//   node suppliers/config-bot.mjs spec --id <supplier>            Tìm Thông Số of one supplier (skill tim-thong-so-ncc);
//                                                spec-prep --id <s> --out <dir>, spec-check --dir <dir>, spec-post --dir <dir>
//   node suppliers/config-bot.mjs prep --key <TBMT> --out <dir>
//   node suppliers/config-bot.mjs save --dir <dir> --url <url>     (used by the agent for internet sources)
//   node suppliers/config-bot.mjs check --dir <dir>                verify result.json in code (prints what failed)
//   node suppliers/config-bot.mjs post --dir <dir> --key <TBMT> --requested-at <iso>
// Data is read from and written to the web (Vercel API) with the ingest token, which is never printed.
// The agent (claude -p, Opus, with WebSearch) follows config-prompt.md. check marks every quote or number the code
// cannot find word for word in the HSMT text, the catalog row or a saved web page as unverified, and turns such a
// "met" into "unclear" (Khoa, 2026-10-28: the answer must be exactly right). A value may be converted (kW ↔ kVA,
// L/h ↔ g/kWh...) only with a formula of web/conversions.js, which check recomputes; each configuration also names
// the suppliers in the system that sell it, each checked against that supplier's own table row (Khoa, 2026-10-29).
// "Xuất xứ" (configreq origin: cn, default / g7 / g20 / other / all) limits the engines to Chinese makes (or any make a
// supplier based in China offers, Khoa 2026-11-02), to makes of a G7 / G20
// country (catalog.js ENGINE_COUNTRY, Khoa 2026-11-02) or to foreign ones
// (web/catalog.js originOf); check drops a configuration whose engine is of the other origin (Khoa, 2026-10-29).
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath, pathToFileURL } from "node:url";
import { norm } from "./verify.mjs";
import { familyOf } from "./supplier-family.mjs";
import { htmlToText } from "./crawl-specs.mjs";
import { REQ_CODES, CODE_BY, OTHER as OTHER_CODE, codeOf, withCode, missingCodes, codesMd, kindOf, confirmKindOf, voltsIn, clausesOf } from "./reqcodes.mjs";
import { ratingsOf, stamfordRatings, altSheetAttrs, lsSheetAttrs, lsStandards, stdCodes, meccDerate, meccSheetAttrs } from "./ratings.mjs";
import { brochureRatings } from "./brochure-ratings.mjs";
import { apiMeter, switchToPlan, taskEnv } from "./api-budget.mjs";
import * as MEMO from "./web-memo.mjs";
import * as FC from "./firecrawl.mjs";
import * as RG from "./read-guard.mjs";
import * as NG from "./named-genset.mjs";
import { skippedOf, dropSkipped, UNFILTERED_WARNING } from "./sup-skip.mjs";
import { specSkip } from "./spec-skip.mjs";
import { useBot as rowFlagsUse, blockedRows, lineKey } from "./row-flags-lib.mjs";
import * as ET from "./engine-traits.mjs";
import { variantFamily } from "./engine-variant.mjs";
import * as CM from "./ctl-module.mjs";
import * as CR from "./ctl-req.mjs";
import { readOneSource, oneSourcePick, COND_COLS as ONE_COND_COLS } from "./one-source-rules.mjs";
import * as SE from "./std-engine.mjs";
import * as SC from "./std-ctl.mjs";
import * as CO from "./ctl-offer.mjs";
import * as SW from "./spec-wants.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SCRIPT = fileURLToPath(import.meta.url);
const WEB = process.env.GENBID_WEB || "https://genset-pro-web.vercel.app";
const TOKEN_FILE = process.env.GENBID_INGEST_TOKEN_FILE || "C:/Projects/GenSet Pro/.genbid-ingest-token";
const CLAUDE = process.env.GENBID_CLAUDE || "claude";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const arg = (k, d = "") => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : d; };
const token = () => fs.readFileSync(TOKEN_FILE, "utf8").trim();
const numbersIn = (s) => (norm(s).replace(/(\d),(\d{3})/g, "$1$2").match(/\d+(?:\.\d+)?/g) || []).map(Number);
// Also reads "0,8" as 0.8 (Vietnamese decimal comma).
const numbersLoose = (s) => [...numbersIn(s), ...numbersIn(String(s ?? "").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2"))];
// A threshold of a requirement ("≥ 600 cc", "≤ 15,2 L") that its HSMT quote does not state (Codex R229, Khoa 10/12/2026):
// the agent wrote "≥ 600 cc" and quoted "Dung tích xi lanh ≥ 11 lít", and an offered 633 cc was "met" because only the
// quote's presence in the HSMT was checked. Each figure after a comparison sign must be a figure of a quote (decimal
// comma, "1.500" thousands), and when both write a unit right after it, a unit of the same kind. The reason, or "".
const UNIT_KIND = [[/^(cc|cm3|cm³|ml)$/, "cc"], [/^(l|lít|lit|liter|litre|lít\/?)$/, "l"], [/^kva$/, "kva"], [/^(kw|kwe)$/, "kw"], [/^kwm$/, "kwm"],
  [/^(hp|ps|bhp)$/, "hp"], [/^(v|vac|vdc)$/, "v"], [/^(a)$/, "a"], [/^(hz)$/, "hz"], [/^(mm)$/, "mm"], [/^(db|dba|db\(a\))$/, "db"], [/^(kg|tấn)$/, "kg"], [/^%$/, "%"]];
const unitKind = (u) => (UNIT_KIND.find(([re]) => re.test(u)) || [, u ? `?${u}` : ""])[1];
const figUnits = (s) => {
  const t = norm(s).replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");
  return [...t.matchAll(/(\d+(?:\.\d+)?)\s*([a-zà-ỹ%³]+(?:\([a-z]\))?)?/g)].map((m) => ({ v: Number(m[1]), u: unitKind(m[2] || "") }));
};
// The agent may write in one requirement figures the HSMT states on another line ("Liên tục ≥ 600 kWm; tối đa ≥ 660
// kWm" quoting only the first): `hsmtFigs` (figUnits of the whole HSMT) is the fallback, so only a figure the HSMT never
// states with that unit is a reason (measured on 572 saved requirements, 09/12/2026).
export function reqQuoteOff(requirement, quotes, hsmtFigs = []) {
  const t = norm(requirement).replace(/(\d)\.(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d{3})(?!\d)/g, "$1$2").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2");
  const have = (quotes || []).filter(Boolean).flatMap(figUnits);
  if (!have.length) return "";
  const fits = (list, v, u) => list.some((h) => h.v === v && (!u || u.startsWith("?") || !h.u || h.u.startsWith("?") || h.u === u));
  for (const m of t.matchAll(/(?:≥|≤|>=|<=|>|<)\s*(\d+(?:\.\d+)?)\s*([a-zà-ỹ%³]+(?:\([a-z]\))?)?/g)) {
    const v = Number(m[1]), u = unitKind(m[2] || "");
    if (fits(have, v, u) || fits(hsmtFigs, v, u)) continue;
    return have.some((h) => h.v === v) ? `ngưỡng "${m[0].trim()}" khác đơn vị câu trích HSMT` : `ngưỡng "${m[0].trim()}" không có trong câu trích HSMT`;
  }
  return "";
}
export const hsmtFigsOf = (text) => figUnits(text);
await import(pathToFileURL(path.join(ROOT, "..", "web", "conversions.js")).href);
const CONV = globalThis.GenbidConversions;
await import(pathToFileURL(path.join(ROOT, "..", "web", "catalog.js")).href);
const CAT = globalThis.GenbidCatalog;
await import(pathToFileURL(path.join(ROOT, "..", "web", "bidprice.js")).href);
const BP = globalThis.GenbidBidprice;
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-norm.js")).href);
const SN = globalThis.GenbidSpecNorm;
await import(pathToFileURL(path.join(ROOT, "..", "web", "spec-std.js")).href);
const STD = globalThis.GenbidSpecStd;
// ---------- Lớp chuẩn hoá nối vào so số (việc noi-chuan-hoa, 14/11/2026: CHỈ ĐO, cờ mặc định tắt) ----------
// GENBID_SPEC_NORM=1: every place the code compares a source figure with an HSMT limit (candidates: displacement, cylinders,
// bore × stroke, fuel; fuelChecks; khoaRules: weight, size, noise; makerSheetChecks: compression, displacement, cylinders;
// kwmOf: the row's engine power) reads the figure through web/spec-norm.js. A figure whose normalized form misses its unit,
// is ambiguous / unreadable (number, kind, value), or lacks the condition the HSMT's limit is at (the load for fuel, the
// distance for noise, open / canopy for size and weight, the stroke for bore) is not compared: "Chưa rõ" (a candidate stays,
// with no points off). One that has them is compared in its own unit (no conversion beyond web/conversions.js: cc, cm, t
// stay unconverted, so not compared with L, mm, kg). ON by default on every machine (Khoa 2026-11-15 "commit và apply",
// 2026-11-17: set in code, the installer's user variable missed machines that had not run it again); GENBID_SPEC_NORM=0
// turns it off (every result as before the layer).
// By group, for Khoa to turn on one part at a time: GENBID_SPEC_NORM=fuel,disp,other ("1" = all). fuel: fuel consumption
// (candidates, fuelChecks); disp: displacement and bore × stroke (candidates, makerSheetChecks); other: cylinders,
// compression, weight, size, noise, engine power. specNormOn() with no group: any group on.
const NORM_GROUPS = ["fuel", "disp", "other"];
export const specNormOn = (group) => {
  const v = String(process.env.GENBID_SPEC_NORM ?? "1").trim() || "1";
  if (v === "0") return false;
  const on = v === "1" ? NORM_GROUPS : v.split(/[,\s]+/);
  return group ? on.includes(group) : on.some((g) => NORM_GROUPS.includes(g));
};
// The table a spec / fact was read from ({ title, header, rows }), for the layer's header units and decimal-comma rule.
const NORM_CTX = new WeakMap();
let NORM_ROWS = { of: null, map: new Map() };
// The rows of every supplier table, by `${supplierId}|${table index}` (normalizeRecord takes the whole table's rows).
function normRowsOf(suppliers) {
  if (NORM_ROWS.of === suppliers) return NORM_ROWS.map;
  const map = new Map();
  for (const s of suppliers || []) (s?.specTables || []).forEach((t, i) => map.set(`${s.id}|${i}`, t.rows || []));
  NORM_ROWS = { of: suppliers, map };
  return map;
}
// The context of a catalog use (a genset row of web/catalog.js).
export function useNormCtx(u, rowsMap = NORM_ROWS.map) {
  return { title: u?.title || "", header: u?.header || u?.lines?.header || [], rows: rowsMap.get(`${u?.supplierId}|${u?.table}`) || u?.lines?.rows || (u?.line ? [u.line] : []) };
}
// What makes a normalized figure not comparable, whatever the HSMT asks; and per key, the condition the HSMT's limit is at.
// "confirm": catalog.js `unsurespec` (gia-tri-sai, Khoa 24/11/2026: googol weight not said to be the engine's or the set's).
const NORM_GAP = new Set(["unit", "number", "ambiguous", "kind", "value", "confirm"]);
// dims / weight: open or canopied counts only when the HSMT asks one build (want.enclosure, normFig; Khoa 14/11/2026: "so").
const NORM_NEED = { fuel: ["load"], fuel75: ["load"], fuel50: ["load"], noise: ["distance"], bore: ["bore", "stroke"] };
const NORM_VI = { confirm: "cần xác nhận (nguồn không nói là của động cơ hay tổ máy)", unit: "không ghi đơn vị", number: "số viết không rõ phẩy nghìn / thập phân", ambiguous: "ghi nhiều giá trị không rõ cái nào", kind: "ô thuộc loại khác", value: "không có số",
  load: "không ghi mức tải", distance: "không ghi khoảng cách đo", enclosure: "không ghi máy trần hay máy có vỏ giảm thanh",
  "bản open": "là số của máy trần", "bản enclosed": "là số của máy có vỏ giảm thanh", stroke: "không ghi hành trình", bore: "không ghi đường kính" };
// The normalized figure of one spec, compared only when it has everything `want` asks: { r, ok, why[] }.
// want: { unit: "L/h" | ["dB(A)", "dB"]..., load, distance, enclosure ("enclosed" when the HSMT asks the canopied set) }.
export function normFig(s, ctx, want = {}) {
  // `build`: the build catalog.js read for a value of `encSpecs` (vo-giam-thanh PR 3); a spec of `specs` has none (unchanged).
  const r = SN.normalize({ key: s.key, label: s.label, value: s.value, ...(s.unitCell ? { unitCell: s.unitCell } : {}), ...(s.unitMissing ? { unitMissing: s.unitMissing } : {}), ...(s.unconfirmed ? { unconfirmed: s.unconfirmed } : {}), ...(s.build ? { build: s.build } : {}) }, ctx || NORM_CTX.get(s) || { title: "", header: [], rows: s.line ? [s.line] : [] });
  if (!r) return { r: null, ok: false, why: ["value"] };
  // A fuel figure whose heading names no load is the 100% figure, as the catalog files it (Khoa 14/11/2026: giữ quy ước cũ).
  const at100 = want.load === 100 && r.cond?.load == null;
  const why = r.missing.filter((m) => (NORM_GAP.has(m) || (NORM_NEED[s.key] || []).includes(m)) && !(m === "load" && at100));
  const units = want.unit == null ? null : [].concat(want.unit);
  if (units && !why.includes("unit") && !units.includes(r.unit)) why.push(`đơn vị ${r.unit}`);
  if (want.load != null && !why.includes("load") && !at100 && r.cond?.load !== want.load) why.push(`mức tải ${r.cond?.load}%`);
  if (want.distance != null && !why.includes("distance") && r.cond?.distance_m !== want.distance) why.push(r.cond?.distance_m != null ? `khoảng cách ${r.cond.distance_m} m` : "distance");
  if (want.measure && r.cond?.measure && r.cond.measure !== want.measure) why.push(`đo ${r.cond.measure}`);
  if (want.enclosure && r.cond?.enclosure && r.cond.enclosure !== want.enclosure) why.push(`bản ${r.cond.enclosure}`);
  if (want.enclosure && r.missing.includes("enclosure") && !why.includes("enclosure")) why.push("enclosure");
  return { r, ok: !why.length, why };
}
export const BLOCK = STD.BLOCK;
// The value of one engine constant the suppliers agree on by the majority rule (Khoa 16/11/2026: 3 suppliers or more and 3
// times as many as each other value; one supplier one vote, CAT.tally), counted on the figures as read (6 and "6L" are one
// value; catalog.js's `win` counts the text as written, so "6" / "6L" / "V 12" of QSK19-G4 split and give none). `figs`:
// [supplierId, figure | BLOCK | null]. A supplier whose figures could not be compared (BLOCK) and that gives no other is
// counted against the winner (added to the next value): the winner must still win. → { win, votes, blocked } or null.
// candidates() uses it for these keys only (Khoa 18/11/2026: "làm (d) trước. (c) để đo và làm sau"; (c) = suppliers giving
// the same figures for a model count as one vote, for the displacement).
// Displacement too (Khoa 19/11/2026, (c) "số đông dung tích"), with the suppliers that copy one template table counted as
// ONE vote (dispVoters): MTU 1600 ×6 and TAD1341GE no longer win by bdadl / fukangsi / pengpai's copied figures.
const MAJ_KEYS = new Set(["cyl", "disp"]);
// A genset's outer size that is a standard ISO container (20 / 30 / 40 ft: 2438 mm wide, 6058 / 9125 / 12192 mm long, any
// height; rounded "6060*2440*2600", "12200*2438*2896" too): two suppliers writing it is no sign of a copied table.
const DIMS_CELL = /^\d{3,5}(?:\.\d+)?\*\d{3,5}(?:\.\d+)?\*\d{3,5}(?:\.\d+)?$/;
export const isContainerDims = (k) => { const [L, W] = String(k).split("*").map(Number); return W >= 2435 && W <= 2440 && ((L >= 6038 && L <= 6060) || (L >= 9125 && L <= 9201) || (L >= 12000 && L <= 12200)); };
const dimsCells = (text) => CAT.cellsOf(String(text || "")).map((c) => String(c).toLowerCase().replace(/\s+/g, "").replace(/[×x]/g, "*").replace(/mm$/, "")).filter((k) => DIMS_CELL.test(k));
// Who votes for an engine's displacement (C6, so-dong-dung-tich 19/11/2026: Chinese suppliers copy one template table, so
// a "majority" can be one copied error). Two suppliers are ONE voter when, for this engine, a row of each gives the same
// genset size cell ("2900*1100*1600", the assembler's own figure; not a container size) AND they give the same set of
// displacement figures. A supplier that is the engine's maker (role engine_maker) or gives a maker's datasheet of it
// (`sheet`, a "Datasheet: …" table) is never merged. `read(f, ctx)` → number | BLOCK | null (as candidates reads it).
// → Map supplierId → voter id (the first supplierId of its group, sorted).
export function dispVoters(e, ef, { suppliers = new Map(), read, rowsMap } = {}) {
  const vals = new Map(), dims = new Map(), add = (m, s, v) => m.set(s, new Set([...(m.get(s) || []), v]));
  const val = (f, ctx) => { const x = read(f, ctx); return x == null ? null : x === BLOCK ? `?${String(f.value ?? "").toLowerCase().replace(/\s+/g, "")}` : String(x); };
  for (const f of ef) if (f.key === "disp") { const v = val(f, undefined); if (v != null) add(vals, f.supplierId, v); }
  for (const u of e.uses || []) {
    const ctx = useNormCtx(u, rowsMap);
    for (const f of u.specs || []) if (f.key === "disp") { const v = val(f, ctx); if (v != null) add(vals, u.supplierId, v); }
    for (const k of dimsCells(u.line || (u.lines?.rows || []).join(" | "))) if (!isContainerDims(k)) add(dims, u.supplierId, k);
  }
  const dsTables = (s) => new Set((suppliers.get(s)?.specTables || []).filter((t) => /^Datasheet: /.test(t.title || "")).map((t) => t.n));
  const solo = (s) => suppliers.get(s)?.role === "engine_maker" || ef.some((f) => f.supplierId === s && (f.sheet || dsTables(s).has(f.n)));
  const sids = [...new Set([...ef.map((f) => f.supplierId), ...(e.uses || []).map((u) => u.supplierId)])].filter((s) => s != null).sort();
  const root = new Map(sids.map((s) => [s, s])), find = (s) => { while (root.get(s) !== s) s = root.get(s); return s; };
  const key = (s) => [...(vals.get(s) || [])].sort().join("/");
  const free = sids.filter((s) => vals.has(s) && dims.has(s) && !solo(s));
  for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
    const a = free[i], b = free[j];
    if (key(a) !== key(b) || ![...dims.get(a)].some((k) => dims.get(b).has(k))) continue;
    const ra = find(a), rb = find(b);
    if (ra !== rb) root.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
  }
  return new Map(sids.map((s) => [s, find(s)]));
}
// Người bỏ phiếu dung tích của một động cơ với bộ đọc số của `candidates` (lớp chuẩn hoá, lít; BLOCK khi có số mà không so
// được). Một chỗ cho `candidates` và `spec-standard.mjs` (K2: doc ghi nhóm chép bảng từ CHÍNH hàm này).
export function engineDispVoters(e, ef, sup, rowsMap) {
  const read = specNormOn("disp") ? (f, ctx) => { const x = normFig(f, ctx ?? NORM_CTX.get(f), { unit: "L" }); return x.ok ? x.r.num ?? null : x.why.includes("value") ? null : BLOCK; } : (f) => dispLitres(f);
  return dispVoters(e, ef, { suppliers: sup, read, rowsMap });
}
// Bảng dòng của mọi NCC theo `${id}|${bảng}` mà KHÔNG đụng bộ nhớ đệm NORM_ROWS (spec-standard dựng bản chuẩn cạnh lượt bot).
export function rowsMapOf(suppliers) {
  const map = new Map();
  for (const s of suppliers || []) (s?.specTables || []).forEach((t, i) => map.set(`${s.id}|${i}`, t.rows || []));
  return map;
}
// row-flags-lib.mjs dùng các hàm này (nó không import ngược config-bot: vòng import + top-level await làm node thoát 13).
rowFlagsUse({ majorityOf, BLOCK, normFig, useNormCtx });
// Bản DUY NHẤT của luật ở web/spec-std.js (K1, Khoa 01/12/2026: đường cũ và đường bản chuẩn cùng luật); ở đây chỉ gọi lại.
export function majorityOf(figs) { return STD.majorityOf(figs, CAT.tally); }
// Dung tích chỉ khác độ làm tròn là MỘT sự thật (Khoa 19/11/2026, so-dong-dung-tich vòng 3: DP222CB 21.927 / 21.9 là một
// phiếu, không phải hai phiếu trái nhau). Tương thích: làm tròn số nhiều chữ số thập phân hơn về số chữ số của số kia ra đúng
// số kia, và lệch ≤ 1 % (4.3 ↔ 4 hay 5.9 ↔ 6, có thể là số xi lanh đọc nhầm, không gộp). Không nhận cắt cụt (37.88 ↛ 37.8).
// Bản DUY NHẤT của luật ở web/spec-std.js (buoc-5-q2, 30/11/2026: màn Thông số gộp tỉ số nén bằng đúng luật này); ở đây chỉ gọi lại.
// Số so ngưỡng của nhóm thắng: số CHÍNH XÁC NHẤT (nhiều chữ số thập phân nhất; Khoa 19/11: nguồn chỉ ghi số làm tròn mà HSMT đòi
// số chính xác hơn thì loại, Y490D 2.67 ↔ ≥ 2.672; nguồn có số chính xác không đạt thì loại dù số làm tròn đạt, SC8D 8.27 / 8.3
// ↔ ≥ 8.3). Nhiều số cùng độ chính xác (D1146 8.071 / 8.074, WP41D80E200 4.087 / 4.088): số nhiều phiếu hơn; bằng phiếu thì
// số trượt trước (nhỏ hơn khi so tối thiểu, lớn hơn khi so trần), như Khoa chọn loại khi nguồn không đủ căn cứ.
export const dispExact = (mj, kind) => STD.exactOf(mj.group, (x) => mj.raw[x], kind);
export const roundCompat = (x, y) => STD.roundCompat(x, y);
// majorityOf trên nhóm giá trị tương thích làm tròn (bắc cầu; đại diện: số nhỏ nhất của nhóm); trả thêm `group` = mọi số của
// nhóm thắng, `raw` = số người bỏ phiếu (sau gộp NCC) cho từng số của nhóm.
// Nhóm tương thích làm tròn của các số (bắc cầu): → { vals (tăng dần), find (đại diện = số nhỏ nhất của nhóm) }.
const roundGroups = (xs) => STD.roundGroups(xs);
export function majorityRound(figs) { return STD.majorityRound(figs, CAT.tally); }
// Luật hình học trong lá phiếu số đông (Khoa 24/11/2026, thay cho danh sách ngoại lệ 198 ca `hinh-hoc` của
// spec-value-check): một dòng nguồn mà xi lanh × π/4 × bore² × hành trình lệch dung tích của CHÍNH dòng > 5 % (SN.selfCheck,
// cùng hàm của quality.mjs và luật hinh-hoc; `useGeo` là MỘT nơi gọi cho config-bot và spec-value-check) không biết ô nào sai,
// nên khi các nguồn của động cơ ghi số KHÁC nhau, mọi số của dòng đó rời lá phiếu số xi lanh / dung tích, miễn là còn ít
// nhất một dòng tự khớp có số của khoá đó trong lá phiếu. Không còn dòng tự khớp: như cũ (không suy ra, không tính số thay).
// Dòng thiếu một trong bốn số (selfCheck null) bỏ phiếu như cũ. Số từ tờ hãng không thuộc dòng nào: như cũ.
// `GENBID_GEO_VOTE=0` tắt (chỉ để đo).
export const useGeo = (u, rowsMap = NORM_ROWS.map) => SN.selfCheck(SN.normalizeRecord(u, rowsMap.get(`${u?.supplierId}|${u?.table}`)));
export const geoVoteOn = () => String(process.env.GENBID_GEO_VOTE ?? "1").trim() !== "0";
// Các dòng `uses` của một động cơ, chia theo selfCheck. `of(f, own)`: "bad" / "good" / null = dòng của số f (own = dòng khi
// f là spec của chính dòng đó, không phải fact). Fact gắn dòng qua NCC + n + chữ dòng (modelFacts: `line` = dòng bảng, hoặc
// dòng nhãn của bảng nhãn); khớp cả dòng tốt lẫn dòng xấu thì không tính là xấu.
export function geoRows(uses, rowsMap) {
  const geo = new Map();
  for (const u of uses || []) { const c = useGeo(u, rowsMap); if (c) geo.set(u, c.bad ? "bad" : "good"); }
  const has = (u, f) => f.supplierId === u.supplierId && f.n === u.n && (u.line ? f.line === u.line : [...(u.lines?.header || []), ...(u.lines?.rows || [])].includes(f.line));
  const of = (f, own) => {
    if (own) return geo.get(own) ?? null;
    let bad = false;
    for (const [u, g] of geo) if (has(u, f)) { if (g === "good") return "good"; bad = true; }
    return bad ? "bad" : null;
  };
  return { of, bad: [...geo.values()].filter((g) => g === "bad").length, good: [...geo.values()].filter((g) => g === "good").length };
}
// `all`: [fact, số | BLOCK | null] của một khoá (cyl / disp). Khi các số mâu thuẫn (xi lanh: hai số khác nhau; dung tích: hai
// nhóm không tương thích làm tròn) và có số của dòng tốt: bỏ số (kể cả BLOCK) của dòng xấu mà không dòng tốt nào ghi cùng số.
// `ownOf(f)` → dòng nếu f là spec của chính dòng.
// Số của dòng xấu mà một dòng tự khớp cũng ghi (cùng số; dung tích: cùng nhóm làm tròn) ở lại: bỏ nó chỉ làm mất phiếu của
// số dòng tự khớp ghi (đo 24/11/2026: bỏ hẳn làm 4 mã mất giá trị thắng, WP6D180E201 6.75, YC6C1070L-D20 39.58...).
// Bản DUY NHẤT ở web/spec-std.js (K1/K2, Khoa 01/12/2026).
export function geoKeep(all, key, geo, ownOf = () => null) { return STD.geoKeep(all, key, geo, ownOf); }
export const normWhyVi = (why) => [...new Set(why.map((w) => NORM_VI[w] || w))].join(", ");
export const ORIGIN = { cn: "Trung Quốc", g7: "G7 (Mỹ, Anh, Đức, Pháp, Ý, Nhật, Canada)", g20: "G20 (các nước thành viên trừ Trung Quốc)", other: "Khác (không phải Trung Quốc)", all: "Tất cả",
  // Only read from the HSMT ("G7, EU"), never chosen on the web (Khoa, 2026-11-10).
  g7eu: "G7 hoặc EU (Mỹ, Anh, Đức, Pháp, Ý, Nhật, Canada và các nước Liên minh Châu Âu)", g20eu: "G20 (trừ Trung Quốc) hoặc EU" };
const GROUP_ORIGIN = new Set(["g7", "g20", "g7eu", "g20eu"]);
const GROUP_NAME = { g7: "G7", g20: "G20", g7eu: "G7 / EU", g20eu: "G20 / EU" };
const PARTS = ["engine", "alternator", "genset", "controller"];
const originOfReq = (o) => (ORIGIN[o] ? o : "cn");
// The origin group the HSMT requires of the genset / engine (Khoa, 2026-11-04: "nếu HSMT ghi rõ xuất xứ G7/G20 thì bot
// tự chọn xuất xứ đó"; 4 of 22 runs asked G7 and every configuration of the default "cn" failed): a line naming G7 or
// G20 with "xuất xứ / nguồn gốc / sản xuất / nhập khẩu / thương hiệu", not a preference ("ưu đãi") or the bidder's own
// country. The word may be in the table cell's label two lines above ("Xuất xứ" / "Các nước thuộc: nhóm G7 hoặc EU hoặc
// Việt Nam"). Not an example of the forms ("Ví dụ về nhóm nước … G20, G8, G7"), a recommendation, a score ("(20 điểm)"),
// a condition ("Đối với hàng hóa có xuất xứ G7: nhà thầu cung cấp…"), nor a line that also allows ASEAN, Korea… or
// "tương đương": EU and Việt Nam (assembled here) may stand beside it. G20 when the line says G20. { origin, quote } or null.
// EU beside it ("Nhóm các nước khối G7," with "EU" on the next line of the cell; "nhóm G7 hoặc Liên minh Châu Âu (EU)")
// opens the group to the EU members: origin "g7eu" / "g20eu" (Khoa, 2026-11-10: "mở luôn cho EU nếu yêu cầu cho phép EU").
const EU_W = /\bEU\b|[Cc]h[âa]u [ÂâAa]u|European Union/, JOINS = /([,/;]|(^|\s)(hoặc|hay|và|or|and))$/i;
// A line that is only that word: the rest of a table cell ("EU", "hoặc Liên minh Châu Âu (EU).").
const EU_ONLY = /^\(?(và |hoặc |hay |, ?|\/ ?)?(các nước )?(thuộc )?(khối |nhóm )?(EU|(liên minh )?châu âu)( ?\(EU\))?\)?[.;,]?$/i;
const ORIGIN_W = /xu[ấa]t x[ứu]|ngu[ồo]n g[ốo]c|s[ảa]n xu[ấa]t|nh[ậa]p kh[ẩa]u|th[ưư][ơo]ng hi[ệe]u|h[ãa]ng|origin|made in/i;
const NOT_RULE = /ưu đãi|ưu tiên|khuyến (nghị|khích)|ví dụ|vi du|nhà thầu (nước ngoài|trong nước)|quốc tịch|không (yêu cầu|bắt buộc|hạn chế)|\(\s*\d+\s*điểm|tương đương|asean|asian|châu á|nga\b|russia|hàn quốc|korea|ấn độ|india|trung quốc|china|đối với[^:\n]{0,80}\bG\s?-?(7|20)\b[^:\n]{0,30}:/i;
// Each clause its own rule (Khoa 13/12/2026): "Động cơ thương hiệu G7, xuất xứ Asian" (IB2500553750), "ưu tiên Kubota, Yanmar…;
// thương hiệu G7; xuất xứ khối các nước ASEAN" (IB2500084609, IB2500211376), "Model C18 hoặc tương đương; nhà sản xuất chính
// hãng; xuất xứ G7." (IB2500386628): the clause that names G7 / G20 is the part's rule, the clause of ASEAN / a preference /
// "tương đương" is left out (before, the whole line was). A clause ends at ";", at ". " and at ", " before a label of its own
// (xuất xứ, thương hiệu, hãng…): "xuất xứ G7, ASEAN" is one clause, still no rule. Only the words of a clause count here: an
// example, a score, a preference of the law ("ưu đãi"), the bidder's own country, "không yêu cầu" or a condition ("Đối với
// … G7:") stay a rule of the whole line (LINE_NOT).
const LINE_NOT = /ưu đãi|khuyến (nghị|khích)|ví dụ|vi du|nhà thầu (nước ngoài|trong nước)|quốc tịch|không (yêu cầu|bắt buộc|hạn chế)|\(\s*\d+\s*điểm|đối với[^:\n]{0,80}\bG\s?-?(7|20)\b[^:\n]{0,30}:/i;
const CLAUSE_CUT = /;\s*|\.\s+(?=\p{Lu})|,\s*(?=(?:xu[ấa]t\s*x[ứu]|ngu[ồo]n\s*g[ốo]c|th[ưu][ơo]ng\s*hi[ệe]u|nh[ãa]n\s*hi[ệe]u|h[ãa]ng|nh[àa]\s*s[ảa]n\s*xu[ấa]t|n[ưu][ớo]c\s*s[ảa]n\s*xu[ấa]t|model|k[ýy]\s*hi[ệe]u|made\s*in|origin|brand)(?![\p{L}\p{N}]))/iu;
export function ruleClausesOf(l) {
  if (!NOT_RULE.test(l) && !/\basia\b/i.test(l)) return null;
  if (LINE_NOT.test(l)) return "";
  return l.split(CLAUSE_CUT).filter((c) => c && /\bG\s?-?(7|20)\b/.test(c) && !NOT_RULE.test(c) && !/\basia\b/i.test(c)).join("; ");
}
// What the G7 / G20 line is about (Khoa, 2026-11-10, IB2600603983: "Nhà sản xuất / nhãn hiệu: Nhóm các nước khối G7, EU"
// under Động cơ, Đầu phát and Bộ điều khiển, nothing of the kind for the genset): "parts" when it names only the
// engine, alternator or controller, "genset" when it names the set / the goods, or nothing tells. The line itself, then
// the two lines above (the cell's label), then the heading of its section ("II." / "Thông số kỹ thuật … động cơ").
const WHOLE_W = /tổ máy|máy phát điện|genset|generator set|hàng h[oó]a|thiết bị/i, PART_W = /động cơ|engine|đầu phát|alternator|điều khiển|controller/i;
const HEAD_NO = /^(I{1,3}|IV|VI{0,3}|IX|X|[A-D])[.)]?(\s|$)/;
// A line of the genset's item that names the engine or the alternator after it ("Tổ máy phát điện diesel: Thương hiệu
// động cơ: Động cơ diesel thương hiệu G7.", IB2500360458) is about that part, not the set's suppliers (Codex R230, Khoa
// 10/12/2026; the controller too: "Tổ máy phát điện diesel: Thương hiệu bộ điều khiển: Bộ điều khiển thương hiệu G7." of
// the same HSMT); "Thương hiệu tổ máy thuộc nhóm G7" (IB2500405459) stays the set's.
const SET_PARTS = [/động cơ|engine/i, /đầu phát|alternator/i, /điều khiển|controller/i, /vỏ|canopy/i, /\btủ\b|máy cắt|\bACB\b|ATS/i];
// The part of the section a line stands in: the nearest heading above it within 80 lines ("III" then "Yêu cầu đối với đầu phát
// điện", "B Thông số động cơ"), read as partOfGroupLine reads a label: "engine" / "genset" / "other" / null (no such heading).
const PART_SECTION_HEAD = /^(I{1,3}|IV|VI{0,3}|IX|X|[A-D]|\d{1,2})[.)]?(\s|$)/;
function sectionPartOf(L, i) {
  for (let j = i - 1; j >= 0 && j >= i - 80; j--) {
    if (!PART_SECTION_HEAD.test(L[j] || "") || (L[j] || "").length > 120) continue;
    const head = [L[j].replace(PART_SECTION_HEAD, ""), L[j].replace(PART_SECTION_HEAD, "").trim() ? "" : L[j + 1] || ""].join(" ");
    if (!/yêu\s*cầu|thông\s*số|đặc\s*tính/i.test(head)) continue;
    const all = [...head.matchAll(GROUP_PART)];
    if (!all.length) continue;
    const w = all[all.length - 1][0];
    return /động cơ|engine/i.test(head) ? "engine" : /tổ máy|máy phát điện|genset|generator set/i.test(w) ? "genset" : "other";
  }
  return null;
}
function scopeOfLine(L, i) {
  // Between the set's word and the G7 / G20 it asks: a part named after the group ("… G20, … CO kiểm tra được thông
  // tin tổ máy, động cơ", IB2500459891) is not what the group is of.
  const partAfter = (s) => {
    const w = WHOLE_W.exec(s), g = /\bG\s?-?(7|20)\b/.exec(s);
    if (!w) return false;
    const mid = s.slice(w.index + w[0].length, g && g.index > w.index ? g.index : s.length);
    // A list of the set's equipment ("Tổ máy gồm đầu phát, động cơ, vỏ cách âm, tủ điều khiển phải được sản xuất tại
    // các nước thuộc khối G7", IB2400362865; "Động cơ diesel, alternator, bộ điều khiển, máy cắt ACB có xuất xứ EU/G7")
    // is the whole set's.
    const kinds = SET_PARTS.filter((r) => r.test(mid)).length;
    return PART_W.test(mid) && kinds < 3;
  };
  const of = (s) => (PART_W.test(s) && !WHOLE_W.test(s) ? "parts" : WHOLE_W.test(s) ? (PART_W.test(s) && (PART_W.exec(s).index < WHOLE_W.exec(s).index || partAfter(s)) ? "parts" : "genset") : null);
  const near = of(L[i]) || of([L[i - 2], L[i - 1], L[i]].join(" "));
  if (near) return near;
  for (let j = i - 1; j >= 0 && j >= i - 80; j--) {
    if (!HEAD_NO.test(L[j]) && !/thông số kỹ thuật/i.test(L[j])) continue;
    const head = of([L[j - 1], L[j].replace(HEAD_NO, ""), L[j + 1]].join(" ").replace(/\s+/g, " "));
    if (head) return head;
  }
  return "genset";
}
// Thương hiệu G7 or xuất xứ G7 (Khoa, 2026-11-11, "làm 1, 2"): "brand" when the line and the two above it (the cell's
// label) speak only of the make — thương hiệu, nhãn hiệu, hãng, nhà sản xuất, brand, manufacturer — and nothing of
// where it is made: xuất xứ, nước sản xuất, sản xuất tại, nhập khẩu, nguồn gốc, made in, origin, lắp ráp ("do các hãng G7
// sản xuất và lắp ráp" is the place too). Anything else, or a G7 line of each kind, is "origin" (the filter as before).
// OCR and typing slips of an HSMT count too ("Xut xir", "xuât xü", "Sán xuất tại": IB2200043247, IB2500533266).
const BASIS_ORIGIN = /xu[ấâa]?t\s*x[ứuüi]|n[ưu][ớo]c\s*(s[ảáa]n\s*xu[ấâa]?t|ch[ếe]\s*t[ạa]o)|s[ảáa]n\s*xu[ấâa]?t\s*(t[ạa]i|[ởo]\b)|nh[ậa]p\s*kh[ẩa]u|ngu[ồo]n\s*g[ốo]c|made\s*in|origin|l[ắa]p\s*r[áa]p|assembl/i;
const BASIS_BRAND = /th[ưu][ơo]ng\s*hi[ệe]u|nh[ãa]n\s*hi[ệe]u|\bh[ãa]ng\b|nh[àa]\s*s[ảa]n\s*xu[ấa]t|\bbrand|manufacturer|\bmake\b/i;
// The nearest label wins: the line itself when it names brand or origin, else with the line above, else the two above
// ("2 Nhà sản xuất/ nhãn hiệu: Nhóm các nước khối G7, EU" is not about the row before it, "1 Nước sản xuất: Nêu cụ thể").
// Never past a row of its own: a line that starts a numbered row ("1 Động cơ EU, G7 hoặc G20") has its label on it; the
// line above is used only when it is not such a row's end, and a section heading ("B Thông số động cơ") stops it.
const ROW_START = /^(\d+(\.\d+)*[.)]?|[IVX]+[.)]?|[A-D][.)/]?)\s+\S/;
export const basisOfLine = (L, i) => {
  const has = (t) => BASIS_BRAND.test(t) || BASIS_ORIGIN.test(t);
  const ctx = [L[i] || ""];
  if (!ROW_START.test(L[i] || "")) for (let j = i - 1; j >= i - 2 && j >= 0; j--) { ctx.unshift(L[j] || ""); if (ROW_START.test(L[j] || "")) break; }
  const t = ctx.map((_, k) => ctx.slice(ctx.length - 1 - k).join(" ")).find(has) || "";
  return BASIS_BRAND.test(t) && !BASIS_ORIGIN.test(t) ? "brand" : "origin";
};
const GROUP_PART = /động cơ|engine|đầu phát|củ phát|alternator|(bộ|bảng|hệ thống|màn hình) điều khiển|controller|control (panel|module)|tổ máy|máy phát điện|genset|generator set/gi;
// "engine" / "genset" / "other" (alternator or controller) by the part named nearest before the G7 / G20 of the line; null
// when the label names none. A label naming the engine anywhere before the group is the engine's ("Động cơ, đầu phát, bộ
// điều khiển có xuất xứ G7").
export function partOfGroupLine(l) {
  const g = String(l || "").search(/\bG\s?-?(7|20)\b/), head = g < 0 ? "" : l.slice(0, g);
  if (/động cơ|engine/i.test(head)) return "engine";
  const all = [...head.matchAll(GROUP_PART)];
  if (!all.length) return null;
  return /tổ máy|máy phát điện|genset|generator set/i.test(all[all.length - 1][0]) ? "genset" : "other";
}
// `sizing` ({ size, sizes }, the run of one size of a tender of several sizes; Khoa 13/12/2026 qua điều phối): the group of THAT
// size, read from its own lines / section of the HSMT and the lines common to every size (sizeTextOf), when that text names
// one ("Máy 15 kVA: Động cơ … EU; G7" beside "Máy 11 kVA: Động cơ … EU; G7, G20", IB2500280002: each size its own group, before
// both were read as the widest). Only a size with a line that NAMES it ("Máy 15 kVA: …", sizeBlocks `tags`) and states a group:
// the others keep the tender's (a size sizesOf reads from a standby figure, "10 kVA" of IB2500460613's 8.5 kVA machine, has no
// line of its own, and a block that figure opens is not one genset's).
export function originOfHsmt(text, sizing = null) {
  if (sizing?.size?.part) { const r = runTextOf(text, sizing); return originOfHsmt(r.text, r.sizing); }
  if (sizing?.sizes?.length > 1) {
    const whole = originOfHsmt(text), part = whole && sizeTextOf(text, sizing.size, sizing.sizes);
    const mine = part && originOfHsmt(part.named) ? originOfHsmt(part.all) : null;
    return mine || whole;
  }
  let bestG = null, bestP = null, whole = false, kinds = new Set();
  const L = String(text ?? "").split("\n").map((x) => x.replace(/\s+/g, " ").trim());
  L.forEach((l, i) => {
    if (l.length > 600 || !/\bG\s?-?(7|20)\b/.test(l) || !ORIGIN_W.test([L[i - 2], L[i - 1], l].join(" "))) return;
    if (/ví dụ|vi du/i.test([L[i - 2], L[i - 1]].join(" "))) return;
    // The clauses that are a rule when another clause of the line is not (ruleClausesOf); the line itself when all are.
    const cl = ruleClausesOf(l), g7 = cl ?? l;
    if (cl === "") return;
    // Only the controller's, the alternator's or a spare part's origin ("4 Bảng điều khiển Xuất xứ Châu Âu, G7"): the
    // origin here picks the engine, so it is not one.
    const near = [L[i - 1], l].join(" ");
    if (/b[ảa]ng điều khiển|b[ộo] điều khiển|controller|đầu phát|alternator|vật tư|phụ tùng|linh kiện/i.test(near) && !/động cơ|tổ máy|máy phát điện|engine|genset|hàng hóa|thương hiệu/i.test(near)) return;
    // Each part its own group (Khoa 12/12/2026: "nếu động cơ và đầu phát yêu cầu khác nhau thì phải tách ra thành 2 yêu cầu"):
    // a line whose label names the alternator or the controller nearest the group, and no engine, is that part's group, not
    // the engine's, even with "thương hiệu" in it ("4.2 Thương hiệu bộ điều khiển: EU/G7" beside "2.2 Thương hiệu động
    // cơ: G7", IB2600309163: the engine was filtered by G7 + EU). madeChecks reads each part's group from its own line.
    if (partOfGroupLine(l) === "other") return;
    // A cell of a table whose label names no part ("Xuất xứ" / "Thuộc các nước G7 hoặc G20") under the heading of the alternator's
    // or the controller's section ("III" / "Yêu cầu đối với đầu phát điện", IB2400592848 HSMT): that part's group, not the engine's.
    if (partOfGroupLine(l) === null && !/động cơ|engine|tổ máy|máy phát điện|genset/i.test([L[i - 2], L[i - 1]].join(" ")) && sectionPartOf(L, i) === "other") return;
    // A line of another item read by its clauses ("Tủ ATS: Thiết bị chuyển đổi chính: Xuất xứ EU/G7; … hoặc tương đương",
    // IB2400224420): its label names that item and no engine / set.
    if (cl && OTHER_ITEM.test(l.slice(0, Math.max(0, l.search(/\bG\s?-?(7|20)\b/)))) && !/động cơ|engine|tổ máy|máy phát điện|genset/i.test(l.slice(0, Math.max(0, l.search(/\bG\s?-?(7|20)\b/))))) return;
    const group = /\bG\s?-?20\b/.test(g7) ? "g20" : "g7";
    // EU on the line, or on the cell's other line: the next one when this one ends with a comma / "hoặc" or the next is
    // only that word; the one before when it ends so ("Các nước EU," / "G7").
    const next = L[i + 1] || "", prev = L[i - 1] || "";
    const euNext = next.length <= 80 && EU_W.test(next) && !NOT_RULE.test(next) && (JOINS.test(l) || EU_ONLY.test(next));
    const euPrev = prev.length <= 80 && EU_W.test(prev) && JOINS.test(prev) && !NOT_RULE.test(prev);
    const origin = EU_W.test(g7) || euNext || euPrev ? `${group}eu` : group;
    const quote = [euPrev && !EU_W.test(l) ? prev : "", l, euNext && !EU_W.test(l) ? next : ""].filter(Boolean).join(" ").slice(0, 300);
    const wide = (o) => (o.startsWith("g20") ? 2 : 0) + (o.endsWith("eu") ? 1 : 0);
    // Each scope its own group (Codex R230, Khoa 09/12/2026): "Tổ máy xuất xứ G7" + "Động cơ: xuất xứ G20" is G7 of the
    // set (its suppliers) and G20 of the engine, not G20 of both.
    if (scopeOfLine(L, i) === "genset") { whole = true; if (!bestG || wide(origin) > wide(bestG.origin)) bestG = { origin, quote }; }
    else if (!bestP || wide(origin) > wide(bestP.origin)) bestP = { origin, quote };
  });
  const best = bestP || bestG;
  if (!best) return null;
  // The basis is of EVERY G7 / G20 line of the HSMT that is a rule (not an example, a preference…), not only the one
  // chosen: "3 Xuất xứ Hãng sản xuất thuộc các nước G7" beside a "G7 hoặc Việt Nam" line (IB2400503492), an engine of a
  // G7 make with the controller's "Xuất xứ G7" (IB2400027592). A line that says neither ("1 Động cơ EU, G7 hoặc G20") is
  // "origin". Brand only when every such line is brand, and the G7 / G20 asked is of the genset (scope "genset").
  // A wider origin rule still counts ("Xuất xứ Nhập khẩu đồng bộ từ các nước G7/EU/Asean", IB2400349459: a set made in
  // China fails it): only an example, a preference or a score is left out here.
  const NOT_BASIS = /ví dụ|vi du|ưu đãi|ưu tiên|khuyến (nghị|khích)|\(\s*\d+\s*điểm/i;
  L.forEach((l, i) => {
    // An example on the line or in its own cell (the line above, unless this line starts a row of its own).
    if (l.length > 600 || !/\bG\s?-?(7|20)\b/.test(l) || NOT_BASIS.test(l) || (!ROW_START.test(l) && NOT_BASIS.test(L[i - 1] || ""))) return;
    // A line read by its clauses (ruleClausesOf): the basis its G7 / G20 clauses say ("thương hiệu G7" beside "xuất xứ Asian"
    // is the brand), else its label.
    const cl = ruleClausesOf(l);
    kinds.add((cl && placeOrBrand(cl)) || basisOfLine(L, i));
  });
  return { ...best, ...(bestG && bestP && bestG.origin !== bestP.origin ? { gensetOrigin: bestG.origin, gensetQuote: bestG.quote } : {}),
    scope: whole ? "genset" : "parts", basis: whole && kinds.size === 1 && kinds.has("brand") ? "brand" : "origin" };
}
// The group of the genset's suppliers: the HSMT's genset line when it asks another group than its engine line (R230);
// else the origin. Only for the origin read from that HSMT (a group chosen on the web keeps it).
export function gensetOriginOf(origin, hsmtText, sizing = null) {
  if (!GROUP_ORIGIN.has(origin)) return origin;
  const a = originOfHsmt(hsmtText, sizing);
  return a && a.origin === origin && a.gensetOrigin ? a.gensetOrigin : origin;
}
// Thương hiệu or nơi sản xuất of EACH part (Khoa, 2026-11-16/17: "nên phân biệt rõ thương hiệu và nơi sản xuất", for the
// engine, the alternator and the controller): over the G7 / G20 lines that are a rule (as the basis pass of
// originOfHsmt: not an example, a preference, a score), the clause of the line that names the group decides:
// "Xuất xứ nhà thầu đề xuất; thương hiệu thuộc các nước G7 hoặc EU" is the brand, "Hãng sản xuất thuộc các nước G7;
// xuất xứ thuộc các nước G7 hoặc G20" the place too; a clause that says neither ("Xuất xứ: EU – G7") goes by its label
// (basisOfLine). "Thương hiệu xuất xứ G7", "xuất xứ hãng sản xuất" are the brand's country. A clause on a standard or a
// technology ("tiêu chuẩn G7", "công nghệ của các nước G7") or a reference ("tham khảo") is no rule of either.
// The part is the one the label names (the line up to the clause: "Động cơ - Thương hiệu", "Thương hiệu động cơ, đầu
// phát"); a line of another item (ATS, tủ, bơm, van, ống, vỏ) is left out; a line naming no part is of every part.
// { engine, alternator, controller }: each { basis: "brand" | "origin", quote } or null (no G7 / G20 line for it).
const PART_OF = [["engine", /động cơ|engine/i], ["alternator", /đầu phát|củ phát|alternator/i], ["controller", /(bộ|bảng|hệ thống|màn hình) điều khiển|controller|control (panel|module)/i]];
const OTHER_ITEM = /\bATS\b|tủ (chuyển|điện|hòa|điều khiển bơm)|bơm|van\b|ống|vỏ|giá đỡ|phụ tùng|vật tư|linh kiện|cáp\b/i;
const BRAND_PLACE = /th[ưu][ơo]ng\s*hi[ệe]u\s*(c[óo]\s*)?xu[ấa]t\s*x[ứu]|xu[ấa]t\s*x[ứu]\s*(c[ủu]a\s*)?(h[ãa]ng|th[ưu][ơo]ng\s*hi[ệe]u|nh[àa]\s*s[ảa]n\s*xu[ấa]t)/gi;
const NOT_PART_RULE = /ti[êe]u\s*chu[ẩa]n|c[ôo]ng\s*ngh[ệe]|tham\s*kh[ảa]o/i;
const placeOrBrand = (t) => { const c = String(t || "").replace(BRAND_PLACE, "thương hiệu"); return BASIS_ORIGIN.test(c) ? "origin" : BASIS_BRAND.test(c) ? "brand" : null; };
export function partOriginOfHsmt(text) {
  const out = { engine: null, alternator: null, controller: null };
  const NOT_BASIS = /ví dụ|vi du|ưu đãi|ưu tiên|khuyến (nghị|khích)|\(\s*\d+\s*điểm/i;
  const L = String(text ?? "").split("\n").map((x) => x.replace(/\s+/g, " ").trim());
  const G = /\bG\s?-?(7|20)\b/, says = placeOrBrand;
  L.forEach((l, i) => {
    if (l.length > 600 || !G.test(l) || (!ROW_START.test(l) && NOT_BASIS.test(L[i - 1] || ""))) return;
    if (!ORIGIN_W.test([L[i - 2], L[i - 1], l].join(" "))) return;
    // The clauses ("; " or ". " apart) that name the group.
    // A line ruleClausesOf reads by its clauses ("Động cơ thương hiệu G7, xuất xứ Asian", Khoa 13/12/2026) is cut at ", <label>" too,
    // so the G7 clause alone tells brand or place; other lines as before.
    const parts = l.split(ruleClausesOf(l) ? CLAUSE_CUT : /;\s*|\.\s+(?=[A-ZÀ-Ỹ])/), lineBasis = basisOfLine(L, i);
    let at = 0;
    for (const cl of parts) {
      const start = l.indexOf(cl, at); at = start + cl.length;
      if (!G.test(cl) || NOT_PART_RULE.test(cl) || NOT_BASIS.test(cl)) continue;
      // The value: the clause after its last ":" before the group; the label: the line up to there ("Máy 18KVA: Động
      // cơ - Thương hiệu"), its last segment the nearest label ("Xuất xứ hãng sản xuất").
      const g = start + cl.search(G), cut = l.lastIndexOf(":", g), label = cut >= 0 ? l.slice(0, cut) : "";
      const value = l.slice(Math.max(cut + 1, start), start + cl.length), near = label.slice(label.lastIndexOf(":") + 1);
      if (OTHER_ITEM.test(label) && !PART_OF.some(([, re]) => re.test(label))) continue;
      // A line naming no part is of the genset (originOfHsmt's scope), not of each part.
      const named = PART_OF.filter(([, re]) => re.test(label) || re.test(l.slice(Math.max(cut + 1, start), g))).map(([p]) => p);
      if (!named.length) continue;
      const basis = says(value) || says(near) || lineBasis;
      for (const p of named) if (!out[p] || (basis === "origin" && out[p].basis !== "origin")) out[p] = { basis, quote: l.slice(0, 300) };
    }
  });
  return out;
}
const extraOf = (req) => String(req?.extra || "").trim().slice(0, 2000);
// The requirements read last time are used again only when the HSMT, Yêu cầu khác and the way they are read are the
// same: REQ_VERSION goes up when config-prompt.md changes how requirements are written (e.g. the grouped controller
// functions of 2026-11-03), so older lists are read again once.
export const REQ_VERSION = 5; // 4: requirement codes (reqcodes.mjs, Khoa 2026-11-06); 5: alt_excitation, alt_short_circuit (2026-11-10)
export const reqHashOf = (text, extra) => createHash("sha1").update(`${text}\n--extra--\n${extra || ""}${REQ_VERSION > 1 ? `\n--v${REQ_VERSION}--` : ""}`).digest("hex").slice(0, 16);

// timeoutMs: hạn của MỘT yêu cầu (cả phần đọc thân trả lời); quá hạn → lỗi TimeoutError. Không truyền = như cũ (không hạn).
export async function api(q, { timeoutMs = 0 } = {}) {
  const r = await fetch(`${WEB}/api/requests?${q}`, { headers: { Authorization: `Bearer ${token()}` }, ...(timeoutMs > 0 ? { signal: AbortSignal.timeout(timeoutMs) } : {}) });
  if (!r.ok) throw new Error(`${q}: HTTP ${r.status}`);
  return r.json();
}
// Bản phân tích bị bọc theo dạng tài liệu web (IB2600601829, 30/11/2026: analysis.result = { status, result: <phân tích>,
// notes, ... }): bot đã gỡ khi đăng từ #1284, nhưng bản đăng trước đó còn nằm trên web. Không gỡ thì sizesFor không thấy
// keyInfo.generatorCapacity, gói nhiều cỡ bị Gợi ý cấu hình như một cỡ (IB2600601829 chỉ có máy 80 kVA, Khoa 07/12/2026).
// Cùng luật với unwrapAnalysisResult của web/index.html và unwrapAnalysis của bot/genbid-hsmt/sync-pure.js: sửa cả ba.
const ANALYSIS_WRAP = new Set(["status", "result", "notes", "analyzedAt", "by", "highlights", "generatorSets", "basis", "error"]);
const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);
export function unwrapAnalysisDoc(data) {
  let r = data?.result;
  for (let i = 0; i < 3 && isObj(r) && !isObj(r.keyInfo) && isObj(r.result) && Object.keys(r).every((k) => ANALYSIS_WRAP.has(k)); i++) r = r.result;
  return r === data?.result ? data : { ...data, result: r };
}
const docOf = (coll, data) => (coll === "analysis" && data ? unwrapAnalysisDoc(data) : data);
export const doc = async (coll, id) => docOf(coll, (await api(`kind=docs&coll=${coll}&id=${encodeURIComponent(id)}`))[0]?.data);
// Every document of a collection, [{ id, data }] as api("kind=docs&coll=<c>") gives them. The large ones the bots read
// again and again (supplier and bidhist, ~10 MB each) are kept on this PC; each call lists (id, updated_at) and reads
// only the new or changed documents (Supabase egress, 2026-11-06). Any problem: the whole collection, as before.
const DOC_CACHE = process.env.GENBID_DOC_CACHE || path.join(path.dirname(TOKEN_FILE), "genbid-work", "doc-cache");
// updated_at của CHÍNH bản ghi lượt đã đọc (data object → { id, u }), để cổng bản chuẩn so dấu với bản ghi lượt dùng chứ không với
// bản mới trên web lúc quyết (A4, soát #1299). Chỉ ghi nhận; không đổi gì allDocs trả về.
const READ_STAMP = new WeakMap();
export const rememberStamp = (data, id, u) => { if (data && typeof data === "object" && id && u) READ_STAMP.set(data, { id, u }); };
// [{ id, updated_at }] cho các bản ghi đã biết updated_at lúc đọc; bản ghi chưa biết (đọc cả collection, NCC Tìm NCC vừa thêm) → null.
export const readStampOf = (data) => { const s = data && typeof data === "object" ? READ_STAMP.get(data) : null; return s ? { id: s.id, updated_at: s.u } : null; };
export async function allDocs(coll) {
  const out = await allDocsRaw(coll);
  return coll === "analysis" ? out.map((d) => ({ ...d, data: docOf(coll, d.data) })) : out;
}
async function allDocsRaw(coll) {
  const whole = () => api(`kind=docs&coll=${coll}`);
  const file = path.join(DOC_CACHE, `${coll}.json`);
  let stamps;
  try { stamps = await api(`kind=stamps&coll=${coll}`); } catch { return whole(); }
  // An older /api/requests answers an unknown kind with the file requests: no updated_at there.
  if (!Array.isArray(stamps) || !stamps.length || !stamps.every((s) => s && typeof s.id === "string" && s.updated_at)) return whole();
  let saved = {};
  try { saved = JSON.parse(fs.readFileSync(file, "utf8")).docs || {}; } catch {}
  const want = stamps.filter((s) => saved[s.id]?.u !== s.updated_at).map((s) => s.id);
  const fresh = new Map();
  try {
    // Mostly new (the first run): one whole read instead of many small ones.
    if (want.length > 300) for (const d of await whole()) fresh.set(d.id, d.data);
    else for (let i = 0; i < want.length; i += 100) {
      for (const d of await api(`kind=docs&coll=${coll}&ids=${want.slice(i, i + 100).map(encodeURIComponent).join(",")}`)) fresh.set(d.id, d.data);
    }
  } catch { return whole(); }
  // A document listed but not read back (removed meanwhile, or an id the list cannot carry): the whole collection.
  if (want.some((id) => !fresh.has(id))) return whole();
  const out = [], next = {};
  for (const s of stamps) {
    const data = fresh.has(s.id) ? fresh.get(s.id) : saved[s.id].d;
    out.push({ id: s.id, data });
    rememberStamp(data, s.id, s.updated_at);
    next[s.id] = { u: s.updated_at, d: data };
  }
  // Written whole and renamed, so a run reading it at the same time never sees half a file.
  if (want.length || stamps.length !== Object.keys(saved).length) {
    try {
      fs.mkdirSync(DOC_CACHE, { recursive: true });
      const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify({ docs: next }));
      fs.renameSync(tmp, file);
    } catch {}
  }
  return out;
}
// A network error (fetch failed) is retried: one lost post used to throw away a whole agent run (2026-10-29).
export async function post(rows) {
  let r;
  for (let i = 0; ; i++) {
    try { r = await fetch(`${WEB}/api/ingest`, { method: "POST", headers: { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" }, body: JSON.stringify({ rows }) }); break; }
    catch (e) { if (i >= 3) throw e; await new Promise((ok) => setTimeout(ok, 2000 * 2 ** i)); }
  }
  const body = await r.text();
  if (!r.ok) throw new Error(`ingest HTTP ${r.status}: ${body.slice(0, 200)}`);
  return body;
}
// Engines of the origin asked for: "cn" keeps engines a source shows to be of a Chinese make (one whose make no
// source gives is left out, Khoa 2026-10-29) and, since 2026-11-02 (Khoa), an engine of a foreign make that a supplier
// based in China offers in its own table (cnSupplier: id → true for a supplier whose country is CN);
// "other" only engines a source or the model code shows to be foreign.
export const cnSuppliers = (suppliers) => new Set(suppliers.filter((s) => s?.country === "CN").map((s) => s.id));
// Xuất xứ G7 / G20: the suppliers too (Khoa, 2026-11-10, IB2600603983: the HSMT wanted the engine, alternator and
// controller of a G7 / EU maker, and every supplier suggested was an assembler in China offering a Cummins or Perkins
// engine; the engine's make was all the origin looked at). The ids of the suppliers based in a country of the group;
// null for an origin that is no group. A supplier whose country is not recorded is not one of them.
// No G7 / G20 asked ("all"; Khoa, 2026-11-10): the suppliers suggested are the ones based in China that offer a
// fitting engine, alternator and controller, whatever the make of those parts. `open` lifts that: the HSMT asks for
// parts of the genset maker's own brand (brandSyncOf), which an assembler in China seldom meets.
// `partsOnly` (originOfHsmt scope "parts"; Khoa, 2026-11-10): the HSMT wants only the engine / alternator / controller
// of a G7 / G20 make, not the whole set from there, so the suppliers are again the ones based in China, offering parts
// of those makes (byOrigin still keeps only the engines of the group's makes).
// `brand` (originOfHsmt basis "brand", Khoa 2026-11-11): the HSMT asks for a G7 / G20 BRAND of the genset, not where it
// is made, so a genset maker of a brand of the group is kept wherever its plant is (brandMakers).
export const groupSuppliers = (suppliers, origin, open = false, partsOnly = false, brand = false) => (GROUP_ORIGIN.has(origin) && !partsOnly ? new Set([...(suppliers || []).filter((s) => CAT.COUNTRY_GROUP[origin].includes(s?.country)).map((s) => s.id), ...(brand ? brandMakers(suppliers, origin) : [])])
  : (origin === "all" || GROUP_ORIGIN.has(origin)) && !open ? cnSuppliers(suppliers || []) : null);
// The genset makers outside the group that are of a brand of the group: a genset_oem whose name or brands give a family
// (supplier-family.mjs familyOf) of a make whose country is in the group (catalog.js ENGINE_COUNTRY), AND that its record
// links (relatedIds, written with sources by discover) to a supplier of that same family based in the group — the
// brand's own plant (cat-tianjin → caterpillar / fg-wilson: "Công ty con 100% của Caterpillar"). A Chinese company
// carrying a foreign make in its name with no such link is an assembler (as in Đồng bộ thương hiệu) and stays out.
export function brandMakers(suppliers, origin) {
  const list = suppliers || [], by = new Map(list.map((s) => [s?.id, s])), inGroup = (s) => CAT.COUNTRY_GROUP[origin]?.includes(s?.country);
  const famOf = (s) => supplierFamily(s, true);
  return list.filter((s) => {
    if (!s || s.role !== "genset_oem" || inGroup(s)) return false;
    const f = famOf(s);
    if (!f || CAT.NO_GROUP.has(f) || !CAT.COUNTRY_GROUP[origin]?.includes(CAT.ENGINE_COUNTRY[f])) return false;
    return (s.relatedIds || []).some((id) => { const r = by.get(id); return r && inGroup(r) && famOf(r) === f; });
  }).map((s) => s.id);
}
export const partsOnlyOf = (origin, hsmtText, sizing = null) => GROUP_ORIGIN.has(origin) && originOfHsmt(hsmtText, sizing)?.scope === "parts";
const groupName = (origin) => GROUP_NAME[origin] || "Trung Quốc";
const COUNTRY_VI = { CN: "Trung Quốc", TR: "Thổ Nhĩ Kỳ", IN: "Ấn Độ", KR: "Hàn Quốc", ES: "Tây Ban Nha", SE: "Thụy Điển", AE: "UAE", SG: "Singapore", VN: "Việt Nam" };
const countryVi = (c) => (c ? COUNTRY_VI[c] || c : "chưa ghi nước");
// The country of a place of manufacture (catalog.js madeIn), in Vietnamese.
const MADE_VI = { US: "Mỹ", GB: "Anh", JP: "Nhật", DE: "Đức", FR: "Pháp", IT: "Ý", CA: "Canada", PL: "Ba Lan", DK: "Đan Mạch", CZ: "Séc", RO: "Romania" };
const madeVi = (c) => MADE_VI[c] || countryVi(c);
// `grp` (groupSuppliers): under G7 / G20 only the rows of those suppliers stay, and an engine none of them offers goes.
export function byOrigin(engines, origin, cn = new Set(), grp = null) {
  if (origin === "cn") return engines.filter((e) => CAT.originOf(e) === "cn" || (CAT.originOf(e) === "other" && (e.uses || []).some((u) => cn.has(u.supplierId))));
  if (origin === "other") return engines.filter((e) => CAT.originOf(e) === "other");
  // G7 / G20 (Khoa, 2026-11-02): engines whose make is from a country of the group (web/catalog.js ENGINE_COUNTRY).
  if (GROUP_ORIGIN.has(origin)) {
    const own = engines.filter((e) => CAT.groupOf(e, origin));
    return grp ? own.map((e) => ({ ...e, uses: (e.uses || []).filter((u) => grp.has(u.supplierId)) })).filter((e) => e.uses.length) : own;
  }
  // "all": every make, in the rows of the suppliers based in China.
  if (grp) return engines.map((e) => ({ ...e, uses: (e.uses || []).filter((u) => grp.has(u.supplierId)) })).filter((e) => e.uses.length);
  return engines;
}

// ---------- prep ----------
// "250 ekW" (electrical kW, Caterpillar's way) is kW too.
const CAP = /(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(kva|e?kw|mva|mw)\b/i;
// "1.600" is 1600 and "8,5" is 8.5, as Vietnamese writes them.
const numOf = (s) => Number(/^\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, "") : s.replace(",", "."));
// The HSMT text names a model when the model's code stands WHOLE in it (Codex R257 / R255: "TAL-A44" is not
// "TAL-A44-J", "M10" is not "M100"; a space before the next word is fine: "LSA 46.3 M5 hoặc tương đương").
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function modelNamed(text, model) {
  const k = CAT.keyOf(String(model || "")).replace(/\./g, "");
  if (!k || !text) return false;
  return new RegExp(`(?<![A-Za-z0-9][-_./]?)${[...k].map(reEsc).join("[\\s\\-_./·–—]*")}(?![-_./·–—]?[A-Za-z0-9])`, "i").test(String(text).normalize("NFKC"));
}
// A tolerance ("12 ± 0,5 kVA", "+/- 5 %") is not the capacity: 3 of 4 small-genset tenders read 0.5 kVA and got no candidate.
const noTolerance = (t) => String(t || "").replace(/(?:±|\+\s*\/\s*-)\s*\d+(?:[.,]\d+)?/g, "");
// "≥ 12 ± 0,5 kVA" asks at least 11.5 kVA: the lowest value the tolerance allows. A tolerance of a fifth or more of the
// value ("8,5 ±5KVA", a percent written without %) is left out.
// The tolerance may stand after the unit ("≥ 8.5 KVA ± 0.5") and be a percent ("≥ 100 kVA ± 5%"): Khoa 21/11/2026, a tolerance the HSMT writes
// right after the figure counts in the limit.
const lowOf = (a, b, pct) => (pct ? Math.round(numOf(a) * (1 - numOf(b) / 100) * 1000) / 1000 : numOf(b) < numOf(a) * 0.2 ? Math.round((numOf(a) - numOf(b)) * 100) / 100 : numOf(a));
const TOL_AFTER = /(\d+(?:[.,]\d+)?)(\s*(?:kVA|kW)\b)?\s*(?:±|\+\s*\/\s*-)\s*(\d+(?:[.,]\d+)?)(\s*%)?/gi;
// `lowest` handles only the tolerance right after the number, not a percent; the rest is applied to the prime already chosen (primeTol), so
// that a lowered figure does not change which statements agree (12.5 ± 0.5 of the genset, 15 of its alternator).
const lowest = (t) => String(t || "").replace(/(\d+(?:[.,]\d+)?)\s*(?:±|\+\s*\/\s*-)\s*(\d+(?:[.,]\d+)?)(?![\d.,]*\s*%)/g, (_, a, b) => String(lowOf(a, b, false)));
const primeTol = (p, text) => {
  if (!p) return p;
  const unit = p.kVA != null ? "kVA" : "kW";
  for (const x of String(text).matchAll(TOL_AFTER)) {
    if (!x[2] || x[2].trim().toLowerCase() !== unit.toLowerCase() || Math.abs(numOf(x[1]) - p[unit]) > 1e-9) continue;
    // The text doubts its own "±" ("20 kVA ± 1% (văn bản ghi "+ 1%")", IB2300296794): not lowered.
    if (/^\s*\([^)\n;]{0,30}["“']\s*\+\s*\d/.test(String(text).slice(x.index + x[0].length, x.index + x[0].length + 45))) return p;
    const before = text.slice(Math.max(0, x.index - 80), x.index), clause = before.slice(Math.max(before.lastIndexOf("\n"), before.lastIndexOf(";")) + 1);
    if (/li[êe]n\s*t[ụu]c|c[ơo]\s*b[ảa]n|prime|continuous/i.test(clause) && !/đầu\s*phát|d[ựu]\s*ph[òo]ng|standby/i.test(clause)) { const out = { ...p, [unit]: lowOf(x[1], x[3], !!x[4]) }; return out; }
  }
  return p;
};
// A tolerance written right after a displacement ("≤ 1,3 lít ± 5%", "(± 0,1)"): the limit moves by it (`sign` +1 for a most, -1 for a least).
const tolAt = (cell, end) => { const t = cell.slice(end, end + 24).match(/^\s*\(?\s*(?:±|\+\s*\/\s*-|\+-)\s*(\d{1,2}(?:[.,]\d+)?)\s*(%)?/); return t ? { n: Number(t[1].replace(",", ".")), pct: !!t[2] } : null; };
const withTol = (v, t, sign) => (!t ? v : Math.round((t.pct ? v * (1 + (sign * t.n) / 100) : t.n < v * 0.2 ? v + sign * t.n : v) * 1000) / 1000);
// The genset's figure, not a transformer's or a UPS's in the same text (web/bidprice.js capPick, 2026-11-04 regression);
// a text whose every figure is another device's gives none.
// Whether the HSMT writes this size as a STANDBY figure (Khoa 21/11/2026: a size with no rating written is the prime). Only
// the words that rate the figure: "Công suất dự phòng 100 kVA", "Standby ≥ 100 kVA", "100 kVA dự phòng". "Máy phát điện dự
// phòng 100 kVA", "nguồn dự phòng", "Standby generator" say what the set is for, not the rating.
const SB_BEFORE = /c[ôo]ng su[ấa]t[^\d]{0,20}(?:d[ựu] ph[òo]ng|stand-?by|stanby|\bESP\b)|(?:stand-?by|stanby|\bESP)(?:\s+power)?\)?\s*[:≥>=]*\s*$|(?<!m[áa]y |ph[áa]t |đi[ệe]n |di[eê]s[eê]l |ngu[ồo]n )d[ựu] ph[òo]ng\)?\s*[:≥>=]*\s*$/i;
const SB_AFTER = /^\s*\(?\s*(?:d[ựu] ph[òo]ng|stand-?by|stanby|ESP)\b/i, SB_PRIME = /li[êe]n t[ụu]c|prime|\bPRP\b|\bCOP\b|continuous|c[ơo] b[ảa]n/i;
export function standbySize(text, at, len) {
  const t = String(text || ""), before = t.slice(Math.max(0, at - 60), at).normalize("NFC").split(/[;\n]|,(?!\d)/).pop(), after = t.slice(at + len, at + len + 20).normalize("NFC");
  return SB_AFTER.test(after) || (SB_BEFORE.test(before) && !SB_PRIME.test(before));
}
export function capacity(texts) {
  for (const t of texts) {
    const s = noTolerance(t), m = BP.capPick(s, [...s.matchAll(new RegExp(CAP.source, "gi"))]);
    if (!m) continue;
    const u = m[2].toLowerCase().replace(/^e/, "");
    return { value: numOf(m[1]) * (u.startsWith("m") ? 1000 : 1), unit: u.endsWith("va") ? "kVA" : "kW", ...(standbySize(s, m.index, m[0].length) ? { rating: "standby" } : {}) };
  }
  return null;
}
// ---------- Gói nhiều cỡ máy (Khoa, 2026-11-04) ----------
// A tender of gensets of several sizes ("2 x 250 kVA và 1 x 500 kVA") gets Gợi ý cấu hình and Gợi ý giá đấu for each
// size. The sizes come from the analysis' generatorCapacity (its prompt writes "2 x 250 kVA"), else the tender's name.
// Each clause (split at ; , ( + and "và") gives its first figure; a clause naming a transformer, UPS or stabilizer gives
// none, and a clause of figures only goes with the one before it. Standby figures count only when no prime or unlabelled
// one is given, maximum ones only when nothing else is ("Prime ≥ 650kVA; Standby ≥ 700kVA" and "2000 kVA dự phòng (công
// suất tối đa 2250 kVA)" are one set). Figures within 12% of each other are one size (163 kVA and an unlabelled 180;
// 400 and 450 kVA are two; 250 kVA and 200 kW are one), and so is a kW figure within 15% of a kVA one ("12 kW / 12 kVA",
// a single-phase set). Quantity: "2 x 250 kVA", "02 máy 250 kVA", "(01 máy)", else null. Checked against the 1,556
// tenders of bidhist (2026-11-04): about 250 of several sizes, most of them read as the analysis wrote them.
const SIZE_SPLIT = /[;(\n]|,(?!\d)|\s(?:và|and|\+)\s/i, SIZE_FIG = /(\d{1,3}(?:\.\d{3})+(?!\d)|\d+(?:[.,]\d+)?)\s*(kVA|kW|MVA|MW)\b/i;
const SIZE_OTHER = /bi[ếe]n [áa]p|\bTBA\b|\bMBA\b|\bUPS\b|[ổo]n [áa]p|t[ụu] b[ùu]/i;
const SIZE_STANDBY = /d[ựu] ph[òo]ng|standby|stanby|emergency|\bESP\b/i, SIZE_MAX = /t[ốo]i [đd]a|c[ựu]c [đd][ạa]i|\bmax/i;
const SIZE_PRIME = /li[êe]n t[ụu]c|prime|\bPRP\b|continuous|c[ơo] b[ảa]n|định mức/i;
const SIZE_QTY_X = /(?:^|[^\d.,])(\d{1,3})\s*(?:x|×|\*)\s*$/i, SIZE_QTY_N = /(?:^|[^\d.,])(\d{1,3})\s*(?:máy|tổ máy|bộ|chiếc|cái|tổ)\b(?![\s\S]*\d\s*(?:máy|tổ máy|bộ|chiếc|cái|tổ)\b)/i;
// An engine's shaft power ("động cơ diesel 91 kW", "24hp, công suất >=15.2kw") and what the analysis says another text
// wrote ("tên gói ghi 2000 kVA", "mục giới thiệu ghi 12KVA") are not a size.
const SIZE_ENGINE = /đ[ộo]ng c[ơo]|engine|\bhp\b|tr[ụu]c khu[ỷy]u/i, SIZE_ELSEWHERE = /tên gói|tiêu đề|giới thiệu/i;
export const MAX_SIZES = 4;
const sizePrep = (raw) => noTolerance(String(raw || "").normalize("NFC")).replace(/m[áa]y ph[áa]t(?: đi[ệe]n)?(?: di[eê]s[eê]l)? d[ựu] ph[òo]ng|ngu[ồo]n(?: đi[ệe]n)? d[ựu] ph[òo]ng/gi, "máy phát")
  // "≥275/220 kVA/kW" and "10.0/11 kW (liên tục/tối đa)": the first figure with its own unit.
  .replace(/(\d[\d.,]*)\s*\/\s*(\d[\d.,]*)\s*(kVA|kW)\s*\/\s*(kVA|kW)\b/gi, "$1 $3 / $2 $4").replace(/(\d[\d.,]*)\s*\/\s*(\d[\d.,]*)\s*(kVA|kW)\b(?!\s*\/)/gi, "$1 $3 / $2 $3");
// What the HSMT text says each figure of a bare list is (sizes-co-ao, 24/11/2026). bidhist `config.kvas` ("1000 kVA, 1132 kVA,
// 906 kW, 1029 kVA, 823 kW") lost the words around each figure, so a standby / maximum figure ("Công suất dự phòng: 1132 kVA/906KW",
// "Công suất tối đa: ≥ 12 kVA", "≥ 13.2 kVA (MRQ); ≥ 13.7 kVA (RQ)" after "Công suất dự phòng:") and an engine's shaft power
// ("Động cơ diesel lai công suất 91 kW", "24hp, công suất >=15.2kw", "kWm") each became a size of its own. For every place the
// text writes the figure (same value, kVA or kW; MVA / MW as kVA / kW), its rating is (1) the rating word right after it
// ("275 kVA Standby (dự phòng) / 250 kVA Prime (liên tục)"), else (2) the rating words between the figure before it on the line
// and it, standby before prime before maximum ("Công suất liên tục tối đa: 2405 kVA" is prime, "dự phòng tối đa" standby), else
// (3) the nearest rating word before it on its line, else unlabelled. It is an engine's when the nearest of the engine words and
// the words naming the set ("máy phát", "đầu phát", "tổ máy") before it is an engine word, or the unit is kWm. A kW figure
// written next to a kVA one ("400,0 kVA / 160,0 kW", "26.4 kW / 34 kVA") is that set's other unit, not a size. A figure is a
// size like before when one place writes it unlabelled or prime; otherwise it takes the lowest rank of its places, and a kW
// figure with no place but an engine's or a pair's goes. A figure the text does not write stays as it was.
const CTX_FIG = /(\d{1,3}(?:\.\d{3})+(?!\d)|\d+(?:[.,]\d+)?)\s*(kVA|kWm|kW|MVA|MW|hp)\b/gi;
const CTX_RATING = new RegExp(`(${SIZE_PRIME.source}|d[àa]i h[ạa]n)|(${SIZE_STANDBY.source})|(${SIZE_MAX.source})`, "gi");
const CTX_RATING_AFTER = new RegExp(`^\\s*\\(?\\s*(?:(${SIZE_PRIME.source})|(${SIZE_STANDBY.source})|(${SIZE_MAX.source}))`, "i");
const CTX_ENGINE = /(đ[ộo]ng c[ơo]|\bengine\b|tr[ụu]c khu[ỷy]u|hp\b)|(m[áa]y ph[áa]t|đ[ầa]u ph[áa]t|t[ổo] m[áa]y|\bgenerator\b|\balternator\b|\bgen-?set\b)/gi;
const CTX_PAIR_BEFORE = /\d\s*kVA\s*[/(\-–]\s*[≥>]?\s*$/i, CTX_PAIR_AFTER = /^\s*[/(\-–]\s*[≥>]?\s*\d[\d.,]*\s*kVA\b/i;
const lastMatch = (re, s) => { let m = null; for (const x of s.matchAll(re)) m = x; return m; };
const rankOf = (m) => (m[2] ? 1 : m[1] ? 0 : 2);
function figureContext(text) {
  const out = [];
  for (const line of sizePrep(text).split("\n")) {
    let prev = 0;
    for (const m of line.matchAll(CTX_FIG)) {
      const u = m[2].toLowerCase(), v = numOf(m[1]), before = line.slice(0, m.index), after = line.slice(m.index + m[0].length);
      const since = line.slice(prev, m.index);
      prev = m.index + m[0].length;
      if (u === "hp") continue;
      const a = after.match(CTX_RATING_AFTER), seg = [...since.matchAll(CTX_RATING)], r = lastMatch(CTX_RATING, before), e = lastMatch(CTX_ENGINE, before);
      const rank = a ? rankOf(a) : seg.length ? (seg.some((x) => x[2]) ? 1 : seg.some((x) => x[1]) ? 0 : 2) : r ? rankOf(r) : 0;
      const kw = u !== "kva" && u !== "mva";
      out.push({ kw, v: u.startsWith("m") ? v * 1000 : v, rank, engine: u === "kwm" || !!(e && e[1]), pair: kw && (CTX_PAIR_BEFORE.test(before) || CTX_PAIR_AFTER.test(after)) });
    }
  }
  return out;
}
export function sizesOf(texts, name = "", context = "") {
  const ctx = context ? figureContext(context) : null;
  for (const raw of texts) {
    const t = sizePrep(raw);
    const figs = [];
    let other = false, rank = 0, closed = true;
    for (const clause of t.split(SIZE_SPLIT)) {
      // A clause of figures only ("Dự phòng: 550 kVA; 450 kVA") goes with the one before it, unless that one closed a
      // bracket or this one starts a new item ("…dự phòng ≥ 693KVA) + 1 x 800 kVA", "; 41 x 100 kVA").
      const m = clause.match(SIZE_FIG), words = /[a-zà-ỹ]{2}/i.test(clause.replace(new RegExp(SIZE_FIG.source, "gi"), ""));
      if (words || closed || /^\W*\d{1,3}\s*[x×]/i.test(clause)) { other = SIZE_OTHER.test(clause); rank = SIZE_PRIME.test(clause) ? 0 : SIZE_STANDBY.test(clause) ? 1 : SIZE_MAX.test(clause) ? 2 : 0; }
      closed = /\)\s*$/.test(clause);
      if (!m || other || (m[2].toLowerCase() === "kw" && SIZE_ENGINE.test(clause)) || SIZE_ELSEWHERE.test(clause)) continue;
      const u = m[2].toLowerCase(), v = numOf(m[1]), kva = u === "kw" ? v / 0.8 : u === "mva" ? v * 1000 : u === "mw" ? v * 1250 : v;
      if (!(kva >= 1)) continue;
      let figRank = rank;
      if (ctx && !words) {
        const kw = u === "kw" || u === "mw", val = u.startsWith("m") ? v * 1000 : v, at = ctx.filter((p) => p.kw === kw && Math.abs(p.v - val) < 1e-9);
        const plain = at.filter((p) => !p.engine && !p.pair);
        if (at.length && !plain.length && kw) continue;
        if (plain.length) figRank = Math.min(...plain.map((p) => p.rank));
      }
      // "Tổng 97 máy: 27 x 15 kVA": 27, not the total.
      const before = clause.slice(0, m.index), q = before.match(SIZE_QTY_X) || before.match(SIZE_QTY_N) || clause.slice(m.index + m[0].length).match(/^\D{0,6}(\d{1,3})\s*(?:máy|tổ máy|bộ|chiếc|cái)\b/i);
      const qty = q && !/tổng\W*$/i.test(before.slice(0, q.index + q[0].indexOf(q[1]))) ? Number(q[1]) : null;
      figs.push({ kva, v, cap: { value: v, unit: u === "kva" ? "kVA" : u === "kw" ? "kW" : u === "mva" ? "MVA" : "MW", ...(standbySize(clause, m.index, m[0].length) ? { rating: "standby" } : {}) }, qty, rank: figRank, quote: clause.trim() });
    }
    const best = Math.min(...figs.map((f) => f.rank));
    let use = figs.filter((f) => f.rank === best);
    use = use.filter((f) => f.cap.unit !== "kW" || !use.some((g) => g.cap.unit === "kVA" && Math.abs(g.v - f.v) <= g.v * 0.15));
    if (!use.length) continue;
    const groups = [];
    for (const f of [...use].sort((a, b) => a.kva - b.kva)) {
      const g = groups.at(-1);
      // Two figures each with its own quantity and another value are two sizes, not two ratings of one ("2 x 100 kVA;
      // 3 x 110 kVA": Codex R231).
      if (g && f.kva <= g[0].kva * 1.12 && !(f.qty && g.some((x) => x.qty && x.v !== f.v))) g.push(f); else groups.push([f]);
    }
    // A size in kVA as written (the catalog's unit); MVA / MW as kVA / kW.
    let sizes = groups.map((g) => {
      const f = g.find((x) => x.cap.unit === "kVA" || x.cap.unit === "MVA") || g[0], big = f.cap.unit.startsWith("M");
      const cap = big ? { value: f.cap.value * 1000, unit: f.cap.unit === "MVA" ? "kVA" : "kW", ...(f.cap.rating ? { rating: f.cap.rating } : {}) } : f.cap;
      return { cap, kva: Math.round(g[0].kva * 100) / 100, qty: Math.max(0, ...g.map((x) => x.qty || 0)) || null, label: `${cfgNumOf(cap.value)} ${cap.unit}`, quote: g[0].quote.slice(0, 200) };
    });
    // Another rating of the same set: "4 x 4000 kVA ... liên tục ≥ 3250kVA" (a size with no quantity up to 30% below one
    // with a quantity), "Mua sắm 01 Máy phát điện 400KVA" read as 320 and 400 kVA (two sizes within 30%, neither with a
    // quantity, one the single power the name gives).
    const near = (a, b) => Math.max(a.kva, b.kva) <= Math.min(a.kva, b.kva) * 1.3;
    if (sizes.some((s) => s.qty)) sizes = sizes.filter((s) => s.qty || !sizes.some((o) => o.qty && o.kva > s.kva && near(o, s)));
    const nameK = (String(name || "").match(/\d[\d.,]*\s*(?:kva|kw)\b/gi) || []).length === 1 ? BP.kvaOf(name) : null, named = nameK && sizes.find((s) => !s.qty && Math.abs(s.kva - nameK) <= nameK * 0.05);
    if (named) sizes = sizes.filter((s) => s === named || s.qty || !near(s, named));
    return sizes;
  }
  return [];
}
const cfgNumOf = (v) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
export const sizeText = (s) => `${s.qty ? `${s.qty} x ` : ""}${s.label}`;
// Two parts of one size (partSizesOf) are two runs.
const sameSize = (a, b) => a?.cap && b?.cap && a.cap.unit === b.cap.unit && Math.abs(a.cap.value - b.cap.value) < 1e-6 && (a.part || "") === (b.part || "");
// The sizes of a tender: from its analysis, else its name.
// read: doc (tests pass a fake).
export async function sizesFor(key, bidName, read = doc) {
  const a = (await read("analysis", key).catch(() => null))?.result;
  const name = bidName || a?.keyInfo?.bidName || "";
  return sizesOf([a?.keyInfo?.generatorCapacity, name], name);
}
// The technical part of the HSMT. 2026-11-04 regression over the 33 whole HSMT on the web: 10 had no "Chương V. Yêu
// cầu" (the technical chapter is III in older E-HSMT, "Chương IV. Yêu cầu về phạm vi cung cấp" in an HSYC, OCR writes
// "YÊU CÂU VE KỸ THUẬT"), and the first match was often the table of contents. Now: every chapter or part heading
// whose title is technical, read without diacritics (one letter for one, so places stay), each up to the next heading
// of its kind; the longest wins (a contents line is a few characters). With no such chapter, the 250,000 characters
// around the most genset figures (an HSMT of 777,000 characters with no chapters had them past the first 250,000).
const MAX_TP = 250000;
const foldSame = (s) => s.replace(/[^\x00-\x7f]/g, (c) => (c === "đ" ? "d" : c === "Đ" ? "D" : c.normalize("NFD")[0]));
// A heading has a mark after its number ("Chương III. ", "PHẦN 2 - ") or nothing: "Chương IV, Chủ đầu tư…" and "Chương V
// cho nhà thầu…" are sentences. Its title may run on in a flattened line.
// A file's own marker ("--- Chương V. Yêu cầu kỹ thuật\Bản vẽ\BV-01.pdf ---", Publish-GenBidHsmt.ps1) is not one.
const HEADING = /^(?!\s*---)[ \t>*-]*(ch(?:uo|u)ng|phan)[ \t]+([ivx]+|\d+)\b[ \t]*(?:[.:\-–—][ \t]*(.{0,120})|$)/gim;
const TECH_TITLE = /yeu\s*ca?u\s*(ve\s*)?(ky\s*thuat|pham\s*vi|ke\s*hoach)|pham\s*vi\s*cung\s*cap|thong\s*so\s*ky\s*thuat|chi\s*dan\s*ky\s*thuat|dac\s*tinh\s*ky\s*thuat|tieu\s*chuan\s*ky\s*thuat|dieu\s*khoan\s*tham\s*chieu/i;
const SPEC_HIT = /kva|xi\s?lanh|xy\s?lanh|dau\s*phat|cong\s*suat\s*(lien\s*tuc|du\s*phong)|prime|standby/gi;
// The `max` (MAX_TP) characters of text[from, to) with the most SPEC_HIT figures (f: foldSame(text)), whole lines only.
function densest(text, f, from, to, max = MAX_TP) {
  const hits = [...f.slice(from, to).matchAll(SPEC_HIT)].map((m) => from + m.index);
  let start = from, most = -1;
  for (let i = 0, j = 0; i < hits.length; i++) {
    while (hits[i] - hits[j] > max * 0.9) j++;
    if (i - j + 1 > most) { most = i - j + 1; start = hits[j]; }
  }
  // A little before the first figure (its heading), not past the chapter's end, then back to a line start.
  start = Math.max(from, Math.min(start - max * 0.05, to - max));
  // Forward to the next line start, so the window still reaches the chapter's end when it was placed there.
  if (start > from) { const nl = text.indexOf("\n", start - 1); start = nl < 0 || nl + 1 >= to ? from : nl + 1; }
  const win = (s) => { let e = Math.min(to, s + max); if (e < to) { const nl = text.lastIndexOf("\n", e - 1); if (nl > s) e = nl + 1; } return [s, e]; };
  const count = ([s, e]) => hits.filter((h) => h >= s && h < e).length;
  // Never fewer figures than the chapter's first `max` characters (what was kept before).
  const a = win(start), b = win(from), [s, e] = count(a) > count(b) ? a : b;
  return text.slice(s, e);
}
// A text cut to at most `max` characters for an agent (cut guard, điều phối 2026-11-12): the window with the most
// technical figures (densest), whole lines, never fewer figures than its first `max` characters. Returns the window,
// the lines left out (1-based ranges of `text`), the figures in them and a line for the agent; a text that fits comes
// back whole with no note.
export function fitPart(text, max) {
  text = String(text ?? "");
  if (text.length <= max) return { text, dropped: [], hits: 0, lines: lineNo(text, text.length), note: "" };
  const f = foldSame(text), kept = densest(text, f, 0, text.length, max), at = text.indexOf(kept);
  const end = (s) => (s.endsWith("\n") ? 1 : 0);
  const all = lineNo(text, text.length - end(text)), a = lineNo(text, at), b = lineNo(text, at + kept.length - end(kept));
  const dropped = [...(a > 1 ? [[1, a - 1]] : []), ...(b < all ? [[b + 1, all]] : [])];
  const hits = (f.slice(0, at).match(SPEC_HIT) || []).length + (f.slice(at + kept.length).match(SPEC_HIT) || []).length;
  return { text: kept, dropped, hits, lines: all,
    note: `(đã lược: dòng ${dropped.map(([x, y]) => (x === y ? `${x}` : `${x}–${y}`)).join(", ")} / ${all} của phần này — giữ ${kept.length.toLocaleString("vi-VN")} ký tự liền nhau có nhiều thông số nhất; phần lược có ${hits} chỗ thông số)` };
}
// The line (1-based) of character `pos` of `text`.
const lineNo = (text, pos) => { let n = 1; for (let i = text.indexOf("\n"); i >= 0 && i < pos; i = text.indexOf("\n", i + 1)) n++; return n; };
// Whether the last technicalPart kept only a window of a longer text (hsmtGaps reads it right after the call).
export let tpCut = false;
export function technicalPart(text) {
  text = String(text ?? "").normalize("NFC");
  tpCut = false;
  const f = foldSame(text), heads = [...f.matchAll(HEADING)].map((m) => {
    // "Chương IV." alone is a wrapped sentence ("…theo mẫu tại" / "Chương IV.") unless the next line is a title in capitals.
    const after = f.slice(m.index + m[0].length).match(/^\s*\n\s*([^\n]{3,80})/)?.[1] || "", caps = after.replace(/[^a-z]/gi, "");
    const titled = /[a-z]{3}/i.test(m[3] || "") || (caps.length >= 3 && caps === caps.toUpperCase());
    return { at: m.index, kind: m[1].toLowerCase().startsWith("p") ? "p" : "c", n: m[2].toLowerCase(), title: m[3] || "", titled };
  });
  let best = null;
  heads.forEach((h, i) => {
    if (!TECH_TITLE.test(h.title)) return;
    // Up to the next heading of the same kind with another number ("Chương III" ... "Chương IV").
    const next = heads.slice(i + 1).find((x) => x.kind === h.kind && x.n !== h.n && x.titled);
    const end = next ? next.at : text.length, len = end - h.at;
    if (!best || len > best.len) best = { at: h.at, end, len };
  });
  // A technical chapter longer than MAX_TP (IB2600341462, 871,549 characters: its first 250,000 held 3 figures, the
  // rest 108): the window of the chapter with the most figures, from a line start to a line end (điều phối 2026-11-12).
  if (best && best.len > MAX_TP) { tpCut = true; return densest(text, f, best.at, best.end); }
  if (best && best.len >= 1500) return text.slice(best.at, best.end);
  if (text.length <= MAX_TP) return text;
  const hits = [...f.matchAll(SPEC_HIT)].map((m) => m.index);
  tpCut = true;
  if (!hits.length) return text.slice(0, MAX_TP);
  let from = 0, most = 0;
  for (let i = 0, j = 0; i < hits.length; i++) { while (hits[j] < hits[i] - MAX_TP * 0.9) j++; if (i - j + 1 > most) { most = i - j + 1; from = hits[j]; } }
  const start = Math.max(0, Math.min(from - MAX_TP * 0.05, text.length - MAX_TP));
  return text.slice(start, start + MAX_TP);
}
// ---------- Thông số theo model (Khoa, 2026-11-02) ----------
// An engine's own figures (cylinders, displacement, bore, governor, emission...) and an alternator's (insulation, IP,
// AVR...) are the same in every genset built with that model, so a figure any supplier's row or datasheet gives for
// the model may be quoted for it (a check's factSrc). Genset figures (fuel, size, tank, noise) stay with their own row.
// From a row table each fact is the row (with its header and title); from a label table (one model per page, a
// datasheet) the line that gives it, only when that table names a single model of that part.
// A China emission level written three ways ("国二", "国Ⅱ", "China II") is one word list.
const ROMAN = { 一: "i", 二: "ii", 三: "iii", 四: "iv", 五: "v", Ⅰ: "i", Ⅱ: "ii", Ⅲ: "iii", Ⅳ: "iv", Ⅴ: "v" };
const levelOf = (v) => String(v ?? "").replace(/国\s*([一二三四五ⅠⅡⅢⅣⅤ])/g, (_, d) => ` china ${ROMAN[d]} `).replace(/[ⅠⅡⅢⅣⅤ]/g, (d) => ` ${ROMAN[d]} `).replace(/国\s*(?=(i{1,3}|iv|v)\b)/gi, " china ");
// Words every level shares ("China II" / "China III", "Stage IIIA" / "Stage V") say nothing about which one it is.
const GENERIC = new Set(["china", "stage", "tier", "euro", "epa", "emission", "standard", "level", "class"]);
const sigOf = (v) => { const n = numbersIn(v); return n.length ? { nums: n } : { words: norm(levelOf(v)).split(/[^a-z0-9一-鿿]+/).filter((w) => (w.length > 1 || w === "v" || w === "i") && !GENERIC.has(w)).map((w) => w.slice(0, 6)) }; };
// Two values of one figure disagree when they share no number (or, for words, no word): "6" / "6L" / "In-line 6" agree,
// "14" / "10.8" do not.
// Two numbers within 3% are one figure rounded two ways (37.8 / 38 L, 135 / 136 L of oil), not a disagreement.
const near = (v, w) => Math.abs(v - w) <= Math.max(Math.abs(v), Math.abs(w)) * 0.03;
// An insulation class written alone ("H", "CLASS H", "cấp H", "loại F"): the letter is the value; `sigOf` keeps no word
// of one letter, so "H" and "H" used to disagree (điều phối 2026-11-11, cfg-r4). Only a value that is that and nothing else.
const classOf = (v) => (String(v ?? "").trim().match(/^(?:(?:class|c[ấa]p|lo[ạa]i)\s*)?([BFHC])\.?$/i) || [])[1]?.toUpperCase() || null;
// A ratio "x:1" (compression): the figure x itself, no rounding allowance — 16.8:1 and 17.3:1 differ, 17:1 and 17.0:1 do
// not (the shared "1" made them agree). A bare figure against a ratio is read as that ratio's x.
const ratioOf = (v) => { const m = String(v ?? "").trim().replace(/(\d),(\d)/g, "$1.$2").match(/^(\d{1,2}(?:\.\d+)?)\s*(:\s*1)?$/); return m ? { x: Number(m[1]), ratio: !!m[2] } : null; };
const disagree = (a, b) => {
  const ca = classOf(a), cb = classOf(b);
  if (ca && cb) return ca !== cb;
  const ra = ratioOf(a), rb = ratioOf(b);
  if (ra && rb && (ra.ratio || rb.ratio)) return ra.x !== rb.x;
  // Bore × stroke "140x152" ↔ "140x190": a pair is compared as a pair, not by one shared figure (Codex R233).
  const pair = (s) => { const m = String(s).match(/(\d+(?:[.,]\d+)?)\s*(?:mm)?\s*[x×*]\s*(\d+(?:[.,]\d+)?)/i); return m ? [Number(m[1].replace(",", ".")), Number(m[2].replace(",", "."))] : null; };
  const pa = pair(a), pb = pair(b);
  if (pa && pb) return !(near(pa[0], pb[0]) && near(pa[1], pb[1]));
  const x = sigOf(a), y = sigOf(b); if (x.nums && y.nums) return !x.nums.some((v) => y.nums.some((w) => near(v, w))); if (x.words && y.words) return !x.words.some((w) => y.words.includes(w)); return false; };
// Engine figures that depend on the genset they are in, so they stay with their own row: the output (prime / standby,
// 50 / 60 Hz), the speed (1500 / 1800 rpm) and the coolant volume (the radiator is the genset's).
const ROW_ONLY = new Set(["engPower", "speed", "coolant"]);
// Except an engine output whose source names its rating ("Engine Prime Power (kW) = 441", "Prime power / Speed (KW/RPM) =
// 284/1500", a maker's "Engine Prime Power (PRP)"): that is the engine model's (2026-11-10, kiểm tra cân bằng công suất).
// Kept under keys of their own, one per rating, so a prime and a standby figure are not two sources that disagree; two
// sources of one rating more than 3% apart are (factConflicts, comboChecks).
export const RATED_KEY = { prime: "engPrime", standby: "engStandby" };
const RATED_VI = { engPrime: "Công suất động cơ (prime)", engStandby: "Công suất động cơ (standby)" };
// Which figures are the engine's (điều phối 2026-11-10, after fdk-energy "Prime power / Speed = 144kw/1500" on a set of
// 144 kWe prime turned out to be the set's kWe): a figure of the engine's maker (role engine_maker); from a genset
// maker / assembler only a label that names the engine ("Engine Prime Power (kW)", 发动机…), and only when it is above
// the set's own kWe of that rating on that row (an engine giving no more than the set it drives is not its output).
// An engine maker's figure is dropped too when it is not above the set's kWe beside it.
const ENGINE_WORD = /engine|đ[ộo]ng\s*c[ơo]|发动机|柴油机/i;
export function ratedFacts(label, value, { maker = false, setPower = null } = {}) {
  const p = ratedPower(label, value);
  if (!p) return [];
  return ["prime", "standby"].filter((r) => p[r] != null).filter((r) => {
    const kWe = setPower?.[r]?.kW;
    if (kWe != null && p[r] <= kWe) return false;
    return maker || (ENGINE_WORD.test(String(label)) && kWe != null);
  }).map((r) => ({ key: RATED_KEY[r], label: String(label), value: String(value), kW: p[r], rpm: p.rpm || null, maker: !!maker }));
}
// A maker's datasheet that names its model only in the title (maker-datasheets.mjs: "Datasheet: UCI274F - Winding
// 311") gives that model's figures too, when the title names exactly one model of the catalog of the maker's part.
const MAKER_PART = { engine_maker: "engine", alternator_maker: "alternator" };
// A controller's datasheet (role controller_maker, maker-datasheets.mjs) is a list of functions and specifications,
// often of two models at once (Deep Sea: "DSE7310 MKII Auto Start & DSE7320 MKII"). Each line is a fact (key "ctl")
// of the models of its section (Khoa, 2026-11-02): a line that begins with some of the sheet's models ("DSE7320 MKII
// Automatic Mains (Utility) Failure (AMF) Controller Key Features") opens a section of those models; one naming all of
// them, "Common ..." or "Specifications" goes back to all; a line naming some models inside it ("| Number | DSE7310
// MKII: 1", "DSE7320 MKII: 2") is of those models only, without opening a section.
// SmartGen lists a series as "HGM6110N/6120N/6110NC": each code after a slash is a model of its own.
const ctlNames = (line) => {
  const out = CAT.controllersIn(line).filter((c) => c.model).map((c) => ({ key: CAT.keyOf(c.model), model: c.model }));
  for (const m of String(line).matchAll(/\bHGM\s?(\d{4}[A-Z]{0,4})((?:\s?\/\s?\d{4}[A-Z]{0,4})+)/gi)) for (const c of [m[1], ...m[2].split("/")].map((x) => x.trim()).filter(Boolean)) out.push({ key: CAT.keyOf(`HGM${c}`), model: `HGM${c.toUpperCase()}` });
  // Deep Sea writes two models of one sheet as "DSE6010/20 MKII" (DSE6010 MKII and DSE6020 MKII).
  for (const m of String(line).matchAll(/\bDSE\s?(\d{2})(\d{2})((?:\s?\/\s?\d{2}(?!\d))+)(\s*MK\s?I{2,3})?/gi)) {
    const gen = m[4] ? ` ${m[4].trim().replace(/\s+/g, "").toUpperCase()}` : "";
    for (const c of [m[2], ...m[3].split("/").map((x) => x.trim()).filter(Boolean)]) out.push({ key: CAT.keyOf(`DSE${m[1]}${c}${gen}`), model: `DSE${m[1]}${c}${gen}` });
  }
  // Woodward writes two models of one sheet as "easYgen-3100XT/3200XT-P1(-LT)" or "easYgen-1700/-1800" (ctl-sheet-facts, Khoa
  // 07/12/2026): CAT.controllersIn reads only the first, so EASYGEN3200 got one line of its own sheet.
  for (const m of String(line).matchAll(/\beasy\s?gen[\s-]?\d{3,4}[A-Z]*((?:\s?\/\s?-?\d{3,4}[A-Z]*)+)/gi)) for (const d of m[1].match(/\d{3,4}/g)) out.push({ key: CAT.keyOf(`easYgen-${d}`), model: `easYgen-${d}` });
  return out;
};
const ctlKeys = (line) => [...new Set(ctlNames(line).map((x) => x.key))];
// "HGM6100N SERIES" names the series of a SmartGen manual, i.e. every model of the sheet, not a model of its own.
const isSeries = (k) => /^HGM\d{2}00/.test(k);
// Each fact carries `row`, the index in t.rows of the line it gives (R276): a line repeated under another model's heading is
// the same text at another row, so the text alone does not say which copy (and which section) the fact is of.
export function controllerSheetFacts(s, t) {
  const all = new Set([t.title, ...t.rows].flatMap(ctlKeys)), out = [], nameOf = new Map();
  for (const x of [t.title, ...t.rows].flatMap(ctlNames)) if (!nameOf.has(x.key)) nameOf.set(x.key, x.model);
  // A code cut from its generation by a line break ("& | DSE7320" then "| MKII | Auto") is that generation's model.
  const gen = (k) => { const g = [...all].filter((x) => x !== k && new RegExp(`^${k}MK(II|III)$`).test(x)); return g.length === 1 ? g[0] : k; };
  // The sheet's own models are those of its title: a line of another model's datasheet that only mentions a controller
  // ("compatible with DSE7320") does not give that controller's facts.
  const sheet = new Set(ctlKeys(t.title).map(gen).filter((k) => !isSeries(k)));
  // "HGM6100CAN" (Khoa 24/11/2026) is the CAN branch of the series, not the whole series: a line naming it is of the CAN models
  // of the sheet only (HGM6110CAN / HGM6120CAN). "HGM6100N" / "HGM6100" series names stay of every model of the sheet.
  const seriesOf = (k) => (k === "HGM6100CAN" ? [...sheet].filter((m) => /CAN$/.test(m)) : [...sheet]);
  const keysOf = (line) => [...new Set(ctlKeys(line).map(gen).flatMap((k) => (isSeries(k) ? seriesOf(k) : [k])))].filter((k) => sheet.has(k));
  // A line that names controller codes of NONE of the sheet's models ("HGM6120: When mains is abnormal" in the HGM6110N
  // sheet, "Applicable only to the DKG-317 model" in DKG307's, "(Only available for HGM9520N)" in HGM9510N's) is not of
  // the models of the section before it (dong-dung-model 24/11/2026). A code that is the start of a sheet model's code
  // ("HGM6120" → HGM6120N / NC / CAN) or the other way ("HGM9320MPU" → HGM9320) is of those models; any other is of
  // no model of the sheet and the line is dropped (only that line: a short line after it goes on with the section as
  // before; carrying the drop through "goes on" lines swallowed 961 ordinary lines of HGM9310 / 9320). A family name (HGM6100N SERIES,
  // easYgen-1000 Series) says nothing foreign.
  const family = (k) => isSeries(k) || /^EASYGEN\d000$/.test(k);
  // Narrow exception (Khoa 24/11/2026): the DSE7570 sheet's two RS232 rows "| RS232 | DSE8610 MKII Com Port" / "... Communications"
  // name DSE8610 MKII only as the unit on the other end of the cable: the RS232 port is the DSE7570's own, so they stay.
  const ownPort = (line) => sheet.size === 1 && sheet.has("DSE7570") && /^\|\s*RS232\s*\|\s*DSE8610 MKII (Com Port|Communications)\s*$/.test(line.trim());
  const foreignOf = (line) => {
    if (keysOf(line).length || ownPort(line)) return null;
    const ks = [...new Set(ctlKeys(line).map(gen))].filter((k) => !family(k));
    if (!ks.length) return null;
    return [...sheet].filter((m) => ks.some((k) => m.startsWith(k) || k.startsWith(m)));
  };
  if (!sheet.size) return out;
  // A numbered heading of the manual ("4.3 AUTOMATIC START/STOP OPERATION", "| 5.1 | WARNINGS", "5.6.2 HGM9610 SWITCH CONTROL
  // PROCEDURES"): its level (number of parts of the number), 0 when the line is not one. Capitals only after the number, the
  // first a word of 2+ letters, so a table row ("| 42 | Mains Voltage L2", "| 60 | AIN8") or a value ("15 V - 333 V AC (L-N)")
  // is not one.
  const numHead = (bare) => {
    // "4.3AUTOMATIC START/STOP OPERATION" (HGM6100U manual): glued to the text only with a dotted number.
    const b = bare.replace(/\s*\|\s*/g, " ").trim(), m = b.match(/^(\d{1,2}(?:\.\d{1,2}){0,3})\.?\s+([A-Z]{2}[^a-z]*)$/) || b.match(/^(\d{1,2}(?:\.\d{1,2}){1,3})([A-Z]{2}[^a-z]*)$/);
    return m && (m[2].match(/[A-Z]/g) || []).length >= 4 ? m[1].split(".").length : 0;
  };
  // A section of some models ends (ctl-sheet-facts, Khoa 07/12/2026): before, "HGM9620)" (end of "(unavailable for HGM9620)"),
  // "HGM7110N, especially suitable …" or "HGM420 Panel Indicators" opened a section that ran to the end of the manual, so
  // HGM9610 / HGM7120N / HGM410 lost hundreds of their lines to the model named last. Now a numbered heading that names some
  // models of the sheet opens a section of those models down to the next numbered heading of the same or a higher level; a
  // section opened by an unnumbered heading ends at the next numbered heading. `level`: null = no section, 0 = unnumbered.
  let scope = [...sheet], prev = scope, last = "", level = null, item = null, lastOut = null, onlySec = null;
  // The sheet's title writes its models as one Deep Sea code "DSE6010/20 MKII" (see `caption` below).
  const joint = sheet.size > 1 && /\bDSE\s?\d{4}\s?\/\s?\d{2}(?!\d)/i.test(String(t.title || ""));
  // A key of the panel limited by a tail (bdk-don-1324, soát #1324 lần 2): "| Close | Control close" … "| (unavailable | for" +
  // "HGM9620)", "| Close | Press this key to control breaker close under manual mode." + "(only suit for HGM7110N)". The tail
  // is on its own line(s) after the key's row, so the rows of that key (from its "| Key | …" row to the line before the tail)
  // drop the models "unavailable for" names / keep only the models "only suit for" names. Its twin key right after it ("| Open
  // | Control open" after "Close": the same key and text with close ↔ open) that has no tail of its own takes the same limit:
  // the layout left one tail for the pair. The tail line itself stays as before. A row keeps its models when the limit would
  // leave it none.
  const TAIL = /\((unavailable|not available|only suit|only suitable|only available) for\s+([^()]+)\)\s*$/i;
  const flat = (x) => x.replace(/\s*\|\s*/g, " ").replace(/\s+/g, " ").trim();
  const swap = (x) => x.toLowerCase().replace(/\b(close|open)\b/g, (w) => (w === "close" ? "open" : "close"));
  let key = null, limited = null;
  const limit = (a, b, lim) => {
    const keep = (x) => (lim.only ? lim.models.includes(x.model) : !lim.models.includes(x.model));
    for (const ln of new Set(out.slice(a, b).map((x) => x.f.line))) {
      if (!out.slice(a, b).some((x) => x.f.line === ln && keep(x))) continue;
      for (let j = b - 1; j >= a; j--) if (out[j].f.line === ln && !keep(out[j])) { out.splice(j, 1); b--; if (lastOut && lastOut.from > j) lastOut.from--; }
    }
  };
  const endKey = () => { if (key?.twin && !key.tailed) limit(key.from, out.length, key.twin); key = null; };
  for (const [i, line] of t.rows.entries()) {
    const bare = line.replace(/^[|\s]+/, "");
    const keyRow = /^\|\s*[A-Z][^|]{0,30}?\s*\|\s*\S/.test(line);
    // The key's rows go on while a line begins in lower case or "(" ("| breaker | in", "| (unavailable | for") or closes the tail.
    if (key && (keyRow || !(/^[a-z(]/.test(bare) || TAIL.test(`${key.text} ${flat(bare)}`)))) endKey();
    let names = keysOf(line);
    // "HGM6120N/6120NC/6120CAN: Based on HGM6110N/..., it adds ..." and "DSE7320 MKII: 2" are of the models before the colon.
    const head = bare.match(/^([^:]{2,60}):/);
    if (head && keysOf(head[1]).length) names = keysOf(head[1]);
    else if (!names.length) {
      const f = foreignOf(head ? head[1] : line) ?? (head ? foreignOf(line) : null);
      if (f) {
        if (!f.length) continue;
        // Of those models only: the line neither opens a section nor goes back to all.
        for (const k of f) out.push({ model: k, f: { key: "ctl", label: "", value: line, supplierId: s.id, n: t.n, line, row: i, text: line, sheetModel: nameOf.get(k) || k } });
        prev = f; last = bare; lastOut = null;
        continue;
      }
    }
    // A model LABEL cell (dse-hai-cot, Khoa 07/12/2026: "tờ DSE hai cột"): a cell that is only some (not all) models of the
    // sheet, in brackets or with "only" ("DSE6020 MKII", "(DSE6020 MKII)", "(DSE6020 MKII only)", "DSE7220 ONLY"), or such a
    // line alone ("DSE4610"). In the DSEGenset two-model sheets (DSE6010/20 MKII, DSE4610/20, DSE7210/20) it is a picture
    // caption or a box label of the left column, glued by the PDF to a line of the right column ("| DSE6020 MKII | MAXIMUM
    // OPERATING CURRENT", "| DSE6010 MKII | 40 mA at 12 V, 35 mA at 24 V", "| (DSE6020 MKII only) | • Fully configurable via
    // the fascia"): it labels its own cell only. It neither opens a section (before, "| DSE6010 MKII | 40 mA …" gave the whole
    // specification and Key Features column to DSE6010 MKII, its AMF twin lost them) nor limits the other cells: the line is
    // of the models the other cells name, none named = of the section as any line. The title cut over two lines ("| DSE6110
    // MKIII | Auto Start" + "| & | DSE6120") stays a heading.
    const cellsL = line.split("|").map((x) => x.trim()).filter(Boolean);
    const isLabel = (c) => {
      const ks = keysOf(c);
      if (!ks.length || ks.length >= sheet.size) return false;
      let r = c;
      for (const x of CAT.controllersIn(c)) r = r.split(x.text).join(" ");
      return !/[A-Za-z0-9]/.test(r.replace(/\bonly\b/gi, ""));
    };
    const cutTitle = /^&/.test(String(t.rows[i + 1] || "").replace(/^[|\s]+/, ""));
    // A line naming every model of the sheet ("| DSE7310 MKII Auto Start | & | DSE7320", the title cut over cells) is not one.
    // Only in a sheet whose title writes its models as ONE code ("DSE6010/20 MKII"): the sheet is about both together, a
    // section of one model is written in words ("(DSE6020 MKII only)", "MAINS (UTILITY) DSE4620 ONLY"). Elsewhere a model cell
    // is a heading ("| HGM410 | Panel Indicators", "| HGM6110UC | Typical" + "Application Diagram") or a column head
    // ("| easYgen-1600 | easYgen-1800" over the 1800's "USB" / "ETHERNET"), as before.
    const caption = joint && !head && !cutTitle && keysOf(line).length < sheet.size && cellsL.some(isLabel);
    if (caption) names = keysOf(cellsL.filter((c) => !isLabel(c)).join(" | "));
    // A heading in capitals that ends "<model> ONLY" ("MAINS (UTILITY) DSE4620 ONLY", "MAINS (UTILITY) DSE7220 ONLY"): its block
    // ("VOLTAGE RANGE", "15 V to 415 V AC (Ph to N)", "FREQUENCY RANGE", "3.5 Hz to 75 Hz") is of those models down to the next
    // heading in capitals ("OUTPUTS"); a "… RANGE" sub-heading of the block does not end it. Before, only the heading and the
    // short line after it were of the model, the mains (utility) ranges went to the model without mains.
    const capsHead = (x) => /[A-Z]{3,}/.test(x) && !/[a-z]/.test(x);
    // The heading that ends it ("OUTPUTS", "OUTPUT A (FUEL)") is short: it does not go on with the block's last line.
    if (onlySec && (capsHead(flat(bare)) && !/\bRANGE$/.test(flat(bare)) || names.length === sheet.size || numHead(bare))) { onlySec = null; prev = scope; last = "."; }
    if (!caption && sheet.size > 1 && names.length && names.length < sheet.size && capsHead(flat(bare)) && /\bONLY$/.test(flat(bare))) onlySec = names;
    // "HGM7120N: added Mains monitoring … based on" + "HGM7110N, especially suitable for single unit automation …": a line that
    // begins "MODEL," after a line of some models of the sheet that stops mid-sentence (on a lower-case word) goes on with that
    // sentence, so it is of that line's models. Otherwise "MODEL, …" starts that model's text as before ("HGM9610, used for
    // single automation …" after "3 PERFORMANCE AND CHARACTERISTICS"; Woodward's two columns "Best in class large liquid" +
    // "| easYgen-1800, advanced AMF controller …").
    const lead = CAT.controllersIn(bare)[0], atStart = !!lead && bare.indexOf(lead.text) === 0;
    const carried = atStart && !head && /^\s*,/.test(bare.slice(lead.text.length)) && /[a-z]$/.test(last) && prev.length < sheet.size;
    const lv = numHead(bare);
    if (lv && names.length && names.length < sheet.size) { scope = names; level = lv; }
    else if (lv && level !== null && (level === 0 || lv <= level)) { scope = [...sheet]; level = null; }
    if (names.length === sheet.size || /^(common\b|specifications$)/i.test(bare)) { scope = [...sheet]; level = null; }
    else if (!lv) {
      // A heading begins with the model ("DSE7320 MKII Automatic ... Key Features"), not with a value ("DSE7320 MKII: 2") nor
      // with the end of a sentence of the line before ("HGM9620)" of "(unavailable for HGM9620)", `carried`), nor is a sentence
      // about the series ("HGM6110N series controller can be applicable to (8~35) VDC …", the HGM6100N manual's slip).
      if (names.length && !head && !carried && atStart && !/^\s*(?:\)|series\b)/i.test(bare.slice(lead.text.length)) && bare.length <= 120) {
        // A title cut over two lines ("| DSE6110 MKIII | Auto Start" + "| & | DSE6120"): the heading is of the models of both.
        const nx = String(t.rows[i + 1] || "").replace(/^[|\s]+/, "");
        const all2 = /^&/.test(nx) ? [...new Set([...names, ...keysOf(nx)])] : names;
        if (all2.length === sheet.size) { scope = prev = [...sheet]; level = null; } else { scope = prev = all2; level = 0; }
        item = lastOut = null;
        continue;
      }
    }
    // A line that goes on with the sentence before it (it begins in lower case, or is a short piece after a line that
    // did not end the sentence: "... it | adds mains", "AC", "| monitoring ...") is of the same models as that line.
    // An item of a numbered list that names its models ("1) HGM420: when mains is abnormal …", "| 1. | HGM9620: When mains
    // power …", "| 1) | HGM6120UC, Auto Mode is active …") is of those models down to the next item or heading, whatever case
    // its lines begin with ("“Mains Abnormal Delay” and LCD …", "When mains abnormal delay is over …"): soát #1324 found 22
    // such lines of the AMF model given to the model without mains once the never-ending sections were closed.
    // A new item ("| c) | Start Delay countdown …" after "b) HGM7110N: …") does not go on with the line before, lower case or not.
    const marker = bare.replace(/\s*\|\s*/g, " ").trim().match(/^\(?(?:\d{1,2}|[a-z])[.)]\s+(.*)$/);
    const goesOn = !marker && (/^[a-z]/.test(bare) || (bare.length <= 15 && !/[.;:!?]$/.test(last)));
    if (marker || lv || names.length === sheet.size) item = null;
    if (marker && names.length && names.length < sheet.size) {
      const l2 = CAT.controllersIn(marker[1])[0];
      if (l2 && marker[1].indexOf(l2.text) === 0 && /^\s*[:,]/.test(marker[1].slice(l2.text.length))) item = names;
    }
    const own = carried ? prev : names.length ? names : onlySec ? onlySec : item ? item : goesOn ? prev : scope;
    // "NOTE: HGM9610 has no mains status screen." / "NOTE: HGM9610 has no this page." after "Status of genset, mains, and ATS." /
    // "★Mains, including as below,": the line before is not of that model.
    if (/^NOTE:/i.test(bare) && /\bhas no\b/i.test(bare) && names.length && names.length < sheet.size && lastOut) {
      for (let j = out.length - 1; j >= lastOut.from; j--) if (out[j].f.line === lastOut.line && names.includes(out[j].model)) out.splice(j, 1);
    }
    const from = out.length;
    for (const k of own) out.push({ model: k, f: { key: "ctl", label: "", value: line, supplierId: s.id, n: t.n, line, row: i, text: line, sheetModel: nameOf.get(k) || k } });
    prev = own; last = bare; lastOut = { from, line };
    if (keyRow) {
      const cells = line.split("|").map((x) => x.trim()).filter(Boolean);
      key = { from, name: cells[0], text: flat(bare), tailed: false, twin: null };
      // The twin: the line before closed the tail of a key whose name and text are this key's with close ↔ open.
      const desc = flat(cells.slice(1).join(" "));
      if (limited && limited.at === i - 1 && swap(limited.name) === key.name.toLowerCase() && desc.split(" ").length >= 2 && swap(limited.desc).startsWith(desc.toLowerCase())) key.twin = limited;
    } else if (key) key.text = `${key.text} ${flat(bare)}`;
    const tail = key && !keyRow ? key.text.match(TAIL) : null;
    if (tail) {
      const models = keysOf(tail[2]), only = /only/i.test(tail[1]);
      if (models.length && models.length < sheet.size) {
        const lim = { only, models };
        limit(key.from, from, lim);
        const text = key.text.slice(0, key.text.length - tail[0].length).trim();
        limited = { ...lim, at: i, name: key.name, desc: text.slice(key.name.length).trim() };
      }
      key.tailed = true;
    }
  }
  endKey();
  return out;
}
// A model of a frame: TAL-A46 + "C", LSA 44.3 + "S2" … "VL14" (the frame and its size and winding).
const FRAME_SUFFIX = /^([A-Z]{1,2}|[A-Z]{0,2}\d{1,2})$/;
// A Linz Electric alternator is written "PRO18S C/4": frame (PRO + size + length) and, after a space, winding letter / poles. The
// two words are ONE model code as the sheet writes it (Khoa/điều phối 24/11/2026, linz-noi-model): without this the "/" split
// leaves only the frame, so three sheets (A/4, B/4, C/4) all read "PRO18S". Only this exact shape is joined; any other title
// is split as before.
const LINZ_FRAME = /^PRO\d{2}[SML]$/i, LINZ_WINDING = /^[A-H]\/[24]$/i;
export const titleModelKeys = (title, partKeys) => {
  const words = String(title || "").split(/[\s:–—|,()]+/), out = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (LINZ_FRAME.test(w) && LINZ_WINDING.test(words[i + 1] || "")) { out.push(`${w} ${words[++i]}`); continue; }
    out.push(...(partKeys.has(CAT.keyOf(w)) ? [w] : w.split("/")));
  }
  return [...new Set(out.filter((w) => CAT.isCode(w)).map((w) => CAT.keyOf(w)))];
};
// Nhóm B (Khoa 23/11/2026): hằng số động cơ trên tờ của CHÍNH hãng, tiêu đề ghi đúng một model. Ô nhãn | giá trị, mỗi nhãn một
// giá trị trong bảng. Trang Perkins ghi một ô hai lần ("6 inline 6 inline") và hai đơn vị ("3.3 in 84 mm"): lấy đúng phần mm hãng
// ghi, không quy đổi. Đường kính cần cả dòng hành trình (khoá `bore` là cặp). Ô dung tích hai đơn vị ("69 in³ 1.1 l") KHÔNG lấy:
// số lít làm tròn một chữ số (1.1 của động cơ 1.131 L) thành phiếu chống số chính xác ở luật dung tích chặt.
export const undoubled = (v) => { const w = String(v || "").trim().split(/\s+/), h = w.length / 2; return w.length % 2 === 0 && w.slice(0, h).join(" ") === w.slice(h).join(" ") ? w.slice(0, h).join(" ") : w.join(" "); };
const MAKER_CONST = { cyl: (v) => v.match(/^(\d{1,2})\s+(?:vertical\s+)?(?:inline|in-line|vee)$/i)?.[1] || (/^\d{1,2}$/.test(v) ? v : null), disp: (v) => (/^[\d.]+\s*l$/i.test(v) ? v : null), compr: (v) => (/^\d+(\.\d+)?\s*:\s*1$/.test(v) ? v : null), asp: (v) => (CAT.SPEC.asp.ok.test(v) ? v : null) };
const sheetMm = (v) => v.match(/^[\d.]+\s*in\s+([\d.]+)\s*mm$/i)?.[1] || v.match(/^([\d.]+)\s*mm$/i)?.[1] || null;
export function makerConstCells(rows = []) {
  const got = new Map(), put = (key, x) => got.set(key, [...(got.get(key) || []), x]);
  for (const line of rows) {
    const c = CAT.cellsOf(line);
    if (c.length !== 2) continue;
    const v = undoubled(c[1]);
    // Nhãn ghi đơn vị ("| Bore mm | 159", "| Stroke mm | 190" của tờ Cummins QSK60-G6, brochure-nhieu-model 09/12/2026): số trơ
    // trong ô là mm vì chính nhãn ghi mm; ô ghi đơn vị khác thì sheetMm vẫn từ chối.
    const lab = String(c[0]).trim().match(/^(bore|stroke)(\s*\(?mm\)?)?$/i), mm = lab?.[2] && /^\d+(?:\.\d+)?$/.test(v) ? v : null;
    if (lab && /^bore$/i.test(lab[1])) { put("boreOnly", { label: c[0], value: mm || sheetMm(v), line }); continue; }
    if (lab && /^stroke$/i.test(lab[1])) { put("strokeOnly", { label: c[0], value: mm || sheetMm(v), line }); continue; }
    const key = CAT.specKey(c[0]), read = MAKER_CONST[key];
    if (read) put(key, { label: c[0], value: read(v), line });
  }
  const one = (k) => { const l = got.get(k) || []; return l.length && l.every((x) => x.value) && new Set(l.map((x) => x.value)).size === 1 ? l[0] : null; };
  const out = Object.keys(MAKER_CONST).map((key) => ({ key, x: one(key) })).filter((y) => y.x).map(({ key, x }) => ({ key, ...x }));
  const b = one("boreOnly"), st = one("strokeOnly");
  if (b && st) out.push({ key: "bore", label: "Bore × Stroke", value: `${b.value} × ${st.value}`, line: `${b.line} ${st.line}` });
  return out;
}
// NCC Gợi ý được dùng (Khoa 07/12/2026 duyệt đề xuất A của soát #1323): `status: "incomplete"` = bot KHÔNG dùng. CAT.build đã bỏ
// chúng (catalog.js addSupplier), nhưng modelFacts / candidates / check / tờ hãng đọc thẳng bản ghi: NCC đã ở trong bản chuẩn rồi bị
// ẩn trên web bằng cách đăng lại incomplete vẫn lọt fact (đường cũ, và bản chuẩn qua `inRun`). Lọc ở mọi hàm nhận danh sách NCC cho
// dữ liệu Gợi ý; giữ nguyên danh tính bản ghi (dấu `rememberStamp` của cổng bản chuẩn). NCC verified / partial / không ghi: y như cũ.
// Không có NCC incomplete → trả lại chính mảng (normRowsOf nhớ theo danh tính mảng; soát #1330: tạo mảng mới chậm ≈ 3 %).
// Vai NCC mà dòng không là ứng viên tổ máy của `candidates` (vai-other-bruno, Khoa 13/12/2026): `other` = bán sản phẩm khác (tháp đèn).
export const NOT_GENSET_ROLES = new Set(["other"]);
export const usableSuppliers = (list) => { const l = list || []; return l.some((s) => s?.status === "incomplete") ? l.filter((s) => s?.status !== "incomplete") : l; };
// Tờ đầu phát theo số pha (Khoa duyệt N2 soát #1361, 08/12/2026; s1l2-r1 09/12/2026; test `to-dau-phat-so-pha.test.mjs`): một mã
// đầu phát (S1L2-R1) có bản một pha (Wdg 05 / 705, stamford-avk-china n1085 "Single Phase Efficiency Curves") và bản ba pha. Số pha
// của NGUỒN (tờ hãng, tờ một tổ máy của NCC) = chữ nguồn tự ghi, mọi cách viết (`sourcePhases`): "Single Phase" / "Three-phase" / "3 Phase"
// / "1Ph" / 单相 / 三相, dòng nhãn "| Phase | Three", "| Number of phases | 3", "| 相数 | 3" (soát #1387 L1: fdk-energy n1078 "| Phase |
// Three" từng ra null); đúng MỘT số pha, không thì null (không ghi, ghi cả hai). "single phase sensing" (cảm biến AVR) không tính. Nguồn
// có dòng định mức `ratingsOf` thì mọi dòng phải cùng số pha đó. Không suy từ điện áp.
// Ngoại lệ tường minh `SOURCE_PHASE_SKIP` (số pha nguồn ghi mà Khoa đã bỏ): gfe-power n1038 "| Phase / Poles | 3-Phase / 4-Pole" của
// GFE55BSC, đầu phát S1L2-R1 là bản một pha (dropspec `altPhase`, Khoa duyệt N2 soát #1361 08/12/2026).
const SHEET_PHASE = new Map();
export const SOURCE_PHASE_SKIP = [{ supplierId: "gfe-power", n: 1038 }];
// Chữ tự do chỉ nhận dạng CHỮ (single / one / three phase, 单相 / 三相); dạng số ("1-phase", "3-phase") chỉ nhận ở ô giá trị của dòng nhãn
// pha, vì bảng ngắn mạch Leroy-Somer ghi loại sự cố "| L/L | 1-phase", "3-phase short-circuit", bảo vệ BĐK "3 phase voltage unbalance".
// Bỏ dòng về cảm biến AVR ("| Sensing | single-phase", "single phase sensing") và câu mẫu "All single-phase generator sets are rated at
// unity …" (gfe-power: trang nào cũng có, không nói về chính tổ máy).
const PH_SKIP = /sens(?:e|ing)\b|all\s+(?:single|three)[\s-]*phase\s+generator\s+sets\s+are\s+rated/i;
const PH_ONE = /(?<![\p{L}\d])(?:single|one)[\s_-]*phases?(?![\p{L}])|单相/iu, PH_THREE = /(?<![\p{L}\d])three[\s_-]*phases?(?![\p{L}])|三相/iu;
// Nhãn pha (soát #1387 lần 2 L2): bỏ ký tự đầu mục "•" ("| • Number of phase power | 3", sanq-power n1001 / n1069), "Phases/Poles"
// (aosif n1065 "| Phases/Poles | 03/04", số 0 đầu).
const PH_LABEL = /^(?:(?:no\.?|number)\s*of\s*)?phases?(?:\s*power)?(?:\s*\/\s*(?:poles?|connection|wires?))?\s*[:：]?$|^相数?$/i;
const PH_BULLET = /^[•·▪●*-]\s*/;
const PH_CONN = /^(?:connect(?:ion|ing)\s*(?:type|method)|wiring\s*(?:type|method)|winding\s*connection|supply\s*mode|output\s*type|phases?\s*(?:and|&)\s*wires?)\s*[:：]?$|接线方式/i;
// `free`: có xét chữ tự do không. Chỉ tờ hãng có dòng định mức đọc được (sheetPhaseOf) mới xét: trang NCC có chữ thanh bên / sản phẩm
// liên quan ("House Single Phase 10kVA Perkins Generator Set" trên trang hosem-power n111 của máy 403D-11G), mục tuỳ chọn
// ("single phase … available"), nên ở trang NCC chỉ dòng nhãn | giá trị của chính tổ máy là căn cứ.
export function sourcePhases(text, { free = true } = {}) {
  const seen = new Set();
  for (const line of String(text || "").split("\n")) {
    if (PH_SKIP.test(line)) continue;
    if (free && PH_ONE.test(line)) seen.add(1);
    if (free && PH_THREE.test(line)) seen.add(3);
    // Dòng nhãn | giá trị: "| Phase | Three", "| Number of phases | 3", "| 相数 | 3"; nhãn cách đấu / đầu ra mà giá trị mở bằng số pha
    // ("| Connection Type | 3 Phase and 12 Wires", "| 接线方式 | 三相四线", "| Output Type: | AC Three Phase").
    const c = line.split("|").map((x) => x.trim().replace(PH_BULLET, "")).filter((x, i, a) => !(x === "" && (i === 0 || i === a.length - 1)));
    // Ô trọn là cách đấu pha + dây, nhãn rơi sang dòng khác (shanhua: "| 三相四线 | 无刷自励磁"); ô trọn "Single phase" / "Three phase" của
    // dòng bảng (himoinsa: "| | Voltage | Frequency | Phase | … | 230 V (m) | 50 Hz | Single phase | S1L2.J1 | …"; menu lọc của trang là
    // dòng không có "|", không tính).
    if (c.length >= 2) for (const x of c) {
      if (/^三相[三四]线$|^(?:three|3)[\s-]*phases?[\s,]*(?:three|four|3|4)[\s-]*wires?$|^three[\s_-]*phases?$/i.test(x)) seen.add(3);
      else if (/^单相[二两]线$|^(?:single|one|1)[\s-]*phases?[\s,]*(?:two|2)[\s-]*wires?$|^single[\s_-]*phases?$/i.test(x)) seen.add(1);
    }
    for (let i = 0; i + 1 < c.length; i++) {
      const v = c[i + 1];
      if (PH_LABEL.test(c[i])) {
        // Ô ghi cả hai ("| Phase | Three phase / Single Phase", beidou-yangzhou n103) → cả hai (nguồn thành null).
        const three = /^(?:three|0?3)(?![\d.])|^三/i.test(v), one = /^(?:single|one|0?1)(?![\d.])|^单/i.test(v);
        if (three) seen.add(3);
        if (one) seen.add(1);
        if (three !== one && /single|单相/i.test(v) && /three|三相/i.test(v)) seen.add(three ? 1 : 3);
      } else if (PH_CONN.test(c[i])) {
        if (/^(?:ac\s+)?(?:three|3)[\s_-]*ph(?:ase)?s?(?![\p{L}])|^三相/iu.test(v)) seen.add(3);
        else if (/^(?:ac\s+)?(?:single|one|1)[\s_-]*ph(?:ase)?s?(?![\p{L}])|^单相/iu.test(v)) seen.add(1);
      }
    }
  }
  return seen;
}
const SOURCE_BOTH = new Map();
// Nguồn tự ghi CẢ HAI số pha (sourcePhases ra {1, 3}): tờ dải Leroy-Somer định mức "3 ph." + "1 ph.", kwise 1002 ("| Phases | 3" + "Single-phase
// operation …"), genlitec 1002 / 1003. Đặc tính khung của nguồn này dùng cho mọi tổ máy (Khoa chốt 09/12/2026).
export function sourceBothPhases(supplierId, n, dir = path.join(ROOT, "sources")) {
  sheetPhaseOf(supplierId, n, dir);
  return SOURCE_BOTH.get(`${dir}|${supplierId}|${n}`) === true;
}
// Số pha của một fact THD / ổn định điện áp (`SECTION_PHASE_KEYS`) ở nguồn ghi cả hai số pha (Khoa chốt 09/12/2026: "THD và điều chỉnh điện
// áp ghi cho cấu hình ba pha chỉ dùng cho tổ máy 3 pha"; soát #1387 lần 3 L2a / L2b): 3, kể cả khi đề mục trang không ghi pha (Leroy-Somer
// 1004 / 1010 / 1018, kwise 1002); dòng nằm dưới đề mục "Dedicated single-phase" (1015–1017, R121 ± 1 %) → "drop" (không dùng cho tổ
// máy nào, kể cả tổ máy 1 pha: Khoa chốt L2b 09/12/2026). Nguồn khác → null (theo số pha nguồn như mọi khoá).
export function configPhaseOf(supplierId, n, key, line, dir = path.join(ROOT, "sources")) {
  if (!SECTION_PHASE_KEYS.has(key) || !sourceBothPhases(supplierId, n, dir)) return null;
  return sectionPhaseOf(supplierId, n, line, dir) === 1 ? "drop" : 3;
}
export function sheetPhaseOf(supplierId, n, dir = path.join(ROOT, "sources")) {
  const k = `${dir}|${supplierId}|${n}`;
  if (SHEET_PHASE.has(k)) return SHEET_PHASE.get(k);
  const file = path.join(dir, String(supplierId), `${n}.md`);
  let ph = null;
  if (supplierId && n != null && fs.existsSync(file) && !SOURCE_PHASE_SKIP.some((x) => x.supplierId === supplierId && Number(x.n) === Number(n))) {
    const text = fs.readFileSync(file, "utf8"), rs = ratingsOf(text).filter((r) => r.part === "alternator");
    const seen = sourcePhases(text, { free: rs.length > 0 }), p = seen.size === 1 ? [...seen][0] : null;
    if (p && rs.every((r) => r.phase === p)) ph = p;
    // Ghi cả hai: chữ nguồn nêu cả hai, hoặc định mức có cả cột "3 ph." lẫn "1 ph." (Leroy-Somer 1004: "| Phase | 3 ph. | 1 ph. | …").
    const rph = new Set(rs.map((r) => r.phase));
    SOURCE_BOTH.set(k, seen.size === 2 || (rph.has(1) && rph.has(3)));
  }
  SHEET_PHASE.set(k, ph);
  return ph;
}
// Số pha theo ĐỀ MỤC trang của tờ dải ghi cả hai số pha (điều phối 09/12/2026 sau soát #1387 lần 2; tờ Leroy-Somer TAL / LSA in chung bản
// ba pha 6 / 12 dây và bản "dedicated single-phase"): dòng nằm dưới đề mục "TAL 040 - Three-phase 10 to 20 kVA …" là của bản ba pha, dưới
// "TAL 040 - Dedicated single-phase 10.5 to 16 kVA …" là của bản một pha; đề mục không ghi pha ("TAL-A46 - 180 to 410 kVA") → không rõ.
// Chỉ dùng cho khoá ghi theo cấu hình (`SECTION_PHASE_KEYS`: THD, ổn định điện áp — phần một pha có số riêng, R121 ± 1 %); đặc tính khung
// (cách điện, IP, quá tốc, kích từ) giữ dùng cho mọi tổ máy. Dòng có ở cả hai loại đề mục → null. Chú thích "between phases" của THD có ở cả
// phần một pha nên KHÔNG là căn cứ.
export const SECTION_PHASE_KEYS = new Set(["thd", "vreg"]);
const SECTION_HEAD = /^\|?\s*(?:TAL|LSA)\b[^\n]*?-\s*\|?\s*(?:(three[\s-]*phase)|(dedicated\s+single[\s-]*phase)|(\d))/i;
const SECTION_MAP = new Map();
const squashLine = (l) => String(l || "").replace(/\s+/g, " ").trim();
export function sectionPhaseOf(supplierId, n, line, dir = path.join(ROOT, "sources")) {
  const k = `${dir}|${supplierId}|${n}`;
  if (!SECTION_MAP.has(k)) {
    const file = path.join(dir, String(supplierId), `${n}.md`), map = new Map();
    if (supplierId && n != null && fs.existsSync(file)) {
      let cur = null;
      for (const l of fs.readFileSync(file, "utf8").split("\n")) {
        const h = l.match(SECTION_HEAD);
        if (h) cur = h[1] ? 3 : h[2] ? 1 : null;
        const q = squashLine(l);
        if (q) map.set(q, [...(map.get(q) || []), cur]);
      }
    }
    SECTION_MAP.set(k, map);
  }
  const seen = new Set(SECTION_MAP.get(k).get(squashLine(line)) || []);
  return seen.size === 1 && !seen.has(null) ? [...seen][0] : null;
}
// Fact / thuộc tính của tờ một pha chỉ cho tổ máy MỘT pha (số pha của chính dòng, không có thì số pha HSMT nêu); tờ ba pha không
// cho tổ máy một pha. Tổ máy chưa rõ số pha: tờ một pha KHÔNG dùng (không tách chắc được thì bỏ), tờ ba pha giữ như trước.
export const phaseFits = (f, phase) => !f?.phase || (f.phase === 1 ? phase === 1 : phase !== 1);
// Khoá chỉ của bản chuẩn (them-truong-chuan, Khoa duyệt 12/12/2026: khí xả, khí nạp, gió làm mát, đề, sạc, dải chỉnh điện áp; catalog.js
// NEW_KEYS): KHÔNG vào fact của Gợi ý cấu hình (không loại, không chấm điểm: `candidates` cộng điểm theo SỐ khoá fact, không in cho agent).
// Chỉ spec-standard.mjs xin chúng (`{ stdKeys: true }`, tờ hãng động cơ của makerSheetUses).
export const STD_ONLY_KEYS = new Set(CAT.NEW_KEYS || []);
export function modelFacts(cat, suppliers = [], { stdKeys = false } = {}) {
  suppliers = usableSuppliers(suppliers);
  const facts = new Map(), single = new Map(), roleOf = new Map((suppliers || []).map((s) => [s?.id, s?.role])), rowsMap = normRowsOf(suppliers);
  const add = (k, f) => { if (!stdKeys && STD_ONLY_KEYS.has(f.key)) return; const out = facts.get(k) || []; if (!out.some((g) => g.key === f.key && g.supplierId === f.supplierId && g.line === f.line)) out.push(f); facts.set(k, out); };
  const partKeys = new Set([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key)), engineOf = new Map((cat.engines || []).map((e) => [e.key, e]));
  const addMakerConst = (s, t, model) => {
    const e = engineOf.get(model);
    if (!e || !isEngineMakerOf(e, s) || (t.header || []).flatMap((h) => CAT.cellsOf(h)).some((h) => { const k = CAT.keyOf(h); return k !== model && partKeys.has(k); })) return;
    const k = `engine:${model}`, had = new Set((facts.get(k) || []).filter((f) => f.supplierId === s.id && f.n === t.n).map((f) => f.key));
    for (const x of makerConstCells(t.rows)) if (!had.has(x.key)) { const f = { ...x, supplierId: s.id, n: t.n, text: x.line, sheet: true, makerConst: true }; NORM_CTX.set(f, { title: t.title || "", header: [], rows: [x.line] }); add(k, f); }
  };
  // bang-ngang (điều phối 09/12/2026): bảng nhiều model của chính hãng động cơ (Yuchai ngang, Weichai dòng máy; CAT.makerAcrossFacts đọc,
  // mỗi số gắn đúng cột / hàng model). Chỉ model của danh mục mà hãng là NCC này (isEngineMakerOf). `line` = hàng nguồn chứa số; công
  // suất là engPrime / engStandby với kW + tốc độ của chính ô (tốc độ quyết tần số). Thông số khác như hàng bảng của hãng: `sheet`.
  const addAcross = (s, t) => {
    for (const x of CAT.makerAcrossFacts(s, t)) {
      const m = CAT.keyOf(x.model), e = engineOf.get(m);
      if (!e || !isEngineMakerOf(e, s)) continue;
      const text = [...(t.header || []), x.line, t.title || ""].join(" \n ");
      const f = x.key === "engPower"
        ? { key: RATED_KEY[x.rating], label: x.label, value: x.value, kW: x.kW, rpm: x.rpm, maker: true, supplierId: s.id, n: t.n, line: x.line, text, across: x.col }
        : { key: x.key, label: x.label, value: x.value, supplierId: s.id, n: t.n, line: x.line, text, sheet: true, across: x.col };
      NORM_CTX.set(f, { title: t.title || "", header: [], rows: [x.line] });
      add(`engine:${m}`, f);
    }
  };
  for (const s of suppliers) {
    if (s?.role === "controller_maker") {
      for (const { model, f } of CM.withLacks((s.specTables || []).map((t) => ({ t, facts: controllerSheetFacts(s, t) })))) add(`controller:${model}`, f);
      continue;
    }
    const own = MAKER_PART[s?.role];
    for (const t of s.specTables || []) {
      if (t.header?.length && s?.role !== "engine_maker") continue;
      if (t.header?.length) addAcross(s, t);
      // Every model code of the title, known or not: a title naming two models gives neither.
      // A word with "/" that is itself a model of the catalog ("6M31G825/5") stays one code; any other splits at "/".
      const models = titleModelKeys(t.title, partKeys);
      if (models.length !== 1) continue;
      if (t.header?.length) { addMakerConst(s, t, models[0]); continue; }
      // A genset maker's own datasheet of a part it makes (Wintpower "WT544C - Technical Data Sheet", Khoa 2026-11-03),
      // saved by maker-datasheets.mjs ("Datasheet: …"), gives the figures of that model when the catalog knows it.
      const isPart = (k) => (cat[k === "engine" ? "engines" : "alternators"] || []).some((e) => e.key === models[0]);
      const kind = own || (/^Datasheet: /.test(t.title || "") ? ["alternator", "engine"].find(isPart) : null);
      if (!kind) continue;
      const known = new Set((kind === "engine" ? cat.engines : cat.alternators || []).map((e) => e.key));
      // A frame's datasheet (Leroy-Somer "TAL-A46", Khoa 2026-11-02) gives its figures to the models of that frame
      // its own lines name ("TAL-A46-C ... TAL-A46-H" in its ratings table), each a model of the catalog.
      let covered = known.has(models[0]) ? [models[0]]
        : [...new Set(t.rows.flatMap((l) => CAT.cellsOf(l)).filter((c) => CAT.isCode(c)).map((c) => CAT.keyOf(c)))].filter((k) => k !== models[0] && k.startsWith(models[0]) && FRAME_SUFFIX.test(k.slice(models[0].length)) && known.has(k));
      // An engine maker's page of a series ("6M31 - Baudouin PowerKit Diesel Engines": rating tables, then the series' engine
      // data with no model): the data are of the models the SAME page (same source, same title) lists under the series code.
      if (!covered.length && own === "engine" && kind === "engine") covered = [...new Set((s.specTables || []).filter((x) => x !== t && x.n === t.n && x.title === t.title).flatMap((x) => x.rows.map((l) => CAT.cellsOf(l)[0]).filter((w) => w && CAT.isCode(w)).map((w) => CAT.keyOf(w))))].filter((k) => k !== models[0] && k.startsWith(models[0]) && known.has(k));
      // The part maker's own sheet of exactly this model (not a frame's sheet given to its models, not a genset maker's
      // "Datasheet:"): `sheet`, the source makerSheetChecks follows when the sources disagree (cfg-r4, quy tắc B).
      const sheet = !!own && covered.length === 1 && covered[0] === models[0];
      // Số pha của tờ đầu phát (sheetPhaseOf): mọi fact của tờ mang `phase`, nơi dùng lọc theo số pha tổ máy (phaseFits).
      const ph = kind === "alternator" ? sheetPhaseOf(s.id, t.n) : null;
      for (const line of t.rows) {
        // "| Cylinders 6", "| Bore & Stroke (mm) 149x177", "| Cylinders: 4": label and figure in one cell (series pages of a maker).
        let c = CAT.cellsOf(line);
        if (c.length === 1 && own === "engine") { const m = c[0].match(/^([^\d:：]{3,60}?)\s*[:：]?\s*(\d.*)$/); if (m) c = [m[1].trim(), m[2].trim()]; }
        const key0 = c.length >= 2 ? CAT.specKey(c[0]) : null;
        const key = CAT.lineKey ? CAT.lineKey(key0, c) : key0; // shanhua "(电压整定范围)：" (sua-3-nhan-thong-so lượt 2)
        if (key === "engPower" && kind === "engine") { for (const f of ratedFacts(c[0], c.slice(1).join(" | "), { maker: s.role === "engine_maker" })) for (const m of covered) add(`${kind}:${m}`, { ...f, supplierId: s.id, n: t.n, line, text: line }); continue; }
        if (!key || CAT.SPEC[key]?.scope !== kind || ROW_ONLY.has(key)) continue;
        // "| Bore | 123mm" và "| Stroke | 155mm" hai dòng riêng (tờ HD Hyundai, soát #1357 L4): khoá `bore` là CẶP đường kính × hành
        // trình, một dòng riêng không là giá trị của khoá (dòng Stroke từng vào khoá bore). Cặp do makerConstCells ghép (addMakerConst).
        if (key === "bore" && /^(?:bore|stroke)(?:\s*\(?mm\)?)?$/i.test(String(c[0]).trim())) continue;
        // dung tích "9.3 (567.5)" dưới nhãn "litres (in3)": chỉ khi dòng có đúng một ô giá trị (tờ nhiều cột model thì không biết cột).
        const value = c.slice(1).find((v) => CAT.SPEC[key].ok.test(v)) || (key === "disp" && c.length === 2 && CAT.dispTwo(c[0], c[1]) ? c[1] : undefined);
        const lph = ph ?? (kind === "alternator" ? configPhaseOf(s.id, t.n, key, line) : null);
        if (lph === "drop") continue;
        if (value) for (const m of covered) { const f = { key, label: c[0], value, supplierId: s.id, n: t.n, line, text: line, ...(sheet ? { sheet: true } : {}), ...(lph ? { phase: lph } : {}) }; NORM_CTX.set(f, { title: t.title || "", header: t.header || [], rows: t.rows || [] }); add(`${kind}:${m}`, f); }
      }
      if (own === "engine") addMakerConst(s, t, models[0]);
    }
  }
  const parts = [["engine", cat.engines || []], ["alternator", cat.alternators || []]];
  for (const [kind, list] of parts) for (const e of list) for (const u of e.uses) if (u.lines) {
    const k = `${kind}|${u.supplierId}|${u.table}`; single.set(k, (single.get(k) || new Set()).add(e.key));
  }
  for (const [kind, list] of parts) for (const e of list) {
    const out = facts.get(`${kind}:${e.key}`) || [];
    for (const u of e.uses) for (const s of u.specs || []) {
      if (!stdKeys && STD_ONLY_KEYS.has(s.key)) continue;
      const rated = kind === "engine" && s.key === "engPower" ? ratedFacts(s.label, s.value, { maker: roleOf.get(u.supplierId) === "engine_maker", setPower: u.power }) : [];
      // Fuel is a genset figure, except on the engine maker's own table: there it is the engine's (bo-doc-tieu-hao, fuelChecks).
      const makerFuel = kind === "engine" && /^fuel(75|50)?$/.test(s.key) && roleOf.get(u.supplierId) === "engine_maker";
      if (!rated.length && !makerFuel && (CAT.SPEC[s.key]?.scope !== kind || ROW_ONLY.has(s.key))) continue;
      let line, text;
      if (u.line) { line = u.line; text = [...(u.header || []), u.line, u.title || ""].join(" \n "); }
      else {
        if (single.get(`${kind}|${u.supplierId}|${u.table}`)?.size !== 1) continue;
        line = [...(u.lines?.header || []), ...(u.lines?.rows || [])].find((l) => norm(l).includes(norm(s.label)) && norm(l).includes(norm(s.value)));
        if (!line) continue;
        text = line;
      }
      // A row of the part maker's own table (role engine_maker / alternator_maker) names the model by its catalog key.
      const sheet = !rated.length && roleOf.get(u.supplierId) === `${kind}_maker`;
      // Số pha nơi đầu phát được ghi (phaseFits, soát #1387 L1): số pha của chính dòng (`rowPhaseOf`), tờ một tổ máy (u.lines) thì
      // số pha tờ ghi (`sheetPhaseOf`: fdk-energy n1078 "| Phase | Three"); không có thì null.
      const ph = kind === "alternator" ? rowPhaseOf(u)?.phase ?? (u.lines ? sheetPhaseOf(u.supplierId, u.n) : null) : null;
      for (const f of rated.length ? rated : [{ key: s.key, label: s.label, value: s.value, ...(s.unitCell ? { unitCell: s.unitCell } : {}), ...(s.unitMissing ? { unitMissing: s.unitMissing } : {}), ...(s.unconfirmed ? { unconfirmed: s.unconfirmed } : {}) }]) if (!out.some((g) => g.key === f.key && g.supplierId === u.supplierId && g.line === line)) { const g = { ...f, supplierId: u.supplierId, n: u.n, line, text, ...(sheet ? { sheet: true } : {}), ...(ph ? { phase: ph } : {}) }; NORM_CTX.set(g, useNormCtx(u, rowsMap)); out.push(g); }
    }
    if (out.length) facts.set(`${kind}:${e.key}`, out);
  }
  return facts;
}
// The facts of a model. A controller written without its generation ("DSE7320", as most genset tables write it) also
// takes the facts of the datasheets of its generations ("DSE7320 MKII"), each marked with `version`, and its check
// then says the generation is to be confirmed. A controller written with one ("DSE7320 MKII") takes only its own.
// The same rule for ComAp (Khoa, 2026-11-02): "AMF25" or "InteliLite AMF25" written without its generation takes the
// datasheet of "InteliLite 4 AMF25" (or "InteliLite NT AMF25"), to be confirmed.
// Bản DUY NHẤT ở web/spec-std.js (to-may-bdk, 13/12/2026: trang Tổ máy chọn tờ BĐK bằng cùng luật); ở đây chỉ gọi lại.
const GENERATION = STD.GENERATION;
// ---------- Datasheet một model của tổ máy, dạng dọc (2026-11-13, IB2600601812) ----------
// A genset maker's datasheet of one genset, written as label tables, one per block of the sheet ("DHY110KSE",
// "DHY110KSE Voltage", "DHY110KSE Diesel engine", "DHY110KSE Alternator": label | unit | value). Every line of every
// block is that genset's, but the code used to take only the table its row was in (the Voltage and Alternator blocks of
// the named model were "Nguồn chưa ghi"). The sheet: the header-less tables of one source of the supplier whose title
// names exactly one model, the configuration's genset; only from a source the record marks tier A (the maker's own
// page). Also the quotes the record keeps of its tier A pages that name that model (the brand line of its own page).
const titleCodes = (t) => [...new Set(String(t?.title || "").split(/[\s:–—|,/()]+/).filter((w) => CAT.isCode(w)).map((w) => CAT.keyOf(w)))];
const tierA = (x) => String(x?.tier || "").toUpperCase() === "A";
export function gensetSheetOf(s, n, model) {
  const k = CAT.keyOf(model || "");
  if (!s || !k || n == null || !tierA((s.sources || []).find((x) => Number(x.n) === Number(n)))) return null;
  const tables = (s.specTables || []).filter((t) => Number(t.n) === Number(n) && !(t.header || []).length && (t.rows || []).length && titleCodes(t).length === 1 && titleCodes(t)[0] === k);
  if (!tables.length) return null;
  // A page of several models (Codex R232, Khoa 10/12/2026: a page comparing two gensets gave the other's figures): on a
  // page whose quotes name another genset of this supplier (a model one of its one-model sheets is titled by: ade-power
  // "AP50D5-1P", the single-phase set, named AP50D5 to namesModel), only the quotes that name this model exactly. A page of
  // this model alone keeps every quote (its brand line names no model).
  const others = new Set((s.specTables || []).filter((t) => !(t.header || []).length).flatMap(titleCodes).filter((c) => c !== k));
  const codesOf = (q) => String(q).split(/[\s:–—|,/()]+/).filter((w) => CAT.isCode(w)).map((w) => CAT.keyOf(w));
  const quotes = (s.sources || []).filter((x) => tierA(x) && (x.quote || []).some((q) => NG.namesModel(q, model))).flatMap((x) => {
    const qs = (x.quote || []).map(String), many = qs.some((q) => codesOf(q).some((c) => others.has(c)));
    return qs.filter((q) => !many || codesOf(q).includes(k) || (NG.namesModel(q, model) && !codesOf(q).some((c) => others.has(c)))).map((q) => ({ n: Number(x.n), line: q }));
  });
  return { supplierId: s.id, n: Number(n), model, tables, quotes };
}
// The sheet of a configuration: from the source of its genset row (else its engine's), its genset model.
export function sheetOfConfig(c, supOf) {
  const m = c?.genset?.model;
  if (!m) return null;
  for (const src of [c.genset?.src, c.engine?.src, c.alternator?.src]) {
    if (src?.kind !== "catalog") continue;
    const sh = gensetSheetOf(supOf(src.supplierId), src.n, m);
    if (sh) return sh;
  }
  return null;
}
export const sheetText = (sh) => (sh ? [...sh.tables.flatMap((t) => [t.title, ...t.rows]), ...sh.quotes.map((q) => q.line)].join(" \n ") : "");
// Each line of the sheet as a figure: { key (web/catalog.js SPECS, or "altKva" / "altKw"), part, label, value, line, block }.
// The block names the part (catalog.js headingOf: "Diesel engine", "Alternator") or the quantity ("Voltage": its "Steady
// state regulation" is the voltage regulation).
export function sheetFacts(sh) {
  const out = [];
  for (const t of sh?.tables || []) {
    const block = String(t.title || "").split(/\s+/).filter((w) => !CAT.isCode(w) && !/^\d+\s*hz$/i.test(w)).join(" ").trim();
    const head = block ? CAT.headingOf(block) : undefined, part = head === "engine" || head === "alternator" ? head : null;
    for (const line of t.rows) {
      const cs = CAT.cellsOf(line);
      if (cs.length < 2) continue;
      const label = cs[0], value = cs[cs.length - 1], unit = cs.length > 2 ? cs.slice(1, -1).join(" ") : "";
      let key = CAT.specKey(label) || (block && head === "keep" ? CAT.specKey(`${block} ${label}`) : null);
      // "| Voltage regulation | (电压整定范围)： | ≥±5%" (shanhua, sua-3-nhan-thong-so lượt 2): ô chữ Hán là dải chỉnh, không là ổn định điện áp.
      if (CAT.lineKey) key = CAT.lineKey(key, cs);
      // A value of another shape than its kind ("Stable time | Sec | 2.0" read as a voltage) is no figure of it.
      if (key && CAT.SPEC[key] && !CAT.SPEC[key].ok.test(`${value} ${unit}`.trim())) key = null;
      // An alternator's own output in its block ("Prime power | kVA | 100"): catalog.js reads no power by label.
      if (!key && part === "alternator" && /power|output|c[ôo]ng\s*su[ấa]t/i.test(label)) key = /kva/i.test(`${unit} ${value}`) ? "altKva" : /\bkw/i.test(`${unit} ${value}`) ? "altKw" : null;
      out.push({ key, part: part || (key && CAT.SPEC[key]?.scope) || "genset", label, unit, value, line, block, supplierId: sh.supplierId, n: sh.n });
    }
  }
  return out;
}
// A controller as the agent wrote it ("6120" made by SmartGen, "Smartgen 6120") → the model web/catalog.js reads from the
// same words (HGM6120), whose datasheet then counts (2026-11-03 regression run: such controllers checked 0 functions).
// The controller models a text names, as catalog.js reads them (CM.ctlKinds).
export const ctlModelsIn = (t) => CAT.controllersIn(String(t || "")).filter((x) => x.model).map((x) => x.model);
// ten-bdk-dung-may (Khoa 13/12/2026 quyết 1): a controller named by its datasheet (check ctlNameApply: "DSE7320 MKII") keeps the
// name the supplier wrote in `asked.model` ("DSE7320"); every rule reads that one, so the facts keep their `version` ("cần hỏi
// đời") and a saved result ranks as before. ctlNameRestore puts it back on `model` when check runs again.
export function ctlNameRestore(c) {
  const p = c?.controller;
  if (!p) return;
  if (p.asked?.model) p.model = p.asked.model;
  delete p.asked; delete p.docNote;
}
export function ctlModelOf(p) {
  const m = String(p?.asked?.model || p?.model || ""), found = (t) => CAT.controllersIn(t).filter((x) => x.model && CAT.keyOf(x.model).endsWith(CAT.keyOf(m).replace(/^\D+/, "")));
  const own = found(m), withMake = own.length ? own : found(`${p?.make || ""} ${m}`);
  return withMake.length === 1 ? withMake[0].model : m;
}
// ten-bdk-dung-may (Khoa 13/12/2026): which controller of a supplier's record is offered for a given row / page (ctl-offer.mjs).
// One index per supplier list (the full catalog: a byOrigin view would make a page of several machines look like one).
const OFFER_IDX = new WeakMap();
export function ctlOffersOf(suppliers, { built = null, sourcesDir = null } = {}) {
  const key = suppliers || [];
  let x = OFFER_IDX.get(key);
  if (!x || (sourcesDir && x.dir !== sourcesDir)) {
    const dir = sourcesDir || path.join(ROOT, "sources");
    x = { dir, idx: CO.ctlOfferIndex({ built: built || CAT.build(key), sup: new Map(key.map((s) => [s.id, s])), sourcesDir: dir }) };
    OFFER_IDX.set(key, x);
  }
  return x.idx;
}
export function factsFor(facts, part, model) {
  const key = CAT.keyOf(model), own = facts.get(`${part}:${key}`) || [];
  if (part !== "controller") return own;
  const gens = [...facts.keys()].filter((k) => k.startsWith("controller:") && k !== `controller:${key}` && GENERATION.some((g) => g(key, k.slice(11))));
  return [...own, ...gens.flatMap((k) => facts.get(k).map((f) => ({ ...f, version: f.sheetModel || k.slice(11) })))];
}
// The figures of one model whose sources disagree: key → the values given. Values of one page (a datasheet giving the
// voltage regulation of two AVRs, the efficiency at each voltage) are conditions, not a disagreement.
export function factConflicts(list) {
  const out = new Map(), src = (f) => `${f.supplierId}#${f.n}`;
  for (const f of list || []) {
    if (!CAT.SPEC[f.key] && !RATED_VI[f.key]) continue;
    const same = list.filter((g) => g.key === f.key);
    // A rated engine output: its kW of that rating, 3% apart (the value may also hold the speed or the other rating).
    const off = (g) => (f.kW != null && g.kW != null ? !near(f.kW, g.kW) : disagree(f.value, g.value));
    if (same.some((g) => src(g) !== src(f) && off(g))) out.set(f.key, [...new Set(same.map((g) => (g.kW != null ? `${g.kW} kW` : g.value)))]);
  }
  return out;
}

// ---------- Ứng viên: code xếp sẵn các dòng tổ máy (Khoa, 2026-11-02) ----------
// The agent used to read every engine and alternator near the power (catalog.md ~380 KB, 5–11 minutes a run). Now the
// code ranks the genset rows first and the agent reads the best ones with every figure gathered. Engine and controller
// weigh more than the alternator (Khoa, 2026-11-02).
const squashOf = (s) => norm(s).replace(/[^a-z0-9]/g, "");
// The squashed text (`text`, = squashOf) and where its tokens (runs of [a-z0-9] in the text) start and end (`bounds`: bit 1 =
// a token starts at this index of `text`, bit 2 = one ends just before it), for `named`.
function squashTokens(s) {
  const toks = norm(s).match(/[a-z0-9]+/g) || [];
  const text = toks.join(""), bounds = new Uint8Array(text.length + 1);
  let i = 0;
  for (const k of toks) { bounds[i] |= 1; i += k.length; bounds[i] |= 2; }
  return { text, bounds };
}
// `sizing` ({ size, sizes }, sizesOf): the run of one size of a tender of several sizes: the minimums of that size's own block.
// The cylinder arrangement (Khoa, 2026-11-17, IB2600603983: "6 xy lanh, bố trí thẳng hàng" and the nine Cummins rows of
// the candidates were KTA38, 12 cylinders in V, which the agent then turned down; QSK23-G2, in line, stood 127th).
// Of the HSMT: "inline" / "v" when its lines about the cylinders name one arrangement only, else null.
export function cylLayoutOf(text) {
  const seen = cylLayoutsIn(text);
  return seen.size === 1 ? [...seen][0] : null;
}
// Every arrangement the lines about the cylinders name. A tender of several sizes reads it per size (`minsForSize`): "chữ V" of the
// 2.500 kVA set ruled out V engines for its 750 kVA set (IB2300162912).
function cylLayoutsIn(text) {
  const seen = new Set(), L = String(text || "").split("\n");
  for (let i = 0; i < L.length; i++) {
    if (!/(?:xi|xy)\s*-?\s*lanh|cylinders?/i.test(L[i])) continue;
    // The value of a table row often wraps onto the next line.
    const s = `${L[i]} ${/(?:xi|xy)\s*-?\s*lanh|cylinders?/i.test(L[i + 1] || "") ? "" : L[i + 1] || ""}`;
    if (/th[ẳa]ng\s*h[àa]ng|in-?\s*line/i.test(s)) seen.add("inline");
    if (/ch[ữu]\s*V\b|ki[ểe]u\s*V\b|h[ìi]nh\s*(?:ch[ữu]\s*)?V\b|\bV\s*-?\s*type|\bvee\b/i.test(s)) seen.add("v");
  }
  return seen;
}
// Số pha của tổ máy trong chữ HSMT (Khoa 24/11/2026): 3 hoặc 1 khi các dòng nêu pha chỉ nêu một loại; hai loại / không nêu = null.
// Dòng về thiết bị khác (bộ sạc, đồng hồ đo, tủ, aptomat…) không tính, trừ dòng có nhãn "Số pha". Gói nhiều cỡ đọc theo từng cỡ (`minsForSize`).
const PH3 = /(?<![\d.,])0?3\s*-?\s*(?:pha(?![\p{L}])|ph(?:ase)?(?![\p{L}]))|(?<![\p{L}])ba\s+pha(?![\p{L}])|three\s*-?\s*phase|(?<![\p{L}\d.,])0?3\s*P(?![\p{L}\d])|s[ốo]\s*pha\s*:?\s*0?3(?![\d.,\p{L}])/iu;
const PH1 = /(?<![\d.,])0?1\s*-?\s*(?:pha(?![\p{L}])|ph(?:ase)?(?![\p{L}]))|(?<![\p{L}])m[ộo]t\s+pha(?![\p{L}])|single\s*-?\s*phase|(?<![\p{L}\d.,])0?1\s*P(?![\p{L}\d])|s[ốo]\s*pha\s*:?\s*0?1(?![\d.,\p{L}])/iu;
const PH_AUX = /s[ạa]c|[ắa]c\s*quy|đ[ồo]ng\s*h[ồo]|hi[ểe]n\s*th[ịi]|c[ảa]m\s*bi[ếe]n|bi[ếe]n\s*(?:d[òo]ng|[áa]p)|aptomat|c[ầa]u\s*dao|m[áa]y\s*c[ắa]t|\bMCCB\b|\bMCB\b|\bACB\b|\bATS\b|r[ơo]\s*-?\s*le|[ổo]\s*c[ắa]m|\bt[ủu]\b|c[áa]p\b|qu[ạa]t|b[ơo]m|đ[èe]n|s[ấa]y|\bUPS\b|ch[ốo]ng\s*s[ée]t|v[ăa]n\s*b[ảa]n\s*ghi|b[ảa]o\s*v[ệe]|m[ấa]t\s*pha|l[ệe]ch\s*pha|ng[ắa]n\s*m[ạa]ch|đo\s/iu;
// Cụm mô tả cuộn dây / đại lượng theo pha ("cuộn dây … 2 nhánh song song trên 1 pha", "mỗi pha", "từng pha", "giữa các pha", "per phase")
// không phải số pha của tổ máy (24/11/2026, IB2300059621: máy 47.000 kVA đọc thành 1 pha): bỏ cụm đó rồi mới đọc.
const PH_PER = /(?<![\p{L}])(?:tr[êe]n|m[ỗo]i|t[ừu]ng|gi[ữu]a(?:\s+c[áa]c)?|cho\s+m[ỗo]i)\s+(?:(?:0?[13]|m[ộo]t|ba)\s*)?pha(?![\p{L}])|\b(?:per|each|between)\s+(?:(?:1|3|one|three)\s*)?phases?\b/giu;
// "tủ điều khiển" (của chính tổ máy: "gồm động cơ, đầu phát, tủ điều khiển, khung bệ") không phải thiết bị khác khi xét một mệnh đề.
const PH_PANEL = /t[ủu]\s*đi[ềe]u\s*khi[ểe]n(?!\s*ATS)/giu;
function phasesIn(text) {
  const seen = new Set();
  for (const raw of String(text || "").split("\n")) {
    const l = raw.replace(PH_PER, " ");
    if (!/pha(?![\p{L}])|phase|(?<![\p{L}\d.,])[13]P\s*[-/]\s*\d\s*W(?![\p{L}])/iu.test(l)) continue;
    // Dòng nêu thiết bị khác (ATS, bảo vệ…) ở MỘT mệnh đề thì chỉ bỏ mệnh đề đó: "Tổ máy … 3 pha, 4 dây; động cơ, …, ATS do cùng nhà sản xuất"
    // và "điện áp 400V/50Hz/3 pha; cấp bảo vệ IP23" vẫn nêu số pha của tổ máy (24/11/2026, pha-soat). Nhãn (chữ trước dấu ":" đầu tiên) là thiết bị khác → bỏ cả dòng.
    let parts = [l], split = false;
    if (PH_AUX.test(l) && !/s[ốo]\s*pha/iu.test(l)) {
      const c = l.lastIndexOf(":");
      if (c >= 0 && PH_AUX.test(l.slice(0, c))) continue;
      // Mệnh đề đầu (cắt ở ";" và ". "); mệnh đề còn thiết bị khác thì cắt tiếp ở ", " (… 3 pha, nhiên liệu diesel, kèm tủ ATS). Câu "Văn bản ghi …" bỏ cả câu.
      parts = l.split(/;|\.\s+/).flatMap((p) => (/v[ăa]n\s*b[ảa]n\s*ghi/iu.test(p) ? [] : PH_AUX.test(p.replace(PH_PANEL, " ")) ? p.split(/,\s/) : [p]));
      split = true;
    }
    for (const p of parts) {
      if (split && PH_AUX.test(p.replace(PH_PANEL, " "))) continue;
      if (PH3.test(p)) seen.add(3);
      if (PH1.test(p)) seen.add(1);
    }
  }
  return seen;
}
export function phaseOf(text) {
  const seen = phasesIn(text);
  return seen.size === 1 ? [...seen][0] : null;
}
// Số pha của chính dòng bảng (Khoa 24/11/2026; không suy từ điện áp hay công suất) → { phase: 1 | 3, from, text, basis? } hoặc null.
// Căn cứ chính: chữ pha ở tiêu đề bảng / dòng phân đoạn ("| Single phase", "50HZ PF=0.8 400/230V 3Phase 4Wire") và ô cột pha của chính
// dòng. Có cả một pha lẫn ba pha ("三相0.8或单相1.0") thì không kết luận.
// Căn cứ dự phòng, CHỈ khi tiêu đề, dòng phân đoạn, cột pha đều không nói gì về pha: đuôi model "-1P", rồi tên trang ghi "Single Phase"
// (tên trang cũng ghi ba pha thì không kết luận). Ngoại lệ: `PHASE_FALLBACK_SKIP` (voltgent P2500-1P, acepow-fuan n136).
const ROW_PH1 = /single[\s_-]*phase|(?<![\d.])1[\s-]*ph(?:ases?)?(?![a-z])|one[\s-]*phase|单相/i, ROW_PH3 = /three[\s_-]*phase|(?<![\d.])3[\s-]*ph(?:ases?)?(?![a-z])|三相/i;
// Hai ngoại lệ tường minh của căn cứ dự phòng (Khoa 24/11/2026), không đổi luật chung: số pha = không rõ ("cần xác nhận số pha"
// khi HSMT đòi 1 pha; không loại, không coi là ba pha). voltgent "P2500-1P" (n101) là máy 2.500 kVA nên đuôi "-1P" không là một pha;
// acepow-fuan n136: tên trang "1000KVA Single Phase 75KW Portable Electric Power Generator" tự mâu thuẫn về công suất (16 dòng APYD).
const PHASE_FALLBACK_SKIP = [{ supplierId: "voltgent", genset: "P2500-1P" }, { supplierId: "acepow-fuan", n: 136 }];
const PH_COL = /^(?:(?:no\.?|number)\s*of\s*)?phases?$|^相数?$|^ph$/i, PH_WORD = /phase|单相|三相|相数/i;
export function rowPhaseOf(u) {
  if (!u) return null;
  const cellsOf = (l) => CAT.cellsOf(l).map((c) => String(c).trim()), one = [], three = [];
  let info = false;
  const read = (from, t) => { if (ROW_PH1.test(t)) one.push({ phase: 1, from, text: t }); if (ROW_PH3.test(t)) three.push({ phase: 3, from, text: t }); };
  for (const h of u.header || []) {
    const c = cellsOf(h).filter(Boolean);
    for (const x of c) {
      if (!PH_WORD.test(x) && !PH_COL.test(x)) continue;
      info = true;
      if (!PH_COL.test(x)) read(c.length === 1 ? "segment" : "header", x);
    }
  }
  if (u.line) {
    const cells = cellsOf(u.line);
    for (const h of u.header || []) {
      // Tiêu đề mở bằng ô trống ("| | Genset Model | … | Phase", elitech, aj-power, welland) lệch dòng một ô; dòng có thể thừa ô cuối
      // ("View", acepow). Giá trị chỉ nhận khi đúng dạng số pha, nên ô lệch khác (50, tên động cơ) không thành căn cứ.
      const all = cellsOf(h), lead = all[0] === "" && cells[0] !== "" ? 1 : 0, heads = all.slice(lead);
      if (heads.length > cells.length) continue;
      heads.forEach((x, i) => {
        if (!PH_COL.test(x)) return;
        // "Single / Three phase" names both (Codex R234): both lists, so the row has no phase.
        const is1 = /^1$|^1\s*-?\s*(?:ph|p$|φ|ø)|^single|^单相/i.test(cells[i]);
        const is3 = /^3$|^3\s*-?\s*(?:ph|p$|φ|ø)|^three|^三相/i.test(cells[i]) || (is1 && /[/,&]\s*(?:three|3)\s*-?\s*(?:ph|$)|[/,&]\s*三相/i.test(cells[i]));
        if (is1) one.push({ phase: 1, from: "column", text: cells[i] });
        if (is3) three.push({ phase: 3, from: "column", text: cells[i] });
      });
    }
  }
  if (one.length && three.length) return null;
  if (one.length || three.length) return (one[0] || three[0]);
  if (info) return null;
  const title = String(u.title || "");
  if (ROW_PH3.test(title)) return null;
  if (PHASE_FALLBACK_SKIP.some((x) => x.supplierId === u.supplierId && (x.n == null || x.n === u.n) && (x.genset == null || x.genset === String(u.genset || "").trim()))) return null;
  if (/-1P$/i.test(String(u.genset || "").trim())) return { phase: 1, from: "model", text: String(u.genset).trim(), basis: "tên model đuôi -1P" };
  if (/single[\s_-]*phase/i.test(title)) return { phase: 1, from: "page", text: "Single Phase", basis: "tên trang ghi Single Phase" };
  return null;
}
export function onePhaseOf(u) {
  const r = rowPhaseOf(u);
  return r && r.phase === 1 ? r : null;
}
// Of a source's "cyl" value ("12V", "12.V", "V12", "6L", "6 L", "6 in-line", "12 cylinders V type"): "inline", "v" or
// null when it gives the count only.
export function layoutOf(value) {
  const s = String(value ?? "");
  if (/in-?\s*line|th[ẳa]ng\s*h[àa]ng|\bL\s*type\b/i.test(s)) return "inline";
  if (/\bvee\b|°\s*V\b|\bV\s*-?\s*type|^\s*\d{1,2}\s*[.\-]?\s*V\s*$|^\s*V\s*-?\s*\d{1,2}\s*$|\d\s*cylinders?\s*,?\s*V\b|\bDiesel\s*\.?\s*V/i.test(s)) return "v";
  if (/^\s*\d{1,2}\s*[.\-]?\s*L\s*$|^\s*L\s*-?\s*\d{1,2}\s*$|\bDiesel\s*L\b/i.test(s)) return "inline";
  return null;
}
// The fuel of the genset the HSMT asks (Khoa 20/11/2026, máy khí bước 2): "diesel" | "gas" | "gasoline" | null.
//  - one kind named → that kind; a HSMT that names none → "diesel" (a generator tender is diesel unless it says otherwise);
//  - two kinds or more (a maintenance package of petrol and diesel sets, a menu of choices) → null: no rule, nothing dropped.
// Only the words that name the FUEL of the set: "khí tự nhiên" alone is "hút khí tự nhiên" (a naturally aspirated engine),
// and "xăng dầu" is a petrol station; "dầu DO" / "diesel" in spare parts lists name diesel too, which only matters beside another kind.
const FUEL_GAS_H = /khí\s*thiên\s*nhiên|\bbio-?gas\b|khí\s*sinh\s*học|khí\s*hóa\s*lỏng|\bLPG\b|\bCNG\b|\bLNG\b|natural\s*gas|nhiên\s*liệu\s*(?:sử\s*dụng\s*)?(?:là\s*|:\s*|bằng\s*)(?:khí|gas)(?![a-zà-ỹ])(?!\s*(?:thải|nạp|nén|đốt|hậu|quyển|xả|hút|gió))|(?:chạy|dùng|sử\s*dụng)\s*(?:nhiên\s*liệu\s*)?(?:bằng\s*)?(?:khí|gas)(?![a-zà-ỹ])(?!\s*(?:thải|nạp|nén|đốt|hậu|quyển|xả|hút|gió))|(?<!liên\s*)động\s*cơ\s*(?:chạy\s*)?(?:bằng\s*)?(?:khí|gas)(?![a-zà-ỹ])(?!\s*(?:thải|nạp|nén|đốt|hậu|quyển|xả|hút|gió))|\bgas\s+(?:engine|generator|genset)/i;
const FUEL_GASOLINE_H = /(?:chạy|dùng|sử\s*dụng)\s*(?:nhiên\s*liệu\s*)?(?:bằng\s*)?xăng(?![a-zà-ỹ])(?!\s*dầu)|(?:động\s*cơ|máy|nhiên\s*liệu(?:\s*sử\s*dụng)?)\s*(?:là\s*|:\s*|bằng\s*)?xăng(?![a-zà-ỹ])(?!\s*dầu)|nhiên\s*liệu[^.\n]{0,40}(?:hoặc|và|\/|,)\s*xăng(?![a-zà-ỹ])(?!\s*dầu)|\bgasoline\b|\bpetrol\b/i;
const FUEL_DIESEL_H = /\bdi[ee]?zel\b|\bdiesel\b|\bdầu\s*(?:diesel|do)\b|động\s*cơ\s*(?:chạy\s*)?dầu\b|chạy\s*dầu\b/i;
export function fuelOfHsmt(text) {
  const t = String(text || "").normalize("NFC"), kinds = [];
  const g = t.match(FUEL_GAS_H), x = t.match(FUEL_GASOLINE_H), d = t.match(FUEL_DIESEL_H);
  if (g) kinds.push(["gas", g[0]]);
  if (x) kinds.push(["gasoline", x[0]]);
  if (d) kinds.push(["diesel", d[0]]);
  if (kinds.length > 1) return { fuel: null, stated: true, why: `HSMT nêu nhiều loại nhiên liệu (${kinds.map((k) => k[1]).join("; ")})` };
  if (kinds.length === 1) return { fuel: kinds[0][0], stated: true, why: kinds[0][1] };
  return { fuel: "diesel", stated: false, why: "HSMT không nêu nhiên liệu, coi là diesel" };
}
// A catalog use (`u.fuel` "gas" / "gasoline" / "dual" / "diesel", written only when the page says it; "diesel" only for man-engines n104, FUEL_PAGES) against the fuel the HSMT asks:
// true when it is the wrong one; a use with no fuel is never wrong (empty is not diesel).
export const fuelOff = (want, useFuel) => !!want && !!useFuel && !(want === "gas" ? useFuel === "gas" || useFuel === "dual" : want === "gasoline" ? useFuel === "gasoline" || useFuel === "dual" : want === "diesel" ? useFuel === "diesel" : false);
// The frequency the HSMT binds the set to: 50 or 60 when only that one is written, null when none or both (no constraint).
// Both include the pairs written with one "Hz" ("50 & 60hz", "50/60Hz", "50 / 60Hz", "50-60Hz", "50 hoặc 60 Hz", "50Hz-60"):
// `\b50\s?hz\b` alone read "50 & 60hz" as 60 Hz and the rows of an engine written only at 50 Hz were ruled out (2 rows with a
// frequency are enough, `ruled: freq`; Khoa 20/11/2026, IB2400073761 "Tần số: 50 & 60hz"). A pair needs a "Hz" on one side and
// no unit / second figure after the second number ("380V-50Hz-60/66 kVA" is 60 kVA, not 60 Hz).
const FREQ_PAIR = /(?<![\d.,])(?:50|60)\s*(?:hz|hertz)?\s*(?:\/|&|-|–|—|÷|,|;|~|hoặc|hay|và|or|and|đến|to)\s*(?:50|60)(?![\d])(?!\s*(?:\/\s*\d|kva|kw|kvar|va\b|a\b|v\b|%))\s*(?:hz|hertz)?/gi;
// Tần số của một dòng: ô tần số đã đọc, nếu không thì cột tốc độ của chính dòng (đúng một cột tên "Speed" / "rpm" / 转速,
// ô đúng 1500 hoặc 1800). Không đoán từ ô số không có tiêu đề; cột ghép "Power/Speed (kWm/rpm)" không đọc.
export function hzOfRow(u) {
  if (u?.freq) return u.freq;
  if (!u?.line) return null;
  const trimmed = (l) => CAT.cellsOf(l).map((c) => String(c).trim()), cells = trimmed(u.line);
  for (const h of u.header || []) {
    const heads = trimmed(h);
    if (heads.length !== cells.length) continue;
    const at = heads.flatMap((c, i) => (/^(rated\s+)?speed\b|^rpm\b|^转速/i.test(c) ? [i] : []));
    if (at.length !== 1) continue;
    const m = cells[at[0]].match(/^(1500|1800)(?:\s*(?:rpm|r\/min))?$/i);
    return m ? (m[1] === "1500" ? 50 : 60) : null;
  }
  return null;
}
// Tên model kaihua-genset đuôi "-60" ("HC-BD1500-60", "HC-BD 2060-60", "HC-34GF-60", "HC-2500GF2-60") là máy 60 Hz (Khoa 22/11/2026).
// CHỈ NCC này, chỉ cho chính dòng đó: không tính vào "động cơ chỉ có một tần số" của dòng NCC khác; dòng tự ghi Hz / tốc độ thì theo chính nó.
export const hzOfName = (u) => (u?.supplierId === "kaihua-genset" && u.line && /^HC-(?:BD\s*)?\d+(?:GF\d*)?-60$/i.test(String(CAT.cellsOf(u.line)[0] ?? "").trim()) ? 60 : null);
// Mã Baudouin có dấu "^": tờ hãng chú thích "^ Primarily for ESP applications" (sources/baudouin/1015, 1017–1020).
// Tờ có chú thích chỉ ghi 3 mã trong danh mục (16M33G2250/5^, 12M55G3000/5^, 16M55G4000/5^); các mã khác theo cùng ký hiệu do NCC ghi.
// Gói đòi công suất liên tục (cỡ không ghi mức cũng là prime, Khoa 21/11/2026) thì loại, gói ghi cỡ dự phòng thì giữ (Khoa 22/11/2026).
export const isEspCode = (e) => /^\d+M\d.*\^$/.test(String(e?.key || ""));
// Đuôi mã Baudouin: "/5" = 1500 v/p (50 Hz), "/6" = 1800 v/p (60 Hz). Căn cứ: mọi tờ hãng sources/baudouin/*.md, 87 mã có cột
// RPM đọc được (43 mã /5, 44 mã /6), 0 mã trái đuôi (soát 24/11/2026). Đuôi "/S" = "switchable 50/60 Hz" (chú thích tờ hãng):
// không kết luận. CHỈ dạng mã này; không đặt quy ước cho hãng khác.
export const hzOfCode = (e) => { const m = String(e?.key || "").match(/^\d+M\d+G[A-Z0-9]*\/([56])\^?$/); return m ? (m[1] === "5" ? 50 : 60) : null; };
// Danh sách tường minh, KHÔNG phải luật (Khoa 23/11/2026): long-gen đặt dòng này ở tab 50 Hz của trang (tên tab không lưu trong
// specTables), còn tờ Perkins [perkins 5001] và baifa n105 chỉ ghi mã này ở 60 Hz. Giữ ở gói 50 Hz, tần số "cần xác nhận".
const FREQ_ASK_ROWS = [{ supplierId: "long-gen", n: 109, model: "LGPL-220EV", engine: "1206JE70TTAG4", want: 50, why: "NCC ghi 50 Hz, tờ hãng chỉ ghi 60 Hz" }];
// Danh sách tường minh, KHÔNG phải luật chung (Khoa 24/11/2026: luật chung chờ tờ Perkins đủ hai tần số): động cơ Perkins mà mọi tờ hãng
// đã tra (sources/perkins/1001–1030) chỉ ghi MỘT tần số cho đúng model. Dòng NCC ghi tần số kia vẫn giữ, gắn "cần xác nhận tần số" (KHÔNG loại).
// Model có tờ ghi cả hai tần số (2206C-E13TAG2/3, 1206A/D-E70TTAG1/2, 1104C-44TAG1, 2506A/C, 2806A/C/J, 4012-46TAG3A, 403A-15G2, 403D-15G,
// 404D-22TG, 1706A-E93TAG1…) không có trong danh sách nên không còn bị coi là trái tờ hãng. `n` = số nguồn của hồ sơ perkins.
const MAKER_ONE_HZ = new Map([
  ["1104D44TG2", { hz: 50, n: 1006 }], ["1106A70TAG4", { hz: 50, n: 1007 }], ["1506AE88TAG1", { hz: 50, n: 1003 }],
  ["403A11G1", { hz: 50, n: 1023 }], ["403A15G1", { hz: 50, n: 1024 }], ["404A22G1", { hz: 50, n: 1028 }],
  ["2206DE13TAG2", { hz: 60, n: 1002 }], ["2206DE13TAG3", { hz: 60, n: 1002 }], ["2506CE15TAG3", { hz: 60, n: 1015 }], ["2506DE15TAG1", { hz: 60, n: 1016 }],
]);
export const makerOneHz = (e) => MAKER_ONE_HZ.get(e?.key) || null;
const freqAskRow = (e, u, want) => FREQ_ASK_ROWS.find((x) => x.want === want && x.engine === e?.key && x.supplierId === u?.supplierId && [u?.n, ...(u?.also || []).map((a) => a.n)].includes(x.n) && String(CAT.cellsOf(u?.line || "")[0] ?? "").trim() === x.model);
// Tờ RIÊNG của chính model (`engineSheetsOf`: tiêu đề đúng một model) do chính hãng động cơ phát hành, ghi đúng một tốc độ.
const ownSheetRun = (e, sheets, sup) => {
  const speeds = sheets?.get(e?.key)?.speeds || [], v = [...new Set(speeds.map((x) => x.v))];
  const at = speeds.find((x) => isEngineMakerOf(e, sup.get(x.supplierId)));
  return at && v.length === 1 && (v[0] === 1500 || v[0] === 1800) ? { rpm: v[0], hz: v[0] === 1500 ? 50 : 60, at } : null;
};
// Dòng không tự ghi tần số, gói đòi `want` Hz (Khoa 24/11/2026). LOẠI (`out`) khi chính dòng, mã động cơ hoặc tờ riêng của chính
// model (ghi đúng một tốc độ) cho thấy tần số kia. Tài liệu hãng LIỆT KÊ nhiều model mà model này chỉ nằm ở phần một tần số thì
// KHÔNG đủ để loại (Khoa 23/11/2026: tài liệu hãng chưa đủ hai tần số): GIỮ, `ask` = cần xác nhận (`makerList`). Chỉ NCC khác ghi
// tần số kia (≥ 2 dòng) cũng GIỮ, `ask`. Động cơ có dòng ghi đúng `want` thì không xét theo các dòng khác.
export function freqVerdict(e, u, want, { twinUses = [], sup = new Map(), sheets = null } = {}) {
  if (want && (u?.freq === want || (!u?.freq && hzOfRow(u) === want)) && u?.supplierId !== "perkins") {
    const one = makerOneHz(e);
    return one && one.hz !== want ? { ask: true, kind: "makerOne", why: `NCC ghi ${want} Hz, tờ hãng Perkins [perkins ${one.n}] chỉ ghi ${one.hz} Hz` } : null;
  }
  if (!want || u?.freq) return null;
  const own = hzOfRow(u);
  if (own) return own !== want ? { out: true, kind: "row", why: `dòng ghi tốc độ ${own === 60 ? 1800 : 1500} v/p (${own} Hz), HSMT yêu cầu ${want} Hz` } : null;
  const name = hzOfName(u);
  if (name) return name !== want ? { out: true, kind: "name", why: `tên model NCC ghi đuôi "-60" (${name} Hz), HSMT yêu cầu ${want} Hz` } : null;
  const listed = freqAskRow(e, u, want);
  if (listed) return { ask: true, kind: "listed", why: listed.why };
  const code = hzOfCode(e);
  if (code && code !== want) return { out: true, kind: "code", why: `mã ${e.key} đuôi "/${code === 60 ? 6 : 5}" là bản ${code} Hz (quy luật đo trên tờ hãng Baudouin: 87 / 87 mã đọc được tốc độ khớp đuôi), HSMT yêu cầu ${want} Hz` };
  const all = [...(e?.uses || []), ...twinUses], known = all.map(hzOfRow).filter(Boolean);
  if (known.some((f) => f === want)) return null;
  const run = ownSheetRun(e, sheets, sup);
  if (run && run.hz !== want) return { out: true, kind: "sheet", why: `tờ hãng của chính model ${e.key} (${run.at.supplierId} [${run.at.n}]) chỉ ghi ${run.rpm} v/p (${run.hz} Hz), HSMT yêu cầu ${want} Hz` };
  // KHÔNG đối xứng (Khoa 24/11/2026): danh mục NCC mặc định 50 Hz, nên ở gói 60 Hz dòng không ghi tần số của động cơ chỉ thấy bản
  // 50 Hz (≥ 2 dòng) vẫn LOẠI như trước; giữ lại thì hàng nghìn dòng 50 Hz lẫn vào gói 60 Hz. Gói 50 Hz thì giữ, cần xác nhận.
  if (want === 60 && known.length >= 2) return { out: true, kind: "only50", why: `dòng không ghi tần số; các dòng khác của động cơ chỉ ghi 50 Hz (${known.length} dòng), HSMT yêu cầu 60 Hz` };
  const maker = all.filter((x) => hzOfRow(x) && isEngineMakerOf(e, sup.get(x.supplierId)));
  if (maker.length) return { ask: true, kind: "makerList", why: `cần xác nhận tần số: dòng không ghi tần số; tài liệu hãng (${[...new Set(maker.map((x) => `${x.supplierId} [${x.n}]`))].join(", ")}) chỉ liệt kê ${hzOfRow(maker[0])} Hz, chưa đủ để loại` };
  if (known.length >= 2) return { ask: true, kind: "others", why: `cần xác nhận tần số: dòng không ghi tần số; NCC khác chỉ ghi ${known[0]} Hz` };
  return null;
}
// Tần số viết tách khỏi "Hz": "50 (Hz)", "50 ± 0,5 Hz", "(50 ± 0,2) Hz", "50 ± 1% Hz" (soát #1463, 6 gói) đọc như "50 Hz".
const FREQ_SPLIT = /(?<![\d.,])(50|60)\s*(?:(?:±|\+\s*\/\s*-)\s*\d+(?:[.,]\d+)?\s*%?\s*)?\)?\s*\(?\s*(hz|hertz)\b\)?/gi;
const freqText = (t) => String(t ?? "").replace(FREQ_SPLIT, "$1 $2");
export function freqOfHsmt(text) {
  const t = freqText(text);
  // "hertz" too; a pair of the same figure ("50 Hz / 50 Hz") is one frequency, not both (Codex R235).
  let f50 = /\b50\s?(?:hz|hertz)\b/i.test(t), f60 = /\b60\s?(?:hz|hertz)\b/i.test(t);
  for (const m of String(t).matchAll(FREQ_PAIR)) if (/hz|hertz/i.test(m[0]) && /50/.test(m[0]) && /60/.test(m[0])) f50 = f60 = true;
  return f50 && !f60 ? 50 : f60 && !f50 ? 60 : null;
}
// The HSMT writes no frequency at all (neither one nor both): a Vietnamese package is 50 Hz by default (Khoa 10/12/2026).
export function freqSilentOf(text) {
  const t = freqText(text);
  return !/\b(?:50|60)\s?(?:hz|hertz)\b/i.test(t) && ![...t.matchAll(FREQ_PAIR)].some((m) => /hz|hertz/i.test(m[0]));
}
// Câu cấm tổ máy lắp ráp OEM (goi-y-oem-dong-bo, Khoa duyệt 12/12/2026; IB2400367420 "tổ máy lắp ráp OEM không được chấp nhận",
// IB2600395994 "không chấp nhận lắp ráp dạng OEM"). Chỉ câu CẤM: "chứng nhận OEM", "thương hiệu của nhà tổ hợp chính thức (OEM)",
// "phụ tùng OEM" không phải. → { quote: dòng nguyên văn } hoặc null. `candidates` xếp sau dòng mà NCC không phải hãng của động cơ.
const OEM_BAN = [
  /(?:tổ\s*máy\s*(?:phát\s*điện\s*)?lắp\s*ráp(?:\s*(?:dạng|kiểu|theo)?\s*OEM)?|lắp\s*ráp\s*(?:dạng|kiểu|theo)?\s*OEM|\bOEM\s*(?:assembl\w*|lắp\s*ráp))\s*(?:là\s*|sẽ\s*)?(?:không|ko)\s*(?:được\s*)?(?:chấp\s*nhận|chấp\s*thuận)/iu,
  /(?:không|ko)\s*(?:được\s*)?(?:chấp\s*nhận|chấp\s*thuận|chào)\s*(?:các\s*)?(?:tổ\s*máy\s*(?:phát\s*điện\s*)?)?(?:lắp\s*ráp\s*(?:dạng|kiểu|theo)?\s*OEM|\bOEM\b|tổ\s*máy\s*lắp\s*ráp)/iu,
];
export function oemBanOf(text) {
  for (const l of String(text || "").normalize("NFC").split(/\n/)) {
    if (!OEM_BAN.some((re) => re.test(l))) continue;
    // `clause`: vế câu (cắt ở ";") có chữ cấm, để ghi chú của dòng ứng viên không cắt mất nó.
    const clause = l.split(";").find((p) => OEM_BAN.some((re) => re.test(p)))?.trim() || l.trim();
    return { quote: l.trim(), clause };
  }
  return null;
}
// Dòng nói về thiết bị đóng cắt / tủ điện, hoặc kể hãng thiết bị điện (Schneider, Clipsal…): tên hãng trên dòng đó không tính.
export const SWITCHGEAR_LINE = /(?<![\p{L}\d])(?:M?CCB|ACB|MCB|RCCB|RCBO|ELCB|ATS|CB)(?![\p{L}\d])|aptomat|[áa]t\s*t[ôo]\s*m[áa]t|c[ầa]u\s*dao|c[ôo]ng\s*t[ắa]c\s*t[ơo]|contactor|kh[ởo]i\s*đ[ộo]ng\s*t[ừu]|t[ủu]\s*(?:đi[ệe]n|ATS|ph[âa]n\s*ph[ốo]i|chuy[ểe]n\s*đ[ổo]i)|Schneider|Clipsal|Legrand|Chint|Hager|Socomec|circuit\s*breaker|switchgear/iu;
export function hintsOf(text, extra = "", sizing = null) {
  // A run of one part of a size (partSizesOf): the part's own text.
  if (sizing?.size?.part) ({ text, sizing } = runTextOf(text, sizing));
  const t =`${technicalPart(text)}\n${String(extra ?? "").normalize("NFC")}`;
  // Hãng nêu ở dòng thiết bị đóng cắt / tủ điện ("MCCB … tương đương các hãng: Mitsubishi, Schneider, Clipsal, LS", IB2600626251;
  // diem-hsmt-2, Khoa 14/12/2026) không phải hãng động cơ / đầu phát: bỏ các dòng đó khi tìm tên hãng.
  const tMake = t.split("\n").filter((l) => !SWITCHGEAR_LINE.test(l)).join("\n");
  const names = (list) => list.filter(([re]) => re.test(tMake)).map(([, n]) => n);
  const ctrl = CAT.CONTROLLERS.filter((c) => c.word.test(t)).map((c) => c.brand);
  for (const c of CAT.controllersIn(t)) if (!ctrl.includes(c.brand)) ctrl.push(c.brand);
  const sized = sizing?.sizes?.length > 1 ? minsForSize(technicalPart(text), sizing.size, sizing.sizes, extra) : null;
  // Đặc thù hãng động cơ (Khoa 18/11/2026, engine-traits.mjs): a term of one engine make in the HSMT's engine requirements
  // (E-TVCS → Kubota) → only that make (rule 1, candidates / check / rankConfigs); written with "hoặc tương đương" → that
  // make counts as named (points, no filter: Khoa câu 3); a controller term (PowerCommand, EMCP…) → that controller,
  // the engine make untouched (rule 5).
  // The ban on an OEM set of a tender of several sizes: of the size whose lines (or the lines common to every size) state it
  // (soát #1525 L4), not of every size.
  const oemText = sizing?.sizes?.length > 1 ? sizeTextOf(text, sizing.size, sizing.sizes)?.all ?? t : t;
  const trait = ET.filterOf(t), oemBan = oemBanOf(oemText);
  const engineMakes = names(CAT.ENGINE_BRANDS);
  for (const m of [trait.engineMake, ...trait.unused.filter((u) => u.equivalent && u.at === "engine").map((u) => u.makeName)]) if (m && !engineMakes.includes(m)) engineMakes.push(m);
  // Tỉ số nén ≥ / ≤ / khoảng cho bước chọn ứng viên (phương án đo, chờ điều phối quyết): yêu cầu code đọc của lượt (comprReqOfRun);
  // số trơ giữ luật cũ (compr / comprExact).
  const cq = comprReqOfRun(text, sizing).req;
  // Yêu cầu điều tốc / cách điện / IP / kích từ / tăng áp / dao động điện áp cho điểm bước chọn ứng viên (diem-thong-so-chuan, spec-wants.mjs).
  const wants = SW.wantsOf(technicalPart(text));
  return { ...(cq && cq.kind !== "exact" ? { comprReq: cq } : {}), ...(Object.keys(wants).length ? { wants } : {}), engineMakes, trait, altMakes: names(CAT.ALT_BRANDS), ctrlMakes: ctrl, ctrlModels: CAT.controllersIn(t).filter((c) => c.model).map((c) => CAT.keyOf(c.model)),
    freq: freqOfHsmt(t), ...(freqSilentOf(t) ? { freqSilent: true } : {}), ...(oemBan ? { oemBan } : {}), phase: phaseOf(t), cylLayout: cylLayoutOf(t), fuel: fuelOfHsmt(technicalPart(text)).fuel, madeRule: partOriginOfHsmt(text), ...squashTokens(t), ...engineMins(t), ...comprOf(t), ...(sized ? { multiSize: true, ...sized.mins } : {}), ...(sized?.note ? { sizeNote: sized.note } : {}) };
}
// The engine minimums the HSMT states ("Dung tích xy lanh ≥ 11,05 L", "Tối thiểu 06 xi lanh"), one value each: a tender
// of several gensets that gives two values is left alone. candidates() ranks an engine a source shows below them lower
// (2026-11-03: the 11 best rows were 8.9-10.3 L engines for a tender asking 11.05 L).
// A webform table or an OCR page often comes as one line of thousands of characters ("… Đạt Không đạt 3 Công suất liên
// tục ≥ 12.5 ±0.5KVA Đạt Không đạt 4 Công suất tối đa ≥ 13.8 kVA …", 2026-11-04 regression: 1 in 6 HSMT has a line over
// 300 characters). Its rows are split again before a row number or a section mark followed by a word ("4 Công suất",
// "III Yêu cầu đối với đầu phát", "- Tần số"), not before a figure with its unit ("≥ 8 Lít"). OCR's "500K VA" / "2.000k W"
// is kVA / kW.
const UNIT_WORD = /^(?:l[íi]t|lit|kw|kva|kg|hz|v[òo]ng|gi[ờo]|ph[úu]t|n[ăa]m|th[áa]ng|ng[àa]y|m[ée]t|b[ộo]|c[áa]i|chi[ếe]c|m[áa]y|pha|d[âa]y|xi|xy|t[ấa]n|l[ầa]n|c[ấa]p|ampe|volt|độ)$/i;
export function unflatten(t) {
  // Vietnamese text of a PDF or a web page is often decomposed (NFD: "a" + a combining mark): every pattern here is of the
  // composed letters (2026-11-12 audit: a decomposed tender gave no or wrong minimums).
  return String(t ?? "").normalize("NFC").replace(/(\d)\s*([kK])\s+(VA|W)\b/g, "$1 $2$3").split("\n").map((l) => (l.length <= 300 ? l
    : l.replace(/\s(?=(?:[IVX]{1,4}|[A-H])\s+\p{Lu}\p{Ll})/gu, "\n").replace(/\s(?=-\s+\p{Lu})/gu, "\n")
      .replace(/(?<![≥≤<>=:±~\/×]\s*)\s(\d{1,2}(?:\.\d{1,2})*\.?)\s+(?=(\p{Lu}\p{Ll}+))/gu, (all, n, w) => (UNIT_WORD.test(w) ? all : `\n${n} `)))).join("\n");
}
// The part of the genset a section of the HSMT is about, by its heading ("II Yêu cầu đối với động cơ", "III" / "Yêu cầu
// đối với đầu phát điện", "* Đầu phát"): a heading has a mark (roman numeral, letter, number, bullet) or "Yêu cầu" /
// "Thông số" before the part, and nothing after it but a few words (a row "Động cơ: 4 thì" is not one).
const SECTION = /^\s*(?:(?:[IVX]{1,4}|[A-H]|\d{1,2}(?:\.\d{1,2})*)[.):]?\s+|[*+•-]\s*)?(?:(?:yêu cầu|thông số|đặc tính)(?: kỹ thuật)?(?: (?:đối với|về|của|cho))?\s+)?(đầu phát|alternator|động cơ|engine|tổ máy|máy phát điện|genset|bộ điều khiển|hệ thống điều khiển|tủ điều khiển|vỏ)[^:\d\n]{0,40}:?\s*$/i;
export function sectionsOf(text) {
  const out = [], L = String(text).split("\n");
  let at = 0;
  L.forEach((l, i) => {
    const h = /^\s*(?:[IVX]{1,4}|[A-H])\s*$/.test(l) && L[i + 1] ? `I ${L[i + 1]}` : l;
    const m = h.length <= 80 && /^\s*([IVX]{1,4}|[A-H]|\d|[*+•-]|yêu|thông|đặc)/i.test(h) && h.match(SECTION);
    if (m) out.push({ at, kind: /đầu phát|alternator/i.test(m[1]) ? "alt" : /động cơ|engine/i.test(m[1]) ? "engine" : "genset" });
    at += l.length + 1;
  });
  return (i) => { let k = "genset"; for (const s of out) { if (s.at > i) break; k = s.kind; } return k; };
}
// The sections of a tender that is also for a forklift, a crane...: a heading "3.2.1. Yêu cầu về kỹ thuật cụ thể cho xe nâng"
// opens the text of that equipment up to the next heading of the same kind ("3.2.2. ... cho máy phát điện"). Its lines are
// blanked (the same number of lines): its cylinders and displacement ("≥ 4/3318cm3" of a forklift) are not the genset's.
const EQ_HEAD = /^\s*(?:\d+(?:\.\d+)*\.?|[IVX]+\.|[A-H]\.)\s*(?:yêu cầu|thông số|đặc tính)[^\n]{0,60}?\b(?:cho|của|đối với)\s+(.{3,80})$/i;
const EQ_OTHER = /xe nâng|cầu trục|forklift|\bcrane\b|xe cẩu|xe tải|ô tô|thang máy|máy xúc|máy ủi|máy nén khí|máy bơm|xe chuyên dùng/i;
export function withoutOtherEquipment(t) {
  let other = false;
  return String(t ?? "").split("\n").map((l) => {
    const h = l.length <= 160 && l.match(EQ_HEAD);
    if (h) other = EQ_OTHER.test(h[1]) && !/máy phát|tổ máy|genset|generator/i.test(h[1]);
    return other ? "" : l;
  }).join("\n");
}
const AT_LEAST = /≥|>=|tối thiểu|ít nhất|không (nhỏ|thấp|bé) hơn|trở lên/i, MAXIMUM = /≤|<=|<(?!=)\s*\d|tối đa|không (lớn|vượt|quá)|(?<!không\s)(?:nhỏ hơn|dưới)\s*:?\s*\d/i;
const DISP_W = /dung t[íi]ch|displacement/i, TANK_W = /bình|bồn|thùng|két|nhớt|nước|nhiên liệu|tank|dầu|ắc quy|làm mát|\bmát\b|bôi trơn|coolant|lubric|\boil\b/i;
// The displacement of the engine, by its label (2026-11-12 audit: "Tổng dung tích làm mát ≥ 55 L" was read as the cylinders').
// A label of a displacement that names neither the cylinders nor the engine is not read.
const DISP_LABEL = /dung t[íi]ch\s*(?:t[ổo]ng\s*)?(?:c[ủu]a\s*)?(?:c[áa]c\s*)?(?:xi|xy|x)(?:[\s-]?lanh|-)|dung t[íi]ch[^\n]{0,30}?(?:xi|xy)[\s-]?lanh\b|dung t[íi]ch\s+(?:c[ủu]a\s+)?(?:[đd][ộo]ng c[ơo]|bu[ồo]ng [đd][ốo]t)|dung t[íi]ch\s*(?:piston|pit\s?t[ôo]ng)|dung t[íi]ch\s*x\s*l\s*nh|displacement|swept volume/i;
// A bare "dung tích" in the clause of a tank, however far ("Thùng thép đặt trong vỏ cách âm, dung tích ≥ 55 lít", IB2300245748).
const tankNear = (cell) => {
  const m = cell.match(DISP_LABEL) || cell.match(/(?:t[ổo]ng\s+)?dung t[íi]ch/i);
  if (!m) return false;
  // A label that names the cylinders looks within its own clause: "… khí làm mát; 1.500 vòng/phút; dung tích xy lanh >4,087 lít"
  // (IB2300163186) is no coolant's. A bare "dung tích" keeps the wider look ("Bình nhiên liệu …; dung tích ≤ 25 lít" is the tank's).
  const after = m.index + m[0].length, stop = cell.indexOf(";", after), named = /(?:xi|xy)[\s-]?lanh/i.test(m[0]);
  if (TANK_W.test(cell.slice(Math.max(0, m.index - 25, named ? cell.lastIndexOf(";", m.index) + 1 : 0), Math.min(after + 25, named && stop >= 0 ? stop : cell.length)))) return true;
  const bare = !/(?:xi|xy)[\s-]?lanh|displacement/i.test(cell.slice(m.index, m.index + m[0].length + 12));
  // Only the words of a vessel: TANK_W also has "nước", "làm mát", "dầu", which an engine clause names ("làm mát bằng nước, ≥ 3 xi lanh, dung tích ≥ 2,3 lít").
  return bare && /th[ùu]ng|b[ồo]n\b|b[ìi]nh\b|k[ée]t\b|\btank\b/i.test(cell.slice(Math.max(cell.lastIndexOf(";", m.index), cell.lastIndexOf(":", m.index), 0), m.index));
};
// "Tổng dung tích ≥ 19.6 lít" among the lines of the cylinders (bore, stroke, piston, compression ratio) is the engine's.
const DISP_BARE = /^(?:.*\s)?(?:t[ổo]ng\s+)?dung t[íi]ch\s*(?::|≥|≤|<|>|\d|$)/i, ENGINE_LINES = /(?:xi|xy)[\s-]?lanh|piston|h[àa]nh tr[ìi]nh|đ[ườu]*ng k[ií]nh|t[ỷy] s[ốo] n[ée]n|compression|\bbore\b|\bstroke\b/i;
// The label of the count of cylinders ("Số xi lanh", "Số xy-lanh", "Số lượng xi lanh", "Số cylinder", "Number of cylinders").
const CYL_LABEL = /(?:s[ốo]\s*(?:l[ưu][ợo]ng\s*)?(?:xi|xy)[\s-]*lanh|s[ốo]\s*cylind(?:er|re)s?|number\s+of\s+cylinders?)/i;
// A figure that is the engine's number of strokes ("4 kỳ", "4 thì", "4 kì", "4-stroke", "4 cycle"), not a count of cylinders
// (cyl-ky 20/11/2026): a lookahead put right after the figure.
const NOT_STROKE = String.raw`(?!\s*-?\s*(?:k[ỳìyi]|th[ìi]|stroke|cycle)(?![a-zà-ỹ]))`;
// "Động cơ diesel 4 thì, 6 xy lanh, thẳng hàng" / "Kiểu: 6 xylanh, 4 thì": the count inside a line that describes the engine.
// Not after a bore, a stroke or a displacement, not a line of choices ("6 hoặc 8 xi lanh"), nor another vehicle's engine.
function inlineCyl(line) {
  // "Động cơ CUMMINS hoặc tương đương; … 6 xylanh" (IB2500114642) is no line of choices of the count. Same length: positions stay.
  line = line.replace(/ho[ặa]c\s+t[ươ]+ng\s+đ[ươ]+ng/gi, (x) => " ".repeat(x.length));
  if (!/đ[ộo]ng c[ơo]|\bth[ìi]\b|\bk[ỳy]\b|ki[ểe]u|lo[ạa]i|engine|diesel|k[ếe]t c[ấa]u|c[ấa]u h[ìi]nh|th[ẳa]ng\s*h[àa]ng|ch[ữu]\s*V\b|b[ốo] tr[íi]/i.test(line)) return null;
  if (/ho[ặa]c|\bor\b|xu[ồo]ng|\bt[àa]u\b|ca\s*n[ôo]|xe\s+(?:n[âa]ng|t[ảa]i|c[ẩa]u)/i.test(line)) return null;
  // Not a figure glued to a letter: "5 | S6 xy lanh, kiểu b tri > 4 thắng hàng" (IB2400313681, OCR of "Số") is no 6 cylinders;
  // nor a line that gives the count with a sign before the layout ("> 4 thắng hàng"): the count is that least, read above.
  if (/(?:≥|>=|>|tối thiểu)\s*0?\d{1,2}\s*,?\s*(?:th[ẳắa]ng\s*h[àa]ng|(?:h[ìi]nh\s*)?ch[ữu]\s*V\b)/i.test(line)) return null;
  const all = [...line.matchAll(/(?<![\d×*\/-]\s?)(?<![\p{L}\d.,]|\bx\s?)0?(\d{1,2})\s*(?:xi|xy)[\s-]?lanh/giu)]
    .filter((m) => !/(?:đ[ườu]*ng k[ií]nh|h[àa]nh tr[ìi]nh|dung t[íi]ch|bore|stroke)[^\d]{0,15}$/i.test(line.slice(Math.max(0, m.index - 30), m.index)));
  return all.length && all.every((m) => m[1] === all[0][1]) ? all[0] : null;
}
// ---------- Tỉ số nén HSMT ghi trơ = số chính xác (Khoa 20/11/2026, IB2600603983: "sửa luật để kiểm tra tỉ số nén nếu hsmt
// ghi trơ") ----------
// Each line of the HSMT that gives the compression ratio: { x, kind, line }. kind "exact" = the figure alone ("14 : 01",
// "Tỷ số nén | 17.3:1", "Tỉ số nén: 16:1"), "min" (≥ > tối thiểu…), "max" (≤ < tối đa…), "band" (two figures, khoảng, ±,
// ~), "ref" (the engine of goods for reference: "tham khảo", "tương đương", "tương tự" about the ratio itself; see push()).
// "Nêu cụ thể" / "Ghi rõ" / "Theo tiêu chuẩn nhà sản xuất" give no figure and no entry. The value is the label's own cell,
// else the next line when it is only that value (a table cell wrapped: "Tỉ số nén" / "≥ 20:1"). Figures out of 5–30
// (OCR "175:1") are not read.
// Not a "compression ratio limiter" (IB2300270603 writes "Compression ration limiter : 20:1"), a part, not the ratio.
// "Tỷ lệ nén" / "Tỉ lệ nén" is the same ratio (doc-nen-xuat-xu 13/12/2026: IB2300116009 "Động cơ - tỷ lệ nén: 15:1", IB2400027592,
// IB2300255495 "tỷ lệ nén 18:01" were read as no line).
const COMPR_LABEL = /t[ỉỷiy]\s*(?:s[ốo]|l[ệe])\s*n[ée]n|compression\s*ration?\b(?!\s*limiter)/i;
const COMPR_LABEL_G = new RegExp(COMPR_LABEL.source, "gi");
const COMPR_FIG = String.raw`(\d{1,2}(?:[.,]\d{1,2})?)`;
// The end of a figure: not another digit, nor a decimal part ("16,0"); a full stop or a comma that ends the sentence may follow
// ("Tỷ số nén 13.1:1.", "tối thiểu 16,0:1.": doc-nen-xuat-xu 13/12/2026, these lines were read as none).
const FIG_END = String.raw`(?!\d|[.,]\d)`;
const COMPR_VAL = new RegExp(String.raw`^[\s|:.\-–(]*(?:l[àa]\s+)?(≥|>=|>|≤|<=|<|t[ốo]i\s*thi[ểe]u|t[ốo]i\s*đa|kho[ảa]ng|~|±)?\s*[:(]?\s*${COMPR_FIG}(?:\s*:\s*0?1)?${FIG_END}`, "i");
// The value alone on the next line: with its sign, its ":1" or a decimal part (a bare "5" there is the next row's number).
const COMPR_NEXT = new RegExp(String.raw`^[\s|:.\-–(]*(?:≥|>=|>|≤|<=|<|t[ốo]i\s*thi[ểe]u|t[ốo]i\s*đa|kho[ảa]ng|~|±)\s*[:(|]?\s*\d|^[\s|:.\-–(]*\d{1,2}(?:[.,]\d{1,2})?\s*:\s*0?1${FIG_END}|^[\s|:.\-–(]*\d{1,2}[.,]\d{1,2}${FIG_END}`, "i");
// A least / a most in words too: "Lớn hơn hoặc bằng 18:1" (IB2400121273), "Không nhỏ hơn 8.5:1" (IB2300305914); "không lớn hơn",
// "không quá" a most. "Không nhỏ hơn" is a least, not "nhỏ hơn" (the lookbehinds).
const COMPR_MIN = /≥|>|t[ốo]i\s*thi|ho[ặa]c\s*(t[ốo]t|cao|l[ớo]n)\s*h[ơo]n|tr[ởo]\s*l[êe]n|\bmin|(?<!kh[ôo]ng\s*)(?:l[ớo]n|cao)\s*h[ơo]n|kh[ôo]ng\s*(?:nh[ỏo]|th[ấa]p|b[ée])\s*h[ơo]n|kh[ôo]ng\s*d[ưu][ớo]i/i;
const COMPR_MAX = /≤|<|t[ốo]i\s*đa|\bmax|(?<!kh[ôo]ng\s*)(?:nh[ỏo]|th[ấa]p|b[ée])\s*h[ơo]n|kh[ôo]ng\s*(?:l[ớo]n|cao)\s*h[ơo]n|kh[ôo]ng\s*(?:v[ưượ]+t\s*)?qu[áa]/i;
// A least / a most in words that is strict ("lớn hơn 17:1", "nhỏ hơn 18:1"); "… hoặc bằng" is not.
const COMPR_STRICT_W = { min: /(?<!kh[ôo]ng\s*)(?:l[ớo]n|cao)\s*h[ơo]n(?!\s*ho[ặa]c\s*b[ằa]ng)/i, max: /(?<!kh[ôo]ng\s*)(?:nh[ỏo]|th[ấa]p|b[ée])\s*h[ơo]n(?!\s*ho[ặa]c\s*b[ằa]ng)/i };
// Words that make the line's figure a reference, not a requirement ("tham khảo", "tương đương", "tương tự").
const COMPR_SOFT = /tham\s*kh[ảa]o|t[ươ]+ng\s*(đ[ươ]+ng|t[ựu])/i;
// A note of the whole line ("thông số tham khảo", "các thông số kỹ thuật ( tham khảo)"), or a line that is only such a note (the
// rest of a wrapped table cell: "(tham khảo)").
const COMPR_SOFT_LINE = /th[ôo]ng\s*s[ốo][^;|]{0,30}?tham\s*kh[ảa]o/i;
const COMPR_SOFT_ONLY = /^[\s|(*\-–]*(?:ho[ặa]c\s*)?(?:(?:c[áa]c\s*)?th[ôo]ng\s*s[ốo]\s*)?(?:ch[ỉi]\s*)?(?:mang\s*t[íi]nh\s*)?(?:đ[ểe]\s*)?(?:tham\s*kh[ảa]o|t[ươ]+ng\s*(?:đ[ươ]+ng|t[ựu]))[\s).|*]*$/i;
export function comprLines(t) {
  const L = withoutOtherEquipment(unflatten(t)).split("\n").map((l) => l.replace(/[ \t ]{2,}/g, " ")), out = [];
  L.forEach((line, i) => {
    // Every label of the line, each with the text up to the next one (doc-nen-xuat-xu 13/12/2026): "Động cơ - xilanh, tỉ số nén,
    // điều tốc: Số xilanh ≥ 3; tỉ số nén ≤ 17:1" (IB2200053768) names the ratio first in the row's label, its value after the second.
    const labels = [...line.matchAll(COMPR_LABEL_G)];
    if (!labels.length) return;
    const seen = new Set();
    labels.forEach((m, k) => {
      const last = k === labels.length - 1, head = line.slice(0, m.index);
      let cell = line.slice(m.index + m[0].length, last ? line.length : labels[k + 1].index).replace(/^\s*\((?:C|yêu cầu tối thiểu)\)\s*\)?/i, (s) => (/t[ốo]i\s*thi/i.test(s) ? " tối thiểu " : " "));
      // "Số xilanh và tỷ số nén: 6 xilanh; tỷ số nén > 17.5:1" (IB2300046231): số đầu là số xi lanh, giá trị ở nhãn kế tiếp.
      if (/^[\s:|]*\d{1,2}\s*(?:xi|xy)[\s-]?lanh/i.test(cell)) return;
      // The label alone: the value on the next line, when that line is the value and nothing else of a row.
      // A sign left on the label's line ("Tỷ số nén: ≥" / "17:1") stays with the figure. Only the line's last label: an earlier one
      // without a figure is the row's label, its value is after the next.
      let next = false;
      if (last && !/\d/.test(cell) && !/n[êe]u|ghi\s*r[õo]|theo/i.test(cell) && COMPR_NEXT.test(L[i + 1] || "") && !/[a-zà-ỹ]{4}/i.test(String(L[i + 1]).replace(/t[ốo]i\s*(thi[ểe]u|đa)|kho[ảa]ng|đ[ạa]t|kh[ôo]ng|b[ắa]t\s*bu[ộo]c|ho[ặa]c|t[ốo]t|h[ơo]n/gi, ""))) { cell = ` ${(cell.match(/≥|>=|>|≤|<=|<|t[ốo]i\s*thi[ểe]u|t[ốo]i\s*đa/i) || [""])[0]} ${L[i + 1]}`; next = true; }
      const v = cell.match(COMPR_VAL);
      // "≥ | 18.5:1" (a table cell of the sign, then the figure).
      const v2 = !v && cell.match(new RegExp(String.raw`^[\s|:]*(≥|>=|>|≤|<=|<)\s*\|?\s*${COMPR_FIG}\s*:\s*0?1${FIG_END}`, "i"));
      // A ratio further on in the cell ("Tỷ số nén (C) | ≥16,0:1", "tỷ số nén 17:1, dung tích …", "Lớn hơn hoặc bằng 18:1").
      const hit = v || v2 || cell.match(new RegExp(String.raw`^[^\d\n]{0,25}?(≥|>=|>|≤|<=|<|t[ốo]i\s*thi[ểe]u|t[ốo]i\s*đa)?\s*${COMPR_FIG}\s*:\s*0?1${FIG_END}`, "i"));
      if (hit) push(hit[1], hit[2], cell, i, head, next);
    });
    function push(sign, fig, cell, i, head, next) {
      const x = Number(String(fig).replace(",", "."));
      if (!(x >= 5 && x <= 30)) return;
      const s = String(sign || "").toLowerCase();
      // The words before the figure and just after it, up to the end of its cell ("17,1:1 hoặc tốt hơn"), not the next
      // figure of the line ("Tỷ số nén: 16.8; Dung tích xilanh (L): > 10.34").
      const at = cell.indexOf(fig), pre = `${s} ${cell.slice(0, Math.max(0, at))}`, post = cell.slice(at + fig.length).split(/[|;]/)[0].slice(0, 30);
      // Two ratios in the cell ("≥ 13:1 và ≤ 18:1"), or a band word.
      const two = (cell.split(/[;]/)[0].match(new RegExp(String.raw`\d{1,2}(?:[.,]\d{1,2})?\s*:\s*0?1${FIG_END}`, "g")) || []).length > 1;
      // A reference only when the words are of the ratio itself (doc-nen-xuat-xu 13/12/2026; 11 lines were "ref" for a "hoặc tương
      // đương" of the line around them, about another part: IB2300046353 "Aptomat … LS hoặc tương đương" under "tỷ số nén ≥ 18.9:1"):
      // its own words up to the end of its clause ("Tỷ số nén: Tương đương 14.6:1"), "tham khảo" before the label on the line
      // ("Động cơ (hãng, thông số tham khảo): …"), a note of the line's figures ("…; tỉ số nén 17.0:1; … (thông số tham khảo)."), or
      // a line around it that is only such a note. "Thương hiệu EU hoặc G7 hoặc tương đương, …; tỉ số nén ≥ 17.5:1" is a least.
      const own = `${pre} ${post}`, around = [L[i - 1], next ? L[i + 2] : L[i + 1]].map((l) => String(l || "").trim());
      const ref = COMPR_SOFT.test(own) || /tham\s*kh[ảa]o/i.test(head) || COMPR_SOFT_LINE.test(L[i]) || around.some((l) => l && l.length <= 40 && COMPR_SOFT_ONLY.test(l));
      // Bản đọc ghi rõ dấu so sánh trước số bị mất (IB2300343208, IB2400564384): không phải số ghi trơ.
      const kind = ref ? "ref"
        : /k[ýy]\s*hi[ệe]u\s*so\s*s[áa]nh/i.test(cell.slice(at)) ? "lost"
        : two || /kho[ảa]ng|~|±|đ[ếe]n|\bt[ừu]\b/i.test(own) || /^\s*[-–÷]\s*\d/.test(post) ? "band"
        : COMPR_MIN.test(own) ? "min" : COMPR_MAX.test(own) ? "max" : "exact";
      // Dấu so sánh chặt (">" / "<", "lớn hơn" / "nhỏ hơn"; không "≥" / "≤" / "tối thiểu" / "… hoặc bằng"), cho bước chấm (comprReqOf).
      const strict = kind === "min" ? (/(^|[^≥>])>(?!=)/.test(pre) || COMPR_STRICT_W.min.test(pre)) && !/≥|>=|t[ốo]i\s*thi|tr[ởo]\s*l[êe]n|ho[ặa]c/i.test(own)
        : kind === "max" ? (/(^|[^≤<])<(?!=)/.test(pre) || COMPR_STRICT_W.max.test(pre)) && !/≤|<=|t[ốo]i\s*đa|ho[ặa]c/i.test(own) : false;
      // One entry per figure and kind of a line (its row's label and its value may both lead to it).
      const k = `${x}|${kind}`;
      if (seen.has(k)) return;
      seen.add(k);
      out.push({ x, kind, line: L[i].trim(), ...(strict ? { strict } : {}), ...(kind === "band" ? { ends: comprEnds(cell) } : {}) });
    }
  });
  return out;
}
// Hai đầu của một yêu cầu khoảng, chỉ khi chữ ghi rõ: "17 ± 0,5" (17 − 0,5 … 17 + 0,5), "16 - 18:1", "từ 16 đến 18", "≥ 13:1 và ≤ 18:1"
// (đúng hai số 5–30 trong vế đầu của ô, ";" kết thúc vế). "khoảng 17", "~17" (một số) → null: không biết hai đầu, không chấm.
function comprEnds(cell) {
  const seg = String(cell || "").split(";")[0].replace(/(\d),(\d)/g, "$1.$2");
  const pm = seg.match(/(\d{1,2}(?:\.\d{1,2})?)\s*(?::\s*0?1(?!\d|\.\d))?\s*±\s*(\d{1,2}(?:\.\d{1,2})?)/);
  if (pm) { const a = Number(pm[1]), d = Number(pm[2]); return a >= 5 && a <= 30 && d > 0 && d < a ? [Math.round((a - d) * 100) / 100, Math.round((a + d) * 100) / 100] : null; }
  const xs = [...new Set((seg.replace(/(\d)\s*:\s*0?1(?!\d|\.\d)/g, "$1 ").match(/\d+(?:\.\d+)?/g) || []).map(Number))].filter((x) => x >= 5 && x <= 30);
  return xs.length === 2 ? [Math.min(...xs), Math.max(...xs)] : null;
}
// Yêu cầu tỉ số nén của lượt cho bước chấm (Khoa 13/12/2026: "nếu không thỏa yêu cầu tỉ số nén phải đánh là không đạt"): mọi dòng
// comprLines trừ "tham khảo / tương đương" (giữ như trước: không chấm). Mọi dòng phải nói CÙNG một yêu cầu (cùng dạng, cùng số đến
// độ làm tròn); hai yêu cầu khác nhau, dòng mất dấu so sánh ("lost"), khoảng không rõ hai đầu → null (không chấm).
// Trả { kind: "exact", x } | { kind: "min", lo, strict } | { kind: "max", hi, strict } | { kind: "band", lo, hi }, kèm `line` (dòng đầu,
// nguyên văn của HSMT đã gộp khoảng trắng) và `lines`.
export function comprReqOf(list) {
  const rel = (list || []).filter((c) => c.kind !== "ref");
  if (!rel.length || rel.some((c) => c.kind === "lost" || (c.kind === "band" && !c.ends))) return null;
  const reqs = rel.map((c) => (c.kind === "exact" ? { kind: "exact", x: c.x } : c.kind === "min" ? { kind: "min", lo: c.x, strict: !!c.strict }
    : c.kind === "max" ? { kind: "max", hi: c.x, strict: !!c.strict } : { kind: "band", lo: c.ends[0], hi: c.ends[1] }));
  const same = (a, b) => a == null ? b == null : b != null && sameCompr(a, b);
  const one = reqs.every((q) => q.kind === reqs[0].kind && !!q.strict === !!reqs[0].strict && same(q.x, reqs[0].x) && same(q.lo, reqs[0].lo) && same(q.hi, reqs[0].hi));
  return one ? { ...reqs[0], line: rel[0].line, lines: [...new Set(rel.map((c) => c.line))] } : null;
}
// Chữ của yêu cầu: "14:1", "≥ 17:1", "> 17,5:1", "≤ 18:1", "16–18:1".
export const comprReqText = (q) => !q ? "" : q.kind === "exact" ? `${figVi(q.x)}:1` : q.kind === "min" ? `${q.strict ? ">" : "≥"} ${figVi(q.lo)}:1`
  : q.kind === "max" ? `${q.strict ? "<" : "≤"} ${figVi(q.hi)}:1` : `${figVi(q.lo)}–${figVi(q.hi)}:1`;
// Yêu cầu tỉ số nén của MỘT lượt (một cỡ của gói nhiều cỡ: chỉ dòng gắn được với đúng cỡ đó, sizeTextOf `named`; dòng không gắn
// được cỡ nào thì lượt không có yêu cầu của code và bước chấm giữ cách cũ). `unsized`: các dòng không gắn được, cho báo cáo.
export function comprReqOfRun(hsmtText, sizing = null) {
  const { text, sizing: s } = runTextOf(hsmtText || "", sizing);
  if (s?.sizes?.length > 1) {
    const st = sizeTextOf(text, s.size, s.sizes), own = comprLines(st?.named || ""), all = comprLines(technicalPart(text));
    const ownLines = new Set(own.map((c) => c.line));
    return { req: comprReqOf(own), sized: true, unsized: [...new Set(all.map((c) => c.line).filter((l) => !ownLines.has(l)))] };
  }
  return { req: comprReqOf(comprLines(technicalPart(text))), sized: false, unsized: [] };
}
// The HSMT's compression ratio for the hints: `compr` the one figure all its lines give (null when none or two), and
// `comprExact` when every such line gives it bare (kind "exact"): the ratio is then the one asked, not a least or a most.
export function comprOf(t) {
  const list = comprLines(t), xs = [...new Set(list.map((c) => c.x))];
  const compr = xs.length === 1 ? xs[0] : null;
  return { compr, comprExact: compr != null && list.every((c) => c.kind === "exact") };
}
export function engineMins(t) {
  const { disp, dmax, cyl, cylBare } = engineLists(t), one = (list) => (new Set(list).size === 1 ? list[0] : null);
  // cylExact (Khoa, 2026-11-17: "nếu HSMT ghi rõ 6 thì nên loại 12"): every line that gives the cylinders gives the bare
  // count ("6 xy lanh, bố trí thẳng hàng"), none a least ("≥ 6", "tối thiểu 06 xi lanh", "6 trở lên") or a most: the count
  // is then the one asked, not a minimum, and candidates() leaves out an engine of another count.
  return { minDisp: one(disp), maxDisp: one(dmax), minCyl: one(cyl), cylExact: one(cyl) != null && cylBare.length === cyl.length, ...powerMins(t) };
}
// Every figure of the minimums of the engine the text gives (engineMins takes the one value of each).
export function engineLists(t) {
  // A table laid out in columns puts 40+ spaces between the label and its figure ("Số xilanh      ...      04"): one space.
  t = withoutOtherEquipment(unflatten(t));
  const disp = [], dmax = [], cyl = [], cylBare = [], lines = t.split("\n").map((l) => l.replace(/[ \t ]{2,}/g, " "));
  lines.forEach((line, i) => {
    // A table cell often puts the label on one line and the figure on the next ("Dung tích xi lanh" / "11.051 L").
    // Only a figure with its sign or unit: a number alone is often the row number of the next item ("Số xy lanh: Nêu rõ" / "7").
    // Not a line that has its own label of the count ("8 Số xilanh ≥ 4", IB2200029877: joined to the row above "7 Tỉ số nén ≤ 19"
    // it was taken for a most and left out; hints-audit 2026-11-17).
    const prev = lines[i - 1] || "", alone = !/[a-zà-ỹ]{3}/i.test(line.replace(/l[íi]t|xi|xy|lanh|mm|cc/gi, "")) && /[≥>]|l[íi]t|\bL\b|lanh/i.test(line) && !CYL_LABEL.test(line);
    // "Tổng dung tích" / "8 ≥ 0.79 lít" / "xilanh": the label goes on to the line after the figure.
    const cell = alone ? prev + " " + line + (/^\s*(?:xi|xy)[\s-]?lanh\b/i.test(lines[i + 1] || "") ? " " + lines[i + 1] : "") : line;
    // A largest displacement ("Dung tích xi lanh ≤ 15,2 L", an HSMT written around one engine): 2026-11-03, the best
    // candidates were 19.6 L engines that the agent then marked not met.
    if (MAXIMUM.test(cell)) {
      const m = (DISP_LABEL.test(cell) || (DISP_BARE.test(cell) && ENGINE_LINES.test(lines.slice(Math.max(0, i - 3), i + 4).join(" ")))) && !tankNear(cell) && cell.match(/(?:≤|<=|<(?!=)|tối đa|không (?:lớn|vượt|quá)(?: hơn)?|(?<!không\s)(?:nhỏ hơn|dưới))\s*:?\s*(\d{1,3}(?:[.,]\d{1,3})?)\s*(?:l[íi]t|L)\b(?![/a-z])/i);
      if (m) dmax.push(withTol(Number(m[1].replace(",", ".")), tolAt(cell, m.index + m[0].length), 1));
      // "tối đa" of another figure in the same cell ("dung tích > 1,950 lít; công suất tối đa ≥ 28.6 HP", IB2300046353; "tối đa ≥ 12 KW …;
      // ≥ 3 xilanh", IB2500403535): a least written with its sign next to its own label still counts.
      const near = lines.slice(Math.max(0, i - 3), i + 4).join(" ");
      // A bare "dung tích" only in a cell about the engine that names no vessel ("phun nhiên liệu trực tiếp; dung tích > 1,950 lít" is the
      // engine's; "… vỏ cách âm, có khóa; dung tích ≥ 65 lít" of a fuel tank is not).
      const isDisp = DISP_LABEL.test(cell) ? !tankNear(cell) : DISP_BARE.test(cell) && ENGINE_LINES.test(near) && /đ[ộo]ng\s*c[ơo]|(?:xi|xy)[\s-]?lanh/i.test(cell) && !/th[ùu]ng|b[ồo]n\b|b[ìi]nh\b|k[ée]t\b|\btank\b/i.test(cell);
      const least = isDisp && cell.match(/dung\s*t[íi]ch(?:\s*(?:xi|xy)[\s-]?lanh)?\s*:?\s*(?:≥|>=|>)\s*(\d{1,2}(?:[.,]\d{1,3})?)\s*(?:l[íi]t|L)\b(?![/a-z])/i);
      if (least) disp.push(withTol(Number(least[1].replace(",", ".")), tolAt(cell, least.index + least[0].length), -1));
      // A bare count is a least too when the "most" of the cell is another figure's ("công suất tối đa ≥ 28.6 HP; 1.500 vòng/ phút; 4 xilanh
      // thẳng hàng", IB2300046353; "6 xy lanh xếp thẳng; đường kính xy lanh ≤ 112", IB2400375383). Not when it is the count's ("≤ 3 xi lanh").
      const cylInline = inlineCyl(line), cylOwnMost = cylInline && /(?:≤|<=|<|tối đa|không (?:lớn|vượt|quá)(?: hơn)?|nhỏ hơn|dưới)\s*:?\s*$/i.test(line.slice(0, cylInline.index));
      const cylLeast = cell.match(/(?:≥|>=)\s*:?\s*0?(\d{1,2})\s*(?:xi|xy)[\s-]?lanh/i) || (cylOwnMost ? null : cylInline);
      if (cylLeast && Number(cylLeast[1]) >= 1 && Number(cylLeast[1]) <= 20) cyl.push(Number(cylLeast[1]));
      return;
    }
    // A bare figure is the least the HSMT accepts (Khoa, 2026-11-03), for the engine's displacement and cylinders.
    const near4 = lines.slice(Math.max(0, i - 3), i + 4).join(" "), bare = !DISP_LABEL.test(cell) && DISP_BARE.test(cell) && ENGINE_LINES.test(near4);
    const dl = (DISP_LABEL.test(cell) || bare) && !tankNear(cell) && (AT_LEAST.test(cell) || /dung t[íi]ch\s*(xi|xy)\s?lanh|displacement/i.test(cell));
    const d = dl && cell.match(/(?<![\d.,])(\d{1,2}(?:[.,]\d{1,3})?)\s*(?:l[íi]t|L)\b(?![/a-z])/i);
    // The unit in the label ("Dung tích xy lanh (L) ≥ 4.45") or in cc ("≥ 2.197 cc", "4087 cm3"): 2026-11-04 regression.
    const du = !d && dl && (cell.match(/\((?:l[íi]t|L)\)[^\d\n<≤]{0,20}?(?:≥|>=|>|tối thiểu|:)?\s*(\d{1,2}(?:[.,]\d{1,3})?)(?![\d.,]*\s*(?:mm|cc|cm|kg|%))/i)
      || cell.match(/(?<![\d.,])(\d{1,2}[.,]?\d{3}|\d{3})\s*(?:cc|cm3|cm³)(?![a-z\d])/i)
      // No unit at all ("Dung tích xilanh ≥ 2.5 Đạt Không đạt"): litres, for the cylinders' displacement.
      // Not a cell that also gives the cylinders ("Số xi lanh, dung tích ≥ 3 xi lanh").
      || (/dung t[íi]ch\s*(?:xi|xy)\s?lanh|displacement/i.test(cell) && !/s[ốo]\s*(?:xi|xy)\s?lanh|\d\s*(?:xi|xy)\s?lanh/i.test(cell)
        && cell.match(/dung t[íi]ch[^\d\n]{0,40}?(?:≥|>=|tối thiểu)\s*:?\s*(\d{1,2}(?:[.,]\d{1,3})?)(?![\d.,]|\s*(?:mm|cc|cm|kg|%|kw|kva|l\b|lít|lit|v\b|vòng|rpm|:))/i)));
    // "12,9 L (± 3%)" / "≥ 1,3 (lít) ± 5%": the HSMT accepts a figure that much below the one it gives (2026-11-12 soát ngưỡng:
    // IB2300087393's 12,9 L (± 3%) left out the 12,78 L engines). A plus-or-minus after the figure lowers the minimum by it.
    const tolOf = (m) => { const t = cell.slice(m.index + m[0].length, m.index + m[0].length + 24).match(/^[^\d±+]{0,12}(?:±|\+\s?\/\s?-|\+-)\s*(\d{1,2}(?:[.,]\d+)?)\s*%/); return t ? Number(t[1].replace(",", ".")) / 100 : 0; };
    const lowered = (v, m) => (tolOf(m) ? Math.round(v * (1 - tolOf(m)) * 1000) / 1000 : withTol(v, tolAt(cell, m.index + m[0].length), -1));
    if (d) disp.push(lowered(Number(d[1].replace(",", ".")), d));
    else if (du) disp.push(lowered(/cc|cm/i.test(du[0]) ? Number(du[1].replace(/[.,]/, "")) / 1000 : Number(du[1].replace(",", ".")), du));
    // Not a figure with a decimal part: "Số xilanh, đường kính x hành trình mm: 2.197" (IB2200029975, a table whose values
    // sit one row off) is the displacement, not 2 cylinders (hints-audit 2026-11-17).
    // hints-audit 2026-11-17 (184 gói Phân tích có số xi lanh mà code không đọc): the label "Số xy-lanh", "Số lượng xi lanh",
    // "Số cylinder", "Number of cylinder"; the figure "6L" / "4/L"; the label on the line above "≥ 3 thẳng hàng" (a table cell
    // "Số xy lanh, kiểu bố trí" | "≥ 3 thẳng hàng"); "Động cơ 4 thì, 6 xy lanh, thẳng hàng" inside a line.
    const c = cell.match(/(?:≥|>=|tối thiểu|ít nhất)\s*:?\s*0?(\d{1,2})\s*(?:xi|xy)[\s-]?lanh/i)
      // Not a row number before the sign ("Số lượng xi lanh của" / "2 ≥ 16 (*)", IB2300015080: the 16 is read below).
      // Not the number of strokes ("Số xy lanh: Động cơ Diesel 4 kỳ, 6 xy lanh", IB2600217137: the 4 of "4 kỳ" read as 4
      // cylinders, cyl-ky 20/11/2026): NOT_STROKE.
      || cell.match(new RegExp(CYL_LABEL.source + String.raw`[^\d\n]{0,30}?(?<![\d.,])0?(\d{1,2})(?![.,]?\d)(?!\s*(?:≥|>|≤|<|tối))` + NOT_STROKE + String.raw`\s*(?:(?:xi|xy)[\s-]?(?:lanh)?|\/?\s*[LV]\b|\b)`, "i"))
      || line.match(/^\s*[-+•]?\s*0?(\d{1,2})\s*(?:xi|xy)[\s-]?lanh/i)
      // The label alone on the line above, then a least and nothing but words of the layout or of the grading (no other figure).
      || (CYL_LABEL.test(prev) && !new RegExp(CYL_LABEL.source + String.raw`[^\n]*\d`, "i").test(prev) && line.match(new RegExp(String.raw`^\s*(?:\d{1,2}(?:\.\d{1,2})*\.?\s+)?(?:≥|>=|>|tối thiểu)\s*0?(\d{1,2})(?![\d.,])` + NOT_STROKE + String.raw`[^\d]*$`, "i")))
      || inlineCyl(line);
    if (c && Number(c[1]) >= 1 && Number(c[1]) <= 20) {
      cyl.push(Number(c[1]));
      // The bare count: no sign or word of a least or a most in the cell (cylExact, engineMins).
      // ">3" ("Số xilanh >3", IB2400063033) is a least too, not the exact count: AT_LEAST has no ">" (the displacement
      // rows lean on that), so only here.
      // An OCR slip of "tối thiểu" ("tối thiều 2 xi lanh") is a least too.
      // Nor the engine of goods "for reference" ("Loại động cơ: 4 thì 2 xi lanh" then "* Hàng hóa tương tự để nhà thầu tham
      // khảo", IB2400474549): a least, not the count that rules other engines out.
      // "Không ít hơn 1 xilanh", "không dưới 4 xi lanh" (IB2300305914) are a least too.
      if (!AT_LEAST.test(cell) && !MAXIMUM.test(cell) && !/t[ốo]i\s*thi[ểềeế]u/i.test(cell) && !/kh[ôo]ng\s+(?:[íi]t\s+h[ơo]n|d[ưu][ớo]i)/i.test(cell) &&!/tham\s*kh[ảa]o|t[ươ]+ng\s*t[ựu]/i.test(`${prev} ${cell} ${lines[i + 1] || ""}`) && !/(?<![-=])>\s*0?\d/.test(cell.slice(0, c.index + c[0].length))) cylBare.push(Number(c[1]));
    }
  });
  return { disp, dmax, cyl, cylBare };
}
// ---------- Ngưỡng của HSMT theo từng cỡ máy (Khoa, 2026-11-12) ----------
// A tender of several sizes has the minimums of each genset in the text of that genset (IB2600594596: "≥ 8 xy lanh,
// ≥ 14,5 L" under 400 kVA and "≥ 6 xy lanh, ≥ 9 L" under 300 kVA); read over the whole text they are two values and none
// is given. The run of one size reads the text of its own block. A block starts at a statement of the genset's power
// (prime or standby, "≥ N kVA", the label nearest to the figure; in any section: a heading we do not know would leave
// the engine's or the alternator's section on and let the text of the next size run on into this block) that belongs to a size, and
// lasts up to the statement of another size. A statement belongs to a size when its prime is within NEAR_LOW (0.5%) of it,
// or its standby is from 100% (less the rounding) to 120% of it; one that fits two sizes or none belongs to no size (and
// opens a block of no size). Never a minimum of another size is used:
//  1. the block of the size gives the figure (one value) → it;
//  2. the blocks of the size give none, and no block of another size gives it, and the text outside the blocks does →
//     that (the HSMT's common minimum, as before);
//  3. otherwise none (null: no filter), also when the blocks of the size disagree.
const CAP_PRIME_W = /prime|li[êe]n t[ụu]c|continuous|c[ơo] b[ảa]n|th[ưư][ờo]ng xuy[êe]n/gi, CAP_STANDBY_W = /standby|d[ựu] ph[òo]ng|emergency|kh[ẩa]n c[ấa]p/gi;
const CAP_NUM = String.raw`(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)\s*(kVA|kW)\b`;
// 2026-11-12 (soát ngưỡng, nhóm "ngưỡng của cỡ khác"): the statements of 4 tenders were missed and their minimums went to
// every size: "> 42,0 kVA" (">" as the sign), "Công suất liên tục: 15kVA/ 12kW" and "Công suất liên tục (Min) 40 kVA"
// (the label and the figure, no sign), and a size named only in its heading ("1.3.2. Điều chuyển Máy phát điện 22kVA",
// "Máy phát điện 10,5kVA"). A heading is a short line that starts (after its number) with "máy phát" and names one size.
const CAP_SIGNED = new RegExp(String.raw`(?:≥|>=|>|tối thiểu|không (?:nhỏ|thấp) hơn)\s*:?\s*` + CAP_NUM, "gi");
const CAP_LABELED = new RegExp(String.raw`(c[ôo]ng su[ấa]t\s+(?:li[êe]n t[ụu]c|c[ơo] b[ảa]n|d[ựu] ph[òo]ng)|prime(?:\s+power)?|standby(?:\s+power)?|continuous(?:\s+power)?)([^\n\d≥≤<>=]{0,30}?)` + CAP_NUM, "gi");
// Its first word is capitalised ("Máy phát", "Tổ máy", "Điều chuyển Máy"): "6 máy phát điện 12,5KVA" is a count in a list.
const CAP_HEAD = /^\s*(?:(?:\d{1,2}(?:\.\d{1,2})*\.?|[IVX]{1,4}\.?|[a-hA-H][.)])\s*)?[-–:|*•+]?\s*((?:[^\d\n]{0,25}?\s)?(?:t[ổo]\s+)?m[áa]y\s+ph[áa]t\b)/i;
const isHead = (line) => { const m = line.match(CAP_HEAD); return !!m && /^[^\p{L}\d]*\p{Lu}/u.test(m[1]); };
// "Hạng mục 2", "Phần 1", "Mục 3" opening a line (not "Hạng mục 1-3": a range). "Hàng mục" is how some HSMT write it.
const ITEM_HEAD = /^\s*((?:ph[ầa]n|m[ụu]c|h[ạàa]ng\s+m[ụu]c)\s+[\dIVXA-Z]{1,4})(?![\d\-–])\s*[-–:.]\s/i;
const LINE_SIZE = new RegExp(String.raw`^\s*(?:(?:ph[ầa]n|m[ụu]c|h[ạàa]ng\s+m[ụu]c)\s+[\dIVXA-Z]{1,4}\s*[-–:.]\s*)?(?:t[ổo]\s+)?m[áa]y(?:\s+ph[áa]t(?:\s+đi[ệe]n)?)?(?:\s+(?:ch[ạa]y\s+)?(?:b[ằa]ng\s+)?(?:diesel|x[ăa]ng|d[ầa]u))?(?:\s+\d\s*pha)?\s+(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)(?:\s*\/\s*\d[\d.,]*)?\s*(kVA|kW)\b[^:\n]{0,24}?(?:\s-\s|:)`, "i");
export function sizeBlocks(t, sizes) {
  const text = withoutOtherEquipment(unflatten(t)), L = text.split("\n"), ments = [], kwSizes = sizes.some((s) => s.cap?.unit === "kW");
  const engineBefore = (at) => ENGINE_W.test(text.slice(Math.max(0, at - 300), at).split("\n").slice(-2).join(" "));
  let off = 0;
  for (let i = 0; i < L.length; off += L[i].length + 1, i++) {
    // "12,5 ±0,5 KVA" is 12,5 kVA (IB2600477305): the tolerance is blanked, the same length (positions stay).
    const line = text.slice(off, off + L[i].length).replace(/(\d)(\s*±\s*\d{1,3}(?:[.,]\d+)?\s*)(?=(?:kVA|kW)\b)/gi, (all, d, tol) => d + " ".repeat(tol.length)), seen = new Set();
    // The figure is on this line; its label may be on the lines around it.
    for (const m of line.matchAll(CAP_SIGNED)) {
      if (m[2].toLowerCase() === "kw" && !kwSizes) continue;
      const at = off + m.index, around = text.slice(Math.max(0, at - 160), at + 160), pos = Math.min(at, 160);
      const p = nearest(around, pos, CAP_PRIME_W), sb = nearest(around, pos, CAP_STANDBY_W);
      if (engineBefore(at)) continue;
      const kind = p < sb && p <= 120 ? "prime" : sb < p && sb <= 120 ? "standby" : null;
      if (kind) { ments.push({ line: i, kind, kva: numOf(m[1]), unit: m[2].toLowerCase() }); seen.add(m.index + m[0].length); }
    }
    // The label then its figure without a sign; the label says which.
    for (const m of line.matchAll(CAP_LABELED)) {
      if (seen.has(m.index + m[0].length) || (m[4].toLowerCase() === "kw" && !kwSizes)) continue;
      if (ENGINE_W.test(m[2]) || /tối đa|max/i.test(m[2]) || engineBefore(off + m.index + m[1].length)) continue;
      ments.push({ line: i, kind: /d[ựu] ph[òo]ng|standby/i.test(m[1]) ? "standby" : "prime", kva: numOf(m[3]), unit: m[4].toLowerCase() });
    }
    // The heading of one genset: the size it names (one size, else none: "MAYPHATDIEN 30, 42kVA" names two).
    // A list of sizes ("30, 42kVA", "12 và 40 kVA") is no genset's heading.
    if (line.length <= 120 && isHead(line) &&!/\d\s*(?:,\s+|\s+và\s+|\s*[&;]\s*)\d[\d.,]*\s*(?:kVA|kW)\b/i.test(line)) {
      const figs = [...line.matchAll(new RegExp(CAP_NUM, "gi"))].filter((m) => m[2].toLowerCase() === "kva" || kwSizes);
      if (figs.length) ments.push({ line: i, kind: "head", figs: figs.map((m) => ({ kva: numOf(m[1]), unit: m[2].toLowerCase() })) });
    }
  }
  const fits = (m, s) => { const v = m.unit === "kw" ? s.kva * 0.8 : s.kva; return m.kind === "standby" ? m.kva >= v * NEAR_LOW && m.kva <= v * NEAR_HIGH + 1e-9 : m.kva >= v * NEAR_LOW && m.kva <= v / NEAR_LOW; };
  const belongs = (m) => {
    // A statement in kW is read only when a size of the tender is in kW (IB2300363623: 15 kVA and 5 kW), at 0.8 (5 kW = 6.25 kVA): in
// a tender in kVA the kW statements (the alternator's, the shaft's) opened blocks of no size inside the block of a size.
    // A heading's figures (its kVA and kW, "40 kVA / 32 kW", its prime and standby "30kVA/33kVA") all name the same size: else it
    // is of no size.
    const hit = m.kind === "head" ? [...new Set(m.figs.flatMap((f) => sizes.map((s, j) => (fits({ ...f, kind: "prime" }, s) ? j : -1)).filter((j) => j >= 0)))].map((j) => [sizes[j], j])
      : sizes.map((s, j) => [s, j]).filter(([s]) => fits(m, s));
    if (m.kind === "head" && hit.length === 1 && m.figs.some((f) => !fits({ ...f, kind: "prime" }, hit[0][0]) && !fits({ ...f, kind: "standby" }, hit[0][0]))) return -1;
    return hit.length === 1 ? hit[0][1] : -1;
  };
  const runs = [];
  for (const m of ments) {
    const size = belongs(m), r = runs.at(-1);
    if (r && r.size === size && size >= 0) r.end = m.line; else runs.push({ size, start: m.line, end: m.line });
  }
  runs.forEach((r, i) => (r.to = i + 1 < runs.length ? runs[i + 1].start : L.length));
  // A line that opens with the genset it is about ("Máy 12 kVA/1 pha: Động cơ - xi lanh: …", "Phần 1 - Máy 500 kVA: …", "Mục 2 - Máy
  // 11 kVA/11 kW: …") belongs to that size wherever it stands: tables sorted by item put the lines of one size inside the block of
  // another (IB2400114476: "≤ 1,826 lít" of 12 kVA read for 45 kVA). The size its figure is the prime of, else the standby of; one
  // size only, else -1 (the line stays with its block).
  // -2: a line about every size ("Cả 3 loại máy: Động cơ - số xilanh: ≥ 3", IB2300134577), the tender's common text wherever it stands.
  const tags = L.map((l) => {
    if (/^\s*c[ảa]\s+(?:\d+|hai|ba|b[ốo]n)\s+(?:lo[ạa]i\s+)?m[áa]y\b/i.test(l)) return -2;
    const m = l.match(LINE_SIZE);
    if (!m || (m[2].toLowerCase() === "kw" && !kwSizes)) return -1;
    const f = { kva: numOf(m[1]), unit: m[2].toLowerCase() }, hit = (kind) => sizes.flatMap((s, j) => (fits({ ...f, kind }, s) ? [j] : []));
    const p = hit("prime"), list = p.length ? p : hit("standby");
    return list.length === 1 ? list[0] : -1;
  });
  // The other lines of the same item ("Hàng mục 1 - Máy 3 pha: Động cơ - dung tích xy lanh: > 1.758 lít" after "Hàng mục 1 - Máy phát
  // điện chạy dầu 3 pha 12 kW: Công suất liên tục: 15 kVA/12 kW") go with the size its named lines give, when they give one size
  // (sizes-co-ao, 24/11/2026, IB2300363623: bidhist text is sorted by topic, so the 3-phase set's engine lines stood after the 1-phase
  // set's lines and, once the fake 5,8 kW size no longer closed that block, were read for 5 kW).
  const itemOf = (l) => l.match(ITEM_HEAD)?.[1].toLowerCase().normalize("NFC").replace(/\s+/g, " ").replace(/^h[ạàa]ng/, "hang");
  const itemSize = new Map();
  L.forEach((l, i) => { const it = tags[i] >= 0 && itemOf(l); if (it) itemSize.set(it, itemSize.has(it) && itemSize.get(it) !== tags[i] ? -1 : tags[i]); });
  L.forEach((l, i) => { const it = tags[i] === -1 && itemOf(l); if (it && itemSize.get(it) >= 0) tags[i] = itemSize.get(it); });
  return { L, runs, tags };
}
const MIN_KEYS = ["minDisp", "maxDisp", "minCyl", "cylLayout", "phase", "minPrime", "maxFuel", "maxFuel75", "maxFuel50"];
// What a text gives: for each key whether it names the figure at all and the one value (null when it differs).
function minsRead(t) {
  const e = engineLists(t), p = powerRead(t), layouts = cylLayoutsIn(t), phases = phasesIn(t), has = {
    minDisp: e.disp.length > 0, maxDisp: e.dmax.length > 0, minCyl: e.cyl.length > 0, cylLayout: layouts.size > 0, phase: phases.size > 0, minPrime: p.prime.length > 0,
    maxFuel: p.fuel.some((x) => x.load === 100 || x.load == null), maxFuel75: p.fuel.some((x) => x.load === 75), maxFuel50: p.fuel.some((x) => x.load === 50) };
  const one = (list) => (new Set(list).size === 1 ? list[0] : null), m = { ...p.mins, minDisp: one(e.disp), maxDisp: one(e.dmax), minCyl: one(e.cyl), cylLayout: one([...layouts]), phase: one([...phases]) };
  return Object.fromEntries(MIN_KEYS.map((k) => [k, { has: has[k], v: m[k] }]));
}
// Số pha của một cỡ trong gói nhiều cỡ (24/11/2026, IB2300003199: tổ máy chính 80 kW 3 pha và tổ máy sinh hoạt 8 kW 1 pha; dòng "sinh
// hoạt … 13 kW; máy phát 08 kWe … 1 pha" không mở khối cỡ mới nên nằm trong khối 80 kW, lượt 80 kW thành 1 pha và loại oan dòng ba pha).
// Khối cỡ (`sizeBlocks` runs) không đủ chắc để gắn số pha. Mỗi dòng nêu pha được gắn với các cỡ nó nói tới:
//  1. dòng mở bằng máy của nó ("Máy 15 kVA 1 pha: …", `tags` ≥ 0) → cỡ đó; dòng "Cả 3 loại máy: …" (`tags` = -2) → mọi cỡ;
//  2. dòng tự nêu công suất đúng một hay vài cỡ ("Động cơ 91 kW; máy phát 80 kW, …, 3 pha") → các cỡ đó;
//  3. dòng thuộc một hạng mục (chữ trước dấu ":" đầu dòng, "Tổ máy phát điện sinh hoạt: Máy phát - Số pha: 1 pha") mà các dòng của
//     hạng mục đó nêu công suất của một hay vài cỡ → các cỡ đó;
//  4. còn lại: không gắn được.
// Cỡ có dòng gắn với nó: một loại pha → loại đó, cả hai → null. Cỡ không có dòng nào gắn: gói có dòng gắn với cỡ khác, hoặc gói nêu cả
// một pha lẫn ba pha → null (không rõ, "cần xác nhận số pha"; không loại dòng). Gói không gắn dòng nào với cỡ nào và chỉ nêu một loại
// pha → trả null để giữ kết quả theo khối như cũ. Không suy số pha từ cỡ máy.
// → { phase, how } hoặc null (giữ kết quả theo khối).
// Hạng mục chung của mọi máy ("Chung - Máy phát điện (yêu cầu chung): Máy phát 3 pha", IB2200087789): dòng của nó gắn với mọi cỡ.
const COMMON_ITEM = /^chung(?![\p{L}])|y[êe]u\s*c[ầa]u\s*chung|chung\s*cho\s*(?:c[áa]c|m[ọo]i|t[ấa]t\s*c[ảa])|^(?:c[ảa]|t[ấa]t\s*c[ảa])\s+(?:\d+|hai|ba|b[ốo]n)?\s*(?:lo[ạa]i\s+)?m[áa]y/iu;
function phaseForSize(L, tags, sizes, j) {
  const kwSizes = sizes.some((s) => s.cap?.unit === "kW"), all = sizes.map((_, k) => k);
  const namedIn = (l) => {
    const out = new Set();
    for (const m of l.matchAll(new RegExp(CAP_NUM, "gi"))) {
      const unit = m[2].toLowerCase(), v = numOf(m[1]);
      if (unit === "kw" && !kwSizes) continue;
      sizes.forEach((s, k) => { const want = unit === "kw" ? s.kva * 0.8 : s.kva; if (v >= want * NEAR_LOW && v <= want / NEAR_LOW) out.add(k); });
    }
    return out;
  };
  const itemOf = (l) => { const m = l.match(/^\s*([^:\n]{2,120}?)\s*:\s/); return m ? norm(m[1]).replace(/\s+/g, " ") : null; };
  const itemSizes = new Map();
  L.forEach((l) => { const it = itemOf(l); if (!it) return; const s = itemSizes.get(it) || new Set(); for (const k of namedIn(l)) s.add(k); itemSizes.set(it, s); });
  const stated = [];
  L.forEach((l, i) => {
    // Dòng tự nêu cả một lẫn ba pha: gắn với đúng một cỡ ("Máy 10,5 kVA: … 3 pha hoặc 230 V 1 pha", IB2500385135) thì cỡ đó có cả hai
    // loại (không rõ); gắn với nhiều cỡ ("03 máy 8 kVA 1 pha và 02 máy 40 kVA 3 pha"; "Máy phát điện 3 pha loại 15 kW: Dải điện áp 230V
    // 1 pha" của một máy bị đọc thành hai cỡ, IB2400152304) thì không biết loại nào của cỡ nào: bỏ dòng đó.
    const kinds = phasesIn(l);
    if (!kinds.size) return;
    const own = namedIn(l), it = itemOf(l);
    const scope = tags[i] === -2 ? all : tags[i] >= 0 ? [tags[i]] : own.size ? [...own] : it && COMMON_ITEM.test(it) ? all : it && itemSizes.get(it)?.size ? [...itemSizes.get(it)] : null;
    if (kinds.size > 1 && scope && scope.length > 1) return;    stated.push({ kinds, scope });
  });
  if (!stated.length) return null;
  const mine = new Set(stated.filter((x) => x.scope?.includes(j)).flatMap((x) => [...x.kinds]));
  if (mine.size) return mine.size === 1 ? { phase: [...mine][0], how: "tied" } : { phase: null, how: "tied: disagree" };
  if (stated.some((x) => x.scope)) return { phase: null, how: "tied to another size" };
  if (new Set(stated.flatMap((x) => [...x.kinds])).size > 1) return { phase: null, how: "both, not tied" };
  return null;
}
// The text of one size for its origin (originOfHsmt `sizing`); null when the size is not one of `sizes`. `named` = the lines
// that name the size ("Máy 15 kVA: …", sizeBlocks `tags`) and the section under a heading of it (SIZE_HEAD: "A Yêu cầu kỹ thuật của “Máy phát điện Diesel 15KVA/3pha, vỏ cách âm”", to the next
// heading of another size; the HSMT states a size's origin above its first power figure, so the figure blocks of sizeBlocks miss
// it); `all` = `named` + the lines of no size. A heading names one size: its one figure is that size's prime (±5 %).
const SIZE_HEAD = /^\s*(?:[A-Z]|[IVX]{1,4}|\d{1,2}|ph[ầa]n\s+\S+|h[ạa]ng\s+m[ụu]c\s+\S+|m[ụu]c\s+\S+)[.):\s–-]/i;
export function sizeTextOf(text, size, sizes) {
  const t = technicalPart(text), { L, tags } = sizeBlocks(t, sizes), j = sizes.findIndex((s) => s === size || (s.cap?.unit === size.cap?.unit && s.cap?.value === size.cap?.value));
  if (j < 0) return null;
  const sec = [];
  for (let i = 0, cur = -1; i < L.length; i++) {
    const l = L[i];
    if (l.length <= 200 && SIZE_HEAD.test(l) && /yêu\s*cầu|máy\s*phát|tổ\s*máy|\bmáy\b/i.test(l)) {
      const figs = [...l.matchAll(/(\d{1,4}(?:[.,]\d+)?)\s*(kVA)\b/gi)].map((m) => Number(m[1].replace(",", ".")));
      const hit = figs.length === 1 ? sizes.flatMap((s, k) => (s.cap?.unit === "kVA" && Math.abs(figs[0] - s.cap.value) <= 0.05 * s.cap.value ? [k] : [])) : [];
      if (hit.length === 1) cur = hit[0];
    }
    sec.push(cur);
  }
  const kind = (i) => (tags[i] === -2 ? "common" : tags[i] >= 0 ? (tags[i] === j ? "own" : "other") : sec[i] >= 0 ? (sec[i] === j ? "own" : "other") : "common");
  const ks = L.map((_, i) => kind(i));
  return { all: L.filter((_, i) => ks[i] !== "other").join("\n"), named: L.filter((_, i) => ks[i] === "own").join("\n") };
}
// Parts of one size (Khoa 13/12/2026, IB2400592848: "Phần A - Máy diesel 8,5 kVA" asks an engine G7 and no same make, "Phần B -
// Máy xăng 8,5 kVA" an engine G7 / G20 of the alternator's make): each part is read on its own, never one part's rule for the other.
// A part is a heading "Phần A", "Hạng mục 2", "Lô 1", "Mục II" that opens a line and names one power figure before its first
// ":" (or alone on the line: the heading of a section). PART_HEAD: [unit, the rest of the heading].
const PART_HEAD = /^\s*(?:[-+•*]\s*)?((?:ph[ầa]n|h[ạa]ng\s*m[ụu]c|l[ôo]|m[ụu]c)\s+(?:\d{1,3}|[IVX]{1,5}|[A-Z]))(?![\p{L}\p{N}])\s*[-–:.)]?\s*([^:\n]{0,100})(:?)/iu;
const PART_FIG = /(\d{1,4}(?:[.,]\d+)?)\s*(kVA|kW)\b/i;
// An HSMT names its parts by their sets instead ("Máy phát điện 8,5KVA chạy nhiên liệu dầu Diesel, có vỏ cách âm" heading the diesel
// set's table, "Máy phát điện 8,5KVA chạy nhiên liệu xăng, có vỏ cách âm" the petrol set's, IB2400592848 HSMT): a line alone that
// starts with the set (isHead), one power figure, the set's fuel, no value after a ":", at most 120 characters. The part is the
// fuel's ("máy diesel" / "máy xăng" / "máy khí"): a heading of no fuel is no part (measured 13/12/2026 on 1.552 HSMT: such
// headings are a contents line, the heading of a section and its repeat, "1.1 … trong nhà" — 23 tenders split for nothing).
const SET_FUEL = [["diesel", /\bdiesel\b|(?:nhiên\s*liệu|chạy|bằng)\s*dầu/i], ["xăng", /xăng(?!\s*dầu)/i], ["khí", /(?:chạy|nhiên\s*liệu|bằng)\s*(?:khí|gas)\b|\bbiogas\b/i]];
const setHeadOf = (l) => {
  const s = l.trim();
  if (s.length > 120 || /:\s*\S/.test(s) || !isHead(s) || (s.match(/\d[\d.,]*\s*(kVA|kW)\b/gi) || []).length !== 1) return null;
  const fuels = SET_FUEL.filter(([, re]) => re.test(s));
  if (fuels.length !== 1) return null;
  const m = [s, `máy ${fuels[0][0]}`, s, ""];
  return Object.assign(m, { index: 0, setName: s.replace(/[,;.]\s*$/, "").slice(0, 80) });
};
const partKey = (u) => u.toLowerCase().normalize("NFC").replace(/\s+/g, " ").replace(/^h[ạa]ng m[ụu]c/, "hạng mục").replace(/^ph[ầa]n/, "phần").replace(/^l[ôo]/, "lô").replace(/^m[ụu]c/, "mục");
// Each line's part (its key) or "" (no part: common to every part). A line that opens with a part's heading is that part's; the
// lines after a heading that stands alone ("Phần A: Máy phát điện diesel 8,5 kVA", nothing after it) are of it up to the next
// heading of a part or a chapter.
function partLinesOf(text) {
  const L = String(text ?? "").split("\n"), of = [], heads = new Map();
  let cur = "";
  for (const l of L) {
    const m = l.match(PART_HEAD) || setHeadOf(l);
    if (m) {
      const k = partKey(m[1]), f = m[2].match(PART_FIG), alone = !m[3] || !l.slice(m.index + m[0].length).trim();
      if (f && !heads.has(k)) heads.set(k, { name: m.setName || m[1].trim().replace(/\s+/g, " "), fig: { v: numOf(f[1]), unit: f[2].toLowerCase() }, quote: l.trim().slice(0, 200) });
      of.push(k); cur = alone ? k : "";
    } else {
      if (/^\s*(ch[ưu][ơo]ng|chuong)\s+[ivx\d]+/i.test(l)) cur = "";
      of.push(cur);
    }
  }
  // A heading with no power figure ("Mục 3 - Bảo hành") is no part: its lines are common.
  return { L, of: of.map((k) => (heads.has(k) ? k : "")), heads };
}
// The text of part `key`: its own lines and the lines of no part.
export const partTextOf = (text, key) => { const { L, of } = partLinesOf(text); return L.filter((_, i) => !of[i] || of[i] === key).join("\n"); };
// What a part asks of the origin group and the same make (the readers a part changes).
// Only what picks the rows (the engine's group, the same make): a controller's "nhập khẩu chính hãng G7" in one lot of a
// maintenance tender (IB2400115378, Phần B / C of one 500 kVA set) is no other genset.
const partAsk = (t) => { const o = originOfHsmt(t), s = BP.brandSyncOf(t); return JSON.stringify([o && [o.origin, o.scope, o.basis, o.gensetOrigin], s && [s.need, s.parts]]); };
// `sizes` (sizesOf) with a size that two parts or more name each (prime ±5 %, a kW figure at 0.8) split into one entry a part
// ({ ...size, part, partName, label "8,5 kVA – Phần A", quote the heading, base the size }), only when the parts ask differently
// (partAsk): parts that ask the same stay one run (IB2300131187: three lots of the same 12 kVA set). Else `sizes` as given.
export function partSizesOf(sizes, text) {
  if (!sizes?.length || !text) return sizes || [];
  const { heads } = partLinesOf(text);
  if (heads.size < 2) return sizes;
  const fits = (fig, s) => { const v = fig.unit === "kw" ? s.kva * 0.8 : s.kva; return fig.v >= v * 0.95 && fig.v <= v * 1.05; };
  const out = [];
  for (const s of sizes) {
    const mine = [...heads].filter(([, h]) => fits(h.fig, s) && sizes.filter((x) => fits(h.fig, x)).length === 1);
    const asks = mine.length >= 2 ? mine.map(([k]) => partAsk(partTextOf(text, k))) : [];
    if (mine.length < 2 || new Set(asks).size < 2) { out.push(s); continue; }
    for (const [k, h] of mine) out.push({ ...s, part: k, partName: h.name, label: `${s.label} – ${h.name}`, quote: h.quote, base: s });
  }
  // Never a size of the tender pushed past MAX_SIZES by the parts of another.
  return out.length > MAX_SIZES && sizes.length > 1 ? sizes : out;
}
// The text and sizing a reader of the run uses: a run of a part reads that part's text (partTextOf) with the sizes of no part
// (a tender of one size: no sizing); any other run as given.
export function runTextOf(text, sizing) {
  const p = sizing?.size?.part;
  if (!p) return { text, sizing };
  // By value: meta.json keeps `sizing` as JSON, so the bases are copies.
  const base = [];
  for (const x of (sizing.sizes || []).filter((y) => !y.part || y.part === p).map((y) => (y.part ? y.base : y))) if (x && !base.some((b) => sameSize(b, x))) base.push(x);
  const size = sizing.size.base;
  return { text: partTextOf(text, p), sizing: base.length > 1 ? { size: base.find((x) => x === size || sameSize(x, size)) || size, sizes: base } : null };
}
// The same make the run's text asks (brandSyncOf of the part's text for a run of a part).
export const syncOfRun = (text, sizing) => BP.brandSyncOf(runTextOf(text, sizing).text);
// The runs of a tender: one a size (sizesOf), one a part of a size the parts ask differently of (partSizesOf), else one.
export function runsOf(found, text, capOf = () => null) {
  const list = partSizesOf(found, text);
  return list.length > 1 ? list.slice(0, MAX_SIZES).map((s) => ({ cap: s.cap, sizing: { size: s, sizes: list } })) : [{ cap: capOf(), sizing: null }];
}
// The minimums of the run of `size` among `sizes` (sizesOf) in the HSMT text `t`; `extra` (the requests added on the web)
// is outside every block. `how` says per key where the figure came from: own, common, none (and why).
export function minsForSize(t, size, sizes, extra = "") {
  const { L, runs, tags } = sizeBlocks(t, sizes), j = sizes.findIndex((s) => s === size || (s.cap?.unit === size.cap?.unit && s.cap?.value === size.cap?.value));
  const join = (pick) => L.filter((_, i) => pick(runs.findIndex((r) => i >= r.start && i < r.to), i)).join("\n");
  // A line that names its genset goes with that size (sizeBlocks `tags`), whatever block it stands in.
  const own = join((r, i) => tags[i] !== -2 && (tags[i] >= 0 ? tags[i] === j : r >= 0 && runs[r].size === j)), foreign = join((r, i) => tags[i] !== -2 && (tags[i] >= 0 ? tags[i] !== j : r >= 0 && runs[r].size !== j)), pre = join((r, i) => tags[i] === -2 || (tags[i] === -1 && r < 0)) + (extra ? `\n${extra}` : "");
  const a = minsRead(own), b = minsRead(foreign), c = minsRead(pre), mins = {}, how = {};
  // The engine minimums a tender repeats in the section of each size ("A / B / C Yêu cầu kỹ thuật đối với máy 8.5 / 10 / 12 kVA",
  // each with "Dung tích xilanh ≥ 2.3 lít", "Số xilanh ≥ 4"): a block whose statement of power the code did not take (the alternator's
  // "≥ 12 KVA" opened a block of no size, 2026-11-12: IB2300245556, IB2300245748, IB2400125924) leaves the text of that size in the block
  // before. The size's own blocks give none; when at least two of the other blocks give the one same value and they are at least
  // half of the other blocks, it is the tender's common one ("agreed"). Not for a prime or a fuel limit (a figure of each size).
  // The blocks of one size count once (a figure shown twice for one machine is one statement, not an agreement).
  // Each block without the lines that name another genset; the lines that name a size outside its blocks count for that size.
  const inRun = (r, i) => i >= r.start && i < r.to;
  const moved = sizes.map((_, k) => (k === j ? "" : L.filter((_l, i) => tags[i] === k && !runs.some((r) => r.size === k && inRun(r, i))).join("\n")));
  const others = [...runs.map((r, i) => ({ id: r.size >= 0 ? `s${r.size}` : `b${i}`, r })).filter(({ r }) => r.size !== j).map(({ id, r }) => ({ id, m: minsRead(L.filter((_l, i) => inRun(r, i) && (tags[i] === -1 || tags[i] === r.size)).join("\n")) })),
    ...moved.flatMap((txt, k) => (txt ? [{ id: `s${k}`, m: minsRead(txt) }] : []))];
  // Not for a size with lines that name it ("Máy 200 kVA - Đầu phát: …", IB2400495696): its text was found and leaves the figure out,
  // so the others' figure is theirs.
  const ownNamed = tags.includes(j);
  const agreed = (k) => {
    if (ownNamed) return null;
    const got = others.filter((o) => o.m[k].has), ids = (list) => new Set(list.map((o) => o.id)).size;
    return ids(got) >= 2 && ids(got) * 2 >= ids(others) && got.every((o) => o.m[k].v != null && o.m[k].v === got[0].m[k].v) ? got[0].m[k].v : null;
  };
  // The text outside the blocks is common to every size only when the block of every size was found; else it may hold the
  // text of a size whose block was not found (2026-11-12: with no block at all, the one minimum of a tender of two sizes,
  // stated under one of them, went to both). Then it is not used to rule a row out (the prime: below, it must be the size).
  const allFound = sizes.every((_, k) => runs.some((r) => r.size === k));
  for (const k of MIN_KEYS) {
    if (a[k].has) { mins[k] = a[k].v; how[k] = a[k].v == null ? "own: disagree" : "own"; }
    else if (["minDisp", "maxDisp", "minCyl", "cylLayout", "phase"].includes(k) && agreed(k) != null) { mins[k] = agreed(k); how[k] = "agreed"; }
    else if (!b[k].has && c[k].has && (allFound || k === "minPrime")) { mins[k] = c[k].v; how[k] = "common"; }
    else { mins[k] = null; how[k] = b[k].has ? "of another size" : c[k].has ? "size unknown" : "none"; }
  }
  // Figures of the prime that disagree only because the alternator's is read too ("Công suất liên tục ≥ 12.5 ±0.5 kVA", "Đầu phát: công
  // suất liên tục ≥ 15 KVA", IB2300245748): the one that is this size is the genset's. One machine whose prime and standby were
  // taken for two sizes ("Tổ máy 450 kVA: Công suất dự phòng tối thiểu 450 kVA", "Công suất liên tục tối thiểu 400 kVA", IB2400377239):
  // the prime stated beside the standby that is the other size is the prime of this size.
  if (!mins.minPrime && size.cap) {
    const isSize = (p) => { const v = size.cap.unit === "kW" ? p.kW ?? (p.kVA != null ? p.kVA * 0.8 : null) : p.kVA ?? (p.kW != null ? p.kW / 0.8 : null); return v != null && Math.abs(v / size.cap.value - 1) <= 0.006; };
    const standbyOfOther = sizes.some((s, k) => k !== j && s.cap && L.some((l, i) => { if (tags[i] !== k) return false; const m = l.match(/(?:d[ựu]\s*ph[òo]ng|standby)[^\d\n]{0,40}?(\d[\d.,]*)\s*(kVA|kW)\b/i); return !!m && m[2].toLowerCase() === s.cap.unit.toLowerCase() && Math.abs(numOf(m[1]) / s.cap.value - 1) <= 0.006; }));
    const hit = how.minPrime === "own: disagree" ? powerRead(own).prime.find(isSize) : how.minPrime === "of another size" && standbyOfOther ? powerRead(foreign).prime.find(isSize) : null;
    if (hit) { mins.minPrime = { ...hit }; how.minPrime = how.minPrime === "own: disagree" ? "own: the size" : "one machine"; }
  }
  // The prime a size asks for is the size itself: a block whose text gives another (the prime of the next genset read in
  // it, 20 kVA's block giving 30) is a misreading, not a minimum.
  if (mins.minPrime && size.cap) {
    const mp = mins.minPrime, v = size.cap.unit === "kW" ? mp.kW ?? (mp.kVA != null ? mp.kVA * 0.8 : null) : mp.kVA ?? (mp.kW != null ? mp.kW / 0.8 : null);
    // The size less the tolerance the HSMT writes after it ("≥ 8.5 KVA ± 0.5" for 8.5 kVA reads 8) is still the size.
    const tolerated = v != null && [...own.matchAll(TOL_AFTER)].some((x) => Math.abs(numOf(x[1]) / size.cap.value - 1) <= 0.006 && Math.abs(lowOf(x[1], x[3], !!x[4]) - v) < 0.001);
    if (!tolerated && (v == null || Math.abs(v / size.cap.value - 1) > 0.006)) { mins.minPrime = null; how.minPrime = "not the size"; }
  }
  // Số pha: theo hạng mục / dòng nêu cỡ (`phaseForSize`), không theo khối.
  const ph = phaseForSize(L, tags, sizes, j);
  if (ph) { mins.phase = ph.phase; how.phase = ph.how; }
  // A short note (≤ 300 characters) for the agent: the minimums the HSMT gives that the code could not place in this size.
  const LABEL = { minDisp: "dung tích xi lanh tối thiểu", maxDisp: "dung tích xi lanh tối đa", minCyl: "số xi lanh", cylLayout: "bố trí xi lanh", minPrime: "công suất liên tục", maxFuel: "tiêu hao nhiên liệu", maxFuel75: "tiêu hao 75% tải", maxFuel50: "tiêu hao 50% tải" };
  const unsure = MIN_KEYS.filter((k) => k !== "phase" && (how[k] === "size unknown" || how[k] === "own: disagree")).map((k) => LABEL[k]);
  const note = unsure.length ? `Gói nhiều cỡ: code không xác định được ngưỡng ${[...new Set(unsure)].join(", ")} của HSMT thuộc máy ${size.label || `${size.cap?.value} ${size.cap?.unit}`} nên không dùng để loại dòng; tự đối chiếu với phần HSMT của máy này.`.slice(0, 300) : null;
  return { mins, how, note, blocks: runs.map((r) => ({ size: r.size, from: r.start + 1, to: r.to })) };
}
// "Công suất liên tục (Prime) ≥ 400 kVA / 320 kW" and "Tiêu hao nhiên liệu ≤ 90 Lít/giờ": a table cell of the HSMT
// often puts the words on the lines around the figure, so each figure goes to the nearest word naming prime or standby
// (fuel). The engine's own output ("Công suất liên tục của động cơ ≥ 15,5 kW") is shaft power, not the genset's: left
// out, and so is a maximum ("Công suất tối đa ≥ 17 kW" under it). Figures within 15% of each other (genset 11.5 kVA,
// alternator 12 kVA) give the lowest; farther apart (a tender of several sizes) give none. kW alone when the HSMT gives the
// genset in kVA is an engine section whose heading is lines above ("Loại động cơ ... Công suất liên tục ≥ 15,5 kW"): none.
// A kW figure well below the kVA one (12.5 kVA and 5 kW) is a second, smaller genset: none.
const PRIME_W = /prime|li[êe]n t[ụu]c|continuous|c[ơo] b[ảa]n|th[ưư][ờo]ng xuy[êe]n/gi, STANDBY_W = /standby|d[ựu] ph[òo]ng|emergency|kh[ẩa]n c[ấa]p/gi;
const SET_W = /t[ổo] m[áa]y|genset|generating set|generator set/i;
const ALT_W = /đ[ầa]u ph[áa]t|alternator/i;
const ALT_LINE = /^\s*(?:[-+*•]|\d{1,2}(?:\.\d{1,2})*\.?)?\s*(?:đ[ầa]u ph[áa]t|alternator)\b/i;
const ENGINE_W = /đ[ộo]ng c[ơo]|engine|t[ốo]i [đd]a|max/i, KVA_FIG = /c[ôo]ng su[ấa]t[^\n]{0,60}\n?\s*(?:≥|>=)?\s*\d[\d.,]*\s*kVA/i;
const nearest = (t, i, re) => { let best = Infinity; for (const m of t.matchAll(re)) best = Math.min(best, Math.abs(m.index - i)); return best; };
export const powerMins = (t) => powerRead(t).mins;
// The fuel limits of an HSMT in L/h (hints-audit 2026-11-17: 480 rows of the analyses the code did not read). Three forms:
//  1. a most and the figure, then the unit: "≤ 104 lít/giờ", "< 26.5 lít/h" ("<" too: a most), "≤ 105 (l/h)", "≤ 503,2 L/hr";
//  2. the unit, then a most and the figure: "Tiêu hao nhiên liệu ở L/h ≤ 135", "(lít/giờ) ≤ 320", "(L/h): ≤ 4,5"; with no sign
//     only when the fuel label is on the same line ("Tiêu thụ nhiên liệu tại 75% tải (L/h): 3.9");
//  3. a figure with no sign and its unit after the label on the same line ("Tiêu hao nhiên liệu (100% CS): 17.7 L/h", the
//     figure of the HSMT is its most), or in a list of loads under the label ("Tiêu hao nhiên liệu:" / "+ 75% tải: 47 l/h").
// Not a figure with a tolerance ("≤ 21±2 lít/giờ", "≤19,4 lít/h ±5%": the HSMT allows more), nor an approximate one
// ("khoảng 13 đến 15 L/h", "~ 42.1", "≈"), nor a least ("≥ 135 L/giờ" is a slip of the HSMT: none).
const FUEL_LABEL = /ti[êe]u\s*hao|ti[êe]u\s*th[ụu]|nhi[êe]n\s*li[ệe]u|fuel/i;
const FUEL_NUM = String.raw`(\d{1,3}(?:[.,]\d{3})+(?![.,]?\d)|\d{1,3}(?:[.,]\d+)?)`;
const FUEL_UNIT = String.raw`(?:\(\s*)?(?:l[íi]t\s*\/\s*(?:gi[ờo]|hr?\b)|l\s*\/\s*(?:hr?\b|gi[ờo])|lph\b)`;
const FUEL_MOST = String.raw`(?:≤|<=|=<|<(?![=-])|tối đa|không (?:lớn|vượt|quá)(?: hơn)?)`;
function fuelFigures(text) {
  const out = new Map(), lineOf = (i) => { const s = text.lastIndexOf("\n", i - 1) + 1, e = text.indexOf("\n", i); return { s, line: text.slice(s, e < 0 ? text.length : e) }; };
  const tolAfter = (i) => /^\s*\)?\s*(?:\(?\s*)?(?:±|\+\s?\/\s?-|\+-)/.test(text.slice(i, i + 12));
  const add = (figAt, index, s, num) => { if (!out.has(figAt)) out.set(figAt, Object.assign([s, num], { index })); };
  for (const m of text.matchAll(new RegExp(FUEL_MOST + String.raw`\s*:?\s*` + FUEL_NUM + String.raw`\s*` + FUEL_UNIT, "gi"))) {
    if (tolAfter(m.index + m[0].length)) continue;
    add(m.index + m[0].search(/\d/), m.index, m[0], m[1]);
  }
  // On one line: "≤34.5 lít/h" then a row number "15" alone on the next line is no limit (IB2600313010).
  for (const m of text.matchAll(new RegExp(FUEL_UNIT + String.raw`[ \t]*\)?[ \t]*:?[ \t]*(` + FUEL_MOST + String.raw`)?[ \t]*` + FUEL_NUM + String.raw`(?![\d.,]|[ \t]*(?:%|±|\+|kw|kva|v\b|hz|l\b|l[íi]t|lit|giờ|h\b|x\b|mm|kg|db|a\b|vòng|rpm|~|-\s*\d))`, "gi"))) {
    const at = m.index + m[0].length - m[2].length, { s, line } = lineOf(m.index);
    if (!m[1] && !FUEL_LABEL.test(line.slice(0, m.index - s))) continue;
    add(at, at, m[2], m[2]);
  }
  for (const m of text.matchAll(new RegExp(String.raw`(?<![\d.,])` + FUEL_NUM + String.raw`\s*` + FUEL_UNIT, "gi"))) {
    const { s, line } = lineOf(m.index), own = line.slice(0, m.index - s);
    // Not a worked example of the HSMT ("Ví dụ: máy A tuyên bố tiêu thụ nhiên liệu ở 75% ... là 3,7 l/h", IB2400062449).
    if (tolAfter(m.index + m[0].length) || /(?:kho[ảa]ng|~|≈|±|≥|>|=|≤|<|đ[ếe]n|t[ừu]|[-–]|\d[.,]?)\s*$/i.test(own) || /v[íi]\s*d[ụu]|example|tuy[êe]n\s*b[ốo]/i.test(line)) continue;
    const listed = /^\s*[-+*•]?\s*(?:(?:t[ạa]i|[ởo]|m[ứu]c)\s+)?@?\s*\d{2,3}\s*%\s*(?:t[ảa]i|c[ôo]ng su[ấa]t)?[^\d]{0,30}$/i.test(own)
      && FUEL_LABEL.test(text.slice(Math.max(0, s - 300), s).split("\n").slice(-3).join(" "));
    if (!FUEL_LABEL.test(own) && !listed) continue;
    add(m.index, m.index, m[0], m[1]);
  }
  return [...out.values()].sort((a, b) => a.index - b.index);
}
// The prime figures and the fuel limits the text gives, and the minimums taken from them.
export function powerRead(t) {
  // The fuel limits are read in the text as written (`ft`): `lowest` turns "≤ 21±2 lít/giờ" into 19, a most stricter than the
  // HSMT's (it allows 23); fuelFigures leaves a figure with a tolerance out (hints-audit 2026-11-17, IB2400493077).
  const ft = withoutOtherEquipment(unflatten(t)), text = lowest(ft), prime = [], fuel = [], secAt = sectionsOf(text);
  const pair = (a, ua, b, ub, at) => { const v = { [ua.toLowerCase() === "kva" ? "kVA" : "kW"]: numOf(a) }; Object.defineProperty(v, "sec", { value: secAt(at) }); if (b && ub.toLowerCase() !== ua.toLowerCase()) v[ub.toLowerCase() === "kva" ? "kVA" : "kW"] = numOf(b); return v; };
  for (const m of text.matchAll(/(?:≥|>=|tối thiểu|không (?:nhỏ|thấp) hơn)\s*:?\s*(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)\s*(kVA|kW)\b(?:\s*\/\s*(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)\s*(kVA|kW)\b)?/gi)) {
    const around = text.slice(Math.max(0, m.index - 160), m.index + 160), at = Math.min(m.index, 160);
    const p = nearest(around, at, PRIME_W), sb = nearest(around, at, STANDBY_W);
    // The engine's words of the line before do not reach a figure whose own line names the SET ("Năm sản xuất: Động cơ, đầu phát, …"
    // then "Công suất liên tục của tổ máy: ≥ 8,5 kVA / 8,5 kW", IB2400159665; no-nho-bo-doc 12/12/2026: the 8,5 was left out and the
    // alternator's 11 kVA / 11 kW of a later line became the minimum). Only when the own line has no engine word itself.
    const own = text.slice(text.lastIndexOf("\n", m.index - 1) + 1, m.index);
    // (not "Tổ máy phát điện 35 kVA: Đầu phát - công suất liên tục: ≥ 30 kVA", IB2300343943: the set's heading, the alternator's line)
    const ofSet = SET_W.test(own) && !ENGINE_W.test(own) && !ALT_W.test(own);
    if (!(p < sb && p <= 120) || (!ofSet && ENGINE_W.test(text.slice(Math.max(0, m.index - 300), m.index).split("\n").slice(-2).join(" ")))) continue;
    const v = pair(m[1], m[2], m[3], m[4], m.index);
    Object.defineProperty(v, "of", { value: ofSet ? "set" : ALT_LINE.test(own) && !SET_W.test(own) ? "alt" : null });
    prime.push(v);
  }
  // The alternator's own line ("Đầu phát: loại, điện áp, công suất: … công suất liên tục ≥ 11 kVA/11 kW", same HSMT) gives the
  // alternator's rating: left out ONLY when a line naming the set gave its figure (the alternator's line may be the only figure an HSMT
  // gives, and it stays then, as before).
  if (prime.some((v) => v.of === "set")) for (let i = prime.length - 1; i >= 0; i--) if (prime[i].of === "alt") prime.splice(i, 1);
  // 2026-11-04 regression: "Công suất liên tục (100% tải) 125kVA / 100 kW", "Công suất liên tục (kVA/kW) 100/80" and the
  // figure on the next line ("Công suất liên tục:" / "2.250kVA/1.800kW") were missed.
  // Also "(Kw/KVA) 60/75", "200/160 (kVA/kW)", "liên tục/ dự phòng: 6/6,5 KVA" and "Continuous 110KVA" (2026-11-04).
  const PRIME_LABEL = /(?:c[ôo]ng su[ấa]t\s+(?:li[êe]n t[ụu]c|c[ơo] b[ảa]n)|prime(?:\s+power)?|continuous(?:\s+power)?)/i;
  const tidy = (l) => l.replace(/\(\s*\d{2,3}\s*%[^)]{0,12}\)/g, " ").replace(/\(\s*kVA\s*[\/\\]\s*kW\s*\)([^\d\n]{0,20})(\d+(?:[.,]\d+)*)\s*\/\s*(\d+(?:[.,]\d+)*)(?![\d.,]*\s*(?:kva|kw))/i, "$1$2 kVA / $3 kW")
    .replace(/\(\s*kW\s*[\/\\]\s*kVA\s*\)([^\d\n]{0,20})(\d+(?:[.,]\d+)*)\s*\/\s*(\d+(?:[.,]\d+)*)(?![\d.,]*\s*(?:kva|kw))/i, "$1$2 kW / $3 kVA")
    .replace(/(\d+(?:[.,]\d+)*)\s*\/\s*(\d+(?:[.,]\d+)*)\s*\(\s*kVA\s*[\/\\]\s*kW\s*\)/i, "$1 kVA / $2 kW")
    .replace(/(li[êe]n t[ụu]c)\s*\/\s*(d[ựu] ph[òo]ng)\s*:?\s*(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)\s*(kVA|kW)\b/i, "$1 $3 $5, $2 $4 $5")
    // A table row with the unit column before the figure: "5  Công suất liên tục   kVA   ≥ 700" (IB2600603983, 2026-11-11).
    // Not "kWm" (the engine's shaft power).
    .replace(/(c[ôo]ng su[ấa]t\s+li[êe]n t[ụu]c|prime(?:\s+power)?|continuous(?:\s+power)?)\s+\(?(kVA|kW)\)?\s+(?:≥|>=|>)?\s*(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)(?![\d.,]*\s*(?:kva|kw))/i, "$1 $3 $2");
  const L = text.split("\n");
  for (let i = 0, off = 0; i < L.length; off += L[i].length + 1, i++) {
    let line = tidy(L[i]);
    const at = line.search(PRIME_LABEL);
    if (at >= 0 && !/\d/.test(line.slice(at)) && L[i + 1] && /^\s*[≥>=:]*\s*\d[\d.,\s]*(kva|kw)/i.test(tidy(L[i + 1]))) line += " " + tidy(L[i + 1]);
    const m = line.match(/(?:c[ôo]ng su[ấa]t\s+(?:li[êe]n t[ụu]c|c[ơo] b[ảa]n)|prime(?:\s+power)?|continuous(?:\s+power)?)[^\n\d≥≤]{0,60}?(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)\s*(kVA|kW)\b(?:\s*[\/(]\s*(\d{1,3}(?:[.,]\d{3})+|\d{1,4}(?:[.,]\d+)?)\s*(kVA|kW)\b)?/i);
    // "163kVA liên tục Prime/180kVA dự phòng Standby": the labels follow their figures; the 180 is the standby's, and a figure
    // after a label that follows its own figure is none's (2026-11-12 audit).
    const suffixed = m && /^(?:prime|continuous)(?:\s+power)?\s*\/\s*$/i.test(m[0].replace(/\d[\d.,]*\s*(?:kVA|kW)[\s\S]*$/i, "")) && /\d\s*(?:kVA|kW)\s*(?:li[êe]n t[ụu]c\s*|continuous\s*|c[ơo] b[ảa]n\s*)?$/i.test(line.slice(0, m.index));
    if (m && !suffixed && !STANDBY_W.test(line.slice(0, m.index + 20)) && !ENGINE_W.test(m[0])) prime.push(pair(m[1], m[2], m[3], m[4], off));
    STANDBY_W.lastIndex = 0;
  }
  for (const m of fuelFigures(ft)) {
    const before = ft.slice(Math.max(0, m.index - 200), m.index);
    if (!FUEL_LABEL.test(before)) continue;
    // A table row whose label wraps under its figure (IB2600603983, 2026-11-17: "+ Tiêu hao nhiên liệu ở   ≤ 156 lít/giờ"
    // then "mức 100% tải" alone on the next line, three rows of them): the load is the next line's, not the "100%" that
    // closes the row before (113 L/h of the 70% row was read as the 100% limit, and rows at 138–151 L/h were left out).
    // Only when the figure's own line has a label and no load, and the next line is nothing but the load.
    const ls = ft.lastIndexOf("\n", m.index - 1) + 1, own = ft.slice(ls, m.index), le = ft.indexOf("\n", m.index);
    // A level the HSMT itself marks optional is no limit: "Tối thiểu (bắt buộc): … ≤ 5,5 lít/giờ ở 75% tải. Nâng cao (lựa chọn): ≤ 4,5
    // lít/giờ ở 75% tải" (IB2300349583): the limit is the required 5,5.
    if (/n[âa]ng\s*cao\s*\(\s*l[ựu]a\s*ch[ọo]n\s*\)/i.test(own)) continue;
    const ne = le < 0 ? -1 : ft.indexOf("\n", le + 1), next = le < 0 ? "" : ft.slice(le + 1, ne < 0 ? ft.length : ne);
    const under = /\p{L}{2}/u.test(own) && !/\d{2,3}\s*%/.test(own) ? next.match(/^\s*(?:ở\s+)?(?:ho[ạa]t [đd][ộo]ng\s+)?(?:mức\s+)?(\d{2,3})\s*%\s*(?:tải|phụ tải|công suất|load)?\s*[.;,]?\s*$/i) : null;
    // The load right after the figure on its own line ("≤ 3,7 lít/giờ tại (75 %) tải định mức" then "≤ 5,0 lít/giờ tại
    // (100 %) tải định mức", IB2600570050 / IB2600588204, found by hints-audit.mjs 2026-11-17): 5,0 took the 75% of the
    // line before. Only when the figure's own line gives no load before it.
    const rest = ft.slice(m.index + m[0].length, le < 0 ? ft.length : le);
    // The load after the figure may be introduced by a few words (IB2300204857 "≤ 34 Lít/ giờ với mức 75% tải", IB2300230061
    // "≤ 23 lít/giờ ở chế độ hoạt động 75% tải", IB2400389666 "≤53 L/h (khi mức tải là 75%)"), or wrap to the next line
    // ("≤23 L/h (khi mức tải là" / "75%)", IB2500073242): without it a 75% limit was taken for the 100% one (hints-audit 2026-11-17).
    const lead = String.raw`^[\s(]*(?:(?:t[ạa]i|[ởo]|khi|at|@|v[ớo]i)\s+)*(?:(?:ch[ếe] [đd][ộo]\s+)?ho[ạa]t [đd][ộo]ng\s+|m[ứu]c\s+|t[ảa]i\s+(?:l[àa]\s+)?)*[\s(]*`;
    const afterOne = (s) => s.match(new RegExp(lead + String.raw`(\d{2,3})\s*%`, "i")) && s.match(new RegExp(lead + String.raw`(\d{2,3})\s*%\s*\)?\s*(?:t[ảa]i|ph[ụu] t[ảa]i|c[ôo]ng(?:\s*su[ấa]t)?|cs\b|load|[.;,)]|$)`, "i"));
    // The figure's own cell wraps after "là" and the "75%)" is alone on one of the next three lines (a neighbouring cell's
    // label may sit between them).
    const tail = /(?:l[àa]|khi|m[ứu]c|t[ạa]i|[ởo])\s*$/i.test(rest) && le >= 0 ? ft.slice(le + 1).split("\n", 3).find((l) => /^\s*\d{2,3}\s*%\s*\)?\s*$/.test(l)) : null;
    const wrapped = tail ? rest + " " + tail.trim() : rest;
    const after = /\d{2,3}\s*%/.test(own) ? null : afterOne(wrapped);
    // The load after the figure in the figure's own clause ("≤ 12 l/h tại 40 kW (100% tải); ≤ 9 l/h tại 30 kW (75% tải)",
    // IB2400062394: the 9 took the 100% of the clause before it). Only when the clause gives no load before the figure, one
    // load after it, and no other figure in L/h. A clause ends at ";" or at "," / "." before a space.
    const ownClause = own.slice(Math.max(own.lastIndexOf(";"), own.lastIndexOf(", ")) + 1), clause = rest.split(/;|[,.](?:\s|$)/)[0];
    const clauseLoads = [...clause.matchAll(/(\d{2,3})\s*%\s*\)?\s*(?:t[ảa]i|ph[ụu]\s*t[ảa]i|c[ôo]ng\s*su[ấa]t|cs\b|load|đ[ịi]nh\s*m[ứu]c)/gi)];
    // Or the clause is nothing but the load: "≤ 3,2 L/h (75%)", "43.6 lít/giờ ở 75%" (not "(sai số 10%)").
    const bareLoad = clause.match(/^\s*(?:\(\s*|(?:[ởo]|t[ạa]i|at|@)\s+)(\d{2,3})\s*%\s*\)?\s*$/i);
    const clauseLoad = clauseLoads.length === 1 ? clauseLoads[0] : clauseLoads.length ? null : bareLoad;
    const inClause = !after && clauseLoad && !/\d{2,3}\s*%/.test(ownClause) && (clause.match(/\d{2,3}\s*%/g) || []).length === 1 && !/l[íi]t\s*\/|\bl\s*\/\s*h/i.test(clause) ? clauseLoad : null;
    // The load on the line under the figure, after a few words ("Tiêu thụ nhiên liệu mức" / "14 ≤ 3,5 L/h" / "100% tải liên
    // tục", "Tiêu hao nhiên liệu" / "- ≤ 370 L/hr (Lít/giờ)" / "tại 75% công suất": hints-audit 2026-11-17). Only when the
    // figure's line gives no load, and the next line gives no other figure (it would be the next row's own load and limit).
    // A load before the figure that sits before its fuel label is the row above's ("75% tải liên tục" closing it); one after
    // the label that differs from the line under leaves the figure of no load we can use (-1).
    const nm = !after && !/\d{2,3}\s*%/.test(own) ? next.match(/^\s*[(\-–+*•]?\s*(?:(?:t[ạa]i|[ởo]|m[ứu]c|t[ảa]i|khi)\s*)*(\d{2,3})\s*%/i) : null;
    const below = nm && !/\d/.test(next.slice(nm.index + nm[0].length)) && !/[≤<]|l[íi]t\s*\//i.test(next) ? nm : null;
    const tail60 = before.slice(-60), bl = tail60.match(/(\d{2,3})\s*%(?![\s\S]*\d{2,3}\s*%)/);
    const labelAt = Math.max(-1, ...[...tail60.matchAll(new RegExp(FUEL_LABEL.source, "gi"))].map((x) => x.index));
    // A load before the figure's own line when that line has its own fuel label is the row above's too ("Thời gian chạy liên
    // tục 16h(50% CS)" then "Tiêu hao nhiên liệu « 4,83 L/h (100% CS)", IB2500266050).
    const ownLabel = FUEL_LABEL.test(own) && bl && bl.index < tail60.length - own.length;
    const fromBefore = (bl && below && bl.index < labelAt) || ownLabel ? null : bl;
    const load = after || inClause || under || (below && fromBefore && below[1] !== fromBefore[1] ? ["", "-1"] : below || fromBefore);
    const rq = clause.match(/\b(MRQ|RQ)\b/)?.[1];
    fuel.push({ v: m.v ?? numOf(m[1]), load: load ? Number(load[1]) : /đầy tải|full load/i.test(before.slice(-60)) ? 100 : null, ...(rq ? { rq } : {}) });
  }
  const one = (list) => (new Set(list).size === 1 ? list[0] : null);
  // Two figures at one load tagged MRQ and RQ: the limit is the RQ one (Khoa 2026-11-21, IB2500403535). Only when every figure
  // at that load carries one of the two tags; two figures with no RQ tag still give no limit.
  const rqOf = (at) => { const r = at.filter((x) => x.rq === "RQ"), m = at.filter((x) => x.rq === "MRQ"); return r.length && m.length && r.length + m.length === at.length ? r : at; };
  // A figure in the engine's or the alternator's section (an alternator of 11 kVA for an 8.5 kVA genset) is the genset's
  // only when no other is given; the smaller second genset (below) is still looked for among all. An alternator is rated
  // at 1–1.4 times its genset: a figure under "đầu phát" outside that is another genset of the tender (100 and 150 kVA,
  // 250 and 9.5 kVA), kept so that the sizes disagree and none is given.
  const own = prime.filter((v) => v.sec === "genset"), low = (u) => Math.min(...own.filter((v) => v[u] != null).map((v) => v[u]));
  // In the engine's section only a kW figure (shaft power) is the engine's: a kVA one is a genset's (300, 400, 450 kVA).
  const altFits = (v) => (v.sec === "engine" ? v.kVA == null : v.sec !== "alt" || ["kVA", "kW"].some((u) => v[u] != null && v[u] >= low(u) * 0.995 && v[u] <= low(u) * 1.4));
  // A statement of power in the engine's or the alternator's section is the genset's prime only when no other is given, and then
  // only if it is the size of the tender (plausible: 2026-11-12, 9 of 30 tenders that had only such statements asked a prime of
  // another size, 42 kVA for 40): marked `fromOther`.
  const list = own.length && prime.every(altFits) ? own : prime, viaOther = !own.length;
  const unit = list.some((v) => v.kVA != null) ? "kVA" : "kW", same = list.filter((v) => v[unit] != null).sort((a, b) => a[unit] - b[unit]);
  const p = primeTol(same.length && same.at(-1)[unit] <= same[0][unit] * 1.15 && (unit === "kVA" ? !prime.some((v) => v.kVA == null && v.kW < same[0].kVA * 0.68) : !KVA_FIG.test(text)) ? same[0] : null, ft), full = fuel.filter((x) => x.load === 100), any = fuel.filter((x) => x.load == null);
  // The 75 % and 50 % load limits of the HSMT (2026-11-09: 475 of 1,237 fuel lines of the analyses are at 75 %).
  return { prime, fuel, mins: { minPrime: p && viaOther ? { ...p, fromOther: true } : p, maxFuel: one(rqOf(full.length ? full : fuel.length === any.length ? any : []).map((x) => x.v)), maxFuel75: one(rqOf(fuel.filter((x) => x.load === 75)).map((x) => x.v)), maxFuel50: one(rqOf(fuel.filter((x) => x.load === 50)).map((x) => x.v)) } };
}
// The displacement (L) and the cylinders of an engine as its facts give them.
// The displacement of an engine in litres as a source gives it: a figure with its unit is taken as it is (litres, or cc /
// cm³ / ml divided by 1000: "105,56 L" of a Yuchai YC16VC was read as 0.1 L); with no unit up to 100 it is litres, over 130
// cc, in between none (it may be either).
// The unit may be in the label of the figure ("Displacement (L)" | "105.56").
const DISP_UNIT_L = /\(\s*(?:l|lít|lit)\s*\)|\b(?:litres?|liters?)\b/i, DISP_UNIT_CC = /\(\s*(?:cc|cm\s?[3³]|ml)\s*\)/i;
const dispLitres = (f) => litres(DISP_UNIT_L.test(f.label || "") && !/\d\s*(?:cc|cm|ml)/i.test(f.value) ? `${f.value} L` : DISP_UNIT_CC.test(f.label || "") ? `${f.value} cc` : f.value);
export const litres = (v) => {
  const s = String(v ?? ""), m = s.match(/\d{1,3}(?:[.,]\d{3})+(?!\d)|\d+(?:[.,]\d+)?/);
  if (!m) return null;
  // Cubic inches (a US data sheet: "912 in3", "912 cu. in.", "912 CID") were read as cc.
  if (/^\s*(in\s?[3³]|cu\.?\s*in\b|cid\b)/i.test(s.slice(m.index + m[0].length))) return Math.round(numOf(m[0]) * 0.016387064 * 1000) / 1000;
  const n = numOf(m[0]), unit = s.slice(m.index + m[0].length).match(/^\s*(cc|cm\s?[3³]|ml|l[íi]t|lit|liter|litre|ltr|L)\b/i)?.[1] || "";
  if (/^(cc|cm|ml)/i.test(unit)) return n / 1000;
  // In litres a figure written with three decimals ("9.726L", "1,116 L") is no thousand: an engine of 9726 L is none
  // (westinpower "Displacement | 9.726L" was read 9726 L, 2026-11-12). One separator: the decimal point; more: no figure.
  // Over 100 L in plain decimals stays (Yuchai YC16VC "105,56 L", Weichai 8WH32 257 L).
  if (unit && n > 100 && /[.,]/.test(m[0]) && /^\d{1,3}(?:[.,]\d{3})+$/.test(m[0])) return /^\d{1,3}[.,]\d{3}$/.test(m[0]) ? Number(m[0].replace(",", ".")) : null;
  if (unit) return n;
  return n <= 100 ? n : n > 130 ? n / 1000 : null;
};
// A model the HSMT writes (engine `isNamed`, alternator +80): its squashed code must match WHOLE tokens of the HSMT
// (named-token, 20/11/2026). The squashed text drops every boundary, so the substring test matched across words:
// "Model: 224D" held "el224d", "12VDC/24VDC" "dc24v", "220/380V" "v2203", "ACB 2500A" "b2500" (scan of the local bidhist,
// 928 tenders × 9,298 models: 185 pairs → 104 on whole tokens). Hints without `bounds` (built by hand) keep the substring test.
// A model the catalog writes CUT SHORT of the HSMT's model ("6BT5.9-G" where the HSMT names "6BT5.9-G2", "KTA50G" for
// "KTA50-G8", "4105D" in "HY4105D", 28 pairs of the scan) is NOT named either (khoa: "Khoa 20/11/2026").
export const named = (hints, model) => {
  const k = squashOf(model);
  if (k.length < 5) return false;
  const b = hints.bounds;
  if (!b) return hints.text.includes(k);
  for (let i = hints.text.indexOf(k); i >= 0; i = hints.text.indexOf(k, i + 1)) if (b[i] & 1 && b[i + k.length] & 2) return true;
  return false;
};
const CONF = { high: 30, medium: 15 };
// A supplier offering one engine with one alternator is one choice, however many gensets, pages or tables name it.
// Plain code-unit order (no locale), so the tie order of `candidates` is the same on every machine.
const cmpStr = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// FNV-1a, 32 bit, over the UTF-16 code units: a pure function of the string (no Math.random, no Node version or machine
// dependence). Equal scores are told apart by the hash of the row's identity, so the order is fixed but follows neither the
// walk of the catalog nor the alphabet (an alphabetical tie order favoured the suppliers named first: acepow-fuan 1.538 → 1.848 places).
const fnv1a = (s) => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return h >>> 0; };
// Doosan and Hyundai are one make for the group / ceiling of `candidates` (SAME_MAKER of catalog.js keeps both names on an
// engine): the same engine is "Hyundai / Doosan" or "Doosan / Hyundai" by what the sources say, and the first name used to
// put it in either group (P126TI, P086TII). Only the group label; `e.make` is not changed. Daewoo is folded in too (Khoa 21/11/2026 "có").
const makeGroup = (m) => (m === "Hyundai" || m === "Daewoo" ? "Doosan" : m);
// Hãng dùng để chấm / chia chỗ ở `candidates`: nhãn riêng của NCC (MODEL_MAKES `own` của catalog.js, Khoa 08/12/2026 câu 2: "không coi
// là hãng sản xuất thật") tính như chưa rõ hãng: không 60 điểm "có hãng", chung nhóm "?" của trần mỗi hãng, không chỗ dành MAKE_ROWS,
// không vào luật B. `e.make` (chữ hiển thị "<hãng> (nhãn riêng của NCC)") không đổi.
const realMake = (e) => ((e?.makes || []).some((m) => m.own) ? "" : e?.make || "");
const choiceKey = (r) => `${r.u.supplierId}\n${r.e.key}\n${r.a?.key || squashOf(r.u.other || "")}`;
// Một tổ máy một chỗ (mot-to-may-mot-dong, điều phối 13/12/2026; fg-wilson-sua câu 2 (a), soát #1620 mục 3): bảng web của NCC thường
// không ghi đầu phát, tờ PDF của cùng tổ máy ghi (fg-wilson P12-1S n106 ↔ n1006 FGL10031), nên `choiceKey` khác nhau và một tổ máy
// chiếm hai chỗ. Dòng bảng web và dòng tờ PDF (`sheetParts`) cùng NCC + cùng khoá động cơ + cùng tên tổ máy (gensetKeyOf) + cùng
// tần số của dòng (một bên KHÔNG ghi tần số thì không mâu thuẫn: bảng web fg-wilson / pauway không ghi, tờ ghi; hai số khác nhau thì
// không gộp), công suất không mâu thuẫn (`powerAgree`), một bên KHÔNG ghi đầu phát → một chỗ: giữ dòng ĐIỂM CAO HƠN (bằng điểm:
// dòng đứng trước theo thứ tự xếp; điểm KHÔNG đổi). Hai dòng khác nhóm xếp `late` (máy 60 Hz khi HSMT không nêu, trái câu đồng bộ
// thương hiệu: tờ ghi đầu phát LL5114H mà bảng web không ghi) chỉ gộp khi dòng giữ ở nhóm SAU (dòng tờ cho biết máy 60 Hz / trái
// câu, dòng giữ không che điều đó): fg-wilson P250-5, pauway PWY4500-60. Dòng kia rời danh sách chọn; phần dòng giữ còn thiếu (đầu phát, mức công suất, thông số
// của dòng) ghi ở `sameSet` kèm nguồn của ĐÚNG dòng đó. Hai bên ghi hai đầu phát khác nhau là hai cấu hình thật: giữ cả hai. Hai
// dòng cùng bảng web hay cùng là tờ PDF: không xét ở đây.
const altPartOf = (r) => r.a?.key || squashOf(r.u.other || "");
// Công suất không mâu thuẫn: mỗi mức (prime / standby) và đơn vị (kVA / kW) CẢ HAI dòng cùng ghi thì lệch ≤ 0,5 (làm tròn số nguyên:
// pauway PWP10 7 ↔ 7,2 kW, PWY40 38 ↔ 37,5 kVA) HOẶC lệch ≤ 1 VÀ ≤ 1 % (pauway PWY4500-60 standby 4537 ↔ 4538 kVA, cùng 3630 kW ÷ 0,8
// = 4537,5); 12 ↔ 13 kVA, fg-wilson P13.56 prime 15 ↔ 12,5 kVA là mâu thuẫn (mot-to-may-sua-nho, soát #1637 câu 1). Mức chỉ một bên
// ghi không tính là mâu thuẫn.
export const powerAgree = (p, q) => {
  for (const lvl of Object.keys(p || {})) for (const unit of ["kVA", "kW"]) {
    const x = p[lvl]?.[unit], y = q?.[lvl]?.[unit], d = x != null && y != null ? Math.abs(x - y) : 0;
    if (d > 0.5 + 1e-9 && (d > 1 + 1e-9 || d > Math.max(Math.abs(x), Math.abs(y)) * 0.01 + 1e-9)) return false;
  }
  return true;
};
// rows: đã xếp theo rowOrder. → Set các dòng rời danh sách chọn; dòng giữ nhận `sameSet` (mảng { u, a, other, power, specs }).
// tierOf(r): nhóm xếp của dòng (`tier` của candidates: 0 trước, số lớn xếp sau); mặc định: mọi dòng cùng nhóm.
const freqAgree = (x, y) => x == null || y == null || x === y;
// westinpower-tan-so (Khoa duyệt 14/12/2026; chỉ westinpower): tờ khác tần số hoặc điện áp là cấu hình riêng (TP1100TS 60 Hz
// 220/127 V n1080 ↔ 380/220 V n1083 cùng tên, cùng động cơ). Hai dòng tờ của westinpower (n 1001–1999: tờ đọc bằng mẫu và bảng tờ
// cũ) chỉ là một tổ máy khi CẢ HAI ghi cùng tần số + điện áp của dòng đầu tờ (`setVolt`, catalog.js setVoltKey); một bên không
// ghi (bảng tờ cũ n1118 TP220TS: link 50 Hz mà chữ tờ 60 Hz 277/480 V, dòng bảng không ghi điện áp) thì không gộp. Dòng bảng web
// (n < 1000) như cũ.
export const setCfgOf = (u) => (u.supplierId === "westinpower" && CAT.setVoltKey(u.freq, u.setVolt)) || null;
const cfgAgree = (x, y) => x.u.supplierId !== "westinpower" || !(CAT.isSheetNo(x.u.n) && CAT.isSheetNo(y.u.n)) || (!!setCfgOf(x.u) && setCfgOf(x.u) === setCfgOf(y.u));
// Tên tổ máy của bảng web có hậu tố 60 Hz ĐỨNG SAU số cỡ (soát #1653, điều phối 13/12/2026): "<số><chữ>[- / cách]60",
// "<số><- / cách>60" hoặc "<số>-6" (PWY900-60, HC34GF60, PWC275D-60, PWY110D-60, P13.5-6). Số cỡ kết thúc bằng 60 KHÔNG phải 60 Hz:
// PWP60, HC-60, P160, GF-360, KP-6 không khớp. Mẫu điều phối đề xuất /\d(?:(?:[A-Za-z]+|[-/ ])60|-6)$/ bỏ sót "<số><chữ>-60" (quét
// danh mục: 33 tên pauway PWC275D-60 … PWY412D-60): thêm "[-/ ]?" sau chữ.
export const WEB_60_NAME = /\d(?:[A-Za-z]+[-/ ]?60|[-/ ]60|-6)$/i;
// is60(r): dòng là máy 60 Hz xếp sau khi HSMT không nêu tần số (`silent60` của candidates).
export function oneSetRows(rows, tierOf = () => 0, is60 = (r) => !!r.silent60) {
  const groups = new Map(), gone = new Set(), idx = new Map(rows.map((r, i) => [r, i]));
  for (const r of rows) {
    if (!r.u.genset) continue;
    const k = `${r.u.supplierId}\n${r.e.key}\n${CAT.gensetKeyOf(r.u.genset)}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(r);
  }
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    // Dòng không ghi đầu phát đã giữ lại (đã nhận phần của dòng kia): dòng không đầu phát sau nó cùng `choiceKey`, `seen` của
    // `choose` đã gộp như cũ; không cho nó ghép tiếp với dòng có đầu phát khác (cấu hình thật).
    const keptBare = new Set();
    for (const w of list) {
      if (gone.has(w) || altPartOf(w) || keptBare.has(choiceKey(w))) continue;
      const p = list.find((x) => x !== w && !gone.has(x) && altPartOf(x) && !!x.u.sheetParts !== !!w.u.sheetParts && freqAgree(w.u.freq, x.u.freq) && cfgAgree(w, x) && powerAgree(w.u.power, x.u.power) && powerAgree(x.u.power, w.u.power));
      if (!p) continue;
      const [keep, drop] = w.score > p.score || (w.score === p.score && idx.get(w) < idx.get(p)) ? [w, p] : [p, w];
      if (tierOf(keep) < tierOf(drop)) continue;
      // Khác nhau ở máy 60 Hz khi HSMT không nêu (`is60`, mot-to-may-sua-nho, soát #1637 câu 2, điều phối 13/12/2026): chỉ gộp khi dòng
      // bảng web tự cho biết nó là máy nào — tên tổ máy có hậu tố 60 / -6 (pauway PWY900-60) hoặc bảng web ghi Hz. kaihua KH-24GF /
      // KH-32GF / KH-200GF: bảng web dùng một tên cho cả 50 và 60 Hz, không ghi Hz → không gộp vào tờ 60 Hz. Khác nhau ở câu đồng bộ
      // thương hiệu (tờ ghi đầu phát trái câu, bảng web không ghi: pauway PWP165, fg-wilson P250-5) KHÔNG cần điều kiện này: cùng máy.
      const webRow = w.u.sheetParts ? p : w;
      if (is60(keep) !== is60(drop) && webRow.u.freq == null && !WEB_60_NAME.test(String(webRow.u.genset).trim())) continue;
      gone.add(drop);
      if (keep === w) keptBare.add(choiceKey(w));
      const kp = keep.u.power || {}, power = {};
      for (const [lvl, v] of Object.entries(drop.u.power || {})) for (const unit of ["kVA", "kW"]) if (v?.[unit] != null && kp[lvl]?.[unit] == null) (power[lvl] ||= {})[unit] = v[unit];
      const own = new Set((keep.u.specs || []).map((f) => f.key));
      const fill = { u: drop.u, a: keep.a ? null : drop.a || null, other: altPartOf(keep) ? null : drop.u.other || null, freq: keep.u.freq == null ? drop.u.freq ?? null : null, power, specs: (drop.u.specs || []).filter((f) => !own.has(f.key)) };
      (keep.sameSet ||= []).push(fill);
      const what = [fill.a || fill.other ? `đầu phát ${fill.a?.model || fill.other}` : "", fill.freq ? `tần số ${fill.freq} Hz` : "", Object.keys(power).length ? "công suất" : "", fill.specs.length ? `thông số ${[...new Set(fill.specs.map((f) => f.key))].join(", ")}` : ""].filter(Boolean);
      keep.why.push(`cùng tổ máy ${keep.u.genset} với dòng ${drop.u.sheetParts ? "tờ PDF" : "bảng"} n ${drop.u.n} của NCC: tính một chỗ${what.length ? `; bổ sung từ dòng đó: ${what.join(", ")}` : ""}`);
    }
  }
  return gone;
}
// Rows per engine (more for the engine the HSMT names) and per supplier, so other engines and suppliers get a place too.
// Alternators a supplier sells under its OWN label (Khoa 20/11/2026, #969 "B"): an explicit list of supplier + the code of
// its labelled alternators, not a rule for other suppliers. eastern-lion's "EL 164D" / "ELS 184F" are found in the catalog
// only because eastern-lion's own tables list them (web/catalog.js OWN_ALT / ALT_TABLES): `candidates` gives its rows no
// "alternator found" +40 (nor the +3 per figure type) on EVERY such row, also rows main already scored with an EL alternator
// (Khoa chốt (i) 20/11/2026; đo cloud: 22.755 lượt-cặp −40, dòng eastern-lion trong top 30: 684 → 93). The records stay
// (catalog, web). Other suppliers' rows with an EL alternator are not in the list.
export const OWN_BRAND_ALTS = [{ supplierId: "eastern-lion-fuan", code: /^ELS?\s?\d{3}[A-Z]{0,2}$/i, khoa: "Khoa 20/11/2026" }];
const PER_ENGINE = 3, PER_NAMED_ENGINE = 8, PER_SUPPLIER = 4, CN_ROWS = 12, MAKE_ROWS = 3, SYNC_ROWS = 6, SYNC_PER_SUPPLIER = 2;
// A ceiling per engine make among the rows (Khoa, 2026-11-12): Cummins and Perkins, with the most datasheet figures, took 30
// of 30 rows (IB2600592658, 2880: 30 Cummins). When the HSMT names no engine make or model, a make has at most MAKE_CAP
// of the rows; what the ceiling leaves empty is filled with the best-scored rows left, whatever their make.
export const MAKE_CAP = 10;
// Hai luật điểm của bước chọn ứng viên (Khoa duyệt 20/11/2026 "làm cả A và B"). Sau đo mẫu (A đổi top 30 theo độ phủ
// tờ hãng trong cn/, không theo chất lượng động cơ) Khoa 20/11/2026: "đo lại B xem như thế nào rồi tính tiếp, áp luôn cho
// các hãng trung quốc" → B MẶC ĐỊNH BẬT (`GENBID_CAND_B=0` tắt); A MẶC ĐỊNH TẮT, Khoa CHƯA duyệt bật (`GENBID_CAND_A=1` để đo).
const CAND_DEFAULT = { A: "0", B: "1" };
// Luật B không đụng 5 dòng đầu của xếp hạng cũ (B tắt): Khoa 20/11/2026 "Sửa luật B rồi chạy lại".
const PIN_TOP = 5;
// Luật B: một model chỉ nhường chỗ cho model khác của hãng khi đã có dòng của B_MIN_SUPPLIERS NCC KHÁC NHAU (Khoa 21/11/2026,
// đo cloud lần 2: số NCC mỗi model trong top 30 tụt 3,03 → 1,92, 1.769 cặp lượt-model còn 1 NCC).
const B_MIN_SUPPLIERS = 2;
const candRuleOn = (k) => { const v = String(process.env[`GENBID_CAND_${k}`] ?? "").trim() || CAND_DEFAULT[k]; return v !== "0"; };
// Luật A: động cơ có datasheet của CHÍNH hãng động cơ. Chặt: một fact của model (modelFacts) mang `sheet` (bảng của NCC
// `role: engine_maker` có tiêu đề ghi đúng một mã là model này, hoặc dòng bảng của chính NCC đó ghi đúng mã model; không
// tính bảng "Datasheet: …" của hãng tổ máy / NCC lắp ráp, không tính tờ của khung máy chia cho các model của khung) hoặc
// `maker` (công suất động cơ do NCC engine_maker ghi), VÀ NCC đó là hãng của động cơ: một hãng của `e.make` có trong
// tên / thương hiệu / id của NCC (weichai-power ghi thương hiệu "Baudouin", dcec "Cummins", perkins "Perkins"). NCC
// engine_maker ghi động cơ hãng khác, hay động cơ chưa rõ hãng: không tính. → id các NCC đó (rỗng: không có).
export function isEngineMakerOf(e, s) {
  const makes = String(e?.make || "").split(" / ").map((m) => m.trim().toLowerCase()).filter(Boolean);
  if (!makes.length || s?.role !== "engine_maker") return false;
  const names = [supplierFamily(s, true), s.names?.en, ...(s.names?.brands || []), s.id].filter(Boolean).map((x) => String(x).toLowerCase().replace(/[-_]+/g, " "));
  return makes.some((m) => names.some((n) => n.includes(m)));
}
export function engineMakerSheets(e, ef, sup) {
  return [...new Set((ef || []).filter((f) => (f.sheet || f.maker) && isEngineMakerOf(e, sup.get(f.supplierId))).map((f) => f.supplierId))];
}
// The make of a genset maker for Đồng bộ thương hiệu (syncCheck): a supplier that is no distributor, whose name or id is
// of a make (supplier-family.mjs familyOf). A Chinese company whose name carries a foreign make ("… Cummins Power …") is an
// assembler, not that maker: null, as is an assembler whose name is no make (cgm-italia).
const CN_FAMILY = new Set(["Weichai", "Yuchai", "SDEC", "Nianfeng", "Bobig", "Jet-Power", "Wintpower", "SmartGen", "Harsen", "Mebay", "Lixise"]);
// The make a supplier's record gives (supplier-family.mjs familyOf of its name / brands / id). A make of Chinese makers
// (CN_FAMILY) read from a supplier based in another country is an abbreviation that clashes, not that make: Saudi Diesel
// Equipment Co (SA) writes itself "(SDEC)", which is no Shanghai Diesel (SDEC). Such a supplier has no make (2026-11-12).
export function supplierFamily(r, withBrands = false) {
  const f = familyOf(r?.names?.en, ...(withBrands ? r?.names?.brands || [] : []), r?.id);
  return f && CN_FAMILY.has(f) && r?.country && r.country !== "CN" ? null : f;
}
export function gensetMakerOf(r) {
  if (!r || r.role === "distributor") return null;
  const f = supplierFamily(r);
  return f && r.country === "CN" && !CN_FAMILY.has(f) ? null : f || null;
}
// The minimums of the HSMT that fit the genset of this run: a tender of several sizes gives the fuel of its small one
// (104 L/h beside 2500 kVA), an OCR slip a prime of 107 kVA for 8.5 kVA, "lưu lượng dầu đến bơm ≤ 450 lít/giờ" a fuel
// limit for 500 kVA (2026-11-03 scan of 390 HSMT). Such a figure would rank every candidate down: left out.
const LOAD_100 = /100\s*%|full[\s-]*load|đầy tải|满载|全负载/i;
export function plausible(hints, cap) {
  if (!cap) return hints;
  const kva = cap.unit === "kVA" ? cap.value : cap.value / 0.8, out = { ...hints }, mp = hints.minPrime;
  const mpKva = mp ? (mp.kVA ?? (mp.kW != null ? mp.kW / 0.8 : null)) : null;
  if (mpKva != null && (mpKva < kva * 0.5 || mpKva > kva * 1.6)) out.minPrime = null;
  // From the section of the engine or of the alternator: a prime of the genset only if it is the size (±1.2%).
  else if (mp?.fromOther && mpKva != null && Math.abs(mpKva / kva - 1) > 0.012) out.minPrime = null;
  if (hints.maxFuel != null && (hints.maxFuel < kva * 0.12 || hints.maxFuel > kva * 0.6)) out.maxFuel = null;
  if (hints.maxFuel75 != null && (hints.maxFuel75 < kva * 0.09 || hints.maxFuel75 > kva * 0.45)) out.maxFuel75 = null;
  if (hints.maxFuel50 != null && (hints.maxFuel50 < kva * 0.06 || hints.maxFuel50 > kva * 0.3)) out.maxFuel50 = null;
  if (hints.minDisp != null && hints.minDisp > Math.max(4, kva * 0.15)) out.minDisp = null;
  if (hints.minCyl != null && kva < 60 && hints.minCyl > 4) out.minCyl = null;
  // A largest displacement below the least one, or too small for this power, is another genset's.
  if (hints.maxDisp != null && ((out.minDisp != null && hints.maxDisp < out.minDisp) || hints.maxDisp < kva * 0.01)) out.maxDisp = null;
  return out;
}
// The candidates' power band (Khoa, 2026-11-12): a row whose rating is from 100% (less the 0.5% of rounding the checks
// allow: 0.995, as `gap` and the prime check) to 120% of the HSMT's size. It was 95% to 140%.
export const NEAR_LOW = 0.995, NEAR_HIGH = 1.2;
// A small genset (Khoa, 2026-11-12: 44 sizes had under 5 candidates): from 30 kVA down the band goes to 140%; over 30 kVA it
// stays 120%. 30 kVA is of the small ones. A size in kW is the same genset at 0.8 (30 kVA = 24 kW). One function for every place
// of the band: the candidates, Tìm NCC (fitsCap, engineRows, mergeFind) and the texts. (sizeBlocks keeps NEAR_HIGH: there 1.2
// is the standby / prime relation of one genset, not a band of candidates.)
export const SMALL_KVA = 30, NEAR_HIGH_SMALL = 1.4;
export function bandOf(cap) {
  const small = !!cap && cap.value > 0 && (cap.unit === "kW" ? cap.value <= SMALL_KVA * 0.8 + 1e-9 : cap.value <= SMALL_KVA + 1e-9);
  return { low: NEAR_LOW, high: small ? NEAR_HIGH_SMALL : NEAR_HIGH, text: small ? "100% đến 140%" : "100% đến 120%" };
}
// The alternator record a row's "other" cell names. The cell often carries the make ("Stamford S5L1D-H41", "Leroy-Somer
// TAL044"), which the catalog's key leaves out: try the cell as written, then without the make words at its start.
// A make of one or two words ("Stamford", "Leroy Somer", "Mecc Alte", "FG Wilson"; Khoa 19/11/2026 altof-fgw: "FG Wilson FGL20060"
// and "Leroy Somer TAL-A47-A" were left whole because only the first word was tried as a make). FG Wilson is read here only
// at the start of the cell (as the catalog reads it in the alternator's own cell), it is not in CAT.ALT_BRANDS.
const ALT_CELL_MAKE = [...(CAT.ALT_BRANDS || []).map(([re]) => re), /^fg[\s-]?wilson$/i];
export function altOf(alts, cell) {
  const s = String(cell || "").trim(), hit = alts.get(CAT.keyOf(s));
  if (hit) return hit;
  let rest = s;
  for (let i = 0; i < 3; i++) {
    // a two-word make first, only when the two words ARE the make ("Leroy Somer"; "Stamford HCI" is a make and a code
    // fragment, not one), then a one-word make as before; then what is left of the cell
    const m = rest.match(/^(\S+)\s+(\S.*)$/), m2 = rest.match(/^(\S+\s+\S+)\s+(\S.*)$/);
    const whole = (w) => ALT_CELL_MAKE.some((re) => { const k = re.exec(w); return !!k && k[0].length === w.length; });
    const pick = (m2 && whole(m2[1]) ? m2 : null) || (m && ALT_CELL_MAKE.some((re) => re.test(m[1])) ? m : null);
    if (!pick) break;
    rest = pick[2].trim();
    const r = alts.get(CAT.keyOf(rest));
    if (r) return r;
  }
  return null;
}
// Hãng đầu phát cần xác nhận (Khoa 23/11/2026, baifa điểm 2): dòng của NCC ghi mã thuộc họ của một hãng dưới tiêu đề cột của
// hãng khác (catalog.js altMakeAsk gắn `makeAsk` = "mã … dưới cột …" lên bản ghi đầu phát của dòng). Không tin bên nào: với
// CHÍNH dòng đó hãng đầu phát là "cần xác nhận", dù khoá đầu phát có hãng từ dòng của NCC khác. `u`: bản ghi động cơ của dòng.
export const altMakeAskOf = (a, u) => (a?.uses || []).find((x) => x.makeAsk && x.supplierId === u?.supplierId && x.n === u?.n && x.table === u?.table && x.row === u?.row)?.makeAsk || null;
// Luật đã duyệt (tach-mu-2, Khoa 21/11/2026 chọn M): catalog tách "X" và "X^" (tờ Baudouin chú thích "^ Primarily for ESP applications"). Chỉ để LOẠI ở `candidates`:
// khoá không có số của một loại (xi lanh, dung tích, đường kính × hành trình) mượn số của khoá kia; khoá có số riêng giữ số riêng
// (8M33D1012E311 không bị "12V / 31.8" của aosif ở khoá ^ kéo lại). Điểm thông số (`eKeys`) không mượn.
const TWIN_KEYS = new Set(["cyl", "disp", "bore"]);
const caretTwin = (k) => (k.endsWith("^") ? k.slice(0, -1) : `${k}^`);
function twinFacts(e, ef, facts) {
  const twin = facts.get(`engine:${caretTwin(e.key)}`);
  if (!twin?.length) return [];
  const own = new Set([...ef, ...e.uses.flatMap((u) => u.specs || [])].map((f) => f.key));
  return twin.filter((f) => TWIN_KEYS.has(f.key) && !own.has(f.key));
}
// Điểm thông số chuẩn ở bước chọn ứng viên (diem-thong-so-chuan, Khoa 14/12/2026): mặc định BẬT, GENBID_SPEC_POINTS=0 tắt (so trước / sau).
export const specPointsOn = () => process.env.GENBID_SPEC_POINTS !== "0";
export function candidates(cat, cap, hints0, { suppliers = [], origin = "all", cn = new Set(), facts = modelFacts(cat, suppliers), focus = null, max = 30, sync = null, keep = null, makeCap = MAKE_CAP, patches = true, blocked = null, pinTop = PIN_TOP, std = null } = {}) {
  // std: Map khoá động cơ → SE.engineStd (mục của doc bản chuẩn; chỉ khi cờ GENBID_STD_ENGINE BẬT — mặc định, "0" = tắt —, prep / do-gop
  // truyền). null = đường cũ. Cờ bật: SỐ + `ids` + cờ K2 từ doc, luật loại y như đường cũ (web/spec-std.js; K1, Khoa 01/12/2026).
  suppliers = usableSuppliers(suppliers);
  const hints = plausible(hints0, cap), sup = new Map(suppliers.map((s) => [s.id, s])), alts = new Map((cat.alternators || []).map((a) => [a.key, a])), rowsMap = normRowsOf(suppliers);
  let offerIdx0 = null;
  const offerIdx = () => (offerIdx0 ||= ctlOffersOf(suppliers));
  const band = bandOf(cap), ruleA = candRuleOn("A"), ruleB = candRuleOn("B");
  const inRange = (x) => x != null && x >= cap.value * band.low && x <= cap.value * band.high + 1e-9;
  // First gate: any rating of the row in the band. A size the HSMT writes as standby stops here. A size with no rating written
  // is the prime (Khoa 21/11/2026): the row's prime must be in the band too, judged below (`ruled: "band"`, with its reason).
  const near = (u) => !cap || Object.values(u.power || {}).some((p) => inRange(p[cap.unit]));
  // `dropped`: the rows a minimum of the HSMT rules out (left out of the candidates), with the reasons.
  const rows = [], dropped = [], engineByKey = new Map((cat.engines || []).map((x) => [x.key, x])), freqSheets = hints.freq ? engineSheetsOf(cat, suppliers) : null;
  for (const e of cat.engines || []) {
    if (focus && !focus.has(e.key)) continue;
    const viaCn = origin === "cn" && CAT.originOf(e) === "other";
    const ef = facts.get(`engine:${e.key}`) || [], eKeys = new Set(ef.map((f) => f.key));
    // Số của bản chuẩn cho model này (null: không cờ / không doc; từng nhóm null: nhóm đó giữ đường cũ, Khoa 30/11/2026).
    const sx = std ? std.get(e.key) || null : null;
    // Số dùng cho luật loại: của khoá + số mượn từ khoá X ↔ X^ (twinFacts).
    const borrowed = twinFacts(e, ef, facts), rf = borrowed.length ? [...ef, ...borrowed] : ef, twinUses = engineByKey.get(caretTwin(e.key))?.uses || [];
    // Displacement voters of this engine (dispVoters), built once when a row needs them.
    let voters = null;
    const dispVoter = (s) => {
      if (!voters) voters = engineDispVoters(e, ef, sup, rowsMap);
      return voters.get(s) ?? s;
    };
    // Cờ BẬT: NCC được bỏ phiếu ở lượt này = NCC của lá phiếu đường cũ (facts + dòng của nhóm xuất xứ); `ids` của bản chuẩn
    // lọc theo đó (bản chuẩn dựng trên mọi NCC).
    let runIds = null;
    const inRun = (id) => (runIds ||= new Set([...ef.map((f) => f.supplierId), ...e.uses.map((x) => x.supplierId)])).has(id);
    // Dòng tự mâu thuẫn hình học của động cơ (và của khoá X ↔ X^ mượn số), tính một lần khi lá phiếu cần (geoKeep).
    let geo;
    const geoOf = () => (geo === undefined ? (geo = geoVoteOn() ? geoRows([...e.uses, ...twinUses], rowsMap) : null) : geo);
    for (const u of e.uses) {
      // The genset model the HSMT names (Khoa 2026-11-12, IB2600601812 "Mã hiệu DHY110K SE"): its row stays whatever its
      // power reads (Hyundai's DHY110KSE table gives the engine's 100 kW only, no kVA) and goes first.
      const gNamed = !!hints.named?.models?.length && !!(u.line || u.lines) && hints.named.models.some((m) => NG.namesModel([u.title, u.genset, u.line, ...(u.lines?.rows || [])].filter(Boolean).join("\n"), m));
      if (!(gNamed && hints.named.strict) && ((!u.line && !u.lines) || !near(u) || (hints.freq && u.freq && u.freq !== hints.freq) || (viaCn && !cn.has(u.supplierId)))) continue;
      // NCC vai `other` (bán sản phẩm khác, không phải tổ máy: bruno-generators tháp đèn; Khoa 13/12/2026): dòng của nó không là ứng
      // viên tổ máy, kể cả khi HSMT nêu model (động cơ của tháp đèn không phải cấu hình máy phát). Số của dòng vẫn ở `facts` như cũ.
      if (NOT_GENSET_ROLES.has(sup.get(u.supplierId)?.role)) continue;
      // Dòng nghi sai (Chất lượng 1, Khoa 18/11/2026; row-flags-lib.mjs blockedRows): số vô lý chưa được "cho dùng", hoặc
      // "bỏ hẳn" trên màn Nhà cung cấp → cả dòng ra khỏi ứng viên, kể cả model HSMT nêu (dữ liệu dòng sai, không phải
      // động cơ sai). Thông số của dòng vẫn ở `facts` như trước (số đông, chấm đạt), chỉ dòng không được chọn làm cấu hình.
      if (blocked?.size && blocked.has(lineKey(u))) { dropped.push({ e, u, ruled: ["rowflag"], src: {} }); continue; }
      // Fact đầu phát theo số pha tổ máy (phaseFits): số pha của chính dòng, không có thì số pha HSMT nêu.
      const setPhase = rowPhaseOf(u)?.phase ?? hints.phase ?? null;
      const a = u.other ? altOf(alts, u.other) : null, af = a ? (facts.get(`alternator:${a.key}`) || []).filter((f) => phaseFits(f, setPhase)) : [];
      const s = sup.get(u.supplierId), rowCtrl = CAT.controllersIn(u.line || (u.lines?.rows || []).join(" "));
      // ten-bdk-dung-may (Khoa 13/12/2026): a controller of the supplier's record is WRITTEN as offered for THIS row only when the row,
      // its table / page for the whole range, or the one-machine page of this row names it (ctl-offer.mjs, `offers`); else "có dùng …,
      // chưa rõ cho máy này" (`ctlUsed`). The POINTS stay main's (điều phối 13/12/2026, đầu cuối #1584: Khoa approved how it is written,
      // not a new ranking): every controller of the row and of the record (`ctlAll`) scores as before.
      const ctlCls = s?.controllers?.length ? offerIdx().forRow({ ...u, engineKey: e.key }) : [];
      const offers = [...rowCtrl, ...ctlCls.filter((x) => CO.isOffer(x.kind)).map((x) => x.entry)], ctlUsed = ctlCls.filter((x) => !CO.isOffer(x.kind)).map((x) => x.entry);
      const ctlAll = [...rowCtrl, ...(s?.controllers || [])];
      const ctrlNamed = ctlAll.some((c) => hints.ctrlModels.includes(CAT.keyOf(c.model || "")) || hints.ctrlMakes.includes(c.brand));
      const why = [], specAsk = [];
      let score = 0;
      const isNamed = named(hints, e.model) || gNamed;
      if (gNamed) { score += 2000; why.push("tổ máy đúng model HSMT nêu đích danh"); }
      else if (isNamed) { score += 1000; why.push("HSMT ghi model động cơ này"); }
      // The genset make the HSMT names: a row of that maker (its record's name / brands), not of an assembler.
      if (!gNamed && hints.named?.make && NG.makerOf(sup.get(u.supplierId), hints.named.make)) { score += 300; why.push(`tổ máy hãng ${hints.named.make} HSMT nêu`); }
      // Sources that name two makes ("Cummins / Doosan"): either one is the HSMT's.
      const makeNamed = (e.make || "").split(" / ").find((m) => hints.engineMakes.includes(m));
      if (makeNamed) { score += 300; why.push(`hãng động cơ ${makeNamed} HSMT nêu`); }
      if (ctrlNamed) { score += 200; why.push("có bộ điều khiển hãng HSMT nêu"); }
      // The controller the HSMT names by its own word (rule 5, Khoa 18/11/2026: PowerCommand, AmpSentry, EMCP…): the same
      // 200 points; a row without it stays (the configuration is "không đạt" at the controller, Khoa câu 2 (a)).
      const ctlTerm = (hints.trait?.controllers || []).find((x) => [u.line, ...(u.lines?.rows || []), ...ctlAll.map((c) => `${c.brand || ""} ${c.model || ""} ${c.line || c.text || ""}`)].some((l) => ET.termHit(x.term, l)));
      if (ctlTerm) { score += 200; why.push(`có bộ điều khiển ${ctlTerm.term} HSMT nêu`); }
      if (realMake(e)) score += 60;
      // Xuất xứ Trung Quốc (Khoa, 2026-11-03): an engine of a Chinese make before a foreign one a supplier in China
      // offers. Those had more datasheet figures and filled 20 of the 30 rows; the make the HSMT names (300) still wins.
      if (origin === "cn" && !viaCn) { score += 250; why.push("động cơ hãng Trung Quốc"); }
      // A foreign make whose row names a Chinese plant (DCEC, SME, Perkins Wuxi…) is made in China (Khoa, 2026-11-16,
      // in place of 2026-10-29): it counts as a Chinese engine.
      else if (origin === "cn") { const m = CAT.madeAt(e, u); if (m.at === "CN") { score += 250; why.push(`động cơ hãng ngoại sản xuất tại Trung Quốc (nguồn ghi «${m.why}»)`); } }
      // Nơi sản xuất of each part the HSMT asks of the group (partOriginOfHsmt basis "origin", Khoa 2026-11-16/17): a
      // place the row names outside the group is not met — the engine's row is left out, an alternator / controller made
      // there takes 300 points off; a place in the group (or the country Khoa settled on for the make) is met; nothing
      // written: kept, "cần xác nhận nơi sản xuất" (the CO). A brand asked keeps the make filter as before.
      const made = {};
      let madeOut = false;
      // sanq ghi "UK/INDIA": có thể làm ở Anh hoặc Ấn Độ. Một trong hai ngoài nhóm HSMT đòi thì giữ dòng, gắn cần xác nhận (Khoa 22/11/2026).
      // "JAPAN OR CHINA": như UK/INDIA, nhưng luật nhà máy Trung Quốc chỉ áp ở G7 / G7EU (Khoa 22/11/2026).
      const twoPlaces = GROUP_ORIGIN.has(origin) ? placesInRow(e, u) : null, placeCn = twoPlaces?.includes("CN");
      const placeUnsure = !!twoPlaces && (!placeCn || origin === "g7" || origin === "g7eu") && twoPlaces.some((c) => !CAT.COUNTRY_GROUP[origin].includes(c));
      if (placeUnsure) { made.engine = "?"; why.push(`cần xác nhận nơi sản xuất động cơ (NCC ghi «${placeCn ? "JAPAN OR CHINA" : "UK/INDIA"}»)`); }
      if (GROUP_ORIGIN.has(origin) && hints.madeRule) {
        const inG = (c) => CAT.COUNTRY_GROUP[origin].includes(c), MR = hints.madeRule;
        const judge = (part, m) => {
          made[part] = m.at;
          if (m.at === "?") return why.push(`cần xác nhận nơi sản xuất ${PART_VI[part].toLowerCase()}`) && 0;
          why.push(`${PART_VI[part].toLowerCase()} sản xuất tại ${madeVi(m.at)}${m.why ? ` (${/^(hãng|mặc định)/.test(m.why) ? m.why : `nguồn ghi «${m.why}»`})` : ""}${inG(m.at) ? "" : `, HSMT đòi nơi sản xuất ${GROUP_NAME[origin]}`}`);
          return inG(m.at) ? 1 : -1;
        };
        if (MR.engine?.basis === "origin" && !placeUnsure && judge("engine", CAT.madeAt(e, u)) < 0) { score -= 600; madeOut = true; }
        if (MR.alternator?.basis === "origin" && a && judge("alternator", CAT.madeAt(a, u)) < 0) score -= 300;
        if (MR.controller?.basis === "origin" && ctlAll.length) {
          const ms = ctlAll.map((c) => CAT.madeIn("controller", [c.brand], [u.line, c.line || c.text], c.model));
          const best = ms.find((m) => m.at !== "?" && inG(m.at)) || ms.find((m) => m.at === "?") || ms[0];
          if (judge("controller", best) < 0) score -= 300;
        }
      }
      // A controller named: on the row, or in the supplier's record (then every row of that supplier; points as main). The reason
      // says which (Khoa 19/11/2026 "ok": the 50 points showed no reason): the row, this machine's page (ten-bdk-dung-may), or a
      // sentence not for this machine ("NCC có dùng …, chưa rõ cho máy này").
      const names = (l) => [...new Set(l.map((c) => [c.brand, c.model].filter(Boolean).join(" ")).filter(Boolean))].slice(0, 3).join(", ");
      if (ctlAll.length) {
        score += 50;
        why.push((rowCtrl.length ? `dòng ghi bộ điều khiển ${names(rowCtrl)}` : offers.length ? `trang của máy này ghi bộ điều khiển ${names(offers)}` : `NCC có dùng ${names(ctlUsed.length ? ctlUsed : s?.controllers || [])}, chưa rõ cho máy này`).trim());
      }
      // A controller with its maker's datasheet: its functions can be checked against the HSMT.
      if (ctlAll.some((c) => c.model && factsFor(facts, "controller", c.model).length)) { score += 40; why.push("bộ điều khiển có datasheet hãng"); }
      // Luật A: động cơ có datasheet của chính hãng động cơ (engineMakerSheets), 40 điểm. MẶC ĐỊNH TẮT (candRuleOn).
      if (ruleA && engineMakerSheets(e, ef, sup).length) { score += 40; why.push("động cơ có datasheet hãng"); }
      score += 8 * Math.min(eKeys.size, 8);
      // Below a minimum of the HSMT by every source that gives the figure (an engine no source gives it for is not).
      const srcOf = {}, NORM = specNormOn(), ND = specNormOn("disp"), NC = specNormOn("other"), NF = specNormOn("fuel"), normSkip = [];
      // GENBID_SPEC_NORM=1: a figure is read through the normalization layer (normFig); one it cannot compare gives null.
      const ctxOf = (f) => NORM_CTX.get(f) || ((u.specs || []).includes(f) ? useNormCtx(u, rowsMap) : undefined);
      const nfig = (f, want) => { const x = normFig(f, ctxOf(f), want); if (!x.ok) normSkip.push({ key: f.key, label: f.label, value: f.value, why: x.why, supplierId: f.supplierId ?? u.supplierId, line: f.line ?? u.line }); return x.ok ? x.r : null; };
      // The cylinder count the suppliers agree on by the majority rule (majorityOf, lech-cot-9 18/11/2026) settles it: the row is
      // judged by it alone (longkai's "No. cylinders | V 12" for the 6-cylinder QSK19-G4 no longer keeps it for "≥ 12 xi
      // lanh"). No such value: as before. The displacement too (MAJ_KEYS, Khoa 19/11/2026), its voters merged by dispVoters:
      // Chinese suppliers copy one template table, so counting each made a copied error win (MTU 1600 ×6, TAD1341GE).
      // Luật (hình học geoKeep → người bỏ phiếu → số đông) là của web/spec-std.js voteOf: một bản cho cả hai đường.
      const majOf = (all0, key) => STD.voteOf(all0, key, { geo: geoOf(), ownOf: (f) => ((u.specs || []).includes(f) ? u : null), sid: (f) => f.supplierId ?? u.supplierId, voter: dispVoter, tally: CAT.tally });
      // Đường bản chuẩn (cờ BẬT, K1 Khoa 01/12/2026): SỐ + `ids` từ doc, cờ hình học + nhóm chép bảng từ doc (K2), CÙNG luật.
      const stdAll = (key) => STD.stdVotes(key === "cyl" ? sx.cyl : key === "disp" ? sx.disp : sx.compr, key === "cyl" ? STD.READ_CYL : key === "disp" ? STD.READ_DISP : STD.READ_COMPR, inRun);
      const stdMaj = (d, key) => STD.voteOf(d.all, key, { geo: geoVoteOn() ? d.geo : null, voter: d.voter, tally: CAT.tally });
      const below = (key, min, read) => {
        if (sx && (key === "cyl" ? sx.cyl : key === "disp" ? sx.disp : null)) {
          const d = stdAll(key), mj = min && MAJ_KEYS.has(key) ? stdMaj(d, key) : null, r = STD.lowOf(d.all, min, mj);
          if (r) srcOf[key] = { std: true, ...(r.mj ? { win: r.mj.win, votes: r.mj.votes, ...(r.mj.group ? { group: r.mj.group, exact: r.x } : {}) } : {}) };
          return r ? r.x : null;
        }
        const all = [...rf, ...(u.specs || [])].filter((f) => f.key === key).map((f) => [f, read(f.value, f)]);
        const mj = min && MAJ_KEYS.has(key) ? majOf(all, key) : null, r = STD.lowOf(all, min, mj);
        // Dung tích: so chặt bằng số chính xác nhất của nhóm thắng (DP222CB {21.9, 21.927} ↔ ≥ 21.927 đạt; Y490D 2.67 ↔ ≥ 2.672 loại).
        // Normalized: a source giving a figure the layer cannot compare (no unit, cc...) is "Chưa rõ": the row is not left out.
        if (r) { const fs = all.filter(([, x]) => x != null && x !== BLOCK); srcOf[key] = r.mj ? { n: fs.length, win: r.mj.win, votes: r.mj.votes, ...(r.mj.group ? { group: r.mj.group, exact: r.x } : {}) } : { n: fs.length, sources: new Set(fs.map(([f]) => `${f.supplierId ?? ""}#${f.n ?? ""}`)).size, ofRow: fs.filter(([f]) => (u.specs || []).includes(f)).length }; }
        return r ? r.x : null; };
      // No displacement given: bore × stroke × cylinders (web/conversions.js displacement), when the sources give them.
      // Bore and cylinders of ONE line (Codex R236, Khoa 10/12/2026): taken apart, sources that disagree gave a displacement of
      // one source's bore and another's cylinders, by their order. The row's own line first, then each fact line; else one
      // source (supplier + n: a datasheet writes "Bore" and "Cylinders" on two lines); else no displacement is worked out.
      const given = [...rf, ...(u.specs || [])], own = (f) => (u.specs || []).includes(f);
      const factLine = (f) => (own(f) ? `${u.supplierId}#${u.n}#${u.line}` : `${f.supplierId}#${f.n}#${f.line}`), srcKey = (f) => (own(f) ? `${u.supplierId}#${u.n}` : `${f.supplierId}#${f.n}`);
      const bores = [...given.filter((f) => f.key === "bore" && own(f)), ...given.filter((f) => f.key === "bore" && !own(f))], cyls = given.filter((f) => f.key === "cyl");
      const pairBy = (by) => { for (const x of bores) { const y = cyls.find((c) => by(c) === by(x)); if (y) return [x, y]; } return null; };
      // Sources that AGREE on one bore × stroke and one cylinder count still give it, from two lines (soát #1460, điều phối
      // 10/12/2026: 1004G 3,99 L, its bore on one line and cylinders on another, left out of "≥ 4,2 L" before); only sources
      // that disagree give none.
      const one = (list) => list.length && new Set(list.map((f) => numbersIn(f.value).join("x"))).size === 1;
      const [bs, z] = pairBy(factLine) || pairBy(srcKey) || (one(bores) && one(cyls) ? [bores[0], cyls[0]] : [null, null]);
      const nbs = ND && bs && hints.minDisp && !given.some((f) => f.key === "disp") ? nfig(bs, { unit: "mm" }) : null, nz = ND && z && nbs ? nfig(z, {}) : null;
      const [b, st] = ND ? [nbs?.bore?.bore, nbs?.bore?.stroke] : bs ? numbersIn(bs.value) : [], n = ND ? nz?.count ?? null : z ? numbersIn(z.value)[0] : null;
      const calcX = !given.some((f) => f.key === "disp") && b > 50 && st > 50 && n ? Math.PI / 4 * b * b * st * n / 1e6 : null;
      const calcL = calcX != null ? Math.round(calcX * 100) / 100 : null;
      // So với ngưỡng HSMT theo số chữ số thập phân của NGƯỠNG (mot-to-may-mot-dong, điều phối 13/12/2026; cùng luật làm tròn
      // roundCompat của web/spec-std.js, Khoa 19–20/11/2026): số hình học làm tròn về số chữ số của ngưỡng ra đúng ngưỡng (và lệch ≤ 1 %
      // như roundCompat) là đạt: 5016-E61TRG3 61,1227 L ↔ ≥ 61,123 L đạt; 61,12 L ↔ ≥ 61,123 L, 2,67 ↔ ≥ 2,672 vẫn dưới. Không dung sai %.
      const calcLow = calcX != null && hints.minDisp && calcX < hints.minDisp && !STD.roundCompat(calcX, hints.minDisp);
      // Normalized: litres only as the source writes them (cc has no formula in web/conversions.js: not compared).
      // BLOCK: the layer read a figure but cannot compare it (a figure, not just an empty / text cell).
      const nread = (f, want, get) => { const x = normFig(f, ctxOf(f), want); if (x.ok) return get(x.r) ?? null; normSkip.push({ key: f.key, label: f.label, value: f.value, why: x.why, supplierId: f.supplierId ?? u.supplierId, line: f.line ?? u.line }); return x.why.includes("value") ? null : BLOCK; };
      const dispOf = ND ? (v, f) => nread(f, { unit: "L" }, (r) => r.num) : (v, f) => dispLitres(f);
      const cylOf = NC ? (v, f) => nread(f, {}, (r) => r.count) : (v) => numbersIn(v)[0] ?? null;
      // Bản chuẩn có mục dung tích mà KHÔNG phiếu nào thuộc lượt (`inRun`: mọi `ids` là NCC incomplete / ngoài nhóm xuất xứ) = như
      // không có số: vẫn tính bore × stroke (S1 soát #1330, Khoa 07/12/2026 "incomplete = bot không dùng"), y như cờ tắt.
      const dl = (hints.minDisp ? below("disp", hints.minDisp, dispOf) : null) ?? (!(sx?.disp && stdAll("disp").all.length) && calcLow ? calcL : null), cl = hints.minCyl ? below("cyl", hints.minCyl, cylOf) : null;
      // Below a minimum of the HSMT (displacement, cylinders, prime) or past its largest displacement: the row is left out,
      // unless the HSMT names its engine model (`named`): then its sources disagree with the HSMT's own choice, and it
      // stays with 600 points off and the reason, for the agent to see.
      const ruled = madeOut ? ["made"] : [];
      // Đặc thù hãng động cơ (rule 1, Khoa 18/11/2026: "chỉ gợi ý hãng đó"): an engine of another make, or of no make the
      // sources agree on, is left out (the engine model the HSMT names stays, as for every rule here).
      const traitMake = hints.trait?.engineMake;
      if (traitMake && !(e.make || "").split(" / ").includes(traitMake)) { ruled.push("trait"); why.push(`HSMT ghi ${hints.trait.engineTerms.map((x) => x.term).join(", ")} (đặc thù động cơ ${traitMake}), động cơ ${e.make ? `hãng ${e.make}` : "chưa rõ hãng"}`); }
      const byMaj = (k) => (srcOf[k]?.std ? ` (bản chuẩn${srcOf[k].win != null ? `, số đông nhà cung cấp: ${Object.entries(srcOf[k].votes).map(([v, c]) => `${v} × ${c}`).join(", ")}` : ""})` : srcOf[k]?.win != null ? ` (số đông nhà cung cấp: ${Object.entries(srcOf[k].votes).map(([v, c]) => `${v} × ${c}`).join(", ")})` : "");
      if (dl != null) { score -= 600; ruled.push("disp"); why.push(`dung tích ${dl} L < ${hints.minDisp} L HSMT yêu cầu${byMaj("disp")}`); }
      // Past the largest displacement the HSMT allows: by the value the suppliers agree on (majority, voters merged as for
      // the minimum; Khoa 19/11/2026 "có"), else by every source as before.
      // Cờ BẬT + model có số dung tích trong bản chuẩn: lá phiếu từ doc (stdVotes), CÙNG luật.
      const sdMax = sx?.disp && hints.maxDisp ? stdAll("disp") : null;
      const dhF = sdMax ? sdMax.all : hints.maxDisp ? given.filter((f) => f.key === "disp").map((f) => [f, dispOf(f.value, f)]) : [];
      const mjMax = dhF.length && MAJ_KEYS.has("disp") ? (sdMax ? stdMaj(sdMax, "disp") : majOf(dhF, "disp")) : null;
      // Trần so như main (× 1,005), bằng số chính xác nhất của nhóm thắng (web/spec-std.js overOf).
      const over = hints.maxDisp ? STD.overOf(dhF, hints.maxDisp, mjMax) : null;
      if (over) { score -= 600; ruled.push("maxDisp"); if (mjMax) srcOf.maxDisp = { ...(sdMax ? { std: true } : {}), win: mjMax.win, votes: mjMax.votes, group: mjMax.group, exact: over.x }; else if (sdMax) srcOf.maxDisp = { std: true }; why.push(`dung tích ${over.x} L > ${hints.maxDisp} L HSMT cho phép${byMaj("maxDisp")}`); }
      if (cl != null) { score -= 600; ruled.push("cyl"); why.push(`${cl} xi lanh < ${hints.minCyl} HSMT yêu cầu${byMaj("cyl")}`); }
      // The HSMT gives the bare count (cylExact, Khoa 2026-11-17): another count by every source that gives one, the
      // row's own cell first ("12V", "12.V"), is left out too (a 12-cylinder engine for "6 xy lanh"). Sources that
      // disagree on the count: not judged, as for the minimums.
      else if (hints.minCyl && hints.cylExact) {
        const cnt = (v) => { const m = String(v ?? "").match(/\d{1,2}/); return m ? Number(m[0]) : null; };
        const ownC = [...(u.specs || []).filter((f) => f.key === "cyl").map((f) => cnt(f.value)), ...(u.line ? CAT.cellsOf(u.line).filter((c) => /^\s*(?:\d{1,2}\s*[.\-]\s*[VL]|[VL]\s*-?\s*\d{1,2})\s*$/i.test(c)).map(cnt) : [])].filter((x) => x != null);
        // No cell of its own: the engine's count the suppliers agree on by the majority rule, when there is one.
        // Cờ BẬT + model có số xi lanh trong bản chuẩn: lá phiếu từ doc (stdVotes), CÙNG luật (số đông, không có thì mọi số).
        const sdCyl = ownC.length || !sx?.cyl ? null : stdAll("cyl");
        const eMaj = ownC.length ? null : sdCyl ? stdMaj(sdCyl, "cyl") : majOf(rf.filter((f) => f.key === "cyl").map((f) => [f, cylOf(f.value, f)]));
        const cs = ownC.length ? ownC : eMaj ? [eMaj.win] : sdCyl ? sdCyl.all.map(([, x]) => x).filter((x) => x != null) : rf.filter((f) => f.key === "cyl").map((f) => cnt(f.value)).filter((x) => x != null);
        if (STD.exactOff(cs, hints.minCyl)) { if (eMaj) srcOf.cyl = { ...(sdCyl ? { std: true } : {}), win: eMaj.win, votes: eMaj.votes }; else if (sdCyl) srcOf.cyl = { std: true }; score -= 600; ruled.push("cyl"); why.push(`${cs[0]} xi lanh, HSMT ghi ${hints.minCyl} xi lanh${byMaj("cyl")}`); }
      }
      // The row's prime output (catalog.js reads it from the column titles) below the prime the HSMT asks for.
      const pr = u.power?.prime, mp = hints.minPrime;
      // kVA and kW both asked ("≥ 500 kVA / 425 kW"): either below is below (Codex R237, Khoa 09/12/2026).
      const lowKva = !!(mp?.kVA && pr?.kVA != null && pr.kVA < mp.kVA * 0.995), lowKw = !!(mp?.kW && pr?.kW != null && pr.kW < mp.kW * 0.995);
      const lowPrime = pr && mp && (lowKva || lowKw);
      if (lowPrime) { score -= 600; ruled.push("prime"); why.push(`Prime ${pr.kVA ?? "?"} kVA / ${pr.kW ?? "?"} kW < ${lowKva ? `${mp.kVA} kVA` : `${mp.kW} kW`} HSMT yêu cầu`); }
      // The size read as prime (Khoa 21/11/2026): a row in the band only by another rating (prime 95 / standby 105 for 100 kVA).
      else if (cap && !gNamed && cap.rating !== "standby" && !inRange(rowPower(u, cap))) { const x = rowPower(u, cap); score -= 600; ruled.push("band"); why.push(`công suất tính theo prime ${Math.round(x * 100) / 100} ${cap.unit}, ngoài ${band.text} của ${cap.value} ${cap.unit}`); }
      // Its own fuel consumption in L/h above the most the HSMT allows (Khoa, 2026-11-12): the row is left out like one under
      // a minimum (same exception: `named` stays, with 300 points off). A row with no L/h figure at that load is kept.
      let fuelOver = false, fuelNoLoad = false;
      for (const [fk, hk, at] of [["fuel", "maxFuel", ""], ["fuel75", "maxFuel75", " ở 75% tải"], ["fuel50", "maxFuel50", " ở 50% tải"]]) {
        let fl = hints[hk] && (u.specs || []).find((x) => x.key === fk && /l\s*\/\s*h|l\/hr|lít|lph/i.test(`${x.label} ${x.value}`) && !/g\s*\/\s*(k?w|hp|ps)/i.test(String(x.value)));
        let fv = fl ? fuelAt(fl, FUEL_LOAD[fk]) : null, nNoLoad = false, fromSheet = false;
        // Normalized: the first figure of the key in L/h at the HSMT's load (100 / 75 / 50%), the load written in the
        // source (a 75 / 50% cell counts, loadFrom "key"); none → not compared, the row stays with no points off.
        if (NF && hints[hk]) {
          fl = null; fv = null;
          for (const x of (u.specs || []).filter((y) => y.key === fk)) {
            const r = nfig(x, { unit: "L/h", load: FUEL_LOAD[fk] });
            if (r && r.num != null) { fl = x; fv = r.num; nNoLoad = r.cond?.load == null; break; }
          }
          // The row gives no comparable figure: the engine maker's own sheet of this engine, as fuelChecks grades it (điều phối
          // 22/11/2026, Khoa "có làm đi"), so a row is not picked to be graded not_met on the same figure. Within the limit: no points.
          if (fv == null) { const sh = sheetFuel(ef, fk); if (sh) { fl = sh.f; fv = sh.v; fromSheet = true; } }
        }
        // Not judged: a bound ("< 10": only says it is under 10) and a figure no genset of this size burns (> 0.6 L/h per kVA: a
        // kW / kVA pair or a g/kWh figure under a wrong heading, "Cons 100% (L/H) 220/275" for 242 kVA).
        const unsure = fl && (/^\s*[<≤]|<=/.test(String(fl.value)) || (cap && fv != null && fv > (cap.unit === "kVA" ? cap.value : cap.value / 0.8) * 0.6));
        // A 100% figure whose heading names no load (the catalog files "Fuel consumption (L/h)" under 100%) is not left out either (the old
        // 300 points off stay): only a load written in the label that is the HSMT's (100% / full load) counts. 75% and 50% are in the label by construction.
        const loadUnstated = fk === "fuel" && fl && (NF ? nNoLoad : !LOAD_100.test(String(fl.label)));
        if (fv != null && !unsure && fv > hints[hk]) {
          fuelOver = true;
          // Khoa 25/11/2026: label with no load stated → no points off (flags + a note to confirm); a stated load keeps -300 and "ruled".
          if (loadUnstated) { fuelNoLoad = true; why.push(`tiêu hao${at} ${fv} L/h${fromSheet ? " (tờ hãng động cơ)" : ""} > ${hints[hk]} L/h HSMT cho phép, nguồn không ghi mức tải: cần xác nhận`); }
          else { score -= 300; ruled.push(fk); why.push(`tiêu hao${at} ${fv} L/h${fromSheet ? " (tờ hãng động cơ)" : ""} > ${hints[hk]} L/h HSMT cho phép`); }
        }
      }
      // An alternator the supplier labels with its own brand (OWN_BRAND_ALTS) is found in the catalog only from that supplier's
      // own tables: "found" says nothing of it, so neither the +40 nor its figures' bonus; named by the HSMT still counts.
      const ownAlt = a && OWN_BRAND_ALTS.some((x) => x.supplierId === u.supplierId && x.code.test(String(a.model).trim()));
      // altAsk: hãng đầu phát của dòng này cần xác nhận (altMakeAskOf): không cộng 80 điểm theo HÃNG (model HSMT nêu thì vẫn cộng).
      const altAsk = a ? altMakeAskOf(a, u) : null;
      if (altAsk) why.push(`cần xác nhận hãng đầu phát (NCC ghi ${altAsk})`);
      if (a) { if (!ownAlt) score += 40; if ((!altAsk && (a.make || "").split(" / ").some((m) => hints.altMakes.includes(m))) || named(hints, a.model)) { score += 80; why.push("đầu phát HSMT nêu"); } if (!ownAlt) score += 3 * Math.min(new Set(af.map((f) => f.key)).size, 6); }
      score += CONF[s?.confidence] || 0;
      // Not for the named genset model: its table may give no figure in the HSMT's unit (rowPower is then huge).
      if (cap && !gNamed) score -= Math.round(100 * Math.max(0, rowPower(u, cap) / cap.value - 1));
      const maker = sync && s?.role === "genset_oem" ? gensetMakerOf(s) : null;
      if (maker) why.push(`tổ máy của chính hãng ${maker} (HSMT đòi đồng bộ thương hiệu)`);
      // The other arrangement of cylinders than the HSMT asks (Khoa, 2026-11-17): by the row's own "cyl" cell when it
      // names one, else by the engine's sources (below). A source giving the count only says nothing.
      if (hints.cylLayout) {
        // Also a cell of the row written "12.V" / "6.L" / "V-12" (uleengen: the catalog reads no "cyl" from "12.V"); a bare
        // "12V" or "6L" cell is not read here: it may be the battery's volts or the litres.
        const cellLay = (c) => (/^\s*(?:\d{1,2}\s*[.\-]\s*V|V\s*-\s*\d{1,2}|V\d{1,2})\s*$/i.test(c) ? "v" : /^\s*(?:\d{1,2}\s*[.\-]\s*L|L\s*-\s*\d{1,2})\s*$/i.test(c) ? "inline" : null);
        const own = [...(u.specs || []).filter((f) => f.key === "cyl").map((f) => layoutOf(f.value)), ...(u.line ? CAT.cellsOf(u.line).map(cellLay) : [])].filter(Boolean);
        // Of the engine: an arrangement two suppliers at least write. One supplier's table alone is not taken for the
        // engine (aosif writes "12V" for the 6-in-line KTA19-G9A and QSK19; liangzi-yangzhou "12 L" for KTA38), only
        // for its own row. Both arrangements written by two suppliers each: not judged.
        const bySup = { v: new Set(), inline: new Set() };
        for (const f of ef) { const l = f.key === "cyl" ? layoutOf(f.value) : null; if (l) bySup[l].add(f.supplierId ?? ""); }
        // The row's own cell does not rule it out when at least two other suppliers write the arrangement the HSMT asks for this
        // engine AND they outnumber the suppliers on the row's side, the row's own included (Khoa 22 and 23/11/2026: liangzi
        // "12L" for the V12 KTA38 and longkai "V12" for the 6-in-line QSK19 stay; a "10V" DP180LB, 6 suppliers against 2, goes).
        const against = own.length ? [...bySup[hints.cylLayout]].filter((x) => x !== u.supplierId).length : 0;
        const outvoted = own.length > 0 && own.every((x) => x !== hints.cylLayout) && against >= 2 && against > new Set([...bySup[own[0]], u.supplierId]).size;
        const lay = outvoted ? [] : own.length ? own : Object.keys(bySup).filter((k) => bySup[k].size >= 2);
        if (lay.length && lay.every((x) => x !== hints.cylLayout)) { score -= 600; ruled.push("layout"); why.push(`xi lanh ${lay[0] === "v" ? "chữ V" : "thẳng hàng"}, HSMT yêu cầu ${hints.cylLayout === "v" ? "chữ V" : "thẳng hàng"}`); }
      }
      // Số pha của dòng (Khoa 24/11/2026, `rowPhaseOf`), hai chiều: dòng có căn cứ khác số pha HSMT đòi thì loại. Gói đòi một pha mà dòng
      // không có căn cứ pha nào thì giữ, cần xác nhận; gói không nêu rõ số pha mà dòng ghi một pha cũng giữ, cần xác nhận.
      const rowPh = rowPhaseOf(u), phWhy = rowPh && (rowPh.basis || `bảng NCC ghi ${rowPh.phase === 1 ? "một" : "ba"} pha («${rowPh.text}»)`);
      if (rowPh && hints.phase && rowPh.phase !== hints.phase) { score -= 600; ruled.push("phase"); why.push(`${phWhy}, HSMT yêu cầu ${hints.phase} pha`); }
      else if (hints.phase === 1 && !rowPh) why.push("cần xác nhận số pha: dòng không ghi số pha, HSMT yêu cầu 1 pha");
      else if (!hints.phase && rowPh?.phase === 1) why.push(`cần xác nhận số pha: ${phWhy}, HSMT không nêu rõ số pha`);
      // The row's fuel against the HSMT's (Khoa 20/11/2026): a row whose page says gas / gasoline is dropped for a diesel
      // HSMT (one that names none counts as diesel), a gasoline row for a gas HSMT and the other way round; dual (gasoline
      // + LPG / gas) suits both. A row with no fuel written stays. `u.fuel` is written by web/catalog.js (fuelOf).
      if (fuelOff(hints.fuel, u.fuel)) { score -= 600; ruled.push("fuel"); why.push(`nhiên liệu ${u.fuel === "gas" ? "khí" : u.fuel === "gasoline" ? "xăng" : u.fuel === "diesel" ? "diesel" : "xăng / khí"} (${u.fuelWhy || "bảng nguồn"}), HSMT ${hints.fuel === "diesel" ? "diesel" : hints.fuel === "gas" ? "khí" : "xăng"}`); }
      // Dòng không tự ghi tần số (Khoa 24/11/2026, `freqVerdict`): chính dòng / mã / tờ hãng trái gói thì loại; chỉ NCC khác ghi
      // tần số kia thì giữ, gắn cần xác nhận. Dòng của cả "X" và "X^" (tach-mu-2) cùng tính.
      const hzV = hints.freq ? freqVerdict(e, u, hints.freq, { twinUses, sup, sheets: freqSheets }) : null;
      if (hzV?.out) { score -= 600; ruled.push("freq"); why.push(hzV.why); }
      else if (hzV?.ask) why.push(hzV.why);
      // HSMT không nêu tần số (Khoa 10/12/2026; IB2200094981 sanq KTA19G3 60 Hz từng lên hạng 1): máy 60 Hz không bị loại, chỉ đứng
      // sau mọi dòng khác (`late`). ĐIỂM giữ nguyên: trừ điểm đẩy dòng xuống dưới 0, rơi khỏi cấu hình ghép (soát #1463).
      // Tần số của CHÍNH dòng (ô tần số, cột tốc độ, tên kaihua "-60"), không theo NCC khác.
      const silent60 = !!hints.freqSilent && (hzOfRow(u) || hzOfName(u) || hzOfCode(e)) === 60;
      if (silent60) why.push("máy 60 Hz, HSMT không nêu tần số (mặc định 50 Hz): xếp sau");
      // Đồng bộ thương hiệu / cấm tổ máy lắp ráp OEM (syncRowVerdict): dòng không đạt xếp sau, không loại.
      const sv = syncRowVerdict(sync, hints.oemBan, { e, a, s, ctl: rowCtrl, altAsk: !!altAsk });
      why.push(...sv.why);
      const syncOff = sv.off;
      const byTwin = (ruled.includes("cyl") && !srcOf.cyl?.std && borrowed.some((f) => f.key === "cyl")) || ((ruled.includes("disp") || ruled.includes("maxDisp")) && !srcOf.disp?.std && !srcOf.maxDisp?.std && borrowed.some((f) => f.key === "disp" || f.key === "bore")) || ((hzV?.kind === "makerList" || hzV?.kind === "only50") && twinUses.some(hzOfRow));
      if (byTwin) why.push(`có dùng số của mã ${caretTwin(e.key)} (mã cùng gốc, khác dấu "^")`);
      if (cap && cap.rating !== "standby" && isEspCode(e)) { score -= 600; ruled.push("esp"); why.push(`mã "^": tờ hãng ghi chủ yếu cho dự phòng (ESP), HSMT đòi công suất liên tục`); }
      // Tỉ số nén HSMT ghi trơ là số chính xác (Khoa 21/11/2026, IB2600603983: "cần phải khớp với yêu cầu của hsmt"): cùng
      // một thước với bước chấm (comprOff). Nguồn không ghi / mâu thuẫn / không đọc được thì giữ dòng. Gói nhiều cỡ không
      // xét: comprOf đọc cả HSMT, chưa biết con số thuộc cỡ nào.
      if (hints.comprExact && hints.compr != null && !hints.multiSize) {
        // Mã có tiền tố nước ("UK 4006-23TAG2A") là mã gốc do NCC ghi kèm nơi sản xuất: dùng số của mã gốc.
        // Cờ BẬT + model có tỉ số nén trong bản chuẩn (trừ mã COMPR_SAME: bản chuẩn không biết hai mã là một): giá trị đứng
        // đầu của bản chuẩn thay luật "mọi nguồn một số".
        // Cờ BẬT + model có tỉ số nén trong bản chuẩn (trừ mã COMPR_SAME: bản chuẩn không biết hai mã là một): số của doc (NCC
        // của lượt), CÙNG luật comprOffOf "mọi số là một số đến độ làm tròn, khác số HSMT".
        const sdC = sx?.compr && !COMPR_SAME.has(e.key) ? stdAll("compr").all.map(([, x]) => x) : null;
        const offStd = sdC && STD.comprOffOf(sdC, hints.compr) ? [...new Set(sdC)] : null;
        const off = sdC ? null : comprOff([...ef, ...(facts.get(`engine:${COMPR_SAME.get(e.key)}`) || [])], hints.compr);
        if (offStd) { score -= 600; ruled.push("compr"); why.push(`tỉ số nén ${offStd.join(" / ")} (bản chuẩn), HSMT ghi ${hints.compr}:1`); }
        if (off) { score -= 600; ruled.push("compr"); why.push(`tỉ số nén ${[...new Set(off.map((f) => String(f.value).trim()))].join(" / ")}, HSMT ghi ${hints.compr}:1`); }
        // Điểm cộng (diem-thong-so-chuan): mọi số nguồn khớp số HSMT ghi (cùng thước làm tròn comprFit) → +60; không nguồn → cần xác nhận.
        if (specPointsOn() && !offStd && !off) {
          const xs = sdC || [...ef, ...(facts.get(`engine:${COMPR_SAME.get(e.key)}`) || [])].filter((f) => f.key === "compr").map((f) => comprFig(f.value));
          const v = STD.comprVerdictOf(xs, { kind: "exact", x: hints.compr });
          if (v === "met") { score += SW.POINTS.compression; why.push(`tỉ số nén ${[...new Set(xs)].join(" / ")} khớp HSMT ${hints.compr}:1`); }
          else specAsk.push(v === "none" ? "tỉ số nén" : "tỉ số nén (nguồn ghi khác nhau)");
        }
      }
      // Tỉ số nén ≥ / > / ≤ / < / khoảng (phương án đo 13/12/2026, chờ điều phối quyết): cùng mức trừ 600 khi MỌI số nguồn ghi
      // (bản chuẩn khi có, không thì fact của động cơ) ngoài yêu cầu (STD.comprVerdictOf "not_met", cùng hàm của bước chấm); số
      // không đọc được, có số thoả, không nguồn → giữ.
      let comprMet = false, specFail = false;
      if (hints.comprReq) {
        const sdQ = sx?.compr && !COMPR_SAME.has(e.key) ? stdAll("compr").all.map(([, x]) => x) : null;
        // Fact: số chữ số lẻ như nguồn viết (comprDecs); bản chuẩn gộp "17" / "17.0" làm một mục nên tính từ số (nghiêng về giữ dòng).
        const fq = sdQ ? null : [...ef, ...(facts.get(`engine:${COMPR_SAME.get(e.key)}`) || [])].filter((f) => f.key === "compr");
        const xs = sdQ || fq.map((f) => comprFig(f.value));
        const cv = STD.comprVerdictOf(xs, hints.comprReq, fq ? fq.map((f) => comprDecs(f.value)) : null);
        if (cv === "not_met") { score -= 600; ruled.push("compr"); why.push(`tỉ số nén ${[...new Set(xs)].join(" / ")}${sdQ ? " (bản chuẩn)" : ""}, HSMT yêu cầu ${comprReqText(hints.comprReq)}`); }
        // Điểm cộng (diem-thong-so-chuan, Khoa 14/12/2026): mọi số nguồn thoả → +60; số thoả lẫn số không / không nguồn → cần xác nhận.
        else if (specPointsOn() && cv === "met") { comprMet = true; score += SW.POINTS.compression; why.push(`tỉ số nén ${[...new Set(xs)].join(" / ")}${sdQ ? " (bản chuẩn)" : ""} đạt HSMT ${comprReqText(hints.comprReq)}`); }
        else if (specPointsOn()) specAsk.push(cv === "none" ? "tỉ số nén" : "tỉ số nén (nguồn ghi khác nhau)");
      }
      // Sáu mục thông số chuẩn (diem-thong-so-chuan, Khoa 14/12/2026 "Làm hết đi"; spec-wants.mjs): đạt +20..+40, mọi nguồn không đạt -300
      // (dòng ở lại, không loại), không nguồn / nguồn khác nhau 0 và "cần xác nhận". Độ ồn không chấm.
      if (specPointsOn() && hints.wants) {
        const sp = SW.scoreRow(hints.wants, rf, a ? af : null);
        score += sp.score;
        if (Object.values(sp.marks).includes("not_met")) specFail = true;
        const ask = sp.why.find((w) => w.startsWith("cần xác nhận: "));
        why.push(...sp.why.filter((w) => w !== ask));
        if (ask) specAsk.push(ask.slice("cần xác nhận: ".length));
      }
      if (specAsk.length) why.push(`cần xác nhận: ${specAsk.join(", ")}`);
      // NCC tự ghi nước sản xuất ngay trước mã động cơ ("India 4006-23TAG2A", kaihua n122; Khoa 21/11/2026): nước ngoài nhóm
      // HSMT đòi thì loại. Không ghi thì không suy ra. Đọc từ ô của CHÍNH dòng, không từ khoá: khoá có thể gộp về mã gốc.
      const placed = GROUP_ORIGIN.has(origin) && !madeOut ? placeInRow(e, u) : null;
      if (placed && !CAT.COUNTRY_GROUP[origin].includes(placed)) { score -= 600; ruled.push("made"); why.push(`NCC ghi động cơ sản xuất tại ${madeVi(placed)}, HSMT đòi ${GROUP_NAME[origin]}`); }
      // Nhà máy Trung Quốc NCC tự ghi ở chính dòng, gói G7 / G7EU kể cả chỉ đòi thương hiệu (Khoa 22/11/2026).
      const cnPlant = !placed && !madeOut && (origin === "g7" || origin === "g7eu") ? chinaPlantInRow(e, u) : null;
      if (cnPlant) { score -= 600; ruled.push("made"); why.push(`NCC ghi động cơ sản xuất tại Trung Quốc («${cnPlant.cell}»), HSMT đòi ${GROUP_NAME[origin]}`); }
      if (ruled.length && !isNamed) { dropped.push({ e, u, ruled, why, src: srcOf, ...(NORM ? { normSkip } : {}) }); continue; }
      rows.push({ e, u, a, score, why, comprMet: comprMet && !specFail, clean: !specFail && !specAsk.length, offers, rowCtrl, ctlAll, ctlUsed, named: isNamed, maker, ruled, fuelOver, fuelNoLoad, ...(silent60 ? { silent60 } : {}), ...(syncOff ? { syncOff } : {}), ...(hzV?.ask ? { freqAsk: hzV.kind } : {}), ...(altAsk ? { altAsk } : {}), ...(Object.keys(made).length ? { made } : {}), ...(NORM ? { normSkip } : {}) });
    }
  }
  // The prime output (standby ÷ 1.1 when only that is given), in steps of 5% above the HSMT's size; a row below the
  // size, or that gives neither, last.
  const gap = (r) => {
    const p = r.u.power || {}, pr = p.prime?.[cap?.unit] ?? (p.standby?.[cap?.unit] != null ? p.standby[cap.unit] / 1.1 : null);
    return !cap ? 0 : pr == null ? 50 : pr < cap.value * 0.995 ? 99 : Math.round(20 * (pr / cap.value - 1));
  };
  // Rows of equal score keep a fixed order (thu-tu-hang, 2026-11-21): Array.sort is stable, so a tie used to stay in the
  // order the catalog was walked, and any change in the catalog's engine / row order (a merged engine key, a new supplier)
  // swapped two rows of the same score at the end of the top 30 (IB2400371783#0: stone-power NTA855G2 ↔ rise-power
  // P126TIII, both 269). Tie order: nearest the HSMT's size (gap), then a hash of the row's identity (supplier, engine key,
  // alternator): the same set of rows gives the same order whatever the order they were found in, and no supplier is
  // favoured by its name (Khoa 21/11/2026: the alphabetical order of the first measure was biased). The score is untouched.
  // Every sort of `candidates` that can meet a tie uses this order: `rows`, the Đồng bộ `order`, the make lists of MAKE_ROWS
  // (the makes by their first row, the rows in a make), the `keep` replacement and the final `out`; `pick` and Luật B walk
  // lists already in this order (filters, no re-sort).
  // Hash of the row's identity (choiceKey), once per row; the last two keys only break a hash collision.
  const hashes = new WeakMap(), hashOf = (r) => { let h = hashes.get(r); if (h === undefined) hashes.set(r, h = fnv1a(choiceKey(r))); return h; };
  // `late` (máy 60 Hz khi HSMT không nêu tần số) đứng đầu MỌI lần xếp, kể cả các lần xếp theo `gap` trước và hạng ghim của luật B.
  // Trái câu đồng bộ thương hiệu / cấm OEM (`syncOff`, yêu cầu chính) xếp sau cả máy 60 Hz.
  const tier = (r) => (r.syncOff ? 2 : 0) + (r.silent60 ? 1 : 0), late = (x, y) => tier(x) - tier(y);
  // HSMT ghi tỉ số nén ≥ / ≤ / khoảng (diem-hsmt-2, Khoa 14/12/2026 "ok làm cả 3"): dòng có số đạt mà không trượt mục thông số chuẩn
  // nào (và dòng HSMT nêu đích danh) đứng trên dòng chưa rõ số, ở mọi lần xếp theo rowOrder. Cờ GENBID_SPEC_POINTS=0 tắt.
  const comprTier = (r) => (hints.comprReq && specPointsOn() && !r.comprMet && !r.named ? 1 : 0);
  const rowOrder = (x, y) => late(x, y) || comprTier(x) - comprTier(y) || y.score - x.score || gap(x) - gap(y) || hashOf(x) - hashOf(y) || cmpStr(choiceKey(x), choiceKey(y)) || cmpStr(String(x.u.other || ""), String(y.u.other || ""));
  rows.sort(rowOrder);
  // Một tổ máy một chỗ (oneSetRows): dòng rời chỉ ra khỏi danh sách chọn; `all` vẫn đủ mọi dòng như trước.
  const all = rows.slice(), gone = oneSetRows(rows, tier);
  if (gone.size) for (let i = rows.length - 1; i >= 0; i--) if (gone.has(rows[i])) rows.splice(i, 1);
  // Chọn dòng hai lần khi luật B bật (Khoa 20/11/2026, đo cloud: B đẩy cả dòng hạng 1 cũ khỏi 30 dòng): `choose(false)` là
  // xếp hạng cũ; `choose(true, 5 dòng đầu của nó)` giữ 5 dòng đó ở hạng 1–5 (vẫn tính vào trần mỗi động cơ / NCC / hãng),
  // luật B chỉ chia các chỗ từ hạng 6. Thân `choose` không thụt lề thêm để diff gọn.
  const choose = (ruleB, pinned = []) => {
  const perEngine = new Map(), perSupplier = new Map(), seen = new Set(), out = [], engSups = new Map();
  const add = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  // The ceiling per make: not when the HSMT names an engine make or model; a make "A / B" counts for A, a row of no make
  // for "?". `exempt` rows (the places held for the genset makers of Đồng bộ) do not count and are never stopped;
  // `free` ignores the ceiling (the last fill).
  const capOn = makeCap > 0 && !hints.engineMakes.length && !rows.some((r) => r.named), perMake = new Map();
  const makeOf = (r) => makeGroup((realMake(r.e) || "?").split(" / ")[0]);
  const open = (r, exempt, free) => !seen.has(choiceKey(r)) && (perEngine.get(r.e.key) || 0) < (r.named ? PER_NAMED_ENGINE : PER_ENGINE) && (perSupplier.get(r.u.supplierId) || 0) < PER_SUPPLIER
    && !(capOn && !exempt && !free && (perMake.get(makeOf(r)) || 0) >= makeCap);
  const take = (r, exempt) => { if (!exempt) add(perMake, makeOf(r)); seen.add(choiceKey(r)); add(perEngine, r.e.key); add(perSupplier, r.u.supplierId); engSups.set(r.e.key, (engSups.get(r.e.key) || new Set()).add(r.u.supplierId)); out.push(r); };
  // Luật B (`models`, Khoa 20/11/2026): chỗ của một hãng động cơ chia cho các MODEL khác nhau trước. Một dòng của model đã
  // có k dòng được chọn chờ, khi hãng đó (có hãng; dòng không rõ hãng không xét) còn dòng mở (`open`) điểm > 0 của model
  // mới có ít hơn k dòng mà dòng đó còn với tới danh sách (xem `room` bên dưới, 14/12/2026); hết model như vậy thì tới dòng
  // thứ hai của cùng model. Xét lại sau mỗi dòng chọn (trần mỗi NCC /
  // mỗi động cơ / mỗi hãng có thể đóng dòng của model chưa có chỗ). Không `models`: theo thứ tự danh sách như trước.
  const pick = (list, n, { exempt = false, free = false, models = false } = {}) => {
    if (!(models && ruleB)) {
      for (const r of list) { if (out.length >= n) break; if (open(r, exempt, free)) take(r, exempt); }
      return;
    }
    while (out.length < n) {
      const avail = list.filter((r) => open(r, exempt, free)), least = new Map();
      // Một model chưa đủ B_MIN_SUPPLIERS NCC nhận ngay dòng của NCC MỚI (dòng thứ hai của cùng NCC vẫn chờ như trên).
      const fresh = (x) => { const s = engSups.get(x.e.key); return (s?.size || 0) < B_MIN_SUPPLIERS && !s?.has(x.u.supplierId); };
      // Chỉ chờ model CÒN VỚI TỚI danh sách (chia-cho-model, Khoa duyệt 14/12/2026 "ok sửa luật chia chỗ"): dòng tốt nhất (đầu
      // tiên trong `list`) của model có k dòng đã chọn vẫn vào kịp các chỗ còn lại khi mọi dòng cùng hãng đứng trước nó mà phải
      // chờ (model > k dòng, không phải NCC mới) thật sự chờ: số dòng mở đứng trước nó trừ các dòng chờ đó < số chỗ còn lại.
      // Trước đây mọi model có dòng mở đều tính, nên một dòng điểm thấp không bao giờ vào (IB2500291421#0: Mitsubishi
      // S6A3-PTAA 160) giữ `least` = 0 và các dòng cao hơn cùng hãng (acepow 251, rcg 229) nhường chỗ cho hãng khác.
      // `wait` đếm theo hãng: wait[m][c] = số dòng mở đã đi qua của hãng m mà model đã có > c dòng và không phải NCC mới.
      const room = n - out.length, wait = new Map(), seenModel = new Set();
      avail.forEach((r, i) => {
        if (!realMake(r.e)) return;
        const m = makeOf(r), c = perEngine.get(r.e.key) || 0, w = wait.get(m) || wait.set(m, []).get(m);
        if (r.score > 0 && !seenModel.has(r.e.key)) {
          seenModel.add(r.e.key);
          const ahead = i - w.slice(c + 1).reduce((s, x) => s + (x || 0), 0);
          if (ahead < room && (!least.has(m) || c < least.get(m))) least.set(m, c);
        }
        if (!fresh(r)) w[c] = (w[c] || 0) + 1;
      });
      const r = avail.find((x) => !realMake(x.e) || fresh(x) || (perEngine.get(x.e.key) || 0) <= (least.get(makeOf(x)) ?? Infinity));
      if (!r) break;
      take(r, exempt);
    }
  };
  // The prime output (standby ÷ 1.1 when only that is given), in steps of 5% above the HSMT's size; a row below the
  // size, or that gives neither, last.
  for (const r of pinned) take(r, false);
  // Đồng bộ thương hiệu asked (Khoa, 2026-11-12, IB2600594596): the rows of genset makers (gensetMakerOf, as syncCheck
  // reads them) keep SYNC_ROWS places, SYNC_PER_SUPPLIER engines a maker, the size nearest the HSMT's first. Their rows
  // name no alternator or controller datasheet and scored below every assembler's (Rehlko D440 / P158LE 165, the 30th
  // row 248), so the 30 rows were all assemblers' whose sets syncCheck then marks not met. A row under a minimum of the
  // HSMT is no row of `rows` (only a `named` one stays, with its 600 points off); a score of 0 or below (a fuel
  // consumption over the limit takes 300) still keeps no place.
  // One row of each maker first, then a second engine of each: the first measure gave all 6 places to three makers in
  // China with two rows each (Jet-Power, Bobig, Wintpower) and none to Rehlko, FG Wilson or Cummins at 300 kVA.
  if (sync) {
    const order = (x, y) => late(x, y) || gap(x) - gap(y) || rowOrder(x, y), bySup = new Map();
    for (const r of rows.filter((r) => r.maker && r.score > 0 && !r.syncOff).sort(order)) {
      const list = bySup.get(r.u.supplierId) || [];
      if (list.length < SYNC_PER_SUPPLIER && !list.some((x) => x.e.key === r.e.key)) bySup.set(r.u.supplierId, [...list, r]);
    }
    const rounds = Array.from({ length: SYNC_PER_SUPPLIER }, (_, i) => [...bySup.values()].map((l) => l[i]).filter(Boolean).sort(order));
    pick(rounds.flat(), Math.min(max, out.length + SYNC_ROWS), { exempt: true });
  }
  const held = new Set(out);
  // No origin required (no G7 / G20 in the HSMT): Chinese makes keep CN_ROWS of the rows (Khoa, 2026-11-05: a Chinese
  // configuration that meets the HSMT better goes first, so it must be among the suggestions). Foreign engines have
  // more datasheet figures and would otherwise fill the rows. Not when the HSMT names an engine make or model.
  // Luật B cũng áp ở đây (Khoa 20/11/2026 "áp luôn cho các hãng trung quốc"): trong 12 chỗ, mỗi hãng TQ chia cho các
  // model của nó trước (SDEC SC9D340D2 từng chiếm 3 chỗ).
  if (patches && origin === "all" && !hints.engineMakes.length && !rows.some((r) => r.named)) pick(rows.filter((r) => CAT.originOf(r.e) === "cn" && !r.syncOff), Math.min(CN_ROWS, max), { models: true });
  // G7 / G20 asked, no make named (Khoa, 2026-11-11, IB2600603983): every make of the group with a fitting row keeps
  // MAKE_ROWS rows of different engines, best make first. Cummins and Perkins have the most datasheet figures and filled
  // the 30 rows; Baudouin 6M31G825/5 (750 kVA prime, offered by four suppliers) stood 361st. A row the HSMT rules out
  // (score 0 or below: a fuel consumption over the limit; a row under a minimum is not here at all) keeps no place.
  if (patches && GROUP_ORIGIN.has(origin) && !hints.engineMakes.length && !rows.some((r) => r.named)) {
    const byMake = new Map();
    for (const r of rows) {
      const m = makeGroup(realMake(r.e).split(" / ")[0]);
      if (m && r.score > 0 && !r.syncOff) byMake.set(m, [...(byMake.get(m) || []), r]);
    }
    // Within a make, the size nearest the HSMT's first (gap, in steps of 5%), then the score: Baudouin's 12M26G900/5
    // (815 kVA) had more figures than 6M31G825/5 (750 kVA) for 700 kVA.
    for (const list of [...byMake.values()].sort((a, b) => rowOrder(a[0], b[0]))) {
      const engines = new Set(), sorted = [...list].sort((x, y) => late(x, y) || gap(x) - gap(y) || rowOrder(x, y));
      // Luật B: mọi dòng của hãng, model khác nhau trước rồi tới dòng thứ hai của cùng model (hãng ít model hơn MAKE_ROWS
      // nay vẫn đủ chỗ); tắt B: mỗi động cơ một dòng như trước.
      if (ruleB) pick(sorted, Math.min(max, out.length + MAKE_ROWS), { models: true });
      else pick(sorted.filter((r) => !engines.has(r.e.key) && engines.add(r.e.key)), Math.min(max, out.length + MAKE_ROWS));
    }
  }
  // Luật B ở lượt lấp chung khi có trần mỗi hãng (`capOn`: HSMT không nêu hãng / model động cơ).
  // Có dòng trái câu đồng bộ / OEM (`syncOff`): dòng không trái câu lấp trước, kể cả vượt trần mỗi hãng (`free`), rồi mới tới
  // dòng trái câu; không thì dòng trái câu của hãng khác chiếm chỗ của dòng đạt chỉ vì trần hãng (đo top 30 goi-y-oem-dong-bo).
  if (rows.some((r) => r.syncOff)) {
    const fine = rows.filter((r) => !r.syncOff);
    pick(fine, max, { models: capOn });
    if (out.length < max) pick(fine, max, { free: true });
  }
  pick(rows, max, { models: capOn });
  if (out.length < max) pick(rows, max, { free: true });
  // The rows of the configurations the last run chose (Khoa 2026-11-12: `keep`, the supplierId + engine key of each, from
  // prevResult) stay among the rows for every tender, not only for Đồng bộ: a configuration that still passes the hard
  // filters (the power band, the HSMT's minimums: its rows are in `rows`) keeps its best row, in place of the
  // lowest-scored row that is neither held nor of the last run. Neither the ceiling per make nor the limits per engine /
  // supplier stop it.
  if (keep?.size) {
    const pairOf = (r) => `${r.u.supplierId}\n${r.e.key}`, kept = (r) => keep.has(pairOf(r)), have = new Set(out.map(pairOf));
    for (const r of rows.filter(kept)) {
      if (have.has(pairOf(r))) continue;
      const gone = out.filter((x) => !held.has(x) && !kept(x)).sort((x, y) => rowOrder(y, x))[0];
      if (!gone) break;
      out.splice(out.indexOf(gone), 1, r); have.add(pairOf(r));
    }
  }
  const pin = new Map(pinned.map((r, i) => [r, i]));
  out.sort((x, y) => late(x, y) || (pin.get(x) ?? pinTop) - (pin.get(y) ?? pinTop) || rowOrder(x, y));
  return out;
  };
  const old = choose(false);
  return { top: ruleB ? choose(true, old.slice(0, pinTop)) : old, all, dropped };
}
// The rows of the configurations a result chose (candidates `keep`): supplierId + engine key of each supplier and of
// the engine's catalog source.
// NOT passed by prep any more (Khoa, 2026-11-17: "khi gợi ý lại thì không cần giữ dòng của các lượt trước"): the rule
// (PR #543, 2026-11-12) kept a shown configuration from vanishing when places were held for other rows, but it also
// hid that a configuration no longer earned its place (IB2600603983: QSK23-G2 stood 127th and stayed only by it).
// Gợi ý lại now ranks from nothing. keepFound (what Tìm NCC and the internet added) is another rule and stays.
export function keepOf(result) {
  const out = new Set();
  for (const c of result?.configs || []) {
    const k = c.engine?.model && CAT.keyOf(c.engine.model);
    if (!k) continue;
    for (const s of c.suppliers || []) if (s.supplierId) out.add(`${s.supplierId}\n${k}`);
    if (c.engine.src?.kind === "catalog" && c.engine.src.supplierId) out.add(`${c.engine.src.supplierId}\n${k}`);
  }
  return out;
}
// At most 8 configurations (Khoa 2026-11-17: 6 → 8, with Mitsubishi down to one; 2026-11-03 had cut 10 → 6 for speed).
export const MAX_CONFIGS = 8, PER_MAKE_CONFIGS = 2;
// Perkins and Volvo Penta: one configuration only, the best ranked (Khoa, 2026-11-17, IB2600603983: 4006-23TAG2A and
// 4006-23TAG3A took ranks 1 and 2, the same set one size apart; the place goes to another make). The other makes keep 2.
// A configuration kept from Tìm NCC or of the genset the HSMT names is outside the limit, as before.
// Cummins too (Khoa, 2026-11-17, same tender: QSK23-G2 and QSK19-G20 at ranks 1 and 3).
// Mitsubishi too (Khoa, 2026-11-17).
export const ONE_CONFIG_MAKES = ["perkins", "volvo penta", "cummins", "mitsubishi"];
// Baudouin: 3 configurations (Khoa 20/11/2026, IB2600603983: "Sửa lại luật để Baudouin được 3 cấu hình").
export const THREE_CONFIG_MAKES = ["baudouin"];
export const perMakeConfigs = (make) => {
  const mk = String(make || "").split("/")[0].trim().toLowerCase();
  return ONE_CONFIG_MAKES.includes(mk) ? 1 : THREE_CONFIG_MAKES.includes(mk) ? 3 : PER_MAKE_CONFIGS;
};
// A configuration whose controller (engine, alternator) is that of an earlier one may leave out the checks of that
// part: the code copies them: a check read from the model's figures (factSrc), one whose quote is also in this
// configuration's own source of that part, and a controller function no source states. Each copy is then checked
// against this configuration's sources like any other check.
export function copyModelChecks(configs, textOf = () => "") {
  for (const [i, c] of configs.entries()) {
    for (const part of ["controller", "engine", "alternator"]) {
      // A controller written two ways ("DSE7320", "Deepsea 7320") is one model (2026-11-03: the second had no checks).
      const keyOf = (p) => p?.model && CAT.keyOf(part === "controller" ? ctlModelOf(p) : p.model);
      const key = keyOf(c[part]);
      const prev = key && configs.slice(0, i).find((p) => keyOf(p[part]) === key);
      if (!prev) continue;
      const have = new Set((c.checks || []).map((x) => norm(x.item)));
      const own = textOf(c[part].src) || "";
      const fits = (x) => x.factSrc || (x.sourceQuote && own.includes(norm(x.sourceQuote))) || (part === "controller" && x.status === "unclear" && !x.parts);
      const copies = (prev.checks || []).filter((x) => x.part === part && !x.byCode && !have.has(norm(x.item)) && (x.parts ? x.parts.every(fits) : fits(x)));
      if (copies.length) c.checks = [...(c.checks || []), ...copies.map((x) => ({ ...JSON.parse(JSON.stringify(x)), copiedFrom: prev.rank }))];
    }
  }
}
const factLine = (f) => `${CAT.SPEC[f.key]?.vi || RATED_VI[f.key] || f.key}: ${f.value} — factSrc: { "supplierId": "${f.supplierId}", "n": ${f.n}, "line": ${JSON.stringify(f.line)} }`;
// ---------- Giá trị một nguồn internet trong Gợi ý cấu hình (one-source-4: PR 4 của thiết kế gia-tri-mot-nguon) ----------
// Khoa 24/11/2026: CHỈ HIỂN THỊ kèm nhãn, không cộng điểm, không dùng để loại; check dựa vào giá trị loại này luôn "cần xác
// nhận", không bao giờ "đạt". Đọc thẳng one-source.json (readOneSource), KHÔNG nhét vào `facts` của modelFacts (sẽ thành phiếu
// số đông, nguồn của makerSheetChecks / comprChecks) và không chạm candidates / makerAlts / makerAltFix. Bản ghi nào hiện: cùng
// luật bản chuẩn (oneSourcePick: tờ hãng trong repo đã ghi trường đó thì không hiện, mâu thuẫn thì không bản nào, trùng giữ một).
export const ONE_LEVEL_VI = { 1: "trang hãng", 2: "bản hãng do bên khác đăng lại", 3: "nguồn khác" };
// The bản ghi to show for the models `keys` ("engine:KEY", "alternator:KEY", "controller:KEY"): Map(key → [{ rec, f }]). The
// maker-sheet rule needs sourceRatings (reads the saved pages): built only when a bản ghi of a shown model exists, so a run
// with none reads nothing more than before.
export function oneSourceOf(records, keys, { facts = new Map(), suppliers = [], sourcesDir } = {}) {
  const out = new Map();
  if (!Array.isArray(records) || !records.length || !keys?.size) return out;
  const makerCtx = () => {
    const rt = sourceRatings(suppliers, sourcesDir);
    return { facts, altRatings: rt.alt, altAttrs: rt.attr, engRatings: rt.eng, suppliers: new Map((suppliers || []).filter(Boolean).map((s) => [s.id, { role: s.role }])) };
  };
  for (const x of oneSourcePick(records.filter((r) => keys.has(`${r?.part}:${r?.key}`)), { has: () => true, makerCtx }).keep) {
    const k = `${x.rec.part}:${x.rec.key}`;
    out.set(k, [...(out.get(k) || []), x]);
  }
  return out;
}
const ONE_DUTY_VI = { continuous: "liên tục", standby: "dự phòng (standby)" };
const ONE_COND_ORDER = ["hz", "rpm", "duty", "rating", "ambient_c", "insulation_rise", "phases", "connection", "kind"];
const oneCondText = (k, v) => (k === "hz" ? `${v} Hz` : k === "voltage" ? `${v} V` : k === "phases" ? `${v} pha` : k === "ambient_c" ? `${v}°C` : k === "rpm" ? `${v} vòng/phút` : k === "duty" ? ONE_DUTY_VI[v] || v : String(v));
const ONE_VAL_UNIT = { kva: "kVA", kw: "kW", efficiency_pct: "%", current_a: "A" };
const oneValText = (v, unit) => {
  if (v != null && typeof v === "object" && !Array.isArray(v)) return Object.entries(v).filter(([k, x]) => !ONE_COND_COLS.has(k) && x != null).map(([k, x]) => (k === "efficiency_pct" ? `hiệu suất ${x}%` : `${x} ${ONE_VAL_UNIT[k] || k}`)).join(", ");
  return `${Array.isArray(v) ? v.join(", ") : v}${unit ? ` ${unit}` : ""}`;
};
export const ONE_TAG = (level) => `[MỘT NGUỒN INTERNET, bậc ${level}, không phải tờ hãng]`;
// The lines of one model, after its facts in "Thông số theo model": one per bản ghi, except a table field (`ratings`) whose
// bản ghi share a quoted row and every condition but the voltage: one line per such group ("50 Hz, liên tục, 40°C, H/125 K,
// 3 pha, Y: 380 V 180 kVA; 400 V 180 kVA…"), so no condition is lost. The column titles the code read the conditions from
// (condQuote) are written once per page under the lines.
export function oneSourceMd(list = []) {
  const out = [], groups = new Map(), heads = new Map();
  for (const { rec, f } of list) {
    const table = f.type === "table" && rec.value && typeof rec.value === "object";
    const cells = table ? Object.entries(rec.value).filter(([k, v]) => ONE_COND_COLS.has(k) && k !== "voltage" && v != null).sort(([a], [b]) => ONE_COND_ORDER.indexOf(a) - ONE_COND_ORDER.indexOf(b)) : [];
    const k = JSON.stringify([f.id, rec.level, rec.url, rec.quote || [], table ? cells : rec.id]);
    if (!groups.has(k)) groups.set(k, { rec, f, table, cells, items: [] });
    groups.get(k).items.push(rec);
    if (rec.condQuote?.length) { const h = JSON.stringify([rec.url, rec.condQuote]); if (!heads.has(h)) heads.set(h, rec); }
  }
  for (const { rec, f, table, cells, items } of groups.values()) {
    const cond = table ? cells.map(([c, v]) => oneCondText(c, v)) : Object.entries(rec.cond || {}).filter(([, v]) => v != null).map(([c, v]) => oneCondText(c, v));
    const vals = table ? items.map((r) => `${r.value.voltage != null ? `${oneCondText("voltage", r.value.voltage)} ` : ""}${oneValText(r.value)}`).join("; ") : oneValText(rec.value, rec.unit);
    out.push(`- ${ONE_TAG(rec.level)} ${f.vi || f.id}${cond.length ? ` (${cond.join(", ")})` : ""}: ${vals} — ${rec.url} ${(rec.quote || []).map((q) => JSON.stringify(q)).join(" ")}`);
  }
  for (const rec of heads.values()) out.push(`  tiêu đề cột trên trang ${rec.url} (điều kiện của các dòng trên): ${rec.condQuote.map((q) => JSON.stringify(q)).join(" ; ")}`);
  return out;
}
// A check that rests on a one-source value: its sourceQuote is a quote / column title of a bản ghi of the configuration's
// models and NOT in any of the configuration's own sources (`texts`), or it names a bản ghi's URL. → { recs, byQuote }.
const oneHitOf = (recs, x, texts) => {
  if (!recs.length) return null;
  const q = x.sourceQuote ? norm(x.sourceQuote) : "";
  const own = !q || q.length < 8 || x.factSrc || texts.some((t) => t.includes(q));
  const byQuote = own ? [] : recs.filter((r) => [...(r.quote || []), ...(r.condQuote || [])].some((s) => norm(s).includes(q)));
  const said = norm([x.sourceQuote, x.offered, x.note].filter(Boolean).join(" "));
  const hit = recs.filter((r) => byQuote.includes(r) || (r.url && said.includes(norm(r.url))));
  return hit.length ? { recs: hit, byQuote } : null;
};
const ONE_NOTE = (level) => `Code ghi: số lấy từ một nguồn internet (bậc ${level}: ${ONE_LEVEL_VI[level] || "?"}), không phải tờ hãng; cần nhà cung cấp xác nhận.`;
const ONE_NOTE_RE = /\s*Code ghi: số lấy từ một nguồn internet \(bậc [^)]*\), không phải tờ hãng; cần nhà cung cấp xác nhận\./g;
// Undo the hold (oneSourceHold) on entry to check(): the agent's own met / not met is checked against its quote again.
function oneSourceRelease(y) {
  if (y.oneHold) { y.status = y.oneHold; delete y.oneHold; delete y.confirm; }
  if (String(y.note ?? "").includes("Code ghi: số lấy từ một nguồn internet")) { const n = String(y.note).replace(ONE_NOTE_RE, "").trim(); delete y.note; if (n) y.note = n; }
  delete y.oneSource;
}
// A met / not met resting on a one-source value → "cần xác nhận" (confirm, document: the supplier sends its datasheet),
// never met (Khoa 24/11/2026, Q7). `oneHold` keeps the agent's status like `placeHold` (confirmChecks turns every "confirm"
// back to "unclear"); `oneSource` = the bản ghi ids, URL and level. Fields deleted and written in one order so that a second
// check gives the same JSON.
function oneSourceHold(y) {
  if (!y.oneSource) return false;
  if (y.byCode) { delete y.oneSource; return false; }
  if (y.status !== "met" && y.status !== "not_met") return false;
  const was = y.status, src = y.oneSource, note = [String(y.note || "").replace(ONE_NOTE_RE, "").trim(), ONE_NOTE(src.level)].filter(Boolean).join(" ");
  delete y.confirm; delete y.oneHold; delete y.oneSource; delete y.note;
  y.status = "confirm"; y.confirm = "document"; y.oneHold = was; y.oneSource = src; y.note = note;
  return true;
}
// A grouped check (parts) as check() puts it back together: met only when every part is met, one not met makes it not met.
function groupStatus(g) {
  const st = (s) => g.parts.filter((p) => p.status === s).map((p) => p.item);
  g.status = st("not_met").length ? "not_met" : st("met").length === g.parts.length ? "met" : "unclear";
  g.offered = `Đạt ${st("met").length}/${g.parts.length}`;
  g.note = [st("not_met").length && `Không đạt: ${st("not_met").join(", ")}.`, st("unclear").length && `Chưa rõ: ${st("unclear").join(", ")}.`, st("confirm").length && `Cần NCC xác nhận: ${st("confirm").join(", ")}.`].filter(Boolean).join(" ");
}
export function oneSourceChecks(c) {
  for (const x of c.checks || []) {
    oneSourceHold(x);
    if (x.parts?.length && x.parts.map(oneSourceHold).some(Boolean)) groupStatus(x);
  }
  return c;
}
// ---------- Số của NCC khác qua bản chuẩn (cham-so-ncc-khac, Khoa 07/12/2026 "làm 3") ----------
// Check động cơ "chưa rõ" mà nguồn của cấu hình không ghi (không câu trích): bản chuẩn (cờ GENBID_STD_ENGINE; prep ghi
// std-other.json, checkDir chép phần của các cấu hình vào result.stdOther) có số của CÙNG model do NCC khác ghi → ghi số + NCC vào
// ghi chú. Khoa: "ghi 'theo NCC khác, cần xác nhận' (không tính đạt)": mọi số NCC khác ghi đều khớp yêu cầu (so được: yêu cầu thuộc
// danh sách trắng của stdOtherCmp, mục có số, đúng đơn vị) → "cần xác nhận" (document: NCC của cấu hình gửi datasheet); khác yêu cầu / không so được /
// nhiều số → giữ "chưa rõ" + ghi chú. Không bao giờ "đạt" / "không đạt". Chạy lại check: stdOtherRelease gỡ trước (lũy đẳng).
const STD_OTHER_FIELD = { engine_power: "power_kwm", cylinders: "cylinders", bore_stroke: "bore_stroke", displacement: "displacement", compression: "compression",
  engine_type: "engine_type", aspiration: "aspiration", governor: "governor", fuel_system: "fuel_system", cooling: "cooling", starting: "starting",
  coolant_capacity: "coolant_capacity", oil_capacity: "oil_capacity", speed: "speed" };
const STD_OTHER_MARK = "Code ghi: bản chuẩn có số của NCC khác cùng model";
const STD_OTHER_RE = /\s*Code ghi: bản chuẩn có số của NCC khác cùng model[^]*?(?:cần NCC của cấu hình xác nhận|chưa tính là đạt)\./g;
export function stdOtherRelease(x) {
  if (!x?.stdOther) return;
  if (x.status === "confirm") { x.status = "unclear"; delete x.confirm; }
  delete x.stdOther;
  const n = String(x.note ?? "").replace(STD_OTHER_RE, "").trim(); delete x.note; if (n) x.note = n;
}
// ---------- ComAp ghi không đời (comap-tach-doi, Khoa duyệt 14/12/2026, nghiem-thu/manual-comap.md câu 6) ----------
// "AMF25" / "InteliLite AMF25" (và AMF20) là một trong nhiều đời khác chức năng (STD.ctlManyGen: InteliLite SW 1.9, InteliLite 4,
// InteliLite NT). factsFor vẫn đưa dòng datasheet các đời kèm `version` (agent đọc được, như DSE7320 → MKII), nhưng KHÔNG chấm bằng số
// của đời khác: mọi check chức năng BĐK đạt / không đạt (có factSrc / version / ctlStd / câu trích) → "cần xác nhận" (confirm, order)
// với `ctlGen` (scoreOf tính như chưa rõ, như ctlOption) và `genHold` giữ kết quả cũ (ctlGenRelease trả lại khi check chạy lại: lũy
// đẳng). Check hãng / model HSMT nêu đích danh không đổi (không phụ thuộc đời).
const CTL_GEN_RE = /\s*Code ghi: ComAp có \d+ đời [^]*?không chấm bằng datasheet của đời khác\./g;
export function ctlGenRelease(y) {
  if (!y?.genHold) return;
  y.status = y.genHold; delete y.genHold; delete y.ctlGen; delete y.confirm;
  const n = String(y.note ?? "").replace(CTL_GEN_RE, "").trim(); delete y.note; if (n) y.note = n;
}
function ctlGenHold(y, sentence) {
  if (y.status !== "met" && y.status !== "not_met") return false;
  if (!(y.factSrc || y.version || y.ctlStd || y.sourceQuote)) return false;
  const was = y.status, note = [String(y.note || "").replace(CTL_GEN_RE, "").trim(), sentence].filter(Boolean).join(" ");
  delete y.confirm; delete y.genHold; delete y.ctlGen; delete y.note;
  y.status = "confirm"; y.confirm = "order"; y.genHold = was; y.ctlGen = true; y.note = note;
  return true;
}
export function ctlGenChecks(c) {
  const written = c?.controller?.model ? ctlModelOf(c.controller) : "", many = written && STD.ctlManyGen(CAT.keyOf(written));
  if (!many) return c;
  const sentence = `Code ghi: ComAp có ${many.length} đời ${written} khác chức năng (${many.join("; ")}); nhà cung cấp không ghi đời nên cần xác nhận đời, không chấm bằng datasheet của đời khác.`;
  let held = false;
  for (const x of c.checks || []) {
    if (x.part !== "controller" || isTraitCtlItem(x)) continue;
    if (x.parts?.length) { if (x.parts.map((p) => ctlGenHold(p, sentence)).some(Boolean)) { groupStatus(x); held = true; } }
    else if (ctlGenHold(x, sentence)) held = true;
  }
  const gap = `Xác nhận đời bộ điều khiển ComAp ${written}: ${many.join(", ")}.`;
  if (held && !(c.gaps || []).includes(gap)) c.gaps = [...(c.gaps || []), gap];
  return c;
}
const STD_UNIT_VI = { rpm: "v/p" };
function stdOtherFmt(it) {
  const v = it.value;
  let s;
  if (v && typeof v === "object" && !Array.isArray(v)) s = v.kwm != null ? `${v.kwm} kWm${v.rpm ? ` ở ${v.rpm} v/p` : ""}${v.rating ? ` (${v.rating})` : ""}` : v.min != null ? `${v.min}-${v.max}${it.unit ? ` ${it.unit}` : ""}` : JSON.stringify(v);
  else s = `${Array.isArray(v) ? v.join(" / ") : v}${it.unit ? ` ${STD_UNIT_VI[it.unit] || it.unit}` : ""}`;
  if (it.missing?.includes("unit")) s += " (nguồn không ghi đơn vị)";
  return s;
}
// Một mục ↔ yêu cầu: true khớp, false khác, null không so được (chỉ ghi chú). DANH SÁCH TRẮNG (điều phối 07/12/2026 sau soát #1339
// lần 3: danh sách chữ chặn vá ba lần vẫn hở): yêu cầu (NFC, chữ thường, bỏ khoảng trắng hai đầu) phải khớp TRỌN một dạng dưới đây,
// mọi dạng khác (hoặc tương đương, xấp xỉ, trở xuống, chữ Anh, inch, ghi thêm điều kiện…) → null.
//   N [đơn vị]                                         bằng
//   ≥ | >= | tối thiểu[:] | không nhỏ hơn | không thấp hơn  N [đơn vị]   ≥
//   ≤ | <= | tối đa[:] | không lớn hơn | không vượt quá    N [đơn vị]   ≤
//   [từ] N [đơn vị] (đến | - | –) N [đơn vị]            trong khoảng
// Đơn vị theo trường: tốc độ v/p · v/ph · vòng/phút · rpm (không bắt buộc); xi lanh "xi lanh" (không bắt buộc; dạng bằng nhận thêm
// "thẳng hàng" / "chữ V", "V8", "V-8", "8V": so theo SỐ); lít l · lít · lit · litre · liter (BẮT BUỘC, mục phải ghi L); tỉ số nén
// ":1" (không bắt buộc); đường kính × hành trình chỉ dạng bằng "N [mm] x N mm" (mục phải ghi mm).
// Số: tốc độ / xi lanh nhận dấu nghìn "1.500" / "1,500" / "1 500"; trường khác số "a.bbb" / "a,bbb" mơ hồ (nghìn hay thập phân) → null.
const AMB_NUM = /^\d{1,3}(?:[.,]\d{3})+$/;
const STD_INT = String.raw`\d{1,3}(?:[., ]\d{3})+|\d+`, STD_DEC = String.raw`\d+(?:[.,]\d+)?`;
const STD_UNIT = { speed: String.raw`(?:v\s*\/\s*ph?|vòng\s*\/\s*phút|rpm)`, cylinders: String.raw`(?:xi\s*lanh|xy\s*lanh|xylanh)`, L: String.raw`(?:l|lít|lit|litre|liter)`, compression: String.raw`(?::\s*1)` };
const STD_GE = String.raw`(?:≥|>=|tối\s*thiểu\s*:?|không\s*nhỏ\s*hơn|không\s*thấp\s*hơn)`, STD_LE = String.raw`(?:≤|<=|tối\s*đa\s*:?|không\s*lớn\s*hơn|không\s*vượt\s*quá)`;
function stdReqShape(s, num, unit, unitReq) {
  const N = `(${num})`, U = unit ? `(?:\\s*${unit})${unitReq ? "" : "?"}` : "", Uo = unit ? `(?:\\s*${unit})?` : "";
  const m = (re) => s.match(new RegExp(`^${re}$`, "u"));
  let r;
  if ((r = m(`${N}${U}`))) return { op: "eq", a: r[1] };
  if ((r = m(`${STD_GE}\\s*${N}${U}`))) return { op: "ge", a: r[1] };
  if ((r = m(`${STD_LE}\\s*${N}${U}`))) return { op: "le", a: r[1] };
  if ((r = m(`(?:từ\\s*)?${N}${Uo}\\s*(?:đến|-|–)\\s*${N}${U}`))) return { op: "range", a: r[1], b: r[2] };
  return null;
}
function stdOtherCmp(field, req, it) {
  const v = it.value;
  if (it.missing?.length || typeof v !== "number" && field !== "bore_stroke") return null;
  const s = String(req ?? "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  const ints = field === "speed" || field === "cylinders", litre = field === "displacement" || field === "oil_capacity" || field === "coolant_capacity";
  const num = (t) => (ints ? Number(t.replace(/[., ]/g, "")) : AMB_NUM.test(t) ? NaN : Number(t.replace(",", ".")));
  let sh = null;
  if (field === "speed") { if (it.unit && it.unit !== "rpm") return null; sh = stdReqShape(s, STD_INT, STD_UNIT.speed, false); }
  else if (field === "cylinders") {
    sh = stdReqShape(s, STD_INT, STD_UNIT.cylinders, false);
    const r = !sh && (s.match(new RegExp(`^(\\d+)\\s*${STD_UNIT.cylinders}?\\s*,?\\s*(?:thẳng\\s*hàng|(?:hình\\s*)?chữ\\s*v)$`, "u")) || s.match(/^v\s*-?\s*(\d+)$/u) || s.match(/^(\d+)\s*v$/u));
    if (r) sh = { op: "eq", a: r[1] };
  } else if (litre) { if (it.unit !== "L") return null; sh = stdReqShape(s, STD_DEC, STD_UNIT.L, true); }
  else if (field === "compression") sh = stdReqShape(s, STD_DEC, STD_UNIT.compression, false);
  else if (field === "bore_stroke") {
    const r = s.match(new RegExp(`^(${STD_DEC})\\s*(?:mm)?\\s*[x×*]\\s*(${STD_DEC})\\s*mm$`, "u"));
    const got = String(v ?? "").match(new RegExp(`^\\s*(${STD_DEC})\\s*[x×*]\\s*(${STD_DEC})\\s*$`, "u"));
    if (!r || !got || it.unit !== "mm") return null;
    const [a, b, c, d] = [r[1], r[2], got[1], got[2]].map(num);
    return [a, b, c, d].some(Number.isNaN) ? null : a === c && b === d;
  }
  if (!sh) return null;
  const a = num(sh.a), b = sh.b != null ? num(sh.b) : null;
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  const same = (x, y) => (field === "compression" ? sameCompr(x, y) : litre ? x === y || roundCompat(x, y) : x === y);
  if (sh.op === "eq") return same(v, a);
  if (sh.op === "ge") return v >= a || same(v, a);
  if (sh.op === "le") return v <= a || same(v, a);
  // Khoảng viết ngược (A > B: "1800 - 1500 v/p", "từ 6 đến 4 lít"; soát #1339 lần 4): mơ hồ (gõ đảo hay gõ nhầm số) → không so.
  if (a > b) return null;
  return (v >= a || same(v, a)) && (v <= b || same(v, b));
}
export function stdOtherChecks(c, reqs, other) {
  const key = c.engine?.model ? CAT.keyOf(c.engine.model) : null, data = key && other ? other[key] : null;
  if (!data) return c;
  const codeOfItem = new Map((reqs || []).map((r) => [norm(r.item || ""), r.code]));
  const own = new Set((c.suppliers || []).map((s) => s.supplierId));
  for (const x of c.checks || []) {
    if (x.part !== "engine" || x.status !== "unclear" || x.parts?.length || x.unverified || x.conflict || x.version || x.byCode || x.sourceQuote) continue;
    const field = STD_OTHER_FIELD[x.code || codeOfItem.get(norm(x.item || ""))], list = field ? data[field] : null;
    if (!list?.length) continue;
    const cmp = list.map((it) => stdOtherCmp(field, x.requirement || "", it));
    const agree = cmp.every((r) => r === true), differ = cmp.every((r) => r === false);
    const vals = list.map((it) => `${stdOtherFmt(it)} (${it.ids.map((id) => (own.has(id) ? `${id}, NCC của cấu hình` : id)).join(", ")})`).join("; ");
    const tail = agree ? "khớp yêu cầu HSMT; cần NCC của cấu hình xác nhận." : differ ? "KHÁC yêu cầu HSMT; chưa tính là đạt." : "nguồn của cấu hình không ghi; cần NCC của cấu hình xác nhận.";
    const note = [String(x.note || "").replace(STD_OTHER_RE, "").trim(), `${STD_OTHER_MARK} ${c.engine.model}: ${vals}; ${tail}`].filter(Boolean).join(" ");
    delete x.note; x.note = note;
    x.stdOther = { field, agree };
    if (agree) { x.status = "confirm"; x.confirm = "document"; }
  }
  return c;
}
export function catalogMd(cat, cap, hints, opts = {}) {
  opts = { ...opts, suppliers: usableSuppliers(opts.suppliers) };
  const facts = opts.facts || modelFacts(cat, opts.suppliers || []), { top, all } = candidates(cat, cap, hints, { ...opts, facts });
  const sup = new Map((opts.suppliers || []).map((s) => [s.id, s])), shown = new Set(), headers = new Map(), sheetShown = new Map();
  // A table whose models run across: each row with this model's own cell after it, so no other column is taken; the
  // row is quoted whole (check takes the figure from that column).
  const rowText = (u) => {
    // A one-model genset datasheet whose power row names no engine (catalog.js fromLine): the engine is the record's
    // product line of that source, as mergeFind says; src.line is the power row, word for word.
    if (u.fromLine) return `  line: ${u.line}\n  (động cơ ${u.model || ""} theo dòng sản phẩm của bản ghi: datasheet tổ máy${u.genset ? ` ${u.genset}` : ""} một model, chữ trang tách cột nên không dòng nào ghi cả động cơ và công suất; dòng trên là dòng bảng ghi công suất, dùng làm src.line / suppliers[].line)`;
    if (u.line) return `  line: ${u.line}`;
    const rows = u.lines?.rows || [], k = CAT.keyOf(u.model || ""), cells = rows.map(CAT.cellsOf);
    const at = cells.find((cs) => cs.length >= 3 && cs.slice(1).some((x) => CAT.keyOf(x) === k));
    const j = at ? at.findIndex((x, i) => i > 0 && CAT.keyOf(x) === k) : -1;
    if (j < 1) return `  bảng một model: ${rows.join(" ; ")}`;
    // Counted from the right: rows have one or two label cells, the model columns line up at the end.
    const off = at.length - j, cell = (cs) => (cs.length - off >= 1 ? cs[cs.length - off] : "?");
    return `  bảng nhiều model theo cột (${u.model} là cột thứ ${off} từ phải; sourceQuote là nguyên dòng, src.line là dòng "${rows[cells.indexOf(at)]}"): ${rows.map((r, i) => `${r} → ${cell(cells[i])}`).join(" ; ")}`;
  };
  const out = [`# Danh mục trong hệ thống${cap ? ` (tổ máy ${cap.value} ${cap.unit}, từ ${bandOf(cap).text})` : ""}${hints.freq ? `, ${hints.freq} Hz` : ""} — code đã xếp sẵn`, "",
    "Thứ tự ưu tiên khi xếp: model động cơ / hãng động cơ HSMT nêu, bộ điều khiển HSMT nêu, động cơ có nhiều thông số có nguồn, rồi mới tới đầu phát; công suất càng sát càng tốt.",
    ...(datHetOn() && specPointsOn() && (hints.comprReq || hints.wants) && top.length && !top.some((r) => r.clean) ? ["KHÔNG DÒNG ỨNG VIÊN NÀO ĐẠT ĐỦ các mục thông số code đối chiếu (mỗi dòng có mục \"HSMT yêu cầu khác\" hay \"cần xác nhận\" ở \"lý do xếp\"): chọn dòng ít mục nhất, ghi mỗi mục bắt buộc chưa chắc là `unclear` với lý do, không đổi thành `met` khi nguồn không ghi; code ghi một câu ở notes chỉ tới Tìm NCC / tìm trên internet."] : []),
    ...(hints.comprReq && specPointsOn() ? [`HSMT ghi tỉ số nén ${comprReqText(hints.comprReq)}: dòng có số đạt mà không trượt mục nào ở \"lý do xếp\" được xếp trước dòng chưa rõ số. \"lý do xếp\" ghi từng mục đạt / HSMT yêu cầu khác / cần xác nhận.`] : []), "",
    ...(hints.sizeNote ? [hints.sizeNote, ""] : []),
    `## Ứng viên (${top.length} dòng tổ máy, tốt nhất trước)`, ""];
  top.forEach((r, i) => {
    const { e, u, a } = r, s = sup.get(u.supplierId), fillA = a ? null : (r.sameSet || []).find((x) => x.a || x.other) || null;
    shown.add(u.supplierId);
    if (u.header?.length) headers.set(`${u.supplierId} n ${u.n}\u0000${u.table ?? ""}`, u.header.join(" "));
    // westinpower-tan-so: hai cấu hình cùng tên khác tần số / điện áp (TP1100TS 60 Hz 220/127 V ↔ 380/220 V) phân biệt ngay ở tiêu đề.
    out.push(`### ${i + 1}. ${u.genset && setCfgOf(u) ? `${u.genset} (tờ: ${u.freq} Hz, ${u.setVolt})` : u.genset || (r.why.some((w) => w.startsWith("tổ máy đúng model")) && u.title ? `bảng "${u.title}" (tổ máy HSMT nêu)` : "(không ghi model tổ máy)")} — động cơ ${e.model}${e.make ? ` (hãng ${e.make}, theo ${[...new Set(e.makes.map((m) => m.via))].join(", ")})` : e.makeConflict ? ` (chưa rõ hãng: nguồn ghi khác nhau ${e.makeConflict.map((x) => x.name).join(" / ")})` : " (nguồn không ghi hãng)"}, đầu phát ${a ? `${a.model}${r.altAsk ? ` (CẦN XÁC NHẬN HÃNG: NCC ghi ${r.altAsk}; không ghi make cho đầu phát của dòng này)` : a.make ? ` (${a.make})` : ""}` : fillA ? `${fillA.a ? `${fillA.a.model}${fillA.a.make ? ` (${fillA.a.make})` : ""}` : fillA.other} (theo dòng cùng tổ máy, ${fillA.u.supplierId} n ${fillA.u.n})` : u.other || "không ghi"}`,
      `- supplierId: ${u.supplierId}, n: ${u.n}${s ? `, quốc gia: ${s.country || "?"}, độ tin cậy: ${s.confidence}, vai trò: ${s.role}` : ""}`, rowText(u));
    // Một tổ máy một chỗ (oneSetRows): dòng cùng tổ máy của NCC đã gộp vào dòng này; phần bổ sung trích từ ĐÚNG dòng đó.
    for (const x of r.sameSet || []) {
      const pw = Object.entries(x.power).map(([lvl, v]) => `${lvl} ${[v.kVA != null ? `${v.kVA} kVA` : "", v.kW != null ? `${v.kW} kW` : ""].filter(Boolean).join(" / ")}`);
      const add = [x.a || x.other ? `đầu phát ${x.a?.model || x.other}` : "", x.freq ? `tần số ${x.freq} Hz` : "", pw.length ? `công suất ${pw.join(", ")}` : "", ...x.specs.filter((f) => !STD_ONLY_KEYS.has(f.key)).map((f) => `${f.label} = ${f.value}`)].filter(Boolean);
      out.push(`  cùng tổ máy, dòng ${x.u.sheetParts ? "tờ PDF" : "bảng"} khác của NCC (một chỗ): supplierId: ${x.u.supplierId}, n: ${x.u.n}`, rowText(x.u).replace(/^  /, "    "), ...(add.length ? [`    bổ sung từ dòng đó: ${add.join(" ; ")}`] : []));
    }
    const rowSpecs = (u.specs || []).filter((x) => !STD_ONLY_KEYS.has(x.key)); // khoá chỉ của bản chuẩn: không in cho agent
    if (rowSpecs.length) out.push(`  thông số trong dòng: ${rowSpecs.map((x) => `${x.label} = ${x.value}`).join(" ; ")}`);
    // The genset's one-model datasheet (gensetSheetOf), every block, once per source.
    const gm = u.genset || (titleCodes({ title: u.title }).length === 1 ? titleCodes({ title: u.title })[0] : null), sh = gm && gensetSheetOf(s, u.n, gm);
    if (sh && sh.tables.length > 1) {
      const key = `${u.supplierId}|${u.n}`;
      if (sheetShown.has(key)) out.push(`  datasheet tổ máy ${gm}: như ứng viên ${sheetShown.get(key)} ở trên`);
      else {
        sheetShown.set(key, i + 1);
        out.push(`  datasheet tổ máy ${gm} (nguồn tier A, một model, nhãn | đơn vị | giá trị; mọi dòng của mọi khối là của tổ máy này, trích nguyên dòng làm sourceQuote cho cả động cơ / đầu phát / tổ máy):`,
          ...sh.tables.map((t) => `    [${t.title}] ${t.rows.join(" ; ")}`),
          ...(sh.quotes.length ? [`    [trang của hãng ghi model này] ${sh.quotes.map((q) => q.line).join(" ; ")}`] : []));
      }
    }
    if (r.rowCtrl.length) out.push(`  bộ điều khiển trong dòng: ${r.rowCtrl.map((c) => c.model || c.brand).join(", ")}`);
    // ten-bdk-dung-may (Khoa 13/12/2026): only what the row / this machine's page / the range names is "chào"; the rest of the
    // record is "có dùng, chưa rõ cho máy này" (a controller without a model, as before, under the record).
    const nm = (l) => [...new Set(l.map((c) => c.model || `${c.brand} (không ghi model)`))];
    const forThis = nm((r.offers || []).filter((c) => !r.rowCtrl.includes(c))), used = nm([...(r.ctlUsed || []), ...(s?.controllers || []).filter((c) => !c.model)]);
    if (forThis.length) out.push(`  bộ điều khiển NCC chào cho máy này (trang của máy / cả dãy ghi): ${forThis.join(", ")}`);
    if (used.length) out.push(`  bộ điều khiển NCC có dùng, chưa rõ cho máy này (câu chung / câu về máy khác; KHÔNG ghi là NCC chào): ${used.join(", ")}`);
    if (r.why.length) out.push(`  lý do xếp: ${r.why.join("; ")}`);
    out.push("");
  });
  if (opts.makerMd) out.push(opts.makerMd, "");
  // PR 3d (cờ GENBID_COMPOSED, prep truyền opts.compose): đầu phát ghép cho dòng ứng viên không ghi đầu phát.
  const altFill = opts.compose ? altFillOf({ top, rows: all, phase: hints.phase || null, need: opts.compose.need, makerList: opts.compose.makerList, makerAt: opts.compose.makerAt || null, RT: opts.compose.RT, sourcesDir: opts.compose.sourcesDir }) : null;
  if (altFill) out.push(altFillMd(altFill), "");
  // Every figure of the models above, from any supplier's row or datasheet, with the factSrc to quote.
  out.push("## Thông số theo model (dùng cho mọi cấu hình có model đó; ghi factSrc như dưới)", "");
  // A figure an earlier run found on the internet (source n 2001–2999): whether its page is on the maker's own domain
  // (web-memo.mjs isOfficial, computed by code). Only shown; the figure counts as before (Khoa 2026-11-12, phương án B).
  const official = MEMO.officialOfSource(opts.suppliers || []);
  const webTag = (f) => (Number(f.n) > 2000 && Number(f.n) < 3000 && official.has(`${f.supplierId}#${f.n}`)
    ? official.get(`${f.supplierId}#${f.n}`) ? " (tìm trên internet, trang chính hãng)" : " (tìm trên internet, trang không phải của hãng)" : "");
  const models = [];
  for (const r of top) {
    if (!models.some((m) => m.kind === "engine" && m.x.key === r.e.key)) models.push({ kind: "engine", x: r.e });
    if (r.a && !models.some((m) => m.kind === "alternator" && m.x.key === r.a.key)) models.push({ kind: "alternator", x: r.a });
    for (const x of r.sameSet || []) if (x.a && !models.some((m) => m.kind === "alternator" && m.x.key === x.a.key)) models.push({ kind: "alternator", x: x.a });
  }
  // PR 3d: đầu phát ghép NCC chào (bản ghi danh mục) cũng có mục thông số, để agent trích khi chấm.
  for (const c of altFill?.cands || []) {
    const a = c.src.kind === "catalog" ? (cat.alternators || []).find((x) => x.key === CAT.keyOf(c.model)) : null;
    if (a && !models.some((m) => m.kind === "alternator" && m.x.key === a.key)) models.push({ kind: "alternator", x: a });
  }
  // One-source values of these models (one-source-4): their own labelled lines after the model's facts, never facts.
  const oneOf = oneSourceOf(opts.oneSource ?? readOneSource(), new Set(models.map(({ kind, x }) => `${kind}:${x.key}`)), { facts, suppliers: opts.suppliers || [], sourcesDir: opts.sourcesDir });
  for (const { kind, x } of models) {
    // Tờ đầu phát theo số pha (phaseFits): HSMT nêu số pha thì bỏ fact của tờ khác số pha; chưa nêu thì fact tờ một pha ghi rõ.
    const list = (facts.get(`${kind}:${x.key}`) || []).filter((f) => !f.phase || !hints.phase || phaseFits(f, hints.phase)), bad = factConflicts(list);
    out.push(`### ${kind === "engine" ? "Động cơ" : "Đầu phát"} ${x.model}${x.make ? ` — hãng: ${x.make}` : ""}`);
    if (!list.length) out.push("- (chưa có thông số nào có nguồn)");
    for (const key of [...new Set(list.map((f) => f.key))]) {
      if (bad.has(key)) out.push(`- ⚠ ${CAT.SPEC[key]?.vi || RATED_VI[key] || key}: các nguồn ghi khác nhau (${bad.get(key).join(" / ")}) — không dùng làm "met"`);
      // Two sources a figure, the shortest lines first (a datasheet line before a whole row); all of them when they disagree.
      const same = list.filter((g) => g.key === key).sort((a, b) => a.line.length - b.line.length);
      for (const f of bad.has(key) ? same.slice(0, 4) : same.slice(0, 2)) out.push(`- ${factLine(f)}${webTag(f)}${f.phase === 1 && hints.phase !== 1 ? " (tờ bản MỘT pha: chỉ dùng cho tổ máy một pha)" : ""}`);
    }
    out.push(...oneSourceMd(oneOf.get(`${kind}:${x.key}`)));
    out.push("");
  }
  // The controllers of the rows above that have their maker's datasheet (the HSMT's make first, then the most offered),
  // each line word for word: what a controller check quotes, with factSrc { supplierId, n, line }.
  // A controller the HSMT names first, then one a candidate row itself names (that genset comes with it), then one its
  // supplier offers on another page.
  const ctlCount = new Map(), bump = (m, v) => ctlCount.set(m, (ctlCount.get(m) || 0) + v);
  for (const r of top) {
    const make = (c) => (hints.ctrlMakes.includes(c.brand) ? 5 : 0);
    for (const c of r.rowCtrl) if (c.model) bump(c.model, 20 + make(c));
    // Datasheets shown (not a "chào"): every controller of the record, as before ten-bdk-dung-may.
    for (const c of r.ctlAll || r.offers) if (c.model) bump(c.model, 1 + make(c));
  }
  for (const [m] of ctlCount) if (hints.ctrlModels.includes(CAT.keyOf(m))) bump(m, 1000);
  const hasSheet = (m) => factsFor(facts, "controller", m).length > 0, ctls = [];
  // Each of the 8 best rows brings every controller with a datasheet that it names or its supplier offers, so the
  // controllers of the configurations the agent is likely to pick are all there; the most named fill the rest.
  // The limit counts datasheets, not models: the models of one sheet (HGM6110N, HGM6120N, HGM6120CAN...) or one model
  // written with and without its generation (DSE8610, DSE8610 MKII) take one place, so they do not push others out.
  const MAX_CTL = 12, sheets = new Set(), sheetsOf = (m) => factsFor(facts, "controller", m).map((f) => `${f.supplierId}#${f.n}`);
  const take = (m) => {
    if (!m || ctls.includes(m) || !hasSheet(m)) return;
    const mine = sheetsOf(m);
    if (sheets.size >= MAX_CTL && !mine.every((k) => sheets.has(k))) return;
    ctls.push(m); mine.forEach((k) => sheets.add(k));
  };
  for (const r of top.slice(0, 8)) for (const c of [...r.rowCtrl, ...(r.ctlAll || r.offers)].sort((a, b) => ctlCount.get(b.model) - ctlCount.get(a.model))) take(c.model);
  for (const [m] of [...ctlCount].sort((a, b) => b[1] - a[1])) take(m);
  // Every line goes to controllers.md (a datasheet runs to 250 lines, a SmartGen manual to 700): the agent searches it
  // with grep; catalog.md shows the first 15 lines of each.
  const ctlOut = [], printed = new Map(), head = "Thông số bộ điều khiển (datasheet của hãng; ghi factSrc với supplierId, n và line là dòng nguyên văn)";
  // bdk-amf (Khoa 20/11/2026): the kind of a controller as its maker's datasheet writes it (CM.ctlKinds), in each title.
  const kinds = CM.ctlKinds(opts.suppliers || [], { modelsIn: ctlModelsIn }), kindTag = (m) => { const k = CM.kindOf(kinds, m); return k ? ` — loại theo datasheet hãng: ${CM.KIND_VI[k]}` : ""; };
  // A controller's datasheet: the first 15 lines to catalog.md (`out`, when given), every line to controllers.md.
  const sheetMd = (m, out) => {
    if (!ctlOut.length) ctlOut.push(`# ${head}`, "");
    {
      const list = factsFor(facts, "controller", m), by = new Map();
      for (const f of list) by.set(`${f.supplierId}#${f.n}`, [...(by.get(`${f.supplierId}#${f.n}`) || []), f]);
      for (const [k, fs] of by) {
        const ver = fs[0].version ? ` — datasheet của ${fs[0].version} (nhà cung cấp ghi ${m}: cần xác nhận đời)` : "";
        const title = `### ${m}${ver} — supplierId: ${fs[0].supplierId}, n: ${fs[0].n}${kindTag(fs[0].version || m)}`;
        // One model's lines are written once, even when two controllers above use them (DSE7320 and DSE7320 MKII);
        // two models of one datasheet (DSE7310 MKII, DSE7320 MKII) have lines of their own.
        const same = `${k}|${CAT.keyOf(fs[0].version || m)}`;
        if (printed.has(same)) { for (const o of [out, ctlOut].filter(Boolean)) o.push(`${title}: các dòng như ở mục ${printed.get(same)}`, ""); continue; }
        printed.set(same, m);
        out?.push(title, ...fs.slice(0, 15).map((f) => `- ${f.line}`), fs.length > 15 ? `- … (${fs.length - 15} dòng nữa trong controllers.md)` : "", "");
        ctlOut.push(title, ...fs.map((f) => `- ${f.line}`), "");
      }
    }
  };
  if (ctls.length) {
    out.push(`## ${head} — đầu mỗi datasheet; TOÀN BỘ dòng ở controllers.md, tìm chức năng bằng grep trong đó`, "");
    for (const m of ctls) sheetMd(m, out);
  }
  // Other suppliers whose rows name the same engine: what a configuration's `suppliers` are picked from.
  out.push("## Nhà cung cấp khác có dòng ghi cùng động cơ (để chọn suppliers)", "");
  for (const { kind, x } of models) {
    if (kind !== "engine") continue;
    // One row per supplier not yet listed with this engine; every supplier of the engine the HSMT names.
    const listed = new Set(top.filter((r) => r.e.key === x.key).map((r) => r.u.supplierId)), more = [];
    const most = all.some((r) => r.e.key === x.key && r.named) ? 40 : 4;
    for (const r of all) if (r.e.key === x.key && !listed.has(r.u.supplierId) && more.length < most) { listed.add(r.u.supplierId); more.push(r); }
    if (!more.length) continue;
    out.push(`### ${x.model}`);
    for (const r of more) {
      shown.add(r.u.supplierId);
      if (r.u.header?.length) headers.set(`${r.u.supplierId} n ${r.u.n}\u0000${r.u.table ?? ""}`, r.u.header.join(" "));
      out.push(`- supplierId: ${r.u.supplierId}, n: ${r.u.n}${r.u.genset ? `, tổ máy: ${r.u.genset}` : ""}${r.u.other ? `, đi kèm: ${r.u.other}` : ""}`, rowText(r.u));
    }
    out.push("");
  }
  // The engines near the power left out of the list above, so the agent knows they exist.
  const rest = [...new Map(all.filter((r) => !models.some((m) => m.kind === "engine" && m.x.key === r.e.key)).map((r) => [r.e.key, r])).values()].slice(0, 40);
  if (rest.length) {
    out.push(`## Động cơ khác trong khoảng công suất (${rest.length}, điểm thấp hơn; mỗi động cơ một dòng)`, "");
    for (const r of rest) {
      shown.add(r.u.supplierId);
      if (r.u.header?.length) headers.set(`${r.u.supplierId} n ${r.u.n}\u0000${r.u.table ?? ""}`, r.u.header.join(" "));
      out.push(`- ${r.e.model}${r.e.make ? ` (${r.e.make})` : ""} — supplierId: ${r.u.supplierId}, n: ${r.u.n}`, rowText(r.u));
    }
    out.push("");
  }
  // A table's header is written once (it was repeated on every row); a header that took in the table's rows is cut.
  out.push("## Tiêu đề bảng (header của mỗi bảng supplierId n, dùng được cho sourceQuote)", "");
  // R238: một trang nhiều bảng có header khác nhau thì mỗi bảng một dòng "… bảng <chỉ số>"; trang một header (hoặc không biết chỉ số bảng) như cũ.
  const hdrLines = new Map(), hdrBase = new Map();
  for (const [k, h] of headers) { const [base, tbl] = k.split("\u0000"); (hdrBase.get(base) || hdrBase.set(base, new Set()).get(base)).add(h); hdrLines.set(k, { base, tbl, h }); }
  const hdrOut = new Map();
  for (const { base, tbl, h } of hdrLines.values()) hdrOut.set(hdrBase.get(base).size > 1 && tbl !== "" ? `${base} bảng ${tbl}` : base, h);
  for (const [k, h] of hdrOut) out.push(`- ${k}: ${h.length > 600 ? h.slice(0, 600) + " …" : h}`);
  // Every controller of the "Bộ điều khiển" list that has its maker's datasheet gets all its lines in controllers.md too
  // (an agent picking one past the 12 above used to find no datasheet and write `unclear`, e.g. DSE7410).
  const withSheet = new Set(ctls);
  for (const e of (cat.controllers || []).filter((e) => e.uses.some((u) => shown.has(u.supplierId)))) {
    if (e.model && !withSheet.has(e.model) && hasSheet(e.model)) { sheetMd(e.model); withSheet.add(e.model); }
  }
  // bdk-amf (Khoa 20/11/2026 "1. Có"): every other controller of the same makes as above with a datasheet of its maker
  // (controller_maker), which no supplier of the configuration may offer: listed with its kind, all its lines in controllers.md.
  // A configuration that uses one writes it as "Bộ điều khiển chọn theo tài liệu hãng, NCC chưa chào".
  const brands = new Set(ctls.flatMap((m) => CAT.controllersIn(m).filter((x) => x.model).map((x) => norm(x.brand))));
  const makerOnes = [], covered = new Set([...withSheet].flatMap((m) => [CAT.keyOf(m), ...factsFor(facts, "controller", m).map((f) => CAT.keyOf(f.version || ""))]).filter(Boolean));
  for (const k of [...facts.keys()].filter((y) => y.startsWith("controller:")).sort()) {
    if (!facts.get(k).some((f) => (opts.suppliers || []).find((s) => s.id === f.supplierId)?.role === "controller_maker")) continue;
    const sm = facts.get(k).find((f) => f.sheetModel)?.sheetModel || k.slice(11);
    const x = CAT.controllersIn(sm).find((y) => y.model && CAT.keyOf(y.model) === k.slice(11) && brands.has(norm(y.brand)));
    if (x && !withSheet.has(x.model) && !covered.has(CAT.keyOf(x.model)) && !makerOnes.some((y) => CAT.keyOf(y.model) === CAT.keyOf(x.model))) makerOnes.push(x);
  }
  if (makerOnes.length) {
    out.push("", `## Bộ điều khiển theo datasheet hãng (NCC chưa chào) — ${makerOnes.length} model, toàn bộ dòng ở controllers.md`, "");
    if (opts.hsmtText && CM.needsAmf(technicalPart(opts.hsmtText) || opts.hsmtText, { head: opts.hsmtText.slice(0, 3000) })) out.push("HSMT có bộ điều khiển phải giám sát lưới / điều khiển ATS / tự khởi động khi mất lưới: loại tự động khi mất lưới (AMF) theo datasheet hãng.", "");
    for (const x of makerOnes) {
      const f = factsFor(facts, "controller", x.model)[0];
      out.push(`- ${x.model} (${x.brand})${kindTag(x.model) || " — loại: datasheet hãng không ghi"} — supplierId: ${f.supplierId}, n: ${f.n}`);
      sheetMd(x.model); withSheet.add(x.model);
    }
    out.push("");
  }
  const low = opts.hsmtText ? lowestCtlMd([...withSheet], facts, opts.suppliers || [], opts.hsmtText, kinds) : "";
  if (low) out.push("", low);
  // Cấu hình ghép (cờ GENBID_COMPOSED, prep truyền opts.compose): từ mọi dòng ứng viên (`all`, không chỉ 30 dòng hiện).
  const composed = opts.compose ? composeConfigs({ rows: all, top, facts, suppliers: opts.suppliers || [], ctlRows: opts.hsmtText ? lowestCtlRows([...withSheet], facts, opts.suppliers || [], opts.hsmtText, kinds) : null, ...opts.compose }) : null;
  if (composed?.configs.length) {
    out.push("", composedMd(composed));
    for (const c of composed.configs) for (const s of c.suppliers) shown.add(s.supplierId);
  }
  out.push("", controllersMd(cat.controllers || [], shown, withSheet));
  // The controller functions the HSMT names × the datasheets above (ctl-lookup.md), when prep gives the HSMT.
  const ctlLookup = opts.hsmtText ? ctlLookupMd(ctls, (m) => factsFor(facts, "controller", m), opts.hsmtText) : "";
  return { md: out.join("\n"), ctlMd: ctlOut.join("\n"), shown, top, ctlLookup, ...(composed ? { composed } : {}), ...(altFill ? { altFill } : {}) };
}
// The communication functions the HSMT asks of the controller, read by code from its technical part (one name per function
// of CM.SUBS: "4G", "Ethernet", "RS485"...): lines that name one and speak of communication / remote / a port.
const COMM_LINE = /truy[ềe]n\s+th[ôo]ng|t[ừu]\s+xa|k[ếe]t\s+n[ốo]i|c[ổo]ng|giao\s+ti[ếe]p|gi[áa]m\s+s[áa]t|communicat|\bport|RS-?485|RS-?232|ethernet|\bUSB\b|\b4G\b|modbus/i;
export function hsmtCommNames(hsmtText) {
  const lines = (technicalPart(hsmtText || "") || String(hsmtText || "")).split("\n").filter((l) => COMM_LINE.test(l));
  // CM.subsOf per line: "Internet/5G" is Internet + "4G/5G" (internet over 4G or 5G), not 5G itself (IB2600601812).
  const ks = new Set(lines.flatMap((l) => CM.subsOf(l).map((s) => s.k)));
  return CM.SUBS.filter((s) => ks.has(s.k)).map((s) => s.k);
}
// "Bộ thấp nhất đủ yêu cầu theo code" (điều phối 21/11/2026, IB2600603983: the agent kept DSE7420 MKII, reading "meets every
// controller requirement" on the controller's own datasheet, while Khoa counts 4G / Internet / Ethernet of the module, Q2 / Q4,
// and the answer is DSE7320 MKII + DSE890 MKII): each controller with a datasheet, per make, scored with its best modules
// (CM.bestPair) on the communication functions the HSMT names; the kind the HSMT asks (AMF, synchronising) only; the lowest
// step (CM.ctlRank: the step inferred from the names, a synchronising unit after the others unless the HSMT asks for it) among
// those meeting the most is marked. The agent still checks every function.
// The kind of controller the HSMT asks for: "sync" (hòa đồng bộ, chạy song song), "amf" (CM.needsAmf) or null.
export function ctlKindNeed(hsmtText) {
  const tech = technicalPart(hsmtText || "") || String(hsmtText || "");
  return /h[òo][àa]?\s+đ[ồo]ng\s+b[ộo]|ch[ạa]y\s+song\s+song|h[òo][àa]\s+l[ưu][ớo]i/i.test(tech) ? "sync" : CM.needsAmf(tech, { head: String(hsmtText || "").slice(0, 3000) }) ? "amf" : null;
}
export function lowestCtlMd(models, facts, suppliers, hsmtText, kinds) {
  const L = lowestCtlRows(models, facts, suppliers, hsmtText, kinds);
  if (!L) return "";
  const { names, need, byMake } = L;
  const out = ["## Bộ điều khiển thấp nhất đủ yêu cầu theo code (mỗi hãng)", "",
    `Code chấm mỗi bộ điều khiển có datasheet ở trên CÙNG mô-đun truyền thông tốt nhất của nó (4G / Internet / Ethernet lấy từ mô-đun được tính, như luật mô-đun) trên các chức năng truyền thông HSMT nêu: ${names.join(", ")}${need ? `; chỉ loại ${CM.KIND_VI[need]} vì HSMT đòi` : ""}. "← thấp nhất đủ" là bộ bậc thấp nhất (bậc suy từ tên model) trong các bộ đạt nhiều nhất của hãng. Chỉ là chỉ dẫn: vẫn chấm mọi yêu cầu bộ điều khiển trên datasheet.`, ""];
  for (const [make, { rows, pick }] of byMake) {
    const step = (r) => (r.step == null ? Infinity : r.step);
    out.push(`### ${make}`);
    for (const r of [...rows].sort((a, b) => step(a) - step(b) || b.met - a.met)) {
      out.push(`- ${r.model}${r.modules.length ? ` + ${r.modules.map((y) => y.model).join(" + ")}` : ""}${r.kind ? ` (${CM.KIND_VI[r.kind]})` : ""}: đạt ${r.met}/${r.total}${r.unclear.length ? `, chưa rõ: ${r.unclear.join(", ")}` : ""}${r === pick ? (r.met === r.total ? " ← thấp nhất đủ" : " ← thấp nhất trong các bộ đạt nhiều nhất của hãng (chưa bộ nào đủ)") : ""}`);
    }
    out.push("");
  }
  return out.join("\n");
}
// Chức năng bộ điều khiển HSMT nêu ngoài nhóm truyền thông (thu-tu-bdk-ghep, Khoa 13/12/2026 qua điều phối): mỗi mục CTL_WORDS có chữ
// tiếng Việt trên một dòng phần kỹ thuật (như ctl-lookup.md), `label` = chữ HSMT ghi. Nhóm truyền thông (RS485 / RS232 / Modbus / USB /
// Ethernet / GSM / SNMP / BMS) bỏ ra: lowestCtlRows chấm nó cùng mô-đun (met / total), bộ ghép phải đủ trước.
// Hoà đồng bộ chỉ khi HSMT đòi hoà (ctlKindNeed "sync"): không thì chữ "đồng bộ" là của "đồng bộ thương hiệu" (IB2600603983), và bộ
// hoà không được thắng nhờ nó.
const CTL_COMM_WORD = /RS(?:-\?|\[\\s-\]\?)[42]|modbus|USB|ethernet|GSM|SNMP|BMS/, CTL_SYNC_WORD = /synchron/;
export function ctlFuncsNamed(hsmtText) {
  const tech = (technicalPart(hsmtText || "") || String(hsmtText || "")).split("\n"), sync = ctlKindNeed(hsmtText) === "sync";
  return CTL_WORDS.filter(([, en]) => !CTL_COMM_WORD.test(en.source) && (sync || !CTL_SYNC_WORD.test(en.source))).flatMap(([vi, en]) => { const l = tech.find((y) => vi.test(y)); return l ? [{ en, label: l.match(vi)[0].toLowerCase() }] : []; });
}
// Các chức năng `named` mà dòng datasheet của bộ (facts) chứng minh: dòng ctlLineFor tìm được (cùng bộ từ khoá gợi ý của check).
// Code chỉ biết "thấy dòng" / "không thấy" (chưa rõ), không kết luận không đạt. → { total, unclear: [label] }.
export const ctlProofOf = (list, named) => ({ total: named.length, unclear: named.filter((w) => !ctlLineFor(list, [w.en])).map((w) => w.label) });
// The rows of lowestCtlMd: { names, need, byMake: Map(make → { rows, pick }) } or null (no function named, no datasheet).
// Mỗi dòng có `fn` (ctlProofOf): cấu hình ghép chọn bộ chứng minh nhiều chức năng HSMT nhất (composeConfigs).
export function lowestCtlRows(models, facts, suppliers, hsmtText, kinds) {
  const names = hsmtCommNames(hsmtText);
  if (!names.length || !models.length) return null;
  const need = ctlKindNeed(hsmtText), named = ctlFuncsNamed(hsmtText);
  const modFacts = CM.moduleFacts(suppliers), byMake = new Map();
  for (const m of models) {
    const all = factsFor(facts, "controller", m), x = CAT.controllersIn(m).find((y) => y.model);
    if (!all.length || !x) continue;
    // Mỗi tờ một dòng (comap-tach-doi, soát đo 14/12/2026): tên trơn ("InteliGen", "DSE6120") lấy dòng của NHIỀU đời; trước đây cả
    // danh sách được chấm dưới tên tờ đầu tiên (trộn đời: "InteliGen NT" mang màn hình của InteliGen 500 G2).
    // CHỈ ComAp (điều phối 14/12/2026: PR ComAp không đổi bộ chọn của hãng khác). Hãng khác giữ cách cũ (cả danh sách dưới tên tờ
    // đời đầu): HGM9510 trơn vẫn chấm dòng của HGM9510 + HGM9510N dưới tên HGM9510N — lỗi cùng loại, việc riêng (nghiem-thu/comap-nap-manual.md).
    const bySheet = new Map();
    if (x.brand === "ComAp") for (const f of all) { const s = f.version || m; if (!bySheet.has(s)) bySheet.set(s, []); bySheet.get(s).push(f); }
    else bySheet.set(all.find((f) => f.version)?.version || m, all);
    // Tờ đời (version) trước tờ của chính tên trơn: bằng điểm thì bộ chọn giữ tên main vẫn chọn (tên tờ đời đầu, HGM9510 → HGM9510N;
    // điều phối 14/12/2026: PR ComAp không đổi bộ chọn của hãng khác).
    for (const [sheet, list] of [...bySheet].sort((a, b) => (a[0] === m) - (b[0] === m))) {
      const kind = CM.kindOf(kinds, sheet) || CM.kindOf(kinds, m);
      if (need === "sync" ? kind !== "sync" : need === "amf" ? kind && kind !== "amf" : false) continue;
      const keys = new Set([CAT.keyOf(m), ...list.map((f) => CAT.keyOf(f.sheetModel || ""))].filter(Boolean));
      const bp = CM.bestPair(names, list, CM.compatModules(list, keys, modFacts, ctlKeys), modFacts);
      const make = x.brand || "?", rows = byMake.get(make) || [];
      if (!rows.some((r) => CAT.keyOf(r.model) === CAT.keyOf(sheet))) rows.push({ model: sheet, kind, step: CM.ctlRank(sheet, kind, need), ...bp, fn: ctlProofOf(list, named) });
      byMake.set(make, rows);
    }
  }
  if (!byMake.size) return null;
  const out = new Map();
  for (const [make, rows] of byMake) {
    const best = Math.max(...rows.map((r) => r.met)), step = (r) => (r.step == null ? Infinity : r.step);
    out.set(make, { rows, pick: rows.filter((r) => r.met === best).sort((a, b) => step(a) - step(b))[0] });
  }
  return { names, need, byMake: out };
}
// Bộ điều khiển (Khoa, 2026-11-01): the controllers each supplier offers, with the line of its page or genset row that
// names it; a configuration's controller and its "Bộ điều khiển" check quote one of these lines.
// Only the suppliers whose rows catalog.md shows, so the file stays small.
function controllersMd(all, ids, withSheet = new Set()) {
  const list = all.filter((e) => e.uses.some((u) => ids.has(u.supplierId)));
  const out = [`## Bộ điều khiển (${list.length}) — của các nhà cung cấp có dòng ở trên, dòng nguyên văn trên trang của họ`, ""];
  for (const e of list) {
    out.push(`### ${e.model}${e.make ? ` — hãng: ${e.make}` : ""}${withSheet.has(e.model) ? " — có datasheet hãng: mọi dòng ở controllers.md (grep theo tên model)" : ""}`);
    const seen = new Set();
    for (const u of e.uses) {
      if (!ids.has(u.supplierId) || seen.has(u.supplierId) || seen.size >= 8) continue;
      seen.add(u.supplierId);
      out.push(`- supplierId: ${u.supplierId}, n: ${u.n}${u.genset ? `, tổ máy: ${u.genset}` : ""}${u.other ? `, động cơ trong dòng: ${u.other}` : ""}`, `  line: ${u.line}`);
    }
    out.push("");
  }
  return out.join("\n");
}
// The suppliers behind the catalog rows, as recorded in the supplier DB (every fact there has a source).
function suppliersMd(suppliers) {
  const out = ["# Nhà cung cấp trong hệ thống (CSDL supplier/<id>)", ""];
  for (const s of suppliers) {
    if (!s.specTables?.length) continue;
    const vn = (s.vietnam?.distributors || []).map((d) => d.name).join("; "), hq = [s.hq?.city, s.hq?.province].filter(Boolean).join(", ");
    out.push(`- ${s.id}: ${s.names?.en || s.names?.zh || s.id} — vai trò: ${s.role}, trạng thái: ${s.status}, độ tin cậy: ${s.confidence}`
      + `${s.country ? `, quốc gia: ${s.country}` : ""}${s.website ? `, website: ${s.website}` : ""}${hq ? `, trụ sở: ${hq}` : ""}${s.founded ? `, thành lập: ${s.founded}` : ""}`
      + `${vn ? `, đại lý tại Việt Nam: ${vn}` : ""}${s.certifications?.length ? `, chứng nhận: ${s.certifications.map((c) => c.name).join("; ")}` : ""}`
      + `${s.controllers?.length ? `, bộ điều khiển: ${s.controllers.map((c) => c.model || `${c.brand} (không ghi model)`).join("; ")}` : ""}`);
  }
  return out.join("\n");
}
// The row's power to compare with the HSMT's size. A size with no rating written is the prime (Khoa 21/11/2026): the row's
// prime; only a standby: ÷ 1.1 (BP.STANDBY_FACTOR, as `gap` and webInBand); only a figure of no rating: that figure. None in
// the size's unit: 1e9 (out of every band). A size written as standby: the smallest rating of the row, as before.
const rowPower = (u, cap) => {
  const p = u.power || {}, unit = cap.unit;
  if (cap.rating === "standby") return Math.min(...Object.values(p).map((x) => x[unit] ?? 1e9), 1e9);
  return p.prime?.[unit] ?? (p.standby?.[unit] != null ? p.standby[unit] / (BP.STANDBY_FACTOR || 1.1) : p.rated?.[unit]) ?? 1e9;
};

// Chữ dùng để băm yêu cầu (R239, Khoa 09/12/2026 chọn b): tệp HSMT + chương webform + danh mục hàng của thông báo. KHÔNG gồm
// `notice.info` (dòng "Trạng thái", "Thời điểm …" đổi theo tiến trình gói, không được làm Gợi ý lại đọc lại yêu cầu). Thông báo
// không có chương / danh mục thì chữ y tệp HSMT (băm như main).
export function reqHashTextOf(parts, notice) {
  const more = notice ? [...(notice.chapters || []).map((c) => `### ${c.name || ""}\n${c.text || ""}`), notice.goods ? `### Danh mục hàng hóa\n${notice.goods}` : ""].filter((s) => s.trim()).join("\n\n") : "";
  return parts.join("") + (more ? "\n\n--- Thông báo mời thầu ---\n" + more : "");
}

// The HSMT text of a tender (its files, then the notice); `parts` alone is what the requirements are read from.
export async function hsmtTextOf(key, read = doc) {
  const [hsmt, notice] = await Promise.all([read("hsmt", key), read("notice", key)]);
  const parts = [];
  // R321: id theo bộ `textSet` của danh sách (không có = id cũ <TBMT>_<i>); cùng luật `hsmtTextId` của bot/genbid-hsmt/sync-pure.js.
  for (let i = 0; i < (hsmt?.textChunks || 0); i++) parts.push((await read("hsmttext", hsmt.textSet ? `${key}_${hsmt.textSet}_${i}` : `${key}_${i}`))?.text || "");
  // The notice as text (2026-11-06: it was JSON.stringify'd into one line, so its webform chapter V had "\n" escapes, the
  // agent read it as JSON and no line-by-line reading of it (missingCodes) could work).
  const noticeText = notice ? [notice.info || "", ...(notice.chapters || []).map((c) => `### ${c.name || ""}\n${c.text || ""}`), notice.goods ? `### Danh mục hàng hóa (tab Thông tin chung)\n${notice.goods}` : ""].filter((s) => s.trim()).join("\n\n") : "";
  const text = parts.join("") + (noticeText ? "\n\n--- Thông báo mời thầu ---\n" + noticeText : "");
  if (!text.trim()) throw new Error("Gói này chưa có văn bản HSMT để đọc yêu cầu kỹ thuật. Cần tải hồ sơ (Lấy lại tệp) trước.");
  return { hsmt, parts, text, notice };
}
// What may be missing from the HSMT text the agent gets (read guard, part 2; điều phối 2026-11-12): a hsmttext chunk
// empty or gone, a file with no text (scan the OCR could not read), a webform chapter as long as the bot's cut
// (genbid-sync.js keeps 50,000 characters of each), no file text at all, and technical figures outside the part of the
// HSMT technicalPart gives input.md (one chapter, at most MAX_TP). Each [{ why, lines? }]; lines: where in hsmt.txt
// (1-based) figures are outside that part, for the agent to read with sed. Pure.
export const WEBFORM_CUT = 50000;
export function hsmtGaps({ hsmt = null, parts = [], notice = null, text = "" } = {}) {
  const out = [];
  const empty = parts.map((p, i) => (String(p || "").trim() ? null : i)).filter((i) => i !== null);
  if (empty.length && empty.length < parts.length) out.push({ why: `thiếu ${empty.length}/${parts.length} phần văn bản HSMT trên web (phần ${empty.map((i) => i + 1).join(", ")} rỗng)` });
  if (parts.length && empty.length === parts.length) out.push({ why: "không có chữ của tệp HSMT nào, chỉ có thông báo mời thầu" });
  const scans = (hsmt?.files || []).filter((f) => f.hasText === false);
  if (scans.length) out.push({ why: `${scans.length} tệp HSMT chưa đọc được chữ (bản scan${scans.some((f) => f.ocrTried) ? ", OCR không ra" : ""}): ${scans.map((f) => f.name).join("; ")}` });
  const atCap = (notice?.chapters || []).filter((c) => String(c.text || "").length >= WEBFORM_CUT - 10);
  if (atCap.length) out.push({ why: `chương webform ${atCap.map((c) => `"${c.name}"`).join(", ")} dài đúng mức bot cắt (${WEBFORM_CUT.toLocaleString("vi-VN")} ký tự): phần cuối có thể bị cắt` });
  const tp = technicalPart(text), cut = tpCut, at = tp.length < text.length ? text.indexOf(tp) : -1;
  if (at >= 0) {
    const f = foldSame(text), lines = [];
    let line = 1, pos = 0;
    for (const m of f.matchAll(SPEC_HIT)) {
      if (m.index >= at && m.index < at + tp.length) continue;
      for (; pos < m.index; pos++) if (text.charCodeAt(pos) === 10) line++;
      if (lines[lines.length - 1] !== line) lines.push(line);
    }
    const hits = [...f.slice(0, at).matchAll(SPEC_HIT), ...f.slice(at + tp.length).matchAll(SPEC_HIT)].length;
    if (cut) { const a = text.slice(0, at).split("\n").length; out.push({ why: `phần kỹ thuật dài hơn ${MAX_TP.toLocaleString("vi-VN")} ký tự; input.md chỉ có đoạn nhiều thông số nhất (dòng ${a}–${a + tp.split("\n").length - 1} của hsmt.txt)` }); }
    if (hits >= 10) out.push({ why: `ngoài phần kỹ thuật đưa vào input.md, văn bản HSMT còn ${hits} chỗ nói tới công suất / động cơ / đầu phát`, lines: lines.slice(0, 40) });
  }
  return out;
}
// The allowed formulas, written from web/conversions.js so the prompt and the check use the same list.
const formulasMd = () => "\n## Công thức được phép\n"
  + Object.entries(CONV.FORMULAS).map(([id, f]) => `- \`${id}\`: ${f.label} — đầu vào ${f.inputs.map((n) => `\`${n}\``).join(", ")}; cơ sở: ${f.basis}${f.standard ? `; giá trị chuẩn: ${Object.entries(f.standard).map(([n, st]) => `\`${n}\` = ${st.min}–${st.max} ${st.unit} (${st.basis})`).join("; ")}` : ""}`).join("\n") + "\n";

// `given`: the supplier DB the run already read (run reads it once; check() then uses the same records the agent saw).
// `multi` ({ size, sizes }, sizesOf): a tender of several sizes, this run for one of them.
// ---------- searches already done (web-memo.mjs) ----------
const WEB_MEMO_DIR = MEMO.WEB_MEMO;
// The models of a run: the candidate rows' engines, alternators, gensets and controllers ([{ part, model }]).
export function runModels(top = []) {
  const list = [], add = (part, model) => { if (model && !list.some((m) => m.part === part && CAT.keyOf(m.model) === CAT.keyOf(model))) list.push({ part, model }); };
  for (const r of top) {
    add("engine", r.e?.model); add("alternator", r.a?.model); add("genset", r.u?.genset);
    for (const c of r.rowCtrl || []) add("controller", c.model);
  }
  return list;
}
// What an agent declared it searched and did not find (result.searched) joins the store when the run's log shows it
// (MEMO.recordNegatives). The run's models: those of catalog.md and of the configurations it gave (an internet find).
export function recordSearched(result, { logText = "", listed = [], root = WEB_MEMO_DIR, today = new Date().toISOString().slice(0, 10), tender = "", size = "", suppliers = [], origin = "", hsmtText = "" } = {}) {
  const searched = result?.searched;
  delete result?.searched;
  if (!Array.isArray(searched) || !searched.length) return { added: [], refused: [] };
  const models = Object.fromEntries(MEMO.PARTS.map((p) => [p, new Set()]));
  for (const m of listed) models[m.part]?.add(CAT.keyOf(m.model));
  for (const c of result?.configs || []) for (const p of MEMO.PARTS) if (c[p]?.model) models[p].add(CAT.keyOf(c[p].model));
  const r = MEMO.recordNegatives(MEMO.loadNeg(root), searched, { trace: MEMO.traceOf(logText), models, today, tender, size, suppliers, origin, hsmtKeys: MEMO.modelKeysOf(hsmtText) });
  if (r.added.length) MEMO.saveNeg(r.entries, root, today);
  return r;
}

// io (tests; every default is what the bot uses): doc / allDocs read the web, supDir is the supplier DB of this checkout
// (cn/*.json) read when `local`, memoDir the web memo, today the day its entries are weighed on.
// Quyết định "cho dùng" / "bỏ hẳn" dòng nghi sai trên web (rowok/<NCC>, Chất lượng 1). Không đọc được thì như chưa ai
// quyết: dòng số vô lý vẫn bị loại (thà thiếu còn hơn sai), chỉ dòng đã "cho dùng" tạm thời cũng bị loại.
export async function rowOkOf(readAll) {
  try {
    const list = await readAll("rowok");
    if (!Array.isArray(list)) throw new Error("không phải danh sách");
    return Object.fromEntries(list.map((d) => [d.id, d.data || {}]));
  } catch (e) { console.error(`CẢNH BÁO: không đọc được rowok (${e?.message || e}): dòng "cho dùng" vẫn bị loại lượt này`); return {}; }
}
// Cờ dòng do workflow tính (rowflags/current, cùng dữ liệu NCC bot đọc từ web). Không đọc được: null → blockedRows tự tính.
export async function rowFlagsOf(read) {
  try {
    const rows = (await read("rowflags", "current"))?.rows;
    if (Array.isArray(rows)) return rows;
    throw new Error("chưa có doc");
  } catch (e) { console.error(`CẢNH BÁO: không đọc được rowflags/current (${e?.message || e}): tự tính cờ dòng`); return null; }
}
// Bản chuẩn cho một lượt (cờ GENBID_STD_ENGINE bật: mặc định; "0" = tắt). GENBID_LOCAL_SUPPLIERS: dựng tại chỗ từ chính các bản ghi của lượt (không
// lệch được, không chờ). Thật: dấu meta:current + /api/requests?kind=specstd qua ingest token (SE.stdForRun: chờ 20 phút, hết
// hạn mà lệch, KỂ CẢ ca chỉ lệch vài NCC → cả lượt đường cũ, không bỏ NCC, không trộn: K4, Khoa 01/12/2026). `io` thay mọi lần
// gọi mạng (test). → { std: Map | null, suppliers, note }. Không bao giờ ném lỗi: lỗi → đường cũ + câu ghi rõ.
// Mỗi lần tải dấu / bản chuẩn của bot có hạn riêng (buoc-5-truoc-khi-bat mục 3): quá hạn = lỗi tải → đường cũ cả lượt.
export const STD_TIMEOUT_MS = 30 * 1000;
// Nhớ kết quả cổng trong lượt bot này (một tiến trình): các gói / cỡ máy cùng dữ liệu không chờ, không tải lại (mục 1).
const STD_MEMO = SE.runMemo();
// memo: mặc định nhớ trong tiến trình khi chạy thật; test truyền `io` thì không nhớ trừ khi truyền `memo` (SE.runMemo()).
// `src` (việc C bước 2): nguồn bản chuẩn cần tải sau cổng — mặc định động cơ (SE); bản chuẩn BĐK truyền { local, remote, cache }
// của std-ctl.mjs (ctlOfRun). Cùng cổng dấu, cùng luật đường cũ; nhớ riêng (memo khác) vì khoá nhớ chỉ là dữ liệu đầu vào.
const ENGINE_SRC_OF = { local: (all) => SE.localSource(all), remote: (get, o) => SE.remoteSource(get, o), cache: "specstd-engine.json" };
export async function stdOfRun(all, { local = false, io = null, waitMs, everyMs, retryMs, memo = io ? null : STD_MEMO, timeoutMs = STD_TIMEOUT_MS, src = ENGINE_SRC_OF } = {}) {
  try {
    if (local && !io) return { std: await src.local(all), suppliers: all, note: "" };
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const get = (q) => api(q, { timeoutMs });
    // A4: so dấu với updated_at của CHÍNH bản ghi lượt đã đọc (allDocs). Chỉ bản ghi chưa biết (NCC Tìm NCC vừa thêm, đọc cả
    // collection) mới lấy updated_at mới từ web; mọi bản ghi đã biết thì không gọi mạng.
    const stamps = async () => {
      const own = (all || []).map(readStampOf), known = new Map(own.filter(Boolean).map((s) => [s.id, s]));
      if (own.length && own.every(Boolean)) return own;
      const web = await get("kind=stamps&coll=supplier");
      return Array.isArray(web) ? [...known.values(), ...web.filter((s) => !(s && known.has(s.id)))] : web;
    };
    const real = { stamp: () => get("kind=specstd-meta"), head: () => get("kind=specstd-meta&head=1"), stamps, readers: async () => SE.readersOf(),
      load: (stamp) => src.remote(get, { cacheFile: path.join(DOC_CACHE, src.cache), stamp }), now: () => Date.now(), sleep, log: (s) => console.error(s) };
    const r = await SE.stdForRun(all, { ...real, ...(io || {}) }, { ...(waitMs != null ? { waitMs } : {}), ...(everyMs != null ? { everyMs } : {}), ...(retryMs != null ? { retryMs } : {}), memo, timeoutS: timeoutMs / 1000 });
    if (r.note) console.error(`Bản chuẩn: ${r.note}`);
    return { std: r.std, suppliers: r.suppliers, note: r.note };
  } catch (e) {
    // Chữ kỹ thuật chỉ vào log; ghi chú kết quả là câu tiếng Việt cho người đọc (mục 3).
    console.error(`Bản chuẩn: lỗi ${e?.stack || e}`);
    return { std: null, suppliers: all, note: "Không dùng được bản chuẩn, lượt này chạy đường cũ: lỗi trong máy bot khi chuẩn bị bản chuẩn" };
  }
}
// Quyết định bản chuẩn của MỘT gói / lượt (mục 2): gọi MỘT lần trước khi chạy các cỡ máy, truyền xuống prep (io.stdRun) và
// checkNewConfigs, để một gói không nửa cũ nửa mới. Cờ tắt → null (prep y như main). GENBID_LOCAL_SUPPLIERS: null (prep dựng tại
// chỗ từ cn/ của checkout, không phải bản ghi web của gói).
export async function stdRunOf(suppliers) {
  if (!SE.stdEngineOn() || process.env.GENBID_LOCAL_SUPPLIERS) return null;
  return stdOfRun(suppliers);
}
// Bản chuẩn BỘ ĐIỀU KHIỂN cho `check` (việc C bước 2, std-ctl.mjs): cờ GENBID_STD_CTL MẶC ĐỊNH BẬT (Khoa 08/12/2026; chỉ "0" là tắt). Cùng cổng dấu
// với động cơ (stdOfRun), nguồn `full=1` part controller. → { std: Map | null, note } ("" khi dùng được); cờ tắt → null.
// GENBID_LOCAL_SUPPLIERS: dựng tại chỗ (prep truyền local). Không bao giờ ném lỗi: lỗi → chấm như cũ + câu ghi rõ.
const CTL_MEMO = SE.runMemo(STD_MEMO); // gates riêng, ngân sách chờ "writing" CHUNG với động cơ (soát #1346 N1)
const CTL_SRC_OF = { local: (all) => SC.localSource(all), remote: (get, o) => SC.remoteSource(get, o), cache: "specstd-ctl.json" };
export async function ctlOfRun(all, { local = false, io = null, memo = io ? null : CTL_MEMO, ...o } = {}) {
  const r = await stdOfRun(all, { local, io, memo, ...o, src: CTL_SRC_OF });
  const std = r.std && r.std.size ? r.std : null;
  return { std, note: std ? "" : SC.noteOf(r.note || "bản chuẩn không có doc bộ điều khiển nào") };
}
export async function ctlRunOf(suppliers, { local = !!process.env.GENBID_LOCAL_SUPPLIERS } = {}) {
  if (!SC.stdCtlOn()) return null;
  return ctlOfRun(suppliers, { local });
}
// Ghi quyết định vào thư mục lượt (ctl-std.json) cho `check --dir .` của agent và checkDir; null / không dùng được → xoá tệp.
export function writeCtlRun(dir, ctlRun) { return SC.writeRunFile(dir, ctlRun?.std || null); }
export async function prep(key, dir, reqData = {}, given = null, multi = null, io = {}) {
  const { doc: read = doc, allDocs: readAll = allDocs, supDir = path.join(ROOT, "cn"), local = !!process.env.GENBID_LOCAL_SUPPLIERS, memoDir = WEB_MEMO_DIR, today = new Date().toISOString().slice(0, 10) } = io;
  fs.mkdirSync(path.join(dir, "web"), { recursive: true });
  // GENBID_LOCAL_SUPPLIERS=1: the supplier DB of this checkout (cn/*.json) instead of the web's, to try records not yet published.
  const localSuppliers = async () => {
    const skip = await skippedOf(readAll); // NCC loại trừ / xoá mềm trên web (sup-skip.mjs); không đọc được thì chỉ cảnh báo, đây là đường thử
    if (!skip.ok) console.error(`CẢNH BÁO: ${UNFILTERED_WARNING} (GENBID_LOCAL_SUPPLIERS)`);
    return dropSkipped(fs.readdirSync(supDir).filter((f) => f.endsWith(".json")).map((f) => ({ id: f.slice(0, -5), data: JSON.parse(fs.readFileSync(path.join(supDir, f), "utf8")) })).filter((d) => d.data.status !== "incomplete"), skip.ids);
  };
  const [analysis, { hsmt, parts, text, notice }, suppliers] = await Promise.all([read("analysis", key), hsmtTextOf(key, read), local ? localSuppliers() : given ? given.map((data) => ({ data })) : readAll("supplier")]);
  fs.writeFileSync(path.join(dir, "hsmt.txt"), text, "utf8");
  const a = analysis?.result;
  const cap = multi ? multi.size.cap : capacity([reqData.bidName, a?.keyInfo?.generatorCapacity, hsmt?.capacity, ...(a?.technicalSpecs || []).filter((s) => /công suất|capacity|power/i.test(s.item || "")).map((s) => s.requirement)]);
  let all = suppliers.map((d) => d.data);
  const hints = hintsOf(text, extraOf(reqData), multi && { size: multi.size, sizes: multi.sizes });
  // Bản chuẩn cho 3 nhóm số động cơ (cờ GENBID_STD_ENGINE, MẶC ĐỊNH BẬT từ 07/12/2026, "0" = tắt; bước 5): chờ dấu phiên bản (tối đa 20 phút), không
  // dùng được thì đường cũ + câu ghi rõ vào kết quả lượt, KHÔNG dừng lượt (Khoa 30/11/2026). Tắt ("0"): std null, đường cũ.
  // io.stdRun: quyết định của cả gói (answer / find gọi stdRunOf MỘT lần rồi truyền cho mọi cỡ máy, mục 2); không có thì tự quyết
  // (lệnh prep tay; trong lượt bot vẫn dùng chung kết quả cổng đã nhớ). stdForRun không bỏ NCC nào (K4) nên `all` giữ nguyên.
  let std = null, stdNote = "";
  if (SE.stdEngineOn()) ({ std, note: stdNote } = io.stdRun || await stdOfRun(all, { local, io: io.std }));
  // Bản chuẩn BĐK cho `check` (việc C bước 2; cờ GENBID_STD_CTL, mặc định BẬT, "0" tắt): io.ctlRun = quyết định của cả gói (answer); không có
  // thì tự quyết khi cờ bật. Ghi ctl-std.json (lệnh check của agent + checkDir đọc); cờ tắt → không tệp, check y main.
  let ctlRun = null;
  if (SC.stdCtlOn()) ctlRun = io.ctlRun || await ctlOfRun(all, { local, io: io.ctl });
  writeCtlRun(dir, ctlRun);
  // Xuất xứ: "Tất cả" (the web's default) and a request from Sync follow the HSMT: the G7 / G20 it requires, else every
  // origin (Khoa, 2026-11-04). Trung Quốc, G7, G20 or Khác chosen on the web stays.
  const fromHsmt = reqData.from === "sync" || originOfReq(reqData.origin) === "all", asked = fromHsmt ? "all" : originOfReq(reqData.origin);
  // The whole text, the notice's webform chapters too (Codex R240): check reads the origin from the same hsmt.txt.
  // A tender of several sizes: the group of this run's size (originOfHsmt `sizing`, Khoa 13/12/2026).
  const sizing = multi ? { size: multi.size, sizes: multi.sizes } : null;
  const auto = fromHsmt ? originOfHsmt(text, sizing) : null;
  const sync = syncOfRun(text, sizing);
  // The genset make / model the HSMT names (named-genset.mjs): the analysis' lines checked against the HSMT, else the
  // HSMT's own rows. A tender of several sizes with a model each: the rows of those models are scored, not let past the
  // power band (the model of the other size would come in).
  const namedG = NG.namedGensetOf(text, { reqs: NG.specsAsReqs(a?.technicalSpecs) }) || NG.namedGensetOf(text);
  if (namedG) hints.named = { ...namedG, strict: !(multi && namedG.models.length > 1) };
  // `use`: NCC Gợi ý được dùng (bỏ incomplete, usableSuppliers). `all` (cả incomplete) chỉ còn cho suppliers.json: Tìm NCC liệt kê
  // mọi NCC trong hệ thống để không gợi ý lại NCC đã ẩn; check() tự lọc lại.
  const use = usableSuppliers(all);
  const origin = auto?.origin || asked, full = CAT.build(use), cn = cnSuppliers(use), partsOnly = partsOnlyOf(origin, text, sizing), brand = auto?.basis === "brand" && !partsOnly, grp = groupSuppliers(use, gensetOriginOf(origin, text, sizing), !!sync, partsOnly, brand);
  // Its sellers stay whatever the origin rule keeps (Khoa 2026-11-12: "chỉ NCC đặt tại Trung Quốc" never drops the named genset).
  if (grp && namedG) for (const id of NG.namedSuppliers(use, namedG)) grp.add(id);
  const cat = { ...full, engines: byOrigin(full.engines, origin, cn, grp) };
  // The figures of a model still come from every supplier's row or datasheet that names it (a Perkins 4006-23TAG3A is
  // the same engine in a Chinese table); only the rows offered as configurations are those of the group's suppliers.
  const facts = grp ? modelFacts({ ...full, engines: byOrigin(full.engines, origin, cn) }, use) : undefined;
  const offGroup = grp ? new Set(byOrigin(full.engines, origin, cn).flatMap((e) => (e.uses || []).map((u) => u.supplierId)).filter((id) => !grp.has(id))).size : 0;
  const blocked = blockedRows(use, await rowOkOf(readAll), local ? null : await rowFlagsOf(read));
  // Đầu phát theo datasheet hãng (dau-phat-hang B): what the HSMT asks of the alternator, from the analysis' lines here (check
  // reads it again from the agent's requirements), and the models of the makers' sheets that meet it.
  // Gói nhiều cỡ (soát #1362 L1): dòng công suất của Phân tích là của MỌI cỡ (IB2600592684: "Tổ 500kVA" và "Tổ 30kVA"), altNeedOf lấy số lớn
  // nhất → cỡ 30 kVA đòi đầu phát ≥ 500 kVA. Mức kVA của lượt nhiều cỡ chỉ lấy từ `cap` của cỡ đó.
  const altMakers = makerAltOn() ? makerAltsOf(use, altReqsOf(a?.technicalSpecs, multi), { cap, hsmtText: text }) : null;
  // Cấu hình ghép (cờ GENBID_COMPOSED, mặc định tắt): cần mức đầu phát HSMT (altMakers.need), định mức tờ hãng của mọi NCC (kiểm C).
  const compose = composedOn() && altMakers?.need ? { need: altMakers.need, makerList: altMakers.list || [], makerAt: makerAltsAt(use, altMakers.need), RT: sourceRatings(use), engineUses: new Map((full.engines || []).map((e) => [e.key, e.uses || []])), ctlNeed: ctlNeedOf(altReqsOf(a?.technicalSpecs, multi)), sync } : null;
  const { md, ctlMd, shown, top, ctlLookup, composed, altFill } = catalogMd(cat, cap, hints, { suppliers: use, origin, cn, focus: reqData.focus || null, sync, hsmtText: text, blocked, makerMd: altMakers?.md || "", ...(facts ? { facts } : {}), ...(std ? { std } : {}), ...(compose ? { compose } : {}) });
  fs.rmSync(path.join(dir, "composed.json"), { force: true });
  if (composed?.configs.length) fs.writeFileSync(path.join(dir, "composed.json"), JSON.stringify(composed.configs.map(({ composedWhy, ...c }) => c), null, 1), "utf8");
  // PR 3d: đầu phát ghép của lượt (check nhận đầu phát agent đặt cho dòng không ghi đầu phát chỉ khi có ở đây). Cờ tắt: không tệp.
  fs.rmSync(path.join(dir, "alt-fill.json"), { force: true });
  if (altFill?.cands.length) fs.writeFileSync(path.join(dir, "alt-fill.json"), JSON.stringify(altFill.cands.map(({ why, ...c }) => c), null, 1), "utf8");
  // What earlier runs searched on the internet and did not find, for the models of this run (web-memo.mjs, Khoa 2026-11-12).
  const runList = runModels(top), negMd = MEMO.negativesMd(MEMO.loadNeg(memoDir), runList, today, { origin, hsmtText: text });
  // catalog.md whole for the code and grep; parts under the Read limit for the agent (writeForRead, read-order.json).
  const catFiles = writeForRead(dir, "catalog.md", md + (negMd ? "\n\n" + negMd : "") + "\n\n" + suppliersMd(all.filter((s) => shown.has(s.id))));
  const lookFiles = ctlLookup ? writeForRead(dir, "ctl-lookup.md", ctlLookup) : [];
  fs.writeFileSync(path.join(dir, "models.json"), JSON.stringify(runList), "utf8");
  // Số của NCC khác trong bản chuẩn cho bước chấm (cham-so-ncc-khac, Khoa 07/12/2026): chỉ khi lượt dùng bản chuẩn (cờ BẬT, cổng
  // thông); mọi động cơ của danh mục lượt (agent có thể chọn động cơ ngoài top). checkDir chép phần của các cấu hình vào kết quả.
  const stdOther = SE.otherOf(std);
  if (stdOther) {
    const o = {};
    for (const e of cat.engines || []) if (stdOther.has(e.key)) o[e.key] = stdOther.get(e.key);
    fs.writeFileSync(path.join(dir, "std-other.json"), JSON.stringify(o), "utf8");
  }
  if (ctlMd) fs.writeFileSync(path.join(dir, "controllers.md"), ctlMd, "utf8");
  // Lets the agent run `check --dir .` itself, offline, instead of reading this script to check by hand.
  fs.writeFileSync(path.join(dir, "suppliers.json"), JSON.stringify(all), "utf8");
  // What of the HSMT text may be missing (hsmtGaps): a section of input.md and, after the run, the result's notes.
  const gaps = hsmtGaps({ hsmt, parts, notice, text });
  // cap: the size of this run, for check to hold an internet configuration to the power band (Khoa 18/11/2026, điều 2).
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ origin, ...(cap ? { cap } : {}), ...(auto && GROUP_ORIGIN.has(origin) ? { basis: brand ? "brand" : "origin" } : {}), ...(multi ? { sized: true, sizing } : {}), ...(gaps.length ? { hsmtGaps: gaps.map((g) => g.why) } : {}), ...(std ? { std: true } : {}), ...(stdNote ? { stdNote } : {}), ...(ctlRun?.std ? { ctlStd: true } : {}), ...(ctlRun?.note ? { ctlNote: ctlRun.note } : {}) }), "utf8");
  // The analysis' technical lines, for check to list the ones no requirement covers (uncoveredSpecs).
  fs.writeFileSync(path.join(dir, "specs.json"), JSON.stringify((a?.technicalSpecs || []).map(({ item, requirement }) => ({ item, requirement }))), "utf8");
  // The requirements read last time, when the HSMT and Yêu cầu khác are the same (Khoa, 2026-11-02): Gợi ý lại only
  // matches the configurations again. Each quote is checked again by check.
  // R239 (Khoa 09/12/2026 chọn b): băm tệp HSMT + chương webform + danh mục hàng của thông báo (`reqHashTextOf`), KHÔNG băm `notice.info`.
  const reqHash = reqHashOf(reqHashTextOf(parts, notice), extraOf(reqData)), prevReq = reqData.prevResult;
  const reuse = prevReq?.reqHash === reqHash && prevReq.requirements?.length && prevReq.requirements.every((r) => r.level && r.part && r.code && !r.unverified);
  if (reuse)fs.writeFileSync(path.join(dir, "requirements.json"), JSON.stringify(prevReq.requirements.filter((r) => !r.byCode).map(({ code, item, requirement, quote, from, part, level, parts }) => ({ code, item, requirement, quote, ...(from ? { from } : {}), part, level, ...(parts ? { parts: parts.map((p) => ({ item: p.item })) } : {}) })), null, 1), "utf8");
  const inputFiles = writeForRead(dir, "input.md", [
    `# Gói thầu ${key}`, reqData.bidName ? `Tên gói: ${reqData.bidName}` : "", cap ? `Công suất đọc được: ${cap.value} ${cap.unit} (chỉ để lọc danh mục; yêu cầu thật lấy từ HSMT)` : "Chưa đọc được công suất từ tên gói / phân tích.",
    ...(multi?.only ? ["", `## Gói có nhiều cỡ máy: ${multi.sizes.map(sizeText).join("; ")}`, `Lượt Tìm NCC này CHỈ tìm cho máy ${sizeText(multi.size)}.`]
    : multi?.find ? ["", `## Gói có nhiều cỡ máy: ${multi.sizes.map(sizeText).join("; ")}`, `Tìm nhà cung cấp cho mọi cỡ máy này (danh mục trong catalog.md chỉ xếp cho máy ${multi.size.label}).`]
    : multi ? ["", `## Gói có nhiều cỡ máy: ${multi.sizes.map(sizeText).join("; ")}`,
      `Lượt này CHỈ gợi ý cấu hình cho máy ${sizeText(multi.size)} (code đọc từ: "${multi.size.quote}"); các cỡ khác có lượt riêng. Chỉ ghi các yêu cầu của HSMT áp dụng cho máy này hoặc chung cho mọi máy của gói; bỏ yêu cầu chỉ dành cho máy cỡ khác (công suất, tiêu hao nhiên liệu, dung tích, kích thước... của máy khác).`,
      ...(multi.size.part ? [`Gói có nhiều phần cùng cỡ máy mà mỗi phần đòi khác nhau: lượt này CHỈ cho ${multi.size.partName}; chỉ ghi yêu cầu của các dòng ${multi.size.partName} và các dòng chung, KHÔNG lấy yêu cầu của phần khác (xuất xứ, đồng bộ thương hiệu, nhiên liệu...).`] : [])] : []),
    `Lệnh lưu trang web: node "${SCRIPT}" save --dir . --url "<url>"`,
    `Lệnh kiểm tra result.json: node "${SCRIPT}" check --dir .`,
    // newCatalog.json (step 4) checked the way the bot will add it (2026-11-17: a `names` list made Kubota fail verify.mjs
    // and its J112 configuration was dropped after the summary had counted it).
    `Lệnh kiểm tra newCatalog.json (khi có): node "${SCRIPT}" find-check --dir .`, "",
    reuse ? "## Yêu cầu đã đọc lần trước: requirements.json (HSMT và Yêu cầu khác không đổi) — dùng nguyên danh sách đó, bỏ qua bước 1." : "", "",
    // The requirement codes (Khoa, 2026-11-06): every requirement names one; the code fixes its item, part and level.
    "## Mã yêu cầu (bắt buộc: mỗi requirement có `code` từ bảng này; code quyết định `item`, `part`, `level`; không có mã nào hợp thì `other` với item tự đặt)", codesMd(), "",
    `## Xuất xứ động cơ: ${ORIGIN[origin]}`, auto ? `(Bot tự chọn vì HSMT ghi: "${auto.quote}")` : "",
    origin === "cn" ? `Gợi ý động cơ mà nguồn ghi rõ là hãng Trung Quốc (Weichai, Yuchai, SDEC...), ghi "make" của động cơ; động cơ nguồn không ghi hãng thì không gợi ý. Cấu hình động cơ hãng Trung Quốc đứng trước cấu hình động cơ hãng nước khác (Khoa, 2026-11-03). Động cơ hãng nước khác (${[...CAT.FOREIGN_ENGINE].join(", ")}, kể cả loại sản xuất theo giấy phép như Dongfeng Cummins, Chongqing Cummins) chỉ được gợi ý khi có nhà cung cấp đặt tại Trung Quốc (quốc gia CN trong catalog.md) chào động cơ đó trong bảng của mình; khi đó "suppliers" chỉ ghi các nhà cung cấp ở Trung Quốc đó. Khi tìm trên internet cũng vậy: hãng nước ngoài chỉ được tính khi trang của một nhà cung cấp ở Trung Quốc chào nó.`
    : GROUP_ORIGIN.has(origin) ? `Chỉ gợi ý động cơ của hãng thuộc một nước ${GROUP_NAME[origin]} (${CAT.COUNTRY_GROUP[origin].join(", ")}; hãng nước ngoài: ${Object.entries(CAT.ENGINE_COUNTRY).filter(([n, c]) => !CAT.NO_GROUP.has(n) && CAT.COUNTRY_GROUP[origin].includes(c)).map(([n, c]) => `${n} ${c}`).join(", ")}), kể cả khi tìm trên internet; ghi "make" của động cơ. Không gợi ý động cơ của hãng Trung Quốc (Weichai, Yuchai, SDEC...), kể cả loại sản xuất theo giấy phép. Không gợi ý động cơ Deutz (Khoa, 2026-11-11: không tính là G7 / G20 / EU). Động cơ nguồn không ghi hãng thì không gợi ý.\n`
      + (partsOnly ? `Nhà cung cấp (Khoa, 2026-11-10): HSMT chỉ đòi động cơ / đầu phát / bộ điều khiển của hãng ${GROUP_NAME[origin]}, KHÔNG đòi cả tổ máy xuất xứ ${GROUP_NAME[origin]}. Vì vậy gợi ý nhà cung cấp ĐẶT TẠI TRUNG QUỐC (quốc gia CN trong catalog.md) chào tổ máy lắp động cơ hãng ${GROUP_NAME[origin]} (Cummins, Perkins, MTU, Volvo Penta, Mitsubishi...), đầu phát hãng ${GROUP_NAME[origin]} (Stamford, Leroy-Somer, Mecc Alte, Marelli...) và bộ điều khiển hãng ${GROUP_NAME[origin]} (Deep Sea, ComAp...) theo đúng bộ phận nào HSMT đòi; đầu phát / bộ điều khiển hãng Trung Quốc (SmartGen, Nianfeng...) ở bộ phận HSMT đòi ${GROUP_NAME[origin]} là Không đạt.${grp ? ` Code đã bỏ dòng của ${offGroup} nhà cung cấp ngoài Trung Quốc khỏi catalog.md và sẽ bỏ họ khỏi kết quả; khi tìm trên internet (bước 4) cũng chỉ lấy nhà cung cấp / nhà máy tổ máy ở Trung Quốc, ghi \`country\` "CN".` : ""}`
      : `Nhà cung cấp (Khoa, 2026-11-10): chỉ gợi ý nhà cung cấp / hãng tổ máy ĐẶT TẠI một nước ${GROUP_NAME[origin]} (quốc gia ${CAT.COUNTRY_GROUP[origin].join(", ")} trong catalog.md). Nhà lắp ráp ở Trung Quốc hay nước khác ngoài nhóm KHÔNG được gợi ý, kể cả khi chào động cơ Cummins / Perkins / đầu phát Stamford / bộ điều khiển Deep Sea: code đã bỏ dòng của ${offGroup} nhà cung cấp như vậy khỏi catalog.md và sẽ bỏ họ (cùng cấu hình lấy từ dòng bảng của họ) khỏi kết quả. Khi tìm trên internet (bước 4) cũng chỉ lấy tổ máy của hãng đặt tại các nước này (Cummins, Caterpillar, FG Wilson, Kohler / SDMO, MTU, Mitsubishi, Denyo, Pramac, Visa${origin.endsWith("eu") ? ", Himoinsa, Volvo Penta, Scania" : ""}...), ghi đúng \`country\` của họ trong newCatalog.json; không lấy trang của nhà lắp ráp Trung Quốc. catalog.md có ít hoặc không có ứng viên nào đáp ứng thì làm bước 4.`
        + (brand ? `
HSMT đòi THƯƠNG HIỆU ${GROUP_NAME[origin]}, không nói nơi sản xuất (Khoa, 2026-11-11): code giữ thêm nhà máy tổ máy CỦA CHÍNH HÃNG ${GROUP_NAME[origin]} đặt ngoài nhóm (hồ sơ có liên kết relatedIds tới hãng, ví dụ nhà máy Caterpillar / FG Wilson ở Thiên Tân); nhà lắp ráp Trung Quốc mang tên hãng ngoại vẫn bị bỏ. Khi tìm trên internet, tổ máy chính hãng sản xuất ở nước khác cũng được tính.` : ""))
    : origin === "other" ? `Chỉ gợi ý động cơ của hãng ngoài Trung Quốc (${[...CAT.FOREIGN_ENGINE].join(", ")}), kể cả khi tìm trên internet; ghi "make" của động cơ. Không gợi ý động cơ của hãng Trung Quốc (Weichai, Yuchai, SDEC...).`
    : "Không giới hạn xuất xứ động cơ (HSMT không đòi G7 / G20). Gợi ý cả cấu hình động cơ hãng Trung Quốc (Weichai, Yuchai, SDEC...) lẫn động cơ hãng nước khác; cấu hình động cơ hãng Trung Quốc đáp ứng HSMT tốt hơn hoặc ngang cấu hình động cơ hãng nước khác thì xếp trước (Khoa, 2026-11-05). Code xếp lại theo kết quả kiểm tra."
      + (grp ? `\nNhà cung cấp (Khoa, 2026-11-10): HSMT không đòi G7 / G20 nên chỉ gợi ý nhà cung cấp ĐẶT TẠI TRUNG QUỐC (quốc gia CN trong catalog.md) có động cơ, đầu phát, bộ điều khiển phù hợp với HSMT; các bộ phận đó có thể là hãng Trung Quốc hoặc hãng nước khác (Cummins, Perkins, Stamford, Leroy-Somer, Deep Sea, ComAp, SmartGen...) do nhà cung cấp Trung Quốc chào. Code đã bỏ dòng của ${offGroup} nhà cung cấp ngoài Trung Quốc khỏi catalog.md và sẽ bỏ họ (cùng cấu hình lấy từ dòng bảng của họ) khỏi kết quả. Khi tìm trên internet (bước 4) cũng chỉ lấy nhà cung cấp / nhà máy tổ máy ở Trung Quốc, ghi \`country\` "CN" trong newCatalog.json.` : ""), "",
    // Đồng bộ thương hiệu (Khoa, 2026-11-06): read by code, checked by code from the makes of each configuration.
    ...(sync ? [`## Đồng bộ thương hiệu: HSMT đòi ${syncText(sync).replace(/^Ít nhất/, "ít nhất")}`,
      `HSMT ghi: "${sync.text}"`,
      ...(sync.of === "parts" ? ["Câu này chỉ đòi các bộ phận cùng hãng VỚI NHAU, không đòi hãng tổ máy (Khoa 13/12/2026): cấu hình của xưởng lắp ráp, kể cả xưởng Trung Quốc, có các bộ phận đó cùng một hãng là ĐẠT; không cần tổ máy chính hãng."] : []),
      `Code tự ghi yêu cầu "${SYNC_ITEM}" và kiểm tra nó cho từng cấu hình theo hãng của động cơ, đầu phát, bộ điều khiển và hãng tổ máy (đừng tự viết check này). Ghi "make" của từng bộ phận khi nguồn ghi. Cấu hình lắp ráp từ động cơ, đầu phát, bộ điều khiển của các hãng khác nhau (vd. động cơ Cummins + đầu phát Nianfeng/Stamford + SmartGen do một xưởng Trung Quốc lắp) là KHÔNG ĐẠT. Ưu tiên tổ máy của chính hãng làm ra cả động cơ và đầu phát / bộ điều khiển (Cummins: động cơ Cummins + đầu phát Stamford/Cummins + PowerCommand; Caterpillar/Perkins/FG Wilson/Olympian; Kohler/SDMO; MTU; Mitsubishi; Denyo...). Khi catalog.md không có cấu hình nào đạt yêu cầu này thì làm bước 4 (tìm trên internet) để tìm một tổ máy chính hãng đạt.`, ""] : []),
    // Tổ máy HSMT nêu đích danh (Khoa 2026-11-12, named-genset.mjs): the named model first, the others equivalents.
    ...(namedG ? [`## Tổ máy HSMT nêu đích danh: ${[namedG.makeRaw || namedG.make, namedG.models.join(" / ")].filter(Boolean).join(" ")}${namedG.makeRaw && namedG.make && namedG.makeRaw !== namedG.make ? ` (hãng ${namedG.make})` : ""}`,
      [namedG.quoteMake && `HSMT ghi: "${namedG.quoteMake}"`, namedG.quoteModel && namedG.quoteModel !== namedG.quoteMake && `"${namedG.quoteModel}"`].filter(Boolean).join(", "),
      `- Dòng catalog.md có lý do "tổ máy đúng model HSMT nêu đích danh" (hoặc "tổ máy hãng … HSMT nêu") là cấu hình phải gợi ý trước tiên; ghi \`genset.model\` / \`genset.make\` đúng như nguồn ghi.`,
      `- catalog.md không có model đó: làm bước 4 cho RIÊNG model này trước: tra trang của chính thương hiệu (trang hãng, hoặc đơn vị được cấp phép thương hiệu — tính là nguồn hãng, tier A/B), lưu trang, ghi \`src.tier\` của nguồn internet. Quy tắc "chỉ nhà cung cấp đặt tại Trung Quốc" KHÔNG áp cho riêng dòng model này; xuất xứ vẫn kiểm theo yêu cầu xuất xứ của HSMT (nguồn không ghi thì để chưa rõ, code chuyển thành cần chứng từ).`,
      NG.sellerAllowed() ? `- Không có trang hãng / đơn vị cấp phép: được dùng tạm trang bên bán cho riêng model này (\`src.tier\` "C"); code gắn "chưa xác minh", mọi mục tối đa chưa rõ, không đưa vào danh mục.`
        : `- Trang bên bán (đại lý, sàn) KHÔNG được dùng làm nguồn cho model này; không có trang hãng thì khai \`searched\` (\`what: "source"\`) và để code ghi "chưa có nguồn thông số".`,
      `- Cấu hình hãng / model khác vẫn gợi ý như thường (hàng tương đương; code gắn nhãn và cảnh báo khi HSMT không cho tương đương). Không trả \`configs: []\` chỉ vì không tìm được hãng / model HSMT nêu.`, ""] : []),
    // Đặc thù hãng động cơ (Khoa 18/11/2026, engine-traits.mjs): read by code, the same rules check applies.
    ...(hints.trait?.engineMake ? [`## Đặc thù hãng động cơ: HSMT ghi ${[...new Set(hints.trait.engineTerms.map((x) => x.term))].join(", ")} ở yêu cầu động cơ, là công nghệ riêng của ${hints.trait.engineMake}`,
      `HSMT ghi: "${hints.trait.engineTerms[0].line}"`,
      `- CHỈ gợi ý động cơ hãng ${hints.trait.engineMake} (ghi "make" của động cơ đúng như nguồn ghi). Cấu hình động cơ hãng khác hoặc chưa rõ hãng bị code bỏ. Được gợi ý quá 2 cấu hình của hãng ${hints.trait.engineMake} (code không áp trần mỗi hãng cho hãng này).`,
      `- catalog.md không đủ cấu hình hãng ${hints.trait.engineMake}: làm bước 4, chỉ tìm tổ máy động cơ ${hints.trait.engineMake}.`, ""] : []),
    ...(hints.trait?.controllers?.length ? [`## Bộ điều khiển HSMT nêu đích danh: ${hints.trait.controllers.map((x) => `${x.term} (${x.makeName})`).join(", ")}`,
      ...hints.trait.controllers.map((x) => `HSMT ghi: "${x.line}"`),
      `- Ưu tiên cấu hình có đúng bộ điều khiển đó (dòng catalog.md có lý do "có bộ điều khiển … HSMT nêu"). Code tự ghi yêu cầu "Bộ điều khiển … (HSMT nêu đích danh)" và tự kiểm tra cho từng cấu hình (đừng tự viết check này): bộ điều khiển khác là KHÔNG ĐẠT ở bộ điều khiển nên cấu hình bị BỎ khỏi danh sách (Khoa 13/12/2026); HSMT ghi "… hoặc tương đương" cạnh từ đó thì bộ điều khiển khác là chưa rõ (NCC chứng minh tương đương). Từ này KHÔNG giới hạn hãng động cơ.`, ""] : []),
    // Yêu cầu khác (Khoa, 2026-11-01): typed on the web next to Gợi ý / Tìm NCC, checked like the HSMT's requirements.
    ...(extraOf(reqData) ? ["## Yêu cầu khác (người dùng nhập trên web, bắt buộc kiểm tra như yêu cầu của HSMT)", extraOf(reqData), ""] : []),
    "## Thông số kỹ thuật theo phân tích (chỉ để định hướng, trích dẫn phải lấy từ hsmt.txt)",
    ...(a?.technicalSpecs || []).map((s) => `- ${s.item}: ${s.requirement}${s.reference ? ` (${s.reference})` : ""}`), "",
    ...(gaps.length ? ["## Văn bản HSMT có thể thiếu (code dò; kết quả sẽ mang ghi chú này)", ...gaps.map((g) => `- ${g.why}${g.lines?.length ? `. Các dòng đó trong hsmt.txt: ${g.lines.join(", ")} — đọc bằng sed -n từng đoạn quanh các dòng này; yêu cầu nào của máy phát ở đó cũng phải vào requirements.` : "."}`), ""] : []),
    "## Phần kỹ thuật của HSMT", technicalPart(text),
  ].filter((l) => l !== null).join("\n"));
  // What the agent reads, in order, each file whole (agentInput): no file over the Read limit, none read twice.
  fs.writeFileSync(path.join(dir, "read-order.json"), JSON.stringify([...inputFiles, ...catFiles, ...lookFiles]), "utf8");
  // Cấu hình ghép (cờ GENBID_COMPOSED): lời dặn chỉ có khi lượt có cấu hình ghép (soát #1362 L3: cờ tắt thì prompt.md y main).
  fs.writeFileSync(path.join(dir, "prompt.md"), fs.readFileSync(path.join(ROOT, "config-prompt.md"), "utf8") + (composed?.configs.length ? COMPOSED_PROMPT : "") + (altFill?.cands.length ? ALT_FILL_PROMPT : "") + formulasMd(), "utf8");
  return { cap, size: multi?.size || null, origin, makerAlts: altMakers?.list.map((m) => m.model) || [], originAuto: auto ? { from: asked, origin: auto.origin, quote: auto.quote, ...(GROUP_ORIGIN.has(auto.origin) && !partsOnly ? { basis: brand ? "brand" : "origin" } : {}) } : null, reqHash, reused: !!reuse, candidates: top.length, engines: cat.engines.length, alternators: cat.alternators.length };
}

// How to fix what check printed (2026-11-12, token-do.md: runs went 2–5 rounds through "số 11.05", "câu trích nguồn"...,
// rebuilding their script after each). Printed once by `check --dir .`, after the list; only words, check is unchanged.
const FIX = [
  [/: số [\d.]+/, "số trong `offered` không có trong `sourceQuote` (với factSrc: trong số liệu của dòng đó), cũng không phải đầu vào / kết quả của `conversions`: chỉ ghi trong offered các số có trong câu trích, hoặc thêm phép quy đổi (web/conversions.js); bên dưới có các số của từng câu trích."],
  [/số công suất không phải cột/, "check công suất Prime / Standby phải ghi số của đúng cột đó trong dòng bảng (tiêu đề cột ở mục \"Tiêu đề bảng\"); không phân biệt được cột thì để unclear."],
  [/câu trích nguồn(?!.*thiếu)/, "`sourceQuote` không có nguyên văn trong nguồn của bộ phận đó (dòng bảng + tiêu đề bảng, trang đã lưu, hoặc dòng factSrc): chép đúng từng ký tự (kể cả `|` và khoảng trắng) từ catalog.md / controllers.md / web/N.txt."],
  [/thiếu câu trích nguồn/, "met / not_met phải có `sourceQuote`; không có thì để unclear."],
  [/câu trích HSMT|Câu trích yêu cầu không có trong HSMT/, "`hsmtQuote` / `quote` phải chép nguyên văn một đoạn của hsmt.txt (thử bằng grep -F)."],
  [/factSrc không phải dòng ghi thông số/, "`factSrc` phải là { supplierId, n, line } của một dòng ở \"Thông số theo model\" (hoặc ctl-lookup.md / controllers.md với bộ điều khiển) của ĐÚNG model của cấu hình, chép nguyên dòng."],
  [/không tìm thấy nguồn/, "`src` của bộ phận phải là một dòng của catalog.md (catalog), một dòng bộ điều khiển (controller) hay trang đã lưu (internet); bộ phận nguồn không ghi thì để null, đừng để object rỗng."],
  [/model .* không có trong nguồn/, "`model` phải viết như dòng nguồn của bộ phận đó ghi."],
  [/hãng .* không ghi trong nguồn/, "`make` chỉ ghi khi nguồn ghi (catalog.md cho biết hãng lấy từ đâu); không thì để trống."],
  [/câu trích web không có trong trang đã lưu/, "`src.quote` phải chép từ đúng tệp web/N.txt đã lưu bằng lệnh save."],
];
export function fixNotes(problems = [], result = {}) {
  const kinds = FIX.filter(([re]) => problems.some((p) => re.test(p)));
  if (!kinds.length) return "";
  const out = ["", `CÁCH SỬA — ${kinds.length} loại lỗi ở trên (sửa hết một lượt rồi chạy lại check một lần):`, ...kinds.map(([, how]) => `- ${how}`)];
  // The numbers each quote of a "số …" problem has, so the fix is read here and not searched for.
  const nums = [];
  for (const p of problems) {
    const m = p.match(/^#(\d+) (.+?): .*\bsố [\d.]+/);
    if (!m) continue;
    const c = (result.configs || []).find((c) => c.rank === Number(m[1]));
    const x = (c?.checks || []).find((x) => x.item === m[2]) || (c?.checks || []).flatMap((x) => (x.parts || []).map((q) => ({ ...q, item: `${x.item}: ${q.item}` }))).find((x) => x.item === m[2]);
    if (x?.sourceQuote) nums.push(`- #${m[1]} ${m[2]}: câu trích ${JSON.stringify(String(x.sourceQuote).slice(0, 160))} có các số ${JSON.stringify([...new Set(numbersLoose(x.sourceQuote))])}; offered: ${JSON.stringify(x.offered ?? "")}`);
  }
  return [...out, ...(nums.length ? ["Số trong từng câu trích:", ...nums] : [])].join("\n");
}

// ---------- save (agent: internet sources) ----------
// A table in a PDF (a line-up: model | kWm | kWe | kVA ...) keeps each model and its figures on one line with xpdf's
// pdftotext -table; -layout (poppler has no -table) can shift a row's figures onto the line of another model, so a
// row copied from it names the wrong figures (FPT Unregulated Line-up, 2026-11-10).
// exec: execFileSync (tests pass a fake pdftotext).
export function pdfToText(file, exec = execFileSync) {
  const run = (mode) => exec("pdftotext", [mode, "-enc", "UTF-8", file, "-"], { maxBuffer: 64 << 20, stdio: ["ignore", "pipe", "ignore"] }).toString("utf8");
  try { return run("-table"); } catch { return run("-layout"); }
}
// A public page this PC cannot read (HTTP 401 / 403 / 429 / 5xx, network error, a JavaScript page with almost no text)
// is read again through Firecrawl when its key is there (firecrawl.mjs; Khoa 2026-11-17: "dự phòng khi bị chặn"); the
// saved file then says "Via: firecrawl". io: tests pass fetch / firecrawl fakes.
export async function save(dir, url, io = {}) {
  const { fetchImpl = fetch, fc = FC } = io;
  const webDir = path.join(dir, "web"); fs.mkdirSync(webDir, { recursive: true });
  // R241: số tệp = số lớn nhất đã có + 1 (không đếm tệp: khe trống / lệnh save song song đè trang); ghi cờ "wx", trùng thì lấy số kế.
  const nextN = () => Math.max(0, ...fs.readdirSync(webDir).map((f) => /^(\d+)\.txt$/.exec(f)).filter(Boolean).map((m) => Number(m[1]))) + 1;
  let n = nextN();
  let text = null, final = url, status = null, error = "", tooBig = false;
  try {
    const r = await fetchImpl(url, { headers: { "User-Agent": UA, "Accept-Language": "en,zh-CN;q=0.8,vi;q=0.7" }, redirect: "follow", signal: AbortSignal.timeout(60000) });
    status = r.status;
    if (r.ok) {
      // R242: đọc có giới hạn WEB_MAX_BYTES (như savePages), không arrayBuffer() hết trang.
      const big = Number(r.headers?.get?.("content-length") || 0) > WEB_MAX_BYTES;
      let buf = null;
      if (big) tooBig = true;
      else if (r.body && typeof r.body.getReader === "function") {
        const chunks = []; let got = 0;
        for (const reader = r.body.getReader(); ;) {
          const { done, value } = await reader.read();
          if (done) break;
          got += value.length; chunks.push(Buffer.from(value));
          if (got > WEB_MAX_BYTES) { tooBig = true; await reader.cancel().catch(() => {}); break; }
        }
        if (!tooBig) buf = Buffer.concat(chunks);
      } else { buf = Buffer.from(await r.arrayBuffer()); if (buf.length > WEB_MAX_BYTES) tooBig = true; }
      if (tooBig) throw new Error(`trang quá lớn (> ${WEB_MAX_BYTES} byte)`);
      const type = r.headers.get("content-type") || "";
      final = r.url || url;
      if (type.includes("pdf") || /\.pdf($|\?)/i.test(url)) {
        const tmp = path.join(webDir, `.save-${process.pid}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.pdf`); fs.writeFileSync(tmp, buf);
        try { text = pdfToText(tmp); } finally { fs.unlinkSync(tmp); }
      } else {
        const head = buf.subarray(0, 4000).toString("latin1");
        const cs = (type.match(/charset=([\w-]+)/i) || head.match(/charset=["']?([\w-]+)/i) || [, "utf-8"])[1].toLowerCase();
        let html; try { html = new TextDecoder(cs === "gb2312" || cs === "gbk" ? "gb18030" : cs).decode(buf); } catch { html = buf.toString("utf8"); }
        text = htmlToText(html);
      }
    }
  } catch (e) { error = String(e?.cause?.code || e?.message || e); }
  if (tooBig) throw new Error(error);
  let via = "";
  if (fc.hasKey() && fc.shouldRetry({ status, error, textLength: text == null ? null : text.trim().length })) {
    try { const f = await fc.scrape(url); text = f.markdown; final = f.url; via = "Via: firecrawl\n"; }
    catch (e) { if (text == null) throw new Error(`${status ? `HTTP ${status}` : error}; ${e.message}`); }
  }
  if (text == null) throw new Error(status ? `HTTP ${status}` : error || "không tải được");
  const body = `URL: ${final}\nAccessed: ${new Date().toISOString().slice(0, 10)}\n${via}\n${text}\n`;
  for (let tries = 0; ; tries++) {
    // Số có thể đã bị lệnh save khác lấy trong lúc chờ mạng: tính lại số lớn nhất + 1 rồi ghi với cờ "wx".
    if (tries) n = nextN();
    try { fs.writeFileSync(path.join(webDir, `${n}.txt`), body, { encoding: "utf8", flag: "wx" }); break; }
    catch (e) { if (e?.code !== "EEXIST" || tries >= 50) throw e; n = Math.max(n, nextN()); }
  }
  return `web/${n}.txt`;
}

// What an "unclear" check is about, to find the line of its sources that may answer it (check's hints): the figure
// keys of web/catalog.js SPEC an engine / alternator / genset requirement points at, and the English words of a
// controller datasheet for a function the HSMT names in Vietnamese.
const ITEM_KEYS = [
  [/điều tốc|governor/i, ["gov"]], [/cách điện|insulation/i, ["insul"]], [/\bIP\s?\d|cấp bảo vệ|protection class/i, ["ip"]],
  [/t[ỉỷ] số nén|compression/i, ["compr"]], [/khởi động|starting/i, ["start"]], [/kiểu động cơ|tăng áp|nạp khí|turbo|aspirat/i, ["asp", "engType"]],
  // Not the coolant's, oil's or tank's volume, nor the oil filter (2026-11-04 agent runs: such hints were noise).
  [/dung tích(?!\s*(?:của\s*)?(?:nước|chất làm mát|làm mát|nhớt|dầu|nhiên liệu|bình|thùng|két|bồn))|displacement/i, ["disp", "bore"]], [/đường kính|hành trình|\bbore\b|stroke/i, ["bore"]], [/^(?!.*(?:đường kính|hành trình|\bbore\b|stroke)).*(?:xi ?lanh|xy ?lanh|cylinder)/i, ["cyl"]], [/(tiêu chuẩn|mức|cấp) khí thải|emission|\b(euro|tier|stage)\b/i, ["emission"]],
  [/làm mát|cooling/i, ["cooling"]], [/^(?!.*\blọc\b).*(?:dầu bôi trơn|nhớt|lubricat)/i, ["oil"]], [/sóng hài|THD|harmonic/i, ["thd"]],
  [/(ổn định|biến thiên|điều chỉnh|dao động) điện áp|voltage regulation/i, ["vreg"]], [/AVR/i, ["vreg"]], [/kích từ|excit/i, ["excit"]],
  [/hiệu suất|efficiency/i, ["eff"]], [/ti[êe]u (hao|th[ụu])[^\n]{0,40}75\s*%|75\s*%[^\n]{0,30}ti[êe]u (hao|th[ụu])/i, ["fuel75"]], [/ti[êe]u (hao|th[ụu])[^\n]{0,40}50\s*%|50\s*%[^\n]{0,30}ti[êe]u (hao|th[ụu])/i, ["fuel50"]],
  [/tiêu hao nhiên liệu|tiêu thụ nhiên liệu|fuel consumption/i, ["fuel"]], [/độ ồn|noise/i, ["noise"]],
  [/kích thước|dimension/i, ["dims"]], [/khối lượng|trọng lượng|weight/i, ["weight"]], [/bồn dầu|bình (nhiên liệu|dầu)|fuel tank/i, ["tank"]],
  [/(ổn định|biến thiên|dao động) tần số|frequency regulation/i, ["freg"]], [/hệ số công suất|cos\s?[φϕø]/i, ["pf"]],
  [/tốc độ|vòng quay|rpm/i, ["speed"]], [/dòng điện/i, ["current"]],
];
const CTL_WORDS = [
  [/quá áp|điện áp cao/i, /over\s?-?voltage|high voltage/i], [/thấp áp|điện áp thấp|sụt áp/i, /under\s?-?voltage|low voltage/i],
  [/tần số (cao|thấp)|quá tần|thấp tần/i, /(over|under)\s?-?frequency|(high|low) frequency/i], [/quá tải|quá dòng/i, /overload|over\s?-?current|over\s?-?power/i],
  // comap-tach-doi (manual-comap.md "Bộ đọc chưa nhận" mục 3): chữ ComAp "Ishort" / "short current", "water temp", "history", "run hours",
  // "Charging alternator" viết tắt "Chrg…", "3 ph Gen current", "RS 485" có cách, màn hình "monochromatic" / "TFT", chế độ "OFF-MAN-AUT".
  [/ngắn mạch/i, /short\s?-?circuit|\bIshort\b|short\s?-?current/i], [/áp (suất|lực) (dầu|nhớt)/i, /oil pressure/i], [/nhiệt độ (nước|làm mát|động cơ)/i, /coolant temp|engine temp|high temp|water temp/i],
  [/quá tốc|vượt tốc/i, /over\s?-?speed/i], [/thấp tốc|dưới tốc/i, /under\s?-?speed/i], [/khởi động (không|thất bại)|lỗi khởi động/i, /fail(ed|ure)? to start|start fail/i],
  [/dừng khẩn/i, /emergency stop/i], [/ắc ?quy|accu|bình điện/i, /battery (voltage|under|over|low|high)|plant supply|(low|high) battery/i], [/sạc/i, /charg(e|ing)\s*(alternator\s*)?(fail|alarm|warning|fault)|D\+\s*(fail|fault)|\bchrg\w*/i],
  [/nhật ký|lịch sử|event log|sự kiện/i, /event log|events|\bhistory\s+logs?\b|\bevent[\s-]*(?:based|driven)\b[^.]{0,40}\bhistory\b|\bhistory\b[^.]{0,30}\brecords\b/i], [/giờ (chạy|máy|vận hành)|đếm giờ/i, /engine hours|hours run|running hours|run time|hour meter|\brun\s?-?hours?\b/i],
  [/hệ số công suất|\bPF\b|cos/i, /power factor|\bpf\b/i], [/công suất|\bkW\b|\bkVA\b/i, /\bkW\b|\bkVA\b|\bkvar\b/i],
  [/điện áp/i, /voltage (measurement|range|sensing)|(generator|mains|bus|phase).{0,20}voltage|\bVs?(L-?L|L-?N|ph-?ph|ph-?n)\b/i], [/dòng điện/i, /current (measurement|sensing|range)|\bCT\b|(generator|phase|load).{0,15}current|\b(?:3\s?-?ph|gen)\b.{0,15}current/i], [/tần số|\bHz\b/i, /frequency/i],
  [/RS-?485/i, /RS[\s-]?485/i], [/RS-?232/i, /RS[\s-]?232/i], [/modbus/i, /modbus/i], [/USB/i, /USB/i], [/ethernet|TCP|mạng LAN/i, /ethernet|TCP/i],
  [/CAN|J1939|ECU/i, /J1939|CAN/i], [/GSM|SMS|GPRS/i, /GSM|SMS|GPRS/i], [/SNMP/i, /SNMP/i],
  // BMS (bdk-mo-dun PR 3, Khoa Q3 20/11/2026): a line that says BMS, or the protocols a BMS reads it by (NCC to confirm).
  [/\bBMS\b|building management|quản lý tòa nhà/i, /\bBMS\b|building management|modbus|bacnet|snmp/i],
  [/AMF|mất (điện )?lưới|ATS/i, /AMF|mains (\(utility\) )?fail|automatic mains/i], [/tự (động )?khởi động|auto start|(khởi động|start|dừng|stop) từ xa/i, /auto start|remote start/i],
  [/mật khẩu|password|PIN/i, /password|PIN\b|security/i], [/LCD|màn hình/i, /\bLCD\b|graphic display|display (size|type|resolution)|^(?!.*(?:external|InteliVision|display unit|starter\s?kit)).*(?:monochrom|\bTFT\b|colou?r display)/i], [/hòa đồng bộ|song song|paralle|đồng bộ/i, /synchron|load ?shar|parallel/i],
  [/(mức|thấp) nhiên liệu|nhiên liệu (thấp|mức)/i, /fuel level|low fuel/i], [/chế độ (hoạt động|vận hành|làm việc|điều khiển)|auto\s*\/\s*manual|manual\s*\/\s*auto|start\s*\/\s*stop/i, /\bmanual\b|\bauto\b mode|stop\/reset|\bOFF\b.{0,6}\bMAN\b|\bMAN\b.{0,6}\bAUTO?\b/i],
];
// The measured quantities (a controller measures them; a protection or another function that names one is about more).
const CTL_MEASURE = new Set(CTL_WORDS.filter(([re]) => ["điện áp", "dòng điện", "tần số", "công suất", "hệ số công suất"].some((w) => re.test(w))));
// Not the module's own specification (its supply voltage, current, test standards, clock battery).
const CTL_OWN = /BS EN|IEC 600|Operating Current|Continuous Voltage|Cranking|Standby Current|Humidity|Vibration|Shock|RTC|Temperature Range|Cut[- ]?out|Dimensions/i;
// The first datasheet line of a controller (its facts) that one of `words` (English regexes of CTL_WORDS) matches, in the
// order of `words`: what check's hint names for an "unclear" controller function, and ctlLookupMd lists before the run.
// A line that says the function is NOT there ("RS232 not supported", manual InteliGen 1000; manual-comap.md "Bộ đọc chưa nhận" mục 4)
// proves nothing: before, it was named as the line of that function.
const CTL_NEG = /\bnot\s+(?:supported|available)\b|\bunsupported\b/i;
export const ctlLineFor = (list, words) => {
  const lines = (list || []).filter((f) => f.line.length <= 240 && !CTL_OWN.test(f.line) && !CTL_NEG.test(f.line));
  return words.map((en) => lines.find((f) => en.test(f.line))).find(Boolean) || null;
};
// ctl-lookup.md (2026-11-12, token-do.md: one run grepped controllers.md 11 times, one function after another): for each
// function of CTL_WORDS the HSMT's technical part names (its Vietnamese words on one of its lines), each controller of
// catalog.md that has its maker's datasheet → the line check's hint would name (ctlLineFor), word for word with its
// factSrc, or that no line has the function's words. A guide only: the agent still decides and check() checks the quote.
export function ctlLookupMd(models, factsOfModel, hsmtText) {
  const tech = technicalPart(hsmtText || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const named = CTL_WORDS.map(([vi, en]) => ({ vi, en, at: tech.find((l) => vi.test(l)) })).filter((w) => w.at);
  if (!named.length || !models.length) return "";
  const out = ["# Tra cứu sẵn: chức năng bộ điều khiển HSMT nêu × datasheet", "",
    "Code dò trước bằng đúng bộ từ khoá mà lệnh check dùng để gợi ý dòng (CÓ THỂ TRA ĐƯỢC). Đây chỉ là chỉ dẫn tìm: đọc dòng, tự kết luận đạt / không đạt / chưa rõ; \"không thấy dòng nào\" chỉ nghĩa là không dòng nào có các từ khoá đó — muốn chắc thì grep controllers.md bằng từ khác. Câu trích và factSrc vẫn được check kiểm như cũ.", "",
    "## Chức năng HSMT nêu (dòng HSMT đầu tiên có chữ đó)", "",
    ...named.map((w, i) => `- F${i + 1}: ${JSON.stringify(w.at.slice(0, 160))} — từ khoá datasheet: ${w.en.source}`), ""];
  for (const m of models) {
    const list = factsOfModel(m);
    if (!list.length) continue;
    // Each line once, as its factSrc (the line is the quote); the functions found on no line in one row.
    const none = [];
    out.push(`## ${m}`);
    for (const [i, w] of named.entries()) {
      const f = ctlLineFor(list, [w.en]);
      if (f) out.push(`- F${i + 1}: { "supplierId": "${f.supplierId}", "n": ${f.n}, "line": ${JSON.stringify(f.line)} }${f.version ? ` (datasheet ${f.version}: cần xác nhận đời)` : ""}`);
      else none.push(`F${i + 1}`);
    }
    if (none.length) out.push(`- không thấy dòng nào: ${none.join(", ")}`);
    out.push("");
  }
  return out.join("\n");
}
// The Read tool refuses a file of more than 25000 tokens (2026-11-12 logs: catalog.md parts of 29666, 32783, 37081
// tokens were refused and read again; input.md of ~26000 was cut at line 644 without a word). Measured ≈ 2 characters a
// token for these files, 1.5 at worst: READ_MAX characters stays under 20000 tokens.
export const READ_MAX = 30000;
// The size of a text against READ_MAX: a character counts 1, a Chinese / Japanese / Korean one 1.5 (about a token
// each: catalog.md quotes Chinese tables; 30000 of them would be ~30000 tokens, over the Read limit). read guard 2026-11-12.
const CJK = /[⺀-鿿가-힯豈-﫿＀-￯]/g;
export const readSize = (t) => { const s = String(t || ""); return s.length + 0.5 * (s.match(CJK) || []).length; };
// Text cut into parts of at most `max` (readSize): at "## " headings first, then "### ", then lines; a single line
// longer than that is cut inside, every character kept (the parts joined give the text back).
export function splitForRead(text, max = READ_MAX) {
  const parts = [];
  const head = (p) => { let n = Math.min(p.length, max), s = readSize(p.slice(0, n)); while (s > max && n > 1) { n = Math.max(1, Math.floor(n * max / s) - 1); s = readSize(p.slice(0, n)); } return n; };
  const cut = (t, levels) => {
    if (readSize(t) <= max) return [t];
    const [re, ...rest] = levels;
    const pieces = re ? t.split(re).filter((p) => p.length) : t.split(/(?<=\n)/);
    const out = [];
    let cur = "", size = 0;
    for (const p of pieces) {
      const ps = readSize(p);
      if (ps > max) { if (cur) out.push(cur); cur = ""; size = 0; if (re) out.push(...cut(p, rest)); else { const n = head(p); out.push(p.slice(0, n), ...cut(p.slice(n), [])); } continue; }
      if (size + ps > max) { out.push(cur); cur = ""; size = 0; }
      cur += p; size += ps;
    }
    if (cur) out.push(cur);
    return out;
  };
  parts.push(...cut(String(text || ""), [/(?=^## )/m, /(?=^### )/m]));
  return parts;
}
// Writes `name` whole (the code and grep use it) and, when it is longer than READ_MAX, its parts <base>-1.md ... for the
// agent to Read one after another. Returns the files the agent reads, in order.
export function writeForRead(dir, name, text) {
  const base = name.replace(/\.md$/, "");
  for (const f of fs.readdirSync(dir)) if (new RegExp(`^${base}-\\d+\\.md$`).test(f)) fs.rmSync(path.join(dir, f));
  fs.writeFileSync(path.join(dir, name), text, "utf8");
  const parts = splitForRead(text);
  if (parts.length < 2) return [name];
  return parts.map((p, i) => { const f = `${base}-${i + 1}.md`; fs.writeFileSync(path.join(dir, f), p, "utf8"); return f; });
}

// ---------- check ----------
// Returns { result, problems } with result fixed in place: unverified marks, "met" without proof → "unclear".
// A supplier's `why` on screen without the internal labels input.md gives the agent (Khoa 2026-11-11, gói IB2600603983:
// "genset_oem, độ tin cậy medium" showed under each supplier). The row itself stays in `line` (SHOW_SRC).
export const plainWhy = (s) => String(s || "")
  .replace(/[;,]?\s*(?:vai trò:?\s*)?\b(?:genset_oem|engine_maker|alternator_maker|controller_maker|distributor)\b/gi, "")
  .replace(/[;,]?\s*độ tin cậy:?\s*(?:high|medium|low|cao|trung bình|thấp)\b/gi, "")
  .replace(/\s*[;,]\s*(?=[;,]|$)/g, "").replace(/^\s*[;,]\s*/, "").replace(/\s{2,}/g, " ").trim();
// sourcesDir: where sourceRatings reads sources/<id>/<n>.md (default the repo's; the regression fixtures pass their frozen copy).
// The power of a configuration found on the internet (Đặc thù hãng động cơ, Khoa 18/11/2026, điều 2: "cấu hình tìm từ
// internet phải trong dải 100–140% công suất"): read like a tender's size (BP.kvaRated) from the genset's quote, else from
// the source quote of a power check, each only when it is in the saved page. { kVA, rating: "prime" | "standby" | null,
// quote } or null when no quote gives one.
export function webPowerOf(c, readWeb = () => null) {
  const src = c?.genset?.src;
  if (src?.kind !== "internet") return null;
  const page = norm((src.file && readWeb(src.file)) || "");
  if (!page) return null;
  const quotes = [src.quote, ...(c.checks || []).filter((x) => /c[ôo]ng\s*su[ấa]t|power/i.test(x.item || "") && x.part !== "engine").map((x) => x.sourceQuote)];
  for (const q of quotes) {
    if (!q || !page.includes(norm(q))) continue;
    const r = BP.kvaRated(q);
    if (r?.kva > 0) return { kVA: Math.round(r.kva * 100) / 100, rating: r.rating || null, quote: q };
  }
  return null;
}
// Whether that power is in the band of the run's size: a standby figure is compared as prime (÷ 1.1, BP.STANDBY_FACTOR),
// one of no rating stays when either reading is in the band.
export function webInBand(p, cap) {
  if (!p || !(cap?.value > 0)) return true;
  const b = bandOf(cap), f = BP.STANDBY_FACTOR || 1.1, unit = (k) => (cap.unit === "kW" ? k * 0.8 : k);
  // R243: cỡ của lượt ghi dự phòng (cap.rating standby) thì số dự phòng so thẳng với cỡ đó, không chia 1,1.
  const reads = cap.rating === "standby" && p.rating === "standby" ? [p.kVA] : p.rating === "prime" ? [p.kVA] : p.rating === "standby" ? [p.kVA / f] : [p.kVA, p.kVA / f];
  return reads.some((k) => unit(k) >= cap.value * b.low && unit(k) <= cap.value * b.high + 1e-9);
}
const TRAIT_CTL_ITEM = (term) => `Bộ điều khiển ${term} (HSMT nêu đích danh)`;
const isTraitCtlItem = (x) => !!x?.trait || /\(HSMT nêu đích danh\)\s*$/.test(String(x?.item || "").normalize("NFC"));
// ctlStd: Map khoá BĐK (CAT.keyOf) → fields của doc bản chuẩn BĐK (việc C, ctl-req.mjs). null (mặc định) = không chấm theo bản
// chuẩn, y như trước. Nguồn bản chuẩn cho lượt bot là bước sau (đặc tả ctl-hsmt-de-xuat mục 3.2.3); hiện chỉ test / đo truyền.
export function check(result, { hsmtText, suppliers, readWeb, origin, basis, sized = false, sizing = null, sourcesDir, cap = null, oneSource = null, stdOther = null, ctlStd = null, composed = undefined, altFill = undefined }) {
  suppliers = usableSuppliers(suppliers);
  const problems = [], H = norm(hsmtText);
  // Cấu hình ghép của lượt (composed.json, checkDir): bộ phận và NCC đặt lại theo code; agent không tự tạo cấu hình ghép.
  // Không truyền (keepFound, restoreWeb chạy lại kết quả đã lưu): giữ nguyên.
  if (composed !== undefined) restoreComposed(result, composed, problems);
  // ten-bdk-dung-may: the name the supplier writes is back on `model` for every rule below (ctlNameApply names it by the datasheet
  // again at the end), so a saved result checks the same as a fresh one.
  for (const c of result.configs || []) ctlNameRestore(c);
  const sup = new Map(suppliers.map((s) => [s.id, s]));
  // Một lá check BĐK (phần của nhóm hoặc check đơn) chấm theo doc bản chuẩn của BĐK cấu hình (khoá đúng model, không lấy đời khác).
  // Kết quả của code thay câu trả lời agent (giữ ở codeWas, commRestore trả lại ở lần check sau); null = giữ nguyên.
  const tableRows = (id, n) => (sup.get(id)?.specTables || []).find((t) => Number(t.n) === Number(n))?.rows || null;
  const ctlStdApply = (c, x) => {
    const key = CAT.keyOf(ctlModelOf(c.controller));
    // BĐK ghi không đời / tên tắt ("DSE7320", "AMF25"): doc của đời / tên đầy đủ theo GENERATION (như factsFor), CHỈ khi đúng một doc;
    // mọi kết quả là "cần xác nhận đời", không hạ "đạt" của agent (luật `version`; Khoa 07/12/2026 câu 9, phiên IB2600601829).
    // Doc đúng khoá mà không có trường nào để chấm (DSE7320 trơn chỉ có hãng / model) cũng coi như không có.
    // ComAp AMF25 / AMF20 không ghi đời (STD.ctlManyGen, comap-tach-doi): không lấy doc của đời nào (kể cả khi chỉ một đời có doc).
    const many = !!STD.ctlManyGen(key);
    const own = !many && CR.hasStdData(ctlStd.get(key)), gens = own || many ? [] : [...ctlStd.keys()].filter((k) => GENERATION.some((g) => g(key, k)) && CR.hasStdData(ctlStd.get(k)));
    const docKey = own ? key : gens.length === 1 ? gens[0] : null, fields = docKey ? ctlStd.get(docKey) : null, other = docKey && docKey !== key;
    if (other && x.status !== "unclear") return;
    const code = reqs.get(norm(x.group ? x.group.item : x.item))?.code || x.code;
    const r = fields && CR.ctlStdEval({ name: x.name || x.item, requirement: x.group ? x.group.requirement : x.requirement, status: x.status, grouped: !!x.group, single: !!x.group && (x.group.parts || []).length === 1 },
      code, fields, { facts: other ? [] : factsOf(c, "controller"), rowsOf: tableRows, groupItem: x.group ? x.group.item : x.item, groupRequirement: x.group ? x.group.requirement : "" });
    if (!r) return;
    if (other) { r.notes.unshift(`Bản chuẩn của ${docKey} (${CR.STATUS_VI[r.status]}); cấu hình ghi ${c.controller.model}, cần NCC xác nhận đúng đời / model.`); r.status = "confirm"; }
    CM.stash(x);
    if (x.unverified) { x.codeWas.unverifiedWas = true; delete x.unverified; }
    Object.assign(x, { status: r.status, offered: r.offered, sourceQuote: r.sourceQuote, ctlStd: { key: docKey, ...(other ? { version: docKey } : {}), ...(r.generic ? { generic: true } : {}), ...(r.variant ? { variant: r.variant } : {}) },
      note: [`Code chấm theo bản chuẩn bộ điều khiển ${c.controller.model}${r.generic ? " (yêu cầu chung: đủ bộ bảo vệ cơ bản)" : ""}.`, ...r.notes].join(" ") });
    if (r.factSrc) x.factSrc = r.factSrc; else delete x.factSrc;
    if (r.alsoQuotes.length) x.alsoQuotes = r.alsoQuotes;
    if (r.status === "confirm") x.confirm = "order"; else delete x.confirm;
    delete x.hint; delete x.wordsMissing;
  };
  const inHsmt = (q) => !!q && H.includes(norm(q));
  let hsmtFigs = null;
  // Codex R229: the threshold the check was judged against must be the HSMT's (reqQuoteOff).
  const thresholdOff = (x, rq) => reqQuoteOff(x.requirement || rq?.requirement, [x.hsmtQuote, rq?.quote, ...(rq?.quotes || [])], hsmtFigs ||= hsmtFigsOf(hsmtText));
  // Figures of a model from any supplier's row or datasheet (modelFacts); a check may quote one with factSrc.
  const built = CAT.build(suppliers), facts = modelFacts(built, suppliers), altKva = altKvaOf(suppliers, built), RT = sourceRatings(suppliers, sourcesDir), engSheets = engineSheetsOf(built, suppliers);
  let offerIdx0 = null;
  const offerIdx = () => (offerIdx0 ||= ctlOffersOf(suppliers, { built, sourcesDir }));
  // A genset row as web/catalog.js reads it (its power per rating), by the src that names it.
  const rows = new Map();
  // A row catalog.js merged from several tables (`also`) answers to each of their sources.
  for (const e of built.engines || []) for (const u of e.uses) if (u.line) for (const n of [u.n, ...(u.also || []).map((x) => x.n)]) rows.set(`${u.supplierId}|${n}|${CAT.keyOf(u.line)}`, u);
  const rowOf = (src) => (src?.kind === "catalog" ? rows.get(`${src.supplierId}|${Number(src.n)}|${CAT.keyOf(src.line || "")}`) : null);
  const hints = [];
  // The line of a configuration's sources that may answer an "unclear" check: a figure of its engine / alternator
  // model (the keys its name points at), a figure of its own genset row, or a line of its controller's datasheet
  // with a word of the function. The first of them, with what to quote it by.
  const hintFor = (c, x) => {
    const what = `${x.name || x.item} ${x.requirement || ""}`;
    if (x.part === "controller") {
      // The function's own words first ("Điện áp ắc quy thấp": the battery, not any voltage; "Quá tải dòng điện": the
      // overload, not the current measurement): a measured quantity only when nothing more particular is named.
      const all = CTL_WORDS.filter(([re]) => re.test(what)), named = all.filter((w) => !CTL_MEASURE.has(w));
      // A protection or alarm that names only a quantity ("Bảo vệ dừng máy: Điện áp máy phát cao/thấp") is about its
      // over / under trip, not the measurement range (2026-11-04: hints quoted "Voltage Measurement", "Frequency Range").
      const trip = /bảo vệ|cảnh báo|dừng máy|báo động|ngắt|alarm|shutdown|protect|trip/i.test(`${x.item} ${what}`);
      const TRIP = [[/điện áp/i, /over\s?-?voltage|under\s?-?voltage|(high|low) voltage/i], [/tần số|\bHz\b/i, /(over|under)\s?-?frequency|(high|low) frequency/i], [/dòng điện|công suất|\bkW\b/i, /over\s?-?current|overload|over\s?-?power|reverse power/i]];
      const words = named.length ? named.map(([, en]) => en) : trip ? TRIP.filter(([re]) => re.test(what)).map(([, en]) => en) : all.map(([, en]) => en);
      const f = ctlLineFor(factsOf(c, "controller"), words);
      return f ? { where: `datasheet ${f.sheetModel || c.controller.model}`, line: f.line, factSrc: { supplierId: f.supplierId, n: f.n, line: f.line } } : null;
    }
    const keys = ITEM_KEYS.filter(([re]) => re.test(what)).flatMap(([, k]) => k);
    if (!keys.length) return null;
    const row = rowOf(c.genset?.src || c.engine?.src);
    // The keys in the order the name gives them ("Dung tích xi lanh": the displacement before the cylinders).
    const first = (list) => keys.map((k) => list.find((v) => v.key === k)).find(Boolean);
    const s = first((row?.specs || []).filter((s) => x.part === "genset" || CAT.SPEC[s.key]?.scope === x.part));
    if (s) return { where: `dòng bảng của cấu hình (${s.label} = ${s.value})`, line: row.line };
    // Not a figure the model's sources give differently: it stays unclear anyway (2026-11-03: 11.76 / 10.3 L).
    const own = ["engine", "alternator"].includes(x.part) ? factsOf(c, x.part) : [], bad = factConflicts(own), f = first(own.filter((g) => !bad.has(g.key)));
    if (f) return { where: `thông số theo model ${c[x.part].model} (${f.label} = ${f.value})`, line: f.line, factSrc: { supplierId: f.supplierId, n: f.n, line: f.line } };
    // Else a line of the genset's own one-model datasheet (gensetSheetOf), in the block of that part (2026-11-13).
    const g = first(sheetFacts(sheetOfConfig(c, (id) => sup.get(id))).filter((s) => s.key && (x.part === "genset" || s.part === x.part)));
    return g ? { where: `datasheet tổ máy ${c.genset.model} (khối ${g.block || "chung"}: ${g.label} = ${g.value})`, line: g.line } : null;
  };
  // The rating a power check is about: its name says power and one of prime / standby (not "quá tải ... liên tục").
  const ratingOf = (x) => {
    if (!/c[ôo]ng su[ấa]t|power/i.test(x.item) || /qu[áa] t[ảa]i|overload|h[ệe] s[ốo]/i.test(x.item)) return null;
    const t = `${x.item} ${x.requirement || ""}`, sb = /standby|d[ựu] ph[òo]ng/i.test(t), pr = /prime|li[êe]n t[ụu]c|continuous/i.test(t);
    return sb === pr ? null : sb ? "standby" : "prime";
  };
  // The make of an engine or alternator model as catalog.md shows it: given by a source that names the model (a row,
  // a column title, a page title), not always the row the configuration takes (a run spent a round fixing "Weichai").
  const sourcedMake = (part, p) => {
    const e = (part === "engine" ? built.engines : part === "alternator" ? built.alternators : [])?.find((x) => x.key === CAT.keyOf(p.model || ""));
    return !!e?.make && e.make.split(" / ").some((m) => norm(m) === norm(p.make));
  };
  // Số pha của tổ máy trong cấu hình (tờ đầu phát theo số pha, phaseFits): số pha của chính dòng, không có thì số pha HSMT nêu.
  const hsmtPhase = phaseOf(technicalPart(hsmtText || "") || String(hsmtText || ""));
  const setPhaseOf = (c) => { const r = rowOf(c.genset?.src || c.engine?.src); return (r ? rowPhaseOf(r)?.phase : null) ?? hsmtPhase ?? null; };
  const factsOf = (c, part) => {
    const out = ["engine", "alternator", "controller"].includes(part) && c[part]?.model ? factsFor(facts, part, part === "controller" ? ctlModelOf(c.controller) : c[part].model) : [];
    if (part !== "alternator" || !out.some((f) => f.phase)) return out;
    const ph = setPhaseOf(c);
    return out.filter((f) => phaseFits(f, ph));
  };
  // Bộ điều khiển + mô-đun truyền thông (bdk-mo-dun PR 2, Khoa 20/11/2026; ctl-module.mjs): the modules' facts, and the modules
  // a controller (its facts) may take.
  const modFacts = CM.moduleFacts(suppliers), ctlOptRows = CM.optionRows(suppliers);
  const compatOf =(model, list) => CM.compatModules(list, new Set([CAT.keyOf(model || ""), ...list.map((f) => CAT.keyOf(f.sheetModel || ""))].filter(Boolean)), modFacts, ctlKeys);
  // Q1 (Khoa 20/11/2026: "Ok cho khuyến nghị"): the other controllers of the same make that the configuration's controller
  // line offers ("Deepsea DSE7320, DSE7420, DSE6120..."), each with a datasheet, scored with its best modules by code on the
  // HSMT's communication parts; those with no "không đạt" (code never writes one) and at least one part met, best 2 first.
  // bdk-mo-dun PR 3 (Khoa 20/11/2026 "ok"): only a pair that meets at least as many parts as the configuration's own
  // controller with its best modules, scored the same way, less one (DSE7320 + DSE890 5/7 beside DSE7420 6/7 stays;
  // DSE6120 1/4, DSE6020 + DSE890 2/7 go).
  const commNames = (reqs) => reqs.filter((r) => r.code === "ctl_comm" && r.part === "controller").flatMap((r) => (r.parts?.length ? r.parts.map((p) => p.item) : [r.item])).filter(Boolean);
  // bdk-amf (Khoa 20/11/2026, IB2600603983, "1. Có 2. Có"): (1) the other controllers of the same make come from the
  // configuration's controller line, then from the other lines its suppliers offer (the record's `controllers`), then from the
  // controller maker's own datasheets ("Bộ điều khiển chọn theo tài liệu hãng, NCC chưa chào"); (2) the HSMT asks for an ATS /
  // "khi mất điện lưới" → only an AMF controller, its kind read from the maker's datasheet (CM.ctlKinds). The code never
  // replaces the main controller (điều phối 20/11/2026, hướng B: the agent chooses and checks it).
  const ctlKinds = CM.ctlKinds(suppliers, { modelsIn: ctlModelsIn }), ctlAmf = CM.needsAmf(technicalPart(hsmtText || "") || hsmtText || "", { head: String(hsmtText || "").slice(0, 3000) });
  // The kind of controller the HSMT asks for (before ctlCands: its steps are CM.ctlRank, which needs it).
  const ctlNeed = ctlKindNeed(hsmtText);
  const ctlRankOf = (model) => CM.ctlRank(model, CM.kindOf(ctlKinds, model), ctlNeed);
  // ten-bdk-dung-may (Khoa 13/12/2026): the main controller's own source when it is a line of a supplier's record (src.kind
  // "controller"): for this machine (that supplier's row of the configuration, its one-machine page, its range) or not. A supplier
  // with no row in the configuration cannot offer it for this machine. null: another kind of source.
  const ctlSrcOffer = (c) => {
    const src = c.controller?.src;
    if (src?.kind !== "controller") return null;
    // One line may hold several entries ("DSE6020, HGM6120N, DSE7320 (AMF) Series …"): the entry of this controller's model.
    const onLine = (sup.get(src.supplierId)?.controllers || []).filter((x) => norm(x.line) === norm(src.line) && (src.n == null || (x.src || []).includes(Number(src.n))));
    const mk = CM.ctlKey(ctlModelOf(c.controller)), entry = onLine.find((x) => x.model && CM.ctlKey(x.model) === mk) || onLine[0];
    const rows = (c.suppliers || []).filter((x) => x.supplierId === src.supplierId && x.n != null);
    const named = entry?.model && CM.ctlKey(entry.model) === mk ? entry.model : c.controller.model;
    if (!entry?.model || !rows.length) return { offer: false, kind: "general", supplierId: src.supplierId, model: named };
    const ks = rows.map((s) => offerIdx().classify({ supplierId: s.supplierId, n: s.n, line: s.line, engineKey: CAT.keyOf(c.engine?.model || ""), genset: c.genset?.model || "" }, entry).kind);
    const kind = ks.find(CO.isOffer) || (ks.includes("other") ? "other" : "general");
    return { offer: CO.isOffer(kind), kind, supplierId: src.supplierId, model: named };
  };
  // ten-bdk-dung-may (Khoa 13/12/2026 quyết 1, every configuration: the agent's, composed, ctlTwin): the main name is the model
  // its maker's datasheet proves. The model written ("DSE7320", "Deepsea 7320") with a datasheet of its own keeps it (DSE4520,
  // the older sheet), named as the catalog names it; without one, the ONE datasheet of its generation (GENERATION, as factsFor:
  // "DSE7320 MKII") becomes the name and `asked` keeps what was written, "NCC X ghi DSE7320, cần hỏi đời". Several generations
  // with a datasheet, or none: the name stays, `docNote` says so. Never another model of the line.
  const ctlDocName = (k) => (facts.get(`controller:${k}`) || []).find((f) => f.sheetModel)?.sheetModel || (built.controllers || []).find((x) => x.key === k)?.model || k;
  const ctlNameApply = (c) => {
    const p = c.controller;
    if (!p?.model) return;
    const written = ctlModelOf(p), key = CAT.keyOf(written);
    const by = p.src?.kind === "controller" && p.src.supplierId ? [p.src.supplierId]
      : [...new Set([...(c.suppliers || []).filter((s) => s.ctlAs || s.hasController).map((s) => s.supplierId), ...(p.offeredMain?.by || []), ...(p.usedBy?.by || [])])].slice(0, 3);
    let doc = null, gen = false;
    // "MK2" / "MK3" written for MKII / MKIII (longkai-power "DSE6120MK3"): the same generation written otherwise.
    const alias = key.replace(/MK2$/, "MKII").replace(/MK3$/, "MKIII");
    // ComAp AMF25 / AMF20 không ghi đời (comap-tach-doi, STD.ctlManyGen): không đặt tên theo datasheet đời nào, kể cả khi chỉ một đời có.
    const many = STD.ctlManyGen(key);
    if (many) { p.docNote = `ComAp có ${many.length} đời ${p.model} khác chức năng (${many.join("; ")}): cần hỏi NCC đời của ${p.model}, không chấm bằng datasheet của đời khác.`; return; }
    if ((facts.get(`controller:${key}`) || []).length) doc = ctlDocName(key);
    else if (alias !== key && (facts.get(`controller:${alias}`) || []).length) doc = ctlDocName(alias);
    else {
      const docs = [...new Set([...facts.keys()].filter((k) => k.startsWith("controller:") && k !== `controller:${key}` && facts.get(k).length && GENERATION.some((g) => g(key, k.slice(11)))).map((k) => k.slice(11)))].sort();
      if (docs.length === 1) { doc = ctlDocName(docs[0]); gen = true; }
      else p.docNote = docs.length ? `Có datasheet của nhiều đời (${docs.map(ctlDocName).join(", ")}): cần hỏi NCC đời của ${p.model}.` : `Chưa có datasheet hãng của ${p.model}: giữ tên NCC ghi, chưa có tài liệu chứng minh.`;
    }
    if (!doc || norm(doc).replace(/\s/g, "") === norm(p.model).replace(/\s/g, "")) return;
    p.asked = { model: p.model, by, ...(gen ? { gen: true } : {}), note: gen ? CO.genNote(by, p.model) : `NCC ${by.join(", ") || "của cấu hình"} ghi ${p.model}` };
    p.model = doc;
  };
  // The other controllers of c's make, each scored with its best modules: [{ model, make, kind, step, met, ..., offeredAs +
  // offeredBy | notOffered }], and the main controller's own pair.
  const ctlCands = (c, names) => {
    const mainList = factsOf(c, "controller"), main = CAT.keyOf(ctlModelOf(c.controller));
    const mainKeys = new Set([main, ...mainList.map((f) => CAT.keyOf(f.sheetModel || ""))]);
    const brand = CAT.controllersIn(ctlModelOf(c.controller)).find((x) => x.model)?.brand || c.controller.make;
    const seen = new Set(), out = [];
    const tryAlt = (x, how) => {
      const k = CAT.keyOf(x.model);
      if (seen.has(k) || mainKeys.has(k)) return;
      seen.add(k);
      const list = factsFor(facts, "controller", x.model);
      if (!list.length || list.some((f) => mainKeys.has(CAT.keyOf(f.sheetModel || "")))) return;
      const sheets = [...new Set(list.map((f) => f.version || f.sheetModel).filter(Boolean))], model = sheets.length === 1 ? sheets[0] : x.model;
      // One model once, whichever way it came first (DSE7320 on the line and DSE7320 MKII of the maker's datasheet).
      if (seen.has(`sheet:${CAT.keyOf(model)}`)) return;
      seen.add(`sheet:${CAT.keyOf(model)}`);
      const bp = CM.bestPair(names, list, compatOf(x.model, list), modFacts);
      // ten-bdk-dung-may: a supplier's sentence not for this machine (how.used) is no offer: "có dùng, chưa rõ cho máy này".
      out.push({ model, ...(how.used ? { notOffered: true, usedBy: how.used, label: CO.generalNote(how.used, x.model) } : how.notOffered ? { notOffered: true, label: CM.CTL_ALT_LABEL } : { offeredAs: x.model, ...(how.by ? { offeredBy: how.by } : {}) }), make: x.brand,
        kind: CM.kindOf(ctlKinds, model), step: ctlRankOf(model), ...bp, parts: undefined });
    };
    const same = (y) => y.model && (!brand || norm(y.brand) === norm(brand));
    // ten-bdk-dung-may: an offer for this machine first, a supplier's sentence not for it after (one model once, the first wins).
    const own = ctlSrcOffer(c), srcBy = c.controller.src?.supplierId, tier = [];
    for (const x of CAT.controllersIn(c.controller.src?.line || "").filter(same)) tier.push([x, !own || own.offer ? { by: srcBy } : { used: srcBy }]);
    for (const s of c.suppliers || []) {
      const cls = s.n == null ? [] : offerIdx().forRow({ supplierId: s.supplierId, n: s.n, line: s.line, engineKey: CAT.keyOf(c.engine?.model || ""), genset: c.genset?.model || "" });
      for (const o of sup.get(s.supplierId)?.controllers || []) {
        const k = cls.find((y) => y.entry === o)?.kind, how = CO.isOffer(k) ? { by: s.supplierId } : { used: s.supplierId };
        for (const x of CAT.controllersIn(o.line || "").filter((y) => same(y) && CAT.keyOf(y.model) === CAT.keyOf(o.model || ""))) tier.push([x, how]);
      }
    }
    for (const [x, how] of [...tier.filter(([, h]) => !h.used), ...tier.filter(([, h]) => h.used)]) tryAlt(x, how);
    if (brand) for (const k of [...facts.keys()].filter((y) => y.startsWith("controller:")).sort()) {
      if (!facts.get(k).some((f) => sup.get(f.supplierId)?.role === "controller_maker")) continue;
      const sm = facts.get(k).find((f) => f.sheetModel)?.sheetModel || k.slice(11);
      const x = CAT.controllersIn(sm).find((y) => same(y) && CAT.keyOf(y.model) === k.slice(11)) || CAT.controllersIn(sm).find(same);
      if (x) tryAlt(x, { notOffered: true });
    }
    const mainPair = mainList.length ? CM.bestPair(names, mainList, compatOf(ctlModelOf(c.controller), mainList), modFacts) : null;
    return { out, mainPair };
  };
  // Q1 + bdk-amf: "Phương án khác đạt tương đương", best 2: those meeting ≥ the main pair − 1 (and ≥ 1), AMF only when the HSMT
  // asks for it (a controller whose kind the maker's datasheet does not give stays); more parts met first, then a supplier's
  // offer, then the lower step (CM.ctlStep: DSE7320 before DSE7420; điều phối 20/11/2026, inferred, not Khoa's own words).
  const ctlAlternatives = (c, reqs) => {
    delete c.controller.alternatives; delete c.controller.altLine;
    const names = commNames(reqs);
    if (!names.length) return;
    const { out, mainPair } = ctlCands(c, names), floor = Math.max(1, (mainPair?.met || 0) - 1);
    const step = (a) => (a.step == null ? Infinity : a.step);
    // Not a higher step than the main controller when it only equals it (điều phối 20/11/2026: DSE8620 / HGM9510 / InteliGen
    // beside a DSE7320 / HGM6120 / AMF25 that does as well).
    const mainStep = ctlRankOf(ctlModelOf(c.controller)), up = (a) => a.step != null && mainStep != null && a.step > mainStep && a.met <= (mainPair?.met || 0);
    const alts = out.filter((a) => a.met >= floor && !up(a) && (!ctlAmf || a.kind === "amf" || !a.kind))
      .sort((a, b) => b.met - a.met || (a.notOffered ? 1 : 0) - (b.notOffered ? 1 : 0) || step(a) - step(b));
    if (!alts.length) return;
    c.controller.alternatives = alts.slice(0, 2).map(({ parts, step: _s, ...a }) => a);
    c.controller.altLine = CM.altLineOf(c.controller.alternatives);
  };
  // Hai bản bộ điều khiển (Khoa 21/11/2026 "sửa theo phương án 2", every make): a configuration whose main controller comes from
  // the maker's datasheet (no supplier of it offers that one) also shown with the controller a supplier of the same engine DOES
  // offer: same make, the kind the HSMT asks, a datasheet, at least half of the communication parts with its best module
  // (fewer: not kept, điều phối's proposal). The code writes the copy; the agent has not read that datasheet, so every
  // controller check of the copy starts "chưa rõ" and only what the code can score is scored. When the configuration's genset
  // row is of another supplier (IB2600603983 08:52Z: B825E5 of agg-fuzhou, DSE7420 of voltgent), the copy takes the genset of
  // the offering supplier's own row, or none, and its genset checks start "chưa rõ" too: they were read on the other row.
  // (ctlNeed: above, beside ctlKinds.)
  // The copy of c with another controller: its controller checks all "chưa rõ", its other checks as they are.
  // `rowOf`: the offering supplier's engine row, when the copy leaves a genset row of another supplier.
  const twinCopy = (c, { controller, suppliers, note, gap, by, rowOf: u = null, weaker = false }) => {
    const blank = (x) => ({ item: x.item, status: "unclear", offered: "", note });
    const t = structuredClone(c);
    for (const k of ["rfq", "lossWarn", "won"]) delete t[k];
    t.controller = controller;
    t.suppliers = suppliers;
    if (u) {
      // Same engine AND alternator: a row naming another alternator is not this configuration's genset (makerAltFix would
      // put that alternator in the copy; IB2600603983 08:52Z: kaihua-genset's Volvo row with HCI544FS1).
      const ra = rowAltOf(u, built);
      if (u.genset && (!ra || !c.alternator?.model || CAT.keyOf(ra.model) === CAT.keyOf(c.alternator.model))) t.genset = { model: u.genset, src: { kind: "catalog", supplierId: u.supplierId, n: u.n, line: u.line } };
      else delete t.genset;
    }
    const open = (x) => x.part === "controller" || (!!u && x.part === "genset");
    t.checks = (t.checks || []).filter((x) => !(u && x.part === "genset" && x.byCode)).map((x) => (!open(x) ? x : { ...blank(x), ...(x.part === "genset" ? { note: `Bản bộ điều khiển NCC chào (${by.join(", ")}): chưa chấm trên dòng tổ máy của NCC này.` } : {}), requirement: x.requirement || "", hsmtQuote: x.hsmtQuote || "", part: x.part, level: x.level, ...(x.code ? { code: x.code } : {}), ...(x.parts?.length ? { parts: x.parts.map(blank) } : {}) }));
    t.gaps = [gap, ...(Array.isArray(c.gaps) ? c.gaps.filter((g) => !/điều khiển|mô-đun/i.test(String(g))) : [])];
    t.rank = (c.rank ?? 0) + 0.5;
    t.ctlTwin = { of: ctlModelOf(c.controller), by, ...(weaker ? { weaker: true } : {}) };
    return t;
  };
  // The rows of c's engine, of suppliers inside this run's origin group (the filter below that drops a supplier from a
  // configuration): a supplier based in GB neither gets a copy nor counts as offering the main controller in a China run.
  let twinGroup;
  const inTwinGroup = (id) => {
    if (!origin) return true;
    if (twinGroup === undefined) { const po = partsOnlyOf(origin, hsmtText, sizing); twinGroup = groupSuppliers(suppliers, gensetOriginOf(origin, hsmtText, sizing), !!sync, po, basis === "brand" && !po) || null; }
    return !twinGroup || twinGroup.has(id);
  };
  const engineRows = (c) => {
    const rowBy = new Map();
    for (const u of (built.engines || []).find((e) => e.key === CAT.keyOf(c.engine?.model || ""))?.uses || []) if (u.line && sup.has(u.supplierId) && inTwinGroup(u.supplierId) && !rowBy.has(u.supplierId)) rowBy.set(u.supplierId, u);
    return rowBy;
  };
  const isMakerCtl = (c) => !!c.controller?.model && c.controller.src?.kind === "maker" && sup.get(c.controller.src.supplierId)?.role === "controller_maker" && !!c.engine?.model;
  // The suppliers with a row of this engine whose record offers the main controller itself, its generation (MKII) aside.
  // ten-bdk-dung-may: only for that row (its line, one-machine page, range); `used: true` = the record names it in a sentence not
  // for this machine (left out unless asked).
  const offersMain = (c, rowBy, { used = false } = {}) => {
    const mk = CM.ctlKey(ctlModelOf(c.controller)), ek = CAT.keyOf(c.engine?.model || "");
    return [...rowBy.keys()].sort().flatMap((id) => {
      const cls = offerIdx().forRow({ ...rowBy.get(id), engineKey: ek }).filter((y) => CM.ctlKey(y.entry.model) === mk);
      const x = cls.find((y) => CO.isOffer(y.kind)) || (used ? cls[0] : null);
      return x ? [{ id, model: x.entry.model, ...(CO.isOffer(x.kind) ? {} : { used: true }) }] : [];
    });
  };
  // A main controller "from the maker's datasheet" that such a supplier does offer is not "NCC chưa chào" (IB2600603983 11:44Z:
  // interpower-international lists DSE7320, the main one is DSE7320 MKII): name it, and ask when the record gives no generation.
  const markOfferedMain = (c) => {
    const all = isMakerCtl(c) ? offersMain(c, engineRows(c), { used: true }) : [], list = all.filter((x) => !x.used);
    // ten-bdk-dung-may: a supplier naming it only in a sentence not for this machine: "NCC X có dùng …, chưa rõ cho máy này, cần hỏi".
    // Set in place (a key already there keeps its place: a saved result checks to the same bytes).
    if (!list.length && all.length && c.controller) { const by = all.slice(0, 3).map((x) => x.id); c.controller.usedBy = { by, model: all[0].model, label: CO.generalNote(by.join(", "), all[0].model) }; }
    else if (c.controller) delete c.controller.usedBy;
    if (!list.length) { if (c.controller) delete c.controller.offeredMain; return; }
    const main = ctlModelOf(c.controller), gen = String(main).match(/MK\s?I{1,3}\b/i)?.[0], noGen = !!gen && list.every((x) => !/MK\s?I{1,3}\b/i.test(x.model));
    const by = list.slice(0, 3).map((x) => x.id);
    c.controller.offeredMain = { by, model: list[0].model, label: `Theo tài liệu hãng; NCC ${by.join(", ")} chào ${list[0].model}${noGen ? ` (hồ sơ không ghi đời ${gen}, cần hỏi)` : ", cần hỏi NCC có lắp cho động cơ này không"}` };
  };
  const ctlTwinOf = (c) => {
    if (!isMakerCtl(c)) return null;
    const rowBy = engineRows(c);
    if (!rowBy.size) return null;
    // A supplier that offers the main controller itself gives no weaker copy of it.
    const hasMain = new Set(offersMain(c, rowBy).map((x) => x.id));
    const own = (c.suppliers || []).map((s) => s.supplierId).filter((id) => rowBy.has(id));
    const ids = [...new Set([...own, ...[...rowBy.keys()].sort()])].filter((id) => !hasMain.has(id)), names = commNames(result.requirements || []);
    if (!ids.length) return null;
    const step = (a) => (a.step == null ? Infinity : a.step);
    // Each supplier with its row of this engine (ten-bdk-dung-may: an offer is judged against that row).
    const cands = ctlCands({ ...c, suppliers: ids.map((supplierId) => ({ supplierId, n: rowBy.get(supplierId).n, line: rowBy.get(supplierId).line })) }, names);
    // A supplier offering several controllers counts with one: the kind the HSMT asks, most communication parts, then the HIGHER
    // step (điều phối 21/11/2026: a line "DSE4520 DSE6120 DSE7320 DSE8610" is not an offer of its lowest one).
    const offered = cands.out.filter((a) => !a.notOffered && a.offeredBy && (!ctlNeed || a.kind === ctlNeed));
    const ek = CAT.keyOf(c.engine?.model || ""), offeredHere = (id, key) => offerIdx().forRow({ ...rowBy.get(id), engineKey: ek }).find((y) => CO.isOffer(y.kind) && CAT.keyOf(y.entry.model) === key)?.entry;
    const lists = (id, a) => !!offeredHere(id, CAT.keyOf(a.offeredAs));
    const high = (a) => (a.step == null ? -Infinity : a.step);
    const bestOf = (id) => offered.filter((a) => lists(id, a)).sort((a, b) => b.met - a.met || high(b) - high(a))[0];
    const pick = offered
      .filter((a) => ids.some((id) => bestOf(id) === a) && (!names.length || a.met * 2 >= names.length))
      .sort((a, b) => b.met - a.met || step(a) - step(b))[0];
    if (!pick) return null;
    const key = CAT.keyOf(pick.offeredAs), hasIt = (id) => offeredHere(id, key);
    const by = ids.filter(hasIt).slice(0, 3), o = hasIt(pick.offeredBy);
    const onRow = norm(o.line).replace(/\s/g, "").includes(norm(c.engine.model).replace(/\s/g, ""));
    const gsBy = c.genset?.model ? c.genset.src?.supplierId : null;
    return twinCopy(c, {
      rowOf: gsBy && !by.includes(gsBy) ? rowBy.get(by[0]) : null,
      weaker: pick.met < (cands.mainPair?.met ?? 0),
      controller: { make: c.controller.make, model: pick.offeredAs, src: { kind: "controller", supplierId: pick.offeredBy, ...(o.src?.length ? { n: o.src[0] } : {}), line: o.line } },
      suppliers: by.map((id) => (c.suppliers || []).find((s) => s.supplierId === id) ? structuredClone(c.suppliers.find((s) => s.supplierId === id)) : { supplierId: id, n: rowBy.get(id).n, line: rowBy.get(id).line, why: `Có dòng động cơ ${c.engine.model}, hồ sơ NCC chào ${pick.offeredAs}` }),
      note: `Bản bộ điều khiển NCC chào (${by.join(", ")}): chưa chấm hết trên datasheet ${pick.offeredAs}.`,
      gap: `${pick.offeredBy} chào ${pick.offeredAs}${onRow ? "" : ` trong hồ sơ, dòng đó không ghi động cơ ${c.engine.model}: cần hỏi NCC có lắp cho động cơ này không`}.`,
      by,
    });
  };
  // Chiều ngược (Khoa 21/11/2026 "có"): the agent's main controller is one a supplier offers, and the lowest of that make that
  // meets EVERY communication function of the HSMT with its best module (the table "Bộ điều khiển thấp nhất đủ yêu cầu theo
  // code") is another one → the copy with that lowest controller, from the maker's datasheet ("NCC chưa chào") unless a
  // supplier of the configuration offers it. No function list in the HSMT, no such table, no copy. When the HSMT asks a kind,
  // only controllers whose kind reads as that kind can be the copy: one whose kind the datasheet does not give is passed over and
  // the next one tried (bdk-bac-theo-so-model, Khoa 11/12/2026 "giữ cả ba": before, the lowest one unread gave no copy at all — the shared
  // DSE4310/20 sheet, DSE4320 unread, took the DSE4520 MKII copy away from IB2600601812; DSE4320 now reads as AMF from the sheet's
  // left column, CM.ctlKinds rule (d), so it is the copy there). Steps are CM.ctlRank (a synchronising
  // unit after the others unless the HSMT asks for it; the newer generation first). A main controller that meets all at the same
  // or a lower step, or whose step cannot be compared, stays alone.
  const ctlLowTwinOf = (c) => {
    if (!c.controller?.model || c.controller.src?.kind === "maker" || !c.engine?.model) return null;
    const names = hsmtCommNames(hsmtText || "");
    if (!names.length) return null;
    const { out, mainPair } = ctlCands(c, names), step = (a) => (a.step == null ? Infinity : a.step);
    const fits = (kind) => (ctlNeed === "sync" ? kind === "sync" : ctlNeed === "amf" ? !kind || kind === "amf" : true);
    const pick = out.filter((a) => (ctlNeed ? a.kind === ctlNeed : true) && a.met === names.length).sort((a, b) => step(a) - step(b) || (a.notOffered ? 1 : 0) - (b.notOffered ? 1 : 0))[0];
    if (!pick) return null;
    const mainModel = ctlModelOf(c.controller), mainSheet = factsOf(c, "controller").find((f) => f.version)?.version || mainModel;
    const mainStep = CM.ctlRank(mainSheet, CM.kindOf(ctlKinds, mainSheet) || CM.kindOf(ctlKinds, mainModel), ctlNeed);
    if (mainPair?.met === names.length && fits(CM.kindOf(ctlKinds, mainSheet) || CM.kindOf(ctlKinds, mainModel)) && (pick.step == null || mainStep == null || pick.step >= mainStep)) return null;
    let src, model = pick.model, by = [];
    if (pick.notOffered) {
      const f = factsFor(facts, "controller", pick.model).find((x) => sup.get(x.supplierId)?.role === "controller_maker");
      if (!f) return null;
      src = { kind: "maker", supplierId: f.supplierId, n: f.n };
    } else {
      const o = (sup.get(pick.offeredBy)?.controllers || []).find((x) => x.model && CAT.keyOf(x.model) === CAT.keyOf(pick.offeredAs));
      src = o ? { kind: "controller", supplierId: pick.offeredBy, ...(o.src?.length ? { n: o.src[0] } : {}), line: o.line } : { ...c.controller.src };
      model = pick.offeredAs; by = [pick.offeredBy];
    }
    return twinCopy(c, {
      controller: { make: c.controller.make, model, src },
      suppliers: structuredClone(c.suppliers || []),
      note: `Bản bộ điều khiển thấp nhất đủ yêu cầu theo code: chưa chấm hết trên datasheet ${model}.`,
      gap: pick.notOffered ? `${model} là bộ thấp nhất đủ yêu cầu theo tài liệu hãng, NCC chưa chào; bản trên là ${mainModel} do NCC chào.` : `${pick.offeredBy} chào ${model}, bộ thấp nhất đủ yêu cầu; bản trên là ${mainModel}.`,
      by,
    });
  };
  // Đồng bộ thương hiệu (Khoa, 2026-11-06): read from the HSMT by code, one requirement of the code's own in place of
  // any the agent wrote about it; its check is written below from the makes, never by the agent.
  // A run of one part (partSizesOf): the part's own clause.
  const sync = syncOfRun(hsmtText, sizing);
  // Tỉ số nén HSMT ghi trơ (Khoa 20/11/2026): the code's own reading of the HSMT, for makerSheetChecks / comprChecks.
  const hsmtCompr = comprOf(technicalPart(hsmtText || ""));
  result.requirements = (result.requirements || []).filter((r) => !isSyncItem(r.item));
  if (sync) {
    // A requirement merged from rows of one part each (brandSyncOf `rows`, soát #1529 N3): every row is shown, not the first
    // only; `quote` stays one line of the HSMT word for word (inHsmt), the other rows go to `quotes`.
    const more = (sync.rows || []).filter((r) => r !== sync.quote);
    result.requirements.unshift({ item: SYNC_ITEM, requirement: syncText(sync), quote: sync.quote, ...(more.length ? { quotes: more } : {}), part: "genset", level: "core", byCode: true, sync: { need: sync.need, parts: sync.parts } });
    result.brandSync = { need: sync.need, parts: sync.parts, quote: sync.quote, text: sync.text, ...(sync.rows?.length ? { rows: sync.rows } : {}) };
  } else delete result.brandSync;
  // Đặc thù hãng động cơ (Khoa 18/11/2026, engine-traits.mjs), read by code from the HSMT's technical part as hintsOf does:
  // (1) a term of one engine make in the engine requirements → only engines of that make (below, before the cut to
  // MAX_CONFIGS; rankConfigs lifts the ceiling per make for it); "… hoặc tương đương" filters nothing (câu 3: the make only
  // scores in candidates). (5) a controller term → one requirement of the code's own per term, checked per configuration
  // (câu 2 (a): a configuration without it is "không đạt" at the controller; since bo-khong-dat 13/12/2026 dropNotMet drops it,
  // and "… hoặc tương đương" makes another controller "chưa rõ"); the engine make is
  // not filtered.
  const trait = ET.filterOf(technicalPart(hsmtText || ""));
  // The code's own, of an earlier check or copied by the agent from it (its byCode taken away), go before they are written again.
  result.requirements = (result.requirements || []).filter((r) => !isTraitCtlItem(r));
  for (const t of trait.controllers) result.requirements.push({ item: TRAIT_CTL_ITEM(t.term), requirement: `Bộ điều khiển có ${t.term} (của ${t.makeName}) như HSMT nêu`, quote: t.line, part: "controller", level: "core", byCode: true, trait: t.term });
  if (trait.engineMake) result.engineTrait = { make: trait.engineMake, terms: [...new Set(trait.engineTerms.map((x) => x.term))], quote: trait.engineTerms[0]?.line || "" };
  else delete result.engineTrait;
  // Requirement codes (Khoa, 2026-11-06, reqcodes.mjs): each requirement gets its code (the agent's, else read from its
  // item), and with it the list's item name, part and level; two requirements of one code become one (texts joined, the
  // first quote kept); every check and part written under the old item name is renamed to the code's.
  const rename = new Map(), byCode = new Map();
  result.requirements = (result.requirements || []).flatMap((r0) => {
    if (r0.byCode) return [r0];
    const r = withCode(r0);
    if (r0.item && norm(r0.item) !== norm(r.item)) rename.set(norm(r0.item), r.item);
    if (r.code === OTHER_CODE) return [r];
    const first = byCode.get(r.code);
    if (!first) { byCode.set(r.code, r); return [r]; }
    if (r.requirement && !norm(first.requirement || "").includes(norm(r.requirement))) first.requirement = `${first.requirement || ""}; ${r.requirement}`.replace(/^; /, "");
    if (!first.quote && r.quote) first.quote = r.quote;
    // Every quote of the code is kept (clarifyOf: one point the HSMT states twice with different figures).
    else if (r.quote && norm(r.quote) !== norm(first.quote) && !(first.quotes || []).some((q) => norm(q) === norm(r.quote))) first.quotes = [...(first.quotes || []), r.quote];
    if (r.parts?.length) first.parts = [...(first.parts || []), ...r.parts.filter((p) => !(first.parts || []).some((q) => norm(q.item) === norm(p.item)))];
    rename.set(norm(r0.item), first.item);
    return [];
  });
  if (rename.size) for (const c of result.configs || []) for (const x of c.checks || []) { const to = rename.get(norm(x.item)); if (to) { x.itemWas = x.item; x.item = to; } }
  // Tỉ số nén (Khoa 13/12/2026): yêu cầu HSMT nêu mà agent không ghi thì code ghi (câu trích của HSMT), để không cấu hình nào thoát
  // chấm (comprChecks). Gói nhiều cỡ: chỉ dòng gắn được với đúng cỡ của lượt (comprReqOfRun). Chạy lại: gỡ bản cũ rồi ghi lại.
  const comprRun = comprReqOfRun(hsmtText, sizing);
  result.requirements = (result.requirements || []).filter((r) => !r.comprAuto);
  if (comprRun.req && !result.requirements.some((r) => r.code === "compression")) {
    result.requirements.push({ item: REQ_CODES.find((q) => q.code === "compression")?.item || "Tỷ số nén", requirement: `Tỉ số nén ${comprReqText(comprRun.req)}`, quote: comprRun.req.line, part: "engine", level: "core", code: "compression", byCode: true, comprAuto: true });
  }
  // A requirement's part and level (core: decides the model; option: chosen when ordering), copied to its checks.
  const reqs = new Map((result.requirements || []).map((r) => [norm(r.item), r]));
  for (const r of result.requirements || []) { r.level = r.level === "option" ? "option" : "core"; if (!PARTS.includes(r.part)) r.part = "genset"; }
  for (const r of result.requirements || []) if (r.quote && !inHsmt(r.quote)) { r.unverified = true; problems.push(`Câu trích yêu cầu không có trong HSMT: "${r.quote.slice(0, 80)}"`); }
  // A table whose models run across ("| Engine | CP192FE | CP195FE | CP198FE", then "| Rated Frequency(Hz) | 50 | 50 | 50"):
  // every row is about the model of the configuration, in the column where src.line names it (2026-11-03: 22 checks of
  // cameo-power quoted those rows and were all turned down). Then each figure must be in that column.
  const columnOf = (src, model) => {
    if (src?.kind !== "catalog" || !model) return null;
    const cells = CAT.cellsOf(src.line || ""), k = CAT.keyOf(model);
    const j = cells.findIndex((x, i) => i > 0 && CAT.keyOf(x) === k);
    if (j < 1 || cells.length < 3 || CAT.isCode(cells[0])) return null;
    const t = (sup.get(src.supplierId)?.specTables || []).find((x) => x.n === Number(src.n) && x.rows.some((l) => norm(l) === norm(src.line)));
    // Counted from the right: rows have one or two label cells, the model columns line up at the end.
    return t ? { off: cells.length - j, t } : null;
  };
  // The text a part's facts must come from: its catalog row (and table header), or its saved web page.
  // The fromLine row (web/catalog.js) a catalog source is, when its engine is this model.
  const fromLineOf = (src, model) => src?.kind === "catalog" && model ? (built.engines || []).flatMap((e) => (e.key === CAT.keyOf(model) ? e.uses : []))
    .find((u) => u.fromLine && u.supplierId === src.supplierId && Number(u.n) === Number(src.n) && norm(u.line) === norm(src.line)) || null : null;
  const sourceText = (src, model) => {
    const col = columnOf(src, model);
    if (col) return norm([...(col.t.header || []), ...col.t.rows, col.t.title].join(" \n "));
    if (!src) return null;
    if (src.kind === "catalog") {
      const s = sup.get(src.supplierId);
      const tables = (s?.specTables || []).filter((t) => t.n === Number(src.n));
      const t = tables.find((x) => [...(x.header || []), ...x.rows].some((l) => norm(l) === norm(src.line)));
      if (!t) return null;
      // A label table of one genset ("| Genset Model | FDK-Y1100V2/H1", "| Prime Power | 800KW/1000KVA", one page per
      // model, catalog.js `lines`): every row of it is that genset's (2026-11-04: 28 checks of 3 fdk-energy configurations
      // quoted those rows and were all turned down).
      const one = new Set((built.engines || []).filter((e) => e.uses.some((u) => u.lines && u.supplierId === src.supplierId && Number(u.n) === Number(src.n))).map((e) => e.key));
      if (one.size === 1) return norm([...(t.header || []), ...t.rows, t.title].join(" \n "));
      // A power row of a one-model genset datasheet (catalog.js fromLine): its engine is the product line of that source
      // (verify.mjs read it from the page), named once; every figure is still the row's.
      const fl = fromLineOf(src, model);
      return norm([...(t.header || []), src.line, t.title, ...(fl ? [fl.model] : [])].join(" \n "));
    }
    // A controller (Khoa, 2026-11-01): one of the lines the supplier's `controllers` were read from (controllers.mjs).
    if (src.kind === "controller") {
      const c = (sup.get(src.supplierId)?.controllers || []).find((x) => norm(x.line) === norm(src.line) && (src.n == null || (x.src || []).includes(Number(src.n))));
      return c ? norm(c.line) : null;
    }
    // An alternator from its maker's own sheet (makerAltFix): that saved sheet of the maker's record.
    if (src.kind === "maker") {
      // A controller from its maker's datasheet (bdk-amf, Khoa 20/11/2026): that table of the controller maker's record.
      if (sup.get(src.supplierId)?.role === "controller_maker") {
        const t = (sup.get(src.supplierId).specTables || []).find((x) => x.n === Number(src.n));
        return t ? norm([t.title, ...(t.header || []), ...t.rows].join(" \n ")) : null;
      }
      const s = sup.get(src.supplierId), f = path.join(sourcesDir || path.join(ROOT, "sources"), String(src.supplierId), `${Number(src.n)}.md`);
      return s && (s.sources || []).some((x) => Number(x.n) === Number(src.n)) && fs.existsSync(f) ? norm(fs.readFileSync(f, "utf8")) : null;
    }
    if (src.kind === "internet") {
      const txt = src.file ? readWeb(src.file) : null;
      if (!txt) return null;
      const url = (txt.split("\n", 1)[0] || "").replace(/^URL:\s*/, "").trim().replace(/\/$/, "");
      if (src.url && url !== String(src.url).trim().replace(/\/$/, "")) problems.push(`Trang ${src.file} được lưu từ ${url}, khác link ghi trong kết quả ${src.url}`);
      return norm(txt);
    }
    return null;
  };
  // The genset make / model the HSMT names (named-genset.mjs): from the requirements the agent read (quotes found in the
  // HSMT), else from the HSMT's rows. null for a tender that names none: nothing below changes then.
  const namedHere = NG.namedGensetOf(hsmtText, { reqs: result.requirements }) || NG.namedGensetOf(hsmtText);
  const namedCtx = { supOf: (id) => sup.get(id), srcText: (src) => (src?.kind === "catalog" ? sourceText(src) : null) };
  // An engine of the other origin is not a suggestion, nor, under "cn", one whose make the source does not give
  // (Khoa, 2026-10-29). Under "cn" a foreign engine stays when a supplier based in China offers it in a row of its own
  // table that names the engine; that configuration then lists only such suppliers (Khoa, 2026-11-02). The make counts only as the source states it: the catalog row (header, title), or for an
  // internet source the quote, plus the make the agent wrote when the saved page has it.
  const limited = origin === "cn" || origin === "other" || GROUP_ORIGIN.has(origin);
  if (limited || origin === "all") {
    if (limited) result.configs = (result.configs || []).filter((c) => {
      const e = c.engine;
      if (!e) return true;
      const page = e.src?.kind === "internet" && e.src.file ? norm(readWeb(e.src.file) || "") : "";
      const own = e.src?.kind === "catalog" ? sourceText(e.src) : `${e.src?.quote || ""} ${e.make && page.includes(norm(e.make)) ? e.make : ""}`;
      const o = CAT.originIn(`${e.model || ""} ${own || ""}`, e.model);
      const cnRow = (x) => sup.get(x.supplierId)?.country === "CN" && (sup.get(x.supplierId).specTables || []).some((t) => t.n === Number(x.n) && t.rows.some((l) => norm(l) === norm(x.line))
        && [...(t.header || []), x.line, t.title].join(" ").replace(/\s/g, "").toLowerCase().includes(String(e.model || "").replace(/\s/g, "").toLowerCase()));
      // Or the saved page of a supplier based in China (in the supplier DB or added by this run) names the engine.
      // The page must be that supplier's own (Codex R244, Khoa 09/12/2026): the engine's source is the supplier's (its id),
      // or its URL is on the supplier's website; a page of the engine alone with any supplier in China is not it.
      const hostOf = (u) => { try { return new URL(/^https?:/i.test(u) ? u : `https://${u}`).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; } };
      const ownPage = (x) => { const s = sup.get(x.supplierId), h = hostOf(e.src?.url || ""); return e.src?.supplierId === x.supplierId || (!!h && [s?.website, ...(s?.otherWebsites || [])].filter(Boolean).some((w) => { const k = hostOf(w); return !!k && (h === k || h.endsWith(`.${k}`)); })); };
      const cnWeb = (x) => !!page && sup.get(x.supplierId)?.country === "CN" && ownPage(x) && page.replace(/\s/g, "").includes(norm(e.model || "").replace(/\s/g, ""));
      const cnOffer = (x) => cnRow(x) || cnWeb(x);
      const viaCn = origin === "cn" && o === "other" && !!e.model && (c.suppliers || []).some(cnOffer);
      if (viaCn) c.suppliers = c.suppliers.filter(cnOffer);
      const drop = GROUP_ORIGIN.has(origin) ? !CAT.groupIn(`${e.model || ""} ${own || ""}`, e.model, origin) : origin === "cn" ? o !== "cn" && !viaCn : o !== "other";
      // A Baudouin model whose source names the make Weichai / 潍柴 (Codex R306, Khoa 09/12/2026): kept, but its G7 is
      // "cần xác nhận", never met (weichaiChecks); only a source naming "Baudouin" alone is G7.
      if (!drop && String(origin).startsWith("g7") && /weichai|潍柴/i.test(`${own || ""} ${e.make || ""}`)) e.weichaiAsk = true; else delete e.weichaiAsk;
      if (drop) problems.push(`#${c.rank}: động cơ ${e.model}${e.make ? ` (${e.make})` : ""} ${GROUP_ORIGIN.has(origin) ? `nguồn không cho thấy là hãng của nước ${GROUP_NAME[origin]}` : origin === "cn" ? (o === "other" ? "không phải hãng Trung Quốc và không có nhà cung cấp ở Trung Quốc chào" : "nguồn không ghi hãng") : "không rõ là hãng ngoài Trung Quốc"}, đã bỏ`);
      return !drop;
    });
    // G7 / G20: the suppliers too (Khoa, 2026-11-10). A supplier based outside the group is not suggested, and neither
    // is a configuration taken from such a supplier's table row or left with none of its suppliers: an assembler in
    // China offering a Cummins engine is not what a tender asking for G7 is to be answered with.
    // No G7 / G20 asked: the suppliers based in China, in the same way (Khoa, 2026-11-10), unless the HSMT wants
    // parts of the genset maker's own brand.
    // G7 / G20 asked of the parts only: the suppliers based in China too (partsOnlyOf).
    const partsOnly = partsOnlyOf(origin, hsmtText, sizing), brand = basis === "brand" && !partsOnly, gsOrigin = gensetOriginOf(origin, hsmtText, sizing), grp = groupSuppliers(suppliers, gsOrigin, !!sync, partsOnly, brand);
    if (partsOnly) result.originScope = "parts"; else delete result.originScope;
    if (gsOrigin !== origin) result.originGenset = gsOrigin; else delete result.originGenset;
    // Thương hiệu / xuất xứ G7 (Khoa, 2026-11-11): only when the origin was read from the HSMT (meta.json basis); a group
    // chosen on the web keeps the filter as before.
    if (GROUP_ORIGIN.has(origin) && !partsOnly && basis) result.originBasis = basis; else delete result.originBasis;
    if (grp) {
      const G = partsOnly ? "Trung Quốc" : groupName(origin), off = (id) => !!id && sup.has(id) && !grp.has(id), where = (id) => countryVi(sup.get(id)?.country);
      result.configs = result.configs.filter((c) => {
        // The genset the HSMT names (Khoa 2026-11-12): its sellers stay wherever they are based; the origin the HSMT asks
        // of it is checked as of any configuration (genset_origin).
        if (namedHere && NG.namedHit(c, namedHere, namedCtx)) return true;
        const from = [c.genset?.src, c.engine?.src].find((s) => s?.kind === "catalog" && off(s.supplierId));
        if (from) { problems.push(`#${c.rank}: cấu hình lấy từ dòng bảng của ${from.supplierId} (đặt tại ${where(from.supplierId)}, ngoài nhóm ${G}), đã bỏ`); return false; }
        const had = (c.suppliers || []).length;
        c.suppliers = (c.suppliers || []).filter((s) => {
          if (!off(s.supplierId)) return true;
          problems.push(`#${c.rank}: nhà cung cấp ${s.supplierId} đặt tại ${where(s.supplierId)}, ngoài nhóm ${G}, đã bỏ`);
          return false;
        });
        if (had && !c.suppliers.length) { problems.push(`#${c.rank}: không còn nhà cung cấp nào đặt tại nước ${G}, đã bỏ cấu hình`); return false; }
        return true;
      });
      const note = partsOnly ? `HSMT chỉ đòi động cơ / đầu phát / bộ điều khiển hãng ${GROUP_NAME[origin]}, không đòi cả tổ máy xuất xứ ${GROUP_NAME[origin]}: gợi ý nhà cung cấp đặt tại Trung Quốc chào các bộ phận hãng ${GROUP_NAME[origin]} (Khoa, 2026-11-10).` : origin === "all" ?"HSMT không đòi xuất xứ G7 / G20: chỉ gợi ý nhà cung cấp đặt tại Trung Quốc có động cơ, đầu phát, bộ điều khiển phù hợp (Khoa, 2026-11-10)." : brand ? `HSMT đòi thương hiệu ${G} (không nói nơi sản xuất): gợi ý nhà cung cấp đặt tại nước ${G} và tổ máy chính hãng ${G} sản xuất ngoài nhóm (nhà máy của chính hãng, hồ sơ NCC có liên kết tới hãng); nhà lắp ráp ở Trung Quốc vẫn không được gợi ý. Xuất xứ thực tế của tổ máy cần nhà cung cấp xác nhận.`
        : `HSMT đòi xuất xứ ${G}: chỉ gợi ý nhà cung cấp đặt tại nước ${G}; nhà lắp ráp ở Trung Quốc hay nước khác ngoài nhóm không được gợi ý dù chào động cơ, đầu phát, bộ điều khiển hãng ${G}.`;
      // One note of the kind: a check run again with another basis replaces it.
      result.notes = (result.notes || []).filter((n) => !/^HSMT đòi (xuất xứ|thương hiệu) /.test(n));
      if (!(result.notes || []).includes(note)) result.notes = [...(result.notes || []), note];
    }
    if (limited) result.origin = origin;
  }
  // Việt Nam (Khoa, 2026-11-11): no supplier based in Việt Nam and no set made or assembled there is suggested, whatever
  // the origin asked: a configuration taken from such a supplier's row, of a genset whose make / origin says Việt Nam,
  // or left with none of its suppliers is dropped.
  {
    const vnSup = (id) => !!id && sup.get(id)?.country === "VN";
    result.configs = (result.configs || []).filter((c) => {
      const from = [c.genset?.src, c.engine?.src].find((s) => s?.kind === "catalog" && vnSup(s.supplierId));
      if (from) { problems.push(`#${c.rank}: cấu hình lấy từ dòng bảng của ${from.supplierId} (đặt tại Việt Nam), đã bỏ`); return false; }
      if (BP.VN_WORD.test([c.genset?.make, c.genset?.maker, c.genset?.origin].filter(Boolean).join(" "))) { problems.push(`#${c.rank}: tổ máy hãng / xuất xứ Việt Nam, đã bỏ`); return false; }
      const had = (c.suppliers || []).length;
      c.suppliers = (c.suppliers || []).filter((s) => {
        if (!vnSup(s.supplierId)) return true;
        problems.push(`#${c.rank}: nhà cung cấp ${s.supplierId} đặt tại Việt Nam, đã bỏ`);
        return false;
      });
      if (had && !c.suppliers.length) { problems.push(`#${c.rank}: không còn nhà cung cấp nào ngoài Việt Nam, đã bỏ cấu hình`); return false; }
      return true;
    });
  }
  // (1) Đặc thù hãng động cơ: only engines of the make of the term (Khoa 18/11/2026: "chỉ gợi ý hãng đó"). The make as
  // the catalog reads the model (keptMakes), else the make the configuration writes when its source shows it; an engine
  // of no known make goes too. The genset the HSMT names stays (named-genset.mjs), as everywhere.
  if (result.engineTrait) {
    const want = norm(result.engineTrait.make), terms = result.engineTrait.terms.join(", ");
    const recMake = (m) => (built.engines || []).find((x) => x.key === CAT.keyOf(m || ""))?.make || "";
    result.configs = (result.configs || []).filter((c) => {
      if (namedHere && NG.namedHit(c, namedHere, namedCtx)) return true;
      const e = c.engine || {}, own = e.make && (recMake(e.model) ? sourcedMake("engine", e) : (sourceText(e.src, e.model) || "").includes(norm(e.make)));
      const makes = [...recMake(e.model).split(" / "), ...(own ? [e.make] : [])].map((m) => norm(m.trim())).filter(Boolean);
      if (makes.includes(want)) return true;
      problems.push(`#${c.rank}: HSMT ghi ${terms} ở yêu cầu động cơ (đặc thù động cơ ${result.engineTrait.make}), động cơ ${e.model || "?"} ${makes.length ? `hãng ${[...new Set(makes)].join(" / ")}` : "chưa rõ hãng"}, đã bỏ`);
      return false;
    });
    const note = `HSMT ghi ${terms} ở yêu cầu động cơ, là công nghệ riêng của ${result.engineTrait.make}: chỉ gợi ý động cơ ${result.engineTrait.make} (Khoa, 18/11/2026).`;
    // Already there: stays where it is, so that checking a saved result again does not move it.
    const isTraitNote = (n) => /^HSMT ghi .* ở yêu cầu động cơ, là công nghệ riêng của /.test(n);
    result.notes = (result.notes || []).includes(note) ? result.notes.filter((n) => n === note || !isTraitNote(n)) : [...(result.notes || []).filter((n) => !isTraitNote(n)), note];
  } else result.notes = (result.notes || []).filter((n) => !/^HSMT ghi .* ở yêu cầu động cơ, là công nghệ riêng của /.test(n));
  // (2) A genset found on the internet stays in the power band of the run's size (bandOf: 100–120%, to 30 kVA 100–140%), as
  // the candidates of the catalog do (Khoa 18/11/2026; IB2600612866: Denyo 13 kVA for 8.5 kVA). Only when the saved page
  // gives its power (webPowerOf); the genset the HSMT names stays.
  if (cap?.value > 0) {
    const b = bandOf(cap);
    result.configs = (result.configs || []).filter((c) => {
      if (namedHere && NG.namedHit(c, namedHere, namedCtx)) return true;
      const p = webPowerOf(c, readWeb);
      if (webInBand(p, cap)) return true;
      problems.push(`#${c.rank}: tổ máy ${c.genset?.model || "?"} tìm trên internet ${p.kVA} kVA${p.rating ? ` ${p.rating}` : ""}, ngoài dải ${b.text} của ${cap.value} ${cap.unit}, đã bỏ`);
      return false;
    });
  }
  // The genset the HSMT names is never the one cut by the limit: it goes before the equivalents (stable order otherwise).
  if (namedHere) { const nr = (c) => { const h = NG.namedHit(c, namedHere, namedCtx); return h === "model" ? 0 : h === "make" ? 1 : 2; }; result.configs = (result.configs || []).map((c, i) => [c, nr(c), i]).sort((x, y) => x[1] - y[1] || x[2] - y[2]).map(([c]) => c); }
  // Hai bản bộ điều khiển: each copy right under its configuration, BEFORE the cut (Khoa was told a last make may be pushed
  // out). An earlier check's copies go first, and one the agent already wrote (same engine, alternator, controller) is not doubled.
  // A copy only takes a free place of the 8: it never pushes out a configuration the agent checked (điều phối 21/11/2026;
  // IB2600603983 00:43Z: two copies pushed out Baudouin 6M33G825/5 + DSE7420 MKII). Copies that meet as many communication
  // parts as the main one go first, `weaker` ones after; one with no place is named on its configuration (`offerNote`).
  // One controller under two names (DSE7320 on a supplier's line, DSE7320 MKII on the maker's sheet) is the same one.
  // Cấu hình ghép (goi-y-8-cau-hinh PR 1): không sinh bản sao, không chiếm chỗ của 8 cấu hình agent (PR 2 gộp một danh sách).
  const composedList = (result.configs || []).filter((c) => c.composed);
  const twinBases = (result.configs || []).filter((c) => !c.ctlTwin && !c.composed);
  const ctlKeysOf = (m) => new Set([CAT.keyOf(m || ""), ...factsFor(facts, "controller", m || "").map((f) => CAT.keyOf(f.sheetModel || ""))].filter(Boolean));
  // Cờ GENBID_COMPOSED (goi-y-8-cau-hinh PR 3, Khoa 08/12/2026): không còn bản sao BĐK. Bản "BĐK NCC chào" bỏ hẳn (cấu hình ghép
  // ưu tiên BĐK NCC chào); bản "BĐK thấp nhất đủ" thành ghi chú trên thẻ (`lowCtlNote`), không chiếm suất trong 8.
  const one = composedOn();
  const twinPairs = twinBases.map((c) => {
    markOfferedMain(c);
    if (one) { lowCtlNote(c, ctlLowTwinOf(c)); return { c, t: null }; }
    const t = ctlTwinOf(c) || ctlLowTwinOf(c);
    if (!t) return { c, t: null };
    const tk = ctlKeysOf(t.controller.model);
    const same = (o) => CAT.keyOf(o.engine?.model || "") === CAT.keyOf(t.engine.model) && CAT.keyOf(o.alternator?.model || "") === CAT.keyOf(t.alternator?.model || "") && !!o.controller?.model && [...ctlKeysOf(ctlModelOf(o.controller))].some((k) => tk.has(k));
    return { c, t: twinBases.some(same) ? null : t };
  });
  // Cờ GENBID_COMPOSED (goi-y-8-cau-hinh PR 2): không cắt 8 ở đây; rankConfigs xếp theo điểm và giữ 8.
  let twinRoom = one ? Infinity : Math.max(0, MAX_CONFIGS - twinBases.length);
  const twinKept = new Set();
  for (const p of [...twinPairs.filter((x) => x.t && !x.t.ctlTwin.weaker), ...twinPairs.filter((x) => x.t?.ctlTwin.weaker)]) if (twinRoom > 0) { twinRoom--; twinKept.add(p); }
  for (const p of twinPairs) {
    if (!p.c.controller || one) continue;
    if (p.t && !twinKept.has(p)) p.c.controller.offerNote = `Phương án khác, chưa thành cấu hình riêng vì đã đủ ${MAX_CONFIGS} cấu hình: ${p.t.controller.model} (${p.t.ctlTwin.by.length ? `NCC ${p.t.ctlTwin.by.join(", ")} chào` : "theo tài liệu hãng, NCC chưa chào"}).`;
    else delete p.c.controller.offerNote;
  }
  result.configs = twinPairs.flatMap((p) => (twinKept.has(p) ? [p.c, p.t] : [p.c]));
  if (!one) for (const c of result.configs.slice(MAX_CONFIGS)) droppedAs(result, c, `ngoài ${MAX_CONFIGS} cấu hình đầu của danh sách`);
  result.configs = one ? [...result.configs, ...composedList] : [...result.configs.slice(0, MAX_CONFIGS), ...composedList];
  for (const c of result.configs) for (const s of c.suppliers || []) if (s.why) s.why = plainWhy(s.why);
  copyModelChecks(result.configs, sourceText);
  // Kiểm tra tổ hợp (2026-11-10): what the HSMT says about site, overload, load step and load types, read once.
  const combo = hsmtCombo(hsmtText, result.requirements || []);
  comboNotes(result, combo);
  // Đầu phát theo datasheet hãng (dau-phat-hang B, Khoa 20/11/2026): before the sources of each part are read below.
  // ghep-dau-phat-bo-trong: an alternator the code places on a row naming none is first scored on a copy with the same alternator
  // rules as below (sheet attributes, AVR / standards, voltage regulation, the maker's sheet figures, maker list kVA / make, model).
  const altTry = (t, need) => {
    const reqs = result.requirements || [], attrs = ratingsFor(RT.attr, t.alternator?.model).filter((a) => phaseFits(a, setPhaseOf(t))), af = factsOf(t, "alternator");
    altDocChecks(t, reqs, attrs); vregChecks(t, reqs, af); altAttrChecks(t, reqs, attrs, af);
    makerSheetChecks(t, reqs, { engine: [], alternator: af }, { hsmtCompr });
    makerAltChecks(t, reqs, need, { sourcesDir }); altModelChecks(t, reqs);
    return [...new Set((t.checks || []).filter((x) => x.part === "alternator" && (x.status === "not_met" || (x.parts || []).some((q) => q.status === "not_met"))).map((x) => x.item))];
  };
  // The row of a one-model sheet (no `u.line`: its src.line is one of `u.lines.rows`, IB2600626251 #7 "| Engine Model | 4TNV98"), for that fill.
  const sheetUseOf = (src, engine) => (src?.kind !== "catalog" ? null : ((built.engines || []).find((e) => e.key === CAT.keyOf(engine || ""))?.uses || [])
    .find((u) => !u.line && u.supplierId === src.supplierId && Number(u.n) === Number(src.n) && (u.lines?.rows || []).some((l) => CAT.keyOf(l) === CAT.keyOf(src.line || ""))) || null);
  const altNeed = makerAltFix(result, { suppliers, RT, built, rowOf, sheetUseOf, hsmtText, cap, sync, problems, sourcesDir, altFill, altTry });
  // Giá trị một nguồn (one-source-4) of the configurations' engine / alternator / controller: a check resting on one is held
  // as "cần xác nhận" below (oneSourceChecks); the bản ghi are read only, never facts.
  const onePartKey = (c, p) => (c[p]?.model ? `${p}:${CAT.keyOf(p === "controller" ? ctlModelOf(c.controller) : c[p].model)}` : null);
  const oneOf = oneSourceOf(oneSource ?? readOneSource(), new Set(result.configs.flatMap((c) => ["engine", "alternator", "controller"].map((p) => onePartKey(c, p)).filter(Boolean))), { facts, suppliers, sourcesDir });
  const oneRecsOf = (c) => ["engine", "alternator", "controller"].flatMap((p) => oneOf.get(onePartKey(c, p)) || []).map((x) => x.rec);
  for (const c of result.configs) {
    const texts = {}, oneRecs = oneRecsOf(c);
    // A main controller the agent chose from its maker's datasheet, which no supplier of the configuration offers
    // (bdk-amf, Khoa 20/11/2026 "2"): labelled as such by code; its source is that datasheet table (sourceText "maker").
    if (c.controller) {
      if (c.controller.src?.kind === "maker" && sup.get(c.controller.src.supplierId)?.role === "controller_maker") { c.controller.fromMaker = true; c.controller.label = c.controller.offeredMain?.label || CM.CTL_ALT_LABEL; }
      else { delete c.controller.fromMaker; if (c.controller.label === CM.CTL_ALT_LABEL) delete c.controller.label; }
      // ten-bdk-dung-may: a controller taken from a supplier's sentence not for this machine is no "NCC chào" (rfqOf asks it).
      const so = ctlSrcOffer(c);
      if (so && !so.offer) c.controller.used = { by: so.supplierId, kind: so.kind, label: CO.generalNote(so.supplierId, so.model) };
      else delete c.controller.used;
    }
    for (const part of ["engine", "alternator", "genset", "controller"]) {
      const p = c[part];
      if (!p) continue;
      texts[part] = sourceText(p.src, p.model);
      if (!texts[part]) { p.unverified = true; problems.push(`#${c.rank} ${part} ${p.model}: không tìm thấy nguồn (${p.src?.kind || "?"})`); continue; }
      // The code's copy names the controller as the catalog reads it (DSE7320), its supplier's line may write it otherwise ("Deepsea 7320").
      const twinNamed = part === "controller" && !!c.ctlTwin && p.src?.kind === "controller" && CAT.controllersIn(p.src.line || "").some((x) => x.model && CAT.keyOf(x.model) === CAT.keyOf(p.model));
      if (!twinNamed && (!p.fromMaker || part === "controller") && !texts[part].includes(norm(p.model).replace(/\s+/g, " ")) && !texts[part].replace(/\s/g, "").includes(norm(p.model).replace(/\s/g, ""))) { p.unverified = true; problems.push(`#${c.rank} ${part}: model ${p.model} không có trong nguồn`); }
      if (p.src?.kind === "internet" && p.src.quote && !texts[part].includes(norm(p.src.quote))) { p.unverified = true; problems.push(`#${c.rank} ${part}: câu trích web không có trong trang đã lưu`); }
      // A controller's make may come from its model code (DSE… is Deep Sea, HGM… SmartGen), as web/catalog.js reads it.
      const makeOfCode = part === "controller" && CAT.controllersIn(p.model).some((x) => x.model && x.brand === p.make);
      if (p.make && !makeOfCode && !p.fromMaker && !sourcedMake(part, p) && !texts[part].includes(norm(p.make).split(/[\s-]/)[0])) { problems.push(`#${c.rank} ${part}: hãng ${p.make} không ghi trong nguồn`); p.makeUnverified = true; }
    }
    // The configuration's genset sheet (gensetSheetOf): every block of it may be quoted, for any part of that genset.
    const sheet = sheetOfConfig(c, (id) => sup.get(id)), sf = sheetFacts(sheet);
    if (sheet) texts.sheet = norm(sheetText(sheet));
    // A grouped requirement (the controller's protections, measurements...: Khoa 2026-11-03) has one part per function;
    // each part is checked here like a check of its own, then the group is put back together.
    const groups = new Set();
    // A part the code changed in an earlier check of this result (commWords / commModules) is the agent's answer again.
    for (const x of c.checks || []) { CM.commRestore(x); for (const p of x.parts || []) CM.commRestore(p); }
    const isComm = (x) => x.part === "controller" && (reqs.get(norm(x.group ? x.group.item : x.item))?.code || x.code) === "ctl_comm";
    c.checks = (c.checks || []).flatMap((x) => {
      // Every function the requirement lists is a part of its check: one the agent left out is "unclear", so a group
      // checked on 7 of its 10 functions is not "met".
      const want = (reqs.get(norm(x.item))?.parts || []).filter((p) => p?.item);
      // A "not met" group the agent split into parts gets its missing parts too (Codex R248); one with no parts keeps its
      // "not met" whole (adding only "unclear" parts would lose it).
      if (want.length && (x.status !== "not_met" || x.parts?.length)) {
        const have = new Set((x.parts || []).map((p) => norm(p.item)));
        const miss = want.filter((p) => !have.has(norm(p.item)));
        if (miss.length) x.parts = [...(x.parts || []), ...miss.map((p) => ({ item: p.item, status: "unclear", offered: "", note: "Chưa kiểm chức năng này." }))];
      }
      if (!Array.isArray(x.parts) || !x.parts.length) return [x];
      groups.add(x);
      return x.parts.map((p) => ({ ...p, item: `${x.item}: ${p.item}`, part: x.part, level: x.level, hsmtQuote: "", group: x, name: p.item }));
    });
    for (const x of c.checks) {
      // A check held for a one-source value by an earlier check of this result: the agent's met / not met again.
      oneSourceRelease(x);
      // Số của NCC khác (stdOtherChecks) do lượt check trước ghi: gỡ, chấm lại từ đầu.
      stdOtherRelease(x);
      // "Cần xác nhận đời" ComAp (ctlGenChecks) do lượt check trước ghi: trả lại kết quả cũ, chấm lại từ đầu.
      ctlGenRelease(x);
      // "confirm" is the code's (confirmChecks below), never the agent's: one written by the agent, or by an earlier check
      // of this result, is "unclear" again until confirmChecks decides.
      if (x.status === "confirm") { x.status = "unclear"; delete x.confirm; if (x.licensed) { delete x.licensed; delete x.licensedNote; delete x.ask; } }
      const reasons = [], rq = reqs.get(norm(x.group ? x.group.item : x.item));
      x.level = (rq?.level || x.level) === "option" ? "option" : "core";
      if (!PARTS.includes(x.part)) x.part = rq?.part || "genset";
      // A check the code wrote (byCode: sync, overload rule, cosφ = kW/kVA...) rests on the code's rule: it has no
      // source quote to verify, and re-checking a saved result must not call it "chưa khớp nguồn". The flag is stripped
      // from the agent's own answer on entry (checkDir, mergeChecked), so an agent cannot use it to skip this.
      if (x.byCode) continue;
      if (x.hsmtQuote && !inHsmt(x.hsmtQuote)) reasons.push("câu trích HSMT");
      else if (x.status === "met" || x.status === "not_met") { const off = thresholdOff(x, rq); if (off) reasons.push(off); }
      // factSrc: a figure of this configuration's engine or alternator read from another row or datasheet that names
      // the same model. Only those figures (not the genset ones of that row) may be quoted from it.
      let fact = null;
      if (x.factSrc) {
        const mine = factsOf(c, x.part).filter((f) => f.supplierId === x.factSrc.supplierId && Number(f.n) === Number(x.factSrc.n) && norm(f.line) === norm(x.factSrc.line));
        if (!mine.length) reasons.push("factSrc không phải dòng ghi thông số của model này");
        else fact = { text: norm(mine[0].text), nums: mine.flatMap((f) => numbersLoose(f.value)) };
        // A controller written without its generation ("DSE7320") read from the datasheet of the current one ("DSE7320 MKII").
        if (mine[0]?.version) {
          x.version = mine[0].version;
          x.note = withVersionNote(x.note, `Nguồn là datasheet ${mine[0].version}; nhà cung cấp ghi ${c[x.part].model}, cần xác nhận đời (MK) của bộ điều khiển.`);
          const gap = `Xác nhận đời bộ điều khiển: ${c[x.part].model} hay ${mine[0].version}.`;
          if (!(c.gaps || []).includes(gap)) c.gaps = [...(c.gaps || []), gap];
          // What another generation lacks the one offered may have ("HGM6110N without RS485", the HGM6110NC has it):
          // not a "not met" until the generation is known (2026-11-03 regression run).
          if (x.status === "not_met") { x.status = "unclear"; x.note = `${x.note} Code ghi: datasheet đời khác thiếu chức năng này nên tính là chưa rõ, không phải không đạt.`; }
        }
      }
      const src = texts[x.part] || texts.genset || texts.engine || texts.alternator;
      // One-source (one-source-4): a quote of a bản ghi of this configuration's models that none of its own sources has, or a
      // bản ghi's URL in the check. Its quote counts as a source quote below; the status is held at the end (oneSourceChecks).
      const one = oneHitOf(oneRecs, x, Object.values(texts).filter(Boolean));
      if (one) {
        const urls = [...new Set(one.recs.map((r) => r.url))];
        x.oneSource = { ids: one.recs.map((r) => r.id), url: urls.join(" "), level: Math.max(...one.recs.map((r) => Number(r.level) || 3)) };
      }
      // Conversions: recomputed here from web/conversions.js; each input must be in the source / HSMT quote, a standard
      // constant of that formula, or the result of an earlier conversion of this check.
      const calc = [], used = [];
      for (const cv of x.conversions || []) {
        const r = CONV.compute(cv);
        if (r.error) { reasons.push(`quy đổi: ${r.error}`); cv.invalid = true; continue; }
        const f = CONV.FORMULAS[cv.formula];
        // The formula's own constants (1000, 120, √3 written as 1,732...) may appear in the offered text.
        used.push(...numbersIn(f.label.replace(/(\d),(\d+)/g, "$1.$2")), ...(f.label.includes("√3") ? [3, 1.73, 1.732] : []));
        for (const i of cv.inputs || []) {
          const v = Number(i.value);
          if (i.from === "source" && !numbersLoose(x.sourceQuote).includes(v)) reasons.push(`đầu vào ${i.name} = ${i.value} không có trong câu trích nguồn`);
          else if (i.from === "hsmt" && !numbersLoose(x.hsmtQuote).includes(v)) reasons.push(`đầu vào ${i.name} = ${i.value} không có trong câu trích HSMT`);
          else if (i.from === "calc" && !calc.some((c) => CONV.matches(v, c))) reasons.push(`đầu vào ${i.name} = ${i.value} không phải kết quả quy đổi trước`);
          else if (!["source", "hsmt", "calc", "standard"].includes(i.from)) reasons.push(`đầu vào ${i.name} không ghi lấy từ đâu`);
          const st = f.standard?.[i.name];
          used.push(...(i.from === "standard" && st ? [st.min, st.max] : [v]));
        }
        const stated = Array.isArray(cv.value) ? cv.value : cv.value != null ? [Number(cv.value)] : [];
        if (stated.some((v) => !CONV.matches(v, r.value))) reasons.push(`kết quả quy đổi ${cv.formula} ghi sai`);
        Object.assign(cv, { value: r.value, unit: f.unit, label: f.label, basis: f.basis });
        calc.push(r.value);
      }
      if (x.status === "met" || x.status === "not_met") {
        if (!x.sourceQuote) reasons.push("thiếu câu trích nguồn");
        else if (x.factSrc && !fact) { /* already a reason */ }
        else {
          const all = fact ? [fact.text] : Object.values(texts).filter(Boolean);
          // A one-source quote: the numbers offered must be of the bản ghi it is quoted from (value and conditions, which
          // the code read from the page's column titles), not any number of the quoted row.
          const oneQ = !fact && one?.byQuote.length ? one.byQuote : null;
          if (!oneQ && !all.some((t) => t.includes(norm(x.sourceQuote)))) reasons.push("câu trích nguồn");
          else {
            // Every number offered is in the source quote (from a factSrc: in the model's own figures on that line), is
            // an input of a conversion, or is a recomputed result.
            // From a table whose models run across: only the label and the model's own column of the quoted row.
            const col = !fact && !oneQ && ["genset", "engine", "alternator"].map((p) => c[p] && columnOf(c[p].src, c[p].model)).find(Boolean);
            const qrow = col && col.t.rows.map(CAT.cellsOf).find((cs) => norm(cs.join(" | ")).includes(norm(x.sourceQuote).replace(/^\|\s*/, "")) || norm(x.sourceQuote).includes(norm(cs[0] || "-")));
            const quoted = qrow ? `${qrow[0]} ${qrow[qrow.length - col.off] ?? ""}` : x.sourceQuote;
            const oneNums = (r) => (r.value && typeof r.value === "object" ? Object.values(r.value) : [r.value]).flatMap((v) => numbersLoose(String(v ?? "")));
            const nums = oneQ ? oneQ.flatMap(oneNums) : fact ? fact.nums.filter((v) => numbersLoose(x.sourceQuote).includes(v)) : numbersLoose(quoted);
            const ok = (v) => nums.includes(v) || used.includes(v) || calc.some((c) => CONV.matches(v, c));
            // The configuration's own model names ("8 kVA (cột CP198FE)") are not figures.
            const models = ["engine", "alternator", "genset", "controller"].map((p) => c[p]?.model).filter((m) => m && /\d/.test(m));
            const offered = models.reduce((s, m) => s.split(m).join(" "), String(x.offered ?? ""));
            for (const v of numbersIn(offered.replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2"))) if (!ok(v)) { reasons.push(`số ${v}`); break; }
          }
        }
        // The power of a rating is that rating's column of the row (web/catalog.js reads it from the header): a "Prime"
        // check offering only the row's standby figures quotes numbers that are in the row, so the test above passes it.
        const rating = x.status === "met" && x.part === "genset" && ratingOf(x), row = rating && rowOf(c.genset?.src || c.engine?.src);
        const want = row?.power?.[rating];
        if (want) {
          const off = numbersLoose(x.offered), others = Object.entries(row.power).filter(([k]) => k !== rating).flatMap(([, p]) => [p.kVA, p.kW]).filter((v) => v != null && v !== want.kVA && v !== want.kW);
          if (!off.includes(want.kVA) && !off.includes(want.kW) && off.some((v) => others.includes(v))) reasons.push(`số công suất không phải cột ${rating} của dòng bảng (${[want.kVA && `${want.kVA} kVA`, want.kW && `${want.kW} kW`].filter(Boolean).join(" / ")})`);
        }
        // A figure the sources of this model give differently is not "met" (e.g. 14 L on one page, 10.8 on another).
        const list = factsOf(c, x.part), line = norm(x.factSrc?.line || c[x.part]?.src?.line || "");
        // Only the figures the check offers: quoted in sourceQuote and stated in `offered` (a number of it, or its words).
        const bad = factConflicts(list), q = norm(x.sourceQuote), off = norm(x.offered), offNums = numbersLoose(x.offered);
        const offers = (f) => { const n = numbersLoose(f.value); return n.length ? n.some((v) => offNums.includes(v)) : off.includes(norm(f.value)); };
        const hit = line ? [...new Set(list.filter((f) => norm(f.line) === line && q.includes(norm(f.value)) && offers(f) && bad.has(f.key)).map((f) => f.key))] : [];
        if (hit.length && x.status === "met") {
          x.status = "unclear"; x.conflict = true;
          x.note = [x.note, `Các nguồn ghi khác nhau: ${hit.map((k) => `${CAT.SPEC[k]?.vi || RATED_VI[k] || k} ${bad.get(k).join(" / ")}`).join("; ")}. Cần nhà cung cấp xác nhận.`].filter(Boolean).join(" ");
        }
      }
      if (!src && x.status !== "unclear") reasons.push("nguồn");
      // A "met" an earlier check lowered to "unclear" is no longer compared with its source (only met / not_met are): it
      // is still a point that did not match, reported with the reasons written then.
      const lowered = x.unverified && x.status === "unclear" ? LOWERED_NOTE.exec(x.note || "")?.[1] : null;
      if (reasons.length || lowered) {
        x.unverified = true;
        // "Không đạt" the code cannot check against its source is not a sure fault either (Codex R249, Khoa 09/12/2026).
        if (x.status === "met" || x.status === "not_met") { const was = x.status === "met" ? "đạt" : "không đạt"; x.status = "unclear"; x.note = [x.note, `Code chưa tìm thấy nguyên văn (${reasons.join(", ")}) nên chưa tính là ${was}.`].filter(Boolean).join(" "); }
        problems.push(`#${c.rank} ${x.item}: ${lowered || reasons.join(", ")}`);
      }
      // Truyền thông (Q5, Khoa 20/11/2026): a part that names 4G / Ethernet / BMS... is met only when its quote says it.
      if (isComm(x)) CM.commWords(x, factsOf(c, "controller"));
      // Yêu cầu đặc biệt về BĐK chấm theo bản chuẩn (việc C, Khoa duyệt 03/12/2026; ctl-req.mjs): chỉ khi được truyền ctlStd.
      if (ctlStd && x.part === "controller" && c.controller?.model) ctlStdApply(c, x);
      // An "unclear" whose source has a line about it: the agent wrote "Nguồn không ghi" for the event log of a DSE8610
      // whose datasheet says "The event log records 250 events" (2026-11-03). The code does not judge the line; it
      // names it, the agent reads it (check prints it) and the web shows it.
      const h = x.status === "unclear" && !x.byCode && hintFor(c, x);
      if (h) { x.hint = h; hints.push(`#${c.rank} ${x.item}: ${h.where} có dòng: ${JSON.stringify(h.line)}${h.factSrc ? ` — factSrc ${JSON.stringify(h.factSrc)}` : ""}`); }
    }
    // Q4: the modules (NCC chưa chào) that make the configuration's communication parts met; Q1: the other controllers the
    // supplier's line offers, each with its best modules, as "Phương án khác đạt tương đương".
    if (c.controller?.model) {
      const ctlF = factsOf(c, "controller");
      // The copy with the offered controller (ctlTwin): the agent read no datasheet of it, so a communication part whose every
      // function is on that controller's own datasheet is met by code, quoting the line; the modules below do the rest.
      if (c.ctlTwin) for (const x of c.checks.filter((y) => isComm(y) && y.status !== "met")) {
        const e = CM.commEval(x.name || x.item, ctlF, []);
        if (!e.subs.length || !e.per.every((p) => p.by)) continue;
        const first = e.per[0], also = e.per.slice(1).map((p) => ({ sub: p.sub.k, supplierId: p.f.supplierId, n: p.f.n, line: p.line }));
        Object.assign(x, { status: "met", byCode: true, offered: e.per.map((p) => p.sub.k).join(", "), sourceQuote: first.line, factSrc: { supplierId: first.f.supplierId, n: first.f.n, line: first.f.line }, note: `Code đọc trên datasheet ${c.controller.model}.`, ...(also.length ? { alsoQuotes: also } : {}) });
        delete x.hint; delete x.unverified; delete x.wordsMissing;
      }
      CM.commModules(c, c.checks.filter(isComm), ctlF, compatOf(ctlModelOf(c.controller), ctlF), modFacts);
      ctlAlternatives(c, result.requirements || []);
      // A function the controller's manual lists as optional / configuration-dependent: "confirm" with the manual's line (bdk-manual-2).
      CM.ctlOptions(c.checks.filter((y) => y.group && y.part === "controller"), ctlF, ctlOptRows);
    } else if (c.controller) { delete c.controller.modules; delete c.controller.alternatives; delete c.controller.altLine; }
    if (groups.size) c.checks = c.checks.flatMap((x) => {
      if (!x.group) return [x];
      const g = x.group, parts = c.checks.filter((y) => y.group === g);
      if (parts[0] !== x) return [];
      g.parts = parts.map(({ group, name, item, part, level, ...p }) => ({ ...p, item: name }));
      Object.assign(g, { part: x.part, level: x.level });
      // Met only when every function is met; one not met makes the group not met.
      const st = (s) => g.parts.filter((p) => p.status === s).map((p) => p.item);
      g.status = st("not_met").length ? "not_met" : st("met").length === g.parts.length ? "met" : "unclear";
      g.offered = `Đạt ${st("met").length}/${g.parts.length}`;
      g.note = [st("not_met").length && `Không đạt: ${st("not_met").join(", ")}.`, st("unclear").length && `Chưa rõ: ${st("unclear").join(", ")}.`, st("confirm").length && `Cần NCC xác nhận: ${st("confirm").join(", ")}.`].filter(Boolean).join(" ");
      delete g.sourceQuote; delete g.factSrc;
      g.unverified = g.parts.some((p) => p.unverified) || undefined;
      if (g.hsmtQuote && !inHsmt(g.hsmtQuote)) {
        g.unverified = true; problems.push(`#${c.rank} ${g.item}: câu trích HSMT`);
        if (g.status === "met") g.status = "unclear";
      }
      return [g];
    });
    // Suppliers: only ids of the supplier DB, each with a row of its own tables that names this engine (and alternator).
    const squash = (s) => norm(s).replace(/\s/g, "");
    c.suppliers = (c.suppliers || []).filter((s) => {
      if (sup.has(s.supplierId)) return true;
      problems.push(`#${c.rank}: nhà cung cấp ${s.supplierId} không có trong hệ thống, đã bỏ`);
      return false;
    }).slice(0, 3);
    for (const s of c.suppliers) {
      const t = (sup.get(s.supplierId).specTables || []).find((x) => x.n === Number(s.n) && x.rows.some((l) => norm(l) === norm(s.line)));
      const row = t ? squash([...(t.header || []), s.line, t.title].join(" ")) : "";
      if (!t) { s.unverified = true; problems.push(`#${c.rank}: dòng bảng của ${s.supplierId} không có trong CSDL`); continue; }
      if (c.engine?.model && !row.includes(squash(c.engine.model)) && !fromLineOf({ kind: "catalog", supplierId: s.supplierId, n: s.n, line: s.line }, c.engine.model)) { s.unverified = true; problems.push(`#${c.rank}: dòng của ${s.supplierId} không ghi động cơ ${c.engine.model}`); }
      s.hasAlternator = !!c.alternator?.model && row.includes(squash(c.alternator.model));
      // ten-bdk-dung-may (Khoa 13/12/2026): the supplier offers the controller only when its row (table, title), the page of this
      // one machine or a sentence for the whole range of the page names it (ctl-offer.mjs); a model written without the
      // generation counts (CM.ctlKey: "DSE7320" for DSE7320 MKII, asked by ctlNameApply). Its record's sentence about another
      // machine or a general one: `ctlUse` "other" / "general" ("NCC có dùng …, chưa rõ cho máy này, cần hỏi").
      delete s.ctlUse; delete s.ctlAs;
      const ck = c.controller?.model && CM.ctlKey(ctlModelOf(c.controller));
      if (ck) {
        const cls = offerIdx().forRow({ supplierId: s.supplierId, n: s.n, line: s.line, engineKey: CAT.keyOf(c.engine?.model || ""), genset: c.genset?.model || "" }).filter((x) => CM.ctlKey(x.entry.model) === ck);
        const hit = cls.find((x) => CO.isOffer(x.kind));
        s.hasController = row.includes(squash(c.controller.model)) || !!hit;
        if (!s.hasController && cls.length) s.ctlUse = cls.some((x) => x.kind === "other") ? "other" : "general";
        const as = hit?.entry.model || cls[0]?.entry.model;
        if (as && CAT.keyOf(as) !== CAT.keyOf(c.controller.model)) s.ctlAs = as;
      } else s.hasController = false;
    }
    c.checks = (c.checks || []).filter((x) => !isSyncItem(x.item));
    const row = rowOf(c.genset?.src || c.engine?.src), altAttrs = ratingsFor(RT.attr, c.alternator?.model).filter((a) => phaseFits(a, setPhaseOf(c)));
    stdChecks(c, result.requirements || [], row);
    fuelChecks(c, result.requirements || [], row, factsOf(c, "engine"));
    powerChecks(c, result.requirements || [], row);
    pfChecks(c, result.requirements || [], row);
    currentChecks(c, result.requirements || [], row);
    freqChecks(c, result.requirements || [], row, [...altAttrs.filter((a) => a.key === "poles"), ...factsOf(c, "alternator").filter((f) => /\bpoles?\b|số cực|极数/i.test(f.label || ""))]);
    sheetChecks(c, result.requirements || [], { sheet, facts: sf, named: namedHere, hit: namedHere ? NG.namedHit(c, namedHere, namedCtx) : null, supOf: (id) => sup.get(id) });
    if (sync) {
      // The make of each part: as the configuration writes it, as the catalog reads the model, or from the model code.
      const recMake = (list, m) => (list || []).find((x) => x.key === CAT.keyOf(m || ""))?.make || "";
      const fam = {
        engine: c.engine && familyOf(c.engine.make, recMake(built.engines, c.engine.model), c.engine.model),
        alternator: c.alternator && familyOf(c.alternator.make, recMake(built.alternators, c.alternator.model), c.alternator.model),
        controller: c.controller && familyOf(c.controller.make, c.controller.model, ...CAT.controllersIn(c.controller.model || "").map((x) => x.brand)),
      };
      // The genset maker: the make the configuration gives its genset, else a genset maker among its suppliers whose
      // name is a make (Cummins Power Generation, Weichai Power...). An assembler or a trader is not one.
      // An assembler (its name is no make) makes at most the parts whose make is not known.
      const makers = [...(c.genset?.make && familyOf(c.genset.make) ? [{ name: c.genset.make, fam: familyOf(c.genset.make) }] : []),
        ...(c.suppliers || []).filter((s) => !s.unverified).map((s) => sup.get(s.supplierId)).filter((r) => r && r.role !== "distributor").map((r) => ({ name: r.names?.en || r.id, fam: gensetMakerOf(r) }))];
      c.checks.unshift(syncCheck(sync, fam, makers, { engine: c.engine?.model, alternator: c.alternator?.model, controller: c.controller?.model }));
    }
    // (5) The controller term the HSMT names (Khoa 18/11/2026): met when the configuration's controller or a source of it
    // names the term (raw texts: a short acronym is matched case-sensitively); a controller of the term's make whose sources
    // do not say it is unclear (the supplier confirms: AmpSentry is a function of a PowerCommand; nothing is inferred, the
    // coordinator agreed 18/11/2026 and told Khoa); any other controller, or none, is not met (câu 2 (a)).
    c.checks = (c.checks || []).filter((x) => !isTraitCtlItem(x));
    if (trait.controllers.length) {
      const k = c.controller || {}, page = k.src?.kind === "internet" && k.src.file ? readWeb(k.src.file) || "" : "";
      const raws = [k.model, k.make, k.src?.line, k.src?.quote, page, ...factsOf(c, "controller").map((f) => f.line)].filter(Boolean);
      const brands = [k.make, ...CAT.controllersIn(k.model || "").map((x) => x.brand)].filter(Boolean).map(norm);
      const named = k.model ? `${k.make ? `${k.make} ` : ""}${k.model}` : "";
      const out = trait.controllers.map((t) => {
        const base = { item: TRAIT_CTL_ITEM(t.term), requirement: `Bộ điều khiển có ${t.term} (của ${t.makeName}) như HSMT nêu`, hsmtQuote: t.line, offered: named || "Không có bộ điều khiển có nguồn", part: "controller", level: "core", byCode: true, trait: t.term };
        if (k.model && raws.some((s) => ET.termHit(t.term, s))) return { ...base, status: "met", note: `Code ghi: bộ điều khiển ${named} là / có ${t.term}.` };
        if (k.model && brands.some((b) => b.includes(norm(t.makeName)))) return { ...base, status: "unclear", note: `Code ghi: bộ điều khiển ${named} của ${t.makeName} nhưng nguồn không ghi ${t.term}: cần nhà cung cấp xác nhận.` };
        // "… hoặc tương đương" (bo-khong-dat, Khoa 13/12/2026): bộ điều khiển hãng khác không phải "không đạt" (cấu hình bị bỏ), mà
        // chưa rõ: NCC chứng minh tương đương. Không có bộ điều khiển vẫn không đạt.
        if (k.model && t.equivalent) return { ...base, status: "unclear", note: `Code ghi: HSMT nêu ${t.term} (${t.makeName}) hoặc tương đương; bộ điều khiển ${named} cần nhà cung cấp chứng minh tương đương.` };
        return { ...base, status: "not_met", note: `Code ghi: HSMT nêu đích danh ${t.term} (${t.makeName}); ${named ? `bộ điều khiển ${named} không phải ${t.term}` : "cấu hình không có bộ điều khiển"}.` };
      });
      c.checks = [...out, ...c.checks];
    }
    // (6) Fuel (Khoa 20/11/2026): a configuration whose catalog rows (the c.suppliers lines) say gas / gasoline for a diesel
    // HSMT (or the other way round) is "không đạt" at the engine (dropped by dropNotMet since 13/12/2026); a row with no fuel written says
    // nothing. Only rows of the catalog: the code writes nothing about an engine found on the internet.
    c.checks = (c.checks || []).filter((x) => !x?.fuelRule);
    {
      const fh = fuelOfHsmt(technicalPart(hsmtText || ""));
      const bad = fh.fuel ? (c.suppliers || []).filter((s) => !s.unverified).map((s) => rows.get(`${s.supplierId}|${Number(s.n)}|${CAT.keyOf(s.line || "")}`)).filter((u) => fuelOff(fh.fuel, u?.fuel)) : [];
      if (bad.length) {
        const kind = (f) => (f === "gas" ? "khí" : f === "gasoline" ? "xăng" : f === "diesel" ? "diesel" : "xăng / khí"), want = fh.fuel === "diesel" ? "diesel" : kind(fh.fuel);
        const u = bad[0];
        c.checks.unshift({ item: "Nhiên liệu (HSMT)", requirement: `Nhiên liệu của tổ máy: ${want} (${fh.why})`, hsmtQuote: fh.stated ? fh.why : "", offered: `Dòng bảng của ${u.supplierId} ghi ${kind(u.fuel)}`, part: "engine", level: "core", byCode: true, fuelRule: true, status: "not_met", note: `Code ghi: dòng catalog ${u.supplierId} [${u.n}] ${u.fuelWhy || ""} (mức ${u.fuelFrom || "?"}); HSMT ${fh.stated ? "nêu" : "không nêu nhiên liệu nên coi là"} ${want}.` });
      }
    }
    engineSheetChecks(c, result.requirements || [], c.engine?.model ? engSheets.get(CAT.keyOf(c.engine.model)) : null, ratingsFor(RT.alt, c.alternator?.model), row);
    confirmChecks(c, result.requirements || []);
    freqAskCheck(c, result.requirements || [], row, built, sup);
    altDocChecks(c, result.requirements || [], altAttrs);
    vregChecks(c, result.requirements || [], factsOf(c, "alternator"));
    altAttrChecks(c, result.requirements || [], altAttrs, factsOf(c, "alternator"));
    makerSheetChecks(c, result.requirements || [], { engine: factsOf(c, "engine"), alternator: factsOf(c, "alternator") }, { hsmtCompr });
    comprChecks(c, result.requirements || [], factsOf(c, "engine"), { hsmtCompr, comprReq: comprRun.req });
    govChecks(c, result.requirements || [], factsOf(c, "engine"));
    khoaRules(c, result.requirements || [], row, { origin });
    originChecks(c, result, result.originGenset || origin, sup);
    madeChecks(c, result.requirements || [], row, built);
    weichaiChecks(c, result.requirements || []);
    altMakeAskChecks(c, result.requirements || [], row, built);
    makerCtlChecks(c, result.requirements || []);
    makerAltChecks(c, result.requirements || [], altNeed, { sourcesDir });
    altSheetChecks(c, result.requirements || []);
    altModelChecks(c, result.requirements || []);
    if (namedHere) NG.brandLicensedChecks(c, result.requirements || [], namedHere, NG.namedHit(c, namedHere, namedCtx), (id) => sup.get(id));
    comboChecks(c, { combo, row: rowOf(c.genset?.src || c.engine?.src), engFacts: [...factsOf(c, "engine"), ...ratingsFor(RT.eng, c.engine?.model)], altFacts: factsOf(c, "alternator"), altRatings: ratingsFor(RT.alt, c.alternator?.model), altKva: c.alternator?.model ? altKva.get(CAT.keyOf(c.alternator.model)) || [] : [], reqs: result.requirements || [], phase: setPhaseOf(c) });
    // Last of all: a met / not met resting on a one-source value is "cần xác nhận" (Khoa 24/11/2026: never met).
    oneSourceChecks(c);
    // Sau cùng: check động cơ còn "chưa rõ" mà bản chuẩn có số của NCC khác cùng model (cham-so-ncc-khac, Khoa 07/12/2026).
    stdOtherChecks(c, result.requirements || [], stdOther || result.stdOther || null);
    // Sau cùng: ComAp AMF25 / AMF20 không ghi đời → mọi đạt / không đạt về chức năng BĐK là "cần xác nhận đời" (comap-tach-doi).
    ctlGenChecks(c);
    // R247: check lũy đẳng: không thêm lại câu đã có.
    const NO_SUP_GAP = "Chưa có nhà cung cấp nào trong hệ thống có dòng bảng chào đúng cấu hình này.";
    if (!c.suppliers.length && !(c.gaps || []).includes(NO_SUP_GAP)) c.gaps = [...(c.gaps || []), NO_SUP_GAP];
  }
  clarifyOf(result, hsmtText, combo, problems, { scan: !sized });
  // Tổ máy HSMT nêu đích danh: c.named / c.equivalent, result.named, result.namedWarn and its question (after clarifyOf,
  // which rebuilds the code's questions).
  NG.markNamed(result, namedHere, { ...namedCtx, problems });
  for (const c of result.configs) orderChecks(c, result.requirements || []);
  for (const c of result.configs) ctlNameApply(c);
  syncMarkNote(result);
  if (!result.configs.length && !result.message) result.message = "Không có động cơ và đầu phát nào trong hệ thống hay trên internet đáp ứng đủ yêu cầu của HSMT.";
  return { result, problems, hints };
}
// check() runs again on results it already wrote (keepFound, restoreWeb), so what it writes must not pile up
// (check-luy-dang, 22/11/2026: 15 of 17 saved runs changed on a second check).
const LOWERED_NOTE = /Code chưa tìm thấy nguyên văn \((.*?)\) nên chưa tính là (?:không )?đạt\./;
const VERSION_NOTE = /\s*Nguồn là datasheet [^;]*; nhà cung cấp ghi [^,]*, cần xác nhận đời \(MK\) của bộ điều khiển\./g;
// One sentence about the controller's generation, where the first one stood (a saved note may hold it many times).
function withVersionNote(note, sentence) {
  let first = true;
  const out = String(note || "").replace(VERSION_NOTE, (m) => { if (!first) return ""; first = false; return `${/^\s/.test(m) ? " " : ""}${sentence}`; });
  return first ? [note, sentence].filter(Boolean).join(" ") : out;
}
// The order of a configuration's checks: those the code always puts first, then by requirement, then the rest by part
// and name. Without it a check written again (the alternator's, when one is chosen from its maker's datasheet) moves.
function orderChecks(c, reqs) {
  const at = new Map();
  reqs.forEach((r, i) => { const k = norm(r.item || ""); if (!at.has(k)) at.set(k, i); });
  // NO_CONTROLLER first of all: rankConfigs writes it at the very top after this runs.
  const first = (x) => x.fuelRule || isSyncItem(x.item) || isTraitCtlItem(x);
  const keyOf = (x) => (x.item === NO_CONTROLLER ? -2 : first(x) ? -1 : at.get(norm(x.item || "")) ?? Infinity);
  c.checks = (c.checks || []).map((x, i) => ({ x, i, k: keyOf(x) })).sort((a, b) => {
    if (a.k !== b.k) return a.k < b.k ? -1 : 1;
    if (a.k === Infinity) { const t = `${a.x.part || ""}|${a.x.item || ""}`.localeCompare(`${b.x.part || ""}|${b.x.item || ""}`, "vi"); if (t) return t; }
    return a.i - b.i;
  }).map((e) => e.x);
}
// "N điểm … đã đánh dấu ⚠" counts the marks the result holds, so that it says the same however often it is checked and
// leaves out a configuration rankConfigs dropped. One note, where it stood.
const MARK_NOTE = /^Kiểm tra bằng code: \d+ điểm chưa khớp nguồn/;
function syncMarkNote(result) {
  const marked = (list) => (list || []).filter((x) => x?.unverified).length;
  let n = marked(result.requirements);
  for (const c of result.configs || []) {
    n += marked(PARTS.map((p) => c[p])) + marked(c.suppliers) + marked(c.checks);
    for (const x of c.checks || []) n += marked(x.parts);
  }
  const text = `Kiểm tra bằng code: ${n} điểm chưa khớp nguồn, đã đánh dấu ⚠.`, notes = result.notes || [], i = notes.findIndex((x) => MARK_NOTE.test(x));
  if (i < 0) { if (n) result.notes = [...notes, text]; return; }
  result.notes = notes.flatMap((x, j) => (j === i ? (n ? [text] : []) : MARK_NOTE.test(x) ? [] : [x]));
}
// The agent's summary counts the configurations it wrote; the code may drop some after (IB2600612866, 2026-11-17: the
// summary said 6 with a Kubota J112, the list showed 5). The summary's count follows the list, and a note says which
// configuration went and why (the code's own "#<rank>: … đã bỏ" lines, else the dedupe / per-make limit of rankConfigs).
export const cfgKey = (c) => [c.genset?.model, c.engine?.model, c.alternator?.model].map((x) => CAT.keyOf(x || "")).join("|");
export const cfgName = (c) => [c.genset?.make || c.engine?.make, c.genset?.model || c.engine?.model].filter(Boolean).join(" ") || `#${c.rank}`;
// The reason code dropped each configuration (check's cut to 8, rankConfigs' dedupe / ceilings / keepEight), by cfgKey, for
// noteDropped (điều phối 13/12/2026, IB2600603983: the Baudouin composed configuration went out of the 8 by its score while the
// note said "trùng cấu hình khác hoặc vượt số cấu hình mỗi hãng động cơ"). The first reason of a key stays.
const DROP_WHY = new WeakMap();
export function droppedAs(result, c, why) {
  if (!DROP_WHY.has(result)) DROP_WHY.set(result, new Map());
  const m = DROP_WHY.get(result), k = cfgKey(c);
  if (!m.has(k)) m.set(k, why);
}
export const droppedWhy = (result, c) => DROP_WHY.get(result)?.get(cfgKey(c)) || null;
// A score of scoreOf in words: the "không đạt" and "chưa rõ" of the core groups, then the options'.
export const scoreWords = (s) => `${s[0] + s[1]} không đạt, ${s[3] + s[4]} chưa rõ${s[5] + s[6] ? ` (tuỳ chọn: ${s[5]} không đạt, ${s[6]} chưa rõ)` : ""}${s[2] ? ", NCC chưa xác minh" : ""}`;
export function noteDropped(given, result, problems = []) {
  const left = new Set((result.configs || []).map(cfgKey));
  // sua-1697 mục 5: the code placed / took off the alternator of a row naming none (altAuto, makerAltFix): the same configuration by
  // genset + engine, whatever alternator the agent wrote.
  const ge = (k) => String(k || "").split("|").slice(0, 2).join("|");
  // One given configuration per such configuration (two of the agent's with one genset + engine, one dropped: still said).
  const altBy = new Map();
  for (const c of result.configs || []) if (c.alternator?.altFill || (c.gaps || []).some((g) => /^Đầu phát ghép: code (thử \d+ ứng viên|gỡ )/.test(g))) altBy.set(ge(cfgKey(c)), (altBy.get(ge(cfgKey(c))) || 0) + (left.has(cfgKey(c)) && given.some((g) => g.key === cfgKey(c)) ? 0 : 1));
  const gone = given.filter((g) => { if (left.has(g.key)) return false; const n = altBy.get(ge(g.key)) || 0; if (n) { altBy.set(ge(g.key), n - 1); return false; } return true; });
  if (!gone.length) return;
  const n = (result.configs || []).length;
  const why = (g) => {
    const p = problems.filter((x) => g.rank != null && x.startsWith(`#${g.rank}:`) && /đã bỏ/.test(x)).map((x) => x.replace(/^#\d+:\s*/, ""));
    return p.length ? p.join("; ") : DROP_WHY.get(result)?.get(g.key) || "code bỏ khi kiểm kết quả, không ghi được lý do riêng";
  };
  if (result.summary) {
    const re = new RegExp(`\\b${given.length}(\\s+cấu hình)`);
    if (re.test(result.summary)) result.summary = result.summary.replace(re, `${n}$1`);
    result.summary += ` (Code đã bỏ ${gone.map((g) => g.name).join(", ")} sau khi agent viết tóm tắt này; danh sách còn ${n} cấu hình.)`;
  }
  // Bỏ vì không đạt (dropNotMet): đã có ghi chú "Đã bỏ N cấu hình không đạt …", không ghi lý do "trùng / vượt trần" sai cho nó.
  const notMet = new Set((result.dropped || []).map((d) => d.key));
  result.notes = [...(result.notes || []), ...gone.filter((g) => !notMet.has(g.key)).map((g) => `Code đã bỏ cấu hình ${g.name} agent đề xuất: ${why(g)}.`)];
}
export function checkDir(dir, suppliers, added = [], origin) {
  const meta = fs.existsSync(path.join(dir, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")) : {};
  const result = JSON.parse(fs.readFileSync(path.join(dir, "result.json"), "utf8"));
  // result.json is the agent's own answer: `byCode` is the code's flag, never the agent's (see check()).
  stripAgentCodeFlags(result.requirements); for (const c of result.configs || []) stripAgentCodeFlags(c.checks);
  // A supplier added from the internet: its rows were numbered in newCatalog.json, renumbered when added.
  for (const a of added) if (a.nmap) for (const c of result.configs || []) for (const s of c.suppliers || []) { if (a.from && s.supplierId === a.from) s.supplierId = a.supplierId; if (s.supplierId === a.supplierId && a.nmap[s.n] != null) s.n = a.nmap[s.n]; }
  if (added.length) result.catalogAdded = added.map(({ nmap, ...a }) => a);
  const readWeb = (f) => { const p = path.join(dir, f); return p.startsWith(path.join(dir, "web")) && fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; };
  const hsmtText = fs.readFileSync(path.join(dir, "hsmt.txt"), "utf8");
  const given = (result.configs || []).map((c) => ({ rank: c.rank, key: cfgKey(c), name: cfgName(c) }));
  // Số của NCC khác (prep ghi std-other.json khi lượt dùng bản chuẩn): giữ trong kết quả đúng phần các động cơ của cấu hình, để mọi
  // lần check sau (keepFound, Tìm NCC, restoreWeb) chấm lại y vậy. Không có tệp (lượt đường cũ): kết quả không mang.
  delete result.stdOther;
  const sop = path.join(dir, "std-other.json");
  if (fs.existsSync(sop)) {
    const all = JSON.parse(fs.readFileSync(sop, "utf8")), o = {};
    for (const c of result.configs || []) { const k = c.engine?.model ? CAT.keyOf(c.engine.model) : null; if (k && all[k]) o[k] = all[k]; }
    if (Object.keys(o).length) result.stdOther = o;
  }
  // Bản chuẩn BĐK của lượt (prep ghi ctl-std.json khi cờ GENBID_STD_CTL bật và cổng cho dùng; việc C bước 2): không tệp = như main.
  const ctlStd = SC.readRunFile(dir);
  // Cấu hình ghép của lượt (prep ghi composed.json khi cờ GENBID_COMPOSED bật): không tệp = agent không được viết cấu hình ghép.
  const cp = path.join(dir, "composed.json"), composed = fs.existsSync(cp) ? JSON.parse(fs.readFileSync(cp, "utf8")) : null;
  // PR 3d: đầu phát ghép của lượt (prep ghi alt-fill.json khi cờ GENBID_COMPOSED bật và có ứng viên); không tệp = như PR 3c.
  const afp = path.join(dir, "alt-fill.json"), altFill = fs.existsSync(afp) ? JSON.parse(fs.readFileSync(afp, "utf8")) : undefined;
  const out = check(result, { hsmtText, suppliers, readWeb, origin, basis: meta.basis, sized: !!meta.sized, sizing: meta.sizing || null, cap: meta.cap || null, composed, ...(ctlStd ? { ctlStd } : {}), ...(altFill ? { altFill } : {}) });
  out.ctlStd = ctlStd;
  rankConfigs(out.result);
  noteDropped(given, out.result, out.problems);
  // The analysis' technical lines the requirements may have missed (Khoa, 2026-11-06), for the agent to read again.
  const specs = fs.existsSync(path.join(dir, "specs.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "specs.json"), "utf8")) : [];
  out.uncovered = uncoveredSpecs(specs, out.result.requirements);
  // Requirement codes the HSMT's technical part names on a line that no requirement carries (reqcodes.mjs).
  out.missing = missingCodes(technicalPart(hsmtText), out.result.requirements);
  return out;
}
// Requirements the agent may leave out (2026-11-06 audit of 8 suggestions against their analysis: the controller's whole
// section, the set's origin, "đồng bộ thương hiệu", ISO 8528 / prototype certificates, tank and noise were missed in
// some). A line of the analysis' technicalSpecs about the set, engine, alternator or controller whose topic no
// requirement mentions. Topics by keywords; a line about delivery, warranty, documents, ATS, cables... is not one.
const SPEC_TOPICS = [
  ["bộ điều khiển", /điều\s*khiển|controller|\bAMF\b|modbus|RS-?485|nhật\s*ký|event\s*log|hiển\s*thị|bảo\s*vệ/i],
  ["đồng bộ thương hiệu / OEM", /đồng\s*bộ\s*(0?\d|hai|ba|thương|cùng|bởi|từ|chính)|cùng\s*(một\s*)?(hãng|thương\s*hiệu|nhãn\s*hiệu|nhà\s*sản\s*xuất)|\bOEM\b/i],
  ["xuất xứ / nhãn hiệu", /xuất\s*xứ|nguyên\s*chiếc|nhãn\s*hiệu|\bhãng\b|thương\s*hiệu|\bmodel\b/i],
  ["prototype", /prototype|thử\s*nghiệm\s*mẫu|type\s*test/i],
  ["tiêu chuẩn tổ máy", /ISO\s*(8528|3046)|IEC\s*60034|\bEN\s*\d|\bCE\b|class\s*G\d|cấp\s*vận\s*hành/i],
  ["bồn nhiên liệu", /(bồn|bình|thùng)\s*(dầu|nhiên\s*liệu)/i], ["độ ồn", /độ\s*ồn|dB\s*\(?A/i], ["kích thước / khối lượng", /kích\s*thước|khối\s*lượng|trọng\s*lượng/i],
  ["tiêu hao nhiên liệu", /tiêu\s*hao/i], ["công suất", /công\s*suất|\bkVA\b|\bkW\b/i], ["nhận tải / quá tải", /nhận\s*tải|quá\s*tải/i],
  ["động cơ", /động\s*cơ|xi\s*lanh|xy\s*lanh|tăng\s*áp|turbo|điều\s*tốc|phun|làm\s*mát|tỷ\s*số\s*nén|tỉ\s*số\s*nén|khởi\s*động/i],
  ["đầu phát", /đầu\s*phát|cách\s*điện|\bIP\s?\d|\bAVR\b|kích\s*từ|sóng\s*hài|THD|ổ\s*đỡ|chổi\s*than/i],
  ["khí thải", /khí\s*thải|emission|\bTier\b|\bStage\b|Euro/i], ["nhiệt độ môi trường", /nhiệt\s*độ\s*(môi\s*trường|làm\s*việc)|°C/i],
];
const SPEC_NOT = /hồ\s*sơ|thông\s*tin|phụ\s*kiện|quản\s*lý\s*chất\s*lượng|bảo\s*hành|bảo\s*trì|đào\s*tạo|vận\s*chuyển|lắp\s*đặt|bàn\s*giao|tài\s*liệu|catalogue|\bCO\b|\bCQ\b|hải\s*quan|\bATS\b|cáp|đầu\s*cốt|ống\s*(luồn|thoát|xả)|tiếp\s*địa|phụ\s*tùng|vật\s*tư|nhân\s*sự|tiến\s*độ|số\s*lượng|năm\s*sản\s*xuất|tình\s*trạng|mới\s*100|thử\s*(tải|nghiệm)|kiểm\s*(tra|định)|nghiệm\s*thu|chạy\s*thử|vỏ\s*(chống|cách|giảm)|sơn|khung|giảm\s*thanh|nạp\s*lần|ắc\s*quy|phạm\s*vi|đại\s*(diện|lý)|ủy\s*quyền|dịch\s*vụ/i;
// The coverage of the HSMT in code, apart from what the agent read (read guard, điều phối 2026-11-12): checkDir's
// `missing` (a requirement code a line of the HSMT's technical part names that no requirement carries) and `uncovered`
// (an analysis line whose topic no requirement mentions) went only to the CLI; and a requirement some configuration has
// no check of. Notes only: no status is changed (rankConfigs already counts a core requirement without a check as unclear).
// Short on the web (điều phối 2026-11-12: Khoa dislikes long warnings): a count and the first 3 names, ≤ NOTE_MAX.
export const NOTE_MAX = 300;
const few = (names) => { const n = [...new Set(names.map((x) => String(x).replace(/\s*\(.*?\)\s*/g, " ").replace(/\s+/g, " ").trim()))]; return n.slice(0, 3).join("; ") + (n.length > 3 ? ` và ${n.length - 3} điểm khác` : ""); };
export const capNote = (s) => (s.length <= NOTE_MAX ? s : s.slice(0, NOTE_MAX - 1).replace(/\s+\S*$/, "") + "…");
// A missing code worth the web (điều phối 2026-11-12, IB2600592684: "bảo hành ≥ 1000 giờ chạy" read as "Đo lường,
// hiển thị"): of the engine, alternator or genset, on an HSMT line with a measured figure (a number and its unit). The
// rest goes to the console only.
const MEASURE = /\d\s*(?:kva|kw|kvar|v\b|vac|vdc|hz|a\b|vòng|v\/p|rpm|l\b|lít|lit\b|dm3|cm3|cc\b|db|°\s*c|độ\s*c|mm|cm\b|m3|kg|tấn|bar|kpa|mpa|%|xi\s*lanh|xy\s*lanh|cyl|g\/kwh|l\/h|lít\/giờ)/i;
// "mới 100%" (new goods) is no measurement.
export const webMissing = (missing = []) => missing.filter((m) => { const l = String(m.line || "").normalize("NFC").replace(/mới\s*100\s*%/gi, ""); return ["engine", "alternator", "genset"].includes(m.part) && MEASURE.test(l); });
export function coverNotes(result, { missing: all = [], uncovered = [] } = {}) {
  const notes = [], missing = webMissing(all);
  if (missing.length) notes.push(`HSMT có ${missing.length} điểm code dò thấy mà danh sách yêu cầu chưa có (có thể nhầm): ${few(missing.map((m) => m.item))}.`);
  if (uncovered.length) notes.push(`Phân tích HSMT có ${uncovered.length} dòng thông số chưa có yêu cầu: ${few(uncovered.map((u) => u.replace(/^- /, "").split(":")[0]))}.`);
  const reqs = (result?.requirements || []).filter((r) => r.item && !r.byCode && !r.unverified);
  const lack = [];
  for (const c of result?.configs || []) {
    const have = new Set((c.checks || []).map((x) => norm(x.item)));
    const miss = reqs.filter((r) => r.level !== "option" && !have.has(norm(r.item))).map((r) => r.item);
    if (miss.length) lack.push(`#${c.rank ?? "?"} (${miss.join(", ")})`);
  }
  if (lack.length) notes.push(`${lack.length} cấu hình chưa có điểm đối chiếu cho yêu cầu chính (tính là chưa rõ): ${lack.slice(0, 3).join("; ")}${lack.length > 3 ? "…" : ""}.`);
  return notes.map(capNote);
}
export function uncoveredSpecs(specs, reqs) {
  const have = (reqs || []).map((r) => `${r.item} ${r.requirement || ""} ${(r.parts || []).map((p) => p.item).join(" ")}`).join("\n");
  const out = [];
  for (const s of specs || []) {
    const t = `${s.item || ""}: ${s.requirement || ""}`;
    // Nor a line the analysis says the HSMT does not state ("Độ ồn: Không nêu trong tài liệu").
    if (SPEC_NOT.test(s.item || "") || /^\W*không\s*(nêu|có|ghi)/i.test(s.requirement || "")) continue;
    const topics = SPEC_TOPICS.filter(([, re]) => re.test(t));
    const miss = topics.filter(([, re]) => !re.test(have));
    if (miss.length) out.push(`- ${t.slice(0, 220)} [chưa có yêu cầu về: ${miss.map(([n]) => n).join(", ")}]`);
  }
  return out;
}
// The order of the configurations and of their suppliers, set in code (Khoa, 2026-11-02): the engine and the
// controller first, then the alternator and the genset as a whole; options (tank, size, noise...) come last. In each
// group a "not met" weighs more than a supplier that fits, which weighs more than an "unclear"; a core requirement with
// no check counts as unclear, so a configuration checked on fewer points is not ranked higher. Ties: an engine of a
// Chinese make first (Khoa, 2026-11-05), then the agent's order.
// Đồng bộ thương hiệu weighs with the engine and the controller: it decides their makes (Khoa, 2026-11-06).
const groupOf = (x) => (x.level === "option" ? 2 : x.part === "engine" || x.part === "controller" || x.item === SYNC_ITEM ? 0 : 1);
export function scoreOf(c, reqs = []) {
  const n = [[0, 0], [0, 0], [0, 0]], seen = new Set();
  for (const x of c.checks || []) {
    seen.add(norm(x.item));
    const g = groupOf(x);
    // A group of controller functions counts each function (2026-11-03 regression run: a controller meeting 4 of 30
    // ranked above one meeting 26 of 30, both being one "unclear" group).
    // "confirm" (chosen when ordering / a document to send: confirmChecks) is not an "unclear": the model is not in doubt.
    // A function the manual lists as optional (ctlOption) still counts as unclear: whether this unit has it is the open point.
    // Số của NCC KHÁC cùng model (stdOther, #1339 "theo NCC khác, cần xác nhận") cũng tính như chưa rõ (Khoa 08/12/2026): nguồn của chính cấu hình chưa ghi.
    for (const p of x.parts?.length ? x.parts.map((q) => ({ ...q, unverified: q.unverified || x.unverified })) : [x]) {
      // ComAp ghi không đời (ctlGen, comap-tach-doi): "cần xác nhận đời" cũng tính như chưa rõ.
      if (p.status === "not_met") n[g][0]++; else if ((p.status !== "confirm" || p.ctlOption || p.stdOther || p.ctlGen) && (p.status !== "met" || p.unverified)) n[g][1]++;
    }
  }
  for (const r of reqs) if (!seen.has(norm(r.item)) && !confirmKindOf(r)) n[groupOf(r)][1] += r.parts?.length || 1;
  const fits = (c.suppliers || []).some((s) => !s.unverified) ? 0 : 1;
  return [n[0][0], n[1][0], fits, n[0][1], n[1][1], n[2][0], n[2][1]];
}
// Xuất xứ G7 / G20 read from the HSMT (originBasis "origin", Khoa 2026-11-11): the filter keeps only suppliers based in
// the group, but a Cummins of DCEC is still made in China, so every configuration asks for the CO (where the engine,
// alternator and genset are made); and the requirement "Xuất xứ tổ máy" (genset_origin) is met by the code when a
// supplier of the configuration is based in a country of the group (its country in the supplier DB). Outside the group
// the code writes nothing (no rule for it yet). Thương hiệu ("brand") asks for no CO: the HSMT does not ask where.
// R306: the engine's G7 / brand origin check of a Baudouin model its source writes as Weichai is "cần xác nhận"
// (document), not met; idempotent (weichaiHold: a later run finding it unclear puts it back).
export function weichaiChecks(c, reqs = []) {
  if (!c.engine?.weichaiAsk) return c;
  const items = new Set(reqs.filter((r) => r.code === "engine_origin" || r.code === "genset_origin").map((r) => norm(r.item)));
  for (const x of c.checks || []) {
    if (!items.has(norm(x.item)) || !(x.status === "met" || (x.weichaiHold && x.status === "unclear"))) continue;
    x.was = x.was || x.status; x.weichaiHold = true; x.status = "confirm"; x.confirm = "document";
    x.note = `${String(x.note || "").replace(/\s*Nguồn ghi hãng Weichai[^.]*\.$/, "")} Nguồn ghi hãng Weichai cho model Baudouin ${c.engine.model}: thương hiệu G7 cần NCC xác nhận.`.trim();
  }
  return c;
}
export function originChecks(c, result, origin, sup) {
  delete c.originAsk;
  if (result.originBasis !== "origin" || !GROUP_ORIGIN.has(origin)) return c;
  const G = GROUP_NAME[origin], inGroup = (s) => CAT.COUNTRY_GROUP[origin].includes(s?.country);
  c.originAsk = [{ part: "genset", item: `Xuất xứ ${G} (CO)`, requirement: `Xuất xứ ${G}`, kind: "document", status: "confirm", ask: "Gửi CO hoặc nêu nước sản xuất của động cơ, đầu phát và tổ máy" }];
  const r = (result.requirements || []).find((q) => q.code === "genset_origin");
  // Only a supplier whose offered row was found (Codex R250): an unverified line gives no "met".
  const s = (c.suppliers || []).filter((x) => !x.unverified).map((x) => sup.get(x.supplierId)).find(inGroup);
  if (!r || !s) return c;
  const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
  if (x && (x.status === "met" || x.status === "not_met") && !x.unverified) return c;
  const check = { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: `Nhà cung cấp ${s.names?.en || s.id} đặt tại ${countryVi(s.country)}`, part: "genset", level: r.level || "core", status: "met", byCode: true,
    note: `Code ghi: nhà cung cấp tổ máy đặt tại nước thuộc nhóm ${G} (hồ sơ nhà cung cấp); nơi sản xuất động cơ, đầu phát cần CO.` };
  if (x) { delete x.unverified; delete x.hint; Object.assign(x, check); } else c.checks = [...(c.checks || []), check];
  return c;
}
// Xuất xứ động cơ / đầu phát / bộ điều khiển (engine_origin, alt_origin, ctl_origin) asked of a group as the place it is
// made (Khoa 2026-11-16/17: "phân biệt rõ thương hiệu và nơi sản xuất"): the code decides from the part's source row
// (catalog.js madeIn: the row, its column titles, the page title; for an internet part the quote): a place outside
// the group (a Chinese plant: DCEC, SME, Stamford Wuxi…) is not met; a place in the group, or the country Khoa settled on
// for the make (Deep Sea, Stamford, Leroy-Somer…), is met; nothing written is "Cần chứng từ" (CO), whatever the agent
// judged from the make. The group is the one the requirement names ("G7, EU", "G20"). A brand asked ("Thương hiệu
// thuộc các nước G7"): the agent's met / not met stays, an open check is decided below (nhóm G). A requirement that names
// no group stays the agent's.
const MADE_CODES = { engine_origin: "engine", alt_origin: "alternator", ctl_origin: "controller" };
export function madeBasisOf(t) {
  const s = String(t || "").replace(/\s+/g, " "), G = /\bG\s?-?(7|20)\b/;
  for (const cl of s.split(/;\s*|\.\s+(?=[A-ZÀ-Ỹ])/)) {
    if (!G.test(cl) || NOT_PART_RULE.test(cl)) continue;
    const g = cl.search(G), cut = cl.lastIndexOf(":", g), value = cl.slice(cut + 1), label = cut >= 0 ? cl.slice(0, cut) : "";
    const b = placeOrBrand(value) || placeOrBrand(label.slice(label.lastIndexOf(":") + 1));
    if (b) return b;
  }
  return null;
}
// Nhóm nước một yêu cầu xuất xứ / thương hiệu đòi (doc-nen-xuat-xu 13/12/2026; IB2600594596 cỡ 400 "Xuất xứ: G7/ASIA hoặc tương
// đương" từng đọc thành G7 nên động cơ làm tại Trung Quốc bị không đạt oan, rồi bị bỏ): G7 / G20 (+ EU), cộng các vùng / nước
// liệt kê CÙNG vế với chữ G7 / G20 (vế cắt như ruleClausesOf, CLAUSE_CUT): ASIA / Asian / châu Á, ASEAN, BRICS, các nước gọi tên
// (Việt Nam, Hàn Quốc, Trung Quốc, Ấn Độ, Nga…), trừ nước đứng sau "trừ / ngoài / không" ("G20 trừ Trung Quốc"). "hoặc tương đương" /
// "tương đương G7" / "tương đương hoặc ưu việt hơn" cùng vế → `open`: nơi ngoài nhóm không chứng minh được là không đạt (cần xác
// nhận). Vế khác không tính ("Thương hiệu Cummins, Perkins hoặc tương đương, xuất xứ G7" là G7). null khi chữ không có G7 / G20.
// { grp, also: [mã nước], open, label } (label: "G7 / ASIA (hoặc tương đương)").
const ASIA_C = ["CN", "JP", "KR", "IN", "ID", "TH", "VN", "MY", "SG", "PH", "TW", "KH", "LA", "MM", "BN", "BD", "PK", "LK", "MN"];
const ASEAN_C = ["BN", "KH", "ID", "LA", "MY", "MM", "PH", "SG", "TH", "VN"];
const REQ_ALSO = [
  ["ASIA", /\basian?\b|ch[âa]u\s*[áa](?![\p{L}])/iu, ASIA_C], ["ASEAN", /\basean\b|đ[ôo]ng\s*nam\s*[áa](?![\p{L}])/iu, ASEAN_C], ["BRICS", /\bbrics\b/i, ["BR", "RU", "IN", "CN", "ZA"]],
  ["Việt Nam", /vi[ệe]t\s*nam/i, ["VN"]], ["Hàn Quốc", /h[àa]n\s*qu[ốo]c|\bkorea/i, ["KR"]], ["Trung Quốc", /trung\s*qu[ốo]c|\bchina\b/i, ["CN"]],
  ["Ấn Độ", /(?<![\p{L}])[ấa]n\s*đ[ộo](?![\p{L}])|\bindia\b/iu, ["IN"]], ["Nga", /\bnga\b|\brussia/i, ["RU"]], ["Thái Lan", /th[áa]i\s*lan|thailand/i, ["TH"]],
  ["Singapore", /singapore/i, ["SG"]], ["Malaysia", /malaysia/i, ["MY"]], ["Indonesia", /indonesia/i, ["ID"]], ["Đài Loan", /đ[àa]i\s*loan|taiwan/i, ["TW"]],
  ["Úc", /(?<![\p{L}])[úu]c(?![\p{L}])|australia/iu, ["AU"]], ["Thổ Nhĩ Kỳ", /th[ổo]\s*nh[ĩi]\s*k[ỳy]|turkey|t[üu]rkiye/i, ["TR"]],
];
const REQ_OPEN = /t[ưu][ơo]ng\s*(?:đ[ưu][ơo]ng|t[ựu])|equivalent|[ưu]u\s*vi[ệe]t\s*h[ơo]n/i;
const REQ_NOT_BEFORE = /(?:tr[ừu]|ngo[àa]i|kh[ôo]ng(?:\s*(?:ph[ảa]i|bao\s*g[ồo]m|ch[ấa]p\s*nh[ậa]n))?|except|excluding|lo[ạa]i\s*tr[ừu])\s*(?:c[áa]c\s*)?(?:n[ưu][ớo]c\s*)?$/i;
// Theo từng vế (xuat-xu-theo-ve, soát #1639 mục 4, 13/12/2026):
// (1) Ngoặc ví dụ / khuyến nghị không thuộc nhóm nước: "Thương hiệu từ các nước EU hoặc G7 (khuyến nghị Kubota, Perkins … hoặc
//     tương đương)" (IB2400224420, IB2500598824, IB2600027651) là G7 / EU chặt. Chữ G7 chỉ nằm trong ngoặc mà "tương đương" đứng ngoài
//     là tương đương của model: "ComAp Intelite-NT (nhập khẩu chính hãng G7), 18500 hoặc tương đương" (IB2400115378). Ngoặc nói về
//     hàng chào ("EU/G7 (nhà thầu được chào hàng tương đương hoặc ưu việt hơn)", IB2300127113) vẫn mở.
// (2) Chỉ lấy vế của đúng bộ phận đang chấm (`part`: engine / alternator / controller): "Máy phát điện: EU/G7/Việt Nam. Trong đó động
//     cơ, đầu phát, bộ điều khiển: EU/G7." (IB2400104800, IB2500159012) cho động cơ là EU/G7; vế không nêu bộ phận nào áp cho mọi bộ
//     phận; nhãn của dòng (chữ tới dấu ":" cuối trước chữ G7 / G20 đầu) không tính là vế nêu bộ phận. Nhiều vế cùng áp là các điều
//     kiện CÙNG phải đạt: mở khi MỌI vế mở, nước thêm là nước MỌI vế cho ("Nhà sản xuất EU/G7 hoặc tương đương; xuất xứ thuộc nhóm
//     các nước G7", IB2500570880: G7 chặt).
// (3) Phủ định đứng SAU tên vùng / nước ("EU/G7 (Asian không chấp nhận)", "Trung Quốc: không chấp nhận") không cho vùng đó.
const REQ_EXAMPLE = /\(\s*(?:khuy[ếe]n\s*(?:ngh[ịi]|kh[íi]ch)|v[íi]\s*d[ụu]|vd\b|nh[ưu]\s|ch[ẳa]ng\s*h[ạa]n|tham\s*kh[ảa]o|g[ợo]i\s*[ýy]|[ưu]u\s*ti[êe]n|e\.?\s*g\.|such\s+as|recommend)[^()]*\)/giu;
const REQ_NOT_AFTER = /^[\s:)(\-–]*(?:l[àa]\s*)?(?:kh[ôo]ng\s*(?:đ[ưu][ợo]c\s*)?(?:ch[ấa]p\s*nh[ậa]n|cho\s*ph[ée]p|nh[ậa]n|s[ửu]\s*d[ụu]ng)|b[ịi]\s*lo[ạa]i|lo[ạa]i\s*tr[ừu]|not\s+(?:accepted|acceptable|allowed)|excluded)/i;
const REQ_PARTS = { engine: /đ[ộo]ng\s*c[ơo]|\bengine/i, alternator: /đ[ầa]u\s*ph[áa]t|c[ủu]\s*ph[áa]t|alternator/i, controller: /đi[ềe]u\s*khi[ểe]n|controller/i };
function reqClauseOf(cl) {
  const G = /\bG\s?-?(7|20)\b/, bare = cl.replace(/\([^()]*\)/g, " ");
  // G7 chỉ trong ngoặc: "tương đương" chỉ tính khi nằm trong chính ngoặc có chữ G7.
  const open = G.test(bare) ? REQ_OPEN.test(cl) : (cl.match(/\([^()]*\)/g) || []).some((p) => G.test(p) && REQ_OPEN.test(p));
  const also = new Set(), names = [];
  for (const [name, re, codes] of REQ_ALSO) {
    const m = new RegExp(re.source, re.flags.includes("g") ? re.flags : re.flags + "g");
    for (const x of cl.matchAll(m)) {
      if (REQ_NOT_BEFORE.test(cl.slice(Math.max(0, x.index - 30), x.index)) || REQ_NOT_AFTER.test(cl.slice(x.index + x[0].length, x.index + x[0].length + 40))) continue;
      for (const c of codes) also.add(c);
      names.push(name);
      break;
    }
  }
  return { open, also, names };
}
export function reqGroupOf(t, part = null) {
  const s = String(t || "").replace(/\s+/g, " "), G = /\bG\s?-?(7|20)\b/;
  if (!G.test(s)) return null;
  const grp = `${/\bG\s?-?20\b/.test(s) ? "g20" : "g7"}${EU_W.test(s) ? "eu" : ""}`;
  const body = s.slice(s.lastIndexOf(":", s.search(G)) + 1);
  const cut = (x) => x.split(CLAUSE_CUT).filter((cl) => cl && G.test(cl));
  let cls = cut(body.replace(REQ_EXAMPLE, " "));
  if (!cls.length) cls = cut(body);
  const named = part && REQ_PARTS[part] ? cls.filter((cl) => REQ_PARTS[part].test(cl)) : [];
  const plain = cls.filter((cl) => !Object.values(REQ_PARTS).some((re) => re.test(cl)));
  const sel = (named.length ? named : plain.length ? plain : cls).map(reqClauseOf);
  const open = sel.every((x) => x.open), also = [...sel[0].also].filter((c) => sel.every((x) => x.also.has(c)));
  const names = sel[0].names.filter((n) => sel.every((x) => x.names.includes(n)));
  return { grp, also, open, names, label: [GROUP_NAME[grp], ...names].join(" / ") + (open ? " (hoặc tương đương)" : "") };
}
// Nhóm của một yêu cầu (requirement của agent + quote nguyên văn HSMT), theo bộ phận: nhóm (grp) đọc trên cả hai như trước (quote cắt
// dòng có thể mất "EU" ở dòng sau: IB2600603983 "Nhóm các nước khối G7,"); "hoặc tương đương" theo quote khi quote có chữ G7 / G20
// (chữ HSMT; requirement là chữ agent viết lại), nước thêm gộp cả hai. Hai chuỗi tính riêng, không nối (nối làm dính vế).
export function reqGroupFor(requirement, quote, part = null) {
  const gq = reqGroupOf(quote, part), gr = reqGroupOf(requirement, part);
  if (!gq && !gr) return null;
  const grp = reqGroupOf(`${requirement || ""} ${quote || ""}`).grp, open = (gq || gr).open;
  const also = [...new Set([...(gq?.also || []), ...(gr?.also || [])])];
  const names = [...new Set([...(gq?.names || []), ...(gr?.names || [])])];
  return { grp, also, open, names, label: [GROUP_NAME[grp], ...names].join(" / ") + (open ? " (hoặc tương đương)" : "") };
}
// Nước `at` thuộc nhóm của yêu cầu (reqGroupOf, hoặc tên nhóm "g7" / "g20eu"…).
export const reqGroupHas = (g, at) => !!at && at !== "?" && (typeof g === "string" ? (CAT.COUNTRY_GROUP[g] || []).includes(at) : (CAT.COUNTRY_GROUP[g.grp] || []).includes(at) || g.also.includes(at));
// Nơi NCC tự ghi ở dòng động cơ của cấu hình (dòng nguồn + dòng của các NCC trong cấu hình) mà có nơi ngoài nhóm:
// placeInRow (India / UK cạnh mã, ô INDIA), chinaPlantInRow (nhà máy Trung Quốc), placesInRow (hai nơi: sanq "UK/INDIA",
// "JAPAN OR CHINA"). [{ supplierId, at: [nước], cells: [chữ NCC ghi] }].
const ROW_PLACE_NOTE = /\s*Code ghi: dòng NCC ghi nơi sản xuất .*?, cần xác nhận nơi sản xuất\./g;
export function rowPlacesOff(c, e, row, grp) {
  const ids = new Set((c.suppliers || []).map((s) => s.supplierId).filter(Boolean));
  if (c.engine?.src?.supplierId) ids.add(c.engine.src.supplierId);
  const rows = [...(row ? [row] : []), ...(e.uses || []).filter((u) => ids.has(u.supplierId))], out = new Map();
  for (const u of rows) {
    const plant = chinaPlantInRow(e, u), one = placeInRow(e, u) || plant?.at, at = placesInRow(e, u) || (one ? [one] : []);
    if (!at.some((k) => !reqGroupHas(grp, k))) continue;
    const id = u.supplierId || c.engine?.src?.supplierId || "?", o = out.get(id) || { at: [], cells: [] };
    const cells = (u.line ? [u.line] : u.lines?.rows || []).flatMap((l) => CAT.cellsOf(l)).map((x) => String(x).trim());
    const cell = (placesInRow(e, u) ? cells.find((x) => /^(uk\s*\/\s*india|japan\s+or\s+china)$/i.test(x)) : null) || (!placeInRow(e, u) && plant?.cell) || cells.find((x) => /india|印度/i.test(x)) || plant?.cell;
    out.set(id, { at: [...new Set([...o.at, ...at])], cells: [...new Set([...o.cells, ...(cell ? [cell] : [])])] });
  }
  return [...out].map(([supplierId, v]) => ({ supplierId, ...v }));
}
const rowPlaceNote = (said) => `Code ghi: dòng NCC ghi nơi sản xuất ${said.map((s) => `${s.supplierId}: ${s.cells.length ? `«${s.cells.join("», «")}» ` : ""}(${s.at.map(madeVi).join(" hoặc ")})`).join("; ")}, cần xác nhận nơi sản xuất.`;
// Điều phối 22/11/2026: check đang "đạt" mà dòng của cấu hình ghi nơi ngoài nhóm hoặc hai nơi về "cần xác nhận", không thành
// "không đạt" (đòi thương hiệu thì thương hiệu vẫn đúng). `placeHold` giữ trạng thái cũ: confirmChecks chạy trước và trả mọi
// "confirm" về "unclear", nên lượt sau phải biết check này do luật này hạ; dòng hết ghi thì trả lại.
function holdPlace(y, said) {
  if (y.rule === "thuong-hieu") { delete y.rule; delete y.byCode; y.note = String(y.note || "").replace(/\s*Code ghi: thương hiệu [^;]*; nơi sản xuất cần CO\./, "").trim(); }
  const note = [y.note, rowPlaceNote(said)].filter(Boolean).join(" ");
  // Xoá rồi ghi lại theo một thứ tự: confirmChecks gỡ `confirm` giữa hai lượt, JSON của kết quả phải giống hệt.
  delete y.confirm; delete y.placeHold; delete y.note;
  y.status = "confirm"; y.confirm = "document"; y.placeHold = "met"; y.note = note;
}
export function madeChecks(c, reqs, row, built) {
  for (const r of reqs || []) {
    const part = MADE_CODES[r.code], p = part && c[part];
    // An alternator chosen from its maker's sheet: makerAltChecks (Khoa's answer 4).
    if (!p?.model || r.byCode || p.fromMaker) continue;
    const t = `${r.requirement || ""} ${r.quote || ""}`;
    const basis = madeBasisOf(r.quote) || madeBasisOf(r.requirement);
    if (!/\bG\s?-?(7|20)\b/.test(t) || (basis !== "origin" && basis !== "brand")) continue;
    // Nhóm và các vùng / nước HSMT liệt kê cùng nó, "hoặc tương đương" (reqGroupOf, doc-nen-xuat-xu 13/12/2026).
    const rg = reqGroupFor(r.requirement, r.quote, part) || reqGroupOf(t), grp = rg, G = rg.label;
    const list = part === "engine" ? built.engines : part === "alternator" ? built.alternators : built.controllers;
    const entry = (list || []).find((x) => x.key === CAT.keyOf(p.model));
    // MODEL_MAKES (soát #1369, 08/12/2026): hãng `origin: false` (tên ngoài ENGINE_BRANDS / ALT_BRANDS, nhãn riêng của NCC) không
    // cho xuất xứ, như originOf / brandOf (`entryMakes`); `p.make` của agent không lấp vào, kẻo `makeCountry` coi tên lạ là CN.
    const noOrigin = (entry?.makes || []).some((m) => m.origin === false);
    const makes = noOrigin ? [] : String(p.make || entry?.make || "").split(" / ").filter(Boolean);
    const own = p.src?.kind !== "internet" && row ? row : null;
    let m = CAT.madeIn(part, makes, own ? [[own.line, ...(own.lines?.rows || [])].join(" \n "), (own.header || []).join(" "), own.title || ""] : [p.src?.quote || ""], p.model);
    // Nhóm G (Khoa 21/11/2026 "cho đạt theo thương hiệu"): HSMT đòi nhà sản xuất / nhãn hiệu thuộc nhóm → đạt khi MỌI hãng nguồn
    // ghi (`entry.make` = keptMakes, không theo chữ agent) thuộc nhóm. Chỉ mở check chưa rõ / cần xác nhận; chưa rõ hãng, hoặc chính
    // dòng ghi nơi ngoài nhóm, thì giữ nguyên.
    const y = (c.checks || []).find((k) => norm(k.item) === norm(r.item));
    // Khoa 22/11/2026: gói G7 / EU, kể cả chỉ đòi thương hiệu, không nhận dòng NCC tự ghi nơi ngoài nhóm; ô hai nơi là "cần xác nhận".
    const said = part === "engine" && entry ? rowPlacesOff(c, entry, row, grp) : [];
    if (y) { y.note = String(y.note || "").replace(ROW_PLACE_NOTE, "").trim(); if (!y.note) delete y.note; }
    if (y?.placeHold && !said.length) { y.status = y.placeHold; delete y.placeHold; delete y.confirm; }
    if (basis === "brand") {
      const home = entry?.make ? CAT.brandOf(entry) : [];
      // Baudouin: chữ "Weichai Baudouin" / "潍柴博杜安" ở dòng không chặn (Khoa 22/11/2026 "không loại", Baudouin vẫn tính G7; như chinaPlantInRow).
      const outside = !!m.why && !/^(hãng|mặc định)/.test(m.why) && m.at !== "?" && !reqGroupHas(rg, m.at) && !(part === "engine" && /^baudouin$/i.test(entry?.make || ""));
      if (y && said.length) {
        if (y.status === "met" || y.placeHold) holdPlace(y, said);
        else y.note = [y.note, rowPlaceNote(said)].filter(Boolean).join(" ");
        continue;
      }
      if (y && (y.status === "unclear" || y.status === "confirm") && !y.unverified && !y.conflict && !y.version && !y.parts?.length && !outside
        && home.length && home.every((k) => reqGroupHas(rg, k))) {
        delete y.confirm;
        putCheck(c, y, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: `${PART_VI[part]} ${p.model}, thương hiệu ${entry.make} (${home.map(madeVi).join(", ")})`,
          part, level: r.level === "option" ? "option" : "core", status: "met", byCode: true, rule: "thuong-hieu",
          note: `Code ghi: thương hiệu ${entry.make} thuộc nhóm ${G}, đạt theo thương hiệu; nơi sản xuất cần CO.` });
      }
      continue;
    }
    // Stamford S4–S7 a supplier offers (Khoa 21/11/2026 "có"), the PLACE asked: the make's default (UK) proves nothing, the
    // CO is asked. A place the row or the agent's own quote states still counts; a brand asked never comes here.
    const isDefault = (w) => /^(hãng|mặc định)/.test(w || "");
    const noDefault = part === "alternator" && makes.some((k) => /stamford/i.test(k)) && NO_PLANT["stamford-avk-china"].re.test(String(p.model).trim().replace(/^stamford\s+/i, ""));
    if (noDefault && isDefault(m.why)) m = { at: "?", why: "" };
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    const inG = m.at !== "?" && reqGroupHas(rg, m.at);
    // "hoặc tương đương" (rg.open): nơi ngoài nhóm không chứng minh là không đạt, cần xác nhận (CO).
    const wide = m.at !== "?" && !inG && rg.open;
    const status = m.at === "?" || wide ? "confirm" : inG ? "met" : "not_met";
    // A not met / met the agent verified from a source of its own stays, unless the row says otherwise.
    const rowSays = !!m.why && !/^(hãng|mặc định)/.test(m.why);
    const q = x?.sourceQuote ? CAT.madeIn(part, makes, x.sourceQuote, p.model) : null;
    const stays = x && !x.unverified && (x.status === "met" || x.status === "not_met") && !rowSays && q && q.at !== "?" && !(noDefault && isDefault(q.why));
    // HSMT đòi NƠI sản xuất mà dòng ghi đúng một nơi ngoài nhóm: vẫn "không đạt" như cũ (status), luật hạ chỉ cho phần còn lại.
    if (x && said.length && (x.placeHold || (stays ? x.status === "met" : status !== "not_met" && (x.status === "met" || status === "met")))) { holdPlace(x, said); continue; }
    if (stays) continue;
    const at = m.at === "?" ? "" : `sản xuất tại ${madeVi(m.at)}${/^(hãng|mặc định)/.test(m.why || "") ? ` (${m.why})` : ""}`;
    putCheck(c, x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: [PART_VI[part], p.model, at].filter(Boolean).join(" "),
      ...(m.why && !/^(hãng|mặc định)/.test(m.why) ? { sourceQuote: m.why } : {}), part, level: r.level === "option" ? "option" : "core", status, byCode: true, rule: "noi-san-xuat",
      ...(status === "confirm" ? { confirm: "document" } : {}),
      note: wide ? `Cần xác nhận nơi sản xuất ${PART_VI[part].toLowerCase()} (CO): ${PART_VI[part].toLowerCase()} sản xuất tại ${madeVi(m.at)}, ngoài nhóm ${GROUP_NAME[rg.grp]}${rg.also.length ? ` và các nước HSMT liệt kê` : ""}, nhưng HSMT ghi "hoặc tương đương" (${G}).`
        : status === "confirm" ? `Cần xác nhận nơi sản xuất ${PART_VI[part].toLowerCase()} (CO): nguồn của cấu hình không ghi${m.why ? ` rõ (${m.why})` : ""}${noDefault ? "; Stamford S4–S7 không lấy nơi mặc định của hãng (Khoa 21/11/2026)" : ""}; HSMT đòi nơi sản xuất ${G}.`
        : status === "met" ? `Code ghi: ${PART_VI[part].toLowerCase()} sản xuất tại ${madeVi(m.at)}, thuộc nhóm ${G}.` : `Code ghi: ${PART_VI[part].toLowerCase()} sản xuất tại ${madeVi(m.at)}, ngoài nhóm ${G} HSMT đòi.` });
    if (said.length && status === "met") { const z = (c.checks || []).find((k) => norm(k.item) === norm(r.item)); if (z) holdPlace(z, said); }
  }
  return c;
}
// Bốn loại yêu cầu (reqcodes.mjs kind, 2026-11-10): a point the sources do not state is not in doubt the same way for
// every kind. A voltage of 400/230 V, an IP23 alternator, an MCCB, a tank (`order`) are chosen when ordering without
// changing the model; an ISO 9001 certificate, a prototype report, the set's CO (`document`) are papers the supplier
// sends. Such a check the sources leave "unclear" becomes "confirm" ("xác nhận khi đặt hàng" / "cần chứng từ"), which
// rankConfigs does not count as unclear. Not a check whose quote the code could not find (unverified), whose sources
// disagree (conflict), of a controller generation to confirm (version), or a group. A `hint` does not keep it unclear:
// the agent has read the hinted line by then (check prints it), and the hint of an order point is mostly a near miss
// (IB2600586587: "Voltage regulation NL-FL ≤±1%" hinted for "AVR tự động" on 3 configurations, none on a 4th with the
// same alternator, which then ranked above them). A requirement of those kinds with no check of the
// configuration gets one, written by the code. A met / not met stays as it is. Decided here, never by the agent.
// Which kind a requirement is confirmed as (order / document, with the conditions of reqcodes.mjs confirmKindOf), or null.
export function confirmChecks(c, reqs = []) {
  const kinds = new Map(reqs.map((r) => [norm(r.item), confirmKindOf(r)]));
  for (const x of c.checks || []) {
    // "Cần xác nhận" do code chấm theo bản chuẩn BĐK (ctlStd, cùng lượt check này) giữ nguyên.
    if (x.status === "confirm" && !x.ctlStd) { x.status = "unclear"; delete x.confirm; }
    const k = kinds.get(norm(x.item));
    if (x.status !== "unclear" || !k || x.unverified || x.conflict || x.version || x.parts?.length) continue;
    x.status = "confirm"; x.confirm = k;
  }
  const have = new Set((c.checks || []).map((x) => norm(x.item)));
  for (const r of reqs) {
    const k = confirmKindOf(r);
    if (have.has(norm(r.item)) || !k || r.byCode) continue;
    c.checks = [...(c.checks || []), { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: "", part: r.part || "genset", level: r.level === "option" ? "option" : "core",
      status: "confirm", confirm: k, byCode: true, note: "Code ghi: nguồn của cấu hình không nói tới điểm này." }];
  }
  return c;
}
// Hãng đầu phát cần xác nhận ở bước chấm (Khoa 23/11/2026, baifa điểm 2; altMakeAskOf): cấu hình lấy đầu phát của CHÍNH dòng
// có cờ (không phải đầu phát chọn theo datasheet hãng) thì `c.alternator.makeAsk` ghi lý do, bỏ `make` agent ghi cho đầu phát,
// và check "hãng đầu phát" (alt_make) đang "đạt" hạ về "cần xác nhận" (document) kèm ghi chú; "không đạt" / "chưa rõ" giữ nguyên,
// chỉ thêm ghi chú. `makeHold` giữ trạng thái cũ như `placeHold` (confirmChecks chạy trước, trả "confirm" về "unclear"); dòng
// hết cờ thì trả lại. Chạy sau madeChecks.
const ALT_ASK_NOTE = /\s*Code ghi: cần xác nhận hãng đầu phát, NCC ghi .*?; không tin bên nào\./g;
export function altMakeAskChecks(c, reqs, row, built) {
  const p = c.alternator;
  const a = p?.model && !p.fromMaker && row?.other ? altOf(new Map((built?.alternators || []).map((x) => [x.key, x])), row.other) : null;
  const ask = a && a.key === CAT.keyOf(p.model) ? altMakeAskOf(a, row) : null;
  if (p) { if (ask) { p.makeAsk = ask; delete p.make; } else delete p.makeAsk; }
  for (const r of reqs || []) {
    if (r.code !== "alt_make" || r.byCode) continue;
    const y = (c.checks || []).find((k) => norm(k.item) === norm(r.item));
    if (!y) continue;
    const old = String(y.note || "").replace(ALT_ASK_NOTE, "").trim();
    if (!ask) {
      if (y.makeHold) { y.status = y.makeHold; delete y.makeHold; delete y.confirm; }
      if (old !== String(y.note || "")) { delete y.note; if (old) y.note = old; }
      continue;
    }
    delete y.note;
    const note = [old, `Code ghi: cần xác nhận hãng đầu phát, NCC ghi ${ask}; không tin bên nào.`].filter(Boolean).join(" ");
    if (y.status === "met" || (y.makeHold && y.status !== "not_met")) { delete y.confirm; delete y.makeHold; y.status = "confirm"; y.confirm = "document"; y.makeHold = "met"; }
    y.note = note;
  }
  return c;
}
// Ổn định điện áp (alt_vreg, điều phối 2026-11-11, gói IB2600603983): the steady-state voltage band depends on the AVR
// chosen when ordering (SX460 ±1%, AS440 / MX341 ±1%, MX321 / DM110 ±0,5%...), not only on the alternator model. A check
// "not met" or "unclear" whose sources state a band (± x%) looser than the HSMT's (± y%, the strictest it states) becomes
// "confirm" (order): the supplier confirms the AVR that gives ± y%. A band the sources state that meets ± y% leaves the
// check as it is; no band in the sources keeps it "unclear". The band is read from the check's own source quote (not
// one the code could not find) or from a line of the alternator model's sources about voltage regulation, never from a
// transient line (dip / recovery). Decided here, never by the agent; not for the frequency band (the governor's).
const PCT_RE = /(?:±|\+\s*\/\s*-|\+\s*-)\s*(\d+(?:[.,]\d+)?)\s*%/g;
export const pctsIn = (s) => [...String(s ?? "").normalize("NFKC").matchAll(PCT_RE)].map((m) => Number(m[1].replace(",", "."))).filter((v) => Number.isFinite(v));
const VREG_LINE = /voltage\s*regulation|voltage\s*accuracy|steady\s*-?\s*state\s*voltage|[ổo]n\s*đ[ịi]nh\s*đi[ệe]n\s*[áa]p|đi[ềe]u\s*ch[ỉi]nh\s*đi[ệe]n\s*[áa]p|dao\s*đ[ộo]ng\s*đi[ệe]n\s*[áa]p|稳压|电压调整/i;
const TRANSIENT = /transient|qu[áa]\s*đ[ộo]|đ[ộo]t\s*bi[ếe]n|t[ứu]c\s*th[ờo]i|\bdip\b|recovery|s[ụu]t\s*[áa]p|瞬态/i;
const pctVi = (v) => String(v).replace(".", ",");
export function vregChecks(c, reqs = [], facts = []) {
  const r = reqs.find((q) => q.code === "alt_vreg");
  const want = r ? pctsIn(`${r.requirement || ""} ${r.quote || ""}`).filter((v) => v > 0) : [];
  const x = r && (c.checks || []).find((k) => norm(k.item) === norm(r.item));
  if (!want.length || !x || (x.status !== "not_met" && x.status !== "unclear") || x.unverified || x.parts?.length) return c;
  const y = Math.min(...want);
  const lines = [x.sourceQuote, ...facts.filter((f) => VREG_LINE.test(`${f.label || ""} ${f.line || ""}`)).map((f) => f.line)].filter((l) => l && !TRANSIENT.test(l));
  const got = [...new Set(lines.flatMap(pctsIn))].filter((v) => v > 0 && v < 10).sort((a, b) => a - b);
  if (!got.length || got.some((v) => v <= y)) return c;
  // What the sources say stays in avrSrc (no citation on screen, Khoa 2026-11-11); the note says only what to confirm.
  const avr = `phụ thuộc AVR chọn khi đặt hàng, cần AVR đạt ±${pctVi(y)}%`;
  x.was = x.status; x.status = "confirm"; x.confirm = "order"; x.avr = avr; x.avrSrc = `±${got.map(pctVi).join(" / ±")}%`;
  x.note = [String(x.note || "").replace(/\s*Code ghi: phụ thuộc AVR[^.]*\.$/, ""), `Code ghi: ${avr}.`].filter(Boolean).join(" ");
  return c;
}
// Bảng câu hỏi gửi nhà cung cấp (rfq, 2026-11-10; thứ tự và gộp: điều phối 2026-11-11). One entry per point to ask, in
// the order that decides first: (0) power prime / standby, (1) the make / model / origin the HSMT names, (2) the other
// core points of the model (each part's datasheet points in one line, the controller's functions in one line, a point
// with its own question on a line of its own), (3) site, (4) points to confirm in the order (one line), (5) documents
// (one line), (6) options (an option to confirm in the order is in line 4). Every point a line lists keeps its item and what the HSMT asks (`items`), so nothing is lost
// when lines are joined. Written by the code from the checks; the web shows and copies it (an old rfq without `items` /
// `tier` still shows as before).
const PART_VI = { engine: "Động cơ", alternator: "Đầu phát", controller: "Bộ điều khiển", genset: "Tổ máy" };
const IDENT = new Set(["genset_make", "genset_model", "engine_make", "engine_model", "alt_make", "alt_model", "ctl_make", "ctl_model", "brand_sync"]);
const ORIGINS = new Set(["genset_origin", "engine_origin", "alt_origin", "ctl_origin"]);
const POWER = new Set(["power_prime", "power_standby"]);
const ASK_SPEC = "Xác nhận thông số, gửi datasheet / catalog có ghi";
const ASK_ORIGIN = "Nêu nước sản xuất, gửi CO / CQ";
const ASK_NOISE = "Xác nhận độ ồn ở khoảng cách HSMT nêu, gửi kết quả đo / datasheet vỏ cách âm";
export const RFQ_TIERS = ["Công suất", "Hãng / model / xuất xứ", "Thông số model", "Điều kiện hiện trường", "Xác nhận khi đặt hàng", "Chứng từ", "Tùy chọn"];
export function rfqOf(c, reqs = []) {
  const byItem = new Map(reqs.map((r) => [norm(r.item), r]));
  const what = (part) => [PART_VI[part] || "Tổ máy", (part === "genset" ? c.genset?.model : c[part]?.model) || ""].filter(Boolean).join(" ");
  const ask = (x, k, code) => {
    if (x.status === "confirm") return x.confirm === "document" || k === "document" ? "Gửi chứng từ / bản cam kết đáp ứng" : "Xác nhận cấu hình đặt hàng đáp ứng";
    if (ORIGINS.has(code)) return ASK_ORIGIN;
    if (code === "noise") return ASK_NOISE;
    // Load step: a test report, not a datasheet line (comboChecks: BMEP for reference).
    if (code === "load_step") return `Gửi kết quả thử nhận tải một bước theo ISO 8528-5 (% tải nhận được, cấp G2 / G3) của tổ máy${c.combo?.bmep ? ` (BMEP tham khảo ${fmt(c.combo.bmep.value)} bar)` : ""}`;
    if (k === "site") return "Xác nhận tổ máy làm việc được ở điều kiện này; gửi đường giảm công suất của nhà sản xuất";
    if (x.conflict) return "Các nguồn ghi khác nhau: xác nhận giá trị đúng, gửi datasheet";
    if (x.version) return "Xác nhận đời (MK) bộ điều khiển chào, gửi datasheet đúng đời";
    if (x.parts?.length) return `Xác nhận có các chức năng: ${x.parts.filter((p) => p.status !== "met" && p.status !== "not_met").map((p) => p.item).join(", ")}; gửi datasheet`;
    return ASK_SPEC;
  };
  const tierOf = (q) => (POWER.has(q.code) && q.status !== "confirm" ? 0 : q.licensed || ((IDENT.has(q.code) || ORIGINS.has(q.code)) && q.status !== "confirm") ? 1
    : q.status === "confirm" ? (q.confirm === "document" || q.kind === "document" ? 5 : 4) : q.level === "option" ? 6 : q.kind === "site" ? 3 : 2);
  const pts = [], seen = new Set();
  const add = (x, r, extra = {}) => {
    const code = r?.code || x.code || "", k = x.kind || r?.kind || kindOf(r || {}), status = x.status === "confirm" ? "confirm" : "unclear";
    const q = { part: x.part || r?.part || "genset", item: x.item, requirement: x.requirement || r?.requirement || "", kind: k, status, code, level: (r?.level || x.level) === "option" ? "option" : "core",
      ask: x.ask || ask(x, k, code), ...(x.confirm ? { confirm: x.confirm } : {}), ...(x.avr || x.why || x.licensedNote ? { note: x.avr || x.why || x.licensedNote } : {}), ...(x.licensed ? { licensed: true } : {}), ...(x.parts?.length ? { fn: x.parts.filter((p) => p.status !== "met" && p.status !== "not_met").map((p) => p.item) } : {}), ...(x.conflict ? { conflict: true } : {}), ...(x.version ? { version: x.version } : {}), ...extra };
    q.tier = tierOf(q);
    pts.push(q);
  };
  for (const x of c.checks || []) {
    seen.add(norm(x.item));
    const unsure = x.status === "unclear" || (x.status === "met" && x.unverified) || (x.parts?.length && x.status !== "met" && x.status !== "not_met");
    if (x.status === "confirm" || unsure) add(x, byItem.get(norm(x.item)));
  }
  for (const r of reqs) {
    if (seen.has(norm(r.item)) || r.byCode) continue;
    const ck = confirmKindOf(r);
    add({ item: r.item, requirement: r.requirement || "", part: r.part, status: ck ? "confirm" : "unclear", confirm: ck }, r);
  }
  // Questions of the combination checks (comboChecks: site, load types, load step) and of the origin (originChecks).
  for (const q of [...(c.comboAsk || []), ...(c.originAsk || [])]) add({ ...q, status: q.status === "confirm" ? "confirm" : "unclear", confirm: q.kind === "document" ? "document" : undefined }, null, { code: "" });
  // A controller / module chosen from its maker's datasheet that no supplier of the configuration offers (controller.fromMaker,
  // controller.modules offeredBy null; bdk-mo-dun-4, Khoa 20/11/2026): ask whether the supplier can supply it (model + order
  // code) and its origin (CO), in tier 1 (make / model / origin).
  const ctl = c.controller;
  if (ctl?.model) {
    const ctlName = `${ctl.model}${ctl.make ? ` (${ctl.make})` : ""}`;
    // ten-bdk-dung-may (Khoa 13/12/2026): a controller the supplier names only in a sentence not for this machine (`used`,
    // `usedBy`) is asked like one it does not offer; the name the supplier writes without the generation (`asked`) is asked too.
    const usedNote = ctl.used?.label || ctl.usedBy?.label;
    if (ctl.fromMaker || ctl.used) add({ part: "controller", item: `Bộ điều khiển ${ctl.model}`, requirement: "", kind: "model", status: "unclear", code: "ctl_model", why: ctl.offeredMain?.label || usedNote || CM.CTL_ALT_LABEL,
      ask: `Xác nhận NCC cấp được bộ điều khiển ${ctlName}${usedNote ? " và lắp cho tổ máy này" : ""}; nêu nước sản xuất, gửi CO` }, null);
    if (ctl.asked?.gen) add({ part: "controller", item: `Đời bộ điều khiển ${ctl.model}`, requirement: "", kind: "model", status: "unclear", code: "ctl_model", why: ctl.asked.note,
      ask: `Xác nhận bộ điều khiển NCC chào là ${ctl.model} (NCC ghi ${ctl.asked.model}); gửi datasheet đúng đời` }, null);
    for (const m of (ctl.modules || []).filter((x) => !x.offeredBy)) {
      const order = m.order ? `, mã đặt hàng ${m.order}` : "";
      add({ part: "controller", item: `Mô-đun ${m.model}${order}`, requirement: m.why?.length ? `cho ${m.why.join(", ")}` : "", kind: "model", status: "unclear", code: "ctl_model", why: m.label || CM.MODULE_LABEL,
        ask: `Xác nhận NCC cấp được mô-đun ${m.model}${m.make ? ` (${m.make})` : ""}${order} lắp kèm bộ điều khiển ${ctl.model}; nêu nước sản xuất, gửi CO` }, null);
    }
  }
  const order ={ engine: 0, controller: 1, alternator: 2, genset: 3 }, po = (p) => order[p] ?? 4;
  const line = (q) => `${q.item}${q.requirement ? `: ${q.requirement}` : ""}${q.note ? ` (${q.note})` : ""}`;
  const out = [];
  const one = (q) => out.push({ tier: q.tier, part: q.part, of: what(q.part), item: q.item, requirement: q.requirement, kind: q.kind, status: q.status, ask: q.ask, ...(q.note ? { note: q.note } : {}) });
  const joined = (tier, part, item, list, askText, kind, status) => out.push({ tier, part, of: part ? what(part) : "", item, requirement: list.map(line).join("; "), kind, status, ask: askText, items: list.map((q) => ({ item: q.item, requirement: q.requirement, ...(q.note ? { note: q.note } : {}) })) });
  for (let t = 0; t <= 6; t++) {
    const tq = pts.filter((q) => q.tier === t).sort((a, b) => po(a.part) - po(b.part));
    if (t === 4 || t === 5) {
      // One line: the points to confirm in the order / the documents to send, each with what the HSMT asks.
      if (tq.length === 1) one(tq[0]);
      else if (tq.length) joined(t, "", t === 4 ? "Cấu hình đặt hàng" : "Chứng từ", tq, t === 4 ? `Xác nhận cấu hình đặt hàng đáp ứng: ${tq.map((q) => `${q.item}${q.requirement ? ` (${q.requirement})` : ""}${q.note ? ` — ${q.note}` : ""}`).join("; ")}` : `Gửi chứng từ / bản cam kết đáp ứng: ${tq.map((q) => q.item).join("; ")}`, t === 4 ? "order" : "document", "confirm");
      continue;
    }
    if (t !== 2 && t !== 6) { tq.forEach(one); continue; }
    // Tier 2 / 6: per part, the datasheet points in one line, the controller's functions in one line, the rest alone.
    for (const part of [...new Set(tq.map((q) => q.part))]) {
      const pq = tq.filter((q) => q.part === part), spec = pq.filter((q) => q.ask === ASK_SPEC), fns = pq.filter((q) => q.fn && !q.conflict && !q.version);
      for (const q of pq) if (!spec.includes(q) && !fns.includes(q)) one(q);
      if (fns.length === 1) one(fns[0]);
      else if (fns.length) joined(t, part, "Chức năng bộ điều khiển", fns.map((q) => ({ ...q, requirement: q.fn.join(", ") })), `Xác nhận có các chức năng: ${fns.map((q) => `${q.item} (${q.fn.join(", ")})`).join("; ")}; gửi datasheet`, "model", "unclear");
      if (spec.length === 1) one(spec[0]);
      else if (spec.length) joined(t, part, `Thông số ${(PART_VI[part] || "tổ máy").toLowerCase()}`, spec, `${ASK_SPEC}: ${spec.map((q) => q.item).join("; ")}`, spec.every((q) => q.kind === "site") ? "site" : "model", "unclear");
    }
  }
  return out;
}
// Each point an rfq asks, a joined line counted by its items (the measure of "nothing lost").
export const rfqPoints = (rfq = []) => rfq.reduce((n, q) => n + (q.items?.length || 1), 0);

// ---------- Kiểm tra tổ hợp (2026-11-10) ----------
// What the parts give together, not each against the HSMT. Every figure comes from the configuration's genset row, its
// model's facts, or the HSMT; a formula only from web/conversions.js; a figure missing → nothing concluded. No check's
// status is changed here: power balance writes a warning, the rest notes and questions for the supplier (rfq).
const flat = (t) => String(t || "").normalize("NFC").replace(/\s+/g, " ");
const RATE_PRIME = /prime|\bPRP\b|\bCOP\b|continuous|li[êe]n\s*t[ụu]c|c[ơo]\s*b[ảa]n|常用|主用/i;
const RATE_SB = /stand\s*-?\s*by|\bESP\b|d[ựu]\s*ph[òo]ng|备用/i;
const TEMP_RE = /(nhi[ệe]t\s*đ[ộo]\s*(?:m[ôo]i\s*tr[ưu][ờo]ng|l[àa]m\s*vi[ệe]c|v[ậa]n\s*h[àa]nh)|ambient\s*temperature)([^.;]{0,60}?)(\d{2}(?:[.,]\d)?)\s*(?:°|º|o|độ\s*)?\s*C\b/gi;
const ALT_RE = /(?<!c[ưu][ờo]ng\s)(đ[ộo]\s*cao(?:\s*(?:l[ắa]p\s*đ[ặa]t|so\s*v[ớo]i\s*m[ặa]t\s*n[ưu][ớo]c\s*bi[ểe]n|n[ơo]i\s*l[ắa]p\s*đ[ặa]t))?|altitude)([^.;]{0,50}?)(\d{1,2}[.,]\d{3}|\d{3,4})\s*m\b/gi;
const OVL_RE = /(qu[áa]\s*t[ảa]i|overload)[^.;]{0,60}?(?:\b10\s*%|\b110\s*%)[^.;]{0,120}/gi;
const STEP_RE = /nh[ậa]n\s*t[ảa]i\s*(?:m[ộo]t\s*b[ưu][ớo]c|b[ưu][ớo]c\s*(?:m[ộo]t|1|đ[ầa]u)|1\s*b[ưu][ớo]c|100\s*%)|single\s*-?\s*step|load\s*acceptance|8528\s*-\s*5|class\s*G\s?[23]\b|\bG2\s*\/\s*G3\b/i;
// Loads that ask more of the alternator than a share of kW (ISO 8528-1 §7, the makers' application guides).
const LOAD_TYPES = [
  { type: "fire_pump", label: "Bơm chữa cháy", re: /b[ơo]m\s*(?:n[ưu][ớo]c\s*)?ch[ữu]a\s*ch[áa]y|fire\s*-?\s*pump/i, part: "genset",
    ask: "Xác nhận tổ máy khởi động được bơm chữa cháy (kW, cách khởi động của bơm), gửi tính toán sụt áp khi khởi động" },
  { type: "dol", label: "Động cơ khởi động trực tiếp (DOL)", re: /kh[ởo]i\s*đ[ộo]ng\s*tr[ựu]c\s*ti[ếe]p|\bDOL\b|direct\s*-?\s*on\s*-?\s*line/i, part: "alternator",
    ask: "Gửi khả năng khởi động động cơ của đầu phát (kVA khởi động ở mức sụt áp cho phép)" },
  { type: "ups", label: "UPS", re: /\bUPS\b/, part: "alternator", ask: "Xác nhận tổ máy làm việc với tải UPS (tải phi tuyến): méo sóng hài, kiểu kích từ, AVR" },
  { type: "vfd", label: "Biến tần", re: /bi[ếe]n\s*t[ầa]n|\bVFD\b|variable\s*(?:frequency|speed)\s*drive/i, part: "alternator", ask: "Xác nhận tổ máy làm việc với tải biến tần (tải phi tuyến): méo sóng hài, kiểu kích từ, AVR" },
  { type: "short300", label: "Dòng ngắn mạch duy trì 300% / 10 s", code: "alt_short_circuit", re: /ng[ắa]n\s*m[ạa]ch\s*duy\s*tr[ìi]|sustained\s*short|(?:300\s*%|\b3\s*x?\s*I\s*[nN]\b)[^.;]{0,40}?\b10\s*%?\s*(?:s\b|gi[âa]y|sec)/i, part: "alternator",
    ask: "Xác nhận đầu phát duy trì dòng ngắn mạch 300% trong 10 s (thường cần kích từ PMG / AREP), gửi đường cong suy giảm ngắn mạch" },
  { type: "excitation", label: "Kích từ PMG / AREP", code: "alt_excitation", re: /\bPMG\b|\bAREP\b|nam\s*ch[âa]m\s*v[ĩi]nh\s*c[ửu]u|permanent\s*magnet/i, part: "alternator",
    ask: "Xác nhận kiểu kích từ của đầu phát chào (PMG / AREP hay tự kích), gửi datasheet" },
];
// What the HSMT says that the combination checks need: site, overload on the standby rating, load step, load types.
export function hsmtCombo(text, reqs = []) {
  const T = flat(text), out = { site: null, overloadEsp: null, loadStep: null, loadTypes: [] };
  // The quote of a match: the HSMT line that holds it (a table's columns run together once the text is flattened), else
  // the match itself when it spans lines.
  const lines = String(text || "").normalize("NFC").split("\n").map((l) => l.replace(/\s+/g, " ").trim());
  const lineOf = (re) => lines.find((l) => l.length <= 240 && re.test(l));
  const around = (i, len, b = 40, a = 40) => T.slice(Math.max(0, i - b), i + len + a).trim();
  let temp = null, alt = null;
  for (const m of T.matchAll(TEMP_RE)) {
    if (/nh[ỏo]\s*nh[ấa]t|t[ốo]i\s*thi[ểe]u|\bmin/i.test(m[2])) continue;
    const v = Number(m[3].replace(",", ".")); // "40,5 °C" (Codex R251)
    if (v > 40 && v <= 60 && (!temp || v > temp.value)) temp = { value: v, quote: m[0].trim() };
  }
  for (const m of T.matchAll(ALT_RE)) {
    const v = Number(m[3].replace(/[.,]/g, ""));
    if (v > 1000 && v < 6000 && (!alt || v > alt.value)) alt = { value: v, quote: m[0].trim() };
  }
  if (temp || alt) out.site = { temp: temp?.value ?? null, alt: alt?.value ?? null, quote: [temp?.quote, alt?.quote].filter(Boolean).join(" … ") };
  // Overload asked on the standby (ESP) rating: ISO 8528-1 gives ESP no overload (10% / 1 h in 12 h is of the prime rating).
  for (const m of T.matchAll(OVL_RE)) {
    const q = around(m.index, m[0].length, 60, 0);
    if (RATE_SB.test(q) && !RATE_PRIME.test(q)) { out.overloadEsp = { quote: q }; break; }
  }
  // A requirement of load step, or of ISO 8528 that names a class / part 5 (not a bare "ISO 8528": that is compliance).
  const step = (reqs || []).find((r) => r.code === "load_step" || (r.code === "iso8528_class" && STEP_RE.test(flat(`${r.requirement || ""} ${r.quote || ""}`))));
  const sm = !step && T.match(STEP_RE);
  if (step) out.loadStep = { quote: step.quote || step.requirement || step.item };
  else if (sm) out.loadStep = { quote: lineOf(STEP_RE) || around(sm.index, sm[0].length, 0, 0) };
  for (const l of LOAD_TYPES) { const m = T.match(l.re); if (m) out.loadTypes.push({ type: l.type, label: l.label, quote: lineOf(l.re) || around(m.index, m[0].length, 0, 0) }); }
  return out;
}
// The engine's power on the genset row ("Prime power / Speed (KW/RPM) = 284/1500", "Rated Engine Output = 571kW prp ;
// 625kW standby"), by rating; a figure whose rating the row does not name ("Engine power (kW) = 264") is not used:
// the engine's prime and standby differ by ~10%, so guessing would decide the balance.
export function enginePowerOf(row) {
  // Prime and standby may come as two figures (catalog.js: "Engine power(kw) Prime | 17", "… Standby | 19"): each rating
  // from the first figure that names it, the label and value of the first.
  let acc = null;
  for (const s of row?.specs || []) {
    if (s.key !== "engPower") continue;
    // GENBID_SPEC_NORM=1: not a figure the layer reads with no unit, several values, an unreadable number or of another kind.
    // "(prime/standby) | 110/121": two figures the layer calls ambiguous, read in the order the label gives (ratedPower; Khoa 14/11/2026: "đọc").
    // "Prime power | 284/312": two kW figures with no order in the label: the smaller is prime, the larger standby (Khoa 15/11/2026).
    if (specNormOn("other")) {
      const n = normFig(s, useNormCtx(row), {}), amb = !n.ok && n.why.every((w) => w === "ambiguous");
      if (amb && /(prime|standby)\s*\/\s*(prime|standby)/i.test(s.label) && ratedPower(s.label, s.value)) { /* read below by ratedPower */ }
      else if (amb && n.r?.unit === "kW" && /^\s*\d+(?:[.,]\d+)?\s*\/\s*\d+(?:[.,]\d+)?\s*(kw)?\s*$/i.test(s.value)) {
        const [x, y] = numbersIn(s.value), [prime, standby] = x <= y ? [x, y] : [y, x];
        if (prime !== standby) return { prime, standby, rpm: null, gross: false, net: false, label: s.label, value: s.value, line: row.line };
        continue;
      } else if (!n.ok) continue;
    }
    const p = ratedPower(s.label, s.value);
    if (!p) continue;
    if (!acc) acc = { ...p, line: row.line };
    else for (const r of ["prime", "standby"]) if (acc[r] == null && p[r] != null) acc[r] = p[r];
    if (acc.prime != null && acc.standby != null) break;
  }
  return acc;
}
// One engine power figure (label, value) by rating: { prime?, standby?, rpm, gross, net, label, value } or null when the
// source does not name the rating or the unit is not kW. Shared by the genset row and the model's facts (modelFacts).
export function ratedPower(label, value) {
  {
    const s = { label: String(label ?? ""), value: String(value ?? "") };
    const t = `${s.label} ${s.value}`;
    if (!/kw/i.test(t) || /\b(hp|ps|bhp)\b/i.test(s.label) && !/kw/i.test(s.label)) return null;
    const out = {};
    for (const m of String(s.value).matchAll(/(\d+(?:[.,]\d+)?)\s*kw[^;,\d]*/gi)) {
      const seg = m[0], r = RATE_SB.test(seg) ? "standby" : RATE_PRIME.test(seg) ? "prime" : null;
      if (r && out[r] == null) out[r] = Number(m[1].replace(",", "."));
    }
    // "Engine Power(kw) (prime/standby) | 40/44": the label gives the order of the two figures.
    const pair = String(s.label).match(/(prime|standby)\s*\/\s*(prime|standby)/i), nums = numbersIn(s.value);
    if (!Object.keys(out).length && pair && pair[1].toLowerCase() !== pair[2].toLowerCase() && /^\s*\d+(?:[.,]\d+)?\s*\/\s*\d+(?:[.,]\d+)?\s*(kw)?\s*$/i.test(s.value) && nums.length === 2) {
      out[pair[1].toLowerCase()] = nums[0]; out[pair[2].toLowerCase()] = nums[1];
    }
    if (!Object.keys(out).length) {
      const r = RATE_SB.test(s.label) && !RATE_PRIME.test(s.label) ? "standby" : RATE_PRIME.test(s.label) && !RATE_SB.test(s.label) ? "prime" : null;
      const n = numbersIn(s.value)[0];
      if (r && n) out[r] = n;
    }
    // "kW/rpm" in the label: the second figure is the speed.
    // The power figure itself is not the speed ("Prime power kW/rpm | 1600/1500": Codex R252).
    const rpm = /rpm|r\/min/i.test(s.label) ? numbersIn(s.value).find((v) => v >= 1000 && v <= 3600 && !Object.values(out).includes(v)) : null;
    if (Object.keys(out).length) return { ...out, rpm, gross: /gross/i.test(t), net: /\bnet\b/i.test(t), label: s.label, value: s.value };
  }
  return null;
}
// One sourced figure of the model's facts: the same value in every source (within 0.5), else none.
const oneFact = (list, key, ok, skip) => {
  const fs2 = (list || []).filter((f) => f.key === key && !(skip && skip.test(f.label)));
  const vals = fs2.map((f) => ({ f, v: numbersIn(f.value).find(ok) })).filter((x) => x.v != null);
  if (!vals.length) return null;
  if (vals.some((x) => Math.abs(x.v - vals[0].v) > 0.5)) return { conflict: vals.map((x) => x.v) };
  return { value: vals[0].v, label: vals[0].f.label, line: vals[0].f.line, supplierId: vals[0].f.supplierId };
};
const fmt = (v) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
// The engine's kWm at one rating (prime first): the genset row's rated figure, else the model's rated facts. { rating,
// min, max, rpm, gross, src } / { conflict: [...] } / null. Facts of one rating more than 3% apart are not used.
// The output of an engine depends on its speed: a model figure is used only at the row's frequency. The speed it is
// given at tells the frequency (n = 120 f / p, 4-pole 1500 ↔ 50 Hz, 1800 ↔ 60 Hz; 2-pole 3000 / 3600). A row of a 60 Hz
// table (jet-power "60Hz Cummins …") does not take a 1500 rpm figure; a figure with no speed is used only on a row whose
// frequency is not 60 Hz. A row that gives no frequency (most Chinese tables) takes it, and the text says so (unknownHz).
const hzOfRpm = (rpm) => ([1500, 3000, 1000, 750].includes(rpm) ? 50 : [1800, 3600, 1200, 900].includes(rpm) ? 60 : null);
// Điều phối 2026-11-10: nothing is concluded unless the set's row (or its table title / header: row.freq) states its
// frequency, or its own engine figure states the speed. The row's own engine figure: as ratedFacts accepts it (names the
// engine, above the row's kWe). A model figure: given at a speed of that frequency, and from the engine's maker or from
// at least two suppliers that agree within 3%.
export function kwmOf(row, engFacts = []) {
  const ep = enginePowerOf(row);
  const own = ep && ratedFacts(ep.label, ep.value, { setPower: row?.power });
  const freq = Number(row?.freq) || hzOfRpm(own?.[0]?.rpm) || null;
  if (!freq) return null;
  if (own?.length) {
    const f = own.find((x) => x.key === RATED_KEY.prime) || own[0], rating = f.key === RATED_KEY.prime ? "prime" : "standby";
    if (!f.rpm || hzOfRpm(f.rpm) === freq) return { rating, min: f.kW, max: f.kW, rpm: f.rpm, freq, gross: /gross/i.test(f.label), src: { from: "row", label: ep.label, value: ep.value, line: ep.line } };
  }
  for (const rating of ["prime", "standby"]) {
    // A brochure figure under a "50Hz" / "60Hz" column with no speed printed (HD Hyundai DX leaflet) carries `hz` only: the
    // frequency is the sheet's own word, not worked out from a speed.
    const list = (engFacts || []).filter((f) => f.key === RATED_KEY[rating] && f.kW > 0 && (f.rpm ? hzOfRpm(f.rpm) === freq : f.hz === freq));
    if (!list.length) continue;
    const v = list.map((f) => f.kW), lo = Math.min(...v), hi = Math.max(...v);
    if (!near(lo, hi)) return { conflict: [...new Set(v)] };
    if (!list.some((f) => f.maker) && new Set(list.map((f) => f.supplierId)).size < 2) continue;
    return { rating, min: lo, max: hi, rpm: list.find((f) => f.rpm)?.rpm || null, freq, gross: list.some((f) => /gross/i.test(f.label)),
      src: { from: "model", lines: list.slice(0, 4).map((f) => ({ supplierId: f.supplierId, n: f.n, label: f.label, value: f.value, line: f.line })) } };
  }
  return null;
}
// The alternator's efficiency as the range of every figure on its "Efficiency" lines (not "Mechanical Efficiency": the
// engine's, ~38%, misfiled under the alternator), 80–99.9%. Sources whose ranges do not overlap → { conflict }.
export function effRange(altFacts = []) {
  const by = new Map();
  for (const f of altFacts || []) {
    if (f.key !== "eff" || /mech/i.test(f.label)) continue;
    // Every figure of the line after its label (a fact keeps only the first: "| Efficiency (%) | 90.7 | 91.1 | 91.3").
    const cells = CAT.cellsOf(f.line || ""), own = cells.length > 1 && norm(cells[0]) === norm(f.label) ? cells.slice(1).join(" | ") : f.value;
    const v = numbersIn(own).filter((x) => x >= 80 && x < 100);
    if (!v.length) continue;
    const k = `${f.supplierId}#${f.n}`, o = by.get(k) || { min: Infinity, max: -Infinity, lines: [] };
    o.min = Math.min(o.min, ...v); o.max = Math.max(o.max, ...v); o.lines.push({ supplierId: f.supplierId, n: f.n, label: f.label, value: f.value, line: f.line });
    by.set(k, o);
  }
  const s = [...by.values()];
  if (!s.length) return null;
  if (s.some((a) => s.some((b) => a.max < b.min || b.max < a.min))) return { conflict: s.map((a) => `${a.min}–${a.max}%`) };
  return { min: Math.min(...s.map((a) => a.min)), max: Math.max(...s.map((a) => a.max)), src: { lines: s.flatMap((a) => a.lines).slice(0, 4) } };
}
// The kVA lines of alternator datasheets, by model key: "| TAL-A42-C | kVA | 29 | 30 | …" (Leroy-Somer), "| FD2A-4 |
// 额定容量（KVA） | 42.5 | …", "| TAL-A42-C kVA | 28 | 31 | …", "| BTP3 S/2 | 2 | 13kVA | 15.6kVA" (Mecc Alte). Only a row
// that names a known alternator model; every figure after the kVA label (or with kVA on it). Read from the stored tables
// only. The columns (voltage, phases, frequency, temperature class) are not known, so a row is a set of ratings.
const KVA_LABEL = /^(?:rated\s*)?(?:capacity|power|output|额定容量|容量)?\s*[(（[]?\s*k\s*v\s*a\s*[)）\]]?$|^[^\d]{0,30}[(（[]\s*k\s*v\s*a\s*[)）\]]$/i;
export function altKvaOf(suppliers, built) {
  const known = new Set((built?.alternators || []).map((a) => a.key)), out = new Map();
  for (const s of suppliers || []) for (const t of s.specTables || []) for (const line of t.rows || []) {
    const cells = CAT.cellsOf(line);
    if (cells.length < 2) continue;
    let j = cells.findIndex((x) => KVA_LABEL.test(x.trim())), model = null, vals = [];
    const first = cells[0].replace(/\s+k\s*va$/i, "");
    if (j > 0) model = cells.slice(0, j).find((x) => CAT.isCode(x) && known.has(CAT.keyOf(x)));
    else if (j < 0 && /\sk\s*va$/i.test(cells[0]) && CAT.isCode(first) && known.has(CAT.keyOf(first))) { model = first; j = 0; }
    else if (j < 0 && CAT.isCode(cells[0]) && known.has(CAT.keyOf(cells[0])) && cells.slice(1).some((x) => /^\d+(?:[.,]\d+)?\s*k\s*va$/i.test(x.trim()))) {
      model = cells[0]; vals = cells.slice(1).filter((x) => /^\d+(?:[.,]\d+)?\s*k\s*va$/i.test(x.trim())).flatMap((x) => numbersIn(x));
    }
    if (!model) continue;
    // A cell "1 025" (Leroy-Somer sheets: thousands set off by a space) is one figure, not 1 and 25 (dau-phat-hang B).
    if (!vals.length) vals = numbersIn(cells.slice(j + 1).map((x) => x.replace(/(^|\s)([1-9]) (\d{3})(?=\s|$)/g, "$1$2$3")).join(" | "));
    vals = vals.filter((v) => v > 0.5 && v < 5000);
    if (!vals.length) continue;
    const k = CAT.keyOf(model);
    out.set(k, [...(out.get(k) || []), { supplierId: s.id, n: t.n, line, values: vals }]);
  }
  return out;
}
// The highest kVA of the model per source; sources more than 3% apart → { conflict }.
// ---------- Định mức có nhãn cột, đọc lại từ datasheet đã lưu (PR 5, ratings.mjs) ----------
// Every saved source (sources/<id>/<n>.md) of a supplier in the list, for a source n its record lists: the labeled
// alternator ratings by model key, and the maker's engine outputs as rated facts (engPrime / engStandby, net kWm at the
// sheet's speed; maker when the supplier is of the engine's family — the Cummins sheet of cummins-inc). Read once a run.
let RT_CACHE = null;
// "HCI534D/544D" là hai model; "PRO18L G/4" (Linz, "/4" = số cực) là MỘT model: chỉ tách khi mọi phần sau "/" dài ≥ 2 ký tự
// (buoc-3-dau-phat-dinh-muc: tách "/4" từng tạo khoá rác "PRO4" gom mọi tờ Linz).
const keysOfModel = (m) => { if (String(m).split("/").slice(1).some((p) => p.trim().length < 2)) return [CAT.keyOf(m)]; const parts = String(m).split("/"), pre = (parts[0].match(/^[A-Za-z]+/) || [""])[0]; return parts.map((p, i) => CAT.keyOf(i && /^\d/.test(p) ? pre + p : p)); };
// The ratings of a catalog model by key: the model as written, else the same code with the make written before it
// dropped ("Stamford S4L1D-C41" → S4L1D-C41). Only leading words that are not model codes go; no near-name match.
// Names the maker itself gives ONE sheet in two ways (Stamford S4L1D, Wdg.311; stamford-avk-china n1016 D, n1017 E, n1019 C,
// n1059 F): the file name on stamford-avk.com says "…S4L1D-D4-D-W311.pdf", the title inside says "S4L1D-D41 Wdg.311 - Technical
// Data Sheet". EXACTLY these four pairs, spelled out (nghiem-thu/stamford-ten-lech.md, điều phối 24/11/2026). NOT a rule "drop
// the last digit": S4L1D-G4 (n1020: "G4" in both name and title), S5 / S6 / S7, S0 / S1, UC / UCD, HC have no such evidence;
// and "last digit = bearing count" has no maker source at all. Keys as CAT.keyOf writes them.
const SAME_SHEET = [["S4L1D-C4", "S4L1D-C41"], ["S4L1D-D4", "S4L1D-D41"], ["S4L1D-E4", "S4L1D-E41"], ["S4L1D-F4", "S4L1D-F41"]];
const SAME_SHEET_KEY = new Map(SAME_SHEET.flatMap(([a, b]) => [[CAT.keyOf(a), CAT.keyOf(b)], [CAT.keyOf(b), CAT.keyOf(a)]]));
// Mecc Alte ECO38: the catalog (supplier lines) leaves out the pole digit the maker's sheet writes in the name
// ("ECO38-1LC" ↔ sheet row "ECO38 1L4 C": frame, length "1L" + pole "4", winding "C"). EXACTLY these five pairs, catalog → sheet
// only (nghiem-thu/mecc-ten.md, điều phối 24/11/2026), each checked against a row of the saved sheet. Evidence for "4 poles":
// the maker's user manual mecc-alte n1017 (ECO-C 38-40) says "ECO Series alternators are self-regulated, 4-pole brushless
// alternators."; the public download area has no 2- or 6-pole sheet of ECO38; and the NCC name carries the type letter "C" the
// sheet has. NOT merged: every ECP (maker has both "/4" and "/2"), ECO46 without "/4" (6-pole version exists), ECO40 without the
// type letter (type B and C exist), ECO43 (NCC writes no type letter; no maker text says ECO43 has only type A, so "A" would be
// inferred: ECO43-1M/1S/2M/2S/VL, "ECO43-1SN/4", "ECO46-1S/4" all out), no general "insert a 4" rule.
const MECC_SAME = [
  ["ECO38-1LC", "ECO38 1L4 C"], ["ECO38-1SC", "ECO38 1S4 C"], ["ECO38-2LC", "ECO38 2L4 C"], ["ECO38-2MC", "ECO38 2M4 C"], ["ECO38-2SC", "ECO38 2S4 C"],
];
const MECC_SHEET_KEY = new Map(MECC_SAME.map(([a, b]) => [CAT.keyOf(a), CAT.keyOf(b)]));
export const ratingsFor = (map, model) => {
  if (!model || !map) return [];
  const at = (k) => map.get(k) || (SAME_SHEET_KEY.has(k) ? map.get(SAME_SHEET_KEY.get(k)) : undefined) || (MECC_SHEET_KEY.has(k) ? map.get(MECC_SHEET_KEY.get(k)) : undefined);
  const hit = at(CAT.keyOf(model));
  if (hit) return hit;
  const w = String(model).trim().split(/\s+/), i = w.findIndex((x) => CAT.isCode(x));
  return i > 0 ? at(CAT.keyOf(w.slice(i).join(" "))) || [] : [];
};
export function sourceRatings(suppliers, dir = path.join(ROOT, "sources")) {
  // R253: khoá cache gồm dấu thay đổi của từng NCC (số nguồn + nguồn cuối), không chỉ danh sách id: NCC cũ có nguồn mới trong cùng tiến trình runAll.
  const ids = (suppliers || []).map((s) => { const l = s?.sources || []; return `${s?.id}:${l.length}:${l.length ? `${l[l.length - 1]?.n}@${l[l.length - 1]?.accessedAt ?? ""}` : ""}`; }).join(",");
  if (RT_CACHE?.ids === ids && RT_CACHE.dir === dir) return RT_CACHE;
  const alt = new Map(), eng = new Map(), attr = new Map(), add = (m, k, x) => m.set(k, [...(m.get(k) || []), x]);
  for (const s of suppliers || []) {
    for (const src of s?.sources || []) {
      const file = path.join(dir, String(s.id), `${src.n}.md`);
      if (!fs.existsSync(file)) continue;
      const text = fs.readFileSync(file, "utf8");
      // Brochure / rating card nhiều model của chính hãng (nguồn 7001–7999, `maker-datasheets.mjs --brochure`, brochure-nhieu-model
      // 09/12/2026): CHỈ đọc bằng `brochureRatings` (mỗi hàng một model, số gắn cột theo tiêu đề của chính bảng), không qua các
      // bộ đọc tờ một model bên dưới (chúng lấy model đầu tiên của tờ). Chỉ NCC hãng động cơ (role engine_maker) cho cờ `maker`.
      if (src.n >= 7001 && src.n <= 7999) {
        // Một hàng = một mã: KHÔNG tách theo "/" (keysOfModel) — "/" của brochure chỉ là đuôi Baudouin "/5", "/6^", tách ra khoá rác "6^".
        for (const r of brochureRatings(text, { isModel: CAT.isCode }).ratings) for (const k of [CAT.keyOf(r.model)]) add(eng, k, {
          key: RATED_KEY[r.rating], kW: r.kW, rpm: r.rpm, hz: r.hz, maker: s.role === "engine_maker", brochure: true,
          label: `${r.gross === true ? "Gross" : r.gross === false ? "Net" : ""} engine output ${r.col} kWm (${r.rpm ? `${r.rpm} rpm, ` : ""}${r.hz} Hz)`.trim(),
          value: `${r.kW}`, line: r.line, lines: r.lines, supplierId: s.id, n: src.n });
        continue;
      }
      // Cổng chữ: mẫu Stamford / Leroy-Somer / Cummins, và tờ dạng A / B của `sheetRatings` (Kwise "Duty type/Temperature",
      // Shangyan "Rated capacity(KVA)", Linz "Rated Power in Class", Firstall "Rated power at Class").
      if (!/RATINGS|TEMPERATURE RISE|^Ratings (50|60) Hz|rpm \((50|60) Hz Ratings\)|Duty\s*type\/Temperature|Rated capacity\s*\(KVA\)|Rated Power in Class|Rated power at Class/im.test(text)) continue;
      const fam = supplierFamily(s, true);
      const rs = ratingsOf(text);
      // A technical data sheet of one alternator model (cfg-r3): its attributes (insulation, poles, THD...) by that model.
      const one = [...new Set(stamfordRatings(text).map((r) => r.model))];
      if (one.length === 1 && !rs.some((r) => r.part === "alternator" && r.model !== one[0])) {
        const ph = sheetPhaseOf(s.id, src.n, dir);
        const at = altSheetAttrs(text).map((a) => ({ ...a, model: one[0], supplierId: s.id, n: src.n, url: src.url, ...(ph ? { phase: ph } : {}) }));
        for (const k of keysOfModel(one[0])) for (const a of at) add(attr, k, a);
      }
      // A Leroy-Somer range sheet (TAL / LSA, dau-phat-hang B 20/11/2026): its "General characteristics" are of every
      // model of the range on that sheet (the gfe-power copy of TAL 046 / 047 / 049 too). Not joined to a column.
      const lsa = lsSheetAttrs(text);
      // A sheet that states a lower short-circuit current ("AREP+ Short-circuit current = 2.7 In: 5 seconds", TAL): scLow, so
      // the maker list leaves the range out when the HSMT asks 300 % / 10 s (never read as met or not met of a check).
      // The PDF's table may split the sentence into cells ("| AREP+ Short-circuit | current" / "| = | 2.7 In: | 5 seconds", TAL-A49
      // [1006], TAL-A40 [1001]): the cell bars are not part of it (IB2600603983, 11/12/2026: TAL-A49-B was read as "not stated").
      if (lsa.length && !lsa.some((a) => a.key === "sc300")) {
        const L = text.split("\n"), i = L.findIndex((l) => /Short-circuit\s*\|?\s*current/i.test(l)), two = i >= 0 ? `${L[i]} ${L[i + 1] || ""}`.replace(/\|/g, " ") : "", m = two.match(/(\d(?:\.\d+)?)\s*In\s*:?\s*(\d+)\s*sec/i);
        if (m && (Number(m[1]) < 3 || Number(m[2]) < 10)) lsa.push({ key: "scLow", value: { pct: Math.round(Number(m[1]) * 100), s: Number(m[2]) }, lines: [L[i], /In\s*:/i.test(L[i]) ? null : L[i + 1]].filter(Boolean) });
      }
      if (lsa.length) lsa.push(...lsStandards(text));
      if (lsa.length) for (const m of new Set(rs.filter((r) => r.part === "alternator" && /^(TAL|LSA)\b/i.test(r.model)).map((r) => r.model)))
        for (const k of keysOfModel(m)) for (const a of lsa) {
          // Ổn định điện áp ghi theo cấu hình (configPhaseOf): nguồn ghi cả hai số pha → chỉ tổ máy 3 pha; dòng phần "Dedicated single-phase" bỏ.
          const aph = sheetPhaseOf(s.id, src.n, dir) ?? configPhaseOf(s.id, src.n, a.key, a.lines?.[0] || "", dir);
          if (aph === "drop") continue;
          add(attr, k, { ...a, model: m, supplierId: s.id, n: src.n, url: src.url, range: true, ...(aph ? { phase: aph } : {}) });
        }
      // A Mecc Alte range sheet (D2): insulation and sustained short circuit, of every model of its ratings.
      const mca = meccSheetAttrs(text);
      if (mca.length) for (const m of new Set(rs.filter((r) => r.part === "alternator" && /^EC[OP]\d/.test(r.model)).map((r) => r.model)))
        for (const k of keysOfModel(m)) for (const a of mca) add(attr, k, { ...a, model: m, supplierId: s.id, n: src.n, url: src.url, range: true });
      for (const r of rs) {
        const x = { ...r, supplierId: s.id, n: src.n, url: src.url };
        if (r.part === "alternator") for (const k of keysOfModel(r.model)) add(alt, k, x);
        else if (r.rating !== "base" && r.net) for (const k of keysOfModel(r.model)) add(eng, k, {
          key: RATED_KEY[r.rating], kW: r.net, rpm: r.rpm, maker: s.role === "engine_maker" || (!!fam && new RegExp(`\\b${fam}\\b`, "i").test(text.slice(0, 3000))),
          label: `Net engine output ${r.rating === "prime" ? "Prime" : "Standby"} kWm (${r.rpm} rpm, ${r.hz} Hz)`, value: `${r.net}`, line: r.lines[r.lines.length - 1], lines: r.lines, supplierId: s.id, n: src.n });
      }
    }
  }
  RT_CACHE = { ids, dir, alt, eng, attr };
  return RT_CACHE;
}
// The columns of an alternator's ratings that fit the set (PR 5): the row's frequency (required), the duty of the rating
// (prime → "Cont.", standby → "Standby"), three-phase, and the HSMT's voltage when the sheet has that column (else every
// voltage of the sheet). Efficiency and kVA as the range over the classes left (F 105/40 and H 125/40 for Cont.). null
// when nothing is labeled for that frequency.
// `phase`: số pha tổ máy (tờ đầu phát theo số pha, điều phối 09/12/2026): tổ máy một pha lấy cột "1 ph." của tờ (Leroy-Somer TAL 040 D
// 50 Hz liên tục 15 kVA ba pha / 10.5 kVA một pha), còn lại cột ba pha như trước.
export function altColumns(list, { hz, rating = "prime", reqs = [], phase = 3 } = {}) {
  if (!hz || !list?.length) return null;
  const duty = rating === "standby" ? "Standby" : "Cont.", ph = phase === 1 ? 1 : 3;
  // Continuous: class F 105/40 and H 125/40 (a ratings book also lists B 80/40, which no set is rated on here).
  let sel = list.filter((x) => x.hz === hz && x.duty === duty && x.phase === ph && (duty !== "Cont." || /^(105|125)\/|^[FH]:/.test(x.rise)));
  if (!sel.length) return null;
  const vr = (reqs || []).find((r) => r.code === "voltage"), want = vr ? voltsIn(`${vr.requirement || ""} ${vr.quote || ""}`).filter((v) => (ph === 1 ? v >= 100 && v <= 260 : v >= 300 && v <= 500)) : [];
  const atV = sel.filter((x) => want.includes(x.volt));
  if (atV.length) sel = atV;
  const vs = [...new Set(sel.map((x) => x.volt))], rises = [...new Set(sel.map((x) => x.rise))];
  const label = `${duty} ${rises.join(" / ")}, ${hz} Hz, ${vs.length === 1 ? `${vs[0]} V` : `${Math.min(...vs)}–${Math.max(...vs)} V`}`;
  const range = (k) => { const v = sel.map((x) => x[k]).filter((y) => y != null); return v.length ? { min: Math.min(...v), max: Math.max(...v) } : null; };
  const e = range("eff"), kv = range("kVA");
  const src = { lines: [...new Set(sel.flatMap((x) => x.lines))].slice(0, 12), supplierId: sel[0].supplierId, n: sel[0].n, url: sel[0].url };
  // R254: mỗi đầu dải (min / max) ghi đúng tờ của dòng cho số đó; `src` giữ như cũ (tờ đầu tiên, mọi dòng).
  const endSrc = (k, pick) => { const v = sel.filter((x) => x[k] != null); if (!v.length) return null; const x = v.reduce((a, b) => (pick(b[k], a[k]) ? b : a)); return { lines: (x.lines || []).slice(0, 12), supplierId: x.supplierId, n: x.n, url: x.url }; };
  const srcs = (k) => ({ min: endSrc(k, (b, a) => b < a), max: endSrc(k, (b, a) => b > a) });
  return { label, src, srcs: { kVA: srcs("kVA"), eff: srcs("eff") }, kVA: kv, eff: e ? { ...e, label: `datasheet ${sel[0].model}: ${label}`, src, srcs: srcs("eff") } : null };
}
// ---------- Đầu phát theo datasheet hãng (dau-phat-hang B, Khoa 20/11/2026) ----------
// "Miễn sao đạt yêu cầu của hsmt thì cứ gợi ý": an alternator need not be one a supplier's genset row names. The code reads
// what the HSMT asks of the alternator (altNeedOf), lists the models of the alternator makers' own sheets that meet it
// (makerAlts: catalog.md, "Đầu phát theo datasheet hãng"), and check puts one on a configuration (makerAltFix) only when
// (Khoa's answers 1 and 2) its row names no alternator, or names one whose maker sheet shows it below the kVA needed; an
// alternator the system has no figures for stays. Khoa's other answers: the kVA of the continuous column (class H 125 K /
// 40 °C, the HSMT's frequency, three-phase; the lowest of the HSMT's voltages), the smallest model that meets it, at most
// 130 % of it, at most 2 models a make (3); the make's default place of manufacture (4: makerOriginChecks); no penalty in
// the ranking (5: rankConfigs is unchanged); a make the HSMT names without "tương đương" is the only make (7).
// GENBID_MAKER_ALT=0 turns it off (no list, no alternator put or kept from it).
export const makerAltOn = () => process.env.GENBID_MAKER_ALT !== "0";
// The alternator makers whose own sheets (sources 1001–1999) are read. leroy-somer-fuzhou is filed with country CN, but
// its sheets are the global leroy-somer.com ones, no line about the Fuzhou plant: Leroy-Somer's default place (France,
// Khoa 16/11/2026) holds, as for any Leroy-Somer alternator whose source names no plant. mecc-alte (dau-phat-hang D,
// 21/11/2026): its range sheets ECP3 → ECO46 [1007–1016] (ratings.mjs meccRatings, H-125/40 column), no plant named on
// them: Mecc Alte's default place (manufacturing[]: Khoa 16/11/2026, Italy).
const MAKER_ALT_MAKE = { "leroy-somer-fuzhou": "Leroy-Somer", "stamford-avk-china": "Stamford", "mecc-alte": "Mecc Alte" };
const MAKER_PER_MAKE = 2, MAKER_MAX = 6, MAKER_OVER = 1.3;
const reqTxt = (r) => `${r?.requirement || ""} ${r?.quote || ""}`.normalize("NFC");
const MALT_FIG = "(\\d{1,3}(?:[.,]\\d{3})+(?!\\d)|\\d+(?:[.,]\\d+)?)";
// The prime kVA a requirement states, before any standby / maximum words: "Định mức ≥ 750 / 600 kVA/kWm; dự phòng ≥ 825",
// "Công suất định mức | kVA/kWm | ≥ 750 / 600", "Liên tục ≥ 700 kVA; tối đa ≥ 770 kVA". null when none.
export function primeKvaOf(text) {
  const t = String(text || "").normalize("NFC"), cut = t.search(/d[ựu]\s*ph[òo]ng|standby|t[ốo]i\s*đa|\bmax/i), s = cut >= 0 ? t.slice(0, cut) : t;
  const v = [...s.matchAll(new RegExp(`${MALT_FIG}\\s*(?:\\/\\s*\\d[\\d.,]*\\s*)?kVA\\b`, "gi"))].map((m) => numOf(m[1]));
  if (!v.length) { const m = s.match(new RegExp(`kVA(?:\\s*\\/\\s*kWm?e?)?\\s*\\|?\\s*(?:≥|>=|>)?\\s*${MALT_FIG}`, "i")); if (m) v.push(numOf(m[1])); }
  const ok = v.filter((x) => x >= 1 && x <= 20000);
  return ok.length ? Math.max(...ok) : null;
}
// What the HSMT asks of the alternator, from requirements with codes (the agent's at check; the analysis' lines at prep).
export function altNeedOf(reqs = [], { cap = null, hsmtText = "" } = {}) {
  const of = (code) => (reqs || []).filter((r) => r.code === code), tx = (code) => of(code).map(reqTxt).join(" \n ");
  const from = [];
  for (const r of of("alt_power")) { const v = primeKvaOf(reqTxt(r)); if (v) from.push({ kva: v, what: "đầu phát" }); }
  for (const r of of("power_prime")) { const v = primeKvaOf(reqTxt(r)); if (v) from.push({ kva: v, what: "tổ máy" }); }
  if (cap?.value > 0) from.push({ kva: cap.unit === "kW" ? cap.value / 0.8 : cap.value, what: "tổ máy" });
  const kva = from.length ? Math.max(...from.map((f) => f.kva)) : null;
  const hzs = new Set([...tx("frequency").matchAll(/\b(50|60)\s*Hz/gi)].map((m) => Number(m[1])));
  let hz = hzs.size === 1 ? [...hzs][0] : null;
  if (!hzs.size) { const t = technicalPart(hsmtText || ""), f50 = /\b50\s?hz\b/i.test(t), f60 = /\b60\s?hz\b/i.test(t); hz = f50 && !f60 ? 50 : f60 && !f50 ? 60 : null; }
  // Line voltages of a three-phase set the voltage requirements name ("220/380 – 230/400 V": 380 and 400).
  // Số pha HSMT (tờ đầu phát theo số pha, soát #1387 lần 3 L1): gói một pha lấy cột "1 ph." của tờ và điện áp pha 220–240 V.
  const phase = phaseOf(technicalPart(hsmtText || "") || String(hsmtText || "")) === 1 ? 1 : 3;
  const volts = [...new Set([...voltsIn(tx("voltage")), ...numbersIn(tx("voltage"))].filter((v) => (phase === 1 ? [220, 230, 240] : [380, 400, 415, 440, 460, 480]).includes(v)))].sort((a, b) => a - b);
  const insT = tx("alt_insulation"), cl = (L) => new RegExp(`(?:c[ấa]p|class|lo[ạa]i)\\s*(?:c[áa]ch\\s*đi[ệe]n\\s*)?${L}\\b`, "i");
  const ins = cl("F").test(insT) && !cl("H").test(insT) ? "F" : "H";
  const excT = `${tx("alt_excitation")} ${tx("alt_type")}`;
  const exc = [/\bPMG\b|nam\s*ch[âa]m\s*v[ĩi]nh\s*c[ửu]u|permanent\s*magnet/i.test(excT) && "PMG", /\bAREP\b/i.test(excT) && "AREP"].filter(Boolean);
  const sc = (reqs || []).some((r) => (r.code === "alt_short_circuit" || r.code === "other") && /300\s*%|\b3\s*x?\s*I\s*[nN]\b/.test(reqTxt(r)) && /\b10\s*%?\s*(gi[âa]y|s\b|sec)/i.test(reqTxt(r)) && !/qu[áa]\s*t[ốo]c/i.test(reqTxt(r)));
  const vr = pctsIn(tx("alt_vreg")).filter((v) => v > 0), vreg = vr.length ? Math.min(...vr) : null;
  const mkT = tx("alt_make"), makes = CAT.ALT_BRANDS.filter(([re]) => re.test(mkT)).map(([, n]) => n), equivalent = /t[ưu]ơng\s*đ[ưu]ơng|equivalent/i.test(mkT);
  const orT = of("alt_origin").map(reqTxt).join(" ; ");
  const origin = needOriginOf(orT, of("alt_origin"), "alternator");
  const site = hsmtCombo(hsmtText || "", reqs).site;
  // The model the HSMT names ("Model: TAL-A44-J"), compared by CAT.keyOf: a maker model it names comes first.
  const model = CAT.keyOf(tx("alt_model")), modelText = tx("alt_model");
  return { kva, from, hz, volts, ins, exc, sc, vreg, makes, equivalent, origin, site, model, modelText, phase };
}
// What the HSMT asks of the controller's make (bdk-ghep-dieu-kien-hsmt, Khoa 11/12/2026 "Làm PR nháp"): the composed controller is
// the code's pick and check puts it back (restoreComposed), so, like the alternator (altNeedOf / altFillMakeOk), it must meet the
// make, the origin group and the model the HSMT names. From the requirements with codes ctl_make / ctl_origin / ctl_model (prep: the
// analysis' lines, altReqsOf). { makes, models, equivalent, origin: { grp, basis } | null } or null when the HSMT asks none of them.
// IB2600603983 ("Nhà sản xuất/nhãn hiệu: Nhóm các nước khối G7, EU" under the controller): partOriginOfHsmt reads no controller
// part from that layout, the analysis' line does.
export function ctlNeedOf(reqs = []) {
  const of = (...codes) => (reqs || []).filter((r) => codes.includes(r.code)), txt = (rs) => rs.map(reqTxt).join(" ; ");
  const mkT = txt(of("ctl_make", "ctl_model")), equivalent = /t[ưu]ơng\s*đ[ưu]ơng|equivalent/i.test(mkT);
  const makes = (CAT.CONTROLLERS || []).filter((x) => x.word.test(mkT)).map((x) => x.brand);
  const models = [...new Set(CAT.controllersIn(mkT).map((x) => x.model).filter(Boolean))];
  const ors = of("ctl_origin", "ctl_make").filter((r) => /\bG\s?-?(7|20)\b/.test(reqTxt(r))), orT = txt(ors);
  const origin = ors.length ? needOriginOf(orT, ors, "controller") : null;
  return makes.length || models.length || origin ? { makes, models, equivalent, origin } : null;
}
// Nhóm xuất xứ của đầu phát / BĐK ghép theo tờ hãng (altNeedOf / ctlNeedOf): reqGroupOf của chữ các yêu cầu (vùng / nước HSMT liệt
// kê cùng G7 / G20, "hoặc tương đương" → `open`) + căn cứ thương hiệu / nơi sản xuất. null khi chữ không có G7 / G20.
// Mỗi yêu cầu tính riêng theo vế của bộ phận `part` (reqGroupFor, xuat-xu-theo-ve 13/12/2026), rồi gộp như trước (nhóm theo cả chữ,
// mở khi một yêu cầu mở, nước thêm gộp).
function needOriginOf(orT, rs, part) {
  const all = reqGroupOf(orT), gs = all ? rs.map((r) => reqGroupFor(r.requirement, r.quote, part)).filter(Boolean) : [];
  const names = [...new Set(gs.flatMap((x) => x.names))], open = gs.some((x) => x.open);
  const g = all && { grp: all.grp, also: [...new Set(gs.flatMap((x) => x.also))], open, label: [GROUP_NAME[all.grp], ...names].join(" / ") + (open ? " (hoặc tương đương)" : "") };
  return g ? { grp: g.grp, ...(g.also.length ? { also: g.also } : {}), ...(g.open ? { open: true } : {}), ...(g.also.length || g.open ? { label: g.label } : {}),
    basis: rs.map((r) => madeBasisOf(r.quote) || madeBasisOf(r.requirement)).find(Boolean) || null } : null;
}
// Nơi / nước thương hiệu `at` với nhóm xuất xứ của need (needOriginOf): "in" (trong nhóm hoặc nước HSMT liệt kê), "open" (ngoài nhóm
// mà HSMT ghi "hoặc tương đương": không loại, cần xác nhận CO), "out".
const needOriginAt = (o, at) => (reqGroupHas({ grp: o.grp, also: o.also || [] }, at) ? "in" : o.open ? "open" : "out");
const needOriginName = (o) => o.label || GROUP_NAME[o.grp] || o.grp;
// A controller (make, model) against ctlNeedOf: a model or make the HSMT names without "tương đương" must be it; an origin group:
// the brand's country (HSMT asks the brand) or the make's place (CAT.madeIn; the place asked, or the HSMT does not say) in the group.
// A make / place the code does not know does not prove it → not ok. { ok, why }.
// A controller maker's sheet that is not a genset controller (bdk-ghep-dieu-kien-hsmt, Khoa 11/12/2026 "Sao không xử lý luôn đi"):
// remote overview displays and SCADA software (DSE8003 / 8004 / 8005, DSEG810 under DSE8680), mains / transfer-switch and bus
// controllers (DSE8660 / 8760 / 8860, InteliMains), the remote sync lock (DSE7570), a DC generator's (DSE7450), an engine's
// (InteliDrive). Their sheets name RS485 / Ethernet like any controller, so they met the communication functions (variant of
// IB2600603983: DSE8003 MKII, DSE8004 "đạt 2/2"). Read from the head of the maker's own sheet (its title and first lines, where
// the maker names the product), never from a later line, where a genset controller's sheet names the devices it works with
// ("Used in conjunction with DSE remote displays", "Compatible with DSE8660 MKII"). Returns the device in words, or null.
export const CTL_DEVICE = [
  [/bus\s+tie\s+control/i, "bộ điều khiển thanh cái"],
  [/remote\s+(multi-?set\s+)?overview\s+display|multi-?set\s+remote\s+overview|overview\s+display\s+designed|scada\s+(suite|overview)/i, "màn hình / phần mềm giám sát từ xa"],
  [/auto(matic)?\s+transfer\s+switch\s*&\s*mains|switch\s*&\s*mains\s+control|(single\s+or\s+)?multi-?mains\s+controller|switchgear\s+controller/i, "bộ điều khiển lưới / chuyển nguồn"],
  [/remote\s+sync\s+lock/i, "bộ khoá đồng bộ từ xa"],
  [/\bDC\s+generator\s+control/i, "bộ điều khiển máy phát một chiều"],
  [/\bInteliDrive\b/i, "bộ điều khiển động cơ"],
];
export function ctlDeviceOf(facts, suppliers, model) {
  const byId = new Map((suppliers || []).map((s) => [s.id, s]));
  for (const f of factsFor(facts, "controller", model)) {
    const s = byId.get(f.supplierId);
    if (s?.role !== "controller_maker") continue;
    const t = (s.specTables || []).find((x) => x.n === f.n);
    if (!t) continue;
    const head = [t.title || "", ...(t.rows || []).slice(0, 8)].join(" ").replace(/\|/g, " ").replace(/\s+/g, " ");
    const hit = CTL_DEVICE.find(([re]) => re.test(head));
    if (hit) return hit[1];
  }
  return null;
}
export function ctlMakeOk(make, model, need) {
  if (!need) return { ok: true };
  if (need.models?.length && !need.equivalent && !need.models.some((m) => CM.ctlKey(m) === CM.ctlKey(model))) return { ok: false, why: `${model} không phải model HSMT nêu (${need.models.join(", ")})` };
  if (need.makes?.length && !need.equivalent && !need.makes.includes(make)) return { ok: false, why: `hãng ${make || "không rõ"} không phải hãng HSMT nêu (${need.makes.join(", ")})` };
  if (need.origin) {
    const brand = need.origin.basis === "brand";
    const at = brand ? CAT.brandOf({ kind: "controller", make, makes: [{ name: make }], uses: [] }) : [CAT.madeIn("controller", [make], [""], model).at];
    // "hoặc tương đương" (needOriginOf `open`): nơi biết mà ngoài nhóm không loại (madeChecks hỏi CO).
    if (!at.length || at.some((k) => !k || k === "?" || needOriginAt(need.origin, k) === "out")) return { ok: false, why: `${brand ? "thương hiệu" : "nơi sản xuất"} ${make}${at.length && !at.includes("?") ? ` (${at.map(madeVi).join(", ")})` : " không rõ"} ngoài nhóm ${needOriginName(need.origin)}` };
  }
  return { ok: true };
}
// The continuous-duty kVA of a model's labeled ratings at the need's column: frequency, three-phase, class H 125 K (F 105 K
// when the HSMT asks F only) at 40 °C, the HSMT's voltages when the sheet has them (else every voltage of the sheet).
// { min, max, volts, label, lines } or null.
export function contKva(list = [], need = {}) {
  const cls = need.ins === "F" ? /^(F\b|F:|105\/)/ : /^(H\b|H:|125\/)/;
  // Cột theo số pha của gói (`need.phase`, altNeedOf): gói một pha lấy cột "1 ph." (TAL 040 D 50 Hz liên tục 10.5 kVA, không phải 15 kVA ba pha).
  const ph = need.phase === 1 ? 1 : 3;
  const sel = (list || []).filter((x) => x.part !== "engine" && x.hz === need.hz && x.duty === "Cont." && x.phase === ph && cls.test(String(x.rise)) && /\b40\s*°\s*C/.test(String(x.rise)) && x.kVA > 0);
  if (!sel.length) return null;
  const atV = need.volts?.length ? sel.filter((x) => need.volts.includes(x.volt)) : [], use = atV.length ? atV : sel;
  const vs = [...new Set(use.map((x) => x.volt))].sort((a, b) => a - b), min = Math.min(...use.map((x) => x.kVA)), max = Math.max(...use.map((x) => x.kVA));
  const label = `Continuous cấp ${need.ins === "F" ? "F 105 K" : "H 125 K"} / 40 °C, ${need.hz} Hz, ${ph} pha, ${vs.join(" / ")} V`;
  // `top`: the sheet of the largest figure (makerAltFix derates it for the site, D2).
  const top = use.find((x) => x.kVA === max);
  return { min, max, volts: vs, label, lines: use.find((x) => x.kVA === min).lines, top: { supplierId: top.supplierId, n: top.n, model: top.model } };
}
// The models of the alternator makers' sheets that meet `need`, best first: a make the HSMT names, then the smallest kVA.
// A point the sheet states against the need (class, excitation, voltage regulation, origin outside the group) leaves the
// model out; a point the sheet does not state stays in `unknown`. `all`: no limit per make / in all (check, to verify an
// agent's pick). `engineFamily`: under a brand sync that asks the alternator, only the engine's family.
// Where a maker-sheet alternator is made: the sheet of a plant the supplier record is (leroy-somer-fuzhou: the Fuzhou
// plant, Khoa 20/11/2026 "ok") → that country; else the make's default (CAT.madeIn). `brand`: the make's own country, for
// an HSMT that asks the brand (nhãn hiệu). { at, brand, why }.
// stamford-avk-china: Khoa 20/11/2026 "1. ok" (the sheets of the Stamford plant in China, made in China as Fuzhou), now
// only for the frames outside S4–S7 (UCI / UCDI, PI, HCI). S4, S5, S6, S7 (S4L1D … S7L1D; dau-phat-hang D, Khoa 21/11/2026
// "Stamford: làm 3 cho S6 / S7", then "2. Ghi chưa rõ" for S4 / S5): no place: their sheets are Stamford's global ones and
// name no plant, the China page [1] names no range, and STAMFORD's page [6003] says the UK Stamford facility makes S4, S5,
// S6 and S7 → "chưa rõ", the origin check asks the CO.
const MAKER_PLANT = { "leroy-somer-fuzhou": { at: "CN", why: "tờ của nhà máy Phúc Châu (leroy-somer-fuzhou)" }, "stamford-avk-china": { at: "CN", why: "tờ của nhà máy Stamford ở Trung Quốc (stamford-avk-china)" } };
const NO_PLANT = { "stamford-avk-china": { re: /^S[4-7]L\d/i, why: "tờ S4–S7 là tờ toàn cầu của Stamford, không ghi nhà máy (Khoa 21/11/2026: chưa rõ, cần NCC xác nhận CO)" } };
export const makerPlantOf = (supplierId, model) => (NO_PLANT[supplierId]?.re.test(String(model || "").trim()) ? null : MAKER_PLANT[supplierId] || null);
export function makerMadeOf(supplierId, make, model) {
  const def = CAT.madeIn("alternator", [make], [""], model), plant = makerPlantOf(supplierId, model), none = !plant && NO_PLANT[supplierId]?.re.test(String(model || "").trim());
  return plant ? { at: plant.at, brand: def.at, why: plant.why } : none ? { at: "?", brand: def.at, why: NO_PLANT[supplierId].why } : { at: def.at, brand: def.at, why: `mặc định theo hãng ${make}` };
}
// A place a country requirement names ("Trung Quốc", "China"), against a country code.
const countryNamed = (t, at) => !!at && at !== "?" && (norm(t).includes(norm(madeVi(at))) || (at === "CN" && /trung\s*qu[ốo]c|\bchina\b|\bPRC\b/i.test(t)));
// An alternator against the HSMT's alternator points on ITS maker's sheet (`supplierId`: the sheet's record): insulation, the site's
// derating (`derateMissing`: what the maker's sources do not give), excitation, short circuit 300 % / 10 s, voltage regulation.
// `out`: why the sheet states a figure worse than the HSMT (never offered); `unknown`: points the sheet does not state (not proven,
// listed after the ones that state every point). Shared by makerAlts and the alternators suppliers offer that a composed
// configuration / a row naming none takes (altPoolOf; IB2600603983, Khoa 11/12/2026: TAL-A49-B, "2.7 In: 5 seconds", was put
// before LSA 49.3 M8 because that pool was checked on kVA, Hz, phase and voltage only).
// `insAlways`: makerAlts lists "cấp cách điện" as not stated even when the HSMT does not ask it (its order since 20/11); the pool of
// offered alternators counts only the points the HSMT asks.
export function altSheetGate(RT, need, model, supplierId, derateMissing = null, { insAlways = true } = {}) {
  // supplierId null: every saved sheet of the model (a supplier's copy too); a point the sheets state differently counts as not stated.
  const attrs = ratingsFor(RT?.attr, model).filter((a) => supplierId == null || a.supplierId === supplierId);
  const att = (key) => { const l = attrs.filter((a) => a.key === key); return l.length && new Set(l.map((a) => JSON.stringify(a.value))).size === 1 ? l[0] : null; };
  const ins = att("insulation"), ex = att("excitation"), pmg = att("pmg"), sc = att("sc300"), vr = att("vreg"), avr = att("avr"), low = att("scLow");
  const kinds = ex ? ex.value : pmg ? ["PMG"] : [], exc = need?.exc || [], unknown = [];
  const res = (out = null) => ({ out, unknown, kinds, att: { ins, ex, pmg, sc, vr, avr } });
  if (ins && INS.indexOf(ins.value) < INS.indexOf(need?.ins)) return res(`tờ hãng ghi cách điện cấp ${ins.value}, HSMT đòi cấp ${need.ins}`);
  if (!ins && (insAlways || need?.ins)) unknown.push("cấp cách điện");
  if (derateMissing?.length) unknown.push(`suy giảm theo ${derateMissing.join(" và ")} của hiện trường`);
  if (exc.length && ex && !exc.some((k) => kinds.includes(k))) return res(`tờ hãng ghi kích từ ${kinds.join(" / ")}, HSMT đòi ${exc.join(" / ")}`);
  if (exc.length && !kinds.some((k) => exc.includes(k))) unknown.push(`kích từ ${exc.join(" / ")}`);
  if (need?.sc && !sc && low) return res(`tờ hãng ghi ngắn mạch ${pctVi(low.value.pct / 100)} In / ${low.value.s} s, HSMT đòi 300 % / 10 s`);
  if (need?.sc && !sc) unknown.push("ngắn mạch 300 % / 10 s");
  if (need?.vreg != null && vr && Math.min(...vr.value) > need.vreg) return res(`tờ hãng ghi ổn định điện áp ±${pctVi(Math.min(...vr.value))} %, HSMT đòi ±${pctVi(need.vreg)} %`);
  if (need?.vreg != null && !vr) unknown.push(`ổn định điện áp ±${pctVi(need.vreg)} %`);
  return res();
}
export function makerAlts(suppliers, RT, need, { all = false, engineFamily = null, sourcesDir } = {}) {
  if (!need?.kva || !need.hz || !RT?.alt) return [];
  const sup = new Map((suppliers || []).map((s) => [s.id, s])), groups = new Map(), seen = new Set();
  for (const list of RT.alt.values()) for (const x of list) {
    if (seen.has(x)) continue;
    seen.add(x);
    if (!MAKER_ALT_MAKE[x.supplierId] || sup.get(x.supplierId)?.role !== "alternator_maker" || !CAT.isSheetNo(Number(x.n))) continue;
    const k = `${x.supplierId}|${x.n}|${x.model}`;
    groups.set(k, [...(groups.get(k) || []), x]);
  }
  const out = [], done = new Set();
  for (const list of groups.values()) {
    const x0 = list[0], make = MAKER_ALT_MAKE[x0.supplierId], col = contKva(list, need);
    // A site above the column (B2): the kVA after the maker's derating when its sources give it; else the column's, the
    // derating left in `unknown`.
    const dr = col && need.site ? makerDerate({ supplierId: x0.supplierId, n: x0.n, model: x0.model }, need.site, sourcesDir) : null;
    const kva = col && dr?.f ? col.min * dr.f : col?.min;
    if (!col || kva < need.kva - 0.5 || kva > need.kva * MAKER_OVER + 0.5) continue;
    const g = altSheetGate(RT, need, x0.model, x0.supplierId, dr && !dr.f ? dr.missing : null);
    if (g.out) continue;
    const { unknown, kinds } = g, { ins, ex, pmg, sc, vr, avr } = g.att;
    // The HSMT's group against the brand's country when it asks the brand, against the place of making otherwise.
    const made = makerMadeOf(x0.supplierId, make, x0.model), mAt = need.origin?.basis === "brand" ? made.brand : made.at;
    if (need.origin && mAt !== "?" && needOriginAt(need.origin, mAt) === "out") continue;
    // Stamford S4–S7 (NO_PLANT): the place the HSMT asks is not known → stays, after the models that state every point.
    if (need.origin && mAt === "?") unknown.push("nơi sản xuất (cần NCC xác nhận CO)");
    // Ngoài nhóm mà HSMT ghi "hoặc tương đương": ở lại, sau các model đạt đủ (doc-nen-xuat-xu 13/12/2026).
    if (need.origin && mAt !== "?" && needOriginAt(need.origin, mAt) === "open") unknown.push(`nơi sản xuất ${madeVi(mAt)} ngoài nhóm, HSMT ghi "hoặc tương đương" (cần NCC xác nhận CO)`);
    const named = need.makes.includes(make);
    if (need.makes.length && !need.equivalent && !named) continue;
    if (engineFamily && familyOf(make) !== engineFamily) continue;
    const id = `${make}|${CAT.keyOf(x0.model)}`;
    if (done.has(id)) continue;
    done.add(id);
    const options = [];
    if (kinds.length) { const want = kinds.filter((k) => need.exc.includes(k)); options.push({ what: "Kích từ", value: want.length && kinds.length > 1 ? `${want.join(" / ")} (tờ hãng ghi ${kinds.join(" / ")}, chọn khi đặt hàng)` : kinds.join(" / "), line: (ex || pmg).lines[0] }); }
    if (avr) options.push({ what: "AVR", value: avr.value.length > 1 ? `${avr.value.join(" / ")} (theo kiểu kích từ, chọn khi đặt hàng)` : avr.value[0], line: avr.lines[0] });
    const asked = !!need.model && modelNamed(need.modelText ?? need.model, x0.model);
    out.push({ make, supplierId: x0.supplierId, n: Number(x0.n), url: x0.url, model: x0.model, kva: col.min, ...(dr?.f ? { derated: Number(kva.toFixed(1)), derate: dr } : {}), label: col.label, lines: col.lines, made, named, asked,
      attrs: { insulation: ins, excitation: ex || pmg, avr, vreg: vr, sc300: sc }, unknown, options });
  }
  // The model the HSMT names first; a model whose sheet states every point asked comes before one that leaves some
  // unstated (not proven to meet them).
  out.sort((a, b) => b.asked - a.asked || b.named - a.named || a.unknown.length - b.unknown.length || a.kva - b.kva || a.model.localeCompare(b.model));
  if (all) return out;
  const per = new Map(), keep = [];
  for (const m of out) {
    if ((per.get(m.make) || 0) >= MAKER_PER_MAKE) continue;
    per.set(m.make, (per.get(m.make) || 0) + 1);
    keep.push(m);
    if (keep.length >= MAKER_MAX) break;
  }
  return keep;
}
// ---------- Suy giảm công suất đầu phát theo hiện trường (dau-phat-hang B2, Khoa 20/11/2026: "Tìm thử xem, nếu tìm không
// được thì để chưa rõ") ----------
// The maker's own derating, read from its saved source files only, for a site the HSMT gives above the sheet's column
// (40 °C / 1 000 m): Stamford's sheet ("3% for every 5°C by which the operational ambient temperature exceeds 40°C", "3%
// for every 500 metres by which the operating altitude exceeds 1000 metres"); Leroy-Somer LSA by the table of its
// "LSA Rating Table" (leroy-somer-fuzhou [6003], class H row, altitude row). The column at the site's figure or the next
// hotter / higher one; never between two columns (no interpolation). A point the source does not cover → null for it.
// { f, parts: [{ what, factor, why, src: { supplierId, n, line } }], missing: [what] }, or null when the site is within.
const DERATE_LS = { supplierId: "leroy-somer-fuzhou", n: 6003 }, DERATE_TAL = { supplierId: "leroy-somer-fuzhou", n: 6004 };
const srcLines = (dir, supplierId, n) => { try { return fs.readFileSync(path.join(dir, supplierId, `${n}.md`), "utf8").split(/\r?\n/); } catch { return null; } };
// "Ambient T °C   25   40   45 ..." → [25, 40, 45, ...] (a "1 000" cell is one figure: columns are 2+ spaces apart).
const tableRow = (line) => line.replace(/^[^\d]*?(?=\d)/, "").split(/\s{2,}|\t/).map((x) => Number(x.replace(/\(\*\)/, "").replace(/\s/g, ""))).filter((x) => Number.isFinite(x));
export function makerDerate({ supplierId, n, model }, site, dir = path.join(ROOT, "sources")) {
  const temp = site?.temp > 40 ? site.temp : null, alt = site?.alt > 1000 ? site.alt : null;
  if (!temp && !alt) return null;
  const parts = [], missing = [];
  if (supplierId === "stamford-avk-china") {
    const L = srcLines(dir, supplierId, n) || [], all = L.join("\n");
    const step = (re, tail, what, x, base, unit) => {
      const i = L.findIndex((l) => re.test(l)), m = i >= 0 && L[i].match(re);
      if (!m || !tail.test(all)) { missing.push(what); return; }
      const pct = Number(m[1]), each = Number(m[2]), k = Math.ceil((x - base) / each);
      parts.push({ what, factor: Number((1 - (pct / 100) * k).toFixed(4)), why: `${pct}% cho mỗi ${fmt(each)} ${unit} vượt ${fmt(base)} ${unit}: ${fmt(x)} ${unit} → ${k} × ${pct}%`, src: { supplierId, n, line: L[i].trim() } });
    };
    if (temp) temp > 60 ? missing.push("nhiệt độ") : step(/(\d+)%\s*for every\s*(\d+)\s*°C by which the operational ambient/i, /temperature\s+exceeds\s+40\s*°C/i, "nhiệt độ", temp, 40, "°C");
    // "metres" (older sheets) or "meters" (S6L1D / S7L1D sheets, D2).
    if (alt) step(/(\d+)%\s*for every\s*(\d+)\s*met(?:re|er)s by which the operating altitude/i, /exceeds\s+1000\s+met(?:re|er)s/i, "độ cao", alt, 1000, "m");
  } else if ((supplierId === "leroy-somer-fuzhou" && /^LSA\b/i.test(model || "")) || /^TAL\s?0\d{2,3}\b/i.test(String(model || "").trim())) {
    // LSA: "LSA Rating Table" [6003]. TAL 040 … TAL 049 (dau-phat-hang D2, 21/11/2026): "TAL Rating Table" [6004], whose
    // ratings name "TAL 040 … TAL 049" (any supplier's copy of a TAL 0xx sheet). TAL-A40 … TAL-A49 (the sheets
    // leroy-somer-fuzhou [1001–1006]) are NOT named there: no factor (taking the TAL table for them would be inferred).
    const from = /^LSA\b/i.test(model || "") ? DERATE_LS : DERATE_TAL, L = srcLines(dir, from.supplierId, from.n) || [];
    const pick = (headRe, rowRe, x, what) => {
      const h = L.findIndex((l) => headRe.test(l)), r = h >= 0 ? L.findIndex((l, j) => j > h && j <= h + 4 && rowRe.test(l)) : -1;
      const cols = h >= 0 ? tableRow(L[h]) : [], vals = r >= 0 ? tableRow(L[r]) : [];
      const j = cols.length && cols.length === vals.length ? cols.findIndex((c) => c >= x) : -1;
      if (j < 0) { missing.push(what); return; }
      parts.push({ what, factor: vals[j], why: `cột ${fmt(cols[j])}${what === "nhiệt độ" ? " °C" : " m"} (${cols[j] === x ? "đúng mức HSMT" : `mốc ngay trên ${fmt(x)}`}, không nội suy)`, src: { ...from, line: `${L[h].trim().replace(/\s{2,}/g, " ")} | ${L[r].trim().replace(/\s{2,}/g, " ")}` } });
    };
    // "Ambient T °C" ([6003]) or "Ambient  T  °C" ([6004]: the PDF's spacing).
    if (temp) pick(/^Ambient\s+T\s+°C\b/, /^Class H\b/, temp, "nhiệt độ");
    if (alt) pick(/^Altitude \(m\)/, /^Derating factor\b/, alt, "độ cao");
  } else if (supplierId === "mecc-alte") {
    // Mecc Alte (D2): the sheet's own "Derating coefficients" table (ratings.mjs meccDerate): ONE cell for the site, the row
    // of its altitude (≤ 1000, > 1000 ≤ 1500 …) × the column of its temperature (25 / 40 / 45 … 70 °C), the column at the
    // figure or the next hotter; a site within 40 °C reads the 40 °C column, within 1 000 m the ≤ 1000 row. No interpolation.
    const t = srcLines(dir, supplierId, n), D = t && meccDerate(t.join("\n"));
    const tc = D ? D.temps.findIndex((c) => c >= Math.max(40, site?.temp || 0)) : -1;
    const row = D ? D.rows.find((r) => Math.max(1000, site?.alt || 0) <= r.altTo && (r.altFrom === 0 || Math.max(1000, site?.alt || 0) > r.altFrom)) : null;
    if (!D || tc < 0 || !row) { if (temp) missing.push("nhiệt độ"); if (alt) missing.push("độ cao"); }
    else {
      const col = D.temps[tc], what = temp && alt ? "nhiệt độ và độ cao" : temp ? "nhiệt độ" : "độ cao";
      parts.push({ what, factor: row.factors[tc], why: `bảng Derating coefficients: hàng độ cao ${row.altFrom ? `> ${fmt(row.altFrom)} ` : ""}≤ ${fmt(row.altTo)} m × cột ${col} °C (${temp && col !== temp ? `mốc ngay trên ${temp} °C, ` : ""}không nội suy)`,
        src: { supplierId, n, line: `${D.head[1].trim()} | ${row.line.trim()}` } });
    }
  } else {
    if (temp) missing.push("nhiệt độ");
    if (alt) missing.push("độ cao");
  }
  const f = parts.reduce((a, x) => a * x.factor, 1);
  return { f: missing.length ? null : Number(f.toFixed(4)), parts, missing };
}
// prep: the list for catalog.md from the alternator makers' records only (their sheets; the whole DB is read by check).
export function makerAltsOf(suppliers, reqs, { cap = null, hsmtText = "", sourcesDir } = {}) {
  const makers = usableSuppliers(suppliers).filter((s) => MAKER_ALT_MAKE[s.id] && s.role === "alternator_maker");
  const need = altNeedOf(reqs, { cap, hsmtText }), list = makerAlts(makers, sourceRatings(makers, sourcesDir), need, { sourcesDir });
  return { need, list, md: makerAltMd(list, need) };
}
// ghep-dau-phat-theo-dong: the makers' list at another kVA (a row of alt-fill whose own power is above the HSMT's), same makers / rules.
export function makerAltsAt(suppliers, need, { sourcesDir } = {}) {
  let makers = null, RTm = null;
  return (kva) => {
    makers ||= usableSuppliers(suppliers).filter((s) => MAKER_ALT_MAKE[s.id] && s.role === "alternator_maker");
    RTm ||= sourceRatings(makers, sourcesDir);
    return makerAlts(makers, RTm, { ...need, kva }, { sourcesDir });
  };
}
// ---------- Cấu hình ghép dựng ở prep (goi-y-8-cau-hinh, Khoa duyệt 08/12/2026; PR 1) ----------
// Cờ GENBID_COMPOSED: MẶC ĐỊNH BẬT (Khoa 09/12/2026 "bật cờ GENBID_COMPOSED đi", như GENBID_STD_ENGINE / STD_CTL):
// chỉ "0" là tắt (tắt khẩn cấp, đặt ở CẢ máy Windows và Vercel), không đặt / giá trị khác = bật.
export const composedOn = (env = process.env) => String(env.GENBID_COMPOSED ?? "").trim() !== "0";
// PR 3 (cờ GENBID_COMPOSED, Khoa 08/12/2026): bản "BĐK thấp nhất đủ" (ctlLowTwinOf) thành ghi chú trên thẻ của cấu hình, không là
// cấu hình riêng. `t`: bản sao ctlLowTwinOf trả (hoặc null). Ghi ở `controller.offerNote` (thẻ web đã hiện trường này) + `lowCtl`.
// Chạy lại thì ghi lại từ đầu (lũy đẳng).
export function lowCtlNote(c, t) {
  if (!c.controller) return c;
  delete c.controller.offerNote; delete c.controller.lowCtl;
  if (!t?.controller?.model) return c;
  const by = t.ctlTwin?.by || [], maker = t.controller.src?.kind === "maker";
  c.controller.lowCtl = { model: t.controller.model, by, ...(maker ? { fromMaker: true } : {}) };
  c.controller.offerNote = `Có bộ điều khiển thấp hơn đủ mọi chức năng truyền thông HSMT nêu: ${t.controller.model} (${by.length ? `NCC ${by.join(", ")} chào` : "theo tài liệu hãng, NCC chưa chào"}); cần xác nhận các chức năng khác của ${t.controller.model} trên datasheet trước khi chào thay ${ctlModelOf(c.controller)}.`;
  return c;
}
// An alternator against its maker's sheet (kiểm C): "ok" / "below" at the continuous column of the HSMT's voltage and
// frequency (the site's derating when the HSMT gives one and the maker's sources have the factor), "unknown" with no sheet.
// `strict` (sua-1697 mục 2, Khoa 14/12/2026 "dòng ghi 40 kVA thì đầu phát từ 40 kVA trở lên"): an alternator composed onto a row that
// names none must give at least the kVA needed, no 0,5 kVA tolerance; every other use keeps the tolerance.
// Strict also takes the SMALLEST figure at the HSMT's voltages (as makerAlts' `kva`): TAL 042 E 39,5 kVA at 380 V / 40 kVA at 400 V is
// 39,5 for "380/220V – 400/230V" (soát #1697).
export function altFit(RT, need, model, sourcesDir, { strict = false } = {}) {
  const col = need?.kva && model ? contKva(ratingsFor(RT.alt, model), need) : null;
  if (!col) return { state: "unknown" };
  const dr = need.site && col.top ? makerDerate(col.top, need.site, sourcesDir) : null;
  const fig = strict ? col.min : col.max, max = dr?.f ? fig * dr.f : fig;
  // "ok" proves it meets: only at a voltage the HSMT names (soát #1362 L4: HCI634G "800 kVA" at 440 / 660 V for an HSMT of 380 / 400 V).
  // contKva falls back to every voltage of the sheet when none is the HSMT's: right for "below" (makerAltFix), not for "ok".
  const atHsmtV = !need.volts?.length || col.volts.some((v) => need.volts.includes(v));
  const state = max < need.kva - (strict ? 1e-9 : 0.5) ? "below" : atHsmtV ? "ok" : "unknown";
  // `derateMissing`: the site is above the column and the maker's sources give no factor (TAL-A at 45 °C): the column's figure is
  // used for "ok", the point is left unproven for altSheetGate.
  return { state, col, max: Number(max.toFixed(1)), ...(dr?.f ? { derate: dr.f } : {}), ...(dr && !dr.f ? { derateMissing: dr.missing } : {}) };
}
// How many to build (câu 7, Khoa 08/12/2026 "động"): the configurations a supplier offers whole that may have no "không đạt",
// estimated before the agent as the distinct engines of the 30 rows that pass every rule of candidates and whose row names an
// alternator its maker's sheet does not prove below the kVA. ≥ 8 → 2; fewer → up to 8 in all, at least 2.
// Soát #1362 N1 (PR 2): engines counted under the per-make ceiling of rankConfigs (perMakeConfigs), in the rows' order: 30 rows of
// 11 Cummins engines are 1 configuration, not 11. (The soft ceiling keeps a third of a make only when no other configuration takes
// its place, which these composed ones are.)
export function composedCount(top, fit, max = MAX_CONFIGS) {
  const whole = new Set(), perMake = new Map();
  for (const r of top || []) {
    if (r.ruled?.length || !(r.score >= 0) || !r.a?.model || whole.has(r.e.key) || fit(r.a.model).state === "below") continue;
    const mk = String(r.e.make || "").split("/")[0].trim().toLowerCase();
    if (mk && (perMake.get(mk) || 0) >= perMakeConfigs(mk)) continue;
    if (mk) perMake.set(mk, (perMake.get(mk) || 0) + 1);
    whole.add(r.e.key);
  }
  return { whole: whole.size, count: whole.size >= max ? 2 : Math.min(max, Math.max(2, max - whole.size)) };
}
// The composed configurations (mục 3b của đặc tả): one engine each, an engine only with power evidence — a row of a supplier of
// this run that passes every rule of candidates (`ruled` empty: band 100–140 % of the size by rowPower, frequency, fuel, made,
// cylinders / displacement / compression by the majority, phase, ESP "^"…), the per-make ceiling, in the order of candidates' rows.
// Alternator: one a supplier offers on a row of that engine whose maker's sheet shows it meets (altFit "ok"); else the first of
// the makers' list (makerAlts, already filtered on the HSMT). Controller: the lowest that meets every communication function
// the HSMT names (lowestCtlRows) that a supplier with a row of the engine offers, else the lowest such of the makers' sheets.
// Nothing is guessed: no sheet → no "ok"; no controller meeting every function → none (the agent may leave it open).
// suppliers: up to 3 with a row of the engine (the one offering the alternator / controller first). Checks empty: the agent checks.
// `engineUses`: Map engine key → every row of it in the whole catalog (all suppliers), from prep.
const squashAlt = (s) => String(s || "").normalize("NFKC").toLowerCase().replace(/[^a-z0-9]/g, "");
// The controller makes (lowercase) in the order composeConfigs tries them (soát #1362 N2): most suppliers with a row of the engine
// (`ids`) offering a controller of the make, then most suppliers of the run, then the name. Makes no supplier offers are not listed.
// `forEngine(id)` (ten-bdk-dung-may): the controllers supplier id offers for this engine's rows (ctl-offer.mjs); the first count
// takes only those. The second count (the makes the run's suppliers use at all) is no offer of a machine and stays as it was.
export function ctlMakeOrder(ids, sup, suppliers, forEngine = null) {
  const brandOf = (y) => String(y.brand || CAT.controllersIn(y.model || "")[0]?.brand || "").trim().toLowerCase();
  const makesOf = (s) => new Set((s?.controllers || []).map(brandOf).filter(Boolean));
  const near = new Map(), all = new Map();
  for (const id of ids) for (const m of forEngine ? new Set(forEngine(id).map(brandOf).filter(Boolean)) : makesOf(sup.get(id))) near.set(m, (near.get(m) || 0) + 1);
  for (const s of suppliers) for (const m of makesOf(s)) all.set(m, (all.get(m) || 0) + 1);
  return [...all.keys()].sort((a, b) => (near.get(b) || 0) - (near.get(a) || 0) || all.get(b) - all.get(a) || cmpStr(a, b));
}
// Alternators suppliers offer on the rows of this run that their maker's sheet proves meet: one per model (its first row), the
// smallest proven kVA first, then the rows' order. `ok`: the rows that pass every rule of candidates. Shared by composeConfigs and
// altFillOf (PR 3d), so both pick an alternator the same way.
// `gate(model, f)` (altSheetGate on the sheet that proves the kVA; IB2600603983, Khoa 11/12/2026): a model whose sheet states a
// figure worse than the HSMT is left out (in `dropped`), one that leaves points unproven comes after one that proves every point.
export function altPoolOf(ok, fit, gate = null, dropped = null) {
  const altPool = [], seenAlt = new Set();
  for (const r of ok) {
    const k = r.a?.model ? CAT.keyOf(r.a.model) : "";
    if (!k || seenAlt.has(k)) continue;
    seenAlt.add(k);
    const f = fit(r.a.model);
    if (f.state !== "ok") continue;
    const g = gate ? gate(r.a.model, f) : null;
    if (g?.out) { dropped?.push(`${r.a.model}: ${g.out}`); continue; }
    altPool.push({ key: k, r, f, i: altPool.length, unknown: g?.unknown || [] });
  }
  return altPool.sort((a, b) => a.unknown.length - b.unknown.length || a.f.max - b.f.max || a.i - b.i);
}
// The gate of altPoolOf for a run: the HSMT's alternator points on every saved sheet of the model.
export const altGateOf = (RT, need) => (model, f) => altSheetGate(RT, need, model, null, f.derateMissing || null, { insAlways: false });
// ---------- PR 3d: đầu phát ghép cho dòng NCC không ghi đầu phát (cờ GENBID_COMPOSED, Khoa 09/12/2026) ----------
// "Chỉ cần bất cứ đầu phát nào đáp ứng yêu cầu hsmt thì ghép vào." prep đưa vào catalog.md danh sách đầu phát đạt yêu cầu HSMT cho các
// dòng ứng viên không ghi đầu phát; agent chọn MỘT và chấm như mọi cấu hình. Nguồn = cùng hai nguồn của cấu hình ghép, cùng thứ tự:
// (1) đầu phát NCC chào trên dòng ứng viên khác mà tờ hãng chứng minh đạt (altPoolOf: 3 pha, đúng Hz, kVA ở cột liên tục ≥ mức HSMT
// tại điện áp HSMT), kVA nhỏ nhất trước; lọc thêm hãng / xuất xứ khi HSMT đòi (altFillMakeOk); (2) danh sách tờ hãng makerAlts (đã lọc
// hãng, xuất xứ, cách điện, kích từ, ±%). Không nguồn cùng NCC. Giới hạn ALT_FILL_MAX ứng viên cho cả lượt, ít nhất một chỗ cho (2) khi có (một danh sách chung cho mọi
// dòng không ghi đầu phát: yêu cầu là của HSMT, không của dòng). Không ứng viên → `why` (lý do để trống).
export const ALT_FILL_MAX = 3;
export const ALT_FILL_LABEL = "Đầu phát ghép, NCC chưa ghi trên dòng chào";
const altDerMd = (f, d) => (d ? `, ${figVi(d, 1)} kVA sau suy giảm theo hiện trường HSMT (hệ số ${f} của hãng)` : "");
// sua-1697 mục 1–2: a candidate of alt-fill.json (or the alternator it put) against a row's kVA, ≥ with no tolerance. A maker's sheet
// (makerAlts: the HSMT's frequency, phase and voltages already) by its own figure, the smallest at the HSMT's voltages after the site's
// derating; an offered one by altFit on its maker's sheet (frequency, phase, the HSMT's voltage). { state, max }.
export function altCandFit(RT, need, m, sourcesDir) {
  if (m?.fromMaker && m.sheet) { const v = m.sheet.derated ?? m.sheet.kva ?? m.kva; return { state: v >= need.kva - 1e-9 ? "ok" : "below", max: v, maker: true }; }
  return altFit(RT, need, m?.model, sourcesDir, { strict: true });
}
// A maker's-sheet alternator of makerAlts as a candidate of alt-fill.json (altFillOf), or of check's own search (altAuto `more`).
export function altMakerCand(m) {
  const der = m.derated != null ? { derated: m.derated, derate: m.derate?.f } : {};
  return { model: m.model, make: m.make, src: { kind: "maker", supplierId: m.supplierId, n: m.n, url: m.url, lines: m.lines }, fromMaker: true, kva: m.kva, rating: m.label, options: m.options,
    sheet: { supplierId: m.supplierId, n: m.n, label: m.label, kva: m.kva, ...der, lines: m.lines || [] },
    why: `theo datasheet hãng ${m.make} (${m.supplierId} [${m.n}]): ${fmt(m.kva)} kVA ở cột ${m.label}${altDerMd(der.derate, der.derated)}${m.unknown?.length ? `; tờ không ghi: ${m.unknown.join(", ")}` : ""}` };
}
// Hãng / xuất xứ HSMT đòi, cho đầu phát NCC chào (makerAlts tự lọc phần tờ hãng): hãng HSMT nêu không kèm "tương đương" → phải đúng hãng;
// nhóm xuất xứ → nơi mặc định của hãng (CAT.madeIn) phải trong nhóm; không biết hãng / nơi → không nhận (không chứng minh được).
export function altFillMakeOk(make, model, need) {
  if (need?.makes?.length && !need.equivalent && !need.makes.includes(make)) return { ok: false, why: `hãng ${make || "không rõ"} không phải hãng HSMT nêu (${need.makes.join(", ")})` };
  if (need?.origin) {
    if (!make) return { ok: false, why: "không rõ hãng, HSMT đòi xuất xứ" };
    const at = CAT.madeIn("alternator", [make], [""], model).at;
    if (!at || at === "?" || needOriginAt(need.origin, at) === "out") return { ok: false, why: `nơi sản xuất ${at && at !== "?" ? at : "không rõ"} ngoài nhóm ${need.origin.label || need.origin.grp}` };
  }
  return { ok: true };
}
export function altFillOf({ top = [], rows = [], need = null, makerList = [], makerAt = null, RT = { alt: new Map() }, sourcesDir, phase = null, max = ALT_FILL_MAX } = {}) {
  const targets = (top || []).map((r, i) => ({ r, i })).filter(({ r }) => r.e?.key && r.u && !r.a?.model && !(r.sameSet || []).some((x) => x.a))
    .map(({ r, i }) => ({ rank: i + 1, supplierId: r.u.supplierId, n: r.u.n, genset: r.u.genset || "", engine: r.e.model, key: altRowKey(r.u, r.e.model), u: r.u }));
  // ghep-dau-phat-theo-dong (Khoa 14/12/2026): rows outside the 30 the agent may take get the run's general list too, so a run whose 30
  // rows all name an alternator still has one (no targets: only that list).
  if (!targets.length && !(rows || []).some((r) => r.e?.key && r.u && !r.a?.model)) return null;
  const none = (why) => ({ targets: targets.map(({ u, ...t }) => t), cands: [], why, max });
  if (!need?.kva || !need.hz) return none(`code không đọc được ${!need?.kva ? "mức kVA" : "tần số"} đầu phát của HSMT, không chứng minh được đầu phát nào đạt`);
  if (phase === 1) return none("HSMT đòi 1 pha; code chỉ đọc định mức 3 pha của tờ hãng đầu phát");
  const fit = (m) => altFit(RT, need, m, sourcesDir), ok = (rows || []).filter((r) => !r.ruled?.length && r.score >= 0 && r.e?.key && r.u?.line);
  // Soát #1430 L1: `sheet.kva` / câu "ở cột" là số IN trên tờ; số sau suy giảm theo hiện trường HSMT (hệ số của hãng) ghi riêng.
  const derMd = altDerMd;
  const offered = [], seen = new Set(), off = [];
  for (const p of altPoolOf(ok, fit, altGateOf(RT, need), off)) {
    const r = p.r, chk = altFillMakeOk(r.a.make || "", r.a.model, need);
    if (!chk.ok) { off.push(`${r.a.model}: ${chk.why}`); continue; }
    seen.add(p.key);
    const der = p.f.derate ? { derated: p.f.max, derate: p.f.derate } : {};
    offered.push({ u: p.unknown.length, c: { model: r.a.model, ...(r.a.make ? { make: r.a.make } : {}), src: { kind: "catalog", supplierId: r.u.supplierId, n: r.u.n, line: r.u.line },
      sheet: { supplierId: p.f.col.top.supplierId, n: p.f.col.top.n, label: p.f.col.label, kva: p.f.col.max, ...der, lines: p.f.col.lines || [] },
      why: `NCC ${r.u.supplierId} chào trên dòng động cơ ${r.e.model}; tờ hãng ${p.f.col.top.supplierId} [${p.f.col.top.n}]: ${fmt(p.f.col.max)} kVA ở cột ${p.f.col.label}${derMd(der.derate, der.derated)} ≥ ${fmt(need.kva)} kVA${p.unknown.length ? `; tờ không ghi: ${p.unknown.join(", ")}` : ""}` } });
  }
  // `makerAt(kva)` (prep): the makers' list at a row's own kVA (makerAlts keeps ≤ 130 % of the kVA it is given, MAKER_OVER).
  const toSheets = (ml) => { const out = [], got = new Set(seen); for (const m of ml || []) {
    const k = CAT.keyOf(m.model);
    if (got.has(k)) continue;
    got.add(k);
    out.push({ u: m.unknown?.length || 0, c: altMakerCand(m) });
  } return out; };
  const sheets = toSheets(makerList), memo = new Map();
  const sheetsAt = (kva) => (kva <= need.kva + 1e-9 || !makerAt ? sheets : memo.get(kva) || memo.set(kva, toSheets(makerAt(kva))).get(kva));
  // Soát #1430 (điều phối 09/12/2026): dành ít nhất MỘT chỗ cho ứng viên tờ hãng khi có (makerAlts đã lọc thêm cách điện, kích từ, ±%,
  // ngắn mạch, xuất xứ theo nơi; ứng viên NCC chào thì chưa). Thứ tự giữ: NCC chào trước, tờ hãng sau.
  // IB2600603983 (Khoa 11/12/2026): ứng viên NCC chào qua cùng điều kiện tờ (altSheetGate, trong altPoolOf); trong các chỗ đã chọn,
  // ứng viên chứng minh đủ mọi điểm đứng trước ứng viên còn điểm tờ không ghi (sort ổn định: cùng số điểm thì giữ thứ tự trên).
  const all = offered.length + sheets.length;
  // ghep-dau-phat-theo-dong (Khoa 14/12/2026 qua điều phối): one list PER ROW at its own kVA, max(HSMT, rowKvaNeed: the row's prime;
  // no prime → its largest kVA; kW only of a three-phase set → kW / cosφ), the same order and slots as before (offered first, at least
  // one maker's sheet, fewest unproven points first), each ≥ its kVA with no tolerance (sua-1697 mục 2). `general`: the list
  // at the HSMT's kVA, for a row outside the 30 (check tries it at that row's own kVA).
  // sua-1697 mục 2: every list, the HSMT's level too, at ≥ the kVA needed (strict, no 0,5 kVA tolerance).
  // A maker's sheet (makerAlts): its own figure at the HSMT's voltages (the smallest of them, after the site's derating); an offered one: altFit.
  const at = (kva) => (x) => altCandFit(RT, { ...need, kva }, x.c, sourcesDir).state === "ok";
  const pick = (kva) => {
    const o = offered.filter(at(kva)), s = sheetsAt(kva).filter(at(kva)), nOff = Math.min(o.length, s.length ? max - 1 : max);
    return [...o.slice(0, nOff), ...s.slice(0, max - nOff)].sort((a, b) => a.u - b.u).map((x) => x.c);
  };
  const general = pick(need.kva), out = [], rowsOf = new Map();
  // One entry per alternator and source (the makers' list at another kVA is built anew: same model, other object).
  const idOf = (c) => [CAT.keyOf(c.model), c.src?.kind, c.src?.supplierId, c.src?.n].join("|"), byId = new Map();
  const add = (c0, key, i) => { const id = idOf(c0); if (!byId.has(id)) { byId.set(id, c0); out.push(c0); } const c = byId.get(id); if (key) (rowsOf.get(c) || rowsOf.set(c, {}).get(c))[key] = i; };
  const tg = targets.map(({ u, ...t }) => {
    // A row writing no power at all (out of candidates' band in a real run): the HSMT's kVA, as before.
    const k = rowKvaNeed(u, { phase }) || { kva: need.kva, why: "dòng không ghi công suất, theo mức HSMT" };
    if (k.skip) return { ...t, need: need.kva, cands: [], why: k.skip };
    const kva = Math.max(need.kva, k.kva), list = pick(kva);
    list.forEach((c, i) => add(c, t.key, i));
    return { ...t, need: kva, kvaWhy: k.why, ...(k.conv ? { conv: k.conv } : {}), cands: list.map((c) => c.model),
      ...(list.length ? {} : { why: `không đầu phát nào được tờ hãng chứng minh đạt ${fmt(kva)} kVA (${k.why})` }) };
  });
  for (const c of general) add(c, null);
  const cands = out.map((c) => (rowsOf.get(c) ? { ...c, rows: rowsOf.get(c) } : c));
  return { targets: tg, cands, general: general.map((c) => c.model), kva: need.kva, total: all, max, ...(all ? {} : { why: `không đầu phát nào được tờ hãng chứng minh đạt ${fmt(need.kva)} kVA, ${need.hz} Hz, 3 pha${need.volts?.length ? `, ${need.volts.join(" / ")} V` : ""}${need.makes?.length ? `, hãng ${need.makes.join(" / ")}${need.equivalent ? " hoặc tương đương" : ""}` : ""}${need.origin ? `, xuất xứ ${need.origin.grp}` : ""}${off.length ? ` (bỏ: ${off.slice(0, 4).join("; ")})` : ""}` }) };
}
// catalog.md: mục đầu phát ghép (PR 3d). Chỉ khi có dòng ứng viên không ghi đầu phát.
export function altFillMd(fill) {
  if (!fill?.targets?.length && !fill?.cands?.length) return "";
  const D = new Map((fill.cands || []).map((c, i) => [c.model, `Đ${i + 1}`]));
  const out = [`## Đầu phát ghép cho dòng NCC không ghi đầu phát (code chọn theo tờ hãng, NCC chưa ghi trên dòng chào) — ${fill.cands.length} ứng viên`, ""];
  if (!fill.cands.length) {
    out.push(`Dòng ứng viên không ghi đầu phát: ${fill.targets.map((t) => `#${t.rank} ${t.genset || "(không ghi model tổ máy)"} / ${t.engine} (${t.supplierId} [${t.n}])`).join("; ")}.`,
      `Không có ứng viên: ${fill.why}. Cấu hình từ các dòng này để trống \`alternator\`.`, "");
    return out.join("\n");
  }
  // ghep-dau-phat-theo-dong (Khoa 14/12/2026): each row its own candidates, enough for ITS power; rows outside the 30 the general list.
  out.push(`Mỗi dòng dưới có danh sách RIÊNG, đủ công suất cho chính dòng đó (mức = số lớn hơn giữa ${fill.kva ? `${fmt(fill.kva)} kVA của HSMT` : "mức HSMT"} và công suất của dòng):`);
  for (const t of fill.targets || []) out.push(`- #${t.rank} ${t.genset || "(không ghi model tổ máy)"} / ${t.engine} (${t.supplierId} [${t.n}]) — cần ≥ ${fmt(t.need)} kVA${t.kvaWhy ? ` (${t.kvaWhy})` : ""}: ${t.cands?.length ? t.cands.map((m) => `${D.get(m)} ${m}`).join(", ") : `không có ứng viên (${t.why}), để trống \`alternator\``}`);
  if (fill.general?.length) out.push(`- Dòng khác không ghi đầu phát (ngoài 30 dòng trên): danh sách chung ${fill.general.map((m) => `${D.get(m)} ${m}`).join(", ")} (đủ mức HSMT); chỉ dùng ứng viên mà tờ hãng đủ công suất của CHÍNH dòng đó (dòng chỉ ghi kW: quy đổi theo cosφ 0,8 hoặc cosφ dòng ghi, máy 3 pha), không có thì để trống (code kiểm lại khi check).`);
  out.push("", `Code chọn đầu phát đạt yêu cầu HSMT (3 pha, đúng tần số, đủ kVA ở cột liên tục của tờ hãng tại điện áp HSMT, đúng hãng / xuất xứ khi HSMT đòi), cùng nguồn và thứ tự như cấu hình ghép: đầu phát NCC khác chào có tờ hãng chứng minh đạt (kVA nhỏ nhất trước), rồi datasheet hãng; tối đa ${fill.max} mỗi dòng, ít nhất một chỗ cho datasheet hãng khi có${fill.total > fill.cands.length ? ` (có ${fill.total}, bỏ ${fill.total - fill.cands.length})` : ""}.`,
    "- Cấu hình NCC lấy từ một dòng trên: đặt `alternator` = MỘT ứng viên GHI CHO ĐÚNG DÒNG ĐÓ (chép nguyên json), chọn ứng viên đầu tiên đạt mọi yêu cầu đầu phát khi chấm; chấm MỌI yêu cầu đầu phát trên tờ hãng / dòng nguồn của chính ứng viên (sourceQuote nguyên văn), như mọi cấu hình.",
    `- Không ghi như NCC chào: \`summary\` / \`why\` / \`gaps\` nói "${ALT_FILL_LABEL}". Code tự gắn nhãn và gap hỏi NCC.`,
    "- Không ứng viên nào đạt khi chấm → để trống `alternator` và ghi lý do trong `gaps` (để trống thì code thử lại các ứng viên của dòng khi check).", "");
  for (const [i, c] of fill.cands.entries()) {
    out.push(`### Đ${i + 1}: ${c.model}${c.make ? ` (${c.make})` : ""} — ${c.why}`);
    if (c.sheet.lines?.length) out.push(`- dòng tờ hãng ${c.sheet.supplierId} [${c.sheet.n}]: ${c.sheet.lines.join(" ; ")}`);
    const { why, sheet, rows, ...json } = c;
    out.push("```json", JSON.stringify(json), "```", "");
  }
  return out.join("\n");
}
export const ALT_FILL_PROMPT = `

## Alternator for a supplier row that names none (code picked; Khoa 2026-12-09)
catalog.md has a section "Đầu phát ghép cho dòng NCC không ghi đầu phát": the candidate rows that name no alternator, each with
its OWN list of up to three alternators whose maker's sheet proves enough kVA for THAT row (the larger of the HSMT's kVA and the
row's own power), and a general list for a row outside the 30 (use only one whose sheet gives that row's own power). For a
configuration you take from one of those rows, set \`alternator\` to ONE of the candidates listed for that row (copy its json
exactly), the first that meets every alternator requirement when you check it, and
check EVERY alternator requirement on that alternator's own sheet / source rows like any configuration. This overrides "keep the
alternator the supplier's row names" for these rows only. It is not offered by the row's supplier: \`summary\`, \`why\` and \`gaps\`
say "đầu phát ghép, NCC chưa ghi trên dòng chào". None meets → leave \`alternator\` empty and say why in \`gaps\`.
`;
export function composeConfigs({ rows = [], top = [], RT = { alt: new Map() }, need = null, makerList = [], ctlRows = null, ctlNeed = null, sync = null, facts = new Map(), suppliers = [], sourcesDir, max = MAX_CONFIGS, engineUses = null } = {}) {
  const sup = new Map(suppliers.map((s) => [s.id, s])), fit = (m) => altFit(RT, need, m, sourcesDir);
  const offerIdx = ctlOffersOf(suppliers, { sourcesDir });
  const { whole, count } = composedCount(top, fit, max);
  const ok = rows.filter((r) => !r.ruled?.length && r.score >= 0 && r.e?.key && r.u?.line);
  const byEngine = new Map();
  for (const r of ok) { if (!byEngine.has(r.e.key)) byEngine.set(r.e.key, []); byEngine.get(r.e.key).push(r); }
  const altPool = altPoolOf(ok, fit, altGateOf(RT, need));
  // The controllers meeting every function, lowest step first.
  const step = (r) => (r.step == null ? Infinity : r.step);
  // bdk-ghep-dieu-kien-hsmt (Khoa 11/12/2026 "Làm PR nháp"; soát BĐK cùng lỗi đầu phát IB2600603983): only a controller that meets
  // what the HSMT asks besides the functions. (1) The kind the HSMT asks (ctlRows.need: AMF / synchronising) PROVEN on the maker's
  // datasheet: lowestCtlRows keeps an unread kind and the step decided before the kind (a variant of IB2600603983 with RS485 + USB
  // only composed HGM4020T, kind unread, under an AMF HSMT, over HGM6120N AMF); like ctlLowTwinOf (#1466, "bỏ qua bộ chưa rõ loại").
  // (2) The make / origin group / model the HSMT names (ctlNeedOf → ctlMakeOk): the same variant took SmartGen (CN) where the HSMT
  // asks the controller's maker in G7 / EU. A controller left out is named in composedWhy when none is left.
  const ctlOff = [], kindNeed = ctlRows?.need || null;
  const full = ctlRows ? [...ctlRows.byMake.entries()].flatMap(([make, { rows: rr }]) => rr.filter((r) => r.met === r.total).map((r) => ({ ...r, make })))
    .filter((r) => {
      const dev = ctlDeviceOf(facts, suppliers, r.model);
      if (dev) { ctlOff.push(`${r.model}: ${dev}, không phải bộ điều khiển tổ máy`); return false; }
      if (kindNeed && r.kind !== kindNeed) { ctlOff.push(`${r.model}: ${r.kind ? `loại ${CM.KIND_VI[r.kind]}` : "datasheet hãng không ghi loại"}, HSMT đòi ${CM.KIND_VI[kindNeed]}`); return false; }
      const chk = ctlMakeOk(r.make, r.model, ctlNeed);
      if (!chk.ok) ctlOff.push(chk.why);
      return chk.ok;
    })
    .sort((a, b) => step(a) - step(b) || cmpStr(a.model, b.model)) : [];
  // Every model with a row of its own in the "thấp nhất đủ" table (met or not): its own sheet decides it (offerOf below).
  const ctlRowKeys = new Set(ctlRows ? [...ctlRows.byMake.values()].flatMap(({ rows: rr }) => rr.map((r) => CAT.keyOf(r.model))) : []);
  const makerCtl = (m) => factsFor(facts, "controller", m).find((f) => sup.get(f.supplierId)?.role === "controller_maker");
  const perMake = new Map(), out = [];
  // PR 3 (makerAltFix lên prep, Khoa 08/12/2026): động cơ mà dòng của nó trong 30 dòng trên ghi đầu phát tờ hãng chứng minh dưới mức
  // (bản makerAltFix từng sửa sau check) dựng trước, để bản sửa có mặt trong cấu hình ghép; còn lại theo thứ tự dòng.
  // PR 3b (soát #1381 N1): cả nửa "thêm" của makerAltFix cũ — động cơ có dòng trong 30 dòng KHÔNG ghi đầu phát — dựng sau nhóm "dưới mức".
  const topOk = (top || []).filter((r) => !r.ruled?.length && r.score >= 0 && r.e?.key);
  const fixFirst = new Set(topOk.filter((r) => r.a?.model && fit(r.a.model).state === "below").map((r) => r.e.key));
  // Soát #1382 R2 (PR 4): động cơ đã có dòng GHI đầu phát trong 30 dòng (đã có cấu hình NCC chào đủ) không vào nhóm "không đầu phát".
  const altRow = new Set(topOk.filter((r) => r.a?.model).map((r) => r.e.key));
  const fixNoAlt = new Set(topOk.filter((r) => !r.a?.model && !fixFirst.has(r.e.key) && !altRow.has(r.e.key)).map((r) => r.e.key));
  const engines = [...[...byEngine].filter(([k]) => fixFirst.has(k)), ...[...byEngine].filter(([k]) => fixNoAlt.has(k)), ...[...byEngine].filter(([k]) => !fixFirst.has(k) && !fixNoAlt.has(k))];
  for (const [key, rs] of engines) {
    if (out.length >= count) break;
    const e = rs[0].e, mk = String(e.make || "").split("/")[0].trim().toLowerCase();
    // The per-make ceiling of rankConfigs (câu 6: one rule for every configuration): 2, Perkins / Volvo / Cummins / Mitsubishi 1, Baudouin 3.
    if (mk && (perMake.get(mk) || 0) >= perMakeConfigs(mk)) continue;
    const ids = [...new Set(rs.map((r) => r.u.supplierId))];
    // Alternator (Q1(a), điều phối 08/12/2026 soát #1362 L2): an alternator on a row of THIS engine makes a configuration a supplier
    // already sells whole (the supplier branch), not a composed one: never taken. An alternator another supplier offers on a row of
    // another engine, whose maker's sheet proves it meets (altFit "ok"), the closest above the kVA first; else the makers' sheets;
    // none → the next engine.
    // Every row of the engine in the whole catalog counts, a row ruled out or of a supplier outside the run's origin group too: a supplier
    // sells that pair, so "chưa NCC nào chào trọn bộ" would be false (đo lại soát #1362: 7 / 49 ca như vậy khi chỉ xét dòng của lượt).
    const onEngineRows = new Set(rs.filter((r) => r.a?.model).map((r) => CAT.keyOf(r.a.model)));
    // A one-model sheet (u.lines.rows: "GenSet Model DPK-DC-550 … DPC354D/ S5L1D-D4/ HCI544D…", soát lần 2 #1362 L2b) counts as its row.
    const allRows = (engineUses?.get(key) || []).map((u) => squashAlt([u.line, u.other, ...(u.lines?.rows || [])].join(" ")));
    const onAnyRow = (model) => onEngineRows.has(CAT.keyOf(model)) || allRows.some((t) => t.includes(squashAlt(model)));
    let alternator = null, altBy = null, altWhy = "";
    const belowAlt = rs.find((r) => r.a?.model && fit(r.a.model).state === "below");
    const maker = makerList.find((m) => !onAnyRow(m.model));
    // IB2600603983 (Khoa 11/12/2026): the pool already leaves out a sheet stating a figure worse than the HSMT (altSheetGate); an
    // offered alternator whose sheet leaves more HSMT points unproven than the makers' first does gives way to it (S6L1D-C4 with no
    // 300 % / 10 s stated after LSA 49.3 M8, which states every point).
    let offeredAlt = altPool.filter((p) => !onAnyRow(p.r.a.model))[0];
    if (offeredAlt && maker && (maker.unknown?.length || 0) < offeredAlt.unknown.length) offeredAlt = null;
    if (offeredAlt) {
      const r = offeredAlt.r, f = offeredAlt.f;
      alternator = { model: r.a.model, ...(r.a.make ? { make: r.a.make } : {}), src: { kind: "catalog", supplierId: r.u.supplierId, n: r.u.n, line: r.u.line } };
      altBy = r.u.supplierId; altWhy = `NCC ${altBy} chào trên dòng động cơ ${r.e.model} (không phải dòng của ${e.model}); tờ hãng: ${fmt(f.max)} kVA ở cột ${f.col.label} ≥ ${fmt(need.kva)} kVA${offeredAlt.unknown.length ? `; tờ không ghi: ${offeredAlt.unknown.join(", ")}` : ""}`;
    } else if (maker) {
      const m = maker;
      alternator = { model: m.model, make: m.make, src: { kind: "maker", supplierId: m.supplierId, n: m.n, url: m.url, lines: m.lines }, fromMaker: true, kva: m.kva, rating: m.label, options: m.options };
      altWhy = `theo datasheet hãng ${m.make}, NCC chưa chào${belowAlt ? ` (NCC chào ${belowAlt.a.model}: tờ hãng ${fmt(fit(belowAlt.a.model).max)} kVA < ${fmt(need.kva)} kVA)` : ""}`;
    }
    if (!alternator) continue;
    // Controller. Soát #1362 N2 (PR 2): the steps of two makes are no common scale (CM.ctlStep: InteliLite 2, DSE4520 45), so the
    // make first — the one most suppliers with a row of this engine offer a controller of, then the one most suppliers of the run
    // offer — and the lowest step within it.
    // ten-bdk-dung-may (Khoa 13/12/2026): a supplier offers a controller for this engine only on one of its rows of it (the row,
    // that machine's own page, a sentence for the whole range; ctl-offer.mjs). `offersOn(id)`: [{ entry, row }] of those.
    const offersOn = (id) => rs.filter((r) => r.u.supplierId === id).flatMap((r) => offerIdx.forRow({ ...r.u, engineKey: key }).filter((x) => CO.isOffer(x.kind)).map((x) => ({ entry: x.entry, row: r })));
    const byMake = ctlMakeOrder(ids, sup, suppliers, (id) => offersOn(id).map((x) => x.entry)), mkRank = (m) => { const i = byMake.indexOf(String(m || "").toLowerCase()); return i < 0 ? byMake.length : i; };
    // Soát #1372 S1: cùng hãng, cùng bậc (DSE7310 MKII ↔ DSE7320 MKII, bậc 73) thì loại AMF trước hòa đồng bộ trước loại chưa đọc
    // được trước "chỉ tự khởi động", rồi bộ catalog.md đánh "thấp nhất đủ" (`pick`), rồi tên.
    const KIND_ORDER = { amf: 0, sync: 1, start: 3 }, kindRank = (r) => KIND_ORDER[r.kind] ?? 2;
    const isPick = (r) => (CAT.keyOf(ctlRows?.byMake.get(r.make)?.pick?.model || "") === CAT.keyOf(r.model) ? 0 : 1);
    // Đồng bộ thương hiệu (bdk-ghep-dieu-kien-hsmt, Khoa 11/12/2026 "Sao không xử lý luôn đi"): when the HSMT counts the controller
    // among the parts the genset maker must make (BP.brandSyncOf), a controller of the engine's family (Kohler / Rehlko APM for a
    // Kohler engine) first; when every part named must be the maker's (need = parts), a controller of another known family can never
    // meet it, so it is left out (named in composedWhy). The other parts of the count stay syncCheck's (check), as for any configuration.
    const engFam = sync?.parts?.includes("controller") ? familyOf(e.make, e.model) : null;
    const famOf = (r) => familyOf(r.make, r.model), famRank = (r) => (engFam && famOf(r) === engFam ? 0 : 1);
    const syncAll = !!engFam && sync.need >= sync.parts.length;
    const engOff = [...ctlOff], pool = syncAll ? full.filter((r) => { const f = famOf(r); if (f && f !== engFam) { engOff.push(`${r.model}: hãng ${f}, HSMT đòi đồng bộ cả ${sync.parts.length} bộ phận với hãng tổ máy (động cơ ${engFam})`); return false; } return true; }) : full;
    // thu-tu-bdk-ghep (Khoa 13/12/2026 "ok đồng ý", qua điều phối; thay luật 09/12 "NCC bán chính động cơ chào thì giữ"): trong các
    // bộ qua mọi điều kiện cứng (`pool`: đủ truyền thông, loại HSMT đòi, hãng / model / xuất xứ HSMT nêu, đồng bộ thương hiệu, không
    // phải màn hình / bộ lưới), bộ datasheet chứng minh NHIỀU chức năng HSMT nêu nhất (ít "chưa rõ" nhất, `fn` của lowestCtlRows) trước;
    // ngang nhau mới tới bộ NCC chào cho máy này, rồi hãng / bậc "thấp nhất đủ" và các tiêu chí cũ. Bộ hoà đồng bộ khi HSMT không đòi hoà
    // xếp sau mọi bộ khác dù chứng minh nhiều hơn (luật cũ: không chọn bộ hoà khi HSMT không đòi).
    const matchOf = (y, c, exact) => !!y.model && (exact ? CAT.keyOf(y.model) === CAT.keyOf(c.model) : CM.ctlKey(y.model) === CM.ctlKey(c.model) && !ctlRowKeys.has(CAT.keyOf(y.model)));
    const offerOf = (c) => { for (const exact of [true, false]) for (const id of ids) { const hit = offersOn(id).find((x) => matchOf(x.entry, c, exact)); if (hit) return { c, id, o: hit.entry, row: hit.row, gen: !exact }; } return null; };
    const offerAt = new Map(pool.map((r) => [r, offerOf(r)]));
    const syncRank = (r) => (kindNeed !== "sync" && r.kind === "sync" ? 1 : 0), unc = (r) => r.fn?.unclear.length || 0, offRank = (r) => (offerAt.get(r) ? 0 : 1);
    const ordered = [...pool].sort((a, b) => famRank(a) - famRank(b) || syncRank(a) - syncRank(b) || unc(a) - unc(b) || offRank(a) - offRank(b) || mkRank(a.make) - mkRank(b.make) || cmpStr(String(a.make || "").toLowerCase(), String(b.make || "").toLowerCase()) || step(a) - step(b) || kindRank(a) - kindRank(b) || isPick(a) - isPick(b) || cmpStr(a.model, b.model));
    let controller = null, ctlBy = null, ctlWhy = "", ctlGap = "", genGap = "";
    // PR 3 (bỏ bản sao "BĐK NCC chào"): (1) bộ NCC có dòng của động cơ này chào CHO MÁY NÀY; (2) còn lại tờ hãng, `composedWhy` ghi NCC
    // nào có dùng bộ đó trong câu không cho máy này (tầng "NCC khác của lượt chào" + `askBy` của PR 3b bỏ: ten-bdk-dung-may, Khoa 13/12/2026).
    // Đời model (bdk-ghep-dieu-kien-hsmt): a supplier's model is matched to the row by its full key (generation included, CAT.keyOf)
    // first. The same model without / with another generation (CM.ctlKey) is taken only when it has no row of its own (no datasheet
    // of that generation): the functions are proven on the row's sheet, not on the model the supplier wrote, so `gen` asks the
    // supplier (IB2600603983: "DSE7320" offered, proven on DSE7320 MKII + DSE890 MKII). A model with a row of its own is judged by
    // its own sheet (#1466 loads the older DSE4510/20 sheet: "DSE4520" names USB only, never "đủ" for RS485 / 4G / Internet).
    // ten-bdk-dung-may (Khoa 13/12/2026 quyết 2): an offer is a supplier's row of THIS engine (offersOn). A supplier of the run with
    // no row of this engine cannot offer it for this machine (the old tier "NCC khác của lượt chào" + askBy is gone), and a
    // supplier's general sentence or one about another machine is no offer: composedWhy says "NCC X có dùng Y, chưa rõ cho máy này".
    // The name the supplier writes stays on `model` here (check names it by the datasheet, ctlNameApply, and asks the generation).
    let ctlRow = null, pickC = null;
    // How many of the HSMT's other controller functions the sheet proves (`fn`), for composedWhy.
    const fnTxt = (c) => (c.fn?.total ? `; datasheet chứng minh ${c.fn.total - unc(c)}/${c.fn.total} chức năng bộ điều khiển khác HSMT nêu${unc(c) ? ` (chưa rõ: ${c.fn.unclear.slice(0, 4).join(", ")}${unc(c) > 4 ? ", …" : ""})` : ""}` : "");
    const take = ({ c, id, o, row, gen }) => {
      controller = { model: o.model, make: c.make, src: { kind: "controller", supplierId: id, ...(o.src?.length ? { n: o.src[0] } : {}), line: o.line } };
      ctlBy = id; ctlRow = row; ctlWhy = `NCC ${id} chào cho máy này${gen ? ` ${o.model}, không ghi đời; ${c.model}` : ""}; đủ ${c.total} chức năng truyền thông HSMT nêu${gen ? ` (chứng minh trên tờ ${c.model}, cần hỏi đời)` : ""}${fnTxt(c)}`;
      if (gen) genGap = `Bộ điều khiển: ${CO.genNote(id, o.model)} (chức năng truyền thông chứng minh trên tờ ${c.model}).`;
    };
    // A supplier OF THIS CONFIGURATION (the same up-to-3 list as `supList` below) naming the chosen controller in a sentence not for
    // this machine. Soát #1584 N3: a supplier of the run with no row of this engine is never asked "có lắp cho tổ máy này không"
    // (G2 / G3 / G4 asked acepow-fuan / kaihua-genset while the configuration's suppliers were voltgent / weichai-power / agg-fuzhou).
    const cfgIds = [...new Set([ids.includes(altBy) ? altBy : null, ...ids].filter(Boolean))].slice(0, 3);
    const usedOf = (c) => {
      for (const id of cfgIds) {
        const o = (sup.get(id)?.controllers || []).find((y) => matchOf(y, c, true) || matchOf(y, c, false));
        if (o) return { id, model: o.model };
      }
      return null;
    };
    for (const c of ordered) {
      const off = offerAt.get(c);
      if (off) { take(off); pickC = c; break; }
      const f = makerCtl(c.model);
      if (!f) continue;
      controller = { model: c.model, make: c.make, src: { kind: "maker", supplierId: f.supplierId, n: f.n } };
      pickC = c;
      const used = usedOf(c);
      ctlWhy = `theo datasheet hãng ${c.make}, NCC chưa chào cho máy này; đủ ${c.total} chức năng truyền thông HSMT nêu${fnTxt(c)}${used ? `; ${CO.generalNote(used.id, used.model)}` : ""}`;
      if (used) ctlGap = `Bộ điều khiển: ${CO.generalNote(used.id, used.model)} (NCC có lắp cho tổ máy này không).`;
      break;
    }
    // A supplier with a row of this engine offering another controller for this machine (Khoa 13/12/2026): named on the configuration
    // with why the code took the other one.
    const ctlAll = ctlRows ? [...ctlRows.byMake.values()].flatMap(({ rows: rr }) => rr) : [];
    const whyNot = (y) => {
      const r = pool.find((x) => matchOf(y, x, true) || matchOf(y, x, false));
      if (r && pickC) {
        if (syncRank(r) > syncRank(pickC)) return "bộ hoà đồng bộ, HSMT không đòi hoà";
        if (famRank(r) > famRank(pickC)) return "không cùng hãng tổ máy, HSMT đòi đồng bộ thương hiệu";
        if (unc(r) > unc(pickC)) return `datasheet ${r.model} chứng minh ${r.fn.total - unc(r)}/${r.fn.total} chức năng bộ điều khiển khác HSMT nêu, ${pickC.model} ${pickC.fn.total - unc(pickC)}/${pickC.fn.total}`;
        return "xếp sau theo hãng / bậc";
      }
      const row = ctlAll.find((x) => matchOf(y, x, true) || matchOf(y, x, false));
      if (row && row.met < row.total) return `đạt ${row.met}/${row.total} chức năng truyền thông HSMT nêu`;
      const off = row && engOff.find((t) => t.startsWith(`${row.model}:`));
      if (off) return off.slice(row.model.length + 1).trim();
      return y.model ? "không có datasheet hãng để chấm" : "không ghi model";
    };
    const others = [];
    for (const id of ids) for (const { entry: y } of offersOn(id)) {
      const m = y.model || `${y.brand || "?"} (không ghi model)`;
      if (pickC && (matchOf(y, pickC, true) || matchOf(y, pickC, false))) continue;
      if (!others.some((o) => o.id === id && o.m === m)) others.push({ id, m, why: whyNot(y) });
    }
    const otherTxt = others.map((o) => `NCC ${o.id} chào ${o.m} cho máy này (không chọn: ${o.why})`).join("; ");
    if (otherTxt && controller) ctlWhy += `; ${otherTxt}`;
    const offGap = otherTxt ? `Bộ điều khiển: ${otherTxt}${controller ? `; code chọn ${controller.model}` : ""}.` : "";
    // Suppliers: the one offering the alternator / controller first, then the rows' order; up to 3.
    // Only suppliers with a row of this engine (check reads each one's row); the alternator's supplier is named in its `why` otherwise.
    const order = [...new Set([ids.includes(altBy) ? altBy : null, ids.includes(ctlBy) ? ctlBy : null, ...ids].filter(Boolean))].slice(0, 3);
    const supList = order.map((id) => { const r = id === ctlBy && ctlRow ? ctlRow : rs.find((x) => x.u.supplierId === id); return { supplierId: id, n: r.u.n, line: r.u.line, why: `Có dòng động cơ ${e.model}${id === altBy ? `, chào đầu phát ${alternator.model}` : ""}${id === ctlBy ? `, chào bộ điều khiển ${controller.model}` : ""}` }; });
    const r0 = rs[0];
    out.push({ composedId: `G${out.length + 1}`, composed: true,
      engine: { model: e.model, ...(e.make ? { make: e.make } : {}), src: { kind: "catalog", supplierId: r0.u.supplierId, n: r0.u.n, line: r0.u.line } },
      alternator, ...(controller ? { controller } : {}), suppliers: supList,
      composedWhy: { engine: `dòng ${r0.u.supplierId} [${r0.u.n}] qua mọi luật chọn ứng viên (dải công suất ${need?.kva ? `${fmt(need.kva)} kVA` : "của gói"})`, alternator: altWhy, controller: controller ? ctlWhy : `chưa có bộ điều khiển nào đủ mọi chức năng truyền thông HSMT nêu (hoặc HSMT không nêu): agent chọn${engOff.length ? `; bỏ ${engOff.length} bộ đủ chức năng nhưng trái điều kiện HSMT: ${engOff.slice(0, 3).join("; ")}${engOff.length > 3 ? "; …" : ""}` : ""}${otherTxt ? `; ${otherTxt}` : ""}` },
      gaps: ["Cấu hình ghép: chưa NCC nào chào trọn bộ; cần NCC xác nhận chào trọn bộ, lắp ghép động cơ – đầu phát (mặt bích SAE, đĩa khớp nối, khung), CO, khối lượng / kích thước / độ ồn tổ máy.", ...(ctlGap ? [ctlGap] : []), ...(genGap ? [genGap] : []), ...(offGap ? [offGap] : [])] });
    if (mk) perMake.set(mk, (perMake.get(mk) || 0) + 1);
  }
  return { whole, count, configs: out };
}
// The analysis' lines as requirements for altNeedOf (prep). A run of one size of several (multi): the power lines are of every
// size, so they are left out and the kVA comes from that size's `cap` alone (soát #1362 L1).
const POWER_CODES = new Set(["alt_power", "power_prime", "power_standby"]);
export function altReqsOf(specs, multi = null) {
  return (specs || []).map((s) => withCode({ item: s.item, requirement: s.requirement, quote: s.quote || "", ...(/đ[ầa]u\s*ph[áa]t|c[ủu]\s*ph[áa]t|alternator/i.test(s.item || "") ? { part: "alternator" } : {}) }))
    .filter((r) => !(multi?.sizes?.length > 1 && POWER_CODES.has(r.code)));
}
// Appended to prompt.md only for a run with composed configurations (config-prompt.md stays as main's).
export const COMPOSED_PROMPT = `

## Composed configurations (code built them; Khoa 2026-12-08)
catalog.md has a section "Cấu hình ghép (code dựng…)": configurations the code built from an engine with a supplier row in the
power band, an alternator its maker's sheet proves meets the kVA (never one on that engine's own row) and a controller meeting
the HSMT's communication functions whose sheet proves the most of its controller functions. Put EVERY one of them in \`configs\` (in addition to your own, which stay at most 8),
copying \`composedId\`, \`composed\`, \`engine\`, \`alternator\`, \`controller\`, \`suppliers\` exactly, and check EVERY requirement
on them with the same rules and care as any configuration: quotes from their own rows and sheets, \`unclear\` when no source says.
Do not change their parts (the code puts them back); only when one has no \`controller\` you may choose one as in step 2. The
weight, size, noise and tank of a composed genset: \`unclear\`, "cần NCC xác nhận". This section is about these configurations
only; choose your own configurations as the steps above say, with one change: in your own configurations keep the alternator
the supplier's row names, never one of "Đầu phát theo datasheet hãng" (those go in composed configurations only; the code marks
an offered alternator its maker's sheet proves below the kVA "không đạt theo tờ hãng" by itself).
`;
export function composedMd(comp) {
  if (!comp?.configs?.length) return "";
  const out = [`## Cấu hình ghép (code dựng, chưa NCC nào chào trọn bộ) — ${comp.configs.length} cấu hình`, "",
    `Code ước ${comp.whole} động cơ có cấu hình NCC chào trọn bộ trong 30 dòng trên (sau trần mỗi hãng) nên dựng ${comp.count} cấu hình ghép (Khoa 08/12/2026). Mỗi cấu hình một động cơ có dòng NCC qua mọi luật chọn ứng viên; đầu phát NCC chào chỉ khi tờ hãng chứng minh đạt kVA, không thì theo datasheet hãng; bộ điều khiển đủ chức năng truyền thông HSMT nêu, trong đó bộ datasheet chứng minh nhiều chức năng HSMT nhất trước, ngang nhau thì bộ NCC có dòng cùng động cơ chào cho máy này, rồi bộ thấp nhất đủ.`,
    "- Đưa MỌI cấu hình dưới đây vào `configs` của result.json, chép nguyên `composedId`, `composed`, `engine`, `alternator`, `controller`, `suppliers` (code đặt lại nếu bị sửa), và viết `checks` cho MỌI yêu cầu như cấu hình khác, trên đúng bộ phận và nguồn của nó.",
    "- KHÔNG sửa bộ phận của cấu hình ghép. Không có `controller` thì được chọn một bộ điều khiển như bước 2 (chỉ trường `controller`).",
    "- Khối lượng / kích thước / độ ồn / bồn dầu của tổ máy ghép: không cộng từ bộ phận; check `unclear`, ghi \"cần NCC xác nhận\".", ""];
  for (const c of comp.configs) {
    out.push(`### ${c.composedId}: ${c.engine.model}${c.engine.make ? ` (${c.engine.make})` : ""} + ${c.alternator.model}${c.alternator.make ? ` (${c.alternator.make})` : ""}${c.controller ? ` + ${c.controller.model}` : ""}`);
    for (const p of ["engine", "alternator", "controller"]) if (c.composedWhy[p]) out.push(`- ${p}: ${c.composedWhy[p]}`);
    const { composedWhy, ...json } = c;
    out.push("```json", JSON.stringify(json), "```", "");
  }
  return out.join("\n");
}
// check: a composed configuration keeps the parts and suppliers code gave it (composed.json of the run); the agent may only add a
// controller where none was given. Unknown composedId → dropped (the agent may not make one).
export function restoreComposed(result, composed, problems = []) {
  if (!composed?.length) { const n = (result.configs || []).length; result.configs = (result.configs || []).filter((c) => !c.composed && !c.composedId); if (n !== result.configs.length) problems.push("cấu hình ghép không có trong composed.json, đã bỏ"); return; }
  const by = new Map(composed.map((c) => [c.composedId, c]));
  result.configs = (result.configs || []).filter((c) => {
    if (!c.composed && !c.composedId) return true;
    const g = by.get(c.composedId);
    if (!g) { problems.push(`#${c.rank}: cấu hình ghép ${c.composedId || "?"} không có trong composed.json, đã bỏ`); return false; }
    for (const k of ["engine", "alternator", "suppliers"]) c[k] = structuredClone(g[k]);
    c.gaps = [...new Set([...(g.gaps || []), ...(Array.isArray(c.gaps) ? c.gaps : [])])];
    if (g.controller) c.controller = structuredClone(g.controller);
    c.composed = true;
    return true;
  });
  // Soát #1362 L6: one the code built that the agent left out is named, not lost in silence.
  const got = new Set(result.configs.filter((c) => c.composed).map((c) => c.composedId));
  for (const g of composed) if (!got.has(g.composedId)) problems.push(`cấu hình ghép ${g.composedId} (${[g.engine?.model, g.alternator?.model, g.controller?.model].filter(Boolean).join(" + ")}) code dựng, agent không đưa vào kết quả nên chưa chấm`);
}
// The need as one line of words (catalog.md, result.makerAlt).
const needText = (need) => [`${need.hz} Hz`, `≥ ${fmt(need.kva)} kVA ở cột chạy liên tục cấp ${need.ins === "F" ? "F 105 K" : "H 125 K"} / 40 °C, 3 pha${need.volts.length ? `, điện áp ${need.volts.join(" / ")} V (lấy số nhỏ nhất)` : ""}, không quá ${Math.round(MAKER_OVER * 100)} %`,
  need.exc.length && `kích từ ${need.exc.join(" / ")}`, need.sc && "ngắn mạch 300 % / 10 s", need.vreg != null && `ổn định điện áp ±${pctVi(need.vreg)} %`,
  need.makes.length && `hãng ${need.makes.join(" / ")}${need.equivalent ? " (hoặc tương đương)" : ""}`, need.origin && `xuất xứ ${needOriginName(need.origin)}`].filter(Boolean).join("; ");
export function makerAltMd(list, need) {
  if (!list?.length) return "";
  const out = [`## Đầu phát theo datasheet hãng (NCC chưa chào) — ${list.length} model, code đã lọc`, "",
    `Điều kiện code đã lọc (Khoa 20/11/2026: "miễn sao đạt yêu cầu của hsmt thì cứ gợi ý"): ${needText(need)}. Số kVA đọc ở đúng cột đó của datasheet hãng, không phải cột Standby.`,
    "- Chỉ dùng một model ở đây làm đầu phát của cấu hình khi dòng tổ máy của cấu hình KHÔNG ghi đầu phát, hoặc ghi một đầu phát mà datasheet hãng của nó thấp hơn mức kVA trên (code tự chấm và tự thay trong trường hợp này). Dòng ghi đầu phát mà hệ thống không có số liệu thì giữ đầu phát đó.",
    "- Ghi `alternator`: { \"model\", \"make\", \"src\" } với `src` chép nguyên dòng src bên dưới. Không viết check đầu phát cho model này: code viết từ datasheet hãng. Lời văn (summary, why, gaps) phải nói đầu phát chọn theo datasheet hãng, NCC CHƯA chào; không viết như nhà cung cấp đã chào.", ""];
  for (const m of list) {
    out.push(`### ${m.model} — hãng ${m.make}, ${fmt(m.kva)} kVA (${m.label})${m.derated ? `, ${figVi(m.derated, 1)} kVA sau suy giảm theo hiện trường HSMT (hệ số ${m.derate.f} của hãng)` : ""}${m.named ? " — hãng HSMT nêu" : ""}`,
      `- src: ${JSON.stringify({ kind: "maker", supplierId: m.supplierId, n: m.n })}`);
    const a = m.attrs, said = [a.insulation && `cách điện cấp ${a.insulation.value}`, a.vreg && `ổn định điện áp ±${a.vreg.value.map(pctVi).join(" / ±")} %`, a.sc300 && `ngắn mạch ${a.sc300.value.s > 10 ? `> 300 % / ${a.sc300.value.s}` : "300 % / 10"} s${a.sc300.value.all === false ? " (với kích từ AREP / PMG)" : ""}`].filter(Boolean);
    if (said.length) out.push(`- tờ hãng ghi: ${said.join("; ")}`);
    if (m.options.length) out.push(`- tuỳ chọn: ${m.options.map((o) => `${o.what} ${o.value}`).join("; ")}`);
    if (m.unknown.length) out.push(`- tờ hãng không ghi: ${m.unknown.join("; ")}`);
    out.push(m.made.at !== m.made.brand ? `- nơi sản xuất: ${m.made.at === "?" ? "chưa rõ, cần NCC xác nhận CO" : madeVi(m.made.at)} (${m.made.why}); thương hiệu ${m.make}: ${m.made.brand === "?" ? "chưa rõ" : madeVi(m.made.brand)}`
      : `- nơi sản xuất mặc định của hãng: ${m.made.at === "?" ? "chưa rõ" : madeVi(m.made.at)}`, "");
  }
  return out.join("\n");
}
// The alternator a configuration's genset row names (u.other through altOf), else null; { model, make, rec } (rec null:
// a cell the catalog has no record for).
const rowAltOf = (u, built) => {
  if (!u?.other) return null;
  const a = altOf(new Map((built.alternators || []).map((x) => [x.key, x])), u.other);
  return a ? { model: a.model, make: a.make || "", rec: a } : { model: String(u.other).trim(), make: "", rec: null };
};
const MAKER_GAP = /^Đầu phát .* chọn theo datasheet hãng/;
// PR 3d: đầu phát agent đặt cho cấu hình NCC có dòng không ghi đầu phát, có trong danh sách ghép của prep (`list` = alt-fill.json; theo
// model + loại nguồn + NCC / tờ nguồn). Kết quả lưu chạy lại không có danh sách (`list` undefined): giữ đầu phát đã gắn `altFill`.
// Gắn: `label` ALT_FILL_LABEL, `altFill` { kind, supplierId, n, line?, sheet } (trường mới cho web, tương đương `rowFill` của PR 3c),
// gap hỏi NCC; check đầu phát của agent giữ nguyên (agent đã chấm trên tờ / dòng của chính đầu phát này). true khi gắn / giữ.
const ALTFILL_GAP = /^Đầu phát .* ghép theo .*dòng chào của cấu hình không ghi đầu phát/;
// The entry of alt-fill.json the configuration's alternator is (model + kind of source + supplier), else null.
const altFillFind = (p, list) => (p?.model && Array.isArray(list) ? list.find((x) => CAT.keyOf(x.model) === CAT.keyOf(p.model) && (x.src?.kind === "maker") === (p.src?.kind === "maker" || !!p.fromMaker) && (!p.src?.supplierId || p.src.supplierId === x.src?.supplierId)) || null : null);
// altFillPut would keep / put it: in the list, or (a saved result run again without the list) already marked.
export const altFillTakes = (c, list) => !!c.alternator?.model && (!!altFillFind(c.alternator, list) || (list === undefined && !!c.alternator.altFill));
export function altFillPut(c, list) {
  const p = c.alternator;
  if (!p?.model) return false;
  const m = altFillFind(p, list);
  if (!m && !(list === undefined && p.altFill)) return false;
  if (m) {
    c.alternator = { ...p, model: m.model, ...(m.make ? { make: m.make } : {}), src: m.src, ...(m.fromMaker ? { fromMaker: true, kva: m.kva, rating: m.rating, options: m.options } : {}),
      altFill: { kind: m.src.kind, supplierId: m.src.supplierId, n: m.src.n, ...(m.src.line ? { line: m.src.line } : {}), sheet: m.sheet }, label: ALT_FILL_LABEL };
  }
  const a = c.alternator, f = a.altFill, where = f.kind === "maker" ? `datasheet hãng ${f.supplierId} [${f.n}]` : `dòng ${f.supplierId} [${f.n}] (NCC khác chào) và tờ hãng ${f.sheet?.supplierId} [${f.sheet?.n}]`;
  c.gaps = [...(c.gaps || []).filter((g) => !ALTFILL_GAP.test(g)), `Đầu phát ${a.model} ghép theo ${where}; dòng chào của cấu hình không ghi đầu phát, NCC chưa ghi: cần NCC xác nhận chào và lắp ghép được đầu phát này với động cơ ${c.engine?.model || ""}.`];
  return true;
}
// ---------- ghep-dau-phat-bo-trong (điều phối 14/12/2026; Khoa 09/12/2026 "chỉ cần bất cứ đầu phát nào đáp ứng yêu cầu hsmt thì ghép vào") ----------
// IB2600626251: agent để trống `alternator` ở cấu hình NCC có dòng không ghi đầu phát dù lượt có alt-fill.json (#6 DP024CAP, #7 4TNV98) →
// cấu hình ra "thiếu đầu phát". Nay `check` (makerAltFix) tự đặt ứng viên ĐẦU TIÊN của alt-fill.json đạt: (1) kVA của CHÍNH cấu hình
// (altFit với mức = max(mức HSMT, kVA dòng chào: prime, dòng không ghi prime thì số kVA lớn nhất dòng ghi — cách đọc chặt nhất, không
// đoán mức), như luật ghép (cột liên tục tại điện áp HSMT, suy giảm hiện trường); (2) đồng bộ thương hiệu có đầu phát → cùng họ động
// cơ (như makerAlts `engineFamily`); (3) chấm thử MỌI yêu cầu đầu phát bằng các hàm chấm code của check (`altTry`), không "không đạt"
// nào. Không đạt thì thử ứng viên kế; không ứng viên nào đạt → giữ trống + gap nêu lý do từng ứng viên. Dòng ghi công suất mà không có
// số kVA (chỉ kW) → không chọn (phải giả định hệ số công suất), gap nói rõ.
// Gắn y như agent đặt (altFillPut: nhãn, `altFill`, gap hỏi NCC) + `altFill.byCode`; check đầu phát agent viết cho "không có đầu phát" cất ở
// `altFill.checksWas`, thay bằng check "chưa rõ" mới để các hàm chấm code chấm lại trên đầu phát mới. Chạy lại với alt-fill.json: gỡ rồi
// chọn lại (lũy đẳng); chạy lại không tệp (kết quả lưu): giữ như altFillPut.
export const ALT_AUTO_RULE = "dau-phat-ghep";
const ALT_AUTO_NONE = /^Đầu phát ghép: code thử \d+ ứng viên/, ALT_CONV_GAP = /^Đầu phát ghép: dòng chào (chỉ ghi kW|ghi [\d.,]+ kVA, không nói prime hay standby|không ghi công suất)/;
// sua-1697 mục 1: an alternator the agent put on a row naming none, below that row's kVA, taken off (kept so a re-run says it again).
const ALT_PICK_OFF = /^Đầu phát ghép: code gỡ /;
// A row of alt-fill.json's `rows` (altFillOf): supplier, n, engine, genset model.
export const altRowKey = (u, engine) => [u?.supplierId || "", Number(u?.n), CAT.keyOf(engine || ""), CAT.keyOf(u?.genset || "")].join("|");
// The genset row's kVA an alternator of this configuration must give: the prime kVA; no prime → the largest kVA the row writes at any
// rating (standby / no rating: the strictest reading, no rating assumed). null: the row writes no kVA.
// ghep-dau-phat-theo-dong (Khoa 14/12/2026 qua điều phối): a row writing kW only, of a three-phase set → kVA = kW / cosφ (web/conversions.js
// kva_from_kw), cosφ the row's own (`pf` spec) else 0,8, ONLY to choose an alternator: `conv` says so, nothing is written to the supplier's
// data or shown as offered. A one-phase row (rowPhaseOf, or `phase` 1: the HSMT's) is not converted: `{ skip }`.
const ROW_LVL_VI = { prime: "liên tục", standby: "dự phòng", rated: "không ghi mức" };
export function rowKvaNeed(u, { phase = null } = {}) {
  const p = u?.power || {};
  if (p.prime?.kVA > 0) return { kva: p.prime.kVA, why: `công suất liên tục của dòng ${fmt(p.prime.kVA)} kVA` };
  const all = Object.entries(p).filter(([, v]) => v?.kVA > 0);
  if (all.length) {
    const [lvl, v] = all.reduce((a, b) => (b[1].kVA > a[1].kVA ? b : a));
    return { kva: v.kVA, ...(lvl === "rated" ? { rated: true } : {}), why: `dòng không ghi công suất liên tục, lấy số lớn nhất dòng ghi ${fmt(v.kVA)} kVA (${ROW_LVL_VI[lvl] || lvl})` };
  }
  const kws = Object.entries(p).filter(([, v]) => v?.kW > 0);
  if (!kws.length) return null;
  if (phase === 1 || rowPhaseOf(u)?.phase === 1) return { skip: "dòng chỉ ghi kW, máy 1 pha: không quy đổi sang kVA" };
  const [lvl, v] = p.prime?.kW > 0 ? ["prime", p.prime] : kws.reduce((a, b) => (b[1].kW > a[1].kW ? b : a));
  const rowPf = (u.specs || []).filter((s) => s.key === "pf").map((s) => Number(String(s.value).replace(",", ".").match(/0\.\d+|^1$/)?.[0])).find((x) => x > 0 && x <= 1);
  // sua-1697 mục 3 (Khoa duyệt kW / 0,8): the row's own cosφ only when ≤ 0,8 (a larger one gives a smaller kVA); above → 0,8.
  const own = rowPf && rowPf <= 0.8 ? rowPf : null, pf = own || 0.8, kva = Number(CONV.compute({ formula: "kva_from_kw", inputs: [{ name: "P_kW", value: v.kW }, { name: "pf", value: pf }] }).value.toFixed(1));
  return { kva, conv: { kW: v.kW, pf, fromRow: !!own }, why: `dòng chỉ ghi ${fmt(v.kW)} kW (${ROW_LVL_VI[lvl] || lvl}), quy đổi theo cosφ ${String(pf).replace(".", ",")}${own ? " của dòng" : rowPf ? ` (dòng ghi cosφ ${String(rowPf).replace(".", ",")} > 0,8, dùng 0,8)` : ""} = ${fmt(kva)} kVA, chỉ để chọn đầu phát` };
}
// The kVA an alternator composed onto row `u` must give: rowKvaNeed, a row writing no power at all → the HSMT's (`noPow`: gap asks the
// supplier, sua-1697 mục 4). null without the HSMT's kVA and the row's.
export function altRowNeed(u, need) {
  const k = rowKvaNeed(u, { phase: need?.phase });
  if (k) return k;
  return need?.kva ? { kva: need.kva, noPow: true, why: "dòng không ghi công suất, theo mức HSMT" } : null;
}
// The gaps of how the row's kVA was read (rated / converted kW / none written), before altFillPut's own gap (same order on a re-run).
export function altRowGaps(c, k) {
  c.gaps = (c.gaps || []).filter((g) => !ALT_CONV_GAP.test(g));
  if (k?.rated) c.gaps.push(`Đầu phát ghép: dòng chào ghi ${fmt(k.kva)} kVA, không nói prime hay standby; code chọn đầu phát từ ${fmt(k.kva)} kVA: cần NCC xác nhận mức công suất.`);
  if (k?.conv) c.gaps.push(`Đầu phát ghép: dòng chào chỉ ghi kW, code quy đổi theo cosφ ${String(k.conv.pf).replace(".", ",")}${k.conv.fromRow ? " của dòng" : ""} (${fmt(k.conv.kW)} kW → ${fmt(k.kva)} kVA) chỉ để chọn đầu phát, không phải số NCC chào: cần NCC xác nhận công suất kVA.`);
  if (k?.noPow) c.gaps.push(`Đầu phát ghép: dòng chào không ghi công suất, code chọn theo mức HSMT (${fmt(k.kva)} kVA): cần NCC xác nhận.`);
}
// Undo an auto-fill of an earlier check run (before choosing afresh): the agent's alternator checks come back, the code's go.
export function altAutoUndo(c) {
  const f = c.alternator?.altFill;
  if (!f?.byCode) return false;
  // In place: each alternator check goes back to the agent's of the same item; the code's other alternator checks go.
  const was = new Map((f.checksWas || []).map((x) => [norm(x.item), x])), back = new Set();
  c.checks = (c.checks || []).flatMap((x) => { if (x.part !== "alternator") return [x]; const k = norm(x.item), w = was.get(k); if (!w || back.has(k)) return []; back.add(k); return [structuredClone(w)]; });
  for (const [k, w] of was) if (!back.has(k)) c.checks.push(structuredClone(w));
  c.gaps = (c.gaps || []).filter((g) => !ALTFILL_GAP.test(g) && !ALT_AUTO_NONE.test(g) && !ALT_CONV_GAP.test(g));
  c.alternator = null;
  return true;
}
// `list`: alt-fill.json; `u`: the configuration's row; `try_(t, need)`: the alternator not_met items of `t` (a copy with the alternator
// placed) scored by check's own rules; `fam`: the engine's family under a brand sync that asks the alternator, else null.
// `more(need)` (sua-1697 mục 6): the makers' sheets at this row's own kVA (makerAlts at check, altMakerCand), tried after the run's
// list, so a row outside the 30 has an alternator enough for ITSELF without another row of the 30 needing as much.
export function altAuto(c, list, { u, need, reqs = [], RT, sourcesDir, try_ = null, fam = null, more = null } = {}) {
  let tried = list.length;
  const k = altRowNeed(u, need), none = (why) => { c.gaps = [...(c.gaps || []).filter((g) => !ALT_AUTO_NONE.test(g)), `Đầu phát ghép: code thử ${tried} ứng viên của lượt, không ghép: ${why}.`]; return false; };
  if (!need?.kva || !need.hz) return none(`code không đọc được ${!need?.kva ? "mức kVA" : "tần số"} đầu phát của HSMT`);
  if (k?.skip) return none(k.skip);
  if (!k) return none("dòng chào không ghi công suất nên code không tính được đầu phát phải đủ bao nhiêu");
  const needC = { ...need, kva: Math.max(need.kva, k.kva) }, off = [];
  // ghep-dau-phat-theo-dong: the row's own list (alt-fill.json `rows`, in its order) first, then the rest of the run's list, then (sua-1697
  // mục 6) the makers' sheets at the row's kVA not in the list.
  const key = altRowKey(u, c.engine?.model), own = list.filter((m) => m.rows && key in m.rows).sort((a, b) => a.rows[key] - b.rows[key]);
  const order = [...own, ...list.filter((x) => !own.includes(x))], inList = new Set(order.map((m) => CAT.keyOf(m.model)));
  const extra = (more ? more(needC) : []).filter((m) => !inList.has(CAT.keyOf(m.model)) && inList.add(CAT.keyOf(m.model)));
  tried += extra.length;
  for (const m of [...order, ...extra]) {
    // sua-1697 mục 2: ≥ the row's kVA, no tolerance.
    const f = altCandFit(RT, needC, m, sourcesDir);
    if (f.state !== "ok") { off.push(`${m.model} ${f.state === "below" ? `tờ hãng ${fmt(f.max)} kVA (cột liên tục) < ${fmt(needC.kva)} kVA cần` : `tờ hãng không chứng minh đủ ${fmt(needC.kva)} kVA tại điện áp HSMT`}`); continue; }
    if (fam && familyOf(m.make) !== fam) { off.push(`${m.model} hãng ${m.make || "không rõ"}, HSMT đòi đồng bộ thương hiệu đầu phát với động cơ (${fam})`); continue; }
    const t = structuredClone(c), was = (c.checks || []).filter((x) => x.part === "alternator");
    t.alternator = { model: m.model, ...(m.make ? { make: m.make } : {}), src: m.src, ...(m.fromMaker ? { fromMaker: true, kva: m.kva, rating: m.rating, options: m.options } : {}),
      altFill: { kind: m.src.kind, supplierId: m.src.supplierId, n: m.src.n, ...(m.src.line ? { line: m.src.line } : {}), sheet: m.sheet, byCode: true, kva: needC.kva, ...(k.conv ? { conv: k.conv } : {}), checksWas: structuredClone(was) }, label: ALT_FILL_LABEL };
    const fresh = (x) => ({ item: x.item, requirement: x.requirement || "", hsmtQuote: x.hsmtQuote || "", part: "alternator", level: x.level === "option" ? "option" : "core", status: "unclear",
      offered: `${m.model} (đầu phát ghép, chưa có nguồn cho điểm này)`, byCode: true, altAuto: true, note: "Code ghi: đầu phát ghép do code chọn (dòng chào không ghi đầu phát); điểm tờ hãng không ghi cần NCC xác nhận." });
    t.checks = (c.checks || []).map((x) => (x.part === "alternator" ? fresh(x) : x));
    // The kVA of an offered alternator from its maker's sheet (the maker's own list has makerAltChecks, alt_power).
    const r = !m.fromMaker && reqs.find((q) => q.code === "alt_power" && !q.byCode), lim = r && primeKvaOf(reqTxt(r));
    if (r && lim && f.max >= lim - 0.5) {
      const i = t.checks.findIndex((y) => norm(y.item) === norm(r.item)), x = i < 0 ? null : t.checks[i];
      const chk = { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", part: "alternator", level: r.level === "option" ? "option" : "core", byCode: true, rule: ALT_AUTO_RULE,
        status: f.derateMissing ? "unclear" : "met", offered: `${m.model}: ${fmt(f.max)} kVA (${f.col.label}, datasheet hãng)`, sourceQuote: (f.col.lines || []).join(" "), sheetSrc: { supplierId: f.col.top.supplierId, n: f.col.top.n },
        note: `Code đọc từ tờ hãng (${f.col.top.supplierId}), cột ${f.col.label}: ${fmt(f.max)} kVA ≥ ${fmt(needC.kva)} kVA (${k.why}; HSMT ${fmt(need.kva)} kVA)${f.derateMissing ? `; nguồn hãng không có hệ số suy giảm theo ${f.derateMissing.join(" và ")} của hiện trường: chưa rõ` : ""}.` };
      if (x) t.checks[i] = chk; else t.checks.push(chk);
    }
    const bad = try_ ? try_(structuredClone(t), need) : [];
    if (bad.length) { off.push(`${m.model} không đạt khi chấm: ${bad.join(", ")}`); continue; }
    Object.assign(c, { alternator: t.alternator, checks: t.checks });
    c.gaps = (c.gaps || []).filter((g) => !ALT_AUTO_NONE.test(g));
    // Soát #1690 (điều phối 14/12/2026): a row writing "40 kVA" with no rating is said so. Before altFillPut, which puts its own gap last
    // (a saved result run again keeps the same order).
    altRowGaps(c, k);
    altFillPut(c, undefined);
    return true;
  }
  return none(`${off.join("; ")} (${k.why}, HSMT ${fmt(need.kva)} kVA)`);
}
// The words of a row (cells split on "|") that spell `model` as the row writes it ("TAL A42 E" for TAL-A42-E), else null.
export function rowSpell(texts, model) {
  const key = CAT.keyOf(model || "");
  if (!key) return null;
  for (const t of texts) for (const cell of String(t || "").split("|")) {
    const w = cell.trim().split(/\s+/).filter(Boolean);
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= Math.min(w.length, i + 6); j++) { const s = w.slice(i, j).join(" "); if (CAT.keyOf(s) === key) return s; }
  }
  return null;
}
// check: the alternators of the maker list on the configurations (see above). An earlier run's own choice is undone first,
// so a check run again decides afresh. Returns the need (result.makerAlt) or null.
export function makerAltFix(result, { suppliers = [], RT, built, rowOf = () => null, sheetUseOf = () => null, hsmtText = "", cap = null, sync = null, problems = [], sourcesDir, altFill = undefined, altTry = null } = {}) {
  const reqs = result.requirements || [], need = altNeedOf(reqs, { cap, hsmtText }), on = makerAltOn();
  const syncAlt = !!sync?.parts?.includes("alternator");
  const recMake = (m) => (built.engines || []).find((x) => x.key === CAT.keyOf(m || ""))?.make || "";
  const list = (c) => (on ? makerAlts(suppliers, RT, need, { all: true, sourcesDir, engineFamily: syncAlt ? familyOf(c.engine?.make, recMake(c.engine?.model), c.engine?.model) : null }) : []);
  // An alternator a row names is "below" when its sheet's column is under the kVA needed; with a site above 40 °C / 1 000 m
  // (D2, 21/11/2026), under it after the maker's derating of the sheet that gave the largest figure (makerDerate). No factor
  // in the sources → the column as written (not proven below, the alternator stays).
  const below = (model) => {
    const col = contKva(ratingsFor(RT.alt, model), need);
    if (!need.kva || !col) return null;
    const dr = need.site && col.top ? makerDerate(col.top, need.site, sourcesDir) : null;
    const max = dr?.f ? col.max * dr.f : col.max;
    return max < need.kva - 0.5 ? { ...col, ...(dr?.f ? { derated: Number(max.toFixed(1)), derate: dr } : {}) } : null;
  };
  let used = 0;
  const one = composedOn();
  for (const c of result.configs || []) {
    // A composed configuration's alternator is the code's own choice at prep (kiểm C already made): left as it is.
    if (c.composed) continue;
    // ghep-dau-phat-bo-trong: an auto-fill of an earlier run is undone and chosen afresh when the run's list is here.
    if (one && Array.isArray(altFill)) { altAutoUndo(c); c.gaps = (c.gaps || []).filter((g) => !ALT_AUTO_NONE.test(g)); }
    let restored = false;
    if (c.alternator?.fromMaker && c.alternator.byCode) { c.alternator = c.alternator.was ? c.alternator.was : null; restored = !!c.alternator; }
    c.gaps = (c.gaps || []).filter((g) => !MAKER_GAP.test(g));
    altSheetRestore(c);
    if (c.alternator) delete c.alternator.sheetBelow;
    const p = c.alternator, u = rowOf(c.genset?.src || c.engine?.src), rowAlt = rowAltOf(u, built), rowBad = rowAlt && below(rowAlt.model);
    // ghep-dau-phat-bo-trong: a one-model sheet (no `u.line`, sheetUseOf) naming no alternator is a row naming none, for alt-fill.
    const su = u ? null : sheetUseOf(c.genset?.src || c.engine?.src, c.engine?.model), noAltRow = !rowAlt && (u || (su && !rowAltOf(su, built)));
    const fill = (m, mine, was = null, why = "") => {
      c.alternator = { model: m.model, make: m.make, src: { kind: "maker", supplierId: m.supplierId, n: m.n, url: m.url, lines: m.lines }, fromMaker: true, ...(mine ? { byCode: true } : {}),
        kva: m.kva, rating: m.label, options: m.options, ...(was ? { was, wasWhy: why } : {}) };
      if (mine) c.checks = (c.checks || []).filter((x) => x.part !== "alternator");
      c.gaps = [...(c.gaps || []), `Đầu phát ${m.model} (${m.make}) chọn theo datasheet hãng, NCC chưa chào${was ? ` (NCC chào ${was.model}: ${why})` : ""}: cần NCC xác nhận chào được đầu phát này và lắp ghép với động cơ ${c.engine?.model || ""} (mặt bích SAE, đĩa khớp nối, khung).`];
      used++;
    };
    const why = (col) => col.derated != null
      ? `${fmt(col.max)} kVA ở cột ${col.label} × hệ số suy giảm ${col.derate.f} của hãng theo hiện trường HSMT = ${figVi(col.derated, 1)} kVA < ${fmt(need.kva)} kVA cần`
      : `${fmt(col.max)} kVA ở cột ${col.label} < ${fmt(need.kva)} kVA cần`;
    // PR 3 (cờ GENBID_COMPOSED, Khoa 08/12/2026): makerAltFix lên prep. Cấu hình NCC giữ đầu phát NCC chào; tờ hãng chứng minh dưới
    // mức kVA → `sheetBelow`, altSheetChecks ghi "không đạt theo tờ hãng". Bản sửa (đầu phát theo tờ hãng) là cấu hình ghép của prep:
    // đầu phát agent chọn theo tờ hãng bị trả về đầu phát dòng ghi, code không tự thêm / thay.
    if (one) {
      // PR 3d: dòng không ghi đầu phát + agent đặt một đầu phát ghép của prep (alt-fill.json) → giữ, nhãn + gap hỏi NCC.
      // sua-1697 mục 1 (soát #1697): the agent's pick goes through altFit at THIS row's kVA (max HSMT, rowKvaNeed), ≥ with no tolerance,
      // the HSMT's frequency / phase / voltage, like the code's own pick; below → taken off, altAuto chooses again (none → empty + why).
      const fam = syncAlt ? familyOf(c.engine?.make, recMake(c.engine?.model), c.engine?.model) : null;
      const more = (n) => (on ? makerAlts(suppliers, RT, n, { all: true, sourcesDir, engineFamily: fam }).map(altMakerCand) : []);
      if (noAltRow && p?.model && altFillTakes(c, altFill)) {
        const k = altRowNeed(u || su, need), kv = k && !k.skip ? Math.max(need.kva || 0, k.kva) : need.kva;
        const entry = altFillFind(p, altFill) || { ...p, sheet: p.altFill?.sheet };
        const f = k && !k.skip && need.kva && need.hz ? altCandFit(RT, { ...need, kva: kv }, entry, sourcesDir) : null;
        if (f?.state === "ok") { altRowGaps(c, k); altFillPut(c, altFill); continue; }
        const why = !k ? "code không đọc được mức kVA của HSMT lẫn của dòng" : k.skip ? k.skip : !need.hz ? "code không đọc được tần số HSMT"
          : f.state === "below" ? `tờ hãng ${fmt(f.max)} kVA (cột liên tục) < ${fmt(kv)} kVA cần (${k.why})`
          : `tờ hãng không chứng minh đủ ${fmt(kv)} kVA, ${need.hz} Hz, ${need.phase === 1 ? 1 : 3} pha tại điện áp HSMT (${k.why})`;
        problems.push(`#${c.rank} đầu phát ghép ${p.model}: ${why}; code gỡ và chọn lại`);
        c.gaps = [...(c.gaps || []).filter((g) => !ALT_PICK_OFF.test(g)), `Đầu phát ghép: code gỡ ${p.model} agent chọn cho dòng không ghi đầu phát: ${why}.`];
        c.alternator = null;
        if (!altAuto(c, Array.isArray(altFill) ? altFill : [], { u: u || su, need, reqs, RT, sourcesDir, try_: altTry, fam, more })) {
          c.checks = (c.checks || []).map((x) => (x.part === "alternator" ? { ...x, status: "unclear", offered: "", byCode: true, note: `Code ghi: đã gỡ đầu phát ${p.model} (không đủ công suất của dòng), cấu hình để trống đầu phát.` } : x));
        }
        continue;
      }
      if (p?.src?.kind === "maker") {
        problems.push(`#${c.rank} đầu phát ${p.model} (datasheet hãng): đầu phát theo tờ hãng chỉ ở cấu hình ghép, cấu hình NCC giữ đầu phát dòng ghi${rowAlt ? ` (${rowAlt.model})` : " (dòng không ghi)"}`);
        c.alternator = rowAlt ? { model: rowAlt.model, ...(rowAlt.make ? { make: rowAlt.make } : {}), src: c.genset?.src || c.engine?.src } : null;
        c.checks = (c.checks || []).filter((x) => x.part !== "alternator");
      }
      // ghep-dau-phat-bo-trong: the row names no alternator and the agent left it empty (or put one not in the list) → the code places
      // the first candidate of the run's list that meets this configuration's kVA and every alternator requirement.
      if (noAltRow && !c.alternator?.model && Array.isArray(altFill) && altFill.length) {
        altAuto(c, altFill, { u: u || su, need, reqs, RT, sourcesDir, try_: altTry, fam, more });
        continue;
      }
      // Soát #1381 N4: đầu phát khôi phục từ `was` của lượt trước giữ chữ agent viết ("TAL-A42-E"); cùng khoá với đầu phát dòng ghi thì
      // lấy tên như dòng đọc ra, kẻo "model … không có trong nguồn".
      if (restored && rowAlt && c.alternator && CAT.keyOf(c.alternator.model || "") === CAT.keyOf(rowAlt.model)) c.alternator.model = rowSpell([u?.line, u?.other], rowAlt.model) || rowAlt.model;
      const q = c.alternator, bad = on && q?.model && !q.fromMaker ? below(q.model) : null;
      if (bad) q.sheetBelow = { kva: need.kva, max: bad.derated ?? bad.max, label: bad.label, why: why(bad), lines: bad.lines || [], src: { supplierId: bad.top.supplierId, n: bad.top.n } };
      continue;
    }
    if (p?.src?.kind === "maker") {
      // The agent's pick from the list: kept when the list has it and the row allows it.
      const m = list(c).find((x) => x.supplierId === p.src.supplierId && CAT.keyOf(x.model) === CAT.keyOf(p.model || ""));
      if (m && (!rowAlt || rowBad)) { fill(m, false, rowBad ? { model: rowAlt.model, make: rowAlt.make } : null, rowBad ? why(rowBad) : ""); continue; }
      problems.push(`#${c.rank} đầu phát ${p.model} (datasheet hãng): ${!m ? "không có trong danh sách đầu phát hãng đạt HSMT" : `dòng tổ máy ghi đầu phát ${rowAlt.model} chưa bị chứng minh là không đạt`}, đã bỏ`);
      c.alternator = rowAlt ? { model: rowAlt.model, ...(rowAlt.make ? { make: rowAlt.make } : {}), src: c.genset?.src || c.engine?.src } : null;
      c.checks = (c.checks || []).filter((x) => x.part !== "alternator");
      if (rowAlt) continue;
    }
    const q = c.alternator;
    // (2) a named alternator with no maker figures, or one that meets: kept. A row that names one the agent left out: left.
    if (q?.model) {
      const bad = below(q.model);
      if (!bad) continue;
      const m = list(c)[0];
      if (m) fill(m, true, { model: q.model, ...(q.make ? { make: q.make } : {}), src: q.src }, why(bad));
      continue;
    }
    if (rowAlt) continue;
    const m = list(c)[0];
    if (m) fill(m, true);
  }
  if (!on || !need.kva || !need.hz) { delete result.makerAlt; return null; }
  result.makerAlt = { need: needText(need), used };
  return need;
}
// PR 3 (cờ GENBID_COMPOSED): check công suất đầu phát "không đạt theo tờ hãng" cho đầu phát NCC chào mà tờ hãng chứng minh dưới mức
// (`alternator.sheetBelow`, makerAltFix). Check cũ của agent giữ ở `altSheetWas`; altSheetRestore (đầu makerAltFix) trả lại trước khi
// chấm lại, check code tự thêm thì bỏ (lũy đẳng).
export function altSheetRestore(c) {
  c.checks = (c.checks || []).flatMap((x) => (!x?.altSheet ? [x] : x.altSheetWas ? [x.altSheetWas] : []));
  return c;
}
export function altSheetChecks(c, reqs = []) {
  const b = c.alternator?.sheetBelow;
  if (!b || c.alternator.fromMaker) return c;
  const r = reqs.find((q) => q.code === "alt_power" && !q.byCode);
  if (!r) return c;
  const i = (c.checks || []).findIndex((y) => norm(y.item) === norm(r.item)), x = i < 0 ? null : c.checks[i];
  const check = { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: `${c.alternator.model}: ${fmt(b.max)} kVA (${b.label}, datasheet hãng)`,
    sourceQuote: (b.lines || []).join(" "), part: "alternator", level: r.level === "option" ? "option" : "core", status: "not_met", byCode: true, rule: "dau-phat-to-hang", altSheet: true, sheetSrc: b.src,
    // Soát #1391 N4: không in số nguồn "[n]" ở chữ hiển thị (web/CLAUDE.md); số nguồn còn ở `sheetSrc`.
    note: `Không đạt theo tờ hãng: ${b.why} (tờ ${b.src.supplierId}). Đầu phát NCC chào giữ nguyên; bản thay đầu phát đạt là cấu hình ghép.`,
    ...(x ? { altSheetWas: structuredClone(x) } : {}) };
  if (x) c.checks[i] = check; else c.checks = [...(c.checks || []), check];
  return c;
}
// The alternator checks the code writes from the maker's sheet of a configuration's alternator chosen that way: its kVA at
// the continuous column (alt_power); a site above 40 °C / 1 000 m leaves it unclear (the maker's derating, not computed);
// its origin by the make's default place (Khoa's answer 4: a brand asked is met, a place asked needs the CO).
export function makerAltChecks(c, reqs = [], need = null, { sourcesDir } = {}) {
  const p = c.alternator;
  if (!p?.fromMaker || !need) return c;
  const src = (lines) => ({ supplierId: p.src.supplierId, n: p.src.n, url: p.src.url, lines });
  const r = reqs.find((q) => q.code === "alt_power" && !q.byCode), o = r && openCheck(c, r), lim = r && primeKvaOf(reqTxt(r));
  const hot = need.site && ((need.site.temp || 0) > 40 || (need.site.alt || 0) > 1000);
  // Above the column's 40 °C / 1 000 m: the maker's derating from its saved sources (makerDerate, B2); none → unclear.
  const d = hot ? makerDerate({ supplierId: p.src?.supplierId, n: p.src?.n, model: p.model }, need.site, sourcesDir) : null;
  const eff = d?.f ? p.kva * d.f : null;
  // A requirement in kW only ("≥ 200 kW") has no kVA to compare: not met by default (Codex R256), it stays the agent's.
  const kwOnly = !lim && r && /\d\s*kWe?\b/i.test(reqTxt(r));
  if (o && p.kva && !kwOnly && (hot || !lim || p.kva >= lim - 0.5)) {
    // The sheet's kVA row (with the model's own line before it when the sheet writes the model on a line of its own).
    const L = p.src.lines || [], k = L.map((l) => /\bkVA\b/.test(l)).lastIndexOf(true), from = k > 0 && !/\bkVA\b/.test(L[k - 1]) && /^\|?\s*(TAL|LSA)\b/i.test(L[k - 1]) ? k - 1 : k;
    const at = hot ? `HSMT có điều kiện hiện trường (${[need.site.temp > 40 && `${need.site.temp} °C`, need.site.alt > 1000 && `${fmt(need.site.alt)} m`].filter(Boolean).join(", ")}) vượt 40 °C / 1 000 m của cột này` : "";
    const calc = eff != null ? `${fmt(p.kva)} kVA × ${d.parts.map((x) => x.factor).join(" × ")} = ${figVi(eff, 1)} kVA` : "";
    const status = !hot ? "met" : eff == null ? "unclear" : !lim || eff >= lim - 0.5 ? "met" : "not_met";
    const how = d ? d.parts.map((x) => `hệ số ${x.what} ${x.factor} (${x.why}; ${x.src.supplierId} [${x.src.n}]: "${x.src.line}")`).join("; ") : "";
    putCheck(c, o.x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: `${eff != null ? `${figVi(eff, 1)} kVA sau suy giảm (${fmt(p.kva)} kVA ` : `${fmt(p.kva)} kVA (`}${p.rating}; datasheet hãng ${p.make})`, sourceQuote: k >= 0 ? L.slice(from, k + 1).join(" ") : "",
      part: "alternator", level: r.level || "core", status, byCode: true, rule: "dau-phat-hang", sheetSrc: src(p.src.lines || []),
      ...(d?.parts.length ? { derate: d.parts.map((x) => ({ what: x.what, factor: x.factor, src: x.src })) } : {}),
      note: `Code đọc từ datasheet hãng (${p.src.supplierId} [${p.src.n}]), cột ${p.rating}.${!hot ? ""
        : eff != null ? ` ${at}: ${how}; ${calc} ${status === "met" ? "≥" : "<"} ${lim ? `${fmt(lim)} kVA HSMT` : "mức HSMT"}.`
        : ` ${at}: ${how ? `${how}; ` : ""}nguồn đã lưu của hãng không có hệ số suy giảm theo ${d?.missing.join(" và ") || "điều kiện này"} (đã tìm trong tờ ${p.src.supplierId} [${p.src.n}]${/^LSA\b/i.test(p.model || "") ? ` và ${DERATE_LS.supplierId} [${DERATE_LS.n}]` : ""}): chưa rõ.`}` });
  }
  const own = (q) => { const x = (c.checks || []).find((y) => norm(y.item) === norm(q.item)); return x && x.byCode && x.rule !== "dau-phat-hang" ? null : { x }; };
  const base = (q) => ({ item: q.item, requirement: q.requirement || "", hsmtQuote: q.quote || "", part: "alternator", level: q.level === "option" ? "option" : "core", byCode: true, rule: "dau-phat-hang" });
  // The make the HSMT names: the maker's make among them → met (its "tương đương" does not matter then).
  for (const q of reqs.filter((x) => x.code === "alt_make" && !x.byCode)) {
    const o = own(q);
    if (o && need.makes?.includes(p.make)) putCheck(c, o.x, { ...base(q), offered: `${p.make} (đầu phát ${p.model} chọn theo datasheet hãng, NCC chưa chào)`, status: "met", note: `Code ghi: HSMT nêu hãng ${p.make}.` });
  }
  // The model the HSMT names: the same model → met; another model of the maker → not concluded (Khoa decides whether a
  // model of the same make meeting the kVA stands for the named one).
  for (const q of reqs.filter((x) => x.code === "alt_model" && !x.byCode)) {
    const o = own(q), k = CAT.keyOf(reqTxt(q));
    if (!o || !k) continue;
    // Khoa 20/11/2026: "cho đạt khi có 'hoặc tương đương'".
    const same = modelNamed(reqTxt(q), p.model), eq = /t[ưu]ơng\s*đ[ưu]ơng|equivalent/i.test(reqTxt(q));
    const why = `đầu phát chọn theo datasheet hãng là ${p.model} (cùng hãng ${p.make}, ${fmt(p.kva)} kVA ${p.rating || ""}, đạt mức kVA HSMT)`;
    putCheck(c, o.x, { ...base(q), offered: `${p.model} (${p.make}, chọn theo datasheet hãng, NCC chưa chào)`, status: same || eq ? "met" : "unclear",
      note: same ? "Code ghi: đúng model HSMT nêu, có trong datasheet hãng."
        : eq ? `Code ghi: HSMT nêu model "${q.requirement || q.quote}" (có "tương đương"); ${why}, thay cho model HSMT nêu vì model đó không có trong danh sách code lọc (không có trong datasheet hãng đã lưu hoặc không đạt điều kiện lọc).`
        : `Code ghi: HSMT nêu model "${q.requirement || q.quote}" (không ghi "tương đương"); ${why}, không phải model đó: cần xem HSMT có nhận model khác cùng hãng.` });
  }
  for (const q of reqs.filter((x) => x.code === "alt_origin" && !x.byCode)) {
    const t = reqTxt(q);
    // A plant's sheet (MAKER_PLANT) says where it is made; otherwise the make's default place, not proven (decision 4).
    const made = makerMadeOf(p.src?.supplierId, p.make, p.model), plant = !!makerPlantOf(p.src?.supplierId, p.model);
    const where = made.at === "?" ? `hãng ${p.make}${made.why && !/^mặc định/.test(made.why) ? `, nơi sản xuất chưa rõ (${made.why})` : ""}` : plant ?`hãng ${p.make}, sản xuất tại ${madeVi(made.at)} (${made.why})` : `hãng ${p.make}, sản xuất mặc định tại ${madeVi(made.at)}`;
    if (!/\bG\s?-?(7|20)\b/.test(t)) {
      // A country the HSMT names, not a group: met when the plant's sheet is of that country, else to be confirmed (CO).
      const o = own(q);
      if (!o || !t.trim()) continue;
      const ok = plant && countryNamed(t, made.at);
      putCheck(c, o.x, { ...base(q), offered: `Đầu phát ${p.model} (${where})`, status: ok ? "met" : "confirm", ...(ok ? {} : { confirm: "document" }),
        note: ok ? `Code ghi: ${where}; HSMT ghi xuất xứ "${q.requirement || q.quote}"; đầu phát chọn theo datasheet hãng, NCC chưa chào.`
          : `Cần xác nhận nơi sản xuất đầu phát (CO): đầu phát chọn theo datasheet hãng, NCC chưa chào; ${where}; HSMT ghi xuất xứ "${q.requirement || q.quote}".` });
      continue;
    }
    // Nhóm + vùng / nước HSMT liệt kê cùng nó, "hoặc tương đương" (reqGroupOf, doc-nen-xuat-xu 13/12/2026).
    const basis = madeBasisOf(q.quote) || madeBasisOf(q.requirement), rg = reqGroupFor(q.requirement, q.quote, "alternator") || reqGroupOf(t), gName = rg.label;
    // The brand asked → the make's own country; the place asked → where it is made (a plant's sheet: known).
    const at = basis === "brand" ? made.brand : made.at, inG = at !== "?" && reqGroupHas(rg, at), wide = at !== "?" && !inG && rg.open;
    // A sheet whose plant is unknown on purpose (NO_PLANT: Stamford S4–S7, Khoa 21/11/2026): the place asked → the CO.
    const noPlace = basis && basis !== "brand" && at === "?" && !makerPlantOf(p.src?.supplierId, p.model) && !!NO_PLANT[p.src?.supplierId]?.re.test(String(p.model || "").trim());
    if (!basis || (at === "?" && !noPlace)) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(q.item));
    if (x && x.byCode && x.rule !== "dau-phat-hang" && x.rule !== "noi-san-xuat") continue;
    const status = noPlace || wide ? "confirm" : !inG ? "not_met" : basis === "brand" ? "met" : "confirm";
    putCheck(c, x, { item: q.item, requirement: q.requirement || "", hsmtQuote: q.quote || "", offered: `Đầu phát ${p.model} (${where})`, part: "alternator", level: q.level === "option" ? "option" : "core", status, byCode: true, rule: "dau-phat-hang",
      ...(status === "confirm" ? { confirm: "document" } : {}),
      note: wide ? `Cần xác nhận ${basis === "brand" ? "thương hiệu / " : ""}nơi sản xuất đầu phát (CO): đầu phát chọn theo datasheet hãng, NCC chưa chào; ${basis === "brand" ? `thương hiệu ${p.make} (${madeVi(at)})` : where} ngoài nhóm, nhưng HSMT ghi "hoặc tương đương" (${gName}).`
        : status === "confirm" ? `Cần xác nhận nơi sản xuất đầu phát (CO): đầu phát chọn theo datasheet hãng, NCC chưa chào; ${where}; HSMT đòi nơi sản xuất ${gName}.`
        : status === "met" ? `Code ghi: thương hiệu ${p.make} (${madeVi(made.brand)}) thuộc nhóm ${gName}; đầu phát chọn theo datasheet hãng, NCC chưa chào.` : `Code ghi: ${basis === "brand" ? `thương hiệu ${p.make} (${madeVi(at)})` : where}, ngoài nhóm ${gName}.` });
  }
  return c;
}
export function altKvaRange(list = []) {
  const by = new Map();
  for (const x of list) { const k = `${x.supplierId}#${x.n}`, o = by.get(k) || { max: 0, lines: [] }; o.max = Math.max(o.max, ...x.values); o.lines.push(x); by.set(k, o); }
  const m = [...by.values()].map((o) => o.max);
  if (!m.length) return null;
  if (!near(Math.min(...m), Math.max(...m))) return { conflict: m };
  return { max: Math.max(...m), src: { lines: [...by.values()].flatMap((o) => o.lines).slice(0, 3).map(({ supplierId, n, line }) => ({ supplierId, n, line })) } };
}
// The kW of a power requirement of the HSMT at a rating ("≥ 160 kVA / 128 kW").
const hsmtKw = (reqs, rating) => {
  const r = (reqs || []).find((q) => q.code === (rating === "prime" ? "power_prime" : "power_standby"));
  const n = r ? [...flat(`${r.requirement || ""}`).matchAll(/(\d+(?:[.,]\d+)?)\s*kWe?\b/gi)].map((m) => Number(m[1].replace(",", "."))) : [];
  return n.length ? Math.max(...n) : null;
};
export function comboChecks(c, { combo, row, engFacts = [], altFacts = [], altKva = [], altRatings = [], reqs = [], phase = null }) {
  const out = {}, asks = [], warnings = [];
  // 1. Power balance (2026-11-10, PR 3): the engine's kWm at a rating × the alternator's efficiency against the set's kWe at
  // that rating (its row) and the HSMT's. Every figure is a RANGE of what the sources give: the stored datasheets lost
  // their column titles (which voltage, load, temperature class a figure is of), so the code does not pick one. Met
  // ("ok") when even the lowest product reaches the need, "low" (a warning) when even the highest does not, otherwise
  // not concluded. The engine's kWm: kwmOf (the row states its frequency; a maker's figure or two agreeing sources; never
  // an assembler's "Prime power / Speed" that is the set's own kWe). Efficiency: the alternator model's "Efficiency"
  // lines (not "Mechanical Efficiency"), 80–99.9%, sources whose ranges do not overlap are not used.
  const kw = kwmOf(row, engFacts), lab = altColumns(altRatings, { hz: Number(row?.freq) || null, rating: kw && !kw.conflict ? kw.rating : "prime", reqs, phase: phase === 1 ? 1 : 3 }), eff = lab?.eff || effRange(altFacts);
  const miss = [!kw ? "công suất động cơ có ghi mức prime / standby ở tần số mà dòng tổ máy ghi" : kw.conflict && `công suất động cơ (các nguồn lệch > 3%: ${kw.conflict.join(" / ")} kW)`,
    !eff ? "hiệu suất đầu phát theo model" : eff.conflict && `hiệu suất đầu phát (các nguồn không trùng khoảng: ${eff.conflict.join(" / ")})`].filter(Boolean);
  if (!miss.length) {
    const lo = CONV.compute({ formula: "kwe_from_kwm", inputs: [{ name: "P_kWm", value: kw.min }, { name: "eff_pct", value: eff.min }] }).value;
    const hi = CONV.compute({ formula: "kwe_from_kwm", inputs: [{ name: "P_kWm", value: kw.max }, { name: "eff_pct", value: eff.max }] }).value;
    const set = row?.power?.[kw.rating]?.kW ?? null, req = hsmtKw(reqs, kw.rating), need = Math.max(set ?? 0, req ?? 0) || null;
    const rg = (a, b, u) => (Math.abs(a - b) < 0.05 ? `${fmt(a)}${u}` : `${fmt(a)}–${fmt(b)}${u}`);
    const head = `Động cơ ${rg(kw.min, kw.max, " kWm")} (${kw.rating}${kw.gross ? ", gross" : ""}, ${kw.freq} Hz${kw.rpm ? ` / ${kw.rpm} v/p` : ""}) × hiệu suất đầu phát ${rg(eff.min, eff.max, "%")}${eff.label ? ` (${eff.label})` : ""} = ${rg(lo, hi, " kWe")}`;
    const inputs = { engine: kw.src, eff: eff.src };
    if (!need) out.power = { status: "missing", text: `${head}; không có số kWe ${kw.rating} của tổ máy hay HSMT để so.`, inputs };
    else {
      const who = need === req ? "HSMT" : "dòng tổ máy", status = lo >= need - 0.5 ? "ok" : hi < need - 0.5 ? "low" : "unsure";
      out.power = { status, value: [lo, hi], need, rating: kw.rating, inputs, basis: CONV.FORMULAS.kwe_from_kwm.basis,
        text: `${head} ${status === "ok" ? "≥" : status === "low" ? "<" : "so với"} ${fmt(need)} kWe ${kw.rating} (${who})${status === "unsure" ? ": chưa kết luận được (khoảng số của nguồn chứa mức yêu cầu)" : ""}${kw.gross && status === "ok" ? "; công suất gross chưa trừ quạt két nước" : ""}.` };
      // A warning that asks, not one that says the set is short (điều phối 2026-11-10).
      if (status === "low") warnings.push(`Cân bằng công suất: ${out.power.text.replace(/\.$/, "")} — cần NCC xác nhận công suất động cơ (gross/net) và hiệu suất đầu phát.`);
    }
  } else out.power = { status: "missing", text: `chưa kiểm được, thiếu ${miss.join("; ")}.` };
  // kVA of the alternator: its datasheet's kVA lines (altKvaOf) give ratings of the model with the column titles lost,
  // and the stored Leroy-Somer sheets miss columns (60 Hz / higher class), so no warning: when even the highest is
  // below the set's prime kVA on a row that states 50 Hz, a question for the supplier; nothing otherwise.
  const setKva = row?.power?.prime?.kVA ?? row?.power?.rated?.kVA ?? null;
  // With the columns read from the sheet (altColumns, PR 5): the kVA of the continuous duty at the row's frequency and the
  // HSMT's voltage. Still a question, never a warning (điều phối 2026-11-10).
  const labP = altColumns(altRatings, { hz: Number(row?.freq) || null, rating: "prime", reqs, phase: phase === 1 ? 1 : 3 });
  if (labP?.kVA && setKva) {
    out.altKva = { min: labP.kVA.min, max: labP.kVA.max, need: setKva, status: labP.kVA.max < setKva - 0.5 ? "below" : "any", labeled: labP.label, src: labP.src, srcs: labP.srcs.kVA };
    if (out.altKva.status === "below") asks.push({ part: "alternator", item: "Công suất định mức đầu phát", requirement: `≥ ${fmt(setKva)} kVA (prime của tổ máy)`, kind: "model", status: "unclear",
      ask: `Xác nhận kVA định mức đầu phát ở cấp nhiệt chào (datasheet ghi ${labP.label}: lớn nhất ${fmt(labP.kVA.max)} kVA)` });
  }
  const ak = !labP?.kVA && altKva && altKva.length ? altKvaRange(altKva) : null;
  if (ak && !ak.conflict && setKva) {
    out.altKva = { max: ak.max, need: setKva, status: ak.max < setKva - 0.5 ? "below" : "any", src: ak.src };
    if (out.altKva.status === "below" && Number(row?.freq) === 50) asks.push({ part: "alternator", item: "Công suất định mức đầu phát", requirement: `≥ ${fmt(setKva)} kVA (prime của tổ máy)`, kind: "model", status: "unclear",
      ask: `Xác nhận kVA định mức đầu phát ở cấp nhiệt chào (datasheet đã lưu ghi lớn nhất ${fmt(ak.max)} kVA)` });
  }
  // 4. Load step / G2–G3: BMEP for reference only (Khoa's rule: no met / not met from it).
  if (combo?.loadStep) {
    const disp = (row?.specs || []).find((s) => s.key === "disp") || (() => { const f = oneFact(engFacts, "disp", (v) => v > 0.3 && v < 200); return f?.value != null ? { value: `${f.value}`, label: f.label } : null; })();
    let V = disp ? numbersIn(disp.value)[0] : null;
    if (V && /cc|ml/i.test(`${disp.value}`)) V = V / 1000;
    const spd = (kw && !kw.conflict && kw.rpm) || numbersIn((row?.specs || []).find((s) => s.key === "speed")?.value || "").find((v) => v >= 1000 && v <= 3600) || null;
    const rating = kw && !kw.conflict && kw.min === kw.max ? kw.rating : null, P = rating ? kw.min : null;
    if (rating && V && spd) {
      const cv = CONV.compute({ formula: "bmep_4s", inputs: [{ name: "P_kW", value: P }, { name: "V_L", value: V }, { name: "n_rpm", value: spd }] });
      out.bmep = { value: cv.value, rating, text: `BMEP ≈ ${fmt(cv.value)} bar ở công suất ${rating} (${fmt(P)} kWm, ${fmt(V)} L, ${spd} v/p) — chỉ để tham khảo khả năng nhận tải, không dùng để kết luận.`, basis: CONV.FORMULAS.bmep_4s.basis };
    }
    // A load step requirement of the HSMT already has its line (rfqOf asks for the test report there).
    if (!reqs.some((r) => r.code === "load_step")) asks.push({ part: "genset", item: "Nhận tải một bước / ISO 8528-5", requirement: "", quote: combo.loadStep.quote.slice(0, 160), kind: "model", status: "unclear",
      ask: `Gửi kết quả thử nhận tải một bước theo ISO 8528-5 (% tải nhận được ở cấp G2 / G3) của tổ máy${out.bmep ? ` (BMEP tham khảo ${fmt(out.bmep.value)} bar)` : ""}` });
  }
  // 3. Site above 40 °C or 1 000 m: the maker's derating curve. No figure is computed: the sources give no factor.
  if (combo?.site && !reqs.some((r) => r.code === "ambient")) {
    const what = [combo.site.temp && `nhiệt độ môi trường ${combo.site.temp} °C`, combo.site.alt && `độ cao ${fmt(combo.site.alt)} m`].filter(Boolean).join(", ");
    asks.push({ part: "genset", item: "Điều kiện hiện trường", requirement: what, kind: "site", status: "unclear", ask: "Gửi đường giảm công suất của nhà sản xuất ở điều kiện này; xác nhận công suất còn lại vẫn ≥ yêu cầu" });
  }
  // 5. Load types: a question each, unless a check of its code is met.
  const metCode = (code) => (c.checks || []).some((x) => x.status === "met" && reqs.find((r) => norm(r.item) === norm(x.item))?.code === code);
  for (const lt of combo?.loadTypes || []) {
    const l = LOAD_TYPES.find((x) => x.type === lt.type);
    if (l.code && metCode(l.code)) continue;
    // The HSMT's own line stays in quote (shown only with SHOW_SRC); the screen and the copied text show the requirement
    // as read (Khoa 2026-11-11: no citations on screen; "300% (3 IN) trong 10 % giây" was the HSMT's line, typo and all).
    asks.push({ part: l.part, item: `Loại tải: ${l.label}`, requirement: reqs.find((r) => l.code && r.code === l.code)?.requirement || "", quote: lt.quote.slice(0, 160), kind: "model", status: "unclear", ask: l.ask });
  }
  c.combo = out; c.comboAsk = asks;
  if (warnings.length) c.warnings = warnings; else delete c.warnings;
  return c;
}
// The notes of the whole result: overload on the standby rating (the HSMT to be clarified, no status changed).
export function comboNotes(result, combo) {
  const note = combo?.overloadEsp && `Cần làm rõ HSMT: HSMT đòi quá tải 10% trên công suất dự phòng (ESP) ("${combo.overloadEsp.quote.slice(0, 160)}"), nhưng theo ISO 8528-1 mức ESP không có quá tải (quá tải 10% trong 1 giờ / 12 giờ là của mức prime). Kiểm tra theo mức prime, chưa đổi kết quả kiểm.`;
  result.notes = (result.notes || []).filter((n) => !/^Cần làm rõ HSMT: HSMT đòi quá tải 10%/.test(n));
  if (note) result.notes.push(note);
  result.combo = combo;
  return result;
}
// Câu hỏi làm rõ HSMT (result.clarify, điều phối 2026-11-11): points to ask the investor about, not the supplier. Each
// {item, quoteA, quoteB?, why, by} with quotes word for word from the HSMT. From the code:
//  (1) one point stated at two places with different figures: the quotes of a requirement code joined from several
//      requirements (check, `quotes`), and for a tolerance band (voltage / frequency regulation) the other lines of the
//      HSMT about it (IB2600603983: "≤ ± 0,5% Udm" in the table, "≤ ±1,5%Udm" in section II.1.3). Compared only by the
//      figure of the code (% band, V, Hz, kVA, rpm), so "Pmax = 1,1Pdm" and "10% tải" are not taken for a conflict;
//  (2) overload 10% asked on the standby rating (comboNotes);
//  (3) a design figure (compression ratio, bore x stroke) no configuration's model meets, when the agent wrote so in
//      the notes. From the agent: `clarify` in result.json, kept only when its quotes are in the HSMT.
const CMP_FIG = {
  alt_vreg: pctsIn, freq_regulation: pctsIn,
  voltage: (t) => voltsIn(t),
  frequency: (t) => [...String(t || "").matchAll(/(\d{2})\s*Hz/gi)].map((m) => Number(m[1])),
  power_prime: (t) => [...String(t || "").matchAll(/(\d[\d.,]*)\s*kVA/gi)].map((m) => Number(m[1].replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."))),
  power_standby: (t) => [...String(t || "").matchAll(/(\d[\d.,]*)\s*kVA/gi)].map((m) => Number(m[1].replace(/[.,](?=\d{3}\b)/g, "").replace(",", "."))),
  speed: (t) => [...String(t || "").matchAll(/(\d[\d.,]{2,})\s*(?:v[òo]ng|v\s*\/\s*p|rpm)/gi)].map((m) => Number(m[1].replace(/[.,]/g, ""))),
};
// The HSMT lines scanned for a tolerance band: the words of the point itself (not reqcodes.mjs words, whose bare "±0,x%"
// would take a frequency line for the voltage one), and not the other band's words.
const BAND = /([ổo]n\s*đ[ịi]nh|bi[ếe]n\s*thi[êe]n|dao\s*đ[ộo]ng|sai\s*s[ốo]|đ[ộo]\s*ch[íi]nh\s*x[áa]c)\s*(c[ủu]a\s*)?/;
const SCAN = {
  alt_vreg: { is: new RegExp(BAND.source + String.raw`đi[ệe]n\s*[áa]p|voltage\s*(regulation|variation|stability|accuracy)`, "i"), not: /t[ầa]n\s*s[ốo]|frequency/i },
  freq_regulation: { is: new RegExp(BAND.source + String.raw`t[ầa]n\s*s[ốo]|frequency\s*(regulation|variation|stability)`, "i"), not: /đi[ệe]n\s*[áa]p|voltage/i },
};
const DESIGN = { compression: /t[ỉỷiy]\s*s[ốo]\s*n[ée]n|compression/i, bore_stroke: /đ[ưu][ờo]ng\s*k[íi]nh|h[àa]nh\s*tr[ìi]nh|\bbore\b|\bstroke\b/i };
const figText = (v) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
const disjoint = (a, b) => a.length > 0 && b.length > 0 && !a.some((v) => b.some((w) => Math.abs(v - w) < 1e-9));
const rowNoOff = (q) => String(q || "").replace(/^\s*\d{1,3}[.)]?\s+/, "");
// `scan`: false for one size of a tender of several sizes, whose HSMT has a section per size (each its own bands).
export function clarifyOf(result, hsmtText, combo, problems = [], { scan = true } = {}) {
  const H = norm(hsmtText), inH = (q) => !!q && H.includes(norm(q));
  const out = [], key = (x) => `${norm(x.quoteA)}|${norm(x.quoteB || "")}`;
  const push = (x) => { if (!out.some((y) => key(y) === key(x) || (x.quoteB && key(y) === `${norm(x.quoteB)}|${norm(x.quoteA)}`))) out.push(x); };
  const lines = String(hsmtText || "").split(/\r?\n/);
  for (const r of result.requirements || []) {
    const fig = CMP_FIG[r.code];
    if (!fig || !r.quote || !inH(r.quote)) continue;
    const a = fig(rowNoOff(r.quote));
    if (!a.length) continue;
    // Other quotes of the same code (requirements joined by code), then the HSMT's other lines about a tolerance band.
    const others = (r.quotes || []).filter(inH).map((q) => ({ q, v: fig(rowNoOff(q)) }));
    if (scan && SCAN[r.code]) {
      const { is, not } = SCAN[r.code];
      lines.forEach((l, i) => {
        if (!is.test(l) || not.test(l) || TRANSIENT.test(l)) return;
        let q = l.trim(), v = fig(q);
        if (!v.length && lines[i + 1]) { q = `${q} ${lines[i + 1].trim()}`; v = fig(q); }
        if (v.length && inH(q)) others.push({ q, v });
      });
    }
    const b = others.find((o) => disjoint(a, o.v));
    if (!b) continue;
    const unit = fig === pctsIn ? "%" : "";
    push({ item: r.item, code: r.code, quoteA: r.quote, quoteB: b.q, why: `HSMT ghi hai mức khác nhau cho cùng một yêu cầu (${[...new Set(a)].map((v) => `${fig === pctsIn ? "±" : ""}${figText(v)}${unit}`).join(", ")} và ${[...new Set(b.v)].map((v) => `${fig === pctsIn ? "±" : ""}${figText(v)}${unit}`).join(", ")}).`, by: "code" });
  }
  if (combo?.overloadEsp?.quote && inH(combo.overloadEsp.quote)) push({ item: "Quá tải trên công suất dự phòng", code: "overload", quoteA: combo.overloadEsp.quote, why: "HSMT đòi quá tải 10% trên công suất dự phòng (ESP); theo ISO 8528-1 mức dự phòng không có quá tải, quá tải 10% trong 1 giờ / 12 giờ là của công suất liên tục (prime).", by: "code" });
  for (const r of result.requirements || []) {
    const re = DESIGN[r.code];
    if (!re || !r.quote || !inH(r.quote) || !(result.configs || []).length) continue;
    const figs = numbersLoose(rowNoOff(r.requirement || r.quote)).filter((v) => v > 1);
    const met = (result.configs || []).some((c) => (c.checks || []).some((x) => norm(x.item) === norm(r.item) && x.status === "met"));
    // Ghi chú "Đã bỏ N cấu hình không đạt …" của code (dropNotMet) không phải agent nói: không tính (check lần hai phải y lần một).
    const said = (result.notes || []).some((n) => !DROP_NOTE.test(n) && re.test(n) && figs.some((v) => numbersLoose(n).includes(v)));
    if (!met && said && figs.length) push({ item: r.item, code: r.code, quoteA: r.quote, why: `${r.item} là giá trị thiết kế của từng model động cơ; không động cơ nào trong các cấu hình gợi ý ghi đúng ${r.requirement || figText(figs[0])}. Đề nghị cho phép dải giá trị hoặc giá trị tương đương.`, by: "code" });
  }
  // The agent's: each quote word for word in the HSMT, else dropped (like any quote of the result).
  for (const x of result.clarify || []) {
    if (!x || x.by === "code") continue;
    if (!x.item || !inH(x.quoteA) || (x.quoteB && !inH(x.quoteB))) { problems.push(`Câu hỏi làm rõ HSMT "${String(x.item || "").slice(0, 60)}": câu trích không có trong HSMT, đã bỏ`); continue; }
    // Trùng mục của code (IB2600603983 "Ổn định điện áp"): cùng tên mục VÀ chung ít nhất một câu trích thì giữ mục của code.
    const qs = [x.quoteA, x.quoteB].filter(Boolean).map(norm);
    if (out.some((y) => y.by === "code" && norm(y.item) === norm(x.item) && [y.quoteA, y.quoteB].some((q) => q && qs.includes(norm(q))))) continue;
    push({ item: String(x.item), quoteA: x.quoteA, ...(x.quoteB ? { quoteB: x.quoteB } : {}), why: String(x.why || ""), by: "agent" });
  }
  if (out.length) result.clarify = out; else delete result.clarify;
  return result;
}
// A configuration with no controller, when the HSMT asks for one, is "not met" on the controller (Khoa, 2026-11-02):
// its controller checks would all be "unclear", which ranked it above configurations that offer one but miss a point
// elsewhere. The check is written by the code and shown like the others. A configuration that names its controller (model
// or make) with no source in the system: the same check "chưa rõ" (Khoa 13/12/2026, noController).
export const NO_CONTROLLER = "Bộ điều khiển của cấu hình";
// Đồng bộ thương hiệu (Khoa, 2026-11-06, IB2600594596: HSMT "đồng bộ 02 trong 03 bộ phận chính (động cơ, đầu phát, bộ
// điều khiển) bởi nhà sản xuất máy phát điện", the suggestion gave Cummins + Nianfeng + SmartGen sets of a Chinese
// assembler). web/bidprice.js brandSyncOf reads it; the check is the code's: how many of the parts named are of the
// genset maker's family (supplier-family.mjs familyOf). Met: the genset maker is known and makes enough of them. Not met:
// even counting every part whose make is unknown as the maker's, no maker reaches the count (three makes for "2 of 3"),
// or the genset maker is known and cannot reach it. Otherwise unclear (two parts of one make, but whose set it is is not
// known, or a make not stated). Ranked with the engine and the controller.
export const SYNC_ITEM = "Đồng bộ thương hiệu";
const SYNC_VI = { engine: "động cơ", alternator: "đầu phát", controller: "bộ điều khiển" };
const isSyncItem = (s) => norm(s || "") === norm(SYNC_ITEM) || (/đồng\s*bộ|cùng\s*(một\s*)?(hãng|thương\s*hiệu|nhãn\s*hiệu|nhà\s*sản\s*xuất)/i.test(s || "") && !/h[oò][àa]\s*đồng\s*bộ|kiểm\s*định|phiếu/i.test(s || ""));
// A clause that asks only the parts to be of one make among themselves (brandSyncOf `of` "parts"; Khoa 13/12/2026: "Không yêu cầu về
// hãng tổ máy thì xưởng TQ vẫn ok"): the parts of one make, whoever sells or assembles the set.
const syncText = (s) => (s.of === "parts" ? `Ít nhất ${s.need}/${s.parts.length} bộ phận (${s.parts.map((p) => SYNC_VI[p]).join(", ")}) cùng một hãng (HSMT không đòi hãng tổ máy)`
  : `Ít nhất ${s.need}/${s.parts.length} bộ phận (${s.parts.map((p) => SYNC_VI[p]).join(", ")}) do chính hãng sản xuất tổ máy làm ra`);
export function syncCheck(sync, fam, makers = [], models = {}) {
  const parts = sync.parts, need = sync.need, known = parts.filter((p) => fam[p]), unknown = parts.length - known.length;
  const offered = parts.map((p) => `${SYNC_VI[p]} ${models[p] ? `${models[p]} ` : ""}(${fam[p] ? `hãng ${fam[p]}` : "chưa rõ hãng"})`).join(", ");
  const count = (f) => parts.filter((p) => fam[p] === f).length;
  const best = Math.max(0, ...known.map((p) => count(fam[p])));
  const top = known.map((p) => fam[p]).find((f) => count(f) === best);
  // The rows of a merged requirement (brandSyncOf `rows`) all, joined " ‖ " as in `sync.text` (soát #1529 N3; a byCode check:
  // its quote is not looked up in the HSMT as one piece).
  const out = { item: SYNC_ITEM, requirement: syncText(sync), hsmtQuote: sync.rows?.length > 1 ? sync.rows.join(" ‖ ") : sync.quote, offered, part: "genset", level: "core", byCode: true };
  // Only the parts among themselves: the families of the parts decide, the supplier (an assembler in China too) does not.
  if (sync.of === "parts") {
    if (best >= need) return { ...out, status: "met", note: `Code ghi: ${best}/${parts.length} bộ phận cùng hãng ${top}; HSMT chỉ đòi các bộ phận cùng hãng với nhau, không đòi hãng tổ máy.` };
    if (best + unknown < need) return { ...out, status: "not_met", note: `Code ghi: ${known.length === parts.length ? "các bộ phận thuộc" : "các bộ phận đã rõ hãng thuộc"} ${new Set(known.map((p) => fam[p])).size} hãng khác nhau, không hãng nào có đủ ${need}/${parts.length} bộ phận.` };
    return { ...out, status: "unclear", note: `Code ghi: chưa rõ hãng của ${parts.filter((p) => !fam[p]).map((p) => SYNC_VI[p]).join(", ")}${best ? ` (đã rõ: ${known.map((p) => `${SYNC_VI[p]} ${fam[p]}`).join(", ")})` : ""}; HSMT chỉ đòi các bộ phận cùng hãng với nhau.` };
  }
  // makers: [{ name, fam }] the genset may be of (fam null: an assembler, whose own parts can only be the unknown ones).
  const byMaker = makers.map((m) => ({ ...m, n: m.fam ? count(m.fam) : 0 })).sort((a, b) => b.n - a.n)[0];
  if (byMaker && byMaker.fam && byMaker.n >= need) return { ...out, status: "met", note: `Code ghi: tổ máy ${byMaker.fam}, ${byMaker.n}/${parts.length} bộ phận cùng hãng ${byMaker.fam}.` };
  if (best + unknown < need) return { ...out, status: "not_met", note: `Code ghi: ${known.length === parts.length ? "các bộ phận thuộc" : "các bộ phận đã rõ hãng thuộc"} ${new Set(known.map((p) => fam[p])).size} hãng khác nhau, không hãng nào làm ra đủ ${need}/${parts.length} bộ phận.` };
  // A set only of assemblers (no supplier is a make): one may make its alternator, not its engine nor its controller
  // (they buy SmartGen / Deep Sea…), so an engine of another make leaves it at most 1 part (2026-11-06: a Doosan set of
  // a Fujian assembler with no alternator or controller named ranked first as "unclear").
  const ownMax = parts.includes("alternator") && !fam.alternator ? 1 : 0;
  // The engine's make counts only when the clause asks the engine (soát #1525 L1: "đầu phát + BĐK" was not met with a known
  // engine and unclear with an unknown one, for the same supplier, alternator and controller); the note names only the parts
  // the clause asks (L2).
  const asksEngine = parts.includes("engine");
  if (byMaker && !makers.some((m) => m.fam) && (asksEngine ? fam.engine : true) && ownMax < need) {
    const who = [...new Set(makers.map((m) => m.name))].slice(0, 3).join(" / ");
    const not = [asksEngine && fam.engine ? `động cơ ${fam.engine} không phải của xưởng` : "", parts.includes("controller") ? "xưởng lắp ráp không tự làm bộ điều khiển" : "", parts.includes("alternator") && fam.alternator ? `đầu phát ${fam.alternator} không phải của xưởng` : ""].filter(Boolean);
    return { ...out, status: "not_met", note: `Code ghi: tổ máy do xưởng lắp ráp ${who} làm; ${not.join(" và ") || "xưởng lắp ráp không tự làm các bộ phận này"}, nên tối đa ${ownMax}/${parts.length} bộ phận là của hãng tổ máy.` };
  }
  if (byMaker && byMaker.n + unknown < need) {
    const who = [...new Set(makers.map((m) => m.fam || m.name))].slice(0, 3).join(" / ");
    return { ...out, status: "not_met", note: `Code ghi: tổ máy do ${who} làm, chỉ ${byMaker.n}/${parts.length} bộ phận là của hãng tổ máy${best >= need ? `; cần tổ máy do chính ${top} sản xuất` : ""}.` };
  }
  return { ...out, status: "unclear", note: best >= need ? `Code ghi: ${best} bộ phận cùng hãng ${top}; cần tổ máy do chính ${top} sản xuất (nhà cung cấp trong cấu hình không phải ${top}).` : `Code ghi: chưa rõ hãng của ${parts.filter((p) => !fam[p]).map((p) => SYNC_VI[p]).join(", ")}.` };
}
// Một dòng ứng viên trước câu đồng bộ thương hiệu (`sync`, brandSyncOf) và câu cấm tổ máy lắp ráp OEM (`oem`, oemBanOf):
// goi-y-oem-dong-bo, Khoa duyệt 12/12/2026 (IB2400229394, IB2400367420: welland-power Perkins + Stamford hạng 1). Đánh giá
// bằng CHÍNH syncCheck của bước chấm: hãng động cơ / đầu phát (catalog đọc, hãng cần xác nhận thì coi là chưa rõ) / bộ điều
// khiển của dòng (chỉ khi dòng ghi đúng một hãng BĐK), hãng tổ máy = hồ sơ NCC (gensetMakerOf; NCC phân phối không là hãng).
// Hồ sơ ghi một họ hãng nhưng gensetMakerOf không nhận (NCC đặt tại Trung Quốc mang tên hãng ngoại) thì CHƯA RÕ NCC có phải
// hãng đó không: không tính NCC là xưởng lắp ráp ("cần xác nhận"). → { off, why[] }: off = không đạt câu nào đó; dòng
// `off` xếp sau mọi dòng khác (như máy 60 Hz), KHÔNG bị loại, nên danh sách không rỗng khi không dòng nào đạt.
export function syncRowVerdict(sync, oem, { e, a = null, s = null, ctl = [], altAsk = false } = {}) {
  if (!sync?.parts?.length) sync = null;
  if (!sync && !oem) return { off: false, why: [] };
  const brands = [...new Set((ctl || []).map((c) => c.brand).filter(Boolean))];
  const fam = {
    engine: familyOf(e?.make, e?.model) || null,
    alternator: a && !altAsk ? familyOf(a.make, a.model) || null : null,
    controller: brands.length === 1 ? familyOf(brands[0], ...(ctl || []).map((c) => c.model).filter(Boolean)) || null : null,
  };
  const maker = s && s.role !== "distributor", gm = maker ? gensetMakerOf(s) : null, unsure = maker && !gm && !!supplierFamily(s, true);
  const who = s?.names?.en || s?.id || "NCC";
  const out = { off: false, why: [] }, cut = (q) => { q = String(q || ""); return q.length > 140 ? `${q.slice(0, 140)}…` : q; };
  if (sync) {
    const v = syncCheck(sync, fam, maker && !unsure ? [{ name: who, fam: gm }] : []);
    // Every row of a merged requirement (brandSyncOf `rows`, soát #1525 L2), not its first only.
    const said = sync.rows?.length > 1 ? sync.rows.map(cut).join(" ‖ ") : cut(sync.quote);
    if (v.status === "not_met") { out.off = true; out.why.push(`trái câu đồng bộ thương hiệu HSMT${said ? ` "${said}"` : ""}: ${v.note.replace(/^Code ghi: /, "")} Xếp sau.`); }
    // (a clause of the parts only does not ask who made the set: whether the supplier is the make or an assembler does not matter)
    else if (unsure && sync.of !== "parts") out.why.push(`đồng bộ thương hiệu cần xác nhận (hồ sơ ${who} mang tên hãng ${supplierFamily(s, true)}, chưa rõ là chính hãng hay xưởng lắp ráp)`);
    else if (v.status === "unclear") out.why.push(`đồng bộ thương hiệu cần xác nhận: ${v.note.replace(/^Code ghi: /, "")}`);
    else if (v.status === "met" && sync.of === "parts") out.why.push(`đạt câu đồng bộ thương hiệu HSMT${said ? ` "${said}"` : ""}: ${v.note.replace(/^Code ghi: /, "")}`);
  }
  if (oem) {
    const q = `trái câu HSMT "${cut(oem.clause || oem.quote)}"`;
    if (!maker) out.why.push("tổ máy lắp ráp OEM: cần xác nhận hãng tổ máy (NCC phân phối)");
    else if (!fam.engine) out.why.push("tổ máy lắp ráp OEM: cần xác nhận (chưa rõ hãng động cơ)");
    else if (unsure) out.why.push(`tổ máy lắp ráp OEM: cần xác nhận (hồ sơ ${who} mang tên hãng ${supplierFamily(s, true)}, chưa rõ là chính hãng hay xưởng lắp ráp)`);
    else if (gm !== fam.engine) { out.off = true; out.why.push(`${q}: động cơ hãng ${fam.engine}, ${gm ? `NCC là hãng ${gm}` : `hồ sơ ${who} không ghi là hãng động cơ nào`}: tổ máy lắp ráp. Xếp sau.`); }
  }
  return out;
}
// A controller name that says nothing (soát #1642 L2): "Không có", "N/A", "-", "chưa rõ", only spaces... is no name.
const CTL_PLACEHOLDER = /^(?:kh[ôo]ng(?:\s*c[óo])?|ch[ưu]a\s*(?:r[õo]|c[óo]|ghi)|n\s*\/?\s*a|none|null|nil|unknown|tbd|[-–—_.?\/\s]*)$/i;
export const ctlName = (v) => { const s = String(v ?? "").trim(); return CTL_PLACEHOLDER.test(s) ? "" : s; };
function noController(c, reqs) {
  const has = !!ctlName(c.controller?.model) && !c.controller.unverified, mine = (x) => x.byCode && (x.item === NO_CONTROLLER || x.item === "Bảng điều khiển của cấu hình");
  // A controller added later (Tìm NCC's check) takes the code's check away again.
  if (has) { if ((c.checks || []).some(mine)) c.checks = c.checks.filter((x) => !mine(x)); return; }
  if (!reqs.some((r) => r.part === "controller" && r.level !== "option")) return;
  // A controller the configuration names (its model, or only its make) that the system has no sheet / source for is
  // "chưa rõ", not "không đạt" (Khoa 13/12/2026, chua-ro-ba-ca ca 1: IB2600581977 Deutz SQHD275 DSE8610, IB2600604739
  // Mitsubishi MB-M900 "Deep Sea"): only a configuration that says nothing of its controller is not met. Written again on
  // every run (Tìm NCC may name one later; check twice = once).
  const model = ctlName(c.controller?.model), make = ctlName(c.controller?.make);
  const named = model || make ? `${model ? `${model}${make && !norm(model).includes(norm(make)) ? ` (${make})` : ""}` : `hãng ${make}`}` : "";
  const x = named
    ? { item: NO_CONTROLLER, requirement: "Có bộ điều khiển đáp ứng các yêu cầu bộ điều khiển của HSMT", offered: `Bộ điều khiển ${named}: hệ thống chưa có tờ thông số / nguồn chứng minh`,
      part: "controller", level: "core", status: "unclear", byCode: true, note: `Code ghi: cấu hình có ${model ? "tên" : "hãng"} bộ điều khiển (${named}) nhưng hệ thống chưa có tờ / nguồn chứng minh nên chưa rõ, không tính là không đạt (Khoa 13/12/2026).` }
    : { item: NO_CONTROLLER, requirement: "Có bộ điều khiển đáp ứng các yêu cầu bộ điều khiển của HSMT", offered: "Không có bộ điều khiển nào có nguồn trong cấu hình này",
      part: "controller", level: "core", status: "not_met", byCode: true, note: "Code ghi: cấu hình không có bộ điều khiển nên tính là không đạt ở bộ điều khiển." };
  const old = (c.checks || []).find(mine);
  if (old && old.item === NO_CONTROLLER && old.status === x.status && old.offered === x.offered) return;
  c.checks = [x, ...(c.checks || []).filter((y) => !mine(y))];
}
// The requirements a genset table's header or row answers for every set in it: frequency ("50HZ"), phases ("3Phase 4Wire"),
// power factor ("PF=0.8") and voltage ("400/230V", only when the HSMT's figures are the header's). The agent left them
// "unclear" in most runs (2026-11-06 audit: Số pha 1 met / 25 unclear, Hệ số công suất 8 / 25, Tần số 22 / 16) though
// the header states them; the code reads them and marks the check byCode with the header line as its source.
const STD_ITEMS = [
  ["freq", /t[ầa]n\s*s[ốo]|frequency|\bHz\b/i, (t) => { const m = t.match(/\b(50|60)\s*Hz/i); return m && { want: `${m[1]} Hz`, re: new RegExp(`\\b${m[1]}\\s*-?\\s*Hz`, "i") }; }],
  ["phase", /s[ốo]\s*pha|\bpha\b|phase/i, (t) => (/\b3\s*pha|ba\s*pha|3\s*-?\s*ph(ase)?\b|three\s*-?\s*phase|3P\b/i.test(t) ? { want: "3 pha", re: /\b3\s*-?\s*ph(ase)?\b|three\s*-?\s*phase|3P4W|3P\b|三相/i }
    : /(^|[^\d])1\s*pha|m[ộo]t\s*pha|single\s*-?\s*phase/i.test(t) ? { want: "1 pha", re: /(^|[^\d])1\s*-?\s*ph(ase)?\b|single\s*-?\s*phase|单相/i } : null)],
  ["pf", /h[ệe]\s*s[ốo]\s*c[ôo]ng\s*su[ấa]t|cos\s*φ|cos\s*phi|cos\s*ϕ|power\s*factor|\bPF\b/i, (t) => (/0[.,]8\b/.test(t) ? { want: "cosφ 0,8", re: /\bPF\s*=?\s*0[.,]8\b|cos\s*[φϕ]?\s*=?\s*0[.,]8\b|0[.,]8\s*PF|power\s*factor\s*:?\s*0[.,]8|功率因数\s*0[.,]8/i } : null)],
  // The HSMT's figures in any order on one line that names volts ("230/400V" asked, "400/230V" in the header).
  ["voltage", /đi[ệe]n\s*[áa]p|voltage/i, (t) => { const u = [...new Set((t.match(/(?<!\d)(400|380|415|230|220|240)(?!\d)/g) || []))];
    // A volt figure outside these ("400/690 V") is asked too: the code does not compare then (Codex R258).
    const volts = (t.match(/\d{3,5}(?:\s*\/\s*\d{3,5})*\s*V\b/gi) || []).flatMap((x) => x.match(/\d{3,5}/g));
    if (volts.some((x) => !/^(400|380|415|230|220|240)$/.test(x))) return null;
    return u.length ? { want: `${u.join("/")} V`, all: [...u.map((x) => new RegExp(`(?<!\\d)${x}(?!\\d)`)), /\d\s*V\b/i] } : null; }],
];
const STD_SKIP = /qu[áa]\s*t[ảa]i|bi[ếe]n\s*thi[êe]n|sai\s*s[ốo]|[ổo]n\s*[đd][ịi]nh|đi[ềe]u\s*ch[ỉi]nh|kh[ởo]i\s*[đd][ộo]ng|[ắa]c\s*quy|\bDC\b|k[íi]ch\s*t[ừu]|đ[ộo]ng\s*c[ơo]|engine|đ[ộo]\s*m[éeè]o|THD/i;
const STD_CODE = { freq: "frequency", phase: "phases", pf: "power_factor", voltage: "voltage" };
// Fuel consumption in L/h at 100 / 75 / 50 % load (2026-11-09): when the HSMT gives a limit in L/h and the configuration's
// own genset row gives the figure at that load in L/h (catalog.js fuel / fuel75 / fuel50), the code compares them; a
// g/kWh figure or a limit in another unit is left to the agent (conversions).
const FUEL_CODE = { fuel_consumption: "fuel", fuel_consumption_75: "fuel75", fuel_consumption_50: "fuel50" }, FUEL_LOAD = { fuel: 100, fuel75: 75, fuel50: 50 };
// The figure of a fuel spec at a load: a label naming two loads ("Fuel L/h @75% / @100%") with two figures gives the one in
// the load's position; otherwise the first figure.
export function fuelAt(x, load) {
  const pcts = [...String(x.label || "").matchAll(/(\d{2,3})\s*%/g)].map((m) => Number(m[1])), nums = numbersIn(x.value);
  if (pcts.length >= 2 && nums.length >= pcts.length) { const i = pcts.indexOf(load); return i >= 0 ? nums[i] : null; }
  // "342.9 / 457.1 L/h (@75% / @100%)": the loads are named in the cell, after its figures.
  const inCell = String(x.value || "").match(/^([^(（]*)[(（]([^)）]*%[^)）]*)[)）]\s*$/);
  if (inCell) {
    const ls = [...inCell[2].matchAll(/(\d{2,3})\s*%/g)].map((m) => Number(m[1])), ns = numbersIn(inCell[1]);
    if (ls.length >= 2 && ns.length === ls.length) { const i = ls.indexOf(load); return i >= 0 ? ns[i] : null; }
  }
  return nums[0] ?? null;
}
const LH_UNIT = /l\s*\/\s*h|l\/hr|lph|l[íi]t\s*\/\s*(gi[ờo]|h)|litres?\s*\/\s*h(our)?/i;
// The figure in L/h at a load on the engine maker's own sheet of this engine (`sheet` facts): one value, else none.
function sheetFuel(engFacts, key) {
  if (!specNormOn("fuel")) return null;
  const hits = (engFacts || []).filter((f) => f.sheet && f.key === key).map((f) => ({ f, n: normFig(f, NORM_CTX.get(f), { unit: "L/h", load: FUEL_LOAD[key] }) })).filter((x) => x.n.ok && x.n.r.num != null && x.n.r.cond?.load === FUEL_LOAD[key]);
  return hits.length && new Set(hits.map((x) => x.n.r.num)).size === 1 ? { f: hits[0].f, v: hits[0].n.r.num } : null;
}
// The fuel tolerance the fact's own table writes ("Fuel consumption tolerance +/- 5%"), as written; null when it writes none.
function fuelTolOf(f) {
  for (const l of NORM_CTX.get(f)?.rows || []) {
    const m = String(l).match(/(?:fuel|consumption)[^|]*?toleran\w*[^\d|]*?(?:\+\s*\/\s*-|±)\s*(\d+(?:[.,]\d+)?)\s*%/i);
    if (m) return m[1];
  }
  return null;
}
export function fuelChecks(c, reqs, row, engFacts = []) {
  if (!row && !engFacts.length) return;
  for (const r of reqs) {
    const key = FUEL_CODE[r.code];
    if (!key) continue;
    const m = `${r.requirement || ""} ${r.quote || ""}`.match(/(?:≤|<=|<|t[ốo]i\s*đa|kh[ôo]ng\s*(?:l[ớo]n|v[ưư][ợo]t|qu[áa])(?:\s*h[ơo]n)?)\s*:?\s*(\d{1,3}(?:[.,]\d+)?)\s*(?:l[íi]t|l|L)\s*\/\s*(?:gi[ờo]|h)(?![a-z])/i);
    if (!m) continue;
    const max = Number(m[1].replace(",", "."));
    // "< 75 L/h" is strict: 75 does not meet it (Codex R259).
    const lt = /^<(?!=)/.test(m[0].trim()), under = (x) => (lt ? x < max - 1e-9 : x <= max + 1e-9);
    let s = (row?.specs || []).find((x) => x.key === key && LH_UNIT.test(`${x.label} ${x.value} ${x.unitCell || ""}`));
    let v = s ? fuelAt(s, FUEL_LOAD[key]) : null, skip = null;
    // GENBID_SPEC_NORM=1: the first figure of the key in L/h at the HSMT's load (normFig); a figure the old reading would
    // have compared but the layer cannot → "Chưa rõ" with why.
    if (specNormOn("fuel")) {
      const old = s, ctx = useNormCtx(row);
      s = null; v = null;
      for (const y of (row?.specs || []).filter((q) => q.key === key)) { const n = normFig(y, ctx, { unit: "L/h", load: FUEL_LOAD[key] }); if (n.ok && n.r.num != null) { s = y; v = n.r.num; break; } if (y === old) skip = n.why; }
      // The configuration's row gives no comparable figure: the engine maker's own sheet of this engine, when it gives one.
      const sh = v == null ? sheetFuel(engFacts, key) : null;
      if (sh) {
        const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
        if (x && (x.status === "met" || x.status === "not_met") && !x.unverified) continue;
        const check = { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `${sh.v} L/h (${sh.f.label})`, sourceQuote: sh.f.line, factSrc: { supplierId: sh.f.supplierId, n: sh.f.n, line: sh.f.line }, part: "genset", level: r.level || "core", status: under(sh.v) ? "met" : "not_met", byCode: true, rule: "to-hang-tieu-hao",
          // Khoa 21/11/2026: a figure of the engine maker stays met at the limit; the check says it is the engine's, and its tolerance when the sheet writes one.
          note: `Số của động cơ theo tờ hãng${fuelTolOf(sh.f) ? `, dung sai ±${fuelTolOf(sh.f)} %` : ""}. Code so ${sh.v} L/h trên tờ hãng động cơ ${c.engine?.model || ""} (${sh.f.supplierId} [${sh.f.n}], ${sh.f.label}) với mức HSMT ≤ ${max} L/h; dòng tổ máy không ghi số so được.` };
        if (x) { delete x.unverified; delete x.hint; Object.assign(x, check); } else c.checks = [...(c.checks || []), check];
        continue;
      }
      if (v == null && old && skip) {
        const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
        if (x && (x.status === "met" || x.status === "not_met") && !x.unverified) continue;
        const check = { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `${old.value} (${old.label})`, sourceQuote: row.line, part: "genset", level: r.level || "core", status: "unclear", byCode: true, rule: "chuan-hoa",
          note: `Code chưa so: số tiêu hao của dòng tổ máy ${normWhyVi(skip)} (lớp chuẩn hoá).` };
        if (x) { delete x.unverified; delete x.hint; Object.assign(x, check); } else c.checks = [...(c.checks || []), check];
        continue;
      }
    }
    if (v == null) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if (x && (x.status === "met" || x.status === "not_met") && !x.unverified) continue;
    const check = { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `${s.value}${s.unitCell ? ` ${s.unitCell}` : ""} (${s.label})`, sourceQuote: row.line, part: "genset", level: r.level || "core", status: under(v) ? "met" : "not_met", byCode: true,
      note: `Code so ${v} L/h của dòng tổ máy với mức HSMT ≤ ${max} L/h.` };
    if (x) { delete x.unverified; delete x.hint; Object.assign(x, check); } else c.checks = [...(c.checks || []), check];
  }
}
export function stdChecks(c, reqs, row) {
  if (!row) return;
  const lines = [...(row.header || []), row.line || "", row.title || ""].filter(Boolean);
  for (const r of reqs) {
    if (r.part === "controller" || r.part === "engine" || STD_SKIP.test(`${r.item} ${r.requirement || ""}`)) continue;
    const items = r.code && r.code !== OTHER_CODE ? STD_ITEMS.filter(([k]) => STD_CODE[k] === r.code) : STD_ITEMS.filter(([, re]) => re.test(r.item || ""));
    if (!items.length) continue;
    const t = `${r.item} ${r.requirement || ""} ${r.quote || ""}`;
    const wants = items.map(([, , f]) => f(t));
    if (wants.some((w) => !w)) continue;
    const hit = wants.map((w) => lines.find((l) => (w.all ? w.all.every((re) => re.test(l)) : w.re.test(l))));
    if (hit.some((l) => !l)) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if (x && (x.status === "met" || x.status === "not_met") && !x.unverified) continue;
    const check = { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: wants.map((w) => w.want).join(", "), sourceQuote: [...new Set(hit)].join(" | "), part: r.part || "genset", level: r.level || "core", status: "met", byCode: true,
      note: "Code đọc từ tiêu đề bảng / dòng tổ máy của cấu hình." };
    if (x) { delete x.unverified; delete x.hint; Object.assign(x, check); } else c.checks = [...(c.checks || []), check];
  }
}
// ---------- Điểm tính được từ dòng nguồn của cấu hình (cfg-r3, điều phối 2026-11-11) ----------
// The code, not the agent, decides these from the configuration's own genset row (rowOf: the catalog row with the power
// web/catalog.js reads per labeled column) and the HSMT's requirement. Each conclusion is "met" only: a figure that falls
// short, a row the code cannot read, or a check already met / not met (by the agent, verified) is left as it is. Every
// figure comes from the row line word for word, every computation from web/conversions.js, and the formula with its inputs
// is written in `offered`.
const figVi = (v, d = 2) => Number(v).toLocaleString("vi-VN", { maximumFractionDigits: d });
// The check a code-written result replaces: none, or one left "unclear" (not a conflict of the model's sources).
const openCheck = (c, r) => {
  const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
  return !x ? { x: null } : x.status === "unclear" && !x.conflict && !x.version && !x.parts?.length ? { x } : null;
};
// A main controller chosen from its maker's datasheet (controller.fromMaker, bdk-amf, Khoa 20/11/2026 "2"): no supplier of the
// configuration offers it, so its origin is a paper the supplier sends (CO), whatever the agent wrote.
export function makerCtlChecks(c, reqs = []) {
  if (!c.controller?.fromMaker) return c;
  for (const r of reqs) {
    if (r.code !== "ctl_origin" || r.byCode) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    putCheck(c, x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: `Bộ điều khiển ${c.controller.model}`, part: "controller",
      level: r.level === "option" ? "option" : "core", status: "confirm", confirm: "document", byCode: true, rule: "bdk-hang",
      note: `${CM.CTL_ALT_LABEL}: cần NCC xác nhận xuất xứ (CO) của bộ điều khiển.` });
    if (x) { delete x.sourceQuote; delete x.factSrc; }
  }
  return c;
}
const putCheck = (c, x, check) => {
  if (x) { delete x.unverified; delete x.hint; x.was = x.was || x.status; Object.assign(x, check); } else c.checks = [...(c.checks || []), check];
};
const ROW_RATING = { prime: /prime|\bPRP\b|continuous|li[êe]n\s*t[ụu]c|主用|常用/i, standby: /standby|\bESP\b|d[ựu]\s*ph[òo]ng|备用/i };
// The row's power of a rating as two figures of its own line, under a column the header names for that rating; null when
// the header does not name it, a figure is not in the line, or a "a/b" cell is written against the header's unit order
// ("KVA/KW" over 350/438: IB2600574589, the agent read it as a contradiction of the source, and so does the code).
export function ratedRowPower(row, rating) {
  const p = row?.power?.[rating], head = [...(row?.header || []), row?.title || ""].join(" ");
  if (!p?.kVA || !p?.kW || !ROW_RATING[rating]?.test(head)) return null;
  const nums = numbersIn(row.line || "");
  if (!nums.includes(p.kVA) || !nums.includes(p.kW)) return null;
  const kvaFirst = /kva\s*\/\s*kw(?!h)/i.test(head), kwFirst = /kw[e]?\s*\/\s*kva/i.test(head);
  for (const m of String(row.line).matchAll(/(\d+(?:\.\d+)?)\s*(?:k[vV][aA]|kw|KW|KVA)?\s*\/\s*(\d+(?:\.\d+)?)/g)) {
    const a = Number(m[1]), b = Number(m[2]);
    if (![a, b].includes(p.kVA) || ![a, b].includes(p.kW)) continue;
    if ((kvaFirst && !kwFirst && a < b) || (kwFirst && !kvaFirst && a > b)) return null;
  }
  return p;
}
// The one figure of a unit a requirement asks (e.g. "≥ 400 kVA / 320 kW"), null when it gives none or several, or a ceiling.
const oneFig = (t, re) => { const v = [...new Set([...String(t || "").matchAll(re)].map((m) => Number(m[1].replace(/\.(?=\d{3}\b)/g, "").replace(",", "."))))]; return v.length === 1 ? v[0] : null; };
const KVA_RE = /(\d[\d.,]*)\s*kVA\b/gi, KW_RE = /(\d[\d.,]*)\s*kWe?\b(?!\s*h)/gi;
const CEIL = /≤|<=|<|t[ốo]i\s*đa|kh[ôo]ng\s*(l[ớo]n|v[ưượ]t|qu[áa])/i;
// (d) Công suất prime / standby: the row's labeled column against the HSMT's minimum (a figure without ≥ is the minimum:
// Khoa 2026-11-01). An alternator's kVA is not this (alt_power stays a question to the supplier: #507).
export function powerChecks(c, reqs, row) {
  if (!row) return c;
  for (const r of reqs) {
    const rating = r.code === "power_prime" ? "prime" : r.code === "power_standby" ? "standby" : null;
    if (!rating || r.part !== "genset" || r.byCode) continue;
    const t = r.requirement || "";
    let o = openCheck(c, r);
    // Codex R228: an agent's "met" whose row column (by the header) is below the HSMT's figure is lowered to not met; a
    // requirement with a tolerance ("± 1%", "sai số") keeps the agent's word.
    const agentMet = !o && (c.checks || []).find((y) => norm(y.item) === norm(r.item) && y.status === "met" && !y.byCode && !y.conflict && !y.version && !y.parts?.length);
    if (agentMet) o = { x: agentMet };
    const p = o && ratedRowPower(row, rating);
    if (!p || CEIL.test(t)) continue;
    const kva = oneFig(t, KVA_RE), kw = oneFig(t, KW_RE);
    if (kva == null && kw == null) continue;
    // "> 100 kVA" is strict: 100 does not meet it (Codex R260).
    const gt = />(?!=)/.test(t) && !/≥|>=/.test(t), lt = (v, w) => (gt ? v <= w : v < w);
    const below = (kva != null && lt(p.kVA, kva)) || (kw != null && lt(p.kW, kw));
    if (below && agentMet && !/±|\+\/-|sai\s*s[ốo]|dung\s*sai/i.test(`${t} ${r.quote || ""}`)) {
      putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `${figVi(p.kVA)} kVA / ${figVi(p.kW)} kW (cột ${rating === "prime" ? "Prime" : "Standby"} của dòng tổ máy)`, sourceQuote: row.line, part: "genset", level: r.level || "core", status: "not_met", byCode: true, rule: "cong-suat-dong",
        note: `Code đọc cột ${rating === "prime" ? "Prime" : "Standby"} theo tiêu đề bảng (${figVi(p.kVA)} kVA / ${figVi(p.kW)} kW): dưới mức HSMT${kva != null ? ` ${figVi(kva)} kVA` : ""}${kw != null ? ` ${figVi(kw)} kW` : ""}.` });
      continue;
    }
    if (below || agentMet) continue;
    putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `${figVi(p.kVA)} kVA / ${figVi(p.kW)} kW (cột ${rating === "prime" ? "Prime" : "Standby"} của dòng tổ máy)`, sourceQuote: row.line, part: "genset", level: r.level || "core", status: "met", byCode: true,
      note: `Code đọc cột ${rating === "prime" ? "Prime" : "Standby"} theo tiêu đề bảng (${figVi(p.kVA)} kVA / ${figVi(p.kW)} kW) và so với mức HSMT${kva != null ? ` ${figVi(kva)} kVA` : ""}${kw != null ? ` ${figVi(kw)} kW` : ""}.` });
  }
  return c;
}
// (a) Hệ số công suất: cosφ = P / S of one rating of the row (both figures in the line, the header naming the rating).
export function pfChecks(c, reqs, row) {
  if (!row) return c;
  const r = reqs.find((q) => q.code === "power_factor" && q.part === "genset" && !q.byCode), o = r && openCheck(c, r);
  if (!o) return c;
  const t = `${r.requirement || ""} ${r.quote || ""}`, m = t.match(/(≥|>=|tối\s*thiểu|min)?\s*(0[.,]\d{1,2})\b/i);
  if (!m || CEIL.test(r.requirement || "")) return c;
  const want = Number(m[2].replace(",", ".")), atLeast = !!m[1];
  for (const rating of ["prime", "standby"]) {
    const p = ratedRowPower(row, rating);
    if (!p) continue;
    const conv = { formula: "pf_from_kw_kva", inputs: [{ name: "P_kW", value: p.kW, from: "source" }, { name: "S_kVA", value: p.kVA, from: "source" }] }, v = CONV.compute(conv).value;
    if (!Number.isFinite(v) || !(atLeast ? v >= want - 0.005 : Math.abs(v - want) <= 0.005)) continue;
    const f = CONV.FORMULAS.pf_from_kw_kva;
    putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `cosφ = ${figVi(p.kW)} kW / ${figVi(p.kVA)} kVA = ${figVi(v, 3)} (${rating === "prime" ? "Prime" : "Standby"})`, sourceQuote: row.line, part: "genset", level: r.level || "core", status: "met", byCode: true,
      conversions: [{ ...conv, value: v, unit: f.unit, label: f.label, basis: f.basis }], note: `Code tính ${f.label} từ cột ${rating === "prime" ? "Prime" : "Standby"} của dòng tổ máy.${Math.abs(v - want) > 1e-9 ? ` ${figVi(v, 3)} khác ${figVi(want)} trong mức làm tròn số kVA của bảng (±0,005).` : ""}` });
    break;
  }
  return c;
}
// (b) Dòng điện định mức: I = S × 1000 / (√3 × U), S the row's prime kVA (standby when the requirement says so), U the
// line voltage the requirement or the HSMT's voltage requirement gives (one value, 300–500 V).
export function currentChecks(c, reqs, row) {
  if (!row) return c;
  const r = reqs.find((q) => q.code === "current" && q.part === "genset" && !q.byCode), o = r && openCheck(c, r);
  if (!o) return c;
  const t = r.requirement || "";
  if (CEIL.test(t)) return c;
  const amps = oneFig(t, /(\d[\d.,]*)\s*A\b/g);
  const vOf = (s) => [...new Set(voltsIn(s).filter((v) => v >= 300 && v <= 500))];
  let us = vOf(t);
  if (!us.length) { const vr = reqs.find((q) => q.code === "voltage"); us = vr ? vOf(`${vr.requirement || ""} ${vr.quote || ""}`) : []; }
  if (amps == null || us.length !== 1) return c;
  const rating = /standby|d[ựu]\s*ph[òo]ng/i.test(t) ? "standby" : "prime", p = ratedRowPower(row, rating);
  if (!p) return c;
  // The row's kVA is at the row's own voltage: a row / header / title writing only line voltages more than 10 % from
  // the HSMT's (480 V against 400 V) is not that rating (Codex R261); 400 V against 380 V stays as before.
  const rowVs = vOf([row.line, ...(row.header || []), row.title || ""].join(" "));
  if (rowVs.length && !rowVs.some((v) => Math.abs(v - us[0]) <= us[0] * 0.1)) return c;
  const conv = { formula: "current_3ph", inputs: [{ name: "S_kVA", value: p.kVA, from: "source" }, { name: "U_V", value: us[0], from: "hsmt" }] }, v = CONV.compute(conv).value;
  if (!Number.isFinite(v) || v < amps) return c;
  const f = CONV.FORMULAS.current_3ph;
  putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `I = ${figVi(p.kVA)} kVA × 1000 / (√3 × ${us[0]} V) = ${figVi(v, 1)} A`, sourceQuote: row.line, part: "genset", level: r.level || "core", status: "met", byCode: true,
    conversions: [{ ...conv, value: v, unit: f.unit, label: f.label, basis: f.basis }], note: `Code tính ${f.label} từ kVA ${rating === "prime" ? "Prime" : "Standby"} của dòng tổ máy và điện áp ${us[0]} V của HSMT, so với ${figVi(amps)} A.` });
  return c;
}
// (c) Tần số: the row / header / title writes 50 (60) Hz (stdChecks), or 1500 (1800) rpm and the alternator model's sheet
// (or its facts) gives 4 poles: n = 120 f / p (conversions rpm_from_poles). Not from a model name.
export function freqChecks(c, reqs, row, poles = []) {
  if (!row) return c;
  const r = reqs.find((q) => q.code === "frequency" && q.part === "genset" && !q.byCode), o = r && openCheck(c, r);
  if (!o) return c;
  const hz = Number((`${r.requirement || ""} ${r.quote || ""}`.match(/\b(50|60)\s*Hz/i) || [])[1]);
  const lines = [...(row.header || []), row.line || "", row.title || ""], all = lines.join(" ");
  if (!hz || /\b(50|60)\s*-?\s*Hz/i.test(all)) return c; // a row that writes its frequency is stdChecks'
  const rpm = hz === 50 ? 1500 : 1800, rl = lines.find((l) => new RegExp(`\\b${rpm}\\s*(rpm|r\\/min|rev\\/min|v\\/p|vòng)`, "i").test(l));
  const four = poles.filter((p) => Number(p.value) === 4), other = poles.filter((p) => Number(p.value) !== 4);
  if (!rl || !four.length || other.length) return c;
  const conv = { formula: "rpm_from_poles", inputs: [{ name: "f_Hz", value: hz, from: "hsmt" }, { name: "poles", value: 4, from: "source" }] }, v = CONV.compute(conv).value;
  if (Math.abs(v - rpm) > 0.5) return c;
  const f = CONV.FORMULAS.rpm_from_poles;
  putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: `${hz} Hz: n = 120 × ${hz} / 4 cực = ${rpm} v/p`, sourceQuote: [rl, four[0].lines?.[0] || four[0].line].filter(Boolean).join(" | "), part: "genset", level: r.level || "core", status: "met", byCode: true,
    conversions: [{ ...conv, value: v, unit: f.unit, label: f.label, basis: f.basis }], note: `Code: dòng tổ máy ghi ${rpm} v/p, tờ hãng đầu phát ghi 4 cực; ${f.label}.` });
  return c;
}
// Dòng `candidates` giữ với tần số "cần xác nhận" (freqVerdict.ask): mục tần số của HSMT là "confirm", kể cả khi agent ghi đạt
// (dòng không ghi tần số nên không có gì để đạt). Mục đã "không đạt" giữ nguyên. Chạy lại `check` ra cùng kết quả.
export function freqAskCheck(c, reqs, row, built, sup) {
  if (!row) return c;
  const r = reqs.find((q) => q.code === "frequency" && q.part === "genset" && !q.byCode);
  const hz = r && freqOfHsmt(`${r.requirement || ""} ${r.quote || ""}`);
  if (!hz) return c;
  const e = (built?.engines || []).find((x) => x.uses.includes(row));
  const twin = e && (built.engines || []).find((x) => x.key === caretTwin(e.key));
  const v = e && freqVerdict(e, row, hz, { twinUses: twin?.uses || [], sup, sheets: engineSheetsOf(built, [...sup.values()]) });
  if (!v?.ask) return c;
  const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
  if (x?.status === "not_met") return c;
  putCheck(c, x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: "Dòng tổ máy không xác nhận được tần số", part: "genset", level: r.level || "core", status: "confirm", confirm: "order", byCode: true, rule: "tan-so", note: `Cần NCC xác nhận tần số ${hz} Hz: ${v.why.replace(/^cần xác nhận tần số: /, "")}.` });
  if (x) { delete x.sourceQuote; delete x.factSrc; }
  return c;
}
// ---------- Thuộc tính đầu phát theo model (cfg-r3) ----------
// From the maker's technical data sheet of the configuration's own alternator model (RT.attr, by ratingsFor: the model as
// written, or its code with a make in front dropped; never a near name). Two sheets of the model that differ, or another
// source of the model giving the attribute differently (modelFacts), leave the check as it is. The sheet's line is the
// source quote. A point a sheet offers in two builds (1 / 2 bearings) or with one excitation system (the 300% short
// circuit of the S range: curves drawn for PMG) is "confirm" (order), with the build to choose.
const INS = "BFHC"; // IEC 60085 thermal classes in order: B 130 °C, F 155 °C, H 180 °C, C > 180 °C
const one = (attrs, key) => { const l = attrs.filter((a) => a.key === key); return l.length && new Set(l.map((a) => JSON.stringify(a.value))).size === 1 ? l[0] : null; };
const quoteOf = (a) => a.lines.join(" ");
export function altAttrChecks(c, reqs, attrs = [], facts = []) {
  if (!attrs.length) return c;
  const model = c.alternator?.model || "";
  const sheet = (a) => `tờ thông số ${a.model} của hãng (${a.supplierId} [${a.n}])`;
  const met = (r, o, a, offered, extra = "") => putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered, sourceQuote: quoteOf(a), part: "alternator", level: r.level || "core", status: "met", byCode: true,
    sheetSrc: { supplierId: a.supplierId, n: a.n, url: a.url, lines: a.lines }, note: `Code đọc từ ${sheet(a)}.${extra}` });
  const confirm = (r, o, a, offered, why) => putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered, sourceQuote: quoteOf(a), part: "alternator", level: r.level || "core", status: "confirm", confirm: "order", byCode: true,
    sheetSrc: { supplierId: a.supplierId, n: a.n, url: a.url, lines: a.lines }, note: `Code đọc từ ${sheet(a)}: ${why}` });
  const factsSay = (re) => facts.filter((f) => re.test(`${f.label || ""} ${f.key || ""}`));
  for (const r of reqs) {
    if (r.part !== "alternator" || r.byCode) continue;
    const o = openCheck(c, r);
    if (!o) continue;
    const t = `${r.item} ${r.requirement || ""}`, req = r.requirement || "";
    if (r.code === "alt_insulation") {
      const a = one(attrs, "insulation"), ls = [...req.matchAll(/(?:class|c[ấa]p|lo[ạa]i|c[áa]ch\s*đi[ệe]n)\s*([BFHC])\b/gi)].map((m) => m[1].toUpperCase());
      if (!a || !ls.length) continue;
      if (factsSay(/insul|cách điện|绝缘/i).some((f) => !new RegExp(`\\b${a.value}\\b`, "i").test(String(f.value).replace(/class/i, "")))) continue;
      const min = /t[ốo]i\s*thi[ểe]u|≥|tr[ởo]\s*l[êe]n|\bmin/i.test(req), ok = min ? INS.indexOf(a.value) >= Math.min(...ls.map((l) => INS.indexOf(l))) : ls.includes(a.value);
      if (ok) met(r, o, a, `Cấp ${a.value}`);
    } else if (r.code === "alt_thd") {
      const a = one(attrs, "thd"), m = req.match(/(?:≤|<=|<|t[ốo]i\s*đa|kh[ôo]ng\s*qu[áa])\s*(\d+(?:[.,]\d+)?)\s*%/i);
      if (!a || !m) continue;
      if (factsSay(/harmonic|thd|谐波/i).some((f) => !numbersIn(f.value).includes(a.value))) continue;
      if (a.value <= Number(m[1].replace(",", "."))) met(r, o, a, `< ${figVi(a.value, 1)}% (tải tuyến tính cân bằng)`);
    } else if (r.code === "alt_poles") {
      const a = one(attrs, "poles"), m = req.match(/\b(\d)\s*c[ựu]c\b/i);
      // Only a requirement that asks the pole count alone ("4 cực"; not "4 cực, 3 pha, 6 dây", not "từ trường quay").
      const rest = req.replace(/\b\d\s*c[ựu]c\b|s[ốo]\s*c[ựu]c|[:;,.()\s]/gi, "");
      if (a && m && !rest && a.value === Number(m[1])) met(r, o, a, `${a.value} cực`);
    } else if (r.code === "alt_bearing") {
      const a = one(attrs, "bearings"), n = /m[ộo]t\s*[ổo]|\b1\s*[ổo]|single\s*bearing/i.test(req) ? 1 : /hai\s*[ổo]|\b2\s*[ổo]|two\s*bearing|double\s*bearing/i.test(req) ? 2 : null;
      const rest = req.replace(/m[ộo]t|hai|\b[12]\b|[ổo]\s*(đ[ỡo]|bi)|single|two|double|bearings?|[:;,.()\s]/gi, "");
      if (a && n && !rest && a.value.includes(n)) confirm(r, o, a, `Có bản ${n} ổ đỡ (tờ hãng có cả 1 và 2 ổ đỡ)`, `model có cả bản 1 và 2 ổ đỡ, chọn bản ${n} ổ đỡ khi đặt hàng.`);
    } else if ((r.code === "other" || r.code === "alt_short_circuit") && /300\s*%/.test(t) && /\b10\s*(gi[âa]y|s\b|sec)/i.test(t) && !/qu[áa]\s*t[ốo]c/i.test(t)) {
      const a = one(attrs, "sc300");
      // A Leroy-Somer range sheet ("Short-circuit current | 300% (3 IN) : 10s", lsSheetAttrs): met when every excitation
      // column states it; "-" under SHUNT (LSA 40–47.3) → with AREP / PMG, chosen when ordering.
      if (a?.range) {
        // Mecc Alte (D2): "> 300% for up to 20 seconds" on every model of the range.
        if (a.value.all) met(r, o, a, a.value.s > 10 ? `> 300% trong ${a.value.s} giây (tờ hãng)` : "300% (3 IN) trong 10 giây (tờ hãng)");
        else confirm(r, o, a, "300% (3 IN) trong 10 giây với kích từ AREP / PMG (tờ hãng)", "tờ hãng ghi ngắn mạch 300% (3 IN) trong 10 giây cho kích từ AREP / PMG, không cho SHUNT; chọn kích từ AREP / PMG khi đặt hàng.");
      } else if (a) confirm(r, o, a, "300% trong 10 giây (tờ hãng)", "tờ hãng ghi đạt ngắn mạch duy trì 300% trong 10 giây, đường cong ngắn mạch vẽ cho kích từ riêng (PMG); chọn hệ kích từ PMG khi đặt hàng.");
    } else if (r.code === "alt_excitation") {
      // A Leroy-Somer range sheet's excitation systems (SHUNT / AREP / PMG): the one the HSMT asks among them → met when it
      // is the only one, else chosen when ordering.
      // Read from the requirement only: the item name ("Kích từ đầu phát (PMG / AREP)") is the code's label, not the ask.
      const a = one(attrs, "excitation"), want = [/\bPMG\b|nam\s*ch[âa]m\s*v[ĩi]nh\s*c[ửu]u|permanent\s*magnet/i.test(req) && "PMG", /\bAREP\b/i.test(req) && "AREP"].filter(Boolean);
      const has = a && want.filter((k) => a.value.includes(k));
      if (!has?.length || (want.length > 1 && !/ho[ặa]c|\bor\b|\//i.test(req) && has.length < want.length)) continue;
      if (a.value.length === 1) met(r, o, a, `Kích từ ${a.value[0]}`);
      else confirm(r, o, a, `Kích từ ${has.join(" / ")} (tờ hãng có ${a.value.join(" / ")})`, `tờ hãng có các kiểu kích từ ${a.value.join(" / ")}; chọn ${has.join(" / ")} khi đặt hàng.`);
    } else if (r.code === "alt_vreg" && one(attrs, "vreg")?.range) {
      // A Leroy-Somer range sheet's voltage regulation, one figure per excitation column ("± 0.5% | ± 0.25%"): all within
      // the HSMT's ± y% → met; only some → the AVR / excitation that gives it, chosen when ordering.
      const a = one(attrs, "vreg"), want = pctsIn(req).filter((v) => v > 0);
      if (!want.length) continue;
      const y = Math.min(...want);
      if (a.value.every((v) => v <= y)) met(r, o, a, `±${a.value.map(pctVi).join(" / ±")}%`);
      else if (a.value.some((v) => v <= y)) confirm(r, o, a, `±${a.value.filter((v) => v <= y).map(pctVi).join(" / ±")}% (tờ hãng ghi ±${a.value.map(pctVi).join(" / ±")}%)`, `ổn định điện áp ±${pctVi(y)}% chỉ với AVR / kích từ cho ±${pctVi(Math.min(...a.value))}%; chọn khi đặt hàng.`);
    } else if (r.code === "other" && /qu[áa]\s*t[ốo]c\b|overspeed/i.test(t)) {
      const a = one(attrs, "overspeed"), want = oneFig(req, /(\d[\d.,]{2,})\s*(?:v\/p|vòng|rpm|rev)?/gi);
      // Only the same figure: the HSMT's "≤ 2250" reads as the sheet's "MAXIMUM OVERSPEED 2250" in either sense.
      if (a && want === a.value) met(r, o, a, `Quá tốc độ tối đa ${figVi(a.value, 0)} v/p`);
    } else if (r.code === "alt_type") {
      // Each term of the requirement must be written on the sheet: self excited ("SELF EXCITED"), PMG, brushless
      // ("brushless"); "A hoặc B" is met by either. A term the code does not know (AREP, "từ trường quay", "xoay chiều") stops it.
      const T = [["brushless", /kh[ôo]ng\s*ch[ổo]i\s*than|\(?brushless\)?/gi], ["self_excited", /t[ựu]\s*k[íi]ch\s*t[ừu]|self[\s-]*excit\w*/gi], ["pmg", /\bPMG\b/gi]];
      let rest = req, alts = [];
      for (const part of req.split(/,|;|\bv[àa]\b/)) { const has = T.filter(([, re]) => new RegExp(re.source, "i").test(part)).map(([k]) => k); if (has.length) alts.push({ has, or: /ho[ặa]c|\bor\b/i.test(part) }); }
      for (const [, re] of T) rest = rest.replace(re, "");
      rest = rest.replace(/ho[ặa]c|\bor\b|\bv[àa]\b|[:;,.()/\s]/gi, "");
      if (rest || !alts.length) continue;
      const as = alts.map((g) => g.has.map((k) => one(attrs, k)).filter(Boolean)), ok = alts.every((g, i) => (g.or ? as[i].length > 0 : as[i].length === g.has.length));
      if (ok) { const a = as.flat()[0]; putCheck(c, o.x, { item: r.item, requirement: r.requirement, hsmtQuote: r.quote || "", offered: [...new Set(as.flat().map((x) => x.lines[0].replace(/^\|\s*|\s*\|\s*$/g, "").replace(/\s*\|\s*/g, ": ")))].join("; "), sourceQuote: [...new Set(as.flat().map(quoteOf))].join(" | "), part: "alternator", level: r.level || "core", status: "met", byCode: true,
        sheetSrc: { supplierId: a.supplierId, n: a.n, url: a.url, lines: a.lines }, note: `Code đọc từ ${sheet(a)}.` }); }
    }
  }
  return c;
}
// ---------- AVR, tiêu chuẩn đầu phát từ tờ hãng (nhóm E, Khoa 21/11/2026) ----------
// Runs after confirmChecks, whose "nguồn của cấu hình không nói tới" is wrong when the alternator's sheet says it. AVR: a
// requirement that only asks for an AVR is met by the AVR the sheet names; one naming a model or a band is left as it is.
// Standards: each code the HSMT names against the sheet's sentence, code for code (stdCodes). All there → met; some →
// stays "cần chứng từ", the note saying which the sheet gives and which it does not.
const AVR_ONLY = /(?<!\p{L})(?:t[ựu]\s*đ[ộo]ng|[ổo]n\s*đ[ịi]nh|đi[ềe]u\s*ch[ỉi]nh|đi[ệe]n\s*[áa]p|b[ằa]ng|c[óo]|b[ộo]|AVR)(?!\p{L})|[:;,.()\s]/giu;
export function altDocChecks(c, reqs = [], attrs = []) {
  if (!attrs.length) return c;
  const sheet = (a) => `tờ thông số ${a.model} của hãng (${a.supplierId} [${a.n}])`;
  for (const r of reqs) {
    if (r.part !== "alternator" || r.byCode || (r.code !== "alt_avr" && r.code !== "alt_standard")) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if ((x && x.status !== "unclear" && x.status !== "confirm") || x?.unverified || x?.conflict || x?.version || x?.parts?.length) continue;
    const base = { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", part: "alternator", level: r.level === "option" ? "option" : "core", byCode: true, rule: "to-hang-dau-phat" };
    const src = (a) => ({ sourceQuote: quoteOf(a), sheetSrc: { supplierId: a.supplierId, n: a.n, url: a.url, lines: a.lines } });
    if (r.code === "alt_avr") {
      const a = one(attrs, "avr") || one(attrs, "avrStd");
      if (!a || String(r.requirement || "").replace(AVR_ONLY, "")) continue;
      putCheck(c, x, { ...base, ...src(a), offered: `AVR ${a.value.join(" / ")} (tờ hãng)`, status: "met", note: `Code đọc từ ${sheet(a)}.` });
      if (x) delete x.confirm;
      continue;
    }
    const a = one(attrs, "standards"), want = stdCodes(r.requirement);
    if (!a || !want.length) continue;
    const have = want.filter((w) => a.value.includes(w)), miss = want.filter((w) => !a.value.includes(w));
    if (!miss.length) { putCheck(c, x, { ...base, ...src(a), offered: `${have.join(", ")} (tờ hãng)`, status: "met", note: `Code đọc từ ${sheet(a)}.` }); if (x) delete x.confirm; }
    else if (x?.status === "confirm" && have.length) Object.assign(x, { ...base, ...src(a), offered: `${have.join(", ")} (tờ hãng)`, note: `Code đọc từ ${sheet(a)}: tờ ghi ${have.join(", ")}; không ghi ${miss.join(", ")}, cần NCC cung cấp chứng từ.` });
  }
  return c;
}
// ---------- Tốc độ, nhiên liệu, tần số từ tờ hãng động cơ (nhóm C, D; Khoa 21/11/2026 "1. có") ----------
// The sheet of exactly one engine: a table of an engine_maker supplier whose title names that one catalog model. Speed from a
// row "Rated Speed | 1500" or a table whose header's first column is RPM; fuel from "Thermodynamic Cycle | Diesel 4 stroke" or
// "Fuel type | Diesel". Kept apart from modelFacts: speed is ROW_ONLY there, and the labels are not catalog specs.
const SHEET_SPEED = /^(?:engine\s+)?(?:rated\s+)?speed(?:\s*(?:rpm|r\/min))?$|^rpm$/i, SHEET_FUEL = /^(?:thermodynamic\s+cycle|working\s+cycle|fuel\s+type|type\s+of\s+fuel)$/i;
const sheetLabel = (s) => String(s || "").replace(/[​-‍﻿]/g, "").replace(/[()[\]:：]/g, " ").replace(/\s+/g, " ").trim();
const rpmCell = (s) => { const m = String(s).trim().match(/^(\d{3,4})\s*(?:rpm|r\/min)?$/i), v = m ? Number(m[1]) : 0; return v >= 600 && v <= 3600 ? v : null; };
const SHEET_ATTR = [["cycle", /^thermodynamic\s+cycle$/i], ["cooling", /^cooling\s+system$/i], ["inject", /^injection\s+system$/i], ["fuelSys", /^fuel\s+system$/i], ["gov", /^governor$/i], ["asp", /^aspiration(?:\s+asp\.?)?$/i]];
// Kiểu động cơ / hệ thống phun (nhóm A): each term the requirement names must be on the sheet; a word of the requirement the
// code does not know leaves the check as it is. [term in the HSMT, sheet attribute, what that attribute must say]
const ENGINE_TYPE_TERMS = [[/diesel/i, "cycle", /diesel/i], [/4\s*(?:k[ỳy]|th[ìi])|4\s*-?\s*stroke/i, "cycle", /\b4[\s-]*stroke/i], [/l[àa]m\s*m[áa]t\s*(?:b[ằa]ng\s*)?(?:n[ưướ]+c|ch[ấa]t\s*l[ỏo]ng|dung\s*d[ịi]ch)/i, "cooling", /liquid|water/i], [/l[àa]m\s*m[áa]t\s*kh[íi]\s*n[ạa]p(?:\s*sau\s*(?:turbo|t[ăa]ng\s*[áa]p))?|after\s*-?cool\w*|inter\s*-?cool\w*/i, "asp", /after\s*-?cool|inter\s*-?cool|charge\s*cool|air-to-air/i], [/t[ăa]ng\s*[áa]p|turbo\w*/i, "asp", /turbo/i]];
const ASPIRATION_TERMS = ENGINE_TYPE_TERMS.filter((x) => x[1] === "asp");
const FUEL_SYSTEM_TERMS = [[/phun\s*tr[ựu]c\s*ti[ếe]p|direct\s*injection/i, "inject", /^direct\b/i], [/common\s*rail/i, "fuelSys", /common\s*rail/i], [/cao\s*[áa]p/i, "fuelSys", /high\s*pressure/i], [/đi[ềe]u\s*khi[ểe]n\s*đi[ệe]n\s*t[ửu]/i, "gov", /\bECU\b|electronic/i], [/\bECU\b/i, "gov", /\bECU\b/i]];
const TERM_FILLER = /(?<!\p{L})(?:đ[ộo]ng\s*c[ơo]|ki[ểe]u|h[ệe]\s*th[ốo]ng|nhi[êe]n\s*li[ệe]u|b[ằa]ng|v[àa])(?!\p{L})|[(),;:./\s-]/giu;
function sheetTerms(req, terms, attrs = {}) {
  let rest = String(req || "");
  const hits = [];
  for (const [re, key, says] of terms) {
    if (!re.test(req)) continue;
    const l = attrs[key] || [];
    if (!l.length || new Set(l.map((x) => x.value)).size !== 1 || !says.test(l[0].value)) return null;
    if (!hits.includes(l[0])) hits.push(l[0]);
    rest = rest.replace(new RegExp(re.source, "gi"), " ");
  }
  return hits.length && !rest.replace(TERM_FILLER, "") ? hits : null;
}
export function engineSheetsOf(cat, suppliers = []) {
  const out = new Map(), engineOf = new Map((cat.engines || []).map((e) => [e.key, e])), engines = new Set(engineOf.keys()), partKeys = new Set([...(cat.engines || []), ...(cat.alternators || [])].map((e) => e.key));
  for (const s of suppliers || []) {
    if (s?.role !== "engine_maker") continue;
    for (const t of s.specTables || []) {
      const models = titleModelKeys(t.title, partKeys);
      if (models.length !== 1 || !engines.has(models[0])) continue;
      const e = out.get(models[0]) || { speeds: [], fuels: [], attrs: {} }, at = { supplierId: s.id, n: t.n };
      if (!t.header?.length) {
        for (const line of t.rows || []) {
          const cells = CAT.cellsOf(line), label = sheetLabel(cells[0]);
          if (cells.length < 2) continue;
          if (SHEET_SPEED.test(label)) { const v = cells.slice(1).map(rpmCell); if (v.every((x) => x != null)) for (const x of v) e.speeds.push({ v: x, line, ...at }); }
          if (SHEET_FUEL.test(label) && /\bdiesel\b/i.test(cells[1]) && !/\bgas\b|gasoline|petrol/i.test(cells[1])) e.fuels.push({ line, ...at });
          const attr = SHEET_ATTR.find(([, re]) => re.test(label));
          // Nạp khí (nhóm B): chỉ từ tờ của chính hãng động cơ; trang Perkins ghi ô hai lần.
          if (attr && (attr[0] !== "asp" || isEngineMakerOf(engineOf.get(models[0]), s))) (e.attrs[attr[0]] ||= []).push({ value: attr[0] === "asp" ? undoubled(cells[1]) : cells[1], line, ...at });
        }
      } else if (t.header.some((h) => /^rpm$/i.test(sheetLabel(CAT.cellsOf(h)[0])))) {
        for (const line of t.rows || []) { const v = rpmCell(CAT.cellsOf(line)[0]); if (v != null) e.speeds.push({ v, line, ...at }); }
      }
      // Bảng có dòng tiêu đề của chính hãng (trang Perkins): nạp khí, khi tiêu đề cột không nêu model khác.
      if (t.header?.length && isEngineMakerOf(engineOf.get(models[0]), s) && !t.header.flatMap((h) => CAT.cellsOf(h)).some((h) => { const k = CAT.keyOf(h); return k !== models[0] && partKeys.has(k); })) {
        for (const x of makerConstCells(t.rows)) if (x.key === "asp") (e.attrs.asp ||= []).push({ value: x.value, line: x.line, ...at });
      }
      if (e.speeds.length || e.fuels.length || Object.keys(e.attrs).length) out.set(models[0], e);
    }
  }
  return out;
}
// The speed / frequency the configuration's own genset row writes: "1800 rpm", "1800转", "60 Hz" anywhere in its header, line
// or title, or a bare 1500 / 1800... cell of a line whose header names a speed column (WPG660 | 1800).
const RUN_RPM = new Set([1000, 1200, 1500, 1800, 3000, 3600]), HZ_OF_RPM = { 1000: 50, 1200: 60, 1500: 50, 1800: 60, 3000: 50, 3600: 60 };
export function rowRunOf(row) {
  if (!row) return { speeds: [], hzs: [] };
  const head = (row.header || []).join(" "), all = [head, row.line || "", row.title || ""].join(" ");
  const hzs = [...all.matchAll(/\b(50|60)\s*-?\s*Hz/gi)].map((m) => Number(m[1]));
  const said = [...all.matchAll(/(?<!\d)(\d{3,4})\s*(?:rpm|r\/min|rev\/min|v\/p|vòng|转)/gi)].map((m) => Number(m[1])).filter((v) => v >= 600 && v <= 3600);
  const cells = /speed|rpm|r\/min|转速|v\/p|v[òo]ng/i.test(head) ? CAT.cellsOf(row.line || "").map(rpmCell).filter((v) => RUN_RPM.has(v)) : [];
  return { speeds: [...new Set([...said, ...cells])], hzs: [...new Set(hzs)] };
}
// Each "met" only, of a check left "unclear", with the part it comes from in the note. Frequency needs both parts: the
// alternator's sheet rated at that frequency and the engine's sheet at the speed of 4 poles for it. The engine's sheet decides
// a speed only when it gives ONE speed and the genset row writes no other speed or frequency: a 60 Hz / 1800 rpm row of an
// engine whose sheet also gives 1500 is not "≤ 1500 v/p" (điều phối 22/11/2026, WPG660 6M31G660/6).
export function engineSheetChecks(c, reqs = [], sheet = null, altRatings = [], row = null) {
  if (!sheet) return c;
  const run = rowRunOf(row), runsAt = (v) => !run.speeds.some((s) => s !== v) && !run.hzs.some((h) => h !== HZ_OF_RPM[v]);
  const engine = c.engine?.model || "", where = (f) => `tờ hãng động cơ ${engine} (${f.supplierId} [${f.n}])`;
  const put = (r, o, f, part, offered, note) => putCheck(c, o.x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered, sourceQuote: f.line, part, level: r.level === "option" ? "option" : "core", status: "met", byCode: true, rule: "to-hang-dong-co",
    sheetSrc: { supplierId: f.supplierId, n: f.n, line: f.line }, note });
  const speeds = [...new Set(sheet.speeds.map((x) => x.v))];
  for (const r of reqs) {
    if (r.byCode) continue;
    const req = String(r.requirement || "");
    if (r.code === "speed" && (!r.part || r.part === "engine")) {
      const o = openCheck(c, r), lim = oneFig(req, /(\d[\d.,]{2,})/g);
      if (!o || lim == null || /≥|>|t[ốo]i\s*thi[ểe]u/i.test(req)) continue;
      if (speeds.length !== 1 || !runsAt(speeds[0]) || !(CEIL.test(req) ? speeds[0] <= lim : speeds[0] === lim)) continue;
      const v = speeds[0], f = sheet.speeds.find((x) => x.v === v);
      put(r, o, f, "engine", `${figVi(v, 0)} v/p`, `Code đọc từ ${where(f)}.`);
    } else if ((r.code === "engine_type" || r.code === "fuel_system" || r.code === "aspiration") && (!r.part || r.part === "engine")) {
      const o = openCheck(c, r), hits = o && sheetTerms(req, r.code === "engine_type" ? ENGINE_TYPE_TERMS : r.code === "aspiration" ? ASPIRATION_TERMS : FUEL_SYSTEM_TERMS, sheet.attrs);
      if (hits) put(r, o, { ...hits[0], line: hits.map((h) => h.line).join(" | ") }, "engine", `${hits.map((h) => h.value).join(", ")} (tờ hãng)`, `Code đọc từ ${where(hits[0])}.`);
    } else if (r.code === "fuel" && /diesel/i.test(req) && !/x[ăa]ng|\bgas\b|kh[íi]/i.test(req) && sheet.fuels.length && !(c.checks || []).some((x) => x.fuelRule)) {
      const o = openCheck(c, r), f = sheet.fuels[0];
      if (o) put(r, o, f, r.part || "genset", "Diesel (động cơ, tờ hãng)", `Code đọc từ ${where(f)}: nhiên liệu của động cơ.`);
    } else if (r.code === "frequency" && r.part === "genset") {
      const o = openCheck(c, r), hz = Number((`${req} ${r.quote || ""}`.match(/\b(50|60)\s*Hz/i) || [])[1]), rpm = hz === 50 ? 1500 : 1800;
      const own = [...(row?.header || []), row?.line || "", row?.title || ""].join(" ");
      if (!o || !hz || /\b(50|60)\s*-?\s*Hz/i.test(own)) continue;
      const f = speeds.length === 1 && runsAt(rpm) ? sheet.speeds.find((x) => x.v === rpm) : null, a = altRatings.find((x) => x.hz === hz && (x.rpm == null || x.rpm === rpm));
      if (!f || !a) continue;
      put(r, o, { ...f, line: [f.line, a.lines?.[0]].filter(Boolean).join(" | ") }, "genset", `${hz} Hz (động cơ ${figVi(rpm, 0)} v/p, đầu phát có định mức ${hz} Hz)`, `Code đọc từ ${where(f)} và tờ hãng đầu phát ${c.alternator?.model || ""} (${a.supplierId} [${a.n}]).`);
    }
  }
  return c;
}
// ---------- Datasheet một model của tổ máy (2026-11-13, IB2600601812) ----------
// From the configuration's own genset sheet (gensetSheetOf: tier A, one model, its genset), the code decides three points
// whose comparison is plain, each "met" only (a figure that falls short, or a check already met / not met, is left as it
// is, as the row checks above):
// - alt_vreg: every voltage regulation of the sheet (not a transient one) within the HSMT's ±y%;
// - alt_power: the alternator block's own output of the rating the HSMT asks (prime unless it says standby / tối đa) at
//   or above the HSMT's kVA;
// - genset_make: the configuration is the genset the HSMT names (named-genset.mjs namedHit), its sheet's supplier is a
//   genset maker of that make (NG.makerOf: name / brands of the record), and a line the record keeps of its own tier A
//   page names the make (the page that names the model). Nothing is read from the model name.
export function sheetChecks(c, reqs = [], { sheet = null, facts = [], named = null, hit = null, supOf = () => null } = {}) {
  if (!sheet) return c;
  const where = `datasheet tổ máy ${sheet.model} của hãng (${sheet.supplierId} [${sheet.n}])`;
  const put = (r, o, f, offered, part, extra = "") => putCheck(c, o.x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered, sourceQuote: f.line, part, level: r.level === "option" ? "option" : "core", status: "met", byCode: true, rule: "sheet",
    sheetSrc: { supplierId: sheet.supplierId, n: f.n ?? sheet.n, line: f.line }, note: `Code đọc từ ${f.n != null && f.n !== sheet.n ? `trang của hãng (${sheet.supplierId} [${f.n}])` : where}${f.block ? `, khối "${f.block}"` : ""}.${extra}` });
  for (const r of reqs) {
    if (r.byCode || r.unverified) continue;
    const req = `${r.requirement || ""} ${r.quote || ""}`;
    if (r.code === "alt_vreg") {
      const o = openCheck(c, r), want = pctsIn(req).filter((v) => v > 0);
      if (!o || !want.length || !(ceilOf(req) || /±/.test(req))) continue;
      const y = Math.min(...want), fs = facts.filter((f) => f.key === "vreg" && !TRANSIENT.test(`${f.label} ${f.line}`));
      const got = fs.map((f) => pctsIn(`${f.value} ${f.unit}`));
      if (!fs.length || got.some((g) => !g.length) || got.flat().some((v) => v > y)) continue;
      put(r, o, fs[0], `${fs[0].value} ${fs[0].unit}`.trim() + ` (${fs[0].label})`, "alternator");
    } else if (r.code === "alt_power") {
      // "≥ 1.500 kVA" / "1,500 kVA" is one thousand five hundred (Codex R262), as numOf reads it.
      const o = openCheck(c, r), m = req.match(/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*kVA/i);
      if (!o || !m || ceilOf(r.requirement || "")) continue;
      const lim = numOf(m[1]), sb = /d[ựu]\s*ph[òo]ng|standby|t[ốo]i\s*đa/i.test(r.requirement || "");
      const fs = facts.filter((f) => f.key === "altKva" && (sb ? /standby|d[ựu]\s*ph[òo]ng/i.test(f.label) : /prime|continuous|li[êe]n\s*t[ụu]c/i.test(f.label)));
      const v = fs.map((f) => numbersIn(f.value)[0]).filter((x) => x != null);
      if (!v.length || v.length !== fs.length || new Set(v).size !== 1 || v[0] < lim) continue;
      put(r, o, fs[0], `${figVi(v[0])} kVA (${fs[0].label}, khối đầu phát)`, "alternator");
    } else if (r.code === "genset_make") {
      const o = openCheck(c, r), maker = supOf(sheet.supplierId);
      if (!o || !hit || !named?.make || !NG.makerOf(maker, named.make)) continue;
      const q = sheet.quotes.find((x) => NG.makesIn(x.line).some((y) => y.make === named.make));
      if (!q) continue;
      put(r, o, q, `${named.make} (tổ máy ${sheet.model}; nhà cung cấp ${maker.names?.en || maker.id} mang thương hiệu ${named.make})`, "genset",
        ` Hồ sơ nhà cung cấp là thương hiệu ${named.make}; trang đó ghi model ${sheet.model}.`);
    }
  }
  return c;
}
// ---------- Quy tắc B (cfg-r4, Khoa duyệt 11/11 "ok làm đi"): nguồn ghi khác nhau → theo tờ thông số chính hãng ----------
// A figure of the engine / alternator model that its sources give differently stays "unclear" (Khoa 04/11: never the
// majority), unless exactly one of the values comes from the part maker's own sheet of exactly that model (modelFacts
// `sheet`: a table of an engine_maker / alternator_maker supplier naming the model by its exact code; not a genset
// maker's or assembler's page, not a frame's sheet, never a name close to it). Then that value is compared with the
// HSMT: met / not met, with a note naming the sheet and the assemblers whose pages say otherwise (ids, no quote: #527).
// Two maker sheets that disagree, or no maker sheet, leave it "unclear". Only a check "unclear" (or none yet) changes;
// one met / not met stays. Only the codes whose comparison is plain (SHEET_CMP); others stay as they are.
const SHEET_KEY = { compression: "compr", displacement: "disp", cylinders: "cyl", governor: "gov", aspiration: "asp", alt_insulation: "insul", alt_efficiency: "eff" };
const SHEET_CLASS = (v) => (String(v).replace(/class/i, " ").match(/\b([BFHC])\b/i) || [])[1]?.toUpperCase() || null;
const figsOf = (t) => numbersIn(String(t || "").replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2"));
const limOf = (req, drop = null) => { const v = [...new Set(figsOf(drop ? String(req).replace(drop, " ") : req))]; return v.length === 1 ? v[0] : null; };
const bound = (v, lim, req, bigger = true) => (v == null || lim == null ? null : ceilOf(req) ? v <= lim : floorOf(req) || bigger ? v >= lim : null);
// Each: (the maker's value, the HSMT requirement) → true met, false not met, null not compared.
const SHEET_CMP = {
  // A design value (not "the more the better"): compared under ≤ / ≥; a ratio the HSMT gives bare (comprExactOf) is the
  // exact one (Khoa 20/11/2026): the same figure, or one only rounded otherwise (roundCompat), met, another not met.
  compression: (v, req, exact = null) => {
    if (exact != null) { const x = comprFig(v); return x == null ? null : sameCompr(x, exact); }
    return ceilOf(req) || floorOf(req) ? bound(figsOf(v)[0], limOf(req, /:\s*1\b/g), req, false) : null;
  },
  displacement: (v, req) => { const n = figsOf(v)[0], cc = /cc|ml|cm3|cm³/i.test(v); return bound(n == null ? null : cc ? n / 1000 : n, limOf(req), req); },
  // The count only: a requirement that also asks the arrangement (thẳng hàng, chữ V) is not compared.
  cylinders: (v, req) => (/th[ẳa]ng\s*h[àa]ng|ch[ữu]\s*V|in-?\s*line|\bV\s?-?\d|\bL\s?\d/i.test(req) ? null : bound(figsOf(v)[0], limOf(req), req)),
  governor: (v, req) => { const want = govWant(req), got = govKind(v); return want && got ? want === got : null; },
  aspiration: (v, req) => { const want = /t[ăa]ng\s*[áa]p|turbo/i.test(req) && !/h[úu]t\s*kh[íi]\s*t[ựu]\s*nhi[êe]n|natural/i.test(req);
    const got = /turbo|增压|charged/i.test(v) ? true : /natural|自然|\bNA\b/i.test(v) ? false : null; return want && got != null ? got : null; },
  alt_insulation: (v, req) => { const ls = [...req.matchAll(/(?:class|c[ấa]p|lo[ạa]i|c[áa]ch\s*đi[ệe]n)\s*([BFHC])\b/gi)].map((m) => m[1].toUpperCase()), got = SHEET_CLASS(v);
    if (!ls.length || !got) return null; return /t[ốo]i\s*thi[ểe]u|≥|tr[ởo]\s*l[êe]n|\bmin/i.test(req) ? INS.indexOf(got) >= Math.min(...ls.map((l) => INS.indexOf(l))) : ls.includes(got); },
  alt_efficiency: (v, req) => (/%/.test(req) ? bound(figsOf(v)[0], limOf(req), req) : null),
};
const PART_OF_CODE = (code) => (code.startsWith("alt_") ? "alternator" : "engine");
// ---------- Model đầu phát HSMT nêu đích danh (Khoa 13/12/2026, chua-ro-ba-ca ca 3) ----------
// The HSMT names an alternator model ("Model: TAL-A44-J", IB2600609805) and the configuration's alternator is another model: the
// check is "chưa rõ" with the note that the supplier must show it is equivalent, even when the HSMT writes no "hoặc tương đương".
// Only the model's own requirement (code alt_model): the make / origin of the alternator (alt_make, alt_origin) and its figures
// (power, insulation...) are judged as before. A configuration whose alternator IS the named model, or that has none: as it is.
export const ALT_EQUIV_NOTE = "NCC phải chứng minh đầu phát chào tương đương model HSMT nêu (Khoa 13/12/2026).";
// "Yêu cầu khác" the user typed (`from: "user"`, Khoa 13/12/2026): a model of the alternator it names stays KHÔNG ĐẠT for another
// model (the configuration is dropped); only the HSMT's is "chưa rõ". The HSMT and "Yêu cầu khác" both naming one: "Yêu cầu khác"
// decides, so no requirement of that code is softened (a check this rule softened on an earlier run goes back to not_met).
const isUserReq = (r) => r?.from === "user";
const altUserText = (r, model) => `Code ghi: HSMT nêu model đầu phát "${r.requirement || r.quote}", cấu hình dùng đầu phát ${model} đúng model "Yêu cầu khác" nêu: chưa rõ, theo "Yêu cầu khác" (Khoa 13/12/2026).`;
const altEquivText = (r, model) => `Code ghi: HSMT nêu model đầu phát "${r.requirement || r.quote}", cấu hình dùng đầu phát ${model}: chưa rõ, ${ALT_EQUIV_NOTE}`;
export function altModelChecks(c, reqs) {
  const model = String(c.alternator?.model || "").trim();
  if (!model) return c;
  const asks = (reqs || []).filter((r) => codeOf(r) === "alt_model" && (!r.part || r.part === "alternator"));
  const user = asks.some(isUserReq);
  // The model "Yêu cầu khác" names IS this alternator (soát #1651): its own check is left alone, and an HSMT check of another
  // model (another item) is "chưa rõ" by "Yêu cầu khác", so the configuration the user asks for is not dropped by it.
  const userHit = user && asks.some((r) => isUserReq(r) && modelNamed(reqTxt(r), model));
  const userItem = (x) => asks.some((q) => isUserReq(q) && norm(q.item) === norm(x.item));
  for (const r of asks) {
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if (!x || x.parts?.length || modelNamed(reqTxt(r), model)) continue;
    if (userHit) {
      if (isUserReq(r) || userItem(x)) continue;
      if (x.status === "not_met" || (x.status === "unclear" && x.altEquiv)) {
        for (const q of asks) x.note = String(x.note || "").split(altEquivText(q, model)).join("").trim();
        delete x.altEquiv;
        x.status = "unclear"; x.altUser = true;
        if (!String(x.note || "").includes(altUserText(r, model))) x.note = [x.note, altUserText(r, model)].filter(Boolean).join(" ");
      }
      continue;
    }
    // "Yêu cầu khác" no longer names this alternator (removed, or another model): the check that rule softened goes back.
    if (x.altUser) {
      for (const q of asks) x.note = String(x.note || "").split(altUserText(q, model)).join("").trim();
      delete x.altUser;
      if (user) x.status = "not_met";
      else { x.altEquiv = true; x.status = "unclear"; x.note = [x.note, altEquivText(r, model)].filter(Boolean).join(" "); }
      continue;
    }
    if (user) {
      if (x.altEquiv && x.status === "unclear") {
        x.status = "not_met"; delete x.altEquiv;
        for (const q of asks) x.note = String(x.note || "").split(altEquivText(q, model)).join("").trim();
      }
      continue;
    }
    if (x.status !== "not_met") continue;
    Object.assign(x, { status: "unclear", altEquiv: true, note: [x.note, altEquivText(r, model)].filter(Boolean).join(" ") });
  }
  return c;
}
// ---------- Bộ điều tốc: nguồn mâu thuẫn cơ ↔ điện tử = chưa rõ (Khoa 13/12/2026, chua-ro-ba-ca ca 2) ----------
// The governor an HSMT asks ("e" điện tử / electronic, "m" cơ khí / mechanical, null: both or neither) and the one a value
// states (the same, null: both, neither). One reading for makerSheetChecks (SHEET_CMP.governor) and govChecks.
export function govWant(req) { const t = String(req || ""), el = /đi[ệe]n\s*t[ửu]|electr/i, me = /c[ơo]\s*kh[íi]|mechan/i; return el.test(t) && !me.test(t) ? "e" : me.test(t) && !el.test(t) ? "m" : null; }
export function govKind(v) { const t = String(v || ""), ve = /electr|\bECU\b|电子|电喷/i, vm = /mechan|机械/i; return ve.test(t) && !vm.test(t) ? "e" : vm.test(t) && !ve.test(t) ? "m" : null; }
const GOV_VI = { e: "điện tử", m: "cơ khí" };
// A governor check "không đạt" (the agent's, or another rule's that is not the maker's sheet) of an engine whose sources (every
// supplier row and sheet naming it: factsOf engine, key "gov") give BOTH kinds: "chưa rõ", naming each source, as the rule of
// sources that disagree does for the compression ratio (comprChecks). Every source of the other kind than the HSMT asks (or one
// kind only): left as it is. A check by the maker's sheet (makerSheetChecks "to-hang"), by version or by parts: left as it is.
export function govChecks(c, reqs, facts = []) {
  for (const r of reqs || []) {
    if (codeOf(r) !== "governor" || (r.part && r.part !== "engine") || !c.engine?.model) continue;
    const want = govWant(r.requirement) || govWant(r.quote);
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if (!want || !x || x.status !== "not_met" || x.rule === "to-hang" || x.version || x.parts?.length) continue;
    const list = (facts || []).filter((f) => f.key === "gov").map((f) => ({ k: govKind(f.value), value: String(f.value).trim(), supplierId: f.supplierId, n: f.n, line: f.line }));
    const kinds = new Set(list.map((f) => f.k).filter(Boolean));
    if (!(kinds.has("e") && kinds.has("m"))) continue;
    const each = list.filter((f) => f.k).map((f) => `${f.value} (${f.supplierId}${f.n != null ? ` [${f.n}]` : ""})`).join("; ");
    Object.assign(x, { status: "unclear", conflict: true, govConflict: list.filter((f) => f.k).map((f) => ({ kind: f.k, supplierId: f.supplierId, n: f.n, line: f.line })),
      note: [x.note, `Code ghi: HSMT yêu cầu điều tốc ${GOV_VI[want]}; các nguồn của động cơ ${c.engine.model} ghi khác nhau (cơ khí ↔ điện tử): ${each}; chưa rõ, cần nhà cung cấp xác nhận bản giao (Khoa 13/12/2026).`].filter(Boolean).join(" ") });
  }
  return c;
}
export function makerSheetChecks(c, reqs, facts = {}, { hsmtCompr = null } = {}) {
  for (const r of reqs) {
    const exact = r.code === "compression" ? comprExactOf(r, hsmtCompr) : null;
    const key = SHEET_KEY[r.code], part = key && PART_OF_CODE(r.code);
    if (!key || (r.byCode && !r.comprAuto) || (r.part && r.part !== part) || !c[part]?.model) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if (x && (x.status !== "unclear" || x.version || x.parts?.length)) continue;
    const list = (facts[part] || []).filter((f) => f.key === key);
    // Two values differ as factConflicts reads them (`disagree`: a class letter, a ratio x:1 by x); an insulation value
    // with more words than the class ("CLASS H, 125 °C rise") by its letter.
    const differ = (a, b) => (r.code === "alt_insulation" ? SHEET_CLASS(a) !== SHEET_CLASS(b) : norm(a) !== norm(b) && disagree(a, b));
    const sheets = list.filter((f) => f.sheet);
    if (!sheets.length || sheets.some((f) => sheets.some((g) => differ(f.value, g.value)))) continue;
    const others = list.filter((f) => !f.sheet && sheets.some((g) => differ(f.value, g.value)));
    if (!others.length) continue;
    // GENBID_SPEC_NORM=1: compression, displacement (litres as written; cc not converted) and the cylinder count from the
    // normalized figure of each sheet; one the layer cannot compare leaves the check as it is.
    const NK = { compression: [(n) => n.num, {}], displacement: [(n) => n.num, { unit: "L" }], cylinders: [(n) => n.count, {}] }[r.code];
    let vals = sheets.map((f) => f.value);
    if (NK && specNormOn(r.code === "displacement" ? "disp" : "other")) {
      const ns = sheets.map((f) => normFig(f, NORM_CTX.get(f), NK[1]));
      if (ns.some((n) => !n.ok || NK[0](n.r) == null)) continue;
      vals = ns.map((n) => String(NK[0](n.r)));
    }
    const v = vals.map((val) => SHEET_CMP[r.code](val, r.requirement || "", exact));
    if (v.some((b) => b == null) || new Set(v).size !== 1) continue;
    // A supplier of this very configuration (its rows' src, or among its suppliers) is one that writes otherwise: what it
    // delivers may be that other build (acepow-fuan offers WP10D320E200 both "Mechanically" and "Electronic"), so the
    // maker's sheet does not decide (điều phối 2026-11-11). Kept "unclear", with why.
    const own = new Set([...["engine", "alternator", "genset"].map((p) => c[p]?.src?.kind === "catalog" ? c[p].src.supplierId : null), ...(c.suppliers || []).map((s) => s.supplierId)].filter(Boolean));
    const mine = [...new Set(others.map((g) => g.supplierId).filter((id) => own.has(id)))];
    if (mine.length) {
      const why = `Code ghi: tờ thông số hãng (${sheets[0].supplierId} [${sheets[0].n}]) ghi khác nguồn của chính nhà cung cấp ${mine.join(", ")} trong cấu hình; nhà cung cấp có thể giao bản khác nên chưa theo tờ hãng, cần xác nhận.`;
      if (x) { x.makerBlocked = mine; if (!String(x.note || "").includes(why)) x.note = [x.note, why].filter(Boolean).join(" "); }
      continue;
    }
    const f = sheets[0], ids = [...new Set(others.map((g) => g.supplierId))];
    putCheck(c, x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: f.value, sourceQuote: f.line, factSrc: { supplierId: f.supplierId, n: f.n, line: f.line },
      part, level: r.level === "option" ? "option" : "core", status: v[0] ? "met" : "not_met", byCode: true, rule: "to-hang", makerOver: ids,
      note: `Code ghi: các nguồn ghi khác nhau; theo tờ thông số hãng (${f.supplierId} [${f.n}]); trang nhà lắp ráp ${ids.join(", ")} ghi khác.${exact != null ? ` ${COMPR_EXACT_NOTE(exact)}` : ""}` });
    if (x) delete x.conflict;
  }
  return c;
}
// ---------- Tỉ số nén ghi trơ = số chính xác, ở bước chấm (Khoa 20/11/2026) ----------
// The figure x of a compression value ("16.0:1", "16,5 : 1", "17", "14 : 01"), else null (two figures, words).
export function comprFig(v) {
  // The "1" of each ":1" dropped, the value must hold one figure only ("18.2–18.3:1", "16.5 / 17" are not one ratio).
  // NFKC first: the full-width colon "：" (U+FF1A, "17.3：1", "13 ： 1") and full-width digits read as ":" and ASCII digits.
  const s = String(v ?? "").normalize("NFKC").replace(/(\d),(\d)/g, "$1.$2").replace(/(\d)\s*:\s*0?1(?![\d.])/g, "$1 ");
  const n = [...new Set((s.match(/\d+(?:\.\d+)?/g) || []).map(Number))];
  return n.length === 1 && n[0] >= 5 && n[0] <= 30 ? n[0] : null;
}
// Số chữ số lẻ nguồn VIẾT cho số comprFig đọc ("17.0:1" → 1, "17 : 1" → 0, "16,85" → 2); null khi comprFig null. Cho STD.comprFit:
// "17.0" không phải số nguyên nên ≥ 17,3 là không thoả, "17" thì chưa rõ (doc-nen-xuat-xu 13/12/2026).
export function comprDecs(v) {
  if (comprFig(v) == null) return null;
  const s = String(v ?? "").normalize("NFKC").replace(/(\d),(\d)/g, "$1.$2").replace(/(\d)\s*:\s*0?1(?![\d.])/g, "$1 ");
  return Math.max(...(s.match(/\d+(?:\.\d+)?/g) || []).map((x) => (x.includes(".") ? x.split(".")[1].length : 0)));
}
// The same figure, or one only rounded otherwise (14 / 14.0; 14 / 14.1 by roundCompat: the longer one rounds to the other
// and is within 1%). 13.6, 13.9 or 14.5 against 14 differ.
export const sameCompr = (a, b) => a === b || roundCompat(a, b);
const COMPR_EXACT_NOTE = (x) => `HSMT ghi tỉ số nén ${figVi(x)}:1 không kèm ≥ / ≤ / khoảng nên là số chính xác (Khoa 20/11/2026).`;
// The exact ratio a compression requirement asks: its requirement and quote give one figure bare (no ≥ / ≤ / tối thiểu /
// tối đa / khoảng / ± / "hoặc tốt hơn" / "nêu cụ thể") AND the code's own reading of the HSMT (comprOf: every line that
// gives it gives it bare, one figure) gives that same figure. Else null: the rule of a bare design figure stays (unclear).
export function comprExactOf(r, hsmtCompr) {
  if (!r || r.code !== "compression" || !hsmtCompr?.comprExact || hsmtCompr.compr == null) return null;
  const t = `${r.requirement || ""} ${rowNoOff(r.quote || "")}`;
  if (/[≥≤<>±~]|t[ốo]i\s*(thi[ểe]u|đa)|kho[ảa]ng|ho[ặa]c|tr[ởo]\s*l[êe]n|n[êe]u|ghi\s*r[õo]|tham\s*kh[ảa]o|t[ươ]+ng\s*(đ[ươ]+ng|t[ựu])|\bmin|\bmax/i.test(t)) return null;
  const xs = [r.requirement, rowNoOff(r.quote || "").replace(COMPR_LABEL, " ")].map((s) => comprFig(String(s || "").replace(/^[^\d]*/, ""))).filter((x) => x != null);
  return xs.length && xs.every((x) => sameCompr(x, hsmtCompr.compr)) ? hsmtCompr.compr : null;
}
// A configuration whose engine's every source gives a ratio other than the exact one → not met. Only a check "unclear"
// (or none) of a configuration with a catalog engine changes (a check met / not met by the agent or byCode stays). The
// sources: the engine model's facts (every supplier row and maker sheet naming it). Left as it is (unclear) when no
// source gives the ratio, when one gives a value the code cannot read, when the sources disagree among themselves
// (values not all one figure up to rounding: never the majority; exactly one maker sheet is makerSheetChecks'), or when
// the value is the HSMT's (up to rounding).
// The compression facts of an engine when they prove it is not the exact ratio, else null. One rule for the choice of
// candidates and for the check.
// Danh sách tường minh, không phải luật: tờ Koten KB700D5 (sources/koten-power/1028.md) ghi cùng một động cơ là
// "Baudouin 6M33G825/5" và "6M33G8D3/5", tỉ số nén 15.0:1; kaihua ghi "6M33G8D3/5 (6M33G825/5)".
export const COMPR_SAME = new Map([["6M33G8D3/5", "6M33G825/5"], ["6M33G8D3/5(6M33G825/5)", "6M33G825/5"]]);
// Nước NCC ghi ngay trước mã động cơ. Chỉ hai tiền tố có thật trong suppliers/cn (kaihua n122, soát mọi mã 21/11/2026).
// "(UK/EP)", "(USA/EU)", đuôi "EU" không đọc: không chắc là nơi sản xuất (EU có thể là tiêu chuẩn khí thải). SME = nhà máy
// Mitsubishi ở Thượng Hải (CN_PLANT của catalog).
const PLACE_MARKS = [[/^india\s+(?=\S)/i, "IN"], [/^uk\s+(?=\S)/i, "GB"], [/\s*\(\s*india\s*\)$/i, "IN"], [/\s*\(\s*uk\s*\)$/i, "GB"], [/\s+SME$/, "CN"], [/\s+made\s*in\s*india$/i, "IN"]];
export const placeInModel = (cell) => { const s = String(cell || "").trim(); return PLACE_MARKS.find(([re]) => re.test(s))?.[1] || null; };
const placeCode = (cell) => PLACE_MARKS.reduce((s, [re]) => s.replace(re, ""), String(cell || "").trim());
// Nơi ghi trong ô động cơ của một dòng: ô "<nước> <mã>" / "<mã>(nước)" mà mã đúng là động cơ của bản ghi (khoá riêng hay đã gộp).
export function placeInRow(e, u) {
  const code = CAT.keyOf(placeCode(e?.model));
  // Bảng nhãn không có `line`: đọc dòng nhãn động cơ ("| Engine Model | S16R2-PTAW-C SME", superwatt).
  const lines = u?.line ? [u.line] : (u?.lines?.rows || []).filter((l) => /engine\s*(model|make|brand)/i.test(l));
  const cells = lines.flatMap((l) => CAT.cellsOf(l)).map((c) => String(c).trim());
  for (const c of cells) {
    const at = placeInModel(c);
    if (at && CAT.keyOf(placeCode(c)) === code && (at !== "CN" || /mitsubishi/i.test(e?.make || ""))) return at;
  }
  // Chữ India cạnh tên hãng của chính động cơ ("Perkins India", "Cummins (India)", fdk-energy): cách đọc của catalog, chỉ ở dòng này.
  const m = CAT.madeIn("engine", String(e?.make || "").split(" / ").filter(Boolean), [lines.join(" \n ")], e?.model);
  if (m.at === "IN" && /india|印度/i.test(m.why || "")) return "IN";
  // Ô riêng "INDIA", danh sách tường minh: baifa có cột "ENGINE MANUFACTURER / COUNTRY"; sanq ghi ngay sau ô động cơ.
  // "UK/INDIA" không phải một nơi: xem placesInRow.
  const isIndia = (c) => /^india$/i.test(c || "");
  if (u?.supplierId === "baifa-power" && u?.line && cells.some(isIndia)) return "IN";
  if (u?.supplierId === "sanq-power" && u?.line && cells.some((c, i) => CAT.keyOf(c) === code && isIndia(cells[i + 1]))) return "IN";
  // Bảng nhãn ghi nhà sản xuất của chính hãng động cơ: "Manufacturer | PERKINS ENGINE COMPANY LIMITED (India Factory)" (shanhua).
  if (!u?.line) {
    const makes = String(e?.make || "").split(" / ").filter(Boolean).map((x) => x.toLowerCase());
    const maker = (u?.lines?.rows || []).filter((l) => /manufacturer|制造商/i.test(l)).flatMap((l) => CAT.cellsOf(l)).map((c) => String(c));
    if (maker.some((c) => /\bindia\s+factory\b/i.test(c) && makes.some((x) => c.toLowerCase().includes(x)))) return "IN";
  }
  return null;
}
// Nhà máy Trung Quốc NCC tự ghi ở chính dòng cho động cơ hãng ngoài (Khoa 22/11/2026): tên nhà máy, "hãng + China", "mã + China",
// hoặc cột xuất xứ động cơ theo danh sách tường minh. Baudouin / Weichai không đọc (Baudouin vẫn tính G7). "UK/ CCEC" là hai nơi: không đọc.
const CN_PLANTS = [[/cummins/i, /\b(?:ccec|dcec|xcec)\b|(?:chongqing|dongfeng|xi'?an)\s*cummins|重庆康明斯|东风康明斯|西安康明斯/i], [/perkins/i, /perkins\s*wuxi|wuxi\s*perkins|无锡帕金斯/i], [/\bmtu\b/i, /mtu\s*yuchai|yuchai\s*mtu|玉柴\s*mtu/i]];
const CN_FOREIGN = /cummins|perkins|volvo|\bmtu\b|mitsubishi|doosan|hyundai|daewoo|deutz|kubota|yanmar|isuzu|iveco|\bfpt\b|deere|\bman\b|scania|caterpillar|\bcat\b|kohler|sdmo|liebherr/i;
const CN_MAKE_ZH = { cummins: "康明斯", perkins: "帕金斯", volvo: "沃尔沃", mitsubishi: "三菱", doosan: "斗山", deutz: "道依茨" };
const CN_WORD = /\bchina\b|\bprc\b|中国|国产/i, CN_EMISSION = /china\s*(?:stage|tier|[ivx]+\b|\d)|国\s*[二三四五六ivx]/gi;
const CN_TWO = /\b(?:uk|usa?|japan|germany|italy|korea|france|sweden|eu|india)\s*[/&,]\s*(?:china|ccec|dcec|xcec)\b|\b(?:china|ccec|dcec|xcec)\s*[/&,]\s*(?:uk|usa?|japan|germany|italy|korea|france|sweden|eu|india)\b/i;
// baifa n101: hai bảng con ghi tiêu đề vỡ chữ "ENGINE MANUF ACTURER / COUNTRY" (lớp chữ PDF).
const ENGINE_ORIGIN_COL = { "baifa-power": [/engine manuf\s*acturer\s*\/\s*country/i, "last"], comappower: [/engine origin/i, "after"], "suneco-linyi": [/engine origin/i, "after"], "yanan-power": [/engine origin/i, "after"] };
// Ô nhà máy TQ theo NCC + dạng chữ (danh sách tường minh, không mở rộng sang tên thành phố khác): [hãng, chữ của ô, vị trí so với ô động cơ, tiêu đề cột].
// sanq không xét tiêu đề: ba bảng cùng bố cục, một bảng ghi "C/O of engine", một bảng thiếu tên cột, một bảng ghi nhầm "Fuel Consumption"; cột đó ở cả ba chỉ có Wuxi, UK/INDIA, USA, UK.
const CN_MITSU = [/mitsubishi/i, /^上海菱重$/, -1, /柴油机品牌/];
const CN_CELLS = { "sanq-power": [/perkins/i, /^wuxi$/i, 2, null], "fdk-energy": [/mitsubishi/i, /^mitsubishi\s*\(sme shanghai\)$/i, 1, /engine original/i], "bdadl-shanghai": CN_MITSU, "fukangsi-yangzhou": CN_MITSU, "pengpai-yangzhou": CN_MITSU, "simpson-power": [/mitsubishi/i, /^sme$/i, -1, /发动机品牌/] };
function chinaListedCell(e, u, code) {
  const r = CN_CELLS[u?.supplierId];
  if (!r || !u.line || code.length < 3 || !r[0].test(String(e?.make || "")) || (r[3] && !(u.header || []).some((h) => r[3].test(h)))) return null;
  const cells = CAT.cellsOf(u.line).map((c) => String(c).trim()), at = cells.findIndex((c) => r[1].test(c));
  return at >= 0 && CAT.keyOf(cells[at - r[2]] || "").includes(code) ? { at: "CN", cell: cells[at], form: "listed" } : null;
}
// Bảng nhãn ghi nhà máy SME của động cơ Mitsubishi: "| Engine Make | SME", "| Engine Manufacturer | SME Shanghai", "Manufacturer： SME",
// "| Brand | SME"; superwatt "| Engine Model | S16R2-PTAW-C SME". Danh sách NCC tường minh; bảng phải có mã của chính động cơ.
const CN_SME_LABEL = new Set(["fdk-energy", "westinpower", "aosif", "superwatt-swt"]);
const SME_LABEL = /^\|?\s*(?:engine\s*make|engine\s*manufacturer|manufacturer|brand)\s*[|:：]\s*(sme(?:\s*shanghai)?)\s*\|?\s*$/i;
function chinaSmeLabel(e, u, code) {
  if (u?.line || !CN_SME_LABEL.has(u?.supplierId) || code.length < 3 || !/mitsubishi/i.test(String(e?.make || ""))) return null;
  const rows = u.lines?.rows || [];
  if (!rows.some((l) => CAT.keyOf(l).includes(code))) return null;
  for (const l of rows) {
    const m = String(l).trim().match(SME_LABEL);
    if (m) return { at: "CN", cell: m[1], form: "label" };
    const own = u.supplierId === "superwatt-swt" && String(l).trim().match(/^\|?\s*engine\s*model\s*[|:：]\s*(\S+)\s+sme\s*\|?\s*$/i);
    if (own && CAT.keyOf(own[1]) === code) return { at: "CN", cell: `${own[1]} SME`, form: "label" };
  }
  return null;
}
export function chinaPlantInRow(e, u) {
  const make = String(e?.make || "");
  if ((make && !CN_FOREIGN.test(make)) || /baudouin|weichai|博杜安|潍柴/i.test(make)) return null;
  const code = CAT.keyOf(placeCode(e?.model)), names = make.split(" / ").filter(Boolean).flatMap((m) => [m.toLowerCase(), CN_MAKE_ZH[m.toLowerCase()]].filter(Boolean));
  // Bảng nhãn: dòng nói về động cơ ("| ENGINE | CCEC Cummins") hoặc có mã của động cơ ("| Model | CCEC | KTA19-G4").
  // Ô "Engine-DCEC Cummins" (longkai) là tên họ của mẫu trang, ghi cả trên KTA38 / QSK19 mà NCC khác ghi CCEC: không đọc.
  const lines = u?.line ? [u.line] : (u?.lines?.rows || []).filter((l) => /\bengine\b|manufacturer|制造商/i.test(l) || (code.length >= 3 && CAT.keyOf(l).includes(code)));
  // Dòng chưa rõ hãng (mâu thuẫn nguồn): chỉ tên nhà máy tự nói hãng mới đọc.
  const plants = CN_PLANTS.filter(([m]) => !make || m.test(make)).map(([, p]) => p);
  for (const l of lines) for (const raw of CAT.cellsOf(l)) {
    const cell = String(raw).trim(), c = cell.replace(CN_EMISSION, " ");
    if (/baudouin|博杜安/i.test(c) || CN_TWO.test(c) || (!u?.line && /^engine\s*[-–]/i.test(cell))) continue;
    if (plants.some((p) => p.test(c))) return { at: "CN", cell, form: "plant" };
    if (!make || !CN_WORD.test(c)) continue;
    if (code.length >= 3 && CAT.keyOf(c).includes(code)) return { at: "CN", cell, form: "code" };
    if (names.some((n) => c.toLowerCase().includes(n))) return { at: "CN", cell, form: "make" };
  }
  const listed = chinaListedCell(e, u, code) || chinaSmeLabel(e, u, code);
  if (listed) return listed;
  const col = ENGINE_ORIGIN_COL[u?.supplierId];
  if (make && col && u?.line && (u.header || []).some((h) => col[0].test(h))) {
    const cells = CAT.cellsOf(u.line).map((c) => String(c).trim()), at = col[1] === "last" ? cells.length - 1 : cells.findIndex((c) => CAT.keyOf(c) === code) + 1;
    if (at > 0 && /^(china|prc|中国)$/i.test(cells[at] || "")) return { at: "CN", cell: cells[at], form: "column" };
  }
  return null;
}
// sanq có cột "C/O of engine" ghi "UK/INDIA" (thường sau ô đầu phát): hai nơi có thể, không biết nơi nào.
// comappower, suneco-linyi, yanan-power có cột "Engine origin" ghi "JAPAN OR CHINA" ngay sau ô động cơ (Mitsubishi): cũng là hai nơi.
export function placesInRow(e, u) {
  if (!u?.line) return null;
  const code = CAT.keyOf(placeCode(e?.model)), cells = CAT.cellsOf(u.line).map((c) => String(c).trim());
  if (u.supplierId === "sanq-power") return cells.some((c) => CAT.keyOf(c) === code) && cells.some((c) => /^uk\s*\/\s*india$/i.test(c)) ? ["GB", "IN"] : null;
  if (ENGINE_ORIGIN_COL[u.supplierId]?.[1] === "after" && (u.header || []).some((h) => /engine origin/i.test(h))) {
    const at = cells.findIndex((c) => CAT.keyOf(c) === code);
    if (at >= 0 && /^japan\s+or\s+china$/i.test(cells[at + 1] || "")) return ["JP", "CN"];
  }
  return null;
}
export function comprOff(facts, exact) {
  const list = (facts || []).filter((f) => f.key === "compr");
  if (!list.length) return null;
  // Luật ở web/spec-std.js comprOffOf (bản duy nhất, cùng cho đường bản chuẩn của candidates).
  return STD.comprOffOf(list.map((f) => comprFig(f.value)), exact) ? list : null;
}
// Tỉ số nén theo MỌI dạng yêu cầu (Khoa 13/12/2026: "Lúc gợi ý cấu hình, nếu không thỏa yêu cầu tỉ số nén phải đánh là không đạt"):
// `comprReq` = yêu cầu code tự đọc của lượt (comprReqOfRun; số trơ, ≥, >, ≤, <, khoảng, ±). Nguồn = mọi fact `compr` của động cơ
// (dòng NCC + tờ hãng); động cơ không có fact nào (cấu hình internet) thì số `offered` của check agent khi câu trích nguồn ghi số đó.
// Phán (STD.comprVerdictOf, bản duy nhất ở web/spec-std.js): MỌI số ngoài yêu cầu → not_met (mức core), kể cả khi agent ghi met /
// unclear; có số thoả và số không (hoặc số không đọc được) → unclear, nêu đủ các số; không nguồn nào ghi → unclear khi chưa có check,
// check của agent giữ nguyên (không đoán); mọi số thoả → met CHỈ khi chưa có check (yêu cầu code tự thêm) hoặc check là của chính luật
// này ở lượt trước. Check tờ hãng (makerSheetChecks "to-hang"), check của luật khác của code, check theo biến thể / bộ phận: giữ.
// Không có `comprReq` (không đọc được, gói nhiều cỡ mà dòng không gắn được cỡ): cách cũ (chỉ số trơ, comprExactOf).
export function comprChecks(c, reqs, facts = [], { hsmtCompr = null, comprReq = null } = {}) {
  if (!comprReq) return comprChecksExact(c, reqs, facts, { hsmtCompr });
  const want = comprReqText(comprReq), exactNote = comprReq.kind === "exact" ? ` ${COMPR_EXACT_NOTE(comprReq.x)}` : "";
  for (const r of reqs) {
    if (r.code !== "compression" || (r.byCode && !r.comprAuto) || (r.part && r.part !== "engine") || !c.engine?.model) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    const ours = x?.byCode && x.rule === "ti-so-nen";
    if (x && !ours && (x.byCode || x.version || x.parts?.length)) continue;
    let list = (facts || []).filter((f) => f.key === "compr").map((f) => ({ x: comprFig(f.value), value: String(f.value).trim(), supplierId: f.supplierId, n: f.n, line: f.line, sheet: !!f.sheet }));
    if (!list.length && x && !ours) {
      const v = comprFig(x.offered), q = String(x.sourceQuote || "");
      if (v != null && q && comprFig(q.replace(COMPR_LABEL, " ")) === v) list = [{ x: v, value: String(x.offered).trim(), supplierId: "", n: null, line: q, check: true }];
    }
    // Số chữ số lẻ như nguồn viết ("17.0:1" không phải số nguyên: comprFit chỉ coi số ghi nguyên là có thể vắt ngưỡng thập phân).
    const verdict = STD.comprVerdictOf(list.map((g) => g.x), comprReq, list.map((g) => comprDecs(g.value)));
    const by = (g) => (g.check ? "câu trích nguồn của check" : `${g.supplierId}${g.sheet ? " (tờ hãng)" : ""}`);
    const each = list.map((g) => `${g.value} (${by(g)})`).join("; "), f = list[0];
    const base = { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", part: "engine", level: r.level === "option" ? "option" : "core", byCode: true, rule: "ti-so-nen", comprReq: want };
    const src = f && !f.check ? { sourceQuote: f.line, factSrc: { supplierId: f.supplierId, n: f.n, line: f.line } } : f ? { sourceQuote: f.line } : {};
    // Lũy đẳng: check của chính luật này ở lượt trước giữ `was` của nó (putCheck ghi `was` cho check có sẵn).
    const was = ours ? x.was : undefined;
    const put = (c0, x0, check) => { putCheck(c0, x0, check); if (ours) { if (was === undefined) delete x0.was; else x0.was = was; } };
    if (verdict === "not_met") {
      put(c, x, { ...base, ...src, offered: [...new Set(list.map((g) => g.value))].join(" / "), status: "not_met",
        note: `Code ghi: HSMT yêu cầu tỉ số nén ${want}; mọi nguồn của động cơ ${c.engine.model} ghi số ngoài yêu cầu: ${each} (Khoa 13/12/2026).${exactNote}` });
    } else if (verdict === "unclear" || (verdict === "none" && (!x || ours))) {
      put(c, x, { ...base, ...src, offered: list.length ? [...new Set(list.map((g) => g.value))].join(" / ") : "", status: "unclear",
        note: verdict === "none" ? `Code ghi: HSMT yêu cầu tỉ số nén ${want}; không nguồn nào của động cơ ${c.engine.model} ghi tỉ số nén, cần xác nhận.`
          : `Code ghi: HSMT yêu cầu tỉ số nén ${want}; các nguồn của động cơ ${c.engine.model} ghi: ${each}; có nguồn thoả, có nguồn không (hoặc không đọc được số), cần xác nhận.` });
    } else if (verdict === "met" && (!x || ours)) {
      put(c, x, { ...base, ...src, offered: [...new Set(list.map((g) => g.value))].join(" / "), status: "met",
        note: `Code ghi: HSMT yêu cầu tỉ số nén ${want}; mọi nguồn của động cơ ${c.engine.model} ghi ${each}: thoả.` });
    }
    if (x) delete x.conflict;
  }
  return c;
}
function comprChecksExact(c, reqs, facts = [], { hsmtCompr = null } = {}) {
  for (const r of reqs) {
    const exact = comprExactOf(r, hsmtCompr);
    if (exact == null || r.byCode || (r.part && r.part !== "engine") || !c.engine?.model) continue;
    const x = (c.checks || []).find((y) => norm(y.item) === norm(r.item));
    if (x && (x.status !== "unclear" || x.byCode || x.version || x.parts?.length)) continue;
    const list = comprOff(facts, exact);
    if (!list) continue;
    const f = list[0], shown = [...new Set(list.map((g) => String(g.value).trim()))].join(" / ");
    putCheck(c, x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: shown, sourceQuote: f.line, factSrc: { supplierId: f.supplierId, n: f.n, line: f.line },
      part: "engine", level: r.level === "option" ? "option" : "core", status: "not_met", byCode: true, rule: "ti-so-nen",
      note: `Code ghi: ${COMPR_EXACT_NOTE(exact)} Mọi nguồn của động cơ ${c.engine.model} ghi ${shown} (${[...new Set(list.map((g) => g.supplierId))].join(", ")}).` });
    if (x) delete x.conflict;
  }
  return c;
}
// ---------- Quy tắc Khoa duyệt 2026-11-11 ("ok, em làm 4 ý trên đi", qua điều phối) ----------
// (3) Kê khai: an HSMT requirement that only asks the bidder to state a point ("nêu cụ thể", "ghi rõ"...) with no threshold
//     (no sign, no figure) is answered by the supplier's papers: "cần chứng từ" (confirm, document). Not for the iso8528
//     class, the load step, the make / brand sync, nor an origin in a package filtered to G7 / G20 (rule 4).
// (1) Kích thước / khối lượng / độ ồn / nhiệt độ môi trường: when the configuration's own genset row gives no figure of
//     it, "xác nhận khi đặt hàng" (confirm, order): the canopy and the radiator are the assembler's choice. When the row
//     gives one: met when it meets the HSMT's limit, not met when it exceeds it, else (two builds on the row, another
//     distance, a ± band) unchanged. An HSMT figure with no ≤ / ≥ (copied from one model) is confirmed, with a note.
// (2) Quá tải 10%: met only when the row's header names its Prime (PRP) column and the HSMT asks no more than 10% for
//     1 hour in 12 (ISO 8528-1 defines the prime rating with that overload); anything else "xác nhận khi đặt hàng".
//     Not an overload the HSMT asks of the standby rating (clarifyOf asks the investor about it).
// A check met / not met (verified), a conflict of sources, or a configuration with no row of its own is left as it is.
const DECL = /n[êe]u\s*(r[õo]|c[ụu]\s*th[ểe])|ghi\s*r[õo]|k[êe]\s*khai|(nh[àa]\s*th[ầa]u|NCC)\s*(t[ựu]\s*)?(ghi|n[êe]u|đi[ềe]n)/i;
const DECL_SKIP = new Set(["iso8528_class", "load_step", "genset_make", "brand_sync", "power_prime", "power_standby"]);
const declOf = (r) => {
  const q = rowNoOff(r.quote || "").replace(/\((kg|mm|m|dB\s*\(?A\)?|°C|kW|kVA|L|lít)\)/gi, ""), t = `${r.requirement || ""} ${q}`;
  return DECL.test(t) && !/[≥≤<>±]|\d/.test(t.replace(DECL, "").replace(/\b(LxWxH|DxRxC|L\s*x\s*W\s*x\s*H|D\s*x\s*R\s*x\s*C)\b/gi, ""));
};
const SITE_CODES = { dimensions: "dims", weight: "weight", noise: "noise", ambient: null };
const RULE_NOTE = {
  order: "Code ghi: nguồn của cấu hình không ghi số này; kích thước, khối lượng, độ ồn, nhiệt độ làm việc phụ thuộc vỏ cách âm / két nước do nhà lắp ráp chọn khi đặt hàng (Khoa 11/11).",
  decl: "Code ghi: HSMT chỉ yêu cầu kê khai, không nêu ngưỡng; nhà cung cấp kê khai kèm chứng từ (Khoa 11/11).",
  prp: "Căn cứ ISO 8528-1: định mức Prime (PRP) cho phép quá tải 10% trong 1 giờ mỗi 12 giờ vận hành.",
  startCool: "Code ghi: nguồn của cấu hình không ghi điểm này; ắc quy, bộ sạc, két nước và quạt do nhà lắp ráp chọn theo đơn hàng (Khoa 11/11).",
  startCoolWhy: "ắc quy, bộ sạc, két nước, quạt chọn theo đơn hàng",
};
// (A, cfg-r4, Khoa 11/11) Khởi động / làm mát: the starting system (12 / 24 V DC starter, battery, charger) and the cooling
// (radiator, fan, water cooled) are chosen by the assembler for the order: a check "unclear" whose sources do not state
// it is "xác nhận khi đặt hàng". The row's figure key (web/catalog.js SPECS) and the words that state it on the row.
const START_COOL = {
  starting: ["start", /start|kh[ởo]i\s*đ[ộo]ng|đ[ềe]\s*(đi[ệe]n|\d)|ắc\s*quy|battery|charger|b[ộo]\s*s[ạa]c|启动|起动|蓄电池|\b(12|24)\s*V\s*(DC|D\.C)|\bDC\s*(12|24)\s*V/i],
  cooling: ["cooling", /cool|radiator|l[àa]m\s*m[áa]t|k[ée]t\s*n[ưư][ớo]c|qu[ạa]t|\bfan\b|冷却|水冷|风冷|水箱|散热/i],
};
// What an agent writes when its source says nothing: "Nguồn không ghi", "Chưa rõ", "Không có nguồn ghi", "" …
const NOT_STATED = /^$|^(ngu[ồo]n\s*)?(kh[ôo]ng|ch[ưu]a)\s*(c[óo]\s*(ngu[ồo]n\s*)?)?ghi[.\s]*$|^(ch[ưu]a|kh[ôo]ng)\s*r[õo][.\s]*$/i;
const AMBIENT_ROW = /ambient|nhi[ệe]t\s*đ[ộo]\s*m[ôo]i|°C|℃|环境/i;
const PRP_HEAD = /prime|\bPRP\b|主用|常用/i;
const ceilOf = (t) => /≤|<=|<|t[ốo]i\s*đa|kh[ôo]ng\s*(l[ớo]n|v[ưượ]t|qu[áa])|max/i.test(t);
const floorOf = (t) => /≥|>=|>|t[ốo]i\s*thi[ểe]u|kh[ôo]ng\s*(nh[ỏo]|th[ấa]p)|min|đ[ếe]n\s*\d/i.test(t);
const mmOf = (t) => { const n = numbersIn(String(t).replace(/(\d)\.(\d{3})\b/g, "$1$2")); return n.length >= 3 ? n.slice(0, 3).map((v) => (v < 20 ? v * 1000 : v)) : null; };
// Máy trần / máy có vỏ giảm thanh (vo-giam-thanh PR 3, Khoa duyệt 12/12/2026): the build the HSMT asks, from the requirement itself
// and the HSMT's "Vỏ cách âm" (canopy) / "Loại tổ máy" (genset_type) requirements. The canopy: "vỏ" + cách âm / giảm âm / giảm thanh /
// chống ồn, canopy, soundproof, silent type ("giảm âm" alone is also the exhaust silencer: not read). Open: máy trần, loại / kiểu trần,
// khung trần, open type / frame / skid. A text that says it is not asked or optional ("không yêu cầu", "tùy chọn") is not read. Both
// builds, or none: null (the rule keeps what it did before).
// Whole words only (soát #1520: "máy trang bị" was read as "máy tran"): `\b` of JS does not know Vietnamese letters with marks, so the
// boundary is "no letter / digit" before and after (`u` flag, \p{L} \p{N}).
const ASK_ENCLOSED = /(?<![\p{L}\p{N}])(?:v[ỏo]\s*(?:m[áa]y\s*)?(?:c[áa]ch\s*[âa]m|gi[ảa]m\s*[âa]m|gi[ảa]m\s*thanh|ch[ốo]ng\s*[ồo]n)|canopy|sound\s*-?\s*proof|sound\s*attenuated|silent\s*type|super\s*silent)(?![\p{L}\p{N}])/iu;
const ASK_OPEN = /(?<![\p{L}\p{N}])(?:m[áa]y\s*tr[ầa]n|(?:lo[ạa]i|ki[ểe]u)\s*tr[ầa]n|khung\s*tr[ầa]n|open\s*(?:type|frame|skid))(?![\p{L}\p{N}])/iu;
const ASK_NOT = /kh[ôo]ng\s*(?:y[êe]u\s*c[ầa]u|c[ầa]n|c[óo]|bao\s*g[ồo]m|k[èe]m|b[ắa]t\s*bu[ộo]c)|t[ùu]y\s*ch[ọo]n|\boption/i;
export const BUILD_VI = { open: "máy trần", enclosed: "máy có vỏ giảm thanh" };
export function buildAsked(reqs, r) {
  const texts = [r, ...(reqs || []).filter((q) => q !== r && (q.code === "canopy" || q.code === "genset_type"))].map((q) => `${q?.requirement || ""} ${q?.quote || ""}`).filter((t) => !ASK_NOT.test(t));
  const got = new Set();
  for (const t of texts) { if (ASK_ENCLOSED.test(t)) got.add("enclosed"); if (ASK_OPEN.test(t)) got.add("open"); }
  return got.size === 1 ? [...got][0] : null;
}
// The figures of one key on a genset row with their build: `specs` (a value catalog.js tagged with its build in `encSpecs`, `same`,
// takes it) and the values `encSpecs` adds (the other build, a cell the first reading did not keep), each normalized with its build.
export function rowBuilds(row, key, unit) {
  const enc = row?.encSpecs || [], ctx = useNormCtx(row);
  const tagged = (s) => enc.find((x) => x.same && x.key === s.key && x.label === s.label && x.value === s.value)?.build;
  const list = [...(row?.specs || []).filter((s) => s.key === key).map((s) => (tagged(s) ? { ...s, build: tagged(s) } : s)), ...enc.filter((x) => !x.same && x.key === key).map(({ same, ...x }) => x)];
  return list.map((s) => { const n = normFig(s, ctx, { unit }); return { s, n, build: n.r?.cond?.enclosure || null }; });
}
export function khoaRules(c, reqs, row, { origin } = {}) {
  // A confirm keeps what the check already offered and quoted (điều phối 2026-11-11: "3550 kg" of the agent was wiped).
  const set = (r, x, status, extra) => putCheck(c, x, { item: r.item, requirement: r.requirement || "", hsmtQuote: r.quote || "", offered: x?.offered || "", ...(x?.sourceQuote ? { sourceQuote: x.sourceQuote } : {}), part: r.part || "genset", level: r.level === "option" ? "option" : "core", status, byCode: true, ...extra });
  for (const r of reqs) {
    if (r.byCode) continue;
    const o = openCheck(c, r);
    if (!o) continue;
    const code = r.code || OTHER_CODE, req = r.requirement || "", t = `${req} ${r.quote || ""}`;
    // (3) kê khai
    if (!DECL_SKIP.has(code) && !(ORIGINS.has(code) && GROUP_ORIGIN.has(origin)) && declOf(r)) {
      set(r, o.x, "confirm", { confirm: "document", rule: "ke-khai", why: "HSMT yêu cầu kê khai", note: RULE_NOTE.decl });
      continue;
    }
    if (!row) continue;
    const head = [...(row.header || []), row.title || ""].join(" "), all = `${head} ${row.line || ""}`;
    // (A, cfg-r4) khởi động / làm mát
    if (code in START_COOL) {
      const [key, words] = START_COOL[code];
      // The source states it: the row (a figure of its own, or a word of it on the row, its header or the table title),
      // or the check already offers something (a quote, a figure, or words other than "the source does not say").
      const rowSays = (row.specs || []).some((s) => s.key === key) || words.test(all);
      const agentSays = !!o.x?.sourceQuote || /\d/.test(String(o.x?.offered || "")) || !NOT_STATED.test(String(o.x?.offered || "").trim());
      // A cooling requirement with the site temperature ("két nước 50 °C"): that part is the ambient rule's. Another
      // requirement asks it: there it is decided. None does: the row giving a temperature keeps this one as it is
      // (the ambient rule does not compare it), none given is confirmed with the radiator, as the ambient rule would.
      const temp = code === "cooling" && /°\s*C|℃|nhi[ệe]t\s*đ[ộo]|ambient/i.test(t);
      const ownTemp = temp && !reqs.some((q) => q !== r && q.code === "ambient");
      if (rowSays || agentSays || (ownTemp && AMBIENT_ROW.test(all))) continue;
      set(r, o.x, "confirm", { confirm: "order", rule: "khoi-dong-lam-mat", why: RULE_NOTE.startCoolWhy,
        note: `${RULE_NOTE.startCool}${temp ? (ownTemp ? " Nhiệt độ môi trường HSMT nêu cũng không có trên dòng tổ máy: xác nhận cùng két nước khi đặt hàng." : " Phần nhiệt độ môi trường xét ở mục nhiệt độ môi trường.") : ""}` });
      continue;
    }
    // (2) quá tải
    if (code === "overload") {
      if (/standby|d[ựu]\s*ph[òo]ng|\bESP\b/i.test(t)) continue;
      const pct = /\b110\s*%/.test(t) ? 10 : Number((t.match(/\b(\d{1,2})\s*%/) || [])[1]) || null;
      const dur = Number((t.match(/(\d{1,2})\s*(gi[ờo]|h\b|hour)/i) || [])[1]) || null;
      const per = Number((t.match(/m[ỗo]i\s*(?:chu\s*k[ỳy]\s*)?(\d{1,2})\s*(gi[ờo]|h\b)|(?:every|per|in)\s*(\d{1,2})\s*(h|hours?)\b/i) || []).slice(1).find((v) => /^\d+$/.test(v || ""))) || null;
      // Continuous (COP) allows no overload (ISO 8528-1): only a column the header names Prime / PRP (điều phối 2026-11-11).
      const prime = ratedRowPower(row, "prime"), prpHead = [...(row.header || []), row.title || ""].find((l) => PRP_HEAD.test(l)), cop = !!prime && !prpHead;
      const ok = prime && prpHead && pct != null && pct <= 10 && dur != null && dur <= 1 && per != null && per >= 12;
      if (ok) set(r, o.x, "met", { offered: `Định mức Prime ${figVi(prime.kVA)} kVA / ${figVi(prime.kW)} kW: quá tải 10% trong 1 giờ mỗi 12 giờ theo định nghĩa PRP`, sourceQuote: [prpHead, row.line].filter(Boolean).join(" | "), rule: "qua-tai", note: `Code ghi: dòng tổ máy ghi rõ cột Prime; HSMT đòi ${pct}% trong ${dur} giờ mỗi ${per} giờ. ${RULE_NOTE.prp}` });
      else set(r, o.x, "confirm", { confirm: "order", rule: "qua-tai", why: "quá tải theo định mức Prime", note: `Code ghi: ${cop ? "tiêu đề cột chỉ ghi Continuous / liên tục, không ghi Prime / PRP (định mức Continuous không cho quá tải theo ISO 8528-1)" : prime ? "HSMT đòi mức quá tải khác 10% trong 1 giờ / 12 giờ (hoặc code chưa đọc được)" : "dòng tổ máy không ghi rõ cột Prime"}; nhà cung cấp xác nhận khả năng quá tải khi đặt hàng. ${RULE_NOTE.prp}` });
      continue;
    }
    // (1) kích thước / khối lượng / độ ồn / nhiệt độ môi trường
    if (!(code in SITE_CODES)) continue;
    const key = SITE_CODES[code], specs = key ? (row.specs || []).filter((s) => s.key === key) : [];
    const has = specs.length > 0 || (code === "ambient" && /ambient|nhi[ệe]t\s*đ[ộo]\s*m[ôo]i|°C|℃|环境/i.test(all));
    const fixed = (code === "dimensions" || code === "weight") && !ceilOf(t) && !floorOf(t) && /\d/.test(req);
    const fixNote = fixed ? ` HSMT ghi ${code === "weight" ? "khối lượng" : "kích thước"} là số cố định (không có ≤ / ≥), có thể chép từ một model cụ thể.` : "";
    // Máy trần / máy có vỏ giảm thanh (vo-giam-thanh PR 3, Khoa duyệt 12/12/2026): the HSMT asks one build and gives a ceiling → only
    // the figure of THAT build counts. The row writes it (once, or the same figure more than once): compared. The row writes only the
    // other build's figure(s): "xác nhận khi đặt hàng", the source has not written this build's, the other build's figure is not used.
    // Figures with no build, or two different figures of the build: as before (below). No build asked: as before.
    const asked = key ? buildAsked(reqs, r) : null, want = asked && !fixed && ceilOf(t) && !/±/.test(t) ? asked : null;
    if (want) {
      const unit = code === "weight" ? "kg" : code === "dimensions" ? "mm" : ["dB(A)", "dB"];
      const B = rowBuilds(row, key, unit), mine = B.filter((x) => x.build === want), other = B.filter((x) => x.build && x.build !== want);
      const field = code === "weight" ? "khối lượng" : code === "dimensions" ? "kích thước" : "độ ồn";
      if (!mine.length && other.length && !B.some((x) => !x.build)) {
        set(r, o.x, "confirm", { confirm: "order", rule: "vo-may", why: `nguồn chưa ghi ${field} của ${BUILD_VI[want]}`,
          note: `Code ghi: HSMT đòi ${BUILD_VI[want]}; nguồn chưa ghi ${field} của ${BUILD_VI[want]} (dòng tổ máy chỉ ghi ${other.map((x) => `${x.s.value} của ${BUILD_VI[x.build]}`).join("; ")}), không dùng số của ${BUILD_VI[other[0].build]} để so; NCC xác nhận khi đặt hàng.` });
        continue;
      }
      if (mine.length && new Set(mine.map((x) => x.s.value)).size === 1) {
        const s = mine[0].s, ctx = useNormCtx(row), lab = `${BUILD_VI[want]}, ${s.label}`;
        let ok = null, off = `${s.value} (${lab})`, n = null;
        if (code === "weight") {
          const lim = oneFig(req, /(\d[\d.,]*)\s*kg\b/gi);
          n = normFig(s, ctx, { unit: "kg", enclosure: want });
          if (lim != null && n.ok && n.r.num != null) { ok = n.r.num <= lim; off = `${figVi(n.r.num)} kg (${lab})`; }
        } else if (code === "dimensions") {
          const lim = mmOf(req);
          n = normFig(s, ctx, { unit: "mm", enclosure: want });
          const d = n.ok && n.r.dims, v = d ? (d.asWritten || [d.L, d.W, d.H]) : null;
          if (lim && v && v.every((x) => x != null)) { ok = v.every((x, i) => x <= lim[i]) ? true : v.some((x, i) => x > lim[i]) ? false : null; off = `${s.value} mm (${lab})`; }
        } else if (code === "noise") {
          const lim = oneFig(req, /(\d{2,3}(?:[.,]\d)?)\s*dB/gi), dist = Number((req.match(/(\d{1,2})\s*m\b/) || [])[1]) || null;
          n = normFig(s, ctx, { unit: ["dB(A)", "dB"], distance: dist, measure: "LpA", enclosure: want });
          if (lim != null && dist && n.ok && n.r.num != null) { ok = n.r.num <= lim; off = `${figVi(n.r.num)} dB(A) (${lab})`; }
        }
        if (ok == null) set(r, o.x, "unclear", { offered: off, sourceQuote: row.line, rule: "chuan-hoa", note: `Code chưa so: số ${field} của ${BUILD_VI[want]} trên dòng tổ máy ${n && !n.ok ? normWhyVi(n.why) : "không ra một số đủ đơn vị / điều kiện để so với mức HSMT"} (lớp chuẩn hoá).` });
        else set(r, o.x, ok ? "met" : "not_met", { offered: off, sourceQuote: row.line, rule: "vo-may", note: `Code so số ${field} của ${BUILD_VI[want]} (HSMT đòi ${BUILD_VI[want]}) của dòng tổ máy với mức HSMT.` });
        continue;
      }
    }
    // The check already offers a figure (found in another source of the configuration): under a limit it stays "unclear".
    const agentFig = /\d/.test(String(o.x?.offered || ""));
    if (!fixed && !has && agentFig) continue;
    if (!has || fixed) {
      set(r, o.x, "confirm", { confirm: "order", rule: "vo-may", why: fixed ? "HSMT ghi số cố định" : "phụ thuộc vỏ / két nước chọn khi đặt hàng", note: `${has ? `Code ghi: dòng tổ máy có số (${specs.map((s) => `${s.label} ${s.value}`).join("; ")}) nhưng HSMT ghi số cố định nên không so được.` : fixed && agentFig ? "Code ghi:" : RULE_NOTE.order}${fixNote}` });
      continue;
    }
    // The row gives a figure: compare when it is one build (no open / canopy pair) and the HSMT gives a ceiling.
    if (specs.length !== 1 || /open|soundproof|silent|canopy|开架|静音|防音/i.test(head) || !ceilOf(t) || /±/.test(t)) continue;
    // The HSMT asks the canopied set ("có vỏ giảm âm") and the row does not say which build its figure is: unchanged.
    // The build may be asked in the HSMT's canopy / genset type requirement, not in this one (`asked`, vo-giam-thanh PR 3).
    if (code !== "noise" && (asked || /v[ỏo]\s*(gi[ảa]m|c[áa]ch)\s*[âa]m|canopy|silent|soundproof|c[áa]ch\s*[âa]m/i.test(t)) && !/silent|canopy|soundproof|enclos|静音|防音/i.test(`${all} ${specs[0].label}`)) continue;
    const s = specs[0];
    let ok = null, off = "";
    if (code === "weight") {
      const lim = oneFig(req, /(\d[\d.,]*)\s*kg\b/gi), v = numbersIn(s.value)[0];
      if (lim != null && v != null && !s.unconfirmed && /kg/i.test(`${s.label} ${s.value}`)) { ok = v <= lim; off = `${figVi(v)} kg (${s.label})`; }
    } else if (code === "dimensions") {
      const lim = mmOf(req), v = mmOf(s.value);
      if (lim && v && /mm/i.test(`${s.label} ${s.value} ${req}`)) { ok = v.every((x, i) => x <= lim[i]) ? true : v.some((x, i) => x > lim[i]) ? false : null; off = `${s.value} mm (${s.label})`; }
    } else if (code === "noise") {
      const lim = oneFig(req, /(\d{2,3}(?:[.,]\d)?)\s*dB/gi), dist = (req.match(/(\d{1,2})\s*m\b/) || [])[1], v = numbersIn(s.value)[0];
      if (lim != null && v != null && dist && new RegExp(`\\b${dist}\\s*m\\b`, "i").test(`${s.label} ${s.value}`)) { ok = v <= lim; off = `${figVi(v)} dB(A) (${s.label})`; }
    }
    // GENBID_SPEC_NORM=1: the same comparison on the normalized figure (normFig): kg / mm / dB(A) as the source writes
    // them, the size open or canopied as the source says (the canopied one when the HSMT asks it), the noise at the HSMT's
    // distance. Not comparable where the old reading compared → "Chưa rõ" with why.
    if (specNormOn("other")) {
      const old = ok, canopy = /v[ỏo]\s*(gi[ảa]m|c[áa]ch)\s*[âa]m|canopy|silent|soundproof|c[áa]ch\s*[âa]m/i.test(t) ? "enclosed" : asked;
      let n = null;
      ok = null;
      if (code === "weight") {
        const lim = oneFig(req, /(\d[\d.,]*)\s*kg\b/gi);
        n = normFig(s, useNormCtx(row), { unit: "kg", enclosure: canopy });
        if (lim != null && n.ok && n.r.num != null) { ok = n.r.num <= lim; off = `${figVi(n.r.num)} kg (${s.label})`; }
      } else if (code === "dimensions") {
        const lim = mmOf(req);
        n = normFig(s, useNormCtx(row), { unit: "mm", enclosure: canopy });
        const d = n.ok && n.r.dims, v = d ? (d.asWritten || [d.L, d.W, d.H]) : null;
        if (lim && v && v.every((x) => x != null)) { ok = v.every((x, i) => x <= lim[i]) ? true : v.some((x, i) => x > lim[i]) ? false : null; off = `${s.value} mm (${s.label})`; }
      } else if (code === "noise") {
        const lim = oneFig(req, /(\d{2,3}(?:[.,]\d)?)\s*dB/gi), dist = Number((req.match(/(\d{1,2})\s*m\b/) || [])[1]) || null;
        n = normFig(s, useNormCtx(row), { unit: ["dB(A)", "dB"], distance: dist, measure: "LpA" });
        if (lim != null && dist && n.ok && n.r.num != null) { ok = n.r.num <= lim; off = `${figVi(n.r.num)} dB(A) (${s.label})`; }
      }
      if (ok == null && old != null) {
        set(r, o.x, "unclear", { offered: `${s.value} (${s.label})`, sourceQuote: row.line, rule: "chuan-hoa", note: `Code chưa so: số của dòng tổ máy ${n && !n.ok ? normWhyVi(n.why) : "không ra một số đủ đơn vị / điều kiện"} (lớp chuẩn hoá).` });
        continue;
      }
    }
    if (ok == null) continue;
    set(r, o.x, ok ? "met" : "not_met", { offered: off, sourceQuote: row.line, rule: "vo-may", note: `Code so số của dòng tổ máy với mức HSMT.` });
  }
  return c;
}
// Won goods behind each configuration (web/bidprice.js wonEvidence): lots of supply tenders whose won generator set
// names this engine model, this genset model, or this engine make at about this power. docs: { <TBMT>: bidhist }.
// Written on the configuration as counts (c.won), for rankConfigs' tie-break; the web reads the lots themselves live.
export function attachWon(result, docs, { kva = null, investorName = "", self = "" } = {}) {
  for (const c of result?.configs || []) {
    const e = BP.wonEvidence(docs, c, { kva, investorName, self });
    if (e.score) c.won = { model: e.model, genset: e.genset, make: e.make, sameInvestor: e.sameInvestor, score: e.score }; else delete c.won;
  }
  return result;
}
// Chỉ tiêu từng làm công ty bị loại kỹ thuật (Khoa duyệt 2026-11-12, cfg-bcdg): đọc từ các Báo cáo đánh giá E-HSDT, chỉ
// lý do về THÔNG SỐ linh kiện (lỗi soạn hồ sơ không thuộc đây). Cấu hình hạng 1–LOSS_RANKS mà HSMT có yêu cầu mã đó và
// check của mã đó chưa "đạt" (chưa rõ, không đạt, cần xác nhận / chứng từ, hoặc chưa có check) → `c.lossWarn`, một dòng
// mỗi chỉ tiêu, để web hiện riêng, không lẫn trong đống "chưa rõ". Không đổi status, không đổi điểm hay thứ hạng.
// `when(text)`: HSMT text of the requirement (item + requirement + quote + parts) that makes it this point.
// `sub`: the point is one function inside a grouped check (ngắn mạch in ctl_protection): only a part (or a check with no
// parts) that names it counts; the group's own status says nothing about it.
const SC_RE = /ng[ắa]n\s*m[ạa]ch|short\s*-?\s*circuit/i;
export const LOSS_RANKS = 3;
export const LOSS_CHECKS = [
  { code: "ctl_protection", item: "Bộ điều khiển: bảo vệ ngắn mạch", tender: "IB2500261097", why: "bộ điều khiển SmartGen HGM6120 không có cảnh báo, bảo vệ ngắn mạch", when: (t) => SC_RE.test(t), sub: SC_RE },
  { code: "alt_efficiency", item: "Hiệu suất đầu phát", tender: "IB2500438703", why: "đầu phát Stamford UCDI274K hiệu suất 92,8% < 93% ở 380/220 V" },
  { code: "fuel_consumption_50", item: "Tiêu hao nhiên liệu 50% tải", tender: "IB2600483082", why: "tiêu hao nhiên liệu Prime ở 50% tải không đáp ứng" },
  // Not "lưu lượng / nhiệt độ khí thải" (exhaust) that an old result coded emission.
  { code: "emission", item: "Tiêu chuẩn khí thải", tender: "IB2600365013", why: "không đáp ứng khí thải ≥ Euro 4 / Stage IV / Tier 4", when: (t) => /euro|tier|stage|qcvn|tcvn|\bEPA\b|emission|ti[êe]u\s*chu[ẩa]n/i.test(t) && !/l[ưư]u\s*l[ưư][ợo]ng|nhi[ệe]t\s*đ[ộo]\s*kh[íi]/i.test(t) },
  { code: "alt_standard", item: "Tiêu chuẩn đầu phát", tender: "IB2400104800", why: "đầu phát theo VDE 0530, HSMT đòi VDE 0875" },
  { code: "alt_power", item: "Công suất đầu phát", tender: "IB2500211376", why: "đầu phát Marelli MJB160 SA4 tối đa 16,2 kVA < 20 kVA Prime" },
  { code: "ctl_display_lang", item: "Bộ điều khiển hiển thị tiếng Việt", tender: "IB2500371475", why: "bộ điều khiển không thể hiện cài đặt tiếng Việt", when: (t) => /ti[ếe]ng\s*vi[ệe]t|vietnam/i.test(t) },
];
const LOSS_LABEL = { not_met: "Không đạt", unclear: "Chưa rõ", missing: "Chưa kiểm", order: "Cần xác nhận khi đặt hàng", document: "Cần chứng từ khi nộp" };
const reqTextOf = (r) => [r.item, r.requirement, r.quote, ...(r.parts || []).map((p) => `${p.item || ""} ${p.requirement || ""}`)].filter(Boolean).join(" ");
export function lossWarnOf(c, reqs = []) {
  const out = [];
  for (const L of LOSS_CHECKS) {
    const want = (reqs || []).filter((r) => !r.byCode && codeOf(r) === L.code && (!L.when || L.when(reqTextOf(r))));
    if (!want.length) continue;
    // A check by its own code, else by the item of the requirement (as confirmChecks): a check rarely carries its code,
    // and codeOf of an item alone can differ ("Ngôn ngữ, màn hình bộ điều khiển" reads ctl_measure).
    const items = new Set(want.map((r) => norm(r.item)));
    const xs = (c.checks || []).filter((x) => (x.code ? x.code === L.code : items.has(norm(x.item)) || codeOf(x) === L.code));
    let pts = xs;
    if (L.sub) pts = xs.flatMap((x) => (x.parts?.length ? x.parts.filter((p) => L.sub.test(`${p.item || ""} ${p.requirement || ""}`)) : L.sub.test(`${x.item || ""} ${x.requirement || ""}`) ? [x] : []));
    let status;
    if (!pts.length) status = (c.checks || []).some((x) => x.byCode && x.item === NO_CONTROLLER && x.status === "not_met") && L.code.startsWith("ctl_") ? "not_met" : "missing";
    else if (pts.some((p) => p.status === "not_met")) status = "not_met";
    else if (pts.every((p) => p.status === "met" && !p.unverified)) continue;
    else if (pts.some((p) => p.status !== "confirm")) status = "unclear";
    else status = pts.some((p) => p.confirm === "document") ? "document" : "order";
    out.push({ code: L.code, item: L.item, status, label: LOSS_LABEL[status], tender: L.tender, why: L.why });
  }
  return out;
}
export { variantFamily };
// Biến thể cùng động cơ (Khoa 18/11/2026, IB2600612866: D1105 / D1105-BG / D1105-E2BG / -CHN / -CHN-1): "nếu giống nhau
// về mặt thông số thì chọn 1 trong nhiều, nếu khác thì chỉ chọn cái có thông số phù hợp". A family is variantFamily with
// scope "version" (Khoa, câu 4 (b): only version suffixes BG / E2BG / CHN…, never rating suffixes G3 / G4, TAG2A / TAG3A).
// "Thông số" is what the checks of the engine say against the HSMT (the figures the sources give of two variants differ
// by which suppliers list them, not by the engine): in a family, a variant with an engine check not met goes when another
// one has none; two variants whose engine checks read the same (item and status) and with the same alternator are one
// configuration: the better ranked stays and takes the other's suppliers. Two variants failing different points both
// stay. A configuration kept from Tìm NCC or of the genset the HSMT names never goes. `list` is sorted best first.
function variantRule(list, dropped = () => {}) {
  const famOf = (c) => (c.engine?.model ? variantFamily(c.engine.model) : "");
  const engChecks = (c) => (c.checks || []).filter((x) => x.part === "engine");
  const bad = (c) => engChecks(c).some((x) => x.status === "not_met");
  const sig = (c) => engChecks(c).map((x) => `${norm(x.item)}=${x.status}`).sort().join("|");
  const keep = (c) => c.keptFind || c.named;
  const ek = (c) => CAT.keyOf(c.engine?.model || ""), ak = (c) => CAT.keyOf(c.alternator?.model || "");
  const goneFor = new Map();
  for (const { c } of list) {
    const f = famOf(c);
    if (!f || keep(c)) continue;
    const others = list.map((x) => x.c).filter((o) => o !== c && famOf(o) === f && ek(o) !== ek(c) && !goneFor.has(o));
    if (!others.length) continue;
    if (bad(c) && others.some((o) => !bad(o))) { goneFor.set(c, null); dropped(c, `động cơ ${c.engine.model} có điểm không đạt, ${others.find((o) => !bad(o)).engine.model} cùng họ thì không`); continue; }
    const first = others.find((o) => list.findIndex((x) => x.c === o) < list.findIndex((x) => x.c === c) && ak(o) === ak(c) && sig(o) === sig(c));
    if (first) { goneFor.set(c, first); dropped(c, `cùng họ động cơ, cùng đầu phát và cùng kết quả kiểm động cơ với ${cfgName(first)}: NCC gộp vào cấu hình đó`); }
  }
  for (const [c, to] of goneFor) {
    if (!to) continue;
    const ids = new Set((to.suppliers || []).map((s) => s.supplierId));
    for (const s of c.suppliers || []) if (!ids.has(s.supplierId) && (to.suppliers || []).length < 3) { to.suppliers = [...(to.suppliers || []), s]; ids.add(s.supplierId); }
  }
  return list.filter(({ c }) => !goneFor.has(c));
}
export function rankConfigs(result) {
  const out = rankConfigsOf(result);
  openNotes(result);
  // A configuration dropped here takes its marks with it.
  if ((result.notes || []).some((n) => MARK_NOTE.test(n))) syncMarkNote(result);
  return out;
}
// Bỏ cấu hình không đạt (bo-khong-dat, Khoa 13/12/2026: "từ này cấu hình nào không đạt thì không được đưa vào danh sách gợi ý
// nữa"; test `bo-khong-dat.test.mjs`): sau mọi luật chấm của check và sau noController (nó thêm NO_CONTROLLER), TRƯỚC khi xếp hạng
// và giữ 8, cấu hình có một check (hay một phần của nhóm BĐK, như scoreOf đếm) "không đạt" ở yêu cầu bắt buộc (level khác
// "option") bị bỏ, để cấu hình đạt phía sau vào thay. Chưa rõ / cần xác nhận giữ; "không đạt" chỉ ở option giữ. Mọi đường gọi
// rankConfigs (check, hàng trúng, Tìm NCC, merge-find) đều qua đây: cấu hình NCC, ghép, internet, từng cỡ, cấu hình giữ từ Tìm NCC
// (keptFind / keptWeb) và tổ máy HSMT nêu đích danh không được miễn. Không bỏ âm thầm: `result.dropped` (tích luỹ qua các lần chấm
// lại, cấu hình về lại danh sách thì rời khỏi đó) + ghi chú DROP_NOTE; hết cấu hình thì `result.message` nêu yêu cầu làm trượt.
export const DROP_NOTE = /^Đã bỏ \d+ cấu hình không đạt/, DROP_MSG = /^Không còn cấu hình nào đạt mọi yêu cầu bắt buộc/;
const GENERIC_EMPTY = "Không có động cơ và đầu phát nào trong hệ thống hay trên internet đáp ứng đủ yêu cầu của HSMT.";
const clip = (s, n = 70) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? `${s.slice(0, n - 1).replace(/\s+\S*$/, "")}…` : s; };
export function notMetOf(c, reqs = []) {
  const byItem = new Map(reqs.map((r) => [norm(r.item), r])), out = [];
  for (const x of c.checks || []) {
    const r = byItem.get(norm(x.item));
    if ((x.level || r?.level) === "option") continue;
    const ps = x.parts?.length ? x.parts.filter((p) => p.status === "not_met") : x.status === "not_met" ? [x] : [];
    for (const p of ps) out.push({ item: p === x ? x.item : `${x.item}: ${p.item}`, offered: clip(p.offered || x.offered), hsmt: clip(x.requirement || r?.requirement || x.hsmtQuote || r?.quote) });
  }
  return out;
}
export const dropKey = (c) => `${cfgKey(c)}|${CAT.keyOf(c.controller?.model || "")}`;
const dropName = (c) => `${cfgName(c)}${c.genset?.model && c.engine?.model ? ` (động cơ ${c.engine.model})` : ""}`;
const failText = (f) => `${f.item}: chào ${f.offered || "không ghi"} ↔ HSMT ${f.hsmt || "không ghi"}`;
export function dropNotMet(result) {
  const reqs = result.requirements || [], kept = [], gone = [];
  for (const c of result.configs || []) {
    const fails = notMetOf(c, reqs);
    if (fails.length) gone.push({ key: cfgKey(c), dkey: dropKey(c), name: dropName(c), ...(c.composed ? { composed: true } : {}), ...(isWebCfg(c) ? { web: true } : {}), fails });
    else kept.push(c);
  }
  result.configs = kept;
  const left = new Set(kept.map(dropKey));
  const all = [...(result.dropped || []).filter((d) => !left.has(d.dkey) && !gone.some((g) => g.dkey === d.dkey)), ...gone];
  if (result.notes || all.length) result.notes = (result.notes || []).filter((n) => !DROP_NOTE.test(n));
  if (all.length) {
    result.dropped = all;
    const shown = all.slice(0, 5).map((d) => `${d.name} (${failText(d.fails[0])}${d.fails.length > 1 ? `; +${d.fails.length - 1} điểm` : ""})`);
    result.notes.push(`Đã bỏ ${all.length} cấu hình không đạt yêu cầu bắt buộc: ${shown.join("; ")}${all.length > 5 ? `; và ${all.length - 5} cấu hình khác` : ""}.`);
  } else delete result.dropped;
  if (kept.length) { if (DROP_MSG.test(result.message || "")) delete result.message; return; }
  if (!all.length || (result.message && result.message !== GENERIC_EMPTY && !DROP_MSG.test(result.message))) return;
  const by = new Map();
  for (const d of all) for (const it of new Set(d.fails.map((f) => f.item.split(":")[0]))) by.set(it, (by.get(it) || 0) + 1);
  const top = [...by].sort((a, b) => b[1] - a[1]).map(([it, n]) => `${it} (${n}/${all.length} cấu hình)`);
  result.message = `Không còn cấu hình nào đạt mọi yêu cầu bắt buộc: đã bỏ ${all.length} cấu hình không đạt; yêu cầu làm trượt: ${top.join(", ")}.`;
}
// Chọn cấu hình đạt hết (ai-chon-dat-het, Khoa 14/12/2026 "làm 2,3"; test `ai-chon-dat-het.test.mjs`): mục bắt buộc (không
// "option") còn "cần xác nhận" của từng cấu hình, đếm như scoreOf (chưa rõ, met chưa kiểm, BĐK chức năng tuỳ chọn, số của NCC
// khác; "confirm" chứng từ thì không), và yêu cầu bắt buộc chưa có check. (2) Mỗi cấu hình có các mục đó: một dòng gaps
// OPEN_GAP nêu tên từng mục. (3) Không cấu hình nào sạch: một câu notes OPEN_NOTE nói rõ, chỉ tới Tìm NCC / tìm trên internet.
// Chạy lại được (rankConfigs gọi nhiều lần): dòng cũ của code bỏ trước khi ghi. Cờ GENBID_DAT_HET ("0" tắt).
export const datHetOn = () => process.env.GENBID_DAT_HET !== "0";
export const OPEN_GAP = /^Cần xác nhận \(yêu cầu bắt buộc\): /, OPEN_NOTE = /^Chưa có cấu hình nào chắc chắn đạt mọi yêu cầu bắt buộc/;
export function openItemsOf(c, reqs = []) {
  const out = [], seen = new Set(), byItem = new Map(reqs.map((r) => [norm(r.item), r]));
  for (const x of c.checks || []) {
    seen.add(norm(x.item));
    if ((x.level || byItem.get(norm(x.item))?.level) === "option") continue;
    const ps = x.parts?.length ? x.parts.map((q) => ({ ...q, unverified: q.unverified || x.unverified })) : [x];
    const open = ps.filter((p) => p.status !== "not_met" && (p.status !== "confirm" || p.ctlOption || p.stdOther || p.ctlGen) && (p.status !== "met" || p.unverified));
    if (!open.length) continue;
    out.push(x.parts?.length && open.length < ps.length ? `${x.item} (${open.map((p) => p.item).join(", ")})` : x.item);
  }
  for (const r of reqs) if (r.level !== "option" && !seen.has(norm(r.item)) && !confirmKindOf(r)) out.push(r.item);
  return [...new Set(out)];
}
export function openNotes(result) {
  const reqs = result.requirements || [], cs = result.configs || [];
  for (const c of cs) if (c.gaps?.some((g) => OPEN_GAP.test(g))) c.gaps = c.gaps.filter((g) => !OPEN_GAP.test(g));
  if (result.notes?.some((n) => OPEN_NOTE.test(n))) result.notes = result.notes.filter((n) => !OPEN_NOTE.test(n));
  if (!datHetOn() || !cs.length) return result;
  const open = cs.map((c) => openItemsOf(c, reqs));
  cs.forEach((c, i) => { if (open[i].length) c.gaps = [...(c.gaps || []), `Cần xác nhận (yêu cầu bắt buộc): ${open[i].join("; ")}.`]; });
  if (open.every((o) => o.length)) {
    const best = open.reduce((m, o, i) => (o.length < open[m].length ? i : m), 0);
    // Câu đầu của notes: người xem đọc nó trước các ghi chú khác.
    result.notes = [`Chưa có cấu hình nào chắc chắn đạt mọi yêu cầu bắt buộc: cấu hình ít mục nhất (#${cs[best].rank ?? best + 1} ${cfgName(cs[best])}) còn ${open[best].length} mục cần xác nhận (${open[best].slice(0, 4).join("; ")}${open[best].length > 4 ? "; …" : ""}). Bấm Tìm NCC trên cấu hình để hỏi thêm nhà cung cấp, hoặc gợi ý lại để tìm trên internet.`, ...(result.notes || [])];
  }
  return result;
}
// Lời cho agent khi mọi cấu hình còn lại đều có mục bắt buộc cần xác nhận (config-prompt.md bước 2).
export function openText(result) {
  if (!datHetOn() || !(result.configs || []).length || !(result.notes || []).some((n) => OPEN_NOTE.test(n))) return "";
  return "CHƯA CÓ CẤU HÌNH NÀO ĐẠT HẾT mọi yêu cầu bắt buộc (mỗi cấu hình còn mục cần xác nhận, code ghi ở gaps và notes). Thử trước các ứng viên khác của catalog.md đạt đúng các mục đó (\"lý do xếp\" ghi đạt), chạy lại check; không có thì giữ danh sách như vậy, không đổi `unclear` thành `met` khi nguồn không ghi.";
}
// Lời của lệnh check cho agent (config-prompt.md bước 2 / bước 4): cấu hình đã bỏ và, khi không còn cấu hình đạt, việc phải làm.
export function droppedText(result) {
  const d = result.dropped || [];
  if (!d.length) return "";
  const head = `ĐÃ BỎ ${d.length} CẤU HÌNH KHÔNG ĐẠT yêu cầu bắt buộc (không vào danh sách gợi ý):\n${d.map((x) => `- ${x.name}: ${x.fails.map(failText).join("; ")}`).join("\n")}`;
  if ((result.configs || []).length) return `${head}\nCòn ${result.configs.length} cấu hình đạt. Còn chỗ trong 8 thì thêm ứng viên khác của catalog.md đạt các yêu cầu trên.`;
  // Soát #1634 E1: đã tìm trên mạng (một cấu hình internet nằm trong danh sách bỏ) mà vẫn trượt → dừng, không bảo bước 4 lần nữa.
  if (d.some((x) => x.web)) return `${head}\nKHÔNG CÒN CẤU HÌNH NÀO ĐẠT, KỂ CẢ CẤU HÌNH ĐÃ TÌM TRÊN INTERNET: DỪNG, không tìm thêm trên mạng (bước 4 chỉ một lần). Giữ result.json như vậy; code ghi message nêu yêu cầu làm trượt.`;
  return `${head}\nKHÔNG CÒN CẤU HÌNH NÀO ĐẠT: thử trước các ứng viên khác trong catalog.md (động cơ / đầu phát / bộ điều khiển đạt đúng các yêu cầu đã làm trượt), chạy lại check; vẫn không có thì làm bước 4: WebSearch MỘT cấu hình thoả tỉ số nén và mọi yêu cầu bắt buộc mà nguồn ghi.`;
}
function rankConfigsOf(result) {
  const reqs = result.requirements || [];
  for (const c of result.configs || []) noController(c, reqs);
  dropNotMet(result);
  const cmp = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0; };
  let list = (result.configs || []).map((c, i) => ({ c, i, s: scoreOf(c, reqs) }));
  // Same score: an engine of a Chinese make first (Khoa, 2026-11-05). Under G7 / G20 / Khác there is none.
  const cnOf = (c) => (c.engine?.model && CAT.originIn(`${c.engine.model} ${c.engine.make || ""}`, c.engine.model) === "cn" ? 0 : 1);
  // Still equal: the configuration with more won lots behind it first (attachWon, 2026-11-10). Only a tie-break: the
  // requirement checks and Khoa's order above decide first, and most configurations have no won lot at all.
  const wonOf = (c) => c.won?.score || 0;
  // The genset the HSMT names first (named-genset.mjs: its model, then its make), then the equivalents; nothing changes
  // for a tender that names none (no result.named).
  const nr = (c) => (result.named ? NG.namedRank(c) : 0);
  // Same score: a controller without a module the code added before one with it (bdk-mo-dun PR 2, Khoa 20/11/2026).
  const modOf = (c) => (c.controller?.modules?.length ? 1 : 0);
  // Cờ GENBID_COMPOSED (goi-y-8-cau-hinh PR 2, câu 1(a) Khoa 08/12/2026): cùng điểm thì cấu hình NCC chào trọn bộ trước cấu hình
  // ghép / có bộ phận theo tài liệu hãng, ngay sau scoreOf, trước luật mô-đun / hãng TQ / hàng trúng. Cờ tắt: 0 cho mọi cấu hình.
  const one = composedOn(), wholeOf = (c) => (one && !wholeSupplier(c) ? 1 : 0);
  list.sort((x, y) => nr(x.c) - nr(y.c) || cmp(x.s, y.s) || wholeOf(x.c) - wholeOf(y.c) || modOf(x.c) - modOf(y.c) || cnOf(x.c) - cnOf(y.c) || wonOf(y.c) - wonOf(x.c) || (x.c.rank ?? x.i) - (y.c.rank ?? y.i) || x.i - y.i);
  const dropped = (c, why) => droppedAs(result, c, why);
  list = variantRule(list, dropped);
  // One configuration per engine + alternator + controller (2026-11-06 audit: a run gave five rows of one 6BTAA5.9-G12,
  // one supplier each): a later row of the same models (or with no controller of its own) hands its suppliers to the
  // first and goes; and at most 3 rows per engine, so several engines are shown.
  const traitMk = String(result.engineTrait?.make || "").trim().toLowerCase();
  const seen = new Map(), perEngine = new Map(), perMake = new Map(), ctlKey = (c) => (c.controller?.model ? CAT.keyOf(ctlModelOf(c.controller) || c.controller.model) : "");
  // The same engine with the alternator a supplier offers and with one of the maker's sheets (fromMaker, dau-phat-hang B;
  // Khoa 20/11/2026: "vì sao không thể giữ lại cả 2 cấu hình nếu phù hợp?"): one place of the per-make ceiling, the later
  // one shown right under the earlier. Nothing is added: the configurations were already cut to MAX_CONFIGS in check.
  const kept = [], pairOf = new Map(), over = [];
  const offered = (c) => !!c.alternator?.model && !c.alternator.fromMaker;
  const posOf = one ? new Map(list.map((x, j) => [x.c, { x, j }])) : null;
  list = list.filter(({ c }) => {
    const ek = CAT.keyOf(c.engine?.model || ""), k = `${ek}|${CAT.keyOf(c.alternator?.model || "")}`;
    if (!ek) return true;
    const first = (seen.get(k) || []).find((f) => !ctlKey(c) || !ctlKey(f) || ctlKey(f) === ctlKey(c));
    if (first) {
      const ids = new Set((first.suppliers || []).map((s) => s.supplierId));
      for (const s of c.suppliers || []) if (!ids.has(s.supplierId) && (first.suppliers || []).length < 3) { first.suppliers = [...(first.suppliers || []), s]; ids.add(s.supplierId); }
      if (!first.controller?.model && c.controller?.model) first.controller = c.controller;
      dropped(c, `trùng động cơ + đầu phát${ctlKey(c) ? " + bộ điều khiển" : ""} với ${cfgName(first)}: NCC gộp vào cấu hình đó`);
      return false;
    }
    // At most 2 per engine make (Khoa, 2026-11-11), so another make gets the place of a third (perMakeConfigs: 1 for
    // ONE_CONFIG_MAKES, 3 for Baudouin).
    const mk = String(c.engine?.make || "").split("/")[0].trim().toLowerCase();
    // A configuration kept from Tìm NCC (keepFound) is outside that limit: Khoa wants it back, whatever else the run found.
    // So is the make of an engine term the HSMT gives (Đặc thù hãng động cơ, Khoa 18/11/2026: "chỉ gợi ý hãng đó và bỏ
    // trần 2 cấu hình cho hãng đó"; check has already left only that make).
    // Hai bản bộ điều khiển (Khoa 21/11/2026): the copy with the controller a supplier offers and the configuration it was made
    // from are one place too, whichever ranks first.
    const twinOf = (a, b) => !!a.ctlTwin && CAT.keyOf(a.ctlTwin.of || "") === ctlKey(b);
    const ctlMate = kept.find((o) => !pairOf.has(o) && ![...pairOf.values()].includes(o) && `${CAT.keyOf(o.engine?.model || "")}|${CAT.keyOf(o.alternator?.model || "")}` === k && (twinOf(c, o) || twinOf(o, c)));
    const mate = ctlMate || ((c.alternator?.fromMaker || offered(c)) && kept.find((o) => !pairOf.has(o) && ![...pairOf.values()].includes(o) && CAT.keyOf(o.engine?.model || "") === ek && (c.alternator?.fromMaker ? offered(o) : !!o.alternator?.fromMaker)));
    if (!mate && mk && mk !== traitMk && !c.keptFind && !c.named && (perMake.get(mk) || 0) >= perMakeConfigs(mk)) {
      // Trần mềm (cờ GENBID_COMPOSED): để riêng, softCap quyết sau. Một cấu hình sau cùng bộ phận vẫn gộp vào nó như trên.
      if (one) { seen.set(k, [...(seen.get(k) || []), c]); over.push(c); }
      else dropped(c, `vượt trần ${perMakeConfigs(mk)} cấu hình mỗi hãng động cơ ${c.engine.make}`);
      return false;
    }
    seen.set(k, [...(seen.get(k) || []), c]);
    perEngine.set(ek, (perEngine.get(ek) || 0) + 1);
    if (perEngine.get(ek) > 3) { dropped(c, `vượt 3 cấu hình mỗi động cơ ${c.engine.model}`); return false; }
    if (mate) pairOf.set(c, mate);
    else if (mk && !c.keptFind) perMake.set(mk, (perMake.get(mk) || 0) + 1);
    kept.push(c);
    return true;
  });
  if (one) {
    const before = list;
    list = keepEight(list, over, posOf, dropped);
    // Bản sao BĐK bị cắt khỏi 8 mà cấu hình gốc còn: ghi trên cấu hình gốc như check làm khi cờ tắt.
    for (const { c: t } of before.filter((x) => !list.includes(x) && x.c.ctlTwin)) {
      const ek = `${CAT.keyOf(t.engine?.model || "")}|${CAT.keyOf(t.alternator?.model || "")}`;
      const base = list.find(({ c }) => !c.ctlTwin && c.controller && `${CAT.keyOf(c.engine?.model || "")}|${CAT.keyOf(c.alternator?.model || "")}` === ek && ctlKey(c) === CAT.keyOf(t.ctlTwin.of || ""));
      if (base) base.c.controller.offerNote = `Phương án khác, chưa thành cấu hình riêng vì đã đủ ${MAX_CONFIGS} cấu hình: ${t.controller.model} (${t.ctlTwin.by?.length ? `NCC ${t.ctlTwin.by.join(", ")} chào` : "theo tài liệu hãng, NCC chưa chào"}).`;
    }
  }
  // The second of a pair right under the first.
  for (const [c, mate] of pairOf) {
    // Cờ GENBID_COMPOSED: keepEight có thể đã cắt một trong hai.
    if (!list.some((x) => x.c === mate)) continue;
    const from = list.findIndex((x) => x.c === c);
    if (from < 0) continue;
    const item = list.splice(from, 1)[0];
    // Of the two controller versions, the one the agent checked (the lowest that meets the HSMT) stays above its copy.
    list.splice(list.findIndex((x) => x.c === mate) + (mate.ctlTwin ? 0 : 1), 0, item);
  }
  result.configs = list.map(({ c }, i) => {
    // Suppliers: one offering both the engine (its checked row names it) and the controller first, then one whose
    // row names the engine, then the genset row's own supplier, one whose row names the alternator, then the agent's
    // order (confidence, role).
    const sup = (c.suppliers || []).map((s, j) => ({ s, k: [!s.unverified && s.hasController ? 0 : 1, s.unverified ? 1 : 0, c.genset?.src?.supplierId === s.supplierId ? 0 : 1, s.hasAlternator ? 0 : 1, j] }));
    sup.sort((x, y) => cmp(x.k, y.k));
    const out = { ...c, rank: i + 1, suppliers: sup.map((x) => x.s) };
    out.rfq = rfqOf(out, reqs);
    const warn = out.rank <= LOSS_RANKS ? lossWarnOf(out, reqs) : [];
    if (warn.length) out.lossWarn = warn; else delete out.lossWarn;
    return out;
  });
  if (one) {
    wholeNotes(result, reqs);
    // makerAltFix đếm trước khi giữ 8 (check không còn cắt): đếm lại trên danh sách giữ.
    if (result.makerAlt) result.makerAlt.used = result.configs.filter((c) => !c.composed && c.alternator?.fromMaker).length;
  }
  return result;
}
// goi-y-8-cau-hinh PR 2 (cờ GENBID_COMPOSED). NCC chào trọn bộ (đặc tả 3(a)): không cấu hình ghép, không bộ phận theo tài liệu hãng.
// Bản sao "BĐK NCC chào" thuộc loại này.
// Soát #1372 S2 (PR 3): đủ cả 3 bộ phận có model; thiếu đầu phát / BĐK không là "NCC chào trọn bộ".
// Soát #1372 S6 (PR 4): cấu hình có bộ phận tìm trên internet (`isWebCfg`, src.kind "internet") không là "NCC chào trọn bộ" (web: chip
// "Tìm trên internet"). Bản sao của luật này ở web: `cfgKind` của web/index.html (test suppliers/cfg-kind-web.test.mjs so hai bản).
// PR 3d: đầu phát ghép (`altFill`) chưa là NCC chào trên dòng chào → không tính trọn bộ.
// ten-bdk-dung-may (Khoa 13/12/2026): a controller taken from a supplier's sentence not for this machine (`used`) is no offer.
export const wholeSupplier = (c) => !c.composed && !isWebCfg(c) && ["engine", "alternator", "controller"].every((p) => !!c[p]?.model && !c[p].fromMaker && c[p].src?.kind !== "maker" && !c[p].altFill && !c[p].used);
// Loại cấu hình cho ghi chú "Danh sách N cấu hình" (wholeNotes) và chip thẻ web (`cfgKind` của web/index.html là BẢN SAO, test
// cfg-kind-web.test.mjs so hai bản trên mọi tổ hợp). ghep-dau-phat-bo-trong (điều phối 14/12/2026, IB2600626251 #6 / #7 "Cấu hình ghép"
// mà "Thiếu đầu phát"): cấu hình còn thiếu động cơ / đầu phát / bộ điều khiển là "lack" (không "composed"), trừ cấu hình có bộ phận
// internet ("internet", thẻ thêm chip "Thiếu …" như cũ); đủ bộ phận: ghép (code ghép, bộ phận theo tài liệu hãng, đầu phát ghép
// `altFill`, BĐK NCC dùng chưa rõ cho máy này `used`) → internet → NCC chào trọn bộ.
export function cfgKindOf(c) {
  const parts = ["engine", "alternator", "controller"];
  if (parts.some((p) => !c[p]?.model)) return isWebCfg(c) ? "internet" : "lack";
  if (c.composed || parts.some((p) => c[p].fromMaker || c[p].src?.kind === "maker" || c[p].altFill || c[p].used)) return "composed";
  return isWebCfg(c) ? "internet" : "whole";
}
// Giữ 8 cấu hình (cờ GENBID_COMPOSED; trước đây check cắt 8 trước rankConfigs). `list`: các cấu hình qua trần, theo thứ tự xếp;
// `over`: các cấu hình vượt trần hãng. Cấu hình giữ từ Tìm NCC (keptFind / keptWeb) ngoài 8 như trước.
// Trần MỀM (điều phối 08/12/2026, câu 6): cấu hình vượt trần vẫn giữ nếu cấu hình thay chỗ nó (cấu hình cuối trong 8) có thêm
// "không đạt", hoặc không có cấu hình nào thay chỗ (danh sách dưới 8). Áp chung cho ghép và NCC. Trần 3 cấu hình / động cơ vẫn cứng.
// Chạy lại trên kết quả đã giữ cho cùng danh sách (cấu hình giữ nhờ trần mềm không còn cấu hình nào thay chỗ).
// `dropped(c, why)`: the reason of each configuration left out (noteDropped): out of the 8 by its score (its "không đạt" / "chưa rõ" and
// those of the last one kept), over its make's ceiling, or the third of its engine.
export function keepEight(list, over, posOf, dropped = () => {}) {
  const exempt = (c) => !!(c.keptFind || c.keptWeb), notMet = (x) => x.s[0] + x.s[1], j = (x) => posOf.get(x.c).j;
  const ek = (c) => CAT.keyOf(c.engine?.model || "");
  const out = [], cut = [], gone = [];
  let n = 0;
  for (const x of list) if (exempt(x.c)) out.push(x); else if (n < MAX_CONFIGS) { out.push(x); n++; } else cut.push(x);
  for (const c of over) {
    const x = posOf.get(c).x, mk = c.engine?.make || "";
    if (out.filter((y) => ek(y.c) === ek(c)).length >= 3) { dropped(c, `vượt 3 cấu hình mỗi động cơ ${c.engine?.model}`); continue; }
    if (n < MAX_CONFIGS) { out.push(x); n++; continue; }
    const t = out.filter((y) => !exempt(y.c)).reduce((a, y) => (j(y) > j(a) ? y : a));
    if (j(t) < j(x) || notMet(t) <= notMet(x)) { dropped(c, `vượt trần ${perMakeConfigs(String(mk).split("/")[0].trim().toLowerCase())} cấu hình mỗi hãng động cơ ${mk} (${scoreWords(x.s)}); cấu hình sẽ thay chỗ, ${cfgName(t.c)} (${scoreWords(t.s)}), không có thêm "không đạt"`); continue; }
    out.splice(out.indexOf(t), 1, x);
    gone.push([t, x]);
  }
  const kept = out.sort((a, b) => j(a) - j(b)), last = kept.filter((y) => !exempt(y.c)).at(-1);
  for (const [t, x] of gone) dropped(t.c, `ngoài ${MAX_CONFIGS} cấu hình: nhường chỗ cho ${cfgName(x.c)} (${scoreWords(x.s)}), ít "không đạt" hơn nó (${scoreWords(t.s)}) dù vượt trần mỗi hãng`);
  for (const x of cut) dropped(x.c, `ngoài ${MAX_CONFIGS} cấu hình theo điểm: ${scoreWords(x.s)}${last ? `; cấu hình thứ ${MAX_CONFIGS} giữ lại, ${cfgName(last.c)}: ${scoreWords(last.s)}` : ""}`);
  return kept;
}
// Ghi chú của danh sách (đặc tả 3(d)): số cấu hình NCC chào trọn bộ / ghép, và khi không cấu hình NCC trọn bộ nào 0 "không đạt".
const WHOLE_NOTE = /^Danh sách \d+ cấu hình: \d+ NCC chào trọn bộ/, NO_WHOLE_NOTE = /^Không có model NCC nào đạt mọi yêu cầu bắt buộc/;
function wholeNotes(result, reqs) {
  const list = result.configs || [], whole = list.filter(wholeSupplier);
  // S6 (PR 4): cấu hình internet đếm riêng (trước đây vào "NCC chào trọn bộ"). ghep-dau-phat-bo-trong: đếm theo cfgKindOf, như chip web.
  const kinds = list.map(cfgKindOf), nOf = (k) => kinds.filter((x) => x === k).length;
  const web = nOf("internet"), lack = nOf("lack"), madeN = nOf("composed");
  const clean = whole.some((c) => { const s = scoreOf(c, reqs); return s[0] + s[1] === 0; });
  // Soát #1391 N1: "xem cấu hình ghép" chỉ khi danh sách CÓ cấu hình ghép (cấu hình internet / thiếu bộ phận không phải ghép).
  result.notes = [...(result.notes || []).filter((n) => !WHOLE_NOTE.test(n) && !NO_WHOLE_NOTE.test(n)),
    `Danh sách ${list.length} cấu hình: ${whole.length} NCC chào trọn bộ, ${madeN} cấu hình ghép (code ghép, hoặc có bộ phận theo tài liệu hãng)${web ? `, ${web} cấu hình tìm trên internet` : ""}${lack ? `, ${lack} cấu hình thiếu đầu phát / bộ điều khiển` : ""}.`,
    ...(clean ? [] : [`Không có model NCC nào đạt mọi yêu cầu bắt buộc: ${whole.length ? "mọi cấu hình NCC chào trọn bộ đều có điểm không đạt" : "không có cấu hình NCC chào trọn bộ nào"}${madeN > 0 ? "; xem cấu hình ghép" : ""}.`])];
}

// ---------- add internet finds to the catalog ----------
// newCatalog.json (agent, only after an internet search): supplier records in the schema.json shape whose sources
// point at pages saved with `save` (web/<k>.txt). For a supplier already in the system only its new sources,
// productLines and specTables are added. Sources are renumbered after the record's own (from 2001) and the saved
// page becomes sources/<id>/<n>.md, the way fetch-source.mjs writes it (Khoa, 2026-10-29).
// A page of a seller (tier C and not on its make's own domain, Khoa 2026-11-12: a reseller, a marketplace) is no source of the
// catalog: it is left out here with its reason, and what rests on it alone (tables, lines, controllers, strengths) with it.
// `keepSeller` lets the caller keep them (nothing passes it today).
export const sellerPage = (s) => s.tier === "C" && !s.official;
// `names` as schema.json has it ({ en, zh, brands }). An agent wrote a list (["KUBOTA Corporation"], 2026-11-17) or a
// plain string: a name in Chinese characters is zh, the first other one en.
export function namesOf(n) {
  if (n && typeof n === "object" && !Array.isArray(n)) return n;
  const list = (Array.isArray(n) ? n : [n]).map((x) => String(x ?? "").trim()).filter(Boolean);
  const zh = list.find((x) => /[一-鿿]/.test(x)), en = list.find((x) => !/[一-鿿]/.test(x));
  return { ...(en ? { en } : {}), ...(zh ? { zh } : {}) };
}
// The supplier already in the system that an entry with a new id is (Khoa 2026-11-18: Gợi ý cấu hình IB2600612866 added
// "kubota" next to "kubota-japan", same generator.kubota.com): the one record of the same country whose website has the
// same host (www. aside), `website` or one of `otherWebsites`. Same host in another country is another company (perkins
// GB / perkins-wuxi CN). Names are not matched: a company with two sites is one record with otherWebsites (kaihua-genset).
const hostOf = (u) => { try { return new URL(/^https?:\/\//i.test(u) ? u : `https://${u}`).hostname.toLowerCase().replace(/^www\./, ""); } catch { return ""; } };
export function sameSupplier(e, existing) {
  const h = hostOf(String(e?.website || "").trim());
  if (!h || !e?.country) return null;
  const hits = [...existing.values()].filter((s) => s?.id && s.country === e.country && [s.website, ...(s.otherWebsites || [])].some((w) => w && hostOf(w) === h));
  return hits.length === 1 ? hits[0] : null;
}
export function catalogRecords(entries, { existing, readWeb, today, keepSeller = false }) {
  const out = [], prior = new Map();
  for (const e of Array.isArray(entries) ? entries : []) {
    const asked = String(e?.id || "");
    if (!/^[a-z0-9-]+$/.test(asked)) { out.push({ id: asked, error: "id không hợp lệ" }); continue; }
    // `from`: the id the agent wrote, when the entry went into the record it duplicates (result.json still names it).
    const same = existing.has(asked) ? null : sameSupplier(e, existing), id = same ? same.id : asked, from = same ? { from: asked } : {};
    // R263: hai mục cùng một NCC trong một lượt: mục sau xây tiếp trên bản ghi mục trước vừa dựng (số nguồn, tệp, bảng nối tiếp),
    // không dùng lại bản ghi ban đầu (cấp trùng số nguồn, đè tệp và bản ghi của mục trước).
    const old = prior.get(id) || existing.get(id) || null, files = {}, nmap = new Map(), sources = [], skippedSources = [], gone = new Set();
    const self = old || { id, role: e.role, website: e.website || null, names: namesOf(e.names), sources: [] };
    const pool = [...existing.values(), ...(old ? [] : [self])];
    // 2001–2999: pages of internet finds; 3001–3999 belong to controllers.mjs --crawl.
    let next = Math.max(2000, ...(old?.sources || []).map((s) => s.n).filter((n) => n < 3000)) + 1, error = "";
    for (const s of e.sources || []) {
      const txt = /^web\/\d+\.txt$/.test(s.file || "") ? readWeb(s.file) : null;
      if (!txt) { error = `nguồn ${s.n}: không có trang đã lưu ${s.file}`; break; }
      const [, url = "", accessed = ""] = txt.match(/^URL:\s*(\S+)\s*\nAccessed:\s*(\S+)/) || [];
      const official = MEMO.isOfficial(url, self, pool);
      if (!keepSeller && sellerPage({ tier: s.tier, official })) { gone.add(Number(s.n)); skippedSources.push({ url, why: "trang bên bán / không chính hãng (tier C), không đưa vào danh mục" }); continue; }
      const n = next++, file = `sources/${id}/${n}.md`;
      nmap.set(Number(s.n), n); files[file] = txt;
      sources.push({ n, url, accessedAt: accessed, tier: s.tier, quote: s.quote, file });
    }
    // `official` (Khoa 2026-11-12): the page is on the domain of this record's make (web-memo.mjs), computed by code,
    // never the agent's; written for the record, not yet used to weigh the source.
    if (!error) for (const s of sources) s.official = MEMO.isOfficial(s.url, self, pool);
    if (error) { out.push({ id, ...from, error }); continue; }
    if (skippedSources.length && !sources.length) { out.push({ id, ...from, error: `không đưa vào danh mục: mọi nguồn là trang bên bán / không chính hãng (tier C): ${skippedSources.map((x) => x.url).join(", ")}`, skippedSources }); continue; }
    // What rests only on a page left out goes with it; a reference to a page that was never saved stays -1 for verify.mjs.
    const onlyGone = (src) => { const l = Array.isArray(src) ? src : src == null ? [] : [src]; return l.length > 0 && l.every((n) => gone.has(Number(n))); };
    const re = (src) => (Array.isArray(src) ? src.filter((n) => !gone.has(Number(n))).map((n) => nmap.get(Number(n)) ?? -1) : src);
    const keepRef = (x) => !onlyGone(x?.src);
    let droppedParts = 0;
    const fil = (list, pred) => (list || []).filter((x) => (pred(x) ? true : (droppedParts++, false)));
    const lines = fil(e.productLines, (p) => keepRef(p) && !onlyGone(p.power?.src)).map((p) => ({ ...p, src: re(p.src), ...(p.power ? { power: { ...p.power, src: re(p.power.src) } } : {}) }));
    const tables = fil(e.specTables, (t) => !gone.has(Number(t.n))).map((t) => ({ ...t, n: nmap.get(Number(t.n)) ?? -1 }));
    const ctrls = fil(e.controllers, keepRef).map((c) => ({ brand: c.brand, model: c.model || null, text: c.text, line: c.line, src: re(c.src) }));
    const rec = old
      ? { ...old, sources: [...old.sources, ...sources], productLines: [...(old.productLines || []), ...lines], specTables: [...(old.specTables || []), ...tables], ...(ctrls.length ? { controllers: [...(old.controllers || []), ...ctrls] } : {}), checkedAt: today }
      : { country: e.country, role: e.role, status: "partial", names: namesOf(e.names), website: e.website || null, hq: e.hq || { province: null, city: null },
        founded: null, relatedIds: [], strengths: fil(e.strengths, keepRef).map((x) => ({ ...x, src: re(x.src) })), productLines: lines,
        certifications: fil(e.certifications, keepRef).map((x) => ({ ...x, src: re(x.src) })), exportMarkets: [], missing: e.missing || [],
        sources, confidence: e.confidence, checkedAt: today, checkedBy: "config-bot", specTables: tables, ...(ctrls.length ? { controllers: ctrls } : {}), id };
    prior.set(id, rec);
    out.push({ id, ...from, rec, files, nmap, isNew: !existing.get(id), tables: tables.length, ...(skippedSources.length ? { skippedSources, droppedParts } : {}) });
  }
  return out;
}

const gitRun = (cwd, ...a) => execFileSync("git", ["-C", cwd, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
// Writes the records into a fresh worktree of the repo (origin/main), checks them with that tree's verify.mjs, posts
// the ones that pass to the web as supplier/<id> and opens a pull request with them (records, saved pages).
// opts (Tìm NCC): its own branch and PR title, so a Gemini round and a Claude round never share a branch.
// The repo is private on the Free plan, so GitHub auto-merge is off. A detached process waits for CI on the PR and
// squash-merges it when every check passes; a failed check leaves the PR open. The run does not wait for it.
function mergeWhenGreen(pr, cwd) {
  const gh = process.env.GENBID_GH || "gh";
  const code = `const { spawnSync } = require("node:child_process"), [gh, pr] = process.argv.slice(1);
setTimeout(() => {
  const opt = { stdio: "ignore", windowsHide: true };
  if (spawnSync(gh, ["pr", "checks", pr, "--watch", "--fail-fast", "--interval", "20"], opt).status === 0)
    spawnSync(gh, ["pr", "merge", pr, "--squash", "--delete-branch"], opt);
}, 30000);`;
  try { spawn(process.execPath, ["-e", code, gh, pr], { cwd: os.tmpdir(), detached: true, stdio: "ignore", windowsHide: true }).unref(); } catch {}
}

// opts.io (tests; every default is what the bot uses): git(cwd, ...args), post(rows) to the web, gh(args, cwd) → its
// output, merge(pr, cwd) the CI watcher, repo the checkout the worktree is made from.
export async function addToCatalog(dir, key, suppliers, opts = {}) {
  const file = path.join(dir, "newCatalog.json");
  if (!fs.existsSync(file)) return { added: [], records: [] };
  const { git = gitRun, post: send = post, gh = (args, cwd) => execFileSync(process.env.GENBID_GH || "gh", args, { cwd, encoding: "utf8" }), merge = mergeWhenGreen } = opts.io || {};
  const repo = opts.io?.repo || process.env.GENBID_REPO_DIR || path.join(ROOT, ".."), branch = opts.branch || `catalog/${key.toLowerCase()}`;
  const wt = path.join(os.tmpdir(), "genbid-catalog", branch.replace(/[^\w-]+/g, "-"));
  const title = opts.title || `Danh mục: bổ sung từ Gợi ý cấu hình ${key}`;
  const body = opts.body || `Tìm trên internet khi Gợi ý cấu hình gói ${key} không có nhà cung cấp phù hợp trong hệ thống. Bản ghi đã qua verify.mjs và đã đăng lên web.`;
  fs.rmSync(wt, { recursive: true, force: true });
  git(repo, "fetch", "-q", "origin", "main");
  git(repo, "worktree", "add", "-f", "-B", branch, wt, "origin/main");
  const added = [], records = [];
  try {
    const { checkRecord } = await import(pathToFileURL(path.join(wt, "suppliers", "verify.mjs")).href + `?${Date.now()}`);
    // The repo copy of a record comes with its saved pages, which verify.mjs reads.
    const existing = new Map(suppliers.map((s) => [s.id, s])), cnDir = path.join(wt, "suppliers", "cn");
    for (const f of fs.readdirSync(cnDir).filter((f) => f.endsWith(".json"))) existing.set(f.slice(0, -5), JSON.parse(fs.readFileSync(path.join(cnDir, f), "utf8")));
    const readWeb = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; };
    for (const x of catalogRecords(JSON.parse(fs.readFileSync(file, "utf8")), { existing, readWeb, today: new Date().toISOString().slice(0, 10), keepSeller: !!opts.keepSeller })) {
      if (x.error) { added.push({ supplierId: x.id, error: x.error, ...(x.skippedSources ? { skippedSources: x.skippedSources } : {}) }); continue; }
      for (const [f, txt] of Object.entries(x.files)) { fs.mkdirSync(path.dirname(path.join(wt, "suppliers", f)), { recursive: true }); fs.writeFileSync(path.join(wt, "suppliers", f), txt, "utf8"); }
      const recFile = path.join(wt, "suppliers", "cn", `${x.id}.json`);
      const { errors } = checkRecord(x.rec, recFile);
      if (errors.length) {
        for (const f of Object.keys(x.files)) fs.rmSync(path.join(wt, "suppliers", f), { force: true });
        added.push({ supplierId: x.id, error: `verify.mjs: ${errors.slice(0, 4).join("; ")}${errors.length > 4 ? ` (+${errors.length - 4})` : ""}` });
        continue;
      }
      fs.writeFileSync(recFile, JSON.stringify(x.rec, null, 2) + "\n", "utf8");
      // R263: hai mục cùng NCC: bản sau đã gồm bản trước, chỉ đăng bản sau.
      const dup = records.findIndex((r) => r.id === x.id);
      if (dup >= 0) records[dup] = x.rec; else records.push(x.rec);
      added.push({ supplierId: x.id, ...(x.from ? { from: x.from } : {}), name: x.rec.names?.en || x.rec.names?.zh || x.id, isNew: x.isNew, tables: x.tables, nmap: Object.fromEntries(x.nmap), ...(x.skippedSources ? { skippedSources: x.skippedSources, droppedParts: x.droppedParts } : {}) });
    }
    // GENBID_CATALOG_DRY=1: check only, nothing is posted or pushed.
    if (records.length && !process.env.GENBID_CATALOG_DRY) {
      await send(records.map((r) => ({ coll: "supplier", id: r.id, data: r })));
      try {
        git(wt, "add", "-A", "suppliers");
        git(wt, "-c", `user.name=${process.env.GENBID_GIT_NAME || "GenBid Bot"}`, "-c", `user.email=${process.env.GENBID_GIT_EMAIL || "genbid-bot@users.noreply.github.com"}`,
          "commit", "-q", "-m", `${title} (${records.map((r) => r.id).join(", ")})`);
        git(wt, "push", "-q", "-f", "-u", "origin", branch);
        const pr = gh(["pr", "create", "--head", branch, "--base", "main", "--title", title, "--body", body], wt).trim();
        for (const a of added) if (!a.error) a.pr = pr.split("\n").pop();
        merge(pr.split("\n").pop(), wt);
      } catch (e) { for (const a of added) if (!a.error) a.prError = `Đã đăng lên web nhưng chưa mở được PR vào repo: ${String(e.stderr || e.message).trim().slice(0, 200)}`; }
    }
  } finally {
    try { git(repo, "worktree", "remove", "-f", wt); } catch { fs.rmSync(wt, { recursive: true, force: true }); }
    try { git(repo, "branch", "-D", branch); } catch {}
  }
  return { added, records };
}

// ---------- run ----------
const AGENT_INPUT = "Đọc prompt.md trong thư mục này và làm đúng như vậy: đọc input.md, hsmt.txt, catalog.md, chỉ ghi result.json (và newCatalog.json khi prompt.md yêu cầu). Chạy không người trông, không ai trả lời câu hỏi.";
// The agent's first message (2026-11-12, token-do.md): the instructions themselves, not "read prompt.md" — 4 of 6 runs
// opened with `ls; cat prompt.md`, whose 30 KB went past the shell's output limit, came back as a 2 KB preview and was
// read a second time — then the files to read, each under the Read limit, in order (read-order.json, prep).
// scripts: false for a run without Bash (Gợi ý giá đấu): no scripts/ folder, no line about it; the hsmt.txt line only
// where there is one.
export function agentInput(dir, task = "", { scripts = true } = {}) {
  const p = (f) => path.join(dir, f);
  if (!fs.existsSync(p("prompt.md")) || !fs.existsSync(p("read-order.json"))) return AGENT_INPUT;
  const order = JSON.parse(fs.readFileSync(p("read-order.json"), "utf8"));
  if (scripts) fs.mkdirSync(p("scripts"), { recursive: true });
  const split = order.map((f) => f.match(/^(.+)-\d+\.md$/)?.[1]).filter((b, i, a) => b && a.indexOf(b) === i);
  return [fs.readFileSync(p("prompt.md"), "utf8").trim(), "", "---", "",
    `Các hướng dẫn ở trên chính là prompt.md của thư mục này (không cần mở lại). Chạy không người trông, không ai trả lời câu hỏi; ${task || "chỉ ghi result.json (và newCatalog.json khi hướng dẫn yêu cầu)"}.`,
    `Đọc bằng Read, theo thứ tự, mỗi tệp một lần, trọn tệp (không cần offset / limit — code đã cắt mỗi tệp dưới giới hạn của Read): ${order.join(", ")}.`
      + (split.length ? ` Các tệp ${split.map((b) => `${b}-N.md`).join(" / ")} là ${split.map((b) => `${b}.md`).join(" / ")} cắt theo mục, chữ y hệt; ${split.map((b) => `${b}.md`).join(", ")} vẫn để nguyên để grep, không Read lại chúng.` : ""),
    "Các tệp trong danh sách trên KHÔNG được đọc bằng Bash (cat, head, tail, sed, cut, head -c / tail -c, | cut -c…): đầu ra shell bị cắt và cut bỏ chữ cuối dòng. Code kiểm trong log của lượt này mọi dòng của các tệp đó đã qua Read; thiếu dòng nào thì kết quả bị ghi là chưa đọc hết.",
    ...(fs.existsSync(p("hsmt.txt")) ? ["hsmt.txt và controllers.md: chỉ grep / sed theo dòng, không đọc trọn."] : []),
    ...(scripts ? ["Script tự viết (dựng result.json, newCatalog.json...) để trong thư mục scripts/ của thư mục này, chạy bằng node (máy không có python); đừng dùng thư mục tạm ngoài thư mục này: lượt khác (cỡ máy khác chạy song song, lượt cũ) có thể đang dùng tên đó."] : []),
  ].join("\n");
}
// A tender of several sizes (sizesOf, Khoa 2026-11-04): one agent per size, at most MAX_SIZES, all at once; their
// internet finds join the catalog one size after another (each its own branch), then each is checked like a tender
// of one size. configmatch/<key> then holds result.sizes = [{ cap, kva, qty, label, quote, result | error }], each
// result as for one size; origin, originAuto and extra are the run's.
// R272: yêu cầu configreq hiện trên web mới hơn yêu cầu lượt này đang trả lời (gửi trong lúc chạy)? Khi đó không ghi đè nó.
export const requestNewer = (cur, req) => !!(cur?.requestedAt && req?.requestedAt && String(cur.requestedAt) > String(req.requestedAt));
// R266: chạy fn cho mọi phần tử, CHỜ tất cả xong (kể cả lỗi) → [{ ok: true, value } | { ok: false, error }] theo thứ tự.
export const settleAll = async (items, fn) => (await Promise.allSettled(items.map((x, i) => fn(x, i)))).map((s) => (s.status === "fulfilled" ? { ok: true, value: s.value } : { ok: false, error: s.reason }));
// R267: lượt agent của một cỡ đã xong: dừng giữa chừng (timeout, bị kill, kết thúc lỗi) mà có kết quả cũ thì giữ kết quả cũ (ghi chú) — xét
// TRƯỚC khi đòi result.json (lượt bị dừng thường không có tệp). → { kept, stopped } | { error } | {} (đọc result.json như thường).
export function runOutcome(dir, r, prevResult, now = new Date()) {
  const stopped = RG.stoppedNote(RG.readTrace(r.stdout || "").end, r.error?.message || "");
  if (stopped && prevResult?.configs) {
    const kept = JSON.parse(JSON.stringify(prevResult));
    // Soát #1634 M4: kết quả cũ đăng lại cũng qua rankConfigs (dropNotMet bỏ cấu hình không đạt của lượt lưu trước luật 13/12/2026).
    rankConfigs(kept);
    kept.notes = [...(kept.notes || []).filter((n) => !/^Lượt Gợi ý lại lúc .* bị dừng giữa chừng/.test(n)), `Lượt Gợi ý lại lúc ${now.toISOString().slice(0, 16).replace("T", " ")} UTC bị dừng giữa chừng (${stopped}); đang hiển thị kết quả lần trước — bấm Gợi ý lại.`];
    return { kept, stopped };
  }
  if (!fs.existsSync(path.join(dir, "result.json"))) return { error: `Agent không trả kết quả${r.error ? `: ${r.error.message}` : r.status ? ` (mã ${r.status})` : ""}.` };
  return {};
}
async function answer(req, suppliers) {
  const key = req.key, base = path.join(os.tmpdir(), "genbid-config", key);
  fs.rmSync(base, { recursive: true, force: true });
  let posted = null;
  // configreq keeps the request's own fields and gets doneAt (+ error); configmatch carries the verified result.
  const done = async ({ result, error }) => {
    const at = new Date().toISOString();
    const reqData = { notifyNo: req.notifyNo || key, bidName: req.bidName, origin: req.origin, extra: req.extra, requestedAt: req.requestedAt, by: req.by, from: req.from, auto: req.auto, basis: req.basis, doneAt: at, error: error || "" };
    // R272: đọc lại configreq trước khi ghi: yêu cầu mới hơn (gửi trong lúc chạy) không bị đè bằng requestedAt cũ + doneAt.
    const cur = await doc("configreq", key).catch(() => null);
    const keepReq = requestNewer(cur, req);
    const rows = [...(result ? [{ coll: "configmatch", id: key, data: { at, result } }] : []), ...(keepReq ? [] : [{ coll: "configreq", id: key, data: JSON.parse(JSON.stringify(reqData)) }])];
    return rows.length ? post(rows) : null;
  };
  try {
    // A request Sync sent on the name alone (2026-11-06 audit: IB2600599817 buys fuel for generators and still got a
    // configuration and a price run): when neither the name nor the analysis gives a generator power, no agent runs.
    if (req.auto && req.from === "sync") {
      const a = (await doc("analysis", key).catch(() => null))?.result;
      const texts = [req.bidName, a?.keyInfo?.generatorCapacity, ...(a?.technicalSpecs || []).map((x) => `${x.item || ""} ${x.requirement || ""}`)];
      if (!texts.some((t) => BP.kvaOf(t))) {
        await done({ result: { summary: "", requirements: [], configs: [], message: "Tự động bỏ qua: tên gói và Phân tích HSMT không nêu công suất máy phát nào (có thể gói không mua máy phát). Bấm Gợi ý để chạy tay.", notes: [] }, error: "" });
        console.log(`${key}: bỏ qua Gợi ý cấu hình tự động (không thấy công suất máy phát)`);
        return;
      }
    }
    const prev = (await doc("configmatch", key).catch(() => null))?.result;
    // Parts of one size that ask differently are runs of their own (partSizesOf, Khoa 13/12/2026); the HSMT text tells.
    const found = partSizesOf(await sizesFor(key, req.bidName), (await hsmtTextOf(key).catch(() => null))?.text || ""), sizes = found.length > 1 ? found.slice(0, MAX_SIZES) : [null];
    // Bản chuẩn: MỘT quyết định cho cả gói, trước khi các cỡ máy chạy song song (buoc-5-truoc-khi-bat mục 2).
    const stdRun = await stdRunOf(suppliers);
    // Bản chuẩn BĐK cho check (cờ GENBID_STD_CTL, mặc định bật, "0" tắt → null): cũng MỘT quyết định cho cả gói.
    const ctlRun = await ctlRunOf(suppliers);
    // R266: chờ MỌI cỡ chạy xong (allSettled) rồi mới xử lý / dọn `base`: một cỡ lỗi ở prep không được làm `finally` xoá thư mục khi cỡ khác còn chạy.
    const runs = await settleAll(sizes, async (size, i) => {
      const dir = size ? path.join(base, String(i + 1)) : base, tag = size ? `${key}-${i + 1}` : key;
      // Gợi ý lại reuses the requirements read last time for the same size (prep, requirements.json).
      const prevResult = size ? prev?.sizes?.find((x) => sameSize(x, size))?.result : prev?.sizes ? null : prev;
      const info = await prep(key, dir, { ...req, prevResult }, suppliers, size && { size, sizes: found }, { stdRun, ctlRun });
      const r = await runClaude(dir, agentInput(dir), "config");
      fs.writeFileSync(path.join(os.tmpdir(), `genbid-config-${tag}.log`), `${r.stdout || ""}
${r.stderr || ""}`, "utf8");
      return { dir, info, r, size, i, prevResult };
    });
    let all = suppliers, hist = null, investor = null;
    const outs = [], prunes = [];
    for (const [si, run] of runs.entries()) {
      if (!run.ok) {
        // Cỡ lỗi từ prep / agent: chỉ cỡ đó báo lỗi, các cỡ khác vẫn có kết quả; gói một cỡ thì lỗi cả gói như trước.
        if (!sizes[si]) throw run.error;
        outs.push({ size: sizes[si], error: run.error?.message || String(run.error) });
        continue;
      }
      const { dir, info, r, size, i, prevResult } = run.value;
      try {
        // R267: xét "dừng giữa chừng" TRƯỚC khi đòi result.json (lượt bị dừng thường không có tệp: kết quả cũ của cỡ này phải được giữ).
        const early = runOutcome(dir, r, prevResult);
        if (early.kept) {
          console.log(`${key}${size ? ` máy ${size.label}` : ""}: lượt agent bị dừng giữa chừng (${early.stopped}) — giữ kết quả lần trước`);
          outs.push({ size, result: early.kept, problems: [] });
          continue;
        }
        if (early.error) throw new Error(early.error);
        // Internet finds that pass verify.mjs join the catalog first, so the configuration's suppliers can point at them.
        const opts = size ? { branch: `catalog/${key.toLowerCase()}-${i + 1}`, title: `Danh mục: bổ sung từ Gợi ý cấu hình ${key} (máy ${size.label})` } : {};
        const { added, records } = await addToCatalog(dir, key, all, opts).catch((e) => ({ added: [{ error: `Chưa bổ sung được vào danh mục: ${e.message}` }], records: [] }));
        all = [...all.filter((s) => !records.some((x) => x.id === s.id)), ...records];
        const { result, problems, missing, uncovered, ctlStd } = checkDir(dir, all, added, info.origin);
        // Read guard (điều phối 2026-11-12): what the agent really read, from its log, and what of the HSMT no check
        // covers — notes on the result, never trusted from the agent.
        try {
          const label = size ? `máy ${size.label}` : "";
          const g = RG.guardRun(dir, r.stdout || "", { label });
          const cov = coverNotes(result, { missing, uncovered });
          const quiet = missing.filter((m) => !webMissing([m]).length);
          if (quiet.length) console.log(`${key}${size ? ` máy ${size.label}` : ""}: mã yêu cầu code dò thấy, không lên web: ${quiet.map((m) => `${m.code} "${m.line.slice(0, 80)}"`).join("; ")}`);
          // What of the HSMT text may be missing before the agent read it (prep, hsmtGaps).
          const hm = fs.existsSync(path.join(dir, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")).hsmtGaps || [] : [];
          for (const why of hm) cov.unshift(capNote(`Văn bản HSMT có thể thiếu: ${why}.`));
          // Bản chuẩn không dùng được / bỏ NCC (cờ GENBID_STD_ENGINE, prep stdOfRun): ghi rõ vào kết quả lượt.
          const sn = fs.existsSync(path.join(dir, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")).stdNote : "";
          if (sn) cov.unshift(sn);
          // Cờ GENBID_STD_CTL bật mà bản chuẩn BĐK không dùng được (prep ctlOfRun): ghi rõ, chấm như cũ.
          const ctlNote = fs.existsSync(path.join(dir, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")).ctlNote : "";
          if (ctlNote) cov.unshift(ctlNote);
          result.notes = [...(result.notes || []), ...g.notes, ...cov];
          if (g.notes.length) console.log(`${key}${size ? ` máy ${size.label}` : ""}: CHỐT ĐỌC — ${g.notes.join(" | ")}`);
          if (cov.length) console.log(`${key}${size ? ` máy ${size.label}` : ""}: độ phủ yêu cầu — ${cov.length} ghi chú`);
          if (g.notes.length) result.readIncomplete = true;
        } catch (e) { console.log(`${key}: chưa kiểm được việc đọc đầu vào (${e.message})`); }
        // Searches the agent says found nothing, kept when this run's log shows them (web-memo.mjs, Khoa 2026-11-12).
        try {
          const listed = fs.existsSync(path.join(dir, "models.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "models.json"), "utf8")) : [];
          const nm = fs.existsSync(path.join(dir, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")) : {};
          const neg = recordSearched(result, { logText: r.stdout || "", listed, tender: key, size: size?.label || "", suppliers: all, origin: nm.origin || "", hsmtText: fs.existsSync(path.join(dir, "hsmt.txt")) ? fs.readFileSync(path.join(dir, "hsmt.txt"), "utf8") : "" });
          if (neg.added.length || neg.refused.length) console.log(`${key}${size ? ` máy ${size.label}` : ""}: ghi ${neg.added.length} kết quả tra không thấy${neg.refused.length ? `; không ghi: ${neg.refused.join("; ")}` : ""}`);
        } catch (e) { console.log(`${key}: chưa ghi được kết quả tra không thấy (${e.message})`); }
        // What Tìm NCC added to the last result of this size comes back (Khoa, 2026-11-12), with no agent.
        try {
          const meta = fs.existsSync(path.join(dir, "meta.json")) ? JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8")) : {};
          const kept = keepFound(result, prevResult, { suppliers: all, origin: info.origin, hsmtText: fs.readFileSync(path.join(dir, "hsmt.txt"), "utf8"), basis: meta.basis, sized: !!meta.sized, sizing: meta.sizing || null, cap: meta.cap || null, readWeb: savedReader(), ctlStd,
            // R273: băm của lượt này luôn truyền (kể cả khi có yêu cầu unverified): so với reqHash lần trước là so ĐÚNG chữ HSMT + Yêu cầu khác,
            // không rơi về so tập mã yêu cầu (cùng tập mã mà HSMT đổi vẫn bị coi là cùng lần đọc). Lần trước không có băm thì so tập mã như cũ.
            reqHash: info.reqHash });
          if (kept.configs || kept.suppliers || kept.web) console.log(`${key}${size ? ` máy ${size.label}` : ""}: giữ lại từ Tìm NCC ${kept.configs} cấu hình, ${kept.suppliers} nhà cung cấp; từ internet ${kept.web || 0} cấu hình`);
        } catch (e) { console.log(`${key}: chưa giữ lại được kết quả Tìm NCC trước (${e.message})`); }
        // The internet pages of the configurations chosen, for the next run to check a kept one against (savePages).
        try {
          // R270: trang cũ chỉ xoá SAU khi kết quả mới đã đăng (prunes chạy sau `done`).
          const sp = savePages(result, dir, { key, size, suppliers: all, deferPrune: true });
          if (sp.prune) prunes.push(sp.prune);
          if (sp.saved || sp.catalog || sp.skipped.length) console.log(`${key}${size ? ` máy ${size.label}` : ""}: lưu trang internet ${sp.saved} tệp, ${sp.catalog} trang đã có trong danh mục${sp.skipped.length ? `; chưa lưu: ${sp.skipped.join("; ")}` : ""}`);
        } catch (e) { console.log(`${key}: chưa lưu được trang internet (${e.message})`); }
        // Won goods as a tie-break between configurations the checks rank alike. No history, no tie-break.
        try {
          hist ||= Object.fromEntries((await allDocs("bidhist")).map((d) => [d.id, d.data]));
          investor ??= req.basis?.investorName || (await doc("analysis", key).catch(() => null))?.result?.keyInfo?.investor || "";
          const kva = info.cap ? (info.cap.unit === "kW" ? info.cap.value / 0.8 : info.cap.value) : null;
          attachWon(result, hist, { kva, investorName: investor, self: key });
          if ((result.configs || []).some((c) => c.won)) rankConfigs(result);
        } catch (e) { console.log(`${key}: chưa đọc được hàng trúng thầu (${e.message})`); }
        if (info.originAuto) result.originAuto = info.originAuto;
        if (extraOf(req)) result.extra = extraOf(req);
        // Read again next time only when the HSMT or Yêu cầu khác changed (prep, requirements.json).
        if (!(result.requirements || []).some((x) => x.unverified)) result.reqHash = info.reqHash;
        outs.push({ size, result, problems });
      } catch (e) {
        if (!size) throw e;
        outs.push({ size, error: e.message || String(e) });
      }
    }
    let result;
    if (sizes[0]) {
      const one = outs.find((o) => o.result)?.result || {};
      result = { origin: one.origin, ...(one.originAuto ? { originAuto: one.originAuto } : {}), ...(extraOf(req) ? { extra: extraOf(req) } : {}),
        sizes: outs.map((o) => ({ cap: o.size.cap, kva: o.size.kva, qty: o.size.qty, label: o.size.label, quote: o.size.quote, ...(o.size.part ? { part: o.size.part } : {}), ...(o.result ? { result: o.result } : { error: o.error }) })),
        ...(found.length > MAX_SIZES ? { skipped: found.slice(MAX_SIZES).map(sizeText) } : {}) };
      if (!outs.some((o) => o.result)) throw new Error(outs.map((o) => `Máy ${o.size.label}: ${o.error}`).join(" "));
    } else result = outs[0].result;
    await done({ result, error: "" });
    posted = result;
    for (const p of prunes) { try { p(); } catch {} }
    console.log(`${key}: ${outs.map((o) => `${o.size ? `máy ${o.size.label}: ` : ""}${o.result ? `${o.result.configs.length} cấu hình${o.problems.length ? `, ${o.problems.length} điểm chưa khớp nguồn` : ""}` : `lỗi ${o.error}`}`).join("; ")}`);
  } catch (e) {
    await done({ error: e.message || String(e) }).catch(() => {});
    console.log(`${key}: lỗi ${e.message}`);
  } finally { fs.rmSync(base, { recursive: true, force: true }); }
  // Giá chạy lại sau Gợi ý lại (điều phối 2026-11-11): a tender that already has a price run gets it again on the new
  // configuration, with the basis of last time; otherwise a Sync request gets its first one (autoBidprice).
  const again = posted ? await rebidAfterConfig(key, posted).catch((e) => { console.log(`${key}: chưa gửi lại được Gợi ý giá đấu (${e.message})`); return null; }) : null;
  if (!again && req.auto) await autoBidprice(req).catch((e) => console.log(`${key}: chưa gửi được Gợi ý giá đấu (${e.message})`));
}
// The price request to send again after a new configmatch, or null: only for a tender that had one (bidpricereq, or a
// bidprice whose request is gone), with the same basis (power, package price...) as last time; none when that basis has
// no power (as autoBidprice) or the new result has no configuration. Pure: the caller posts it. The price run never
// asks for a configuration (bidprice-bot.mjs posts bidprice / bidpricereq only), so this cannot loop.
export function rebidOf({ prior = null, price = null, result = null, key = "", now = new Date().toISOString() } = {}) {
  if (!prior && !price) return null;
  const configs = result?.sizes ? result.sizes.flatMap((z) => z.result?.configs || []) : result?.configs || [];
  if (!configs.length) return null;
  const basis = prior?.basis || price?.result?.basis || null;
  if (!basis?.kva) return null;
  return JSON.parse(JSON.stringify({ notifyNo: prior?.notifyNo || key, bidName: prior?.bidName || "", basis, requestedAt: now, by: prior?.by, from: prior?.from || "web", auto: true, after: "configmatch" }));
}
async function rebidAfterConfig(key, result) {
  const [prior, price] = await Promise.all([doc("bidpricereq", key).catch(() => null), doc("bidprice", key).catch(() => null)]);
  const data = rebidOf({ prior, price, result, key });
  if (!data) return null;
  await post([{ coll: "bidpricereq", id: key, data }]);
  console.log(`${key}: đã gửi lại Gợi ý giá đấu theo cấu hình mới (${Math.round(data.basis.kva)} kVA, giá gói ${data.basis.price || "không rõ"})`);
  return data;
}
// A new "Máy phát điện" tender from Sync (configreq auto, genbid-sync.js; Khoa, 2026-11-03): Gợi ý giá đấu follows Gợi ý
// cấu hình, so it reads that configuration. The basis as the web's bidBasis: package price etc. from the feed (req.basis),
// power from the name, else the analysis; runAll reads the queue again and starts it.
async function autoBidprice(req) {
  const a = (await doc("analysis", req.key).catch(() => null))?.result;
  const texts = [[req.bidName, "tên gói"], [a?.keyInfo?.generatorCapacity, "phân tích"],
    ...(a?.technicalSpecs || []).filter((x) => /công suất|capacity|power|kva|kw/i.test(`${x.item || ""} ${x.requirement || ""}`)).map((x) => [x.requirement, "phân tích"])];
  const hit = texts.find(([t]) => BP.kvaOf(t)), b = req.basis || {};
  const capText = hit ? `${String(hit[0]).normalize("NFC").match(/(\d+(?:[.,]\d+)?)\s*(kva|kw)\b/i)[0]} (${hit[1]})` : "";
  const basis = { kva: hit ? BP.kvaOf(hit[0]) : null, price: Number(b.price) || null, capText, bidForm: b.bidForm || "", investorName: b.investorName || a?.keyInfo?.investor || "" };
  // No power: the agent would compare 80 lots of every size for nothing (2026-11-06 audit).
  if (!basis.kva) { console.log(`${req.key}: không gửi Gợi ý giá đấu tự động (không thấy công suất máy phát)`); return; }
  await post([{ coll: "bidpricereq", id: req.key, data: { notifyNo: req.notifyNo || req.key, bidName: req.bidName || "", basis, requestedAt: new Date().toISOString(), from: "sync", auto: true } }]);
  console.log(`${req.key}: đã gửi Gợi ý giá đấu tự động (${basis.kva ? Math.round(basis.kva) + " kVA" : "công suất không rõ"}, giá gói ${basis.price || "không rõ"})`);
}

// The log is the agent's whole stream, each line with the seconds since the start, to see where a run's minutes go
// (every tool call and its result); nothing else reads stdout.
const CLAUDE_TIMEOUT = 40 * 60e3;
// task: "config" for Gợi ý cấu hình, which Cấu hình hệ thống may put on the monthly plan (taskEnv); "" for Tìm NCC and
// Tìm Thông Số (the API key while the budget allows).
export function runClaude(dir, input, task = "") {
  const env = taskEnv(task), api = !!env.ANTHROPIC_API_KEY;
  // The spend book follows the run message by message (a run killed at CLAUDE_TIMEOUT is counted too).
  const meter = apiMeter("config", api);
  return runClaudeOnce(dir, input, env, (d) => meter.data(d)).then((r) => {
    meter.finish();
    return api && switchToPlan(r.stdout + r.stderr, "config") ? runClaude(dir, input, task) : r;
  });
}
function runClaudeOnce(dir, input, env = process.env, onData = () => {}) {
  const t0 = Date.now(), args = ["-p", "--permission-mode", "auto", "--output-format", "stream-json", "--verbose", "--model", process.env.GENBID_CONFIG_MODEL || "opus",
    "--strict-mcp-config", "--disable-slash-commands", "--tools", "Bash", "Read", "Write", "Edit", "Glob", "Grep", "WebSearch", "WebFetch"];
  return new Promise((ok) => {
    let out = "", err = "", buf = "", done = false, late = false;
    const stamp = (l) => `[${Math.round((Date.now() - t0) / 1000)}s] ${l}\n`;
    const p = spawn(CLAUDE, args, { cwd: dir, windowsHide: true, env });
    const timer = setTimeout(() => { late = true; p.kill(); }, CLAUDE_TIMEOUT);
    const end = (status, error) => { if (done) return; done = true; clearTimeout(timer); if (buf) out += stamp(buf); ok({ stdout: out, stderr: err, status, error }); };
    p.stdout.setEncoding("utf8").on("data", (d) => { onData(d); buf += d; for (let i; (i = buf.indexOf("\n")) >= 0; buf = buf.slice(i + 1)) out += stamp(buf.slice(0, i)); });
    p.stderr.setEncoding("utf8").on("data", (d) => { err += d; });
    p.on("error", (e) => end(null, e));
    p.on("close", (code) => end(code, late ? new Error(`quá ${CLAUDE_TIMEOUT / 60e3} phút`) : null));
    p.stdin.on("error", () => {});
    p.stdin.end(input);
  });
}

// ---------- Tìm NCC (findreq/<TBMT> → findmatch/<TBMT>) ----------
// "Tìm NCC" next to "Gợi ý" (Khoa, 2026-10-31): search the internet for more suppliers that fit the tender's technical
// requirements and add them to the catalog, following find-prompt.md in a folder made by prep. Claude (Opus) only
// (Khoa, 2026-11-03: Gemini took ~23 minutes a run and seldom found a row that fit). GENBID_FIND_ENGINES=gemini,claude
// puts Gemini (Antigravity CLI) back first.
const FIND_ENGINES = (process.env.GENBID_FIND_ENGINES || "claude").split(",").map((s) => s.trim()).filter((s) => s === "gemini" || s === "claude");
const AGY = process.env.GENBID_AGY || path.join(process.env.LOCALAPPDATA || "", "agy", "bin", "agy.exe");
const GEMINI_MODEL = process.env.GENBID_GEMINI_MODEL || "gemini-3.8-flash-medium";
const ENGINE = { gemini: "Gemini (Antigravity)", claude: "Claude" };
const FIND_INPUT = "Đọc prompt.md trong thư mục này và làm đúng như vậy: đọc input.md và catalog.md, tìm trên internet, chỉ ghi newCatalog.json và find.json (cùng các trang lưu bằng lệnh save). Chạy không người trông, không ai trả lời câu hỏi.";
// Asynchronous, so the other requests of the run go on while it works (run answers them all at once).
function runGemini(dir, input) {
  if (!fs.existsSync(AGY)) return Promise.resolve({ error: "chưa cài Antigravity CLI (agy)" });
  return new Promise((ok) => {
    let stdout = "", stderr = "", done = false;
    const p = spawn(AGY, ["--model", GEMINI_MODEL, "--output-format", "json", "--disable-slash-commands", "--dangerously-skip-permissions", "--print-timeout", "2400s"], { cwd: dir, windowsHide: true });
    const timer = setTimeout(() => p.kill(), 42 * 60e3);
    const end = (status, e) => {
      if (done) return; done = true; clearTimeout(timer);
      let j = null; try { j = JSON.parse(stdout); } catch {}
      ok({ stdout, stderr, error: j?.status === "SUCCESS" ? "" : (j?.response || stderr || e?.message || `mã thoát ${status}`).trim().slice(0, 300) });
    };
    p.stdout.setEncoding("utf8").on("data", (d) => { stdout += d; });
    p.stderr.setEncoding("utf8").on("data", (d) => { stderr += d; });
    p.on("error", (e) => end(null, e));
    p.on("close", (code) => end(code));
    p.stdin.on("error", () => {});
    p.stdin.end(input);
  });
}
// A tender of several sizes: one search for all of them (cap: the list of sizes), merged into each size's suggestion.
// Tìm nhà cung cấp of one suggested configuration that has none (Khoa, 2026-11-06): req.target names it (size label,
// rank, engine, alternator, controller, genset); the search is for suppliers of that configuration at that size only.
// The suppliers found join it in code (mergeFind: same engine, and the same alternator when both name one).
export const targetText = (t) => [t.engine?.model && `động cơ ${t.engine.model}${t.engine.make ? ` (${t.engine.make})` : ""}`, t.alternator?.model && `đầu phát ${t.alternator.model}${t.alternator.make ? ` (${t.alternator.make})` : ""}`, t.controller?.model && `bộ điều khiển ${t.controller.model}${t.controller.make ? ` (${t.controller.make})` : ""}`, t.genset?.model && `tổ máy tham chiếu ${t.genset.model}`].filter(Boolean).join(", ");
// io: as prep's.
export async function findPrep(key, dir, req, suppliers, io = {}) {
  const found = await sizesFor(key, req.bidName, io.doc), sizes = found.slice(0, MAX_SIZES), t = req.target?.engine?.model ? req.target : null;
  const one = t && sizes.length > 1 ? sizes.find((x) => x.label === t.size) || null : null;
  const info = await prep(key, dir, req, suppliers, one ? { size: one, sizes, find: true, only: true } : sizes.length > 1 ? { size: sizes[0], sizes, find: true } : null, io);
  if (sizes.length > 1 && !one) info.cap = sizes.map((x) => x.cap);
  // Tìm NCC must see every supplier in the system (not only those of the candidate rows), so as not to suggest them again.
  const cat = fs.readFileSync(path.join(dir, "catalog.md"), "utf8"), cut = cat.indexOf("\n\n# Nhà cung cấp trong hệ thống");
  fs.writeFileSync(path.join(dir, "catalog.md"), (cut >= 0 ? cat.slice(0, cut) : cat) + "\n\n" + suppliersMd(JSON.parse(fs.readFileSync(path.join(dir, "suppliers.json"), "utf8"))), "utf8");
  // The parts prep cut for Gợi ý no longer match catalog.md / input.md rewritten here (read guard 2026-11-12): gone, so
  // the agent cannot read a stale one. find-prompt.md reads input.md and the first lines of catalog.md.
  for (const f of fs.readdirSync(dir)) if (/^(catalog|input|ctl-lookup)-\d+\.md$|^read-order\.json$/.test(f)) fs.rmSync(path.join(dir, f));
  const watch = fs.existsSync(path.join(ROOT, "discover-watchlist.json")) ? JSON.parse(fs.readFileSync(path.join(ROOT, "discover-watchlist.json"), "utf8")) : [];
  const head = [
    `# Tìm NCC cho gói ${key}`, "",
    `Lệnh kiểm tra newCatalog.json: node "${SCRIPT}" find-check --dir .`,
    `Lệnh kiểm tra đã có: node "${path.join(ROOT, "discover.mjs")}" check "<tên công ty hoặc website>"`,
    "", ...(t ? [`## Tìm nhà cung cấp cho MỘT cấu hình đã gợi ý: #${t.rank || "?"}${t.size ? ` máy ${t.size}` : ""}`,
      `Cấu hình này chưa có nhà cung cấp nào trong hệ thống: ${targetText(t)}.`,
      `Chỉ tìm nhà cung cấp (hãng tổ máy, nhà máy lắp ráp, đại lý) chào tổ máy dùng ĐÚNG động cơ ${t.engine.model} ở công suất của gói${t.alternator?.model ? `, tốt nhất cùng đầu phát ${t.alternator.model}` : ""}${t.controller?.model ? ` và bộ điều khiển ${t.controller.model}` : ""}. Không tìm cấu hình khác.`,
      `Code gắn nhà cung cấp vào cấu hình này khi một dòng specTables của nó ghi cả model động cơ ${t.engine.model} và công suất (đầu phát khác ${t.alternator?.model || "—"} thì thành cấu hình mới). Trong find.json ghi rõ mỗi nhà cung cấp chào đúng những bộ phận nào của cấu hình.`, ""] : []),
    "## Công ty Khoa hay làm việc (tìm riêng theo tên trước)", ...watch.map((w) => `- ${w.name}${w.note ? ` (${w.note})` : ""}`), "", "",
  ].join("\n");
  const input = path.join(dir, "input.md");
  fs.writeFileSync(input, head + fs.readFileSync(input, "utf8"), "utf8");
  fs.writeFileSync(path.join(dir, "prompt.md"), fs.readFileSync(path.join(ROOT, "find-prompt.md"), "utf8"), "utf8");
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ origin: info.origin, cap: info.cap }), "utf8");
  return info;
}
// The power band of Tìm NCC (Khoa, 2026-11-12): the same as the candidates of catalog.md, NEAR_LOW (100% less the 0.5% of
// rounding) to NEAR_HIGH (120%; 140% up to 30 kVA, bandOf) of the tender's power; it was 95% to 140% (fitsCap) and 100% to
// 140% (rows).
const inBand = (x, cap) => { const b = bandOf(cap); return x >= cap.value * b.low && x <= cap.value * b.high + 1e-9; };
// A product line of the record that covers the tender's power, in the tender's unit (the band above: a line whose range
// reaches into it).
const capStr = (c) => (Array.isArray(c) ? c : c ? [c] : []).map((x) => `${x.value} ${x.unit}`).join(", ");
// cap may be a list (a tender of several sizes): a line that covers any of them.
export function fitsCap(rec, cap) {
  if (Array.isArray(cap)) return cap.some((c) => fitsCap(rec, c));
  if (!cap) return (rec.productLines || []).some((p) => p.power);
  return (rec.productLines || []).some((p) => p.power?.unit === cap.unit && p.power.min <= cap.value * bandOf(cap).high + 1e-9 && p.power.max >= cap.value * NEAR_LOW);
}
// The engine rows of a record at the tender's power (the band above, as mergeFind takes them): a product line alone
// fits the power but goes into no configuration (IB2600594596, 2026-11-06: Rehlko's tables named no engine).
export function engineRows(rec, cap) {
  const caps = (Array.isArray(cap) ? cap : [cap]).filter(Boolean);
  return CAT.build([rec]).engines.flatMap((e) => e.uses.filter((u) => !caps.length || caps.some((c) => inBand(rowPower(u, c), c))).map((u) => `${e.model}${u.genset ? ` (${u.genset})` : ""}`));
}
// newCatalog.json checked offline, the way addToCatalog will: records built with catalogRecords, then verify.mjs on a
// copy in <dir>/_check with the saved pages. For a supplier already in the system only its new parts are checked
// (its own pages are not here) and only its new product lines count for the power.
export async function findCheck(dir, suppliers, cap) {
  const file = path.join(dir, "newCatalog.json"), out = [];
  if (!fs.existsSync(file)) return [{ id: "", errors: ["chưa có newCatalog.json"] }];
  let entries; try { entries = JSON.parse(fs.readFileSync(file, "utf8")); } catch (e) { return [{ id: "", errors: [`newCatalog.json không phải JSON: ${e.message}`] }]; }
  const chk = path.join(dir, "_check");
  fs.rmSync(chk, { recursive: true, force: true }); fs.mkdirSync(path.join(chk, "cn"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, "verify.mjs"), path.join(chk, "verify.mjs"));
  const { checkRecord } = await import(pathToFileURL(path.join(chk, "verify.mjs")).href + `?${Date.now()}`);
  const readWeb = (f) => { const p = path.join(dir, f); return fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null; };
  const existing = new Map(suppliers.map((s) => [s.id, s]));
  for (const x of catalogRecords(entries, { existing, readWeb, today: new Date().toISOString().slice(0, 10) })) {
    if (x.error) { out.push({ id: x.id, from: x.from, errors: [x.error] }); continue; }
    for (const [f, txt] of Object.entries(x.files)) { fs.mkdirSync(path.dirname(path.join(chk, f)), { recursive: true }); fs.writeFileSync(path.join(chk, f), txt, "utf8"); }
    const own = new Set(x.nmap.values()), isOwn = (src) => Array.isArray(src) && src.length && src.every((n) => own.has(n));
    // status partial: "verified" asks for things of the whole record (website, a power line), checked again by addToCatalog.
    const rec = x.isNew ? x.rec : { ...x.rec, status: "partial", sources: x.rec.sources.filter((s) => own.has(s.n)), productLines: (x.rec.productLines || []).filter((p) => isOwn(p.src)),
      specTables: (x.rec.specTables || []).filter((t) => own.has(t.n)), controllers: (x.rec.controllers || []).filter((c) => isOwn(c.src)), strengths: [], certifications: [], contacts: [], vietnam: undefined, founded: null };
    out.push({ id: x.id, from: x.from, isNew: x.isNew, errors: checkRecord(rec, path.join(chk, "cn", `${x.id}.json`)).errors, fits: fitsCap(rec, cap), rows: engineRows(rec, cap), rec });
  }
  return out;
}
// Suppliers Tìm NCC added go into the suggested configurations in code, with no agent and no tokens (Khoa,
// 2026-11-01), from its table rows (web/catalog.js) for an engine of the origin asked for whose smallest rating is 100%
// to 120% of the tender's power (Khoa, 2026-11-02, band of 2026-11-12): a row with the engine (and, when both name one, the alternator) of
// a configuration already suggested adds the supplier under it; a supplier that joins none becomes a new configuration,
// marked fromFind, from its row closest to the power, with that supplier alone. The new one's only check is the power
// read from that row, left "unclear", since nothing else of the HSMT was compared with it. Every model and line is the
// row word for word.
const powerText = (p) => Object.entries(p || {}).map(([k, v]) => `${{ prime: "Prime", standby: "Standby", rated: "Định mức" }[k] || k} ${[v.kVA && `${v.kVA} kVA`, v.kW && `${v.kW} kW`].filter(Boolean).join(" / ")}`).join(", ");
export function mergeFind(result, records, { cap, origin, max = 5 } = {}) {
  const ids = new Set(records.map((r) => r.id)), keyOf = CAT.keyOf;
  // The row's smallest rating (prime when it gives both) is in the band: from 100% (less the rounding) to 120% of the tender's power.
  const near = (u) => !cap || inBand(rowPower(u, cap), cap);
  const lineOf = (u, model) => u.line || (u.lines?.rows || []).find((l) => keyOf(l).includes(keyOf(model))) || null;
  const configs = result.configs || (result.configs = []), out = { joined: [], created: [] };
  const o = originOfReq(origin), cn = cnSuppliers(records), rows = new Map();
  // G7 / G20: a supplier found outside the group joins no configuration (it stays in the supplier DB).
  for (const e of byOrigin(CAT.build(records).engines, o, cn, groupSuppliers(records, result.originGenset || o, (result.requirements || []).some((r) => r.sync), result.originScope === "parts", result.originBasis === "brand"))) {
    // Under "cn" a foreign engine comes only with the suppliers based in China that offer it.
    const viaCn = o === "cn" && CAT.originOf(e) === "other";
    for (const u of e.uses) {
      if (!ids.has(u.supplierId) || !near(u) || !lineOf(u, e.model) || (viaCn && !cn.has(u.supplierId))) continue;
      rows.set(u.supplierId, [...(rows.get(u.supplierId) || []), { e, u, d: cap ? Math.abs(rowPower(u, cap) - cap.value) : 0 }]);
    }
  }
  // The same configuration: the same engine, and the same alternator when both name one.
  const same = (c, { e, u }) => c.engine?.model && keyOf(c.engine.model) === e.key && (!c.alternator?.model || !u.other || keyOf(c.alternator.model) === keyOf(u.other));
  const mineOf = (r) => (rows.get(r.id) || []).sort((a, b) => a.d - b.d);
  // The controllers the supplier's pages name (controllers.mjs) are said too, as recorded.
  const entry = (r, { e, u }) => {
    const ctrls = [...new Set((r.controllers || []).filter((c) => c.model).map((c) => c.model))];
    return { supplierId: u.supplierId, n: u.n, line: lineOf(u, e.model), fromFind: true, why: `Nhà cung cấp mới tìm được (Tìm NCC): ${u.fromLine ? `datasheet tổ máy ${u.genset || ""} ghi động cơ ${e.model} (theo dòng sản phẩm của bản ghi; chữ trang tách cột nên không dòng nào ghi cả động cơ và công suất), dòng bảng ghi công suất` : `dòng bảng ghi động cơ ${e.model}`}${u.power ? ` (${powerText(u.power)})` : ""}.${ctrls.length ? ` Bộ điều khiển trên trang của nhà cung cấp: ${ctrls.join(", ")}.` : ""}` };
  };
  // Adds the supplier under every configuration it has a row for; true when there is one. A second run adds nothing twice.
  const join = (r) => {
    let found = false;
    for (const c of configs) {
      const x = mineOf(r).find((m) => same(c, m));
      if (!x) continue;
      found = true;
      c.suppliers = c.suppliers || [];
      if (!c.suppliers.some((s) => s.supplierId === r.id)) { c.suppliers.push(entry(r, x)); out.joined.push({ rank: c.rank, supplierId: r.id }); }
    }
    return found;
  };
  const listed = (r) => configs.some((c) => c.suppliers?.some((s) => s.supplierId === r.id));
  for (const r of records) join(r);
  for (const r of records) {
    const mine = mineOf(r);
    // A configuration made just before for another supplier found may already be this one's.
    if (!mine.length || listed(r) || join(r) || out.created.length >= max) continue;
    const { e, u } = mine[0], line = lineOf(u, e.model), src = { kind: "catalog", supplierId: u.supplierId, n: u.n, line };
    const c = {
      rank: Math.max(0, ...configs.map((x) => x.rank || 0)) + 1, fromFind: true,
      engine: { model: e.model, ...(e.make ? { make: e.make } : {}), src },
      ...(u.other ? { alternator: { model: u.other, src } } : {}),
      ...(u.genset ? { genset: { model: u.genset, src } } : {}),
      ...((ctl) => (ctl ? { controller: { model: ctl.model, make: ctl.brand, src } } : {}))(CAT.controllersIn(line).find((x) => x.model)),
      checks: [{ item: "Công suất", part: "genset", requirement: cap ? `khoảng ${cap.value} ${cap.unit}` : "", offered: powerText(u.power) || "—", sourceQuote: line, status: "unclear",
        note: "Bổ sung tự động từ Tìm NCC, không dùng AI: công suất nhỏ nhất ghi trong dòng bảng từ " + bandOf(cap).text + " công suất của gói. Các yêu cầu khác của HSMT chưa được đối chiếu (bấm Gợi ý lại nếu cần)." }],
      suppliers: [entry(r, mine[0])],
      gaps: ["Cấu hình bổ sung từ Tìm NCC: chưa đối chiếu từng yêu cầu kỹ thuật của HSMT.", ...(result.extra ? [`Chưa đối chiếu Yêu cầu khác: ${result.extra}`] : [])],
    };
    configs.push(c);
    out.created.push({ rank: c.rank, engine: e.model, supplierId: u.supplierId });
  }
  // The other suppliers found with a row for a configuration made here are added under it too.
  for (const r of records) join(r);
  return out;
}
// Reads configmatch/<key> and posts it back with the new suppliers merged in. No configmatch yet: nothing to merge into.
// Danh sách NCC sau khi Tìm NCC thêm `records` (bản mới thay bản cũ cùng id): đầu vào của đối chiếu cấu hình mới VÀ của quyết định
// bản chuẩn cho bước đó.
export const withFound = (suppliers, records) => [...suppliers.filter((s) => !records.some((r) => r.id === s.id)), ...records];
// Bản chuẩn của bước đối chiếu cấu hình mới: quyết LẠI trên danh sách đã có NCC vừa thêm (A2, soát #1299), không dùng quyết định
// của lượt Tìm NCC lập TRƯỚC khi agent thêm NCC (NCC mới chưa vào bản chuẩn → cổng báo "new" → đường cũ, K4). Cờ tắt: null như main.
async function mergeFindIntoConfig(key, records, { cap, origin, suppliers = records }) {
  const prev = await doc("configmatch", key);
  if (!prev?.result) return null;
  const whole = JSON.parse(JSON.stringify(prev.result));
  // A tender of several sizes: each size's suggestion with its own power (Gợi ý nhiều cỡ máy).
  const parts = whole.sizes ? whole.sizes.filter((x) => x.result).map((x) => ({ result: x.result, cap: x.cap, label: x.label, size: x })) : [{ result: whole, cap: Array.isArray(cap) ? null : cap }];
  const outs = [], all = withFound(suppliers, records);
  let stdRun, ctlRun;
  for (const part of parts) {
    const result = part.result, out = mergeFind(result, records, { cap: part.cap, origin: result.origin || whole.origin || origin });
    // The same object: out.checked is set below, after the push (it was lost in a copy, 2026-11-06).
    out.label = part.label; outs.push(out);
    if (!out.joined.length && !out.created.length) continue;
    out.touched = true;
    const at = new Date().toISOString().slice(0, 16).replace("T", " ");
    // Soát #1634 L2: câu "bổ sung / thêm" viết SAU rankConfigs (dropNotMet có thể bỏ cấu hình vừa thêm / vừa bổ sung NCC).
    const noteAt = (result.notes || (result.notes = [])).length;
    // The new configurations are checked against the stored requirements by a small agent (Khoa, 2026-11-02).
    if (out.created.length) {
      // MỘT quyết định cho mọi cỡ máy của gói, lập khi có cấu hình mới cần đối chiếu.
      if (stdRun === undefined) stdRun = await stdRunOf(all);
      // Bản chuẩn BĐK (cờ GENBID_STD_CTL, mặc định bật, "0" tắt): cũng quyết LẠI trên danh sách có NCC vừa thêm, một lần cho mọi cỡ.
      if (ctlRun === undefined) ctlRun = await ctlRunOf(all);
      if (ctlRun?.note) console.log(`${key}: ${ctlRun.note}`);
      // N5 (soát #1305): quyết định lại ra đường cũ thì câu ghi chú vào kết quả của cỡ máy này (như stdNote của lượt Gợi ý), không
      // chỉ vào log. Cờ tắt: stdRun null, không ghi gì.
      // S4: câu lý do của cổng ở kết quả đã lưu được thay bằng câu của quyết định này (gỡ câu "đường cũ" cũ khi nay dùng được bản chuẩn).
      if (stdRun) result.notes = SE.withGateNote(result.notes, stdRun.note);
      out.checked = await checkNewConfigs(key, result, out.created.map((c) => c.rank), all, part.cap, part.size && whole.sizes.length > 1 ? { size: part.size, sizes: whole.sizes } : null, { stdRun, ctlRun }).catch((e) => ({ error: e.message }));
      result.notes.push(out.checked.error ? `Chưa đối chiếu được cấu hình mới với HSMT: ${out.checked.error}` : `Đã đối chiếu ${out.checked.checked} cấu hình mới với ${result.requirements.length} yêu cầu của HSMT${out.checked.problems ? `, ${out.checked.problems} điểm chưa khớp nguồn` : ""}.`);
      // Read guard of the check run (catalog parts read whole, a run stopped half-way).
      for (const n of out.checked.readNotes || []) result.notes.push(`Đối chiếu cấu hình Tìm NCC: ${n}`);
    }
    const keyOf = new Map((result.configs || []).map((c) => [c.rank, dropKey(c)]));
    rankConfigs(result);
    findAfterRank(result, out, keyOf);
    result.notes.splice(noteAt, 0, `Tìm NCC lúc ${at} UTC: ${mergeText(out)}, bằng code từ dòng bảng của nhà cung cấp.`);
  }
  if (outs.some((o) => o.touched)) await post([{ coll: "configmatch", id: key, data: { ...prev, at: new Date().toISOString(), result: whole } }]);
  if (!whole.sizes) return outs[0];
  // One summary for the sizes: mergeText reads joined / created / checked; each line says its size.
  return { joined: outs.flatMap((o) => o.joined.map((j) => ({ ...j, label: o.label }))), created: outs.flatMap((o) => o.created.map((c) => ({ ...c, label: o.label }))), checked: outs.reduce((a, o) => ({ checked: a.checked + (o.checked?.checked || 0) }), { checked: 0 }),
    gone: outs.reduce((a, o) => a + (o.gone || 0), 0), touched: outs.some((o) => o.touched) };
}
// Soát #1634 L2: sau rankConfigs, `joined` / `created` của mergeFind chỉ còn cấu hình còn trong danh sách (hạng mới); cấu hình vừa thêm /
// vừa bổ sung NCC mà dropNotMet bỏ thì đếm ở `gone` (mergeText nói "bị bỏ vì không đạt"). `keyOf`: hạng trước rankConfigs → dropKey.
export function findAfterRank(result, out, keyOf) {
  const rankOf = new Map((result.configs || []).map((c) => [dropKey(c), c.rank])), dropped = new Set((result.dropped || []).map((d) => d.dkey));
  let gone = 0;
  const keep = (x) => { const k = keyOf.get(x.rank); if (k && rankOf.has(k)) { x.rank = rankOf.get(k); return true; } if (k && dropped.has(k)) { gone++; return false; } return true; };
  out.joined = out.joined.filter(keep);
  out.created = out.created.filter(keep);
  out.gone = gone;
  return out;
}
// Tìm NCC: the configurations made in code for the suppliers found have only their power read. A small agent
// (check-prompt.md) checks each against the requirements stored with the suggestion, reading only those
// configurations and the figures of their models; check() verifies its answer as for Gợi ý.
// io: { stdRun } = quyết định bản chuẩn của lượt (cùng quyết định với prep của lượt đó, mục 2 buoc-5-truoc-khi-bat; null / cờ tắt =
// đường cũ như main), { hsmtTextOf, catalogMd } để test thay.
export async function checkNewConfigs(key, result, ranks, suppliers, cap, sizing = null, io = {}) {
  const { stdRun = null, ctlRun = null, hsmtTextOf: readHsmt = hsmtTextOf, catalogMd: catalogOf = catalogMd } = io;
  const std = SE.stdEngineOn() && stdRun?.std ? stdRun.std : null;
  // Bản chuẩn BĐK (việc C bước 2): cùng tệp ctl-std.json như lượt Gợi ý, cho `check --dir .` của agent và mergeChecked.
  const ctlStd = SC.stdCtlOn() && ctlRun?.std ? ctlRun.std : null;
  const mine = (result.configs || []).filter((c) => ranks.includes(c.rank) && c.engine?.model);
  if (!mine.length) return { checked: 0 };
  if (!result.requirements?.length) throw new Error("gợi ý trước không có danh sách yêu cầu");
  const dir = path.join(os.tmpdir(), "genbid-findcheck", key);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, "web"), { recursive: true });
  try {
    const { text } = await readHsmt(key);
    fs.writeFileSync(path.join(dir, "hsmt.txt"), text, "utf8");
    const cat = CAT.build(suppliers), focus = new Set(mine.map((c) => CAT.keyOf(c.engine.model)));
    const { md, ctlMd, shown } = catalogOf(cat, cap, hintsOf(text, result.extra || "", sizing), { suppliers, origin: "all", focus, ...(std ? { std } : {}) });
    // Parts under the Read limit and the order to read them, as for Gợi ý (read guard 2026-11-12: this catalog.md was
    // written whole, 100–150 thousand characters, over the limit).
    const catFiles = writeForRead(dir, "catalog.md", md + "\n\n" + suppliersMd(suppliers.filter((s) => shown.has(s.id))));
    fs.writeFileSync(path.join(dir, "read-order.json"), JSON.stringify(catFiles), "utf8");
    if (ctlMd) fs.writeFileSync(path.join(dir, "controllers.md"), ctlMd, "utf8");
    fs.writeFileSync(path.join(dir, "suppliers.json"), JSON.stringify(suppliers), "utf8");
    SC.writeRunFile(dir, ctlStd);
    fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ origin: result.origin || "all", ...(result.originBasis ? { basis: result.originBasis } : {}), ...(sizing ? { sizing } : {}) }), "utf8");
    fs.writeFileSync(path.join(dir, "result.json"), JSON.stringify({ requirements: result.requirements, configs: mine.map(({ checks, ...c }) => ({ ...c, checks: [] })) }, null, 1), "utf8");
    fs.writeFileSync(path.join(dir, "prompt.md"), fs.readFileSync(path.join(ROOT, "check-prompt.md"), "utf8").replace("<check>", `node "${SCRIPT}" check --dir .`) + formulasMd(), "utf8");
    const r = await runClaude(dir, agentInput(dir, "điền checks cho các cấu hình trong result.json, chỉ sửa result.json"), "config");
    fs.writeFileSync(path.join(os.tmpdir(), `genbid-findcheck-${key}.log`), `${r.stdout || ""}\n${r.stderr || ""}`, "utf8");
    const g = RG.guardRun(dir, r.stdout || "");
    if (g.notes.length) console.log(`${key}: CHỐT ĐỌC (đối chiếu Tìm NCC) — ${g.notes.join(" | ")}`);
    // A run stopped half-way: its checks are not taken (the configurations stay "chưa đối chiếu").
    if (RG.stoppedNote(g.end, r.error?.message || "")) return { checked: 0, problems: 0, readNotes: g.notes };
    const got = JSON.parse(fs.readFileSync(path.join(dir, "result.json"), "utf8"));
    return { ...mergeChecked(result, got, { hsmtText: text, suppliers, origin: result.origin, ctlStd, sizing }), readNotes: g.notes };
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
// `byCode` marks a requirement / check the CODE wrote (its source is the code's rule, not a quote), so check() does
// not ask it for a quote. Only the code sets it: whatever the agent wrote (result.json) loses it before check().
export function stripAgentCodeFlags(list) {
  for (const x of list || []) { delete x.byCode; for (const p of x.parts || []) delete p.byCode; }
  return list;
}
// The agent's checks (and controller) for the configurations of `got`, verified by check() and put back by rank.
// Only checks and the controller are taken: the engine, alternator, genset and suppliers stay as the code made them.
export function mergeChecked(result, got, { hsmtText, suppliers, origin, ctlStd = null, sizing = null }) {
  const byRank = new Map((result.configs || []).map((c) => [c.rank, c]));
  const sub = { requirements: JSON.parse(JSON.stringify(result.requirements || [])), configs: [] };
  for (const g of got.configs || []) {
    const c = byRank.get(g.rank);
    if (!c || !Array.isArray(g.checks) || !g.checks.length) continue;
    sub.configs.push({ ...JSON.parse(JSON.stringify(c)), checks: stripAgentCodeFlags(g.checks),...(g.controller?.model ? { controller: g.controller } : {}) });
  }
  if (!sub.configs.length) return { checked: 0, problems: 0 };
  const { result: done, problems } = check(sub, { hsmtText, suppliers, readWeb: () => null, origin: origin || "all", basis: result.originBasis, sizing, stdOther: result.stdOther || null, ...(ctlStd ? { ctlStd } : {}) });
  let checked = 0;
  for (const c of done.configs) {
    const old = byRank.get(c.rank);
    if (!old) continue;
    Object.assign(old, { checks: c.checks, findChecked: true, gaps: (old.gaps || []).filter((g) => !/chưa đối chiếu từng yêu cầu/.test(g)) });
    if (c.controller) old.controller = c.controller;
    checked++;
  }
  return { checked, problems: problems.length };
}
// Gợi ý lại must not lose what Tìm NCC added (Khoa, 2026-11-12: IB2600594596 lost a configuration and a supplier found
// that way). After the run's result is checked, what the last result of the same size got from Tìm NCC (fromFind) is
// put back in code, with no agent: (1) a supplier found, under a configuration the new result has too (the same engine,
// and the same alternator when both name one, as mergeFind), joins it; (2) a configuration found that the new result
// has no equal of is kept whole, its suppliers and checks, then checked again by check() like every configuration of the
// run, so it meets the same rules (origin, G7 / G20 group, Việt Nam, sources); (3) nothing comes back for a supplier no
// longer in `suppliers` (a supplier excluded on the web is not in it), out of the origin group, or whose table row is
// gone, nor for a configuration left with no supplier or whose engine / genset table row is gone. A configuration kept is
// marked keptFind and is outside the 2-per-make limit of rankConfigs. When the requirements differ from the last run's,
// the kept configuration says its checks are of the last reading of the HSMT; none is made "met" for it. A second run
// adds nothing twice. Returns { configs, suppliers, dropped } and changes `result` only when something comes back.
export function keepFound(result, prevResult, { suppliers = [], origin, hsmtText = "", readWeb = () => null, basis, sized = false, sizing = null, cap = null, reqHash = "", ctlStd = null } = {}) {
  suppliers = usableSuppliers(suppliers);
  const out = { configs: 0, suppliers: 0, dropped: [] };
  const oldCfgs = (prevResult?.configs || []).filter((c) => c && c.engine?.model);
  if (!oldCfgs.some((c) => c.fromFind || isWebCfg(c) || (c.suppliers || []).some((s) => s.fromFind))) return out;
  const configs = result.configs || (result.configs = []), sup = new Map(suppliers.map((s) => [s.id, s])), keyOf = CAT.keyOf;
  const o = originOfReq(result.origin || origin), cn = cnSuppliers(suppliers);
  const grp = groupSuppliers(suppliers, result.originGenset || o, (result.requirements || []).some((r) => r.sync), result.originScope === "parts", result.originBasis === "brand");
  const squash = (x) => norm(x).replace(/\s/g, "");
  const sameCfg = (a, b) => a.engine?.model && b.engine?.model && keyOf(a.engine.model) === keyOf(b.engine.model) && (!a.alternator?.model || !b.alternator?.model || keyOf(a.alternator.model) === keyOf(b.alternator.model));
  // The same HSMT reading: the same reqHash when both have one (the agent words the requirements anew each run, so the
  // texts are not compared), else the same requirement codes.
  const reqKey = (r) => r.code || norm(r.item || "");
  const mine = new Set((result.requirements || []).map(reqKey)), was = new Set((prevResult.requirements || []).map(reqKey));
  const sameReq = prevResult.reqHash && reqHash ? prevResult.reqHash === reqHash : mine.size === was.size && [...mine].every((k) => was.has(k));
  // A supplier entry the new run can still stand behind: in the system, in the origin group, not in Việt Nam, its table
  // row still there. (A row that does not name the engine is mergeFind's too, from the product line; check() flags it.)
  // Its flags are written again the way check() writes them.
  const entryFor = (c, s) => {
    const r = sup.get(s.supplierId);
    if (!r || (grp && !grp.has(r.id)) || r.country === "VN") return null;
    if (o === "cn" && CAT.originIn(`${c.engine.model} ${c.engine.make || ""}`, c.engine.model) === "other" && !cn.has(r.id)) return null;
    const t = (r.specTables || []).find((x) => x.n === Number(s.n) && x.rows.some((l) => norm(l) === norm(s.line)));
    if (!t) return null;
    const row = squash([...(t.header || []), s.line, t.title].join(" "));
    const e = { ...JSON.parse(JSON.stringify(s)), fromFind: true };
    delete e.unverified;
    e.hasAlternator = !!c.alternator?.model && row.includes(squash(c.alternator.model));
    const ck = c.controller?.model && keyOf(c.controller.model);
    e.hasController = !!ck && (row.includes(squash(c.controller.model)) || (r.controllers || []).some((x) => x.model && keyOf(x.model) === ck));
    return e;
  };
  // (1) suppliers found, under a configuration the new result has too.
  const sups = [];
  for (const old of oldCfgs) for (const s of old.suppliers || []) {
    if (!s.fromFind) continue;
    for (const c of configs) {
      if (!sameCfg(c, old) || (c.suppliers || []).some((x) => x.supplierId === s.supplierId)) continue;
      const e = entryFor(c, s);
      if (!e) { out.dropped.push(`${s.supplierId}: dòng bảng hoặc nhóm xuất xứ không còn`); continue; }
      (c.suppliers = c.suppliers || []).push(e); sups.push(`${s.supplierId} vào ${c.engine.model}`);
    }
  }
  out.suppliers = sups.length;
  // (2) configurations found that the new result has no equal of: checked again as a sub-result with the run's own requirements.
  const keep = [];
  for (const old of oldCfgs.filter((x) => x.fromFind && !configs.some((c) => sameCfg(c, x)))) {
    const c = JSON.parse(JSON.stringify(old));
    c.rank = Math.max(0, ...configs.map((x) => x.rank || 0), ...keep.map((x) => x.rank)) + 1;
    c.fromFind = true; c.keptFind = true;
    // The table rows its engine and genset were taken from must still be there (a page of an internet find is not kept).
    const rowThere = (x) => !x || (x.kind === "catalog" && (sup.get(x.supplierId)?.specTables || []).some((t) => t.n === Number(x.n) && t.rows.some((l) => norm(l) === norm(x.line))));
    if (!rowThere(c.engine.src) || !rowThere(c.genset?.src) || !c.engine.src) { out.dropped.push(`cấu hình ${c.engine.model}: dòng bảng nguồn không còn`); continue; }
    c.suppliers = (c.suppliers || []).map((s) => entryFor(c, s) || (out.dropped.push(`${s.supplierId}: không giữ cho cấu hình ${c.engine.model}`), null)).filter(Boolean);
    if (!c.suppliers.length) { out.dropped.push(`cấu hình ${c.engine.model}: không còn nhà cung cấp`); continue; }
    if (!keep.some((x) => sameCfg(x, c))) keep.push(c);
  }
  // (4) configurations the agent took from internet pages (Khoa, 2026-11-12, IB2600594596: Rehlko D440, 1st at 05:05Z,
  // gone at 13:00Z as the agent searched anew): one that stood 1st–3rd when found (webRank) and the new result has no
  // equal of is kept, at most WEB_KEEP a size, its pages read from where they were saved (savePages: the supplier DB's
  // source of the same URL, else genbid-work/config-web); a page saved nowhere leaves its checks unclear, as before.
  // It need not have a supplier (the agent's find may name none). Kept again on every later run that does not choose it.
  const webKeep = [];
  for (const old of oldCfgs.filter((x) => isWebCfg(x) && !x.fromFind && (x.webRank ?? x.rank) <= 3 && !configs.some((c) => sameCfg(c, x))).sort((a, b) => (a.webRank ?? a.rank) - (b.webRank ?? b.rank))) {
    if (webKeep.length >= WEB_KEEP || [...keep, ...webKeep].some((x) => sameCfg(x, old))) continue;
    const c = JSON.parse(JSON.stringify(old));
    c.webRank = old.webRank ?? old.rank;
    c.rank = Math.max(0, ...configs.map((x) => x.rank || 0), ...keep.map((x) => x.rank), ...webKeep.map((x) => x.rank)) + 1;
    c.keptWeb = true;
    for (const part of PARTS) if (c[part]?.src?.kind === "internet") c[part].src = savedSrc(c[part].src, suppliers);
    // Only when the engine's page can be read again (Khoa / điều phối 2026-11-12): a configuration of a run before pages
    // were saved would come back all "unclear" and could rank above ones with a "not met". The alternator's or the
    // controller's page missing leaves those checks unclear, as ever.
    if (c.engine.src?.kind === "internet" && !readWeb(c.engine.src.file)) { out.dropped.push(`cấu hình ${c.engine.model}: trang nguồn của động cơ không còn bản lưu`); continue; }
    c.suppliers = (c.suppliers || []).map((s) => entryFor(c, s) || (out.dropped.push(`${s.supplierId}: không giữ cho cấu hình ${c.engine.model}`), null)).filter(Boolean).map((s) => { if (!old.suppliers?.find((x) => x.supplierId === s.supplierId)?.fromFind) delete s.fromFind; return s; });
    // None left (its row was read again since): the supplier whose saved page it was, with a table row of this engine
    // (a fromLine row too), as mergeFind would join it.
    if (!c.suppliers.length) {
      for (const id of new Set(PARTS.map((p) => c[p]?.src?.saved?.supplierId).filter(Boolean))) {
        const rec = sup.get(id), u = rec && CAT.build([rec]).engines.find((e) => e.key === keyOf(c.engine.model))?.uses.find((x) => x.line);
        const e = u && entryFor(c, { supplierId: id, n: u.n, line: u.line });
        if (e) { delete e.fromFind; c.suppliers.push(e); }
      }
    }
    webKeep.push(c);
  }
  const names = [], webNames = [];
  if (keep.length || webKeep.length) {
    const all = [...keep, ...webKeep], web = new Set(webKeep.map((x) => x.rank));
    const sub = { requirements: JSON.parse(JSON.stringify(result.requirements || [])), configs: all };
    // ctlStd: bản chuẩn BĐK của CÙNG lượt (checkDir, việc C bước 2) để cấu hình giữ lại được chấm cùng thước; null = như main.
    const { result: done } = check(sub, { hsmtText, suppliers, readWeb, origin, basis, sized, sizing, cap, stdOther: result.stdOther || null, ...(ctlStd ? { ctlStd } : {}) });
    for (const k of all) if (!done.configs.some((c) => c.rank === k.rank)) out.dropped.push(`cấu hình ${k.engine.model}: bị bỏ khi kiểm lại theo luật của lượt này`);
    for (const c of done.configs) {
      if (web.has(c.rank)) {
        c.keptWeb = true; c.webRank = webKeep.find((x) => x.rank === c.rank).webRank;
        if (!sameReq) c.gaps = [...(c.gaps || []), "Các điểm đối chiếu của cấu hình này là của lần đọc HSMT trước (yêu cầu lượt này khác): bấm Gợi ý lại hoặc Tìm NCC để đối chiếu."];
        configs.push(c); webNames.push(`${c.engine.model}`);
        continue;
      }
      if (!c.suppliers?.length) { out.dropped.push(`cấu hình ${c.engine?.model}: không còn nhà cung cấp`); continue; }
      c.fromFind = true; c.keptFind = true;
      if (!sameReq) c.gaps = [...(c.gaps || []), "Các điểm đối chiếu của cấu hình này là của lần đọc HSMT trước (yêu cầu lượt này khác): bấm Tìm NCC lại để đối chiếu."];
      configs.push(c); names.push(`${c.engine.model}`);
    }
    out.configs = names.length;
    out.web = webNames.length;
  }
  if (out.configs || out.suppliers) {
    result.notes = [...(result.notes || []), `Giữ lại từ Tìm NCC lần trước (không chạy lại agent): ${[out.configs && `${out.configs} cấu hình (${names.join(", ")})`, out.suppliers && `${out.suppliers} nhà cung cấp (${sups.join(", ")})`].filter(Boolean).join("; ")}.${out.configs && !sameReq ? " Yêu cầu lượt này khác lượt trước nên điểm đối chiếu của cấu hình giữ lại là của lần đọc trước." : ""}`];
  }
  if (out.web) {
    result.notes = [...(result.notes || []), `Giữ lại cấu hình tìm trên internet ở lượt trước (không chạy lại agent, đối chiếu lại với trang đã lưu): ${webNames.join(", ")}.${!sameReq ? " Yêu cầu lượt này khác lượt trước nên điểm đối chiếu của cấu hình giữ lại là của lần đọc trước." : ""}`];
  }
  if (out.configs || out.suppliers || out.web) rankConfigs(result);
  return out;
}
// ---------- pages of internet finds kept for the next run (Khoa 2026-11-12, "làm thêm phần lưu trang") ----------
// A configuration the agent took from an internet page names it as src { kind: "internet", url, file: "web/N.txt" } of
// the run's folder, which the next run deletes. savePages keeps each page of the configurations chosen: a page whose URL
// is a source of a supplier record (addToCatalog put it there, suppliers/sources/<id>/<n>.md) is that source; any other
// is copied to genbid-work/config-web/<key>/<size>/<sha1 of URL>.txt (outside git; at most WEB_PAGES a size and
// WEB_MAX_BYTES a page). src.saved records where (a few bytes in configmatch, never the page itself: egress).
export const WEB_KEEP = 2, WEB_PAGES = 12, WEB_MAX_BYTES = 2 * 1024 * 1024;
const CONFIG_WEB = process.env.GENBID_CONFIG_WEB || path.join(path.dirname(TOKEN_FILE), "genbid-work", "config-web");
const isWebCfg = (c) => PARTS.some((p) => c?.[p]?.src?.kind === "internet");
const urlKey = (u) => String(u || "").trim().replace(/^https?:\/\//i, "").replace(/\/$/, "").toLowerCase();
// R269: khoá TÊN TỆP trang lưu: chỉ host hạ chữ thường (đường dẫn phân biệt hoa thường: /ModelA.pdf ≠ /modela.pdf). `urlKey` (hạ cả
// đường dẫn) chỉ còn để khớp URL với nguồn của NCC (lỏng như cũ). Tệp đã lưu đọc theo `src.saved` nên tên cũ vẫn đọc được.
export const fileUrlKey = (u) => String(u || "").trim().replace(/^https?:\/\//i, "").replace(/\/$/, "").replace(/^[^/?#]*/, (h) => h.toLowerCase());
const pageUrl = (txt) => ((txt || "").split("\n", 1)[0] || "").replace(/^URL:\s*/, "").trim();
// The supplier record's source of this URL with its page saved in the repo. One URL may be saved twice, read apart
// differently (Rehlko d440-0525.pdf: n 2003 and 2008): the one holding `quote` first.
export function catalogPageOf(suppliers, url, sourcesDir = path.join(ROOT, "sources"), quote = "") {
  const k = urlKey(url), found = [];
  if (!k) return null;
  for (const s of suppliers || []) for (const x of s?.sources || []) {
    const f = path.join(sourcesDir, String(s.id), `${x.n}.md`);
    if (urlKey(x.url) === k && fs.existsSync(f)) found.push({ supplierId: s.id, n: x.n, f });
  }
  const q = quote ? norm(quote) : "", hit = (q && found.find((x) => norm(fs.readFileSync(x.f, "utf8")).includes(q))) || found[0];
  return hit ? { supplierId: hit.supplierId, n: hit.n } : null;
}
// A kept configuration's src: the file name check() reads through savedReader.
export function savedSrc(src, suppliers, sourcesDir) {
  const out = { ...src }, at = src.saved && typeof src.saved === "object" ? src.saved : !src.saved ? catalogPageOf(suppliers, src.url, sourcesDir, src.quote) : null;
  if (at) { out.saved = at; out.file = `catalog:${at.supplierId}/${at.n}`; }
  else if (typeof src.saved === "string") out.file = `saved:${src.saved}`;
  return out;
}
// readWeb for kept configurations: "saved:<key>/<size>/<hash>.txt" under config-web, "catalog:<id>/<n>" a supplier
// source; nothing outside those folders.
export function savedReader({ root = CONFIG_WEB, sourcesDir = path.join(ROOT, "sources") } = {}) {
  const inside = (base, rel) => { const p = path.resolve(base, rel); return p.startsWith(path.resolve(base) + path.sep) ? p : null; };
  return (f) => {
    const m = /^(saved|catalog):(.+)$/.exec(String(f || ""));
    if (!m) return null;
    const p = m[1] === "saved" ? inside(root, m[2]) : (/^[\w.-]+\/\d+$/.test(m[2]) ? inside(sourcesDir, `${m[2]}.md`) : null);
    return p && fs.existsSync(p) ? fs.readFileSync(p, "utf8") : null;
  };
}
// keepFound of an older result into a copy of the current one, size by size (restore-web): { result, lines }.
export function restoreWeb(current, older, { suppliers = [], hsmtText = "", root, sourcesDir, origin = "all" } = {}) {
  const result = JSON.parse(JSON.stringify(current || {})), lines = [], readWeb = savedReader({ ...(root ? { root } : {}), ...(sourcesDir ? { sourcesDir } : {}) });
  const pairs = result.sizes ? result.sizes.map((s) => [s, s.result, older?.sizes?.find((x) => sameSize(x, s))?.result]) : [[null, result, older?.sizes ? null : older]];
  for (const [s, cur, prev] of pairs) {
    if (!cur || !prev) continue;
    const before = (cur.configs || []).length;
    const k = keepFound(cur, prev, { suppliers, origin: cur.originAuto?.origin || result.originAuto?.origin || cur.origin || result.origin || origin, hsmtText, readWeb, basis: cur.originBasis, sized: !!result.sizes, reqHash: cur.reqHash || "" });
    const label = s ? `máy ${s.label}: ` : "";
    if (!k.web && !k.configs && !k.suppliers) { lines.push(`${label}không có gì để khôi phục${k.dropped.length ? ` (${k.dropped.join("; ")})` : ""}`); continue; }
    for (const c of (cur.configs || []).filter((c) => c.keptWeb || c.keptFind)) {
      const st = {}; for (const x of c.checks || []) st[x.status] = (st[x.status] || 0) + 1;
      const unread = PARTS.filter((p) => c[p]?.unverified).map((p) => `${p} ${c[p].model}`);
      lines.push(`${label}#${c.rank} ${c.engine?.model}${c.genset?.model ? ` / ${c.genset.model}` : ""} (${c.keptWeb ? "internet" : "Tìm NCC"}; nguồn: ${PARTS.filter((p) => c[p]?.src?.file).map((p) => `${p} ${c[p].src.file}`).join(", ")}) — ${JSON.stringify(st)}; NCC: ${(c.suppliers || []).map((x) => x.supplierId).join(", ") || "không"}${unread.length ? `; chưa đối chiếu được nguồn: ${unread.join(", ")}` : ""}`);
    }
    lines.push(`${label}${before} → ${(cur.configs || []).length} cấu hình${k.dropped.length ? `; bỏ: ${k.dropped.join("; ")}` : ""}`);
  }
  return { result, lines };
}
export const sizeTag = (size) => (size ? `${size.kva ?? size.cap?.value}${size.kva != null ? "kVA" : size.cap?.unit || ""}`.replace(/[^\w.-]/g, "") : "all");
// Keeps the pages of the configurations in `result` (src.saved), webRank on each configuration the agent took from the
// internet, and removes the pages of that size no configuration points at any more. Returns { catalog, saved, skipped }.
// R270: `deferPrune: true` thì KHÔNG xoá trang cũ ngay; trả `out.prune()` để gọi sau khi kết quả mới đã đăng thành công
// (đăng lỗi thì kết quả cũ trên web vẫn đọc được trang của nó).
export function savePages(result, dir, { key, size = null, suppliers = [], root = CONFIG_WEB, sourcesDir = path.join(ROOT, "sources"), deferPrune = false } = {}) {
  const out = { catalog: 0, saved: 0, skipped: [] }, rel = `${String(key).replace(/[^\w-]/g, "")}/${sizeTag(size)}`, folder = path.join(root, rel), used = new Set();
  for (const c of result.configs || []) {
    if (isWebCfg(c) && c.webRank == null) c.webRank = c.rank;
    for (const part of PARTS) {
      const src = c[part]?.src;
      if (src?.kind !== "internet") continue;
      if (typeof src.saved === "string") { used.add(path.basename(src.saved)); continue; }
      if (src.saved) continue;
      const txt = src.file && /^web\/\d+\.txt$/.test(src.file) && fs.existsSync(path.join(dir, src.file)) ? fs.readFileSync(path.join(dir, src.file), "utf8") : null;
      // The supplier DB's copy only when it holds the quote (the run's own page may be read apart otherwise).
      const url = src.url || pageUrl(txt), cat = catalogPageOf(suppliers, url, sourcesDir, src.quote);
      const holds = cat && (!src.quote || norm(fs.readFileSync(path.join(sourcesDir, String(cat.supplierId), `${cat.n}.md`), "utf8")).includes(norm(src.quote)));
      if (cat && (holds || !txt)) { src.saved = cat; out.catalog++; continue; }
      if (!txt) { out.skipped.push(`${part} ${c[part].model}: không có trang`); continue; }
      if (Buffer.byteLength(txt) > WEB_MAX_BYTES) { out.skipped.push(`${part} ${c[part].model}: trang quá lớn`); continue; }
      const name = `${createHash("sha1").update(fileUrlKey(url) || txt).digest("hex").slice(0, 12)}.txt`;
      if (!used.has(name) && used.size >= WEB_PAGES) { out.skipped.push(`${part} ${c[part].model}: quá ${WEB_PAGES} trang`); continue; }
      fs.mkdirSync(folder, { recursive: true });
      if (!used.has(name)) { fs.writeFileSync(path.join(folder, name), txt, "utf8"); out.saved++; }
      used.add(name); src.saved = `${rel}/${name}`;
    }
  }
  const prune = () => { if (fs.existsSync(folder)) for (const f of fs.readdirSync(folder)) if (!used.has(f)) fs.rmSync(path.join(folder, f), { force: true }); };
  if (deferPrune) out.prune = prune; else prune();
  return out;
}
// Soát #1634 L2: `gone` (findAfterRank) = cấu hình vừa thêm / vừa bổ sung NCC mà bị bỏ vì không đạt yêu cầu bắt buộc.
export const mergeText = (m) => (!m ? "chưa có cấu hình gợi ý để bổ sung (bấm Gợi ý)" : !m.joined.length && !m.created.length && !m.gone ? "không có dòng bảng nào đúng công suất và xuất xứ để bổ sung vào cấu hình" : [m.gone && `${m.gone} cấu hình vừa thêm / bổ sung bị bỏ vì không đạt yêu cầu bắt buộc (xem "Đã bỏ")`, m.joined.length && `bổ sung ${m.joined.map((j) => `${j.supplierId} vào cấu hình #${j.rank}${j.label ? ` máy ${j.label}` : ""}`).join(", ")}`, m.created.length && `thêm ${m.created.length} cấu hình mới${m.checked?.checked ? ` (đã đối chiếu HSMT ${m.checked.checked} cấu hình)` : " (chưa đối chiếu đủ HSMT)"}, mỗi cấu hình chỉ có nhà cung cấp vừa tìm được (${m.created.map((c) => c.supplierId).join(", ")})`].filter(Boolean).join("; "));

async function find(req, suppliers) {
  const key = req.key, tried = [];
  const done = ({ result, error }) => {
    const at = new Date().toISOString();
    const reqData = { notifyNo: req.notifyNo || key, bidName: req.bidName, origin: req.origin, extra: req.extra, ...(req.target ? { target: req.target } : {}), requestedAt: req.requestedAt, by: req.by, from: req.from, doneAt: at, error: error || "" };
    return post([...(result ? [{ coll: "findmatch", id: key, data: { at, result } }] : []), { coll: "findreq", id: key, data: JSON.parse(JSON.stringify(reqData)) }]);
  };
  try {
    // Bản chuẩn: MỘT quyết định cho mọi máy tìm của lượt Tìm NCC (buoc-5-truoc-khi-bat mục 2). Đối chiếu cấu hình mới sau khi agent
    // thêm NCC quyết lại trên danh sách có NCC mới (mergeFindIntoConfig, A2 soát #1299).
    const stdRun = await stdRunOf(suppliers);
    for (const engine of FIND_ENGINES) {
      const dir = path.join(os.tmpdir(), "genbid-find", `${key}-${engine}`);
      fs.rmSync(dir, { recursive: true, force: true });
      try {
        const { cap, origin } = await findPrep(key, dir, req, suppliers, { stdRun });
        const r = await (engine === "gemini" ? runGemini(dir, FIND_INPUT) : runClaude(dir, FIND_INPUT));
        fs.writeFileSync(path.join(os.tmpdir(), `genbid-find-${key}-${engine}.log`), `${r.stdout || ""}\n${r.stderr || ""}`, "utf8");
        if (r.error && !fs.existsSync(path.join(dir, "newCatalog.json"))) { tried.push({ engine: ENGINE[engine], error: r.error }); continue; }
        const checked = await findCheck(dir, suppliers, cap), fit = checked.filter((c) => !c.errors.length && c.fits);
        const info = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, "find.json"), "utf8")); } catch { return {}; } })();
        const dropped = checked.filter((c) => !fit.includes(c)).map((c) => ({ supplierId: c.id, error: c.errors.length ? `verify.mjs: ${c.errors.slice(0, 3).join("; ")}` : `không có dòng sản phẩm đúng công suất ${capStr(cap)}` }));
        if (!fit.length) { tried.push({ engine: ENGINE[engine], error: info.summary || "không tìm được nhà cung cấp nào qua được kiểm tra", dropped }); continue; }
        // Only the suppliers that passed and fit go to the catalog.
        const ids = new Set(fit.map((c) => c.from || c.id));
        fs.writeFileSync(path.join(dir, "newCatalog.json"), JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, "newCatalog.json"), "utf8")).filter((e) => ids.has(e?.id)), null, 1), "utf8");
        const { added, records } = await addToCatalog(dir, key, suppliers, { branch: `ncc/${key.toLowerCase()}-${engine}`, title: `Nhà cung cấp: Tìm NCC gói ${key} (${ENGINE[engine]})`,
          body: `Nút Tìm NCC ở tab Cấu hình gợi ý gói ${key}: ${ENGINE[engine]} tìm trên internet nhà cung cấp phù hợp yêu cầu kỹ thuật${cap ? ` (${capStr(cap)})` : ""}. Bản ghi đã qua verify.mjs và đã đăng lên web.` });
        if (!added.some((a) => !a.error)) { tried.push({ engine: ENGINE[engine], error: "bản ghi không qua được verify.mjs của repo", dropped: added }); continue; }
        // Đối chiếu cấu hình mới quyết bản chuẩn LẠI trên danh sách có NCC vừa thêm (A2), không dùng stdRun của findPrep.
        const merged = await mergeFindIntoConfig(key, records, { cap, origin, suppliers }).catch((e) => ({ error: e.message }));
        const configMerge = merged?.error ? `chưa bổ sung được vào cấu hình gợi ý: ${merged.error}` : mergeText(merged);
        await done({ result: { engine: ENGINE[engine], cap, ...(req.target ? { target: req.target } : {}), ...(extraOf(req) ? { extra: extraOf(req) } : {}), summary: info.summary || "", added: [...added, ...dropped], skipped: info.skipped || [], notes: info.notes || [], tried, configMerge } });
        console.log(`${key}: Tìm NCC (${ENGINE[engine]}) bổ sung ${added.filter((a) => !a.error).length} nhà cung cấp; cấu hình: ${configMerge}`);
        return;
      } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
    await done({ result: { engine: "", ...(req.target ? { target: req.target } : {}), ...(extraOf(req) ? { extra: extraOf(req) } : {}), summary: "Không tìm được nhà cung cấp mới nào phù hợp yêu cầu kỹ thuật và qua được kiểm tra nguồn.", added: [], skipped: [], notes: [], tried } });
    console.log(`${key}: Tìm NCC không tìm được ai`);
  } catch (e) {
    await done({ error: e.message || String(e) }).catch(() => {});
    console.log(`${key}: Tìm NCC lỗi ${e.message}`);
  }
}

// ---------- Tìm Thông Số (specreq/<id> → specmatch/<id>) ----------
// The Tìm Thông Số button of a supplier's page, for the superadmin only (Khoa, 2026-11-06): Claude looks on the
// supplier's own site for the engine, alternator and controller of its gensets, following the skill
// bot/claude/skills/tim-thong-so-ncc/SKILL.md (copied as prompt.md), and writes the new parts of the record as Tìm NCC
// does (newCatalog.json: sources, specTables, productLines, controllers). The same checks (findCheck, verify.mjs) and
// the same way into the catalog (addToCatalog: posted to the web, a PR into the repo).
const SPEC_SKILL = path.join(ROOT, "..", "bot", "claude", "skills", "tim-thong-so-ncc", "SKILL.md");
const SPEC_INPUT = "Đọc prompt.md trong thư mục này và làm đúng như vậy: đọc input.md, tìm trên trang của nhà cung cấp, chỉ ghi newCatalog.json và spec.json (cùng các trang lưu bằng lệnh save). Chạy không người trông, không ai trả lời câu hỏi.";
// What the catalog reads from a record: engines, alternators and controllers, each with its gensets and power.
export function partsOf(rec) {
  const b = CAT.build([rec]), pw = (e) => (e.kva ? `${e.kva[0] === e.kva[1] ? e.kva[0] : e.kva.join("–")} kVA` : e.kw ? `${e.kw[0] === e.kw[1] ? e.kw[0] : e.kw.join("–")} kW` : "");
  const gs = (e) => [...new Set(e.uses.map((u) => u.genset).filter(Boolean))];
  return {
    engines: b.engines.map((e) => ({ model: e.model, make: e.make || "", gensets: gs(e), power: pw(e) })),
    alternators: b.alternators.map((e) => ({ model: e.model, make: e.make || "", gensets: gs(e), power: pw(e) })),
    controllers: b.controllers.filter((c) => !c.brandOnly).map((c) => ({ model: c.model, make: c.make || "" })),
  };
}
const partsText = (p) => (!p ? "" : [p.engines.length && `động cơ: ${p.engines.map((e) => `${e.model}${e.power ? ` (${e.power})` : ""}`).join(", ")}`,
  p.alternators.length && `đầu phát: ${p.alternators.map((e) => e.model).join(", ")}`, p.controllers.length && `bộ điều khiển: ${p.controllers.map((e) => e.model).join(", ")}`].filter(Boolean).join("; ") || "không đọc được động cơ, đầu phát, bộ điều khiển nào");
// Why Tìm Thông Số is not run for a supplier ("" when it is): no website in its record (spec-skip.mjs; also used by gaps.mjs --queue).
export { specSkip };
export async function specPrep(id, dir, suppliers) {
  const s = suppliers.find((x) => x.id === id);
  if (!s) throw new Error(`không có nhà cung cấp ${id}`);
  const skip = specSkip(s);
  if (skip) throw new Error(skip);
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, "web"), { recursive: true });
  fs.writeFileSync(path.join(dir, "supplier.json"), JSON.stringify(s, null, 1), "utf8");
  fs.writeFileSync(path.join(dir, "suppliers.json"), JSON.stringify(suppliers), "utf8");
  fs.writeFileSync(path.join(dir, "meta.json"), JSON.stringify({ mode: "spec", id }), "utf8");
  fs.writeFileSync(path.join(dir, "prompt.md"), fs.readFileSync(SPEC_SKILL, "utf8").replace(/^---[\s\S]*?\n---\s*\n/, ""), "utf8");
  // Long lists are cut (a big maker has hundreds of tables): enough for the agent to see what is there.
  const cut = (list, n = 80) => (list.length > n ? [...list.slice(0, n), `- … và ${list.length - n} mục nữa (xem supplier.json)`] : list);
  const p = partsOf(s), line = (x) => `- ${x.model}${x.make ? ` (${x.make})` : ""}${x.power ? `, ${x.power}` : ""}${x.gensets?.length ? `, tổ máy ${x.gensets.slice(0, 12).join(", ")}${x.gensets.length > 12 ? "…" : ""}` : ""}`;
  fs.writeFileSync(path.join(dir, "input.md"), [
    `# Tìm thông số nhà cung cấp ${id}`, "",
    `Lệnh lưu trang web: node "${SCRIPT}" save --dir . --url "<url>"`,
    `Lệnh kiểm tra newCatalog.json: node "${SCRIPT}" spec-check --dir .`, "",
    "## Nhà cung cấp",
    `- id: ${id} (ghi đúng id này trong newCatalog.json)`, `- Tên: ${[s.names?.en, s.names?.zh, s.names?.vi].filter(Boolean).join(" / ")}`,
    `- Vai trò: ${s.role || ""}; quốc gia: ${s.country || ""}`, `- Website: ${s.website || "(không có)"}`,
    ...(s.productLines || []).filter((l) => l.power).map((l) => `- Dòng sản phẩm: ${l.kind} ${l.series || ""} ${l.power.min}–${l.power.max} ${l.power.unit} (${l.power.rating})`), "",
    "## Nguồn đã có", ...cut((s.sources || []).map((x) => `- [${x.n}] ${x.url} (tier ${x.tier || "?"})`)), "",
    "## Bảng thông số đã có (đừng thêm lại)", ...((s.specTables || []).length ? cut(s.specTables.map((t) => `- [${t.n}] ${t.title || "(không tiêu đề)"}: ${t.rows.length} dòng; dòng đầu: ${String(t.rows[0] || "").slice(0, 160)}`)) : ["(chưa có)"]), "",
    "## Danh mục đọc được từ hồ sơ hiện tại",
    "### Động cơ", ...(p.engines.length ? cut(p.engines.map(line)) : ["(chưa có)"]),
    "### Đầu phát", ...(p.alternators.length ? cut(p.alternators.map(line)) : ["(chưa có)"]),
    "### Bộ điều khiển", ...(p.controllers.length ? p.controllers.map(line) : ["(chưa có)"]), "",
  ].join("\n"), "utf8");
}
// findCheck for the supplier's new parts, with what the catalog reads from them.
async function specChecked(dir, suppliers) {
  const { id } = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
  const res = await findCheck(dir, suppliers, null);
  return res.map((c) => ({ ...c, errors: [...c.errors, ...(c.id && c.id !== id ? [`id khác nhà cung cấp cần tìm (${id})`] : [])], parts: c.rec ? partsOf(c.rec) : null }));
}
// io: addToCatalog's (tests).
export async function specPost(dir, suppliers, req = {}, io = undefined) {
  const { id } = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
  const info = (() => { try { return JSON.parse(fs.readFileSync(path.join(dir, "spec.json"), "utf8")); } catch { return {}; } })();
  const checked = await specChecked(dir, suppliers);
  const ok = checked.filter((c) => c.id === id && !c.errors.length && c.rec && (c.rec.specTables?.length || c.rec.controllers?.length || c.rec.productLines?.length));
  const base = { summary: info.summary || "", skipped: info.skipped || [], notes: info.notes || [] };
  if (!ok.length) {
    const why = checked.filter((c) => c.id).length ? checked.map((c) => (c.errors.length ? `${c.id || "?"}: ${c.errors.slice(0, 3).join("; ")}` : `${c.id}: không có gì mới`)).join(" · ") : "không bổ sung được gì mới";
    return { ...base, added: [], error: why };
  }
  fs.writeFileSync(path.join(dir, "newCatalog.json"), JSON.stringify(JSON.parse(fs.readFileSync(path.join(dir, "newCatalog.json"), "utf8")).filter((e) => e?.id === id), null, 1), "utf8");
  const { added } = await addToCatalog(dir, id, suppliers, { branch: `specs/${id}`, title: `Nhà cung cấp: Tìm thông số ${id}`,
    body: `Nút Tìm Thông Số ở màn Nhà cung cấp${req.by ? ` (${req.by})` : ""}: Claude tìm trên trang của nhà cung cấp động cơ, đầu phát, bộ điều khiển của các tổ máy (skill tim-thong-so-ncc). Bản ghi đã qua verify.mjs và đã đăng lên web.`, io });
  const good = added.find((a) => !a.error);
  return { ...base, added, ...(good ? { found: ok[0].parts } : { error: added.map((a) => a.error).filter(Boolean).join("; ") || "bản ghi không qua được verify.mjs của repo" }) };
}
async function specJob(req, suppliers) {
  const id = req.key, dir = path.join(os.tmpdir(), "genbid-spec", id);
  const done = ({ result, error }) => {
    const at = new Date().toISOString();
    return post([...(result ? [{ coll: "specmatch", id, data: { at, result } }] : []), { coll: "specreq", id, data: { spec: true, requestedAt: req.requestedAt, by: req.by, from: req.from, doneAt: at, error: error || result?.error || "" } }]);
  };
  try {
    await specPrep(id, dir, suppliers);
    const r = await runClaude(dir, SPEC_INPUT);
    fs.writeFileSync(path.join(os.tmpdir(), `genbid-spec-${id}.log`), `${r.stdout || ""}\n${r.stderr || ""}`, "utf8");
    if (r.error && !fs.existsSync(path.join(dir, "newCatalog.json"))) throw new Error(`Claude: ${r.error.message || r.error}`);
    const result = await specPost(dir, suppliers, req);
    await done({ result });
    console.log(`${id}: Tìm thông số ${result.error ? `không bổ sung được (${result.error})` : partsText(result.found)}`);
  } catch (e) {
    await done({ error: e.message || String(e) }).catch(() => {});
    console.log(`${id}: Tìm thông số lỗi ${e.message}`);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// ---------- run: every pending request at once ----------
// Khoa, 2026-11-03: Gợi ý cấu hình, Tìm NCC and Gợi ý giá đấu of different tenders run at the same time, with no limit.
// The queue is read again every POLL_MS, so a request sent mid-run starts then instead of after the run. Gợi ý and
// Tìm NCC of one tender take turns (both write configmatch/<key>); so do two Gợi ý giá đấu of one tender. A Gợi ý giá
// đấu runs in a child process (bidprice-bot.mjs imports this script; an import of it from here never settles, #249).
// After RUN_MAX_MS no new request starts and the run ends when the started ones are done (the bot stops a run after
// 3 hours); the bot starts the next run for what is left.
const POLL_MS = 20e3, RUN_MAX_MS = 150 * 60e3;
function bidpriceChild(key) {
  return new Promise((ok) => {
    const p = spawn(process.execPath, [path.join(ROOT, "bidprice-bot.mjs"), "run", "--key", key], { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    const timer = setTimeout(() => p.kill(), 3 * 60 * 60e3);
    const pass = (d) => process.stdout.write(d);
    p.stdout.on("data", pass); p.stderr.on("data", pass);
    p.on("error", (e) => { clearTimeout(timer); console.log(`${key}: Gợi ý giá đấu không chạy được (${e.message})`); ok(); });
    p.on("close", () => { clearTimeout(timer); ok(); });
  });
}
async function runAll(lock) {
  const t0 = Date.now(), started = new Set(), busy = new Set(), counts = { config: 0, find: 0, bidprice: 0, spec: 0 };
  let running = 0, wake = () => {};
  const t = () => `[${Math.round((Date.now() - t0) / 1000)}s]`;
  for (let first = true; ; first = false) {
    let lists;
    try { lists = await Promise.all([api("kind=config"), api("kind=find"), api("kind=bidprice"), api("kind=spec").catch(() => [])]); }
    catch (e) { if (first) throw e; console.log(`${t()} không đọc được hàng chờ (${e.message}), thử lại sau`); lists = [[], [], [], []]; }
    const [pending, finds, prices, specs] = lists;
    // Only Gợi ý giá đấu requests the web wrote (basis): an older API answers an unknown kind with the file requests.
    const jobs = [...pending.map((r) => ["config", r]), ...finds.map((r) => ["find", r]), ...prices.filter((r) => r.basis).map((r) => ["bidprice", r]), ...(Array.isArray(specs) ? specs : []).filter((r) => r.spec).map((r) => ["spec", r])]
      .map(([kind, req]) => ({ kind, req, sig: `${kind}:${req.key}|${req.requestedAt}`, lane: `${kind === "bidprice" ? "bp" : kind === "spec" ? "spec" : "cfg"}:${req.key}` }))
      .filter((j) => !started.has(j.sig));
    const late = Date.now() - t0 > RUN_MAX_MS;
    let suppliers = null;
    for (const j of late ? [] : jobs) {
      if (busy.has(j.lane)) continue;
      // The supplier DB as it is now: a Tìm NCC that just finished may have added to it.
      if (j.kind !== "bidprice" && !suppliers) suppliers = (await allDocs("supplier")).map((d) => d.data);
      started.add(j.sig); busy.add(j.lane); running++; counts[j.kind]++;
      console.log(`${t()} bắt đầu ${{ config: "Gợi ý cấu hình", find: "Tìm NCC", bidprice: "Gợi ý giá đấu", spec: "Tìm thông số" }[j.kind]} ${j.req.key}`);
      const work = j.kind === "config" ? answer(j.req, suppliers) : j.kind === "find" ? find(j.req, suppliers) : j.kind === "spec" ? specJob(j.req, suppliers) : bidpriceChild(j.req.key);
      work.catch((e) => console.log(`${j.req.key}: lỗi ${e.message}`)).finally(() => { busy.delete(j.lane); running--; wake(); });
    }
    if (!running && (late || !jobs.length)) break;
    try { const now = new Date(); fs.utimesSync(lock, now, now); } catch {}
    // Next look at the queue after POLL_MS, or as soon as a request is done (its tender's turn may be next).
    await new Promise((ok) => { const timer = setTimeout(ok, POLL_MS); wake = () => { clearTimeout(timer); ok(); }; });
  }
  return `${counts.config} yêu cầu gợi ý cấu hình, ${counts.find} yêu cầu Tìm NCC, ${counts.bidprice} yêu cầu gợi ý giá đấu, ${counts.spec} yêu cầu tìm thông số (${Math.round((Date.now() - t0) / 60e3)} phút)`;
}

const cmd = process.argv[2];
if (process.argv[1] && path.resolve(process.argv[1]) === SCRIPT) {
  if (cmd === "save") console.log(await save(arg("dir", "."), arg("url")));
  else if (cmd === "prep") {
    // --size N: the N-th size (from 1) of a tender of several, as run does it.
    const sizes = arg("size") ? await sizesFor(arg("key"), arg("bid-name")) : [], size = sizes[Number(arg("size")) - 1];
    if (arg("size") && !size) { console.error(`Gói không có cỡ máy thứ ${arg("size")} (đọc được: ${sizes.map(sizeText).join("; ") || "không"})`); process.exit(2); }
    console.log(JSON.stringify(await prep(arg("key"), arg("out"), { bidName: arg("bid-name"), origin: arg("origin") }, null, size ? { size, sizes } : null)));
  }
  else if (cmd === "check") {
    // Offline in a folder made by prep (suppliers.json, meta.json); elsewhere the supplier DB is read from the web.
    const dir = arg("dir", "."), local = (f) => (fs.existsSync(path.join(dir, f)) ? JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")) : null);
    const { problems, result, hints, uncovered, missing } = checkDir(dir, local("suppliers.json") || (await allDocs("supplier")).map((d) => d.data), [], local("meta.json")?.origin);
    fs.writeFileSync(path.join(dir, "result.checked.json"), JSON.stringify(result, null, 1));
    console.log(problems.length ? problems.join("\n") : "Không có điểm nào chưa khớp nguồn.");
    const fix = fixNotes(problems, result);
    if (fix) console.log(fix);
    const others = (result.requirements || []).filter((r) => r.code === OTHER_CODE);
    if (others.length) console.log(`\nYÊU CẦU MÃ other (${others.length}; xem lại bảng Mã yêu cầu trong input.md, mã nào hợp thì đổi code): ${others.map((r) => r.item).join("; ")}`);
    if (missing?.length) console.log(`\nMÃ YÊU CẦU CHƯA CÓ — ${missing.length} mã mà HSMT có dòng nói tới nhưng requirements chưa có (code dò chữ, có thể nhầm: đọc dòng đó trong hsmt.txt; là yêu cầu của tổ máy / động cơ / đầu phát / bộ điều khiển thì thêm requirement với code đó và check cho mọi cấu hình, không phải thì bỏ qua):\n${missing.map((m) => `- ${m.code} (${m.item}, ${m.part}): ${JSON.stringify(m.line.slice(0, 160))}`).join("\n")}`);
    // "unclear" checks whose sources have a line about them (config-prompt.md: read each, set met / not_met if it says).
    if (hints.length) console.log(`\nCÓ THỂ TRA ĐƯỢC — ${hints.length} mục chưa rõ mà nguồn có dòng liên quan (đọc dòng đó: nêu đạt / không đạt thì sửa, không nói thì để chưa rõ):\n${hints.join("\n")}`);
    // Đồng bộ thương hiệu, written by the code: the agent needs it to decide on step 4 (config-prompt.md).
    if (uncovered?.length) console.log(`\nCÓ THỂ SÓT YÊU CẦU — ${uncovered.length} dòng thông số của phân tích chưa có yêu cầu nào nói tới (đọc HSMT: là yêu cầu về tổ máy / động cơ / đầu phát / bộ điều khiển thì thêm vào requirements và checks, không phải thì bỏ qua):\n${uncovered.join("\n")}`);
    if (result.brandSync) {
      const st = { met: "đạt", not_met: "KHÔNG ĐẠT", unclear: "chưa rõ" }, lines = (result.configs || []).map((c) => { const x = c.checks.find((x) => x.item === SYNC_ITEM); return `#${c.rank} ${st[x?.status] || "?"}: ${x?.offered || ""}. ${x?.note || ""}`; });
      console.log(`\nĐỒNG BỘ THƯƠNG HIỆU (code kiểm):\n${lines.join("\n")}${lines.some((l) => / đạt:/.test(l)) || !lines.length ? "" : "\nKhông cấu hình nào đạt: làm bước 4 (tìm tổ máy chính hãng trên internet)."}`);
    }
    // Cấu hình không đạt yêu cầu bắt buộc bị bỏ (dropNotMet, Khoa 13/12/2026): agent thay bằng ứng viên khác, hết thì bước 4.
    const dropped = droppedText(result);
    if (dropped) console.log(`\n${dropped}`);
    const openT = openText(result);
    if (openT) console.log(`\n${openT}`);
  } else if (cmd === "spec-prep") {
    const id = arg("id"), out = arg("out") || path.join(os.tmpdir(), "genbid-spec", id);
    await specPrep(id, out, (await allDocs("supplier")).map((d) => d.data));
    console.log(`Đã chuẩn bị ${out}`);
  } else if (cmd === "spec-check") {
    const dir = arg("dir", "."), res = await specChecked(dir, JSON.parse(fs.readFileSync(path.join(dir, "suppliers.json"), "utf8")));
    for (const c of res) console.log(`${c.id || "?"}: ${c.errors.length ? `KHÔNG QUA — ${c.errors.join("; ")}` : `qua verify.mjs; phần mới cho ra ${partsText(c.parts)}`}`);
    if (!res.length) console.log("newCatalog.json rỗng.");
  } else if (cmd === "spec-post") {
    const dir = arg("dir", "."), { id } = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
    const result = await specPost(dir, (await allDocs("supplier")).map((d) => d.data), { by: "Claude Code (chạy tay)" });
    await post([{ coll: "specmatch", id, data: { at: new Date().toISOString(), result } }]);
    console.log(result.error ? `Không bổ sung được: ${result.error}` : `Đã bổ sung: ${partsText(result.found)}`);
  } else if (cmd === "spec") {
    await specJob({ key: arg("id"), requestedAt: new Date().toISOString(), by: "Claude Code (chạy tay)", from: "cli" }, (await allDocs("supplier")).map((d) => d.data));
  } else if (cmd === "find-check") {
    // Offline in a folder made for Tìm NCC (suppliers.json, meta.json).
    const dir = arg("dir", "."), meta = JSON.parse(fs.readFileSync(path.join(dir, "meta.json"), "utf8"));
    const res = await findCheck(dir, JSON.parse(fs.readFileSync(path.join(dir, "suppliers.json"), "utf8")), meta.cap);
    for (const c of res) console.log(`${c.from ? `${c.from} → ${c.id} (cùng website và quốc gia với nhà cung cấp đã có, sẽ gộp vào đó)` : c.id || "?"}: ${c.errors.length ? `KHÔNG QUA — ${c.errors.join("; ")}` : "qua verify.mjs"}${c.errors.length ? "" : c.fits ? ", phù hợp công suất" : `, CHƯA có dòng sản phẩm phù hợp công suất ${capStr(meta.cap)}`}${c.errors.length ? "" : c.rows?.length ? `; dòng động cơ đúng công suất: ${[...new Set(c.rows)].join(", ")}` : `; CHƯA có dòng bảng nào cho ra động cơ đúng công suất (specTables cần dòng ghi cả model động cơ và công suất, hoặc productLines tổ máy một model có engineModels một động cơ và power min = max, với một dòng specTables cùng nguồn có số công suất đó), nên không vào được cấu hình gợi ý`}`);
    if (!res.length) console.log("newCatalog.json rỗng.");
  } else if (cmd === "post") {
    const dir = arg("dir", "."), { result } = checkDir(dir, (await allDocs("supplier")).map((d) => d.data));
    console.log(await post([{ coll: "configmatch", id: arg("key"), data: { at: new Date().toISOString(), result } }, { coll: "configreq", id: arg("key"), data: { notifyNo: arg("key"), requestedAt: arg("requested-at"), doneAt: new Date().toISOString(), error: "" } }]));
  } else if (cmd === "merge-find") {
    // The suppliers of the stored findmatch/<key>, read again from the web, merged into configmatch/<key>.
    const key = arg("key"), f = await doc("findmatch", key), ids = new Set((f?.result?.added || []).filter((a) => !a.error).map((a) => a.supplierId));
    const suppliers = (await allDocs("supplier")).map((d) => d.data), records = suppliers.filter((s) => ids.has(s.id));
    const m = await mergeFindIntoConfig(key, records, { cap: f?.result?.cap, origin: (await doc("findreq", key))?.origin, suppliers });
    if (f?.result) await post([{ coll: "findmatch", id: key, data: { ...f, result: { ...f.result, configMerge: mergeText(m) } } }]);
    console.log(`${key}: ${mergeText(m)}${m ? ` ${JSON.stringify(m)}` : ""}`);
  } else if (cmd === "restore-web") {
    // Read-only: what keepFound would put back into configmatch/<key> from an older result (--from, a configmatch.json
    // of doc-cache, a configmatch document or a result). Prints it and, with --out, writes the whole result there;
    // nothing is posted (whoever reviews it posts it).
    const key = arg("key"), read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
    const resultOf = (j) => j?.docs?.[key]?.d?.result || j?.[key]?.d?.result || j?.result || j;
    const old = resultOf(read(arg("from"))), cur = arg("current") ? resultOf(read(arg("current"))) : (await doc("configmatch", key))?.result;
    const suppliers = arg("suppliers") ? Object.values(read(arg("suppliers")).docs || {}).map((x) => x.d).filter(Boolean) : (await api("kind=docs&coll=supplier")).map((d) => d.data);
    const hsmtText = arg("hsmt") ? fs.readFileSync(arg("hsmt"), "utf8") : (await hsmtTextOf(key)).text;
    const origin = arg("origin") || (await doc("configreq", key).catch(() => null))?.origin || "all";
    const { result, lines } = restoreWeb(cur, old, { suppliers: suppliers.filter((s) => s && s.status !== "incomplete"), hsmtText, origin: ORIGIN[origin] ? origin : "all" });
    console.log(lines.join("\n") || "Không có gì để khôi phục.");
    if (arg("out")) { fs.writeFileSync(arg("out"), JSON.stringify(result, null, 1), "utf8"); console.log(`Đã ghi ${arg("out")} (chưa gửi lên web).`); }
  } else if (cmd === "run") {
    const lock = path.join(os.tmpdir(), "genbid-config.lock");
    // A lock left by a run that died (killed, node exit 13) used to hold every request for an hour (2026-11-03): it counts
    // only while the process that wrote it is alive, and for at most 4 hours (the bot stops a run after 3).
    const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === "EPERM"; } };
    if (fs.existsSync(lock) && Date.now() - fs.statSync(lock).mtimeMs < 4 * 60 * 60e3 && alive(Number(fs.readFileSync(lock, "utf8")) || -1)) { console.log("SUMMARY: đang có lượt khác chạy"); process.exit(4); }
    fs.writeFileSync(lock, String(process.pid));
    try { console.log(`SUMMARY: ${await runAll(lock)}`); }
    finally { fs.rmSync(lock, { force: true }); }
  } else { console.error("usage: config-bot.mjs run | prep --key K --out D | save --dir D --url U | check --dir D | post --dir D --key K --requested-at T"); process.exit(2); }
}
