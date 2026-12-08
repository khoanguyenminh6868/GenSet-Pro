// Nguồn bản chuẩn BỘ ĐIỀU KHIỂN cho lượt bot (việc C bước 2; đặc tả nghiem-thu/ctl-hsmt-de-xuat.md mục 3.2.3 nhánh dieu-phoi):
// `check(…, { ctlStd })` (ctl-req.mjs, bước 1 #1338) chấm yêu cầu BĐK của HSMT theo GIÁ TRỊ bản chuẩn; tệp này lấy các giá trị đó.
// CỜ RIÊNG, MẶC ĐỊNH BẬT (Khoa 08/12/2026): GENBID_STD_CTL, CHỈ "0" là tắt. Tắt = không gì ở đây chạy, `check` y main.
// Cùng cổng dấu phiên bản với bản chuẩn động cơ (stamp-gate.mjs qua std-engine.mjs stdForRun: bot và bản chuẩn cùng phiên bản mã,
// cùng updated_at NCC; không thì cả lượt chấm như cũ + câu ghi rõ). Quyết định ghi vào thư mục lượt (`ctl-std.json`) để lệnh
// `check --dir .` của agent và checkDir của bot sau lượt đọc CÙNG một bản; không có tệp = chấm như cũ.
// Module nhẹ: KHÔNG import config-bot / spec-standard (config-bot import tệp này; spec-standard import config-bot). Nguồn dựng tại chỗ
// nạp spec-standard.mjs bằng import ĐỘNG (như std-engine.mjs localSource).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { STD_FIELDS } from "./ctl-req.mjs";

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

export const ENV = "GENBID_STD_CTL";
// Mặc định BẬT (Khoa 08/12/2026, như GENBID_STD_ENGINE ở #1329): chỉ "0" là tắt (tắt khẩn cấp), không đặt / giá trị khác = bật.
export const stdCtlOn = (env = process.env) => String(env[ENV] ?? "").trim() !== "0";
// Chỉ các trường ctl-req.mjs đọc (hasStdData / ctlStdEval); `full=1` vì luật cần `raw` (câu trích = dòng nguồn nguyên văn) và `src`
// (factSrc). API chỉ cho `full` ở part controller (web/api/specstd.js queryOf).
export const FIELDS = STD_FIELDS;
export const PAGE = 1000;
export const QUERY = `kind=specstd&part=controller&fields=${FIELDS.join(",")}&full=1`;
// Tệp trong thư mục lượt (prep / checkNewConfigs ghi, checkDir đọc).
export const FILE = "ctl-std.json";

// docs [{ key, fields }] → Map khoá BĐK (CAT.keyOf) → fields (đúng dạng `check` nhận).
export function indexOf(docs) {
  const m = new Map();
  for (const d of docs || []) if (d && typeof d.key === "string" && d.fields && typeof d.fields === "object") m.set(d.key, d.fields);
  return m;
}
const pick = (fields) => Object.fromEntries(FIELDS.filter((k) => Array.isArray(fields?.[k])).map((k) => [k, fields[k]]));

// Dựng tại chỗ bằng spec-standard.mjs của CÙNG checkout (GENBID_LOCAL_SUPPLIERS, đo). Chỉ giữ FIELDS như bản tải từ web.
export async function localSource(suppliers, opts = {}) {
  const SS = await import(pathToFileURL(path.join(REPO, "suppliers", "spec-standard.mjs")).href);
  return indexOf(SS.standardOf(suppliers, opts).filter((d) => d.part === "controller").map((d) => ({ key: d.key, fields: pick(d.fields) })));
}
// Thật: /api/requests?kind=specstd&part=controller&…&full=1 (ingest token). Bộ đệm theo dấu (commit + at) như std-engine.mjs.
// Trả lời thiếu `raw` ở mọi giá trị (API cũ bỏ `full`) → ném lỗi: không chấm bằng bản chuẩn không có câu trích (đường cũ).
export async function remoteSource(get, { cacheFile = null, stamp = null } = {}) {
  const tag = stamp && stamp.at ? `${stamp.commit || ""}|${stamp.at}|ctl` : null;
  if (cacheFile && tag) {
    try { const c = JSON.parse(fs.readFileSync(cacheFile, "utf8")); if (c.tag === tag && Array.isArray(c.docs)) return indexOf(c.docs); } catch {}
  }
  const docs = [];
  for (let from = 0; ; from += PAGE) {
    const page = await get(`${QUERY}&from=${from}`);
    if (!Array.isArray(page)) throw new Error("bản chuẩn BĐK: trả lời không phải danh sách");
    docs.push(...page.map((d) => ({ key: d?.key, fields: d?.fields || {} })));
    if (page.length < PAGE) break;
  }
  const items = docs.flatMap((d) => Object.values(d.fields).flat());
  if (items.length && !items.some((it) => it && typeof it.raw === "string")) throw new Error("bản chuẩn BĐK: máy chủ không trả raw (full=1 chưa có trên web)");
  if (cacheFile && tag) { try { fs.mkdirSync(path.dirname(cacheFile), { recursive: true }); fs.writeFileSync(cacheFile, JSON.stringify({ tag, docs })); } catch {} }
  return indexOf(docs);
}

// Tệp lượt: [{ key, fields }] sắp theo khoá (ổn định). null / Map rỗng → không ghi (và xoá tệp cũ nếu có: thư mục lượt dùng lại).
export function writeRunFile(dir, map) {
  const f = path.join(dir, FILE);
  if (!map || !map.size) { fs.rmSync(f, { force: true }); return false; }
  fs.writeFileSync(f, JSON.stringify([...map].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([key, fields]) => ({ key, fields }))), "utf8");
  return true;
}
// Không có tệp → null (chấm như cũ). Tệp hỏng → ném (lượt không được chấm nửa vời mà không ai biết).
export function readRunFile(dir) {
  const f = path.join(dir, FILE);
  if (!fs.existsSync(f)) return null;
  const m = indexOf(JSON.parse(fs.readFileSync(f, "utf8")));
  return m.size ? m : null;
}
// Câu ghi vào kết quả lượt khi cờ bật mà cổng / tải không cho dùng bản chuẩn BĐK.
export const NOTE_PREFIX = "Yêu cầu bộ điều khiển chấm như cũ (không theo bản chuẩn BĐK)";
export const noteOf = (why) => (why ? `${NOTE_PREFIX}: ${String(why).replace(/^Không dùng được bản chuẩn, lượt này chạy đường cũ:\s*/, "")}` : "");
