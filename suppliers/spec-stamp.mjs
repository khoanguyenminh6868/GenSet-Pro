// Dấu phiên bản chung của bản chuẩn (Q1 bước 5, Khoa 30/11/2026: "dữ liệu chỉ là 1, không được lệch"; thiết kế dieu-phoi
// nghiem-thu/buoc-5-ke-hoach.md mục 7.2 a). Ghi MỘT dòng spec_std id "meta:current" (part "meta", không đổi schema):
//   { v, state: "writing" | "done", commit, readers: { tệp: hash }, suppliers: { id: { u, h } }, ahead: [{ id, u, h, why }],
//     notOnWeb: [id], at }
// suppliers = NCC trên web (docs coll supplier) mà bản ghi y bản ghi trong cn/ của commit đã dựng bản chuẩn (h = sha256 JSON
// khoá sắp xếp, u = updated_at trên web). ahead = NCC trên web khác git (Tìm NCC / Tìm Thông Số ghi lên web trước khi PR merge,
// hoặc lượt đăng dở): bản chuẩn KHÔNG dựng từ bản trên web của chúng. notOnWeb = bản ghi git chưa có trên web.
//   node suppliers/spec-stamp.mjs --begin [--dry]   đầu lượt workflow: giữ dấu cũ, đặt state "writing" (bản chuẩn sắp đổi)
//   node suppliers/spec-stamp.mjs --done  [--dry]   cuối lượt, chỉ khi Publish + Spec standard thành công: dấu mới, "done"
// Ghi thật CHỈ khi SPEC_STD_PUBLISH=1 (như bước Spec standard). Bước lỗi giữa chừng → dấu ở "writing" → trang và bot thấy lệch.
// Egress: đọc id + updated_at của mọi NCC (vài chục KB) + dấu cũ (~50 KB); CHỈ tải data của NCC có updated_at khác dấu cũ
// (lần đầu ~10 MB, sau đó chỉ bản ghi đổi). CHƯA đăng lại bản ghi web ở sau git (PR sau): chỉ ghi vào `ahead`.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readersOf } from "./stamp-gate.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const META_ID = globalThis.GenbidSpecStd.STAMP_ID;
const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// Cùng dạng `stable` của spec-standard.mjs (khoá sắp xếp mọi tầng). Không import spec-standard: nó nạp cả config-bot.
export const stable = (v) => JSON.stringify(v, (_, x) => (x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => cmp(a, b))) : x));
export const recHash = (rec) => crypto.createHash("sha256").update(stable(rec)).digest("hex").slice(0, 16);

// Bản ghi git sẽ lên web (như upload.mjs: bỏ "incomplete"): Map id → h.
export function gitRecords(dir = path.join(ROOT, "cn")) {
  const m = new Map();
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".json")).sort()) {
    const rec = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
    if (rec && rec.status !== "incomplete" && typeof rec.id === "string") m.set(rec.id, recHash(rec));
  }
  return m;
}

// Hàm thuần. git: Map id → h; web: [{ id, u, h }].
export function stampOf({ commit, readers, git, web, at }) {
  const suppliers = {}, ahead = [], seen = new Set();
  for (const w of [...web].sort((a, b) => cmp(a.id, b.id))) {
    seen.add(w.id);
    if (git.get(w.id) === w.h) suppliers[w.id] = { u: w.u, h: w.h };
    else ahead.push({ id: w.id, u: w.u, h: w.h, why: git.has(w.id) ? "khác git" : "chưa có ở git" });
  }
  const notOnWeb = [...git.keys()].filter((id) => !seen.has(id)).sort(cmp);
  return { v: 1, state: "done", commit, readers, suppliers, ahead, notOnWeb, at };
}
// Bản "writing" giữ mọi trường của dấu cũ (bộ đệm u / h cho lượt --done) nhưng không dùng được.
export const writingOf = (prev, at) => ({ ...(prev && typeof prev === "object" ? prev : { v: 1 }), state: "writing", at });

// u / h đã biết từ dấu cũ (cả suppliers lẫn ahead): NCC có updated_at y vậy thì không tải lại data.
export function knownOf(prev) {
  const m = new Map();
  if (!prev) return m;
  for (const [id, e] of Object.entries(prev.suppliers || {})) if (e && e.u && e.h) m.set(id, e);
  for (const a of prev.ahead || []) if (a && a.id && a.u && a.h) m.set(a.id, a);
  return m;
}
const sameTime = (a, b) => Number.isFinite(Date.parse(a)) && Date.parse(a) === Date.parse(b);

// ---------- Supabase (service key của workflow; test thay `fetch`) ----------
export async function webSuppliers(SB, H, prev, { fetch: f = fetch, batch = 50 } = {}) {
  let bytes = 0;
  const get = async (q, range) => {
    const r = await f(`${SB}/rest/v1/docs?${q}`, { headers: { ...H, ...(range ? { Range: range } : {}) } });
    const text = await r.text();
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${text.slice(0, 200)}`);
    bytes += text.length;
    return JSON.parse(text);
  };
  const stamps = [];
  for (let from = 0; ; from += 1000) {
    const page = await get("coll=eq.supplier&select=id,updated_at&order=id", `${from}-${from + 999}`);
    stamps.push(...page);
    if (page.length < 1000) break;
  }
  const known = knownOf(prev), out = [], want = [];
  for (const s of stamps) {
    const k = known.get(s.id);
    if (k && sameTime(k.u, s.updated_at)) out.push({ id: s.id, u: s.updated_at, h: k.h });
    else want.push(s);
  }
  for (let i = 0; i < want.length; i += batch) {
    const part = want.slice(i, i + batch);
    const ids = encodeURIComponent(part.map((s) => `"${s.id.replace(/["\\]/g, "\\$&")}"`).join(","));
    const rows = await get(`coll=eq.supplier&select=id,updated_at,data&id=in.(${ids})&order=id`);
    const by = new Map(rows.map((x) => [x.id, x]));
    for (const s of part) {
      const x = by.get(s.id);
      // Đọc lại thấy updated_at khác (vừa ghi giữa hai lần đọc): lấy cặp của lần đọc data, cặp đó khớp nhau.
      if (x) out.push({ id: s.id, u: x.updated_at, h: recHash(x.data) });
    }
  }
  return { web: out, fetched: want.length, bytes };
}
export async function readStamp(SB, H, { fetch: f = fetch } = {}) {
  const r = await f(`${SB}/rest/v1/spec_std?id=eq.${encodeURIComponent(META_ID)}&select=data`, { headers: H });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return (await r.json())[0]?.data ?? null;
}
export const metaRow = (data) => ({ id: META_ID, part: "meta", hash: recHash({ ...data, at: undefined }), data });
export async function writeStamp(SB, H, data, { fetch: f = fetch } = {}) {
  const r = await f(`${SB}/rest/v1/spec_std?on_conflict=id`, { method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify([{ ...metaRow(data), updated_at: new Date().toISOString() }]) });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
}

// Thử lại vài lần cho lỗi thoáng qua (mạng, 5xx); vẫn lỗi thì ném lỗi cuối.
export async function retry(fn, { tries = 3, delayMs = 5000, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), log = () => {} } = {}) {
  let last;
  for (let i = 1; i <= tries; i++) {
    try { return await fn(); } catch (e) {
      last = e;
      log(`lần ${i}/${tries} lỗi: ${String(e?.message || e)}`);
      if (i < tries) await sleep(delayMs * i);
    }
  }
  throw last;
}

export async function run(mode, { dry = false, env = process.env, fetch: f = fetch, log = console.log, commit = null, readers = null, git = null, now = () => new Date().toISOString(), sleep, delayMs } = {}) {
  const SB = env.SUPABASE_URL, KEY = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SB || !KEY) { log("Không có SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY: bỏ qua."); return null; }
  const H = { apikey: KEY, Authorization: `Bearer ${KEY}` }, write = !dry && env.SPEC_STD_PUBLISH === "1";
  if (mode === "begin") {
    // Bước bắt đầu thử lại (lỗi đọc dấu thoáng qua không được chặn việc đăng NCC; xem supplier-publish.yml).
    return retry(async () => {
      const prev = await readStamp(SB, H, { fetch: f });
      const data = writingOf(prev, now());
      log(`${META_ID}: đặt state "writing"${write ? "" : " (chưa ghi: SPEC_STD_PUBLISH chưa bật hoặc --dry)"}.`);
      if (write) await writeStamp(SB, H, data, { fetch: f });
      return data;
    }, { log, sleep, delayMs });
  }
  const prev = await readStamp(SB, H, { fetch: f });
  const { web, fetched, bytes } = await webSuppliers(SB, H, prev, { fetch: f });
  const data = stampOf({ commit, readers: readers || readersOf(), git: git || gitRecords(), web, at: now() });
  const size = Buffer.byteLength(JSON.stringify(data));
  log(`${META_ID}: ${Object.keys(data.suppliers).length} NCC khớp git, ${data.ahead.length} khác git (ahead), ${data.notOnWeb.length} chưa lên web; tải data ${fetched} NCC (${(bytes / 1e6).toFixed(2)} MB); dấu ${(size / 1e3).toFixed(0)} KB${write ? "" : " (chưa ghi)"}.`);
  for (const a of data.ahead) log(`  ahead ${a.id}: ${a.why}`);
  if (write) await writeStamp(SB, H, data, { fetch: f });
  return data;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), mode = argv.includes("--begin") ? "begin" : argv.includes("--done") ? "done" : null;
  if (!mode) { console.error("Dùng: --begin | --done [--dry]"); process.exit(2); }
  let commit = process.env.GITHUB_SHA || null;
  if (!commit) try { commit = execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim(); } catch {}
  await run(mode, { dry: argv.includes("--dry"), commit });
}
