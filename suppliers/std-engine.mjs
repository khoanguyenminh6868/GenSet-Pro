// Gợi ý cấu hình đọc BẢN CHUẨN cho 3 nhóm số động cơ (số xi lanh, tỉ số nén, dung tích) — bước 5, Khoa 30/11/2026: "web và
// Gợi ý cấu hình chỉ đọc MỘT bản chuẩn, dữ liệu chỉ là 1, không được lệch".
// CỜ MẶC ĐỊNH BẬT (Khoa 07/12/2026): biến môi trường GENBID_STD_ENGINE; chỉ "0" là tắt (tắt khẩn cấp), không đặt / giá trị khác
// = bật (prep của bot, do-gop.mjs khi đo). Tắt thì không có gì ở đây chạy và `candidates` y đường cũ (option `std` không truyền).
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
import crypto from "node:crypto";
import { waitGate, readersOf, noteOf, gateOf, isTimeout, WHY_VI, WAIT_MS, RETRY_MS } from "./stamp-gate.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(pathToFileURL(path.join(REPO, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;

export const ENV = "GENBID_STD_ENGINE";
export const stdEngineOn = (env = process.env) => String(env[ENV] ?? "").trim() !== "0";
export const FIELDS = ["cylinders", "compression", "displacement"];

// ---------- Doc → mục của từng nhóm (không luật) ----------
const noOne = (list) => (Array.isArray(list) ? list.filter((it) => it && it.origin !== "one-source") : []);
// fields của doc động cơ → { cyl, compr, disp }: mỗi nhóm là danh sách mục của bản chuẩn (đã bỏ giá trị một nguồn) khi doc có
// ít nhất một số đọc được của nhóm (cùng bộ lọc cylOf / comprOf / dispOf của màn Thông số), không thì null (đường cũ).
export function engineStd(fields) {
  const f = fields || {}, cyl = noExt(noOne(f.cylinders)), compr = noExt(noOne(f.compression)), disp = noExt(noOne(f.displacement));
  return { cyl: S.cylOf({ cylinders: cyl }) ? cyl : null, compr: S.comprOf({ compression: compr }) ? compr : null, disp: S.dispOf({ displacement: disp }) ? disp : null };
}
// docs [{ key, fields }] (doc spec_std phần engine) → Map khoá động cơ → engineStd.
export function indexOf(docs) {
  const m = new Map(), other = new Map();
  for (const d of docs || []) {
    if (!d || typeof d.key !== "string") continue;
    m.set(d.key, engineStd(d.fields));
    const o = otherFields(d.fields);
    if (o) other.set(d.key, o);
  }
  OTHER.set(m, other);
  return m;
}
// Số của NCC khác cho bước CHẤM (cham-so-ncc-khac, Khoa 07/12/2026 "làm 3": check "chưa rõ" mà nguồn của cấu hình không ghi thì
// ghi số bản chuẩn kèm NCC ghi, "theo NCC khác, cần xác nhận", không bao giờ "đạt"). Trường động cơ có mã yêu cầu (`req` của
// spec-fields.json). Giữ ở bảng phụ (OTHER, theo Map) để Map `std` của candidates y như trước. Giá trị một nguồn internet và mục
// không có `ids` (không biết NCC nào ghi) bị bỏ.
export const CHECK_FIELDS = ["power_kwm", "engine_type", "aspiration", "governor", "fuel_system", "cooling", "starting", "coolant_capacity", "oil_capacity", "speed", "bore_stroke"];
const OTHER = new WeakMap();
// `ext` (so-hang-con-thieu, spec-standard.mjs makerExtUses / makerPowerItems): id NCC hãng chỉ góp số tờ hãng mà Gợi ý cấu hình không đọc
// (tốc độ / nước làm mát của tờ, công suất cơ của tờ / bảng hãng; ROW_ONLY của config-bot). Bỏ các id đó (số NCC = số id còn lại); mục
// không còn id nào thì bỏ. Bản chuẩn gộp phần `ext` SAU khi sắp (Bag.fields(extra): mục chỉ-ext nối cuối, raw / src / thứ tự mục cũ giữ
// nguyên), nên không sắp lại: bot thấy y như bản chuẩn trước khi có `ext`.
export function noExt(list) {
  if (!Array.isArray(list) || !list.some((it) => it && Array.isArray(it.ext) && it.ext.length)) return list;
  const out = [];
  for (const it of list) {
    if (!it || !Array.isArray(it.ext) || !it.ext.length) { out.push(it); continue; }
    const drop = new Set(it.ext), ids = (it.ids || []).filter((id) => !drop.has(id));
    if (!ids.length) continue;
    const { ext, extMaker, ...rest } = it;
    // Cờ `maker` chỉ nhờ id `ext` (extMaker, spec-standard.mjs markMaker) bỏ theo id đó.
    if (extMaker) delete rest.maker;
    out.push({ ...rest, ids, suppliers: ids.length });
  }
  return out;
}
function otherFields(fields) {
  const out = {};
  for (const k of [...FIELDS, ...CHECK_FIELDS]) {
    const list = noExt(noOne(fields?.[k])).filter((it) => Array.isArray(it.ids) && it.ids.length);
    if (list.length) out[k] = list.map(({ value, unit, cond, missing, ids, raw }) => ({ value, ...(unit ? { unit } : {}), ...(cond ? { cond } : {}), ...(missing?.length ? { missing } : {}), ids, ...(raw != null ? { raw } : {}) }));
  }
  return Object.keys(out).length ? out : null;
}
// Map `std` (indexOf / localSource / remoteSource) → Map khoá động cơ → { trường: [mục] } cho bước chấm; null khi không có.
export const otherOf = (std) => (std ? OTHER.get(std) || null : null);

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
export const QUERY = `kind=specstd&part=engine&fields=${[...FIELDS, ...CHECK_FIELDS].join(",")}&sup=1&vote=1`;
export async function remoteSource(get, { cacheFile = null, stamp = null } = {}) {
  // "|other": bộ đệm của bản trước (chỉ 3 nhóm) không dùng lại sau khi thêm CHECK_FIELDS.
  const tag = stamp && stamp.at ? `${stamp.commit || ""}|${stamp.at}|vote|other` : null;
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
// Nhớ kết quả cổng trong MỘT lượt bot (một tiến trình `config-bot.mjs run` / lệnh; buoc-5-truoc-khi-bat mục 1): `gates` = khoá dữ
// liệu → Promise kết quả (gói chạy song song cùng dữ liệu dùng chung MỘT lần chờ / tải), `waitedMs` = tổng thời gian đã chờ
// "writing" của lượt (cả lượt chờ tối đa WAIT_MS, không chờ lại từ đầu cho mỗi gói / cỡ máy). Chỉ kết quả DÙNG ĐƯỢC được nhớ hết
// lượt; kết quả đường cũ chỉ được dùng chung trong lúc đang quyết (A1, soát #1299).
// N2 (soát #1305): ngân sách chờ tính theo ĐỒNG HỒ trên hợp các khoảng chờ: `busy` = số gói đang chờ "writing", `since` = lúc gói
// đầu tiên bắt đầu chờ trong đợt đang mở; gói song song cùng chờ chỉ tiêu ngân sách một lần, và gói bắt đầu chờ ở phút 10 chỉ
// còn 10 phút. `waitedMs` = phần đã đóng.
// N1 (soát #1305): `retried` = khoá dữ liệu đã THỬ LẠI một lần trong lượt mà vẫn không dùng được vì lý do không tự hết (mã đọc
// khác, NCC lệch khi dấu "done", chưa có bản chuẩn, lỗi đọc…): gói sau cùng khoá đọc lại MỘT lần, không ngủ thử lại 1 phút nữa.
// `parent` (soát #1346 N1): memo của nguồn khác trong CÙNG lượt (BĐK nhớ riêng `gates` nhưng chung ngân sách chờ với động cơ):
// phần đã chờ của parent tính vào ngân sách của memo này, nên động cơ chờ 20 phút thì BĐK không chờ thêm 20 phút.
export const runMemo = (parent = null) => ({ gates: new Map(), waitedMs: 0, busy: 0, since: 0, retried: new Set(), parent });
const spentOf = (memo, now) => memo.waitedMs + (memo.busy ? Math.max(0, now - memo.since) : 0) + (memo.parent ? spentOf(memo.parent, now) : 0);
// Khoá dữ liệu: NCC lượt dùng (id + updated_at trên web) + băm mã đọc của checkout. Cùng khoá = cùng dữ liệu đầu vào của bản chuẩn.
export const gateKeyOf = (stamps, readers) => crypto.createHash("sha256")
  .update(JSON.stringify([stamps.map((s) => `${s.id}|${s.updated_at}`).sort(), Object.entries(readers || {}).sort()])).digest("hex");

// Quyết lượt có dùng bản chuẩn không. io: { stamp(), head(), stamps() → [{ id, updated_at }], readers(), load(stamp) → Map,
// now(), sleep(ms), log?(chữ kỹ thuật) }. suppliers = bản ghi NCC lượt đang dùng (đã bỏ loại trừ; bản ghi incomplete
// có thể còn, cổng tự bỏ khỏi phép so — Q1).
// → { std: Map | null, suppliers (luôn đủ, không bỏ NCC nào), note: "" | câu ghi vào kết quả lượt, gate }.
// KHÔNG BAO GIỜ dừng lượt (Khoa 30/11): mọi lỗi → đường cũ + câu ghi rõ bằng tiếng Việt (chữ kỹ thuật chỉ vào `log`). Dấu lệch,
// KỂ CẢ ca chỉ lệch vài NCC → cả lượt đường cũ, không bỏ NCC, không trộn (K4, Khoa 01/12/2026). Chỉ chờ khi lý do tự hết
// (stamp-gate.mjs waitGate). `memo` (runMemo) = nhớ trong lượt; null = không nhớ (test).
export async function stdForRun(suppliers, io, { waitMs = WAIT_MS, everyMs = 60 * 1000, retryMs = RETRY_MS, timeoutS = 30, memo = null } = {}) {
  // Q1 (Khoa 07/12/2026): NCC `status: "incomplete"` KHÔNG vào phép so dấu. Lượt bot thật (answer / find) truyền cả bản ghi
  // incomplete (allDocs("supplier") không lọc), nhưng Gợi ý không dùng chúng: web/catalog.js builder → addSupplier bỏ
  // `s.status === "incomplete"`, bản chuẩn cũng bỏ (spec-standard.mjs, upload.mjs không đăng). 4 NCC chỉ có trên web (dấu `ahead`)
  // từng đưa MỌI lượt về đường cũ. Chỉ bỏ khỏi phép so; `suppliers` trả về giữ nguyên. NCC đầy đủ lệch → vẫn đường cũ cả lượt (K4).
  const ids = new Set(suppliers.filter((s) => s?.status !== "incomplete").map((s) => s.id));
  const log = io.log || (() => {});
  // Chỉ NCC lượt dùng: bản ghi "incomplete" / loại trừ trên web không vào bản chuẩn, cũng không vào lượt. NCC của lượt không có
  // dấu (không có trong danh sách trên web) → mục `updated_at: null`, cổng coi là lệch (N3, soát #1305; trước đây bị bỏ qua lặng lẽ).
  const mine = async () => {
    const got = (await io.stamps()).filter((s) => s && ids.has(s.id));
    const seen = new Set(got.map((s) => s.id));
    return [...got, ...[...ids].filter((id) => typeof id === "string" && !seen.has(id)).map((id) => ({ id, updated_at: null }))];
  };
  let key = null;
  if (!memo) return decide();
  try { key = gateKeyOf(await mine(), await io.readers()); } catch (e) { log(`bản chuẩn: không lập được khoá nhớ (${e?.message || e})`); }
  if (key && memo.gates.has(key)) return memo.gates.get(key);
  const p = decide();
  if (key) {
    // A1 (soát #1299): chỉ NHỚ kết quả dùng được. Lúc đang quyết, gói cùng khoá dùng chung Promise này (một lần chờ / tải); quyết
    // xong mà không dùng được (đọc lỗi thoáng qua, "writing" chưa xong…) thì xoá, gói sau trong lượt quyết lại (ngân sách chờ
    // `memo.waitedMs` vẫn cộng dồn nên không chờ lại từ đầu).
    memo.gates.set(key, p);
    const drop = () => { if (memo.gates.get(key) === p) memo.gates.delete(key); };
    p.then((r) => { if (!r?.std) drop(); }, drop);
  }
  return p;

  async function decide() {
    let last = null;
    const gio = { ...io, stamp: async () => (last = await io.stamp()), stamps: mine };
    const prior = memo ? spentOf(memo, io.now()) : 0;
    // N1: khoá này đã thử lại trong lượt (gói trước) → không ngủ thử lại nữa.
    const again = !!(memo && key && memo.retried?.has(key));
    const budget = memo ? {
      begin: () => { if (memo.busy++ === 0) memo.since = io.now(); },
      end: () => { if (--memo.busy === 0) memo.waitedMs += Math.max(0, io.now() - memo.since); },
      spentMs: () => spentOf(memo, io.now()),
      leftMs: () => waitMs - spentOf(memo, io.now()),
    } : null;
    const w = await waitGate(gio, { waitMs, everyMs, retryMs: again ? 0 : retryMs, timeoutS, priorMs: prior, budgetMs: waitMs, budget });
    if (memo && key && w.retried && !w.ok) (memo.retried ||= new Set()).add(key);
    if (w.gate?.error) log(`bản chuẩn: đọc dấu lỗi: ${w.gate.error}`);
    const old = (why) => ({ std: null, suppliers, note: `Không dùng được bản chuẩn, lượt này chạy đường cũ: ${why}`, gate: w.gate });
    if (!w.ok) {
      if (w.gate?.reason !== "suppliers" || !w.gate.drop?.length) return { std: null, suppliers, note: w.note || noteOf(w.gate), gate: w.gate };
      const recheck = w.retried ? `kiểm lại sau ${Math.round(retryMs / 60000)} phút vẫn lệch` : again ? "đã kiểm lại ở gói trước trong lượt bot này, vẫn lệch" : "không kiểm lại";
      return old(`${w.gate.drop.length} nhà cung cấp chưa vào bản chuẩn (${w.gate.stale.map((s) => `${s.id}: ${WHY_VI[s.why] || s.why}`).join("; ")}); không có lượt đăng bản chuẩn nào đang chạy, ${recheck}`);
    }
    const late = (e) => (isTimeout(e) ? ` (quá ${timeoutS} giây không trả lời)` : "");
    let std;
    try { std = await io.load(last); } catch (e) { log(`bản chuẩn: tải lỗi: ${e?.message || e}`); return old(`không tải được bản chuẩn từ web${late(e)}`); }
    // Bản chuẩn có thể được đăng lại trong lúc tải: đọc lại đầu dấu, khác thì không trộn.
    try {
      const h = await io.head();
      if (!h || h.state !== "done" || h.at !== last?.at) return old("bản chuẩn được đăng lại trong lúc máy bot đang tải");
    } catch (e) { log(`bản chuẩn: đọc lại dấu lỗi: ${e?.message || e}`); return old(`không đọc lại được dấu phiên bản sau khi tải bản chuẩn${late(e)}`); }
    return { std, suppliers, note: "", gate: w.gate };
  }
}
// S4 (soát #1306): câu lý do của cổng ghi vào `result.notes` của kết quả đã lưu (đối chiếu cấu hình mới của Tìm NCC quyết LẠI trên kết
// quả lưu từ lượt trước). Mỗi kết quả chỉ giữ MỘT câu lý do của cổng — câu của quyết định mới nhất: câu "đường cũ" cũ bị gỡ khi lượt
// này dùng được bản chuẩn (note rỗng), và câu khác số phút / khác lý do không cộng dồn. Câu khác của kết quả giữ nguyên thứ tự.
export const GATE_NOTE_PREFIX = "Không dùng được bản chuẩn, lượt này chạy đường cũ";
export const isGateNote = (s) => typeof s === "string" && s.startsWith(GATE_NOTE_PREFIX);
export function withGateNote(notes, note) {
  const rest = (notes || []).filter((s) => !isGateNote(s));
  return note ? [...rest, note] : rest;
}
export { gateOf, readersOf };
