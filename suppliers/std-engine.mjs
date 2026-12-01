// Gợi ý cấu hình đọc BẢN CHUẨN cho 3 nhóm số động cơ (số xi lanh, tỉ số nén, dung tích) — bước 5, Khoa 30/11/2026: "web và
// Gợi ý cấu hình chỉ đọc MỘT bản chuẩn, dữ liệu chỉ là 1, không được lệch".
// CỜ MẶC ĐỊNH TẮT: biến môi trường GENBID_STD_ENGINE=1 (prep của bot, do-gop.mjs khi đo). Tắt thì không có gì ở đây chạy và
// `candidates` y như main (option `std` không truyền).
// Luật chọn giá trị từ doc là của web/spec-std.js (cylOf / comprOf / dispOf → roundJoin, exactOf): KHÔNG viết bản thứ hai.
// Riêng bot bỏ giá trị một nguồn internet (origin "one-source") trước khi chọn: Gợi ý cấu hình không cho chúng bỏ phiếu
// (one-source-4, 24/11/2026: CHỈ hiển thị, không vào facts / candidates).
// Model không có số trong bản chuẩn (không doc, hoặc doc không có số của nhóm đó) → riêng model đó giữ đường cũ (Khoa 30/11).
// Module nhẹ: KHÔNG import config-bot / spec-standard (config-bot import tệp này; spec-standard import config-bot). Nguồn dựng
// tại chỗ (localSource) nạp spec-standard.mjs bằng import động lúc chạy, sau khi config-bot đã nạp xong.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { waitGate, readersOf, noteOf, gateOf, WAIT_MS } from "./stamp-gate.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(pathToFileURL(path.join(REPO, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;

export const ENV = "GENBID_STD_ENGINE";
export const stdEngineOn = (env = process.env) => String(env[ENV] ?? "").trim() === "1";
// Ca dấu CHỈ lệch một số NCC (stampCheck reason "suppliers") khi hết hạn chờ. Khoa CHƯA quyết (câu trong trang-thai):
//   "old"  (MẶC ĐỊNH): cả lượt chạy đường cũ, ghi rõ; không bỏ NCC nào, không trộn.
//   "drop": bỏ riêng các NCC đó rồi dùng bản chuẩn (cách của stamp-gate gateOf.drop / Q1-A b).
export const STALE_ENV = "GENBID_STD_STALE";
export const staleMode = (env = process.env) => (String(env[STALE_ENV] ?? "").trim() === "drop" ? "drop" : "old");
export const FIELDS = ["cylinders", "compression", "displacement"];

// ---------- Luật (hàm thuần) ----------
const noOne = (list) => (Array.isArray(list) ? list.filter((it) => it && it.origin !== "one-source") : []);
// fields của doc động cơ → { cyl, compr, disp }, mỗi nhóm null (không có số: đường cũ) hoặc { values, top } của web/spec-std.js.
export function engineStd(fields) {
  const f = fields || {};
  return { cyl: S.cylOf({ cylinders: noOne(f.cylinders) }), compr: S.comprOf({ compression: noOne(f.compression) }), disp: S.dispOf({ displacement: noOne(f.displacement) }) };
}
// docs [{ key, fields }] (doc spec_std phần engine) → Map khoá động cơ → engineStd.
export function indexOf(docs) {
  const m = new Map();
  for (const d of docs || []) if (d && typeof d.key === "string") m.set(d.key, engineStd(d.fields));
  return m;
}
// Các giá trị đứng đầu (nhiều NCC nhất; bằng phiếu thì CẢ các số, như màn Thông số).
export const topValues = (g) => (g ? g.values.filter((v) => g.top.includes(v.n)) : []);
// Số so ngưỡng của một giá trị: nhóm gộp làm tròn → số chính xác nhất (exactOf của web, số NCC từng cách ghi), bằng độ chính
// xác thì số trượt trước: nhỏ hơn khi so tối thiểu ("min"), lớn hơn khi so trần ("max") — như dispExact của config-bot.
export const exactFor = (v, kind = "min") => (v.members ? S.exactOf(v.members.map((m) => m.n), (n) => v.members.find((m) => m.n === n)?.suppliers || 0, kind) : v.n);
// "6 × 5 NCC, 12 × 1 NCC" để ghi lý do.
export const votesOf = (g) => Object.fromEntries((g?.values || []).map((v) => [String(v.n), v.suppliers]));
// Dưới tối thiểu: MỌI giá trị đứng đầu dưới ngưỡng (bằng phiếu mà một số đạt → không loại). → số đầu tiên dưới ngưỡng | null.
export function stdBelow(g, min) {
  const top = topValues(g);
  if (!top.length || min == null) return null;
  const xs = top.map((v) => exactFor(v, "min"));
  return xs.every((x) => x < min) ? xs[0] : null;
}
// Quá trần dung tích (× 1,005 như main).
export function stdOver(g, max) {
  const top = topValues(g);
  if (!top.length || max == null) return null;
  const xs = top.map((v) => exactFor(v, "max"));
  return xs.every((x) => x > max * 1.005) ? xs[0] : null;
}
// Số xi lanh HSMT ghi trơ (cylExact): mọi giá trị đứng đầu khác số HSMT. → số đầu | null.
export function stdCylOff(g, exact) {
  const top = topValues(g);
  return top.length && top.every((v) => v.n !== exact) ? top[0].n : null;
}
// Tỉ số nén HSMT ghi trơ: không giá trị đứng đầu nào (kể cả các cách ghi đã gộp) cùng số đến độ làm tròn với số HSMT.
// `same` = sameCompr của config-bot (a === b || roundCompat). → [số đầu] | null.
export function stdComprOff(g, exact, same = (a, b) => a === b || S.roundCompat(a, b)) {
  const top = topValues(g);
  if (!top.length) return null;
  return top.every((v) => ![v.n, ...(v.members || []).map((m) => m.n)].some((x) => same(x, exact))) ? top.map((v) => v.n) : null;
}

// ---------- Nguồn (có thể thay) ----------
// Dựng tại chỗ trong tiến trình bằng spec-standard.mjs của CÙNG checkout (đo / thử; không mạng).
export async function localSource(suppliers, opts = {}) {
  const SS = await import(pathToFileURL(path.join(REPO, "suppliers", "spec-standard.mjs")).href);
  const docs = SS.standardOf(suppliers, opts).filter((d) => d.part === "engine");
  return indexOf(docs);
}
// Thật: bot đọc qua /api/requests?kind=specstd (ingest token, như mọi dữ liệu web bot đọc). `get(q)` → JSON; trang 1000 dòng.
// Bộ đệm trên máy theo dấu (commit + at của meta:current): cùng dấu thì không tải lại (Supabase egress).
export const PAGE = 1000;
export async function remoteSource(get, { cacheFile = null, stamp = null } = {}) {
  const tag = stamp && stamp.at ? `${stamp.commit || ""}|${stamp.at}` : null;
  if (cacheFile && tag) {
    try { const c = JSON.parse(fs.readFileSync(cacheFile, "utf8")); if (c.tag === tag && Array.isArray(c.docs)) return indexOf(c.docs); } catch {}
  }
  const docs = [];
  for (let from = 0; ; from += PAGE) {
    const page = await get(`kind=specstd&part=engine&fields=${FIELDS.join(",")}&sup=1&from=${from}`);
    if (!Array.isArray(page)) throw new Error("bản chuẩn: trả lời không phải danh sách");
    docs.push(...page);
    if (page.length < PAGE) break;
  }
  if (cacheFile && tag) { try { fs.mkdirSync(path.dirname(cacheFile), { recursive: true }); fs.writeFileSync(cacheFile, JSON.stringify({ tag, docs })); } catch {} }
  return indexOf(docs);
}

// ---------- Lượt bot (cờ BẬT) ----------
// Quyết lượt có dùng bản chuẩn không. io: { stamp(), head(), stamps() → [{ id, updated_at }], readers(), load(stamp) → Map,
// now(), sleep(ms) }. suppliers = bản ghi NCC lượt đang dùng (đã bỏ incomplete / loại trừ).
// → { std: Map | null, suppliers (có thể đã bỏ NCC khi mode "drop"), note: "" | câu ghi vào kết quả lượt, gate }.
// KHÔNG BAO GIỜ dừng lượt (Khoa 30/11): mọi lỗi → đường cũ + câu ghi rõ.
export async function stdForRun(suppliers, io, { mode = "old", waitMs = WAIT_MS, everyMs = 60 * 1000 } = {}) {
  const ids = new Set(suppliers.map((s) => s.id));
  // Chỉ NCC lượt dùng: bản ghi "incomplete" / loại trừ trên web không vào bản chuẩn, cũng không vào lượt.
  let last = null;
  const gio = { ...io, stamp: async () => (last = await io.stamp()), stamps: async () => (await io.stamps()).filter((s) => s && ids.has(s.id)) };
  const w = await waitGate(gio, { waitMs, everyMs });
  const old = (why) => ({ std: null, suppliers, note: `Không dùng được bản chuẩn, lượt này chạy đường cũ: ${why}`, gate: w.gate });
  let use = suppliers, note = "";
  if (!w.ok) {
    if (w.gate?.reason !== "suppliers" || !w.gate.drop?.length) return { std: null, suppliers, note: w.note || noteOf(w.gate), gate: w.gate };
    if (mode !== "drop") return old(`${w.gate.drop.length} nhà cung cấp chưa vào bản chuẩn (${w.gate.stale.map((s) => s.id).join(", ")}); chờ ${Math.round(waitMs / 60000)} phút vẫn lệch`);
    const drop = new Set(w.gate.drop);
    use = suppliers.filter((s) => !drop.has(s.id));
    note = w.note;
  }
  let std;
  try { std = await io.load(last); } catch (e) { return old(`không đọc được bản chuẩn (${e?.message || e})`); }
  // Bản chuẩn có thể được đăng lại trong lúc tải: đọc lại đầu dấu, khác thì không trộn.
  try {
    const h = await io.head();
    if (!h || h.state !== "done" || h.at !== last?.at) return old("bản chuẩn đổi trong lúc tải");
  } catch (e) { return old(`không đọc lại được dấu phiên bản (${e?.message || e})`); }
  return { std, suppliers: use, note, gate: w.gate };
}
export { gateOf, readersOf };
