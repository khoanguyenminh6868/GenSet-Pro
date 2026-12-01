// Kiểm "một dữ liệu" phía bot (Q1 bước 5, Khoa 30/11/2026; thiết kế dieu-phoi nghiem-thu/buoc-5-ke-hoach.md mục 7): bản chuẩn
// spec_std mà bot đọc phải dựng từ ĐÚNG những bản ghi NCC bot đang dùng và ĐÚNG mã đọc của checkout bot. Luật so ở
// web/spec-std.js (stampCheck, dùng chung với trang); ở đây là băm tệp mã + chờ + quyết theo các câu Khoa chốt:
//   Q1-A = b: hết hạn chờ, lượt CHẠY KHÔNG CÓ các NCC chưa vào bản chuẩn và ghi rõ trong kết quả (không dừng cả lượt).
//   Q1-B = có: kiểm chặt mã đọc (READERS) của checkout bot = mã đã dựng bản chuẩn.
//   Q1-C = 20 phút: chờ bản chuẩn mới đăng xong.
// Module nhẹ, KHÔNG import config-bot / spec-standard (config-bot sẽ import tệp này; spec-stamp.mjs dùng readersOf).
// Nối vào lượt bot qua std-engine.mjs stdForRun / config-bot prep (buoc-5-goi-y-doc-chuan), CHỈ khi cờ GENBID_STD_ENGINE=1
// (mặc định tắt: không có gì ở đây chạy khi bot chạy). Ca chỉ lệch NCC: K4 (Khoa 01/12/2026) = cả lượt chạy đường cũ, không bỏ
// NCC, không trộn; bot KHÔNG dùng `gate.drop` / câu "chạy không có N nhà cung cấp" của noteOf (giữ ở đây vì spec-stamp.test
// kiểm luật so dấu; lựa chọn GENBID_STD_STALE "drop" đã bỏ hẳn ở std-engine.mjs).
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
await import(pathToFileURL(path.join(REPO, "web", "spec-std.js")).href);
const S = globalThis.GenbidSpecStd;
export const READERS = S.READERS;
export const WAIT_MS = 20 * 60 * 1000;

// sha256 (16 ký tự đầu) của chữ tệp, xuống dòng CRLF → LF: checkout Windows và Linux của workflow ra cùng số. Trang băm cùng
// cách (shim.js genbidReaderHashes).
export const textHash = (text) => crypto.createHash("sha256").update(String(text).replace(/\r\n/g, "\n"), "utf8").digest("hex").slice(0, 16);
// { tệp: hash } của mọi READERS trong checkout `root`; tệp không có → "missing" (khác mọi hash, nên lệch).
export function readersOf(root = REPO, files = READERS) {
  const out = {};
  for (const f of files) {
    try { out[f] = textHash(fs.readFileSync(path.join(root, f), "utf8")); } catch { out[f] = "missing"; }
  }
  return out;
}

// Một lần kiểm: stamp (meta:current hoặc null), stamps = [{ id, updated_at }] NCC bot đang dùng (kind=stamps của /api/requests),
// readers = readersOf() của checkout. → { ok, reason, readers, stale, drop: [id] }. `drop` = NCC phải bỏ nếu hết hạn chờ: chỉ
// có nghĩa khi dấu đọc được, đã xong ("done") và mã đọc khớp; ngược lại null (không biết bản chuẩn dựng từ đâu: không dùng
// được bản chuẩn, bỏ NCC cũng không cứu được).
export function gateOf(stamp, stamps, readers) {
  const c = S.stampCheck(stamp, { suppliers: (stamps || []).map((s) => ({ id: s.id, u: s.updated_at })), readers });
  return { ...c, drop: c.reason === null || c.reason === "suppliers" ? c.stale.map((s) => s.id) : null };
}

// Câu ghi theo TỪNG lý do, đúng sự thật (A1, soát 01/12/2026): không hứa "tự hết".
export const WHY_VI = { new: "mới trên web, chưa có trong bản chuẩn", changed: "sửa sau lần đăng bản chuẩn", ahead: "bản trên web khác bản trong git" };
const REASON_VI = {
  none: "chưa có bản chuẩn",
  writing: "bản chuẩn đang được đăng lại hoặc lần đăng gần nhất chưa xong",
  readers: "máy bot và bản chuẩn khác phiên bản mã",
  "reader-empty": "không so được mã đọc hoặc danh sách nhà cung cấp của máy bot với bản chuẩn",
  error: "không đọc được dấu phiên bản của bản chuẩn",
};
// Lỗi quá hạn của fetch (AbortSignal.timeout → TimeoutError; bản node cũ → AbortError).
export const isTimeout = (e) => e?.name === "TimeoutError" || e?.name === "AbortError" || e?.timeout === true;
const hhmm = (iso) => { const t = Date.parse(iso || ""); return Number.isFinite(t) ? `${new Date(t).toISOString().slice(0, 16).replace("T", " ")} UTC` : "không rõ giờ"; };
// Câu ghi vào kết quả (Q1-A: ghi rõ, không lặng lẽ). x (bot, buoc-5-truoc-khi-bat mục 1): { waitedMs } = đã chờ "writing" bao lâu;
// { stuck: at } = dấu "writing" từ lúc at, quá STUCK_MS (lượt đăng dừng giữa chừng); { timeoutS } = đọc dấu quá hạn.
export function noteOf(g, x = {}) {
  if (g.ok) return "";
  if (g.drop) return `Có nhà cung cấp vừa sửa trên web, bản chuẩn chưa tính tới; lượt này chạy không có ${g.drop.length} nhà cung cấp đó: ${g.stale.map((s) => `${s.id} (${WHY_VI[s.why] || s.why})`).join(", ")}`;
  let why = `${REASON_VI[g.reason] || g.reason}${g.readers.length ? ` (${g.readers.join(", ")})` : ""}`;
  if (g.reason === "writing" && x.stuck) why = `lần đăng bản chuẩn gần nhất dừng giữa chừng (bắt đầu ${hhmm(x.stuck)}, quá ${Math.round(STUCK_MS / 60000)} phút chưa xong)`;
  else if (g.reason === "writing" && x.waitedMs != null) why += `; chờ ${Math.round(x.waitedMs / 60000)} phút vẫn chưa xong`;
  else if (g.reason === "writing" && x.budgetGone) why += `; lượt bot này đã chờ đủ ${Math.round(WAIT_MS / 60000)} phút ở gói trước nên không chờ thêm`;
  if (g.reason === "error" && g.timeout) why += ` (quá ${x.timeoutS || 30} giây không trả lời)`;
  return `Không dùng được bản chuẩn, lượt này chạy đường cũ: ${why}`;
}

// Lý do nào ĐÁNG CHỜ (buoc-5-truoc-khi-bat mục 1, 01/12/2026). Chỉ "writing" tự hết: workflow supplier-publish đặt "writing" ở bước
// đầu và "done" ở bước cuối, một lượt chạy 2–5 phút (40 lượt gần nhất tới 01/12/2026). Mọi lý do khác chỉ hết khi có việc ở NGOÀI
// lượt bot: "readers" (checkout bot kéo main / workflow dựng lại với mã mới), "none", "reader-empty", "error" (máy chủ / mạng),
// "suppliers" khi dấu đã "done" (new / changed / ahead: bản ghi Tìm NCC đăng web trước, PR còn chờ CI rồi merge rồi workflow mới
// chạy; PR kẹt thì không bao giờ) → không chờ 20 phút, chỉ THỬ LẠI MỘT LẦN sau RETRY_MS: phủ ca workflow sắp bắt đầu (vừa merge main:
// mã đọc khác / NCC khác cho tới bước "bắt đầu") và lỗi thoáng qua; lần thử lại thấy "writing" thì chờ như thường.
// "writing" mà dấu bắt đầu (`at` của writingOf) cũ hơn STUCK_MS = lượt đăng dừng giữa chừng (lượt bị huỷ, như 45537452562 ngày
// 25/11/2026): không tự hết, không chờ.
export const RETRY_MS = 60 * 1000;
export const STUCK_MS = 30 * 60 * 1000;
export const stuckOf = (stamp, now) => { const t = Date.parse(stamp?.at || ""); return Number.isFinite(t) && now - t > STUCK_MS; };

// Chờ tới khi khớp, tối đa `waitMs` (Q1-C), CHỈ khi lý do tự hết (trên). io: { stamp() → dấu, stamps() → [{ id, updated_at }],
// readers() → {…}, now(), sleep(ms) }, mỗi vòng đọc lại cả ba. Đọc lỗi = lý do "error" (không chờ, thử lại một lần).
// → { ok, timedOut, gate, note, rounds, waitedMs (thời gian chờ "writing", không tính lần thử lại), stuck }.
export async function waitGate(io, { waitMs = WAIT_MS, everyMs = 60 * 1000, retryMs = RETRY_MS, timeoutS = 30 } = {}) {
  const t0 = io.now();
  let g = null, rounds = 0, retried = false, waitedMs = 0;
  for (;;) {
    rounds++;
    let stamp = null;
    try {
      const [s, stamps, readers] = await Promise.all([io.stamp(), io.stamps(), io.readers()]);
      stamp = s;
      g = gateOf(s, stamps, readers);
    } catch (e) {
      g = { ok: false, reason: "error", readers: [], stale: [], drop: null, error: String(e?.message || e), ...(isTimeout(e) ? { timeout: true } : {}) };
    }
    if (g.ok) return { ok: true, timedOut: false, gate: g, note: "", rounds, waitedMs, stuck: false };
    const stuck = g.reason === "writing" && stuckOf(stamp, io.now());
    if (g.reason === "writing" && !stuck) {
      if (waitedMs + everyMs > waitMs) return { ok: false, timedOut: true, gate: g, note: noteOf(g, waitedMs ? { waitedMs } : { budgetGone: true }), rounds, waitedMs, stuck: false };
      await io.sleep(everyMs);
      waitedMs += everyMs;
      continue;
    }
    if (!retried && retryMs > 0) { retried = true; await io.sleep(retryMs); continue; }
    return { ok: false, timedOut: false, gate: g, note: noteOf(g, { ...(stuck ? { stuck: stamp.at } : {}), timeoutS }), rounds, waitedMs, stuck };
  }
}
