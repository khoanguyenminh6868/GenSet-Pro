// Gợi ý cấu hình đọc BẢN CHUẨN cho 3 nhóm số động cơ (số xi lanh, tỉ số nén, dung tích) — bước 5, Khoa 30/11/2026: "web và
// Gợi ý cấu hình chỉ đọc MỘT bản chuẩn, dữ liệu chỉ là 1, không được lệch".
// CỜ MẶC ĐỊNH TẮT: biến môi trường GENBID_STD_ENGINE=1 (prep của bot, do-gop.mjs khi đo). Tắt thì không có gì ở đây chạy và
// `candidates` y như main (option `std` không truyền).
// K1 (Khoa 01/12/2026 "làm như đề xuất"): bot lấy SỐ + `ids` (NCC ghi từng giá trị) từ bản chuẩn nhưng GIỮ luật loại đã chốt của
// Gợi ý (xi lanh / dung tích: số đông ≥ 3 NCC và gấp 3 lần; tỉ số nén: mọi số là một số đến độ làm tròn; nguồn mâu thuẫn / bằng
// phiếu → giữ dòng). Luật là của web/spec-std.js (voteOf, lowOf, overOf, exactOff, comprOffOf, stdVotes): ở đây KHÔNG có luật.
// K2: cờ hình học (`geoBad` / `geoOk`) và nhóm NCC chép chung bảng mẫu (`copy`) do spec-standard.mjs ghi vào doc.
// Riêng bot bỏ giá trị một nguồn internet (origin "one-source") trước: Gợi ý cấu hình không cho chúng bỏ phiếu (one-source-4).
// Model không có số trong bản chuẩn (không doc, hoặc doc không có số của nhóm đó) → riêng nhóm đó giữ đường cũ (Khoa 30/11).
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
export const FIELDS = ["cylinders", "compression", "displacement"];

// ---------- Doc → mục của từng nhóm (không luật) ----------
const noOne = (list) => (Array.isArray(list) ? list.filter((it) => it && it.origin !== "one-source") : []);
// fields của doc động cơ → { cyl, compr, disp }: mỗi nhóm là danh sách mục của bản chuẩn (đã bỏ giá trị một nguồn) khi doc có
// ít nhất một số đọc được của nhóm (cùng bộ lọc cylOf / comprOf / dispOf của màn Thông số), không thì null (đường cũ).
export function engineStd(fields) {
  const f = fields || {}, cyl = noOne(f.cylinders), compr = noOne(f.compression), disp = noOne(f.displacement);
  return { cyl: S.cylOf({ cylinders: cyl }) ? cyl : null, compr: S.comprOf({ compression: compr }) ? compr : null, disp: S.dispOf({ displacement: disp }) ? disp : null };
}
// docs [{ key, fields }] (doc spec_std phần engine) → Map khoá động cơ → engineStd.
export function indexOf(docs) {
  const m = new Map();
  for (const d of docs || []) if (d && typeof d.key === "string") m.set(d.key, engineStd(d.fields));
  return m;
}

// ---------- Nguồn (có thể thay) ----------
// Dựng tại chỗ trong tiến trình bằng spec-standard.mjs của CÙNG checkout (đo / thử; không mạng).
export async function localSource(suppliers, opts = {}) {
  const SS = await import(pathToFileURL(path.join(REPO, "suppliers", "spec-standard.mjs")).href);
  const docs = SS.standardOf(suppliers, opts).filter((d) => d.part === "engine");
  return indexOf(docs);
}
// Thật: bot đọc qua /api/requests?kind=specstd (ingest token, như mọi dữ liệu web bot đọc). `get(q)` → JSON; trang 1000 dòng.
// `sup=1` → `ids`; `vote=1` → `copy` / `geoBad` / `geoOk` (K2). Bộ đệm trên máy theo dấu (commit + at của meta:current): cùng
// dấu thì không tải lại (Supabase egress).
export const PAGE = 1000;
export const QUERY = `kind=specstd&part=engine&fields=${FIELDS.join(",")}&sup=1&vote=1`;
export async function remoteSource(get, { cacheFile = null, stamp = null } = {}) {
  const tag = stamp && stamp.at ? `${stamp.commit || ""}|${stamp.at}|vote` : null;
  if (cacheFile && tag) {
    try { const c = JSON.parse(fs.readFileSync(cacheFile, "utf8")); if (c.tag === tag && Array.isArray(c.docs)) return indexOf(c.docs); } catch {}
  }
  const docs = [];
  for (let from = 0; ; from += PAGE) {
    const page = await get(`${QUERY}&from=${from}`);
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
// → { std: Map | null, suppliers (luôn đủ, không bỏ NCC nào), note: "" | câu ghi vào kết quả lượt, gate }.
// KHÔNG BAO GIỜ dừng lượt (Khoa 30/11): mọi lỗi → đường cũ + câu ghi rõ. Hết 20 phút mà dấu vẫn lệch, KỂ CẢ ca chỉ lệch vài
// NCC → cả lượt đường cũ, không bỏ NCC, không trộn (K4, Khoa 01/12/2026; lựa chọn "drop" / GENBID_STD_STALE đã bỏ hẳn).
export async function stdForRun(suppliers, io, { waitMs = WAIT_MS, everyMs = 60 * 1000 } = {}) {
  const ids = new Set(suppliers.map((s) => s.id));
  // Chỉ NCC lượt dùng: bản ghi "incomplete" / loại trừ trên web không vào bản chuẩn, cũng không vào lượt.
  let last = null;
  const gio = { ...io, stamp: async () => (last = await io.stamp()), stamps: async () => (await io.stamps()).filter((s) => s && ids.has(s.id)) };
  const w = await waitGate(gio, { waitMs, everyMs });
  const old = (why) => ({ std: null, suppliers, note: `Không dùng được bản chuẩn, lượt này chạy đường cũ: ${why}`, gate: w.gate });
  if (!w.ok) {
    if (w.gate?.reason !== "suppliers" || !w.gate.drop?.length) return { std: null, suppliers, note: w.note || noteOf(w.gate), gate: w.gate };
    return old(`${w.gate.drop.length} nhà cung cấp chưa vào bản chuẩn (${w.gate.stale.map((s) => s.id).join(", ")}); chờ ${Math.round(waitMs / 60000)} phút vẫn lệch`);
  }
  let std;
  try { std = await io.load(last); } catch (e) { return old(`không đọc được bản chuẩn (${e?.message || e})`); }
  // Bản chuẩn có thể được đăng lại trong lúc tải: đọc lại đầu dấu, khác thì không trộn.
  try {
    const h = await io.head();
    if (!h || h.state !== "done" || h.at !== last?.at) return old("bản chuẩn đổi trong lúc tải");
  } catch (e) { return old(`không đọc lại được dấu phiên bản (${e?.message || e})`); }
  return { std, suppliers, note: "", gate: w.gate };
}
export { gateOf, readersOf };
