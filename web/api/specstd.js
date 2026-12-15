// Bản chuẩn thông số cho trang (bảng RIÊNG spec_std, suppliers/spec-standard.mjs; bước 5 chuẩn hoá datasheet, Khoa chốt
// 24/11/2026: không realtime, đọc qua API riêng). Đọc bằng token của thành viên đang đăng nhập: chính sách RLS spec_std_read
// (web/supabase/schema.sql) quyết ai được đọc, hàm không dùng khoá dịch vụ.
// GET ?part=engine&fields=cylinders,cyl_layout[&has=cylinders][&sup=1][&vote=1][&from=N][&full=1]
//   → tối đa 1000 dòng [{ id, key, hash, model, make, fields: { <trường>: [...] } }], thứ tự theo id.
// Mỗi mục của trường chỉ giữ value / unit / cond / missing / suppliers / origin: `raw` (chữ nguồn) và `src` (vị trí dòng nguồn)
// trang không dùng (SHOW_SRC = false), chỉ trả khi `full=1`. `ids` (id các NCC ghi giá trị, Q2 bước 5) chỉ trả khi `sup=1`
// (nhóm gộp giá trị cần hợp NCC: tỉ số nén); `maker` (cờ tờ của hãng) trả cùng `sup=1` (màn Thông số động cơ, 14/12/2026). Bỏ ở đây chỉ bớt phần Vercel → trình duyệt; Supabase → Vercel
// vẫn tải cả mục (PostgREST không cắt khoá con của phần tử mảng JSON), muốn bớt nữa phải có view riêng.
// Không có lọc theo id: khoá model có "★", "/", "°", dấu phẩy (engine:1104A44TG1★, engine:19,000MAX) mà `in.(…)` của PostgREST
// tách theo dấu phẩy; trang chưa cần đọc từng model.
// Chỉ lấy các trường xin (đường dẫn JSON của PostgREST) chứ không lấy cả doc: 6.309 doc động cơ ~ chục MB, nhóm xi lanh chỉ cần
// hai trường (Supabase Free: egress 5 GB/tháng). Doc đã "gone" (không còn sinh ra) không trả.
import { SB_URL } from "./_supabase.js";

const PARTS = new Set(["engine", "alternator", "controller", "genset"]);
const FIELD_RE = /^[a-z][a-z0-9_]{0,39}$/;
// MAX_FIELDS: nhóm lớn nhất là `ctl` của web/spec-std.js (41 trường từ 03/12/2026, khối "Bảo vệ, hiển thị"); nâng cùng lúc với trang.
export const PAGE = 1000, MAX_FIELDS = 44, MAX_FROM = 100000;
const KEEP = ["value", "unit", "cond", "missing", "suppliers", "origin"];
// Trường mà doc có thể mang `unread.<trường>` (id NCC bị bỏ hẳn vì không đọc chắc được số; spec-standard.mjs UNREAD_FIELDS):
// chỉ trả cùng `sup=1` (cùng loại thông tin với `ids`) và chỉ khi dòng có.
const UNREAD = new Set(["displacement"]);

export function queryOf(q) {
  const part = String(q.part || "");
  if (!PARTS.has(part)) return { error: "part" };
  const fields = String(q.fields || "").split(",").filter(Boolean);
  if (!fields.length || fields.length > MAX_FIELDS || !fields.every((f) => FIELD_RE.test(f)) || new Set(fields).size !== fields.length) return { error: "fields" };
  const has = q.has ? String(q.has) : null;
  if (has && !fields.includes(has)) return { error: "has" };
  if (q.ids != null) return { error: "ids" };
  const from = Math.max(0, parseInt(q.from, 10) || 0);
  if (from > MAX_FROM) return { error: "from" };
  // Bí danh f_<trường> để khỏi đụng các cột id / hash / model / make.
  const select = ["id", "hash", "model:data->model", "make:data->make", ...fields.map((f) => `f_${f}:data->fields->${f}`),
    ...(q.sup === "1" ? fields.filter((f) => UNREAD.has(f)).map((f) => `u_${f}:data->unread->${f}`) : [])].join(",");
  let qs = `select=${select}&part=eq.${part}&hash=neq.gone&order=id`;
  if (has) qs += `&data->fields->${has}=not.is.null`;
  return { part, fields, qs, range: `${from}-${from + PAGE - 1}`, full: q.full === "1", sup: q.sup === "1", vote: q.vote === "1" };
}
const slim = (it, keep = KEEP) => (it && typeof it === "object" && !Array.isArray(it) ? Object.fromEntries(keep.filter((k) => it[k] !== undefined).map((k) => [k, it[k]])) : it);
// `maker` (cờ tờ của hãng, Q2 bước 5) đi cùng `ids` (man-dong-co-chinh-hang, Khoa 14/12/2026): màn Thông số động cơ tách số
// của hãng (id NCC hãng ∩ `ids` của mục có cờ) khỏi số nhà cung cấp.
// `ext` (so-hang-con-thieu): id NCC hãng chỉ góp số tờ hãng mà Gợi ý cấu hình không đọc; bot (std-engine.mjs noExt) bỏ chúng.
// `extMaker` (so-hang-tiep A): cờ `maker` chỉ nhờ id `ext`; noExt bỏ cờ cùng id đó.
const KEEP_SUP = [...KEEP, "ids", "maker", "ext", "extMaker"];
// `vote=1` (K2 bước 5, Khoa 01/12/2026): cờ của lá phiếu Gợi ý cấu hình — `copy` (nhóm NCC chép chung bảng mẫu), `geoBad` /
// `geoOk` (dòng tự mâu thuẫn / tự khớp hình học). Chỉ bot (Gợi ý, sau cờ GENBID_STD_ENGINE) xin; trang không dùng.
const VOTE_KEYS = ["copy", "geoBad", "geoOk"];
export function rowOf(x, fields, full = false, sup = false, vote = false) {
  const out = { id: x.id, key: String(x.id).slice(String(x.id).indexOf(":") + 1), hash: x.hash, model: x.model ?? null, make: x.make ?? null, fields: {} };
  const keep = [...(sup ? KEEP_SUP : KEEP), ...(vote ? VOTE_KEYS : [])];
  for (const f of fields) if (Array.isArray(x[`f_${f}`])) out.fields[f] = full ? x[`f_${f}`] : x[`f_${f}`].map((it) => slim(it, keep));
  for (const f of fields) if (sup && Array.isArray(x[`u_${f}`])) (out.unread ||= {})[f] = x[`u_${f}`];
  return out;
}

// NCC hãng của từng doc động cơ (man-dong-co-chinh-hang, Khoa 14/12/2026; `makers` do spec-standard.mjs ghi từ cờ `maker`):
// GET ?part=engine&makers=1[&from=N] → tối đa 1000 dòng [{ id, key, makers }], CHỈ doc có `makers`, thứ tự theo id. Một lượt
// nhỏ (~640 doc) cho cả màn, kể cả model không có trường nào của các nhóm đã tải (nhóm đường cũ cũng cần biết NCC nào là hãng).
export function makersQueryOf(q) {
  if (q.part !== "engine") return { error: "part" };
  const from = Math.max(0, parseInt(q.from, 10) || 0);
  if (from > MAX_FROM) return { error: "from" };
  return { qs: `select=id,makers:data->makers,makerKeys:data->makerKeys,${MAKER_SHEET.map((f) => `s_${f}:data->fields->${f}`).join(",")}&part=eq.engine&hash=neq.gone&data->makers=not.is.null&order=id`, range: `${from}-${from + PAGE - 1}` };
}
// `makerKeys`: khoá danh mục của các trường có số của hãng (màn biết tờ hãng ghi một nhóm đường cũ mà màn chưa hiện số).
// `sheet` (man-dong-co-3, Khoa 14/12/2026): CHỈ mục có cờ `maker` của các trường mà ô lọc tab Động cơ đọc theo chữ (đường cũ: điều
// tốc, làm mát, khởi động, nạp khí), giữ value / unit / ids — ô lọc dùng số của TỜ HÃNG như chi tiết in (dòng "tờ của hãng có ghi").
// Khí thải (loc-dong-co-cs, Khoa 15/12/2026): value = [{ scale, level, word? }] (word "Tier" / "Stage" khi thang null), trang đổi sang mã ô lọc bằng bảng tường minh (emisStdIds).
// Chỉ có khi doc có mục như vậy.
export const MAKER_SHEET = ["governor", "cooling", "starting", "aspiration", "emission"];
const strs = (a) => (Array.isArray(a) ? a.filter((m) => typeof m === "string") : []);
export const makersRowOf = (x) => {
  const out = { id: x.id, key: String(x.id).slice(String(x.id).indexOf(":") + 1), makers: strs(x.makers), makerKeys: strs(x.makerKeys) };
  for (const f of MAKER_SHEET) {
    const xs = Array.isArray(x[`s_${f}`]) ? x[`s_${f}`].filter((it) => it && typeof it === "object" && it.maker && Array.isArray(it.ids)).map((it) => slim(it, ["value", "unit", "ids"])) : [];
    if (xs.length) (out.sheet ||= {})[f] = xs;
  }
  return out;
};

// Dấu phiên bản chung (Q1 bước 5; suppliers/spec-stamp.mjs ghi dòng meta:current): ?meta=1 → cả dấu (~50 KB: readers,
// updated_at từng NCC), ?meta=head → chỉ { state, at, commit } để kiểm lại sau khi tải nhóm (không tải lại cả dấu).
// Chưa có dấu → null.
export function metaQuery(meta) {
  if (meta === "1") return "select=data&id=eq.meta:current";
  if (meta === "head") return "select=state:data->state,at:data->at,commit:data->commit&id=eq.meta:current";
  return null;
}
async function metaOf(req, res, qs) {
  let r;
  try {
    r = await fetch(`${SB_URL}/rest/v1/spec_std?${qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization } });
  } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  if (!r.ok) return res.status(r.status === 401 ? 401 : 502).json({ error: `read ${r.status}` });
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return res.status(502).json({ error: "read body" });
  res.setHeader("Cache-Control", "no-store");
  const x = rows[0];
  return res.json(!x ? null : "data" in x ? x.data ?? null : { state: x.state ?? null, at: x.at ?? null, commit: x.commit ?? null });
}

// Tab "Tổ máy" của Danh mục (tab-to-may, Khoa duyệt 12/12/2026): MỘT model tổ máy của MỘT NCC. Doc tổ máy là một dòng mỗi NCC
// (`genset:<NCC>`, mọi model bên trong `data.models`, tới ~1,2 MB ở NCC lớn), nên xin đúng nhánh của model bằng đường dẫn JSON có
// khoá trong ngoặc kép (khoá model có "-", "/", ".", "★"…): Supabase → Vercel chỉ một model. PostgREST báo lỗi 400 hoặc trả null cho
// nhánh đó (khoá có ký tự đường dẫn không nhận) thì đọc cả doc của NCC rồi lấy model (`via: "doc"`): chậm hơn, không sai.
// GET ?part=genset&sid=<NCC>&key=<khoá model> → { id, hash, key, model, fields, via } | null. Mỗi mục giữ như KEEP + `src` chỉ
// { n, table, row } (vị trí nguồn để trang ghi "Nguồn [n]"; không chữ nguồn `raw`, không câu trích: SHOW_SRC).
const SID_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
export function gensetQueryOf(q) {
  const sid = String(q.sid ?? ""), key = String(q.key ?? "");
  if (!SID_RE.test(sid)) return { error: "sid" };
  // Khoá model: chữ của catalog.js keyOf (không dấu cách); chặn ngoặc kép / ký tự điều khiển (không nhúng được vào đường dẫn JSON).
  if (!key || key.length > 200 || /["\\\u0000-\u001f]/.test(key)) return { error: "key" };
  const id = `genset:${sid}`, base = `id=eq.${encodeURIComponent(id)}&hash=neq.gone`;
  return { sid, key, id, qs: `select=id,hash,m:data->models->${encodeURIComponent(`"${key}"`)}&${base}`, whole: `select=id,hash,models:data->models&${base}` };
}
const srcSlim = (s) => (s && typeof s === "object" ? Object.fromEntries(["n", "table", "row"].filter((k) => s[k] !== undefined).map((k) => [k, s[k]])) : undefined);
export function gensetModelOf(x, m, key, via) {
  if (!x || !m || typeof m !== "object" || !m.fields || typeof m.fields !== "object") return null;
  const fields = {};
  // cong-suat-ghi-sai (Khoa 14/12/2026): mục công suất sửa theo ngoại lệ `fixpower` giữ dấu `fixed` CHỈ với `khoa` (không số nguồn
  // `cells`: trang chỉ cần biết là đã sửa, SHOW_SRC).
  for (const [f, items] of Object.entries(m.fields)) if (Array.isArray(items)) fields[f] = items.map((it) => { const o = slim(it); const s = srcSlim(it?.src); if (o && typeof o === "object" && s) o.src = s; if (o && typeof o === "object" && it?.fixed) o.fixed = { khoa: it.fixed.khoa ?? null }; return o; });
  return { id: x.id, hash: x.hash, key, model: m.model ?? null, fields, via };
}
async function gensetOf(req, res, q) {
  const read = async (qs) => {
    const r = await fetch(`${SB_URL}/rest/v1/spec_std?${qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization } });
    if (r.status === 401) return { status: 401 };
    if (!r.ok) return { status: r.status };
    const rows = await r.json().catch(() => null);
    return Array.isArray(rows) ? { rows } : { status: 502 };
  };
  let a;
  try { a = await read(q.qs); } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  if (a.status === 401) return res.status(401).json({ error: "read 401" });
  res.setHeader("Cache-Control", "no-store");
  if (a.rows) {
    if (!a.rows.length) return res.json(null); // NCC không có doc tổ máy
    const hit = gensetModelOf(a.rows[0], a.rows[0].m, q.key, "model");
    if (hit) return res.json(hit);
  } else if (a.status !== 400) return res.status(502).json({ error: `read ${a.status}` });
  // Đường dẫn JSON không dùng được (400) hoặc trả null: cả doc của NCC.
  let b;
  try { b = await read(q.whole); } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  if (b.status === 401) return res.status(401).json({ error: "read 401" });
  if (!b.rows) return res.status(502).json({ error: `read ${b.status}` });
  const x = b.rows[0];
  return res.json(x ? gensetModelOf(x, x.models?.[q.key], q.key, "doc") : null);
}

// Chi tiết một tổ máy (to-may-tach-dong-co PR 2, Khoa 12/12/2026): thông số chuẩn của ĐÚNG động cơ / đầu phát / BĐK lắp kèm, tải khi
// mở chi tiết. GET ?part=engine|alternator|controller&key=<khoá danh mục> (không `fields`) → { id, hash, key, model, make, suppliers,
// fields } | null: MỘT doc (`id=eq.`, không `in.()`), mọi trường, mỗi mục giữ như KEEP (không `raw`, `src`; `ids`, `maker` chỉ ở doc động cơ, xem partDocOf).
// `suppliers` = id các NCC của doc (trang kiểm dấu phiên bản riêng các NCC đó). Cỡ doc đã cắt (đo 12/12/2026, mọi NCC): động cơ trung vị
// 0,4 KB / tối đa 3,9 KB; đầu phát 0,2 / 25 KB; BĐK 0,2 / 11 KB.
const ONE_PARTS = new Set(["engine", "alternator", "controller"]);
export function partQueryOf(q) {
  const part = String(q.part ?? ""), key = String(q.key ?? "");
  if (!ONE_PARTS.has(part)) return { error: "part" };
  if (!key || key.length > 200 || /[\u0000-\u001f]/.test(key)) return { error: "key" };
  const id = `${part}:${key}`;
  return { part, key, id, qs: `select=id,hash,model:data->model,make:data->make,suppliers:data->suppliers,fields:data->fields&id=eq.${encodeURIComponent(id)}&hash=neq.gone` };
}
// Doc ĐỘNG CƠ giữ thêm `ids` + `maker` (man-dong-co-3, Khoa 14/12/2026): tab Tổ máy và mục "tờ hãng có ghi" của Danh mục tách số
// của hãng / số NCC như màn Thông số động cơ (makerSplit cần id NCC từng mục). Đầu phát / BĐK cắt như cũ.
export function partDocOf(x, part, key) {
  if (!x || !x.fields || typeof x.fields !== "object") return null;
  const fields = {}, keep = part === "engine" ? KEEP_SUP : KEEP;
  for (const [f, items] of Object.entries(x.fields)) if (Array.isArray(items)) fields[f] = items.map((it) => slim(it, keep));
  return { id: x.id, hash: x.hash, part, key, model: x.model ?? null, make: x.make ?? null, suppliers: Array.isArray(x.suppliers) ? x.suppliers : [], fields };
}
async function partOf(req, res, q) {
  let r;
  try {
    r = await fetch(`${SB_URL}/rest/v1/spec_std?${q.qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization } });
  } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  if (!r.ok) return res.status(r.status === 401 ? 401 : 502).json({ error: `read ${r.status}` });
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return res.status(502).json({ error: "read body" });
  res.setHeader("Cache-Control", "no-store");
  return res.json(rows.length ? partDocOf(rows[0], q.part, q.key) : null);
}

// Đồng bộ bản chuẩn bộ phận về máy (to-may-hien-ngay, điều phối 13/12/2026; sửa soát #1633): trang giữ doc động cơ / đầu phát / BĐK ở
// IndexedDB, mỗi lần chỉ tải doc ĐỔI từ lần trước (mọi lần ghi spec_std đặt updated_at = lúc ghi: spec-standard.mjs publish, spec-stamp.mjs;
// chỉ doc khác hash mới được ghi). Doc TỔ MÁY không đồng bộ nền (79 % byte, soát #1633 lỗi 3): trang tải từng model khi mở.
// GET ?sync=part[&since=<updated_at>&after=<id>] → { rows: [{ id, hash, at, doc | null }], more, cursor: { since, after } }.
// Con trỏ KEYSET (updated_at, id) — soát #1633 lỗi 1: con trỏ "since + số dòng đã nhận" bỏ sót doc vừa đổi khi nó rời nhóm updated_at
// cuối (nhóm co lại mà số đếm không đổi). Keyset luôn đúng: doc đổi có updated_at mới, lớn hơn con trỏ. id đặt trong ngoặc kép của
// PostgREST (khoá có dấu phẩy / ngoặc: "engine:19,000MAX"), \ và " thoát bằng \. Doc "gone" trả `doc: null` (trang xoá). Doc cắt như
// ?part=&key= (partDocOf). Mỗi lượt tối đa SYNC_ROWS dòng và ~SYNC_MAX byte sau khi cắt, luôn ít nhất một dòng.
export const SYNC_ROWS = { part: 300 }, SYNC_MAX = 1000000;
const STAMP_RE = /^\d{4}-\d{2}-\d{2}[T ][0-9:.]+(?:Z|[+-]\d{2}(?::?\d{2})?)?$/;
export const pgQuote = (v) => `"${String(v).replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
export function syncQueryOf(q) {
  const kind = String(q.sync ?? "");
  if (kind !== "part") return { error: "sync" };
  const since = q.since == null || q.since === "" ? null : String(q.since);
  if (since && !STAMP_RE.test(since)) return { error: "since" };
  const after = q.after == null || q.after === "" ? null : String(q.after);
  if (after && (!since || after.length > 300 || /[\u0000-\u001f]/.test(after))) return { error: "after" };
  const select = "id,part,hash,updated_at,model:data->model,make:data->make,suppliers:data->suppliers,fields:data->fields";
  const where = !since ? "" : after ? `&or=${encodeURIComponent(`(updated_at.gt.${pgQuote(since)},and(updated_at.eq.${pgQuote(since)},id.gt.${pgQuote(after)}))`)}` : `&updated_at=gt.${encodeURIComponent(since)}`;
  return { kind, since, after, qs: `select=${select}&part=in.(engine,alternator,controller)${where}&order=updated_at.asc,id.asc`, range: `0-${SYNC_ROWS[kind] - 1}` };
}
// Một dòng spec_std (như PostgREST trả theo select của syncQueryOf) → mục của ?sync.
export function syncRowOf(x) {
  const key = String(x.id).slice(String(x.id).indexOf(":") + 1), at = x.updated_at ?? null;
  if (x.hash === "gone") return { id: x.id, hash: "gone", at, doc: null };
  return { id: x.id, hash: x.hash, at, doc: partDocOf(x, x.part, key) };
}
// Cắt lượt theo byte và đặt con trỏ: rows = mục đã cắt theo thứ tự; full = PostgREST trả đủ SYNC_ROWS dòng.
// cursor = (updated_at, id) của dòng cuối đã trả: lượt sau / lần đồng bộ sau hỏi tiếp NGAY SAU dòng đó.
export function syncPageOf(rows, q, full, max = SYNC_MAX) {
  const out = [];
  let bytes = 0;
  for (const r of rows) {
    const n = JSON.stringify(r).length;
    if (out.length && bytes + n > max) break;
    out.push(r);
    bytes += n;
  }
  if (!out.length) return { rows: out, more: false, cursor: q.since ? { since: q.since, after: q.after } : null };
  const last = out[out.length - 1];
  return { rows: out, more: out.length < rows.length || full, cursor: { since: last.at, after: last.id } };
}
async function syncOf(req, res, q) {
  let r;
  try {
    r = await fetch(`${SB_URL}/rest/v1/spec_std?${q.qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization, Range: q.range } });
  } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  // 401 / 403 giữ mã (trang xoá kho khi không còn quyền; soát #1633 lỗi 6), lỗi khác 502.
  if (!r.ok) return res.status(r.status === 401 || r.status === 403 ? r.status : 502).json({ error: `read ${r.status}` });
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return res.status(502).json({ error: "read body" });
  res.setHeader("Cache-Control", "no-store");
  return res.json(syncPageOf(rows.map((x) => syncRowOf(x)), q, rows.length >= SYNC_ROWS[q.kind]));
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  if (req.query?.sync != null) {
    const q = syncQueryOf(req.query);
    if (q.error) return res.status(400).json({ error: q.error });
    if (!/^Bearer\s+\S/i.test(req.headers.authorization || "")) return res.status(401).json({ error: "token" });
    return syncOf(req, res, q);
  }
  if (ONE_PARTS.has(req.query?.part) && req.query.key != null && req.query.fields == null) {
    const q = partQueryOf(req.query);
    if (q.error) return res.status(400).json({ error: q.error });
    if (!/^Bearer\s+\S/i.test(req.headers.authorization || "")) return res.status(401).json({ error: "token" });
    return partOf(req, res, q);
  }
  if (req.query?.part === "genset" && (req.query.sid != null || req.query.key != null)) {
    const q = gensetQueryOf(req.query);
    if (q.error) return res.status(400).json({ error: q.error });
    if (!/^Bearer\s+\S/i.test(req.headers.authorization || "")) return res.status(401).json({ error: "token" });
    return gensetOf(req, res, q);
  }
  if (req.query?.makers != null) {
    const q = req.query.makers === "1" ? makersQueryOf(req.query) : { error: "makers" };
    if (q.error) return res.status(400).json({ error: q.error });
    if (!/^Bearer\s+\S/i.test(req.headers.authorization || "")) return res.status(401).json({ error: "token" });
    let r;
    try {
      r = await fetch(`${SB_URL}/rest/v1/spec_std?${q.qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization, Range: q.range } });
    } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
    if (!r.ok) return res.status(r.status === 401 ? 401 : 502).json({ error: `read ${r.status}` });
    const rows = await r.json().catch(() => null);
    if (!Array.isArray(rows)) return res.status(502).json({ error: "read body" });
    res.setHeader("Cache-Control", "no-store");
    return res.json(rows.map(makersRowOf));
  }
  if (req.query?.meta != null) {
    const qs = metaQuery(String(req.query.meta));
    if (!qs) return res.status(400).json({ error: "meta" });
    if (!/^Bearer\s+\S/i.test(req.headers.authorization || "")) return res.status(401).json({ error: "token" });
    return metaOf(req, res, qs);
  }
  const q = queryOf(req.query || {});
  if (q.error) return res.status(400).json({ error: q.error });
  if (!/^Bearer\s+\S/i.test(req.headers.authorization || "")) return res.status(401).json({ error: "token" });
  let r;
  try {
    r = await fetch(`${SB_URL}/rest/v1/spec_std?${q.qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization, Range: q.range } });
  } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  if (!r.ok) return res.status(r.status === 401 ? 401 : 502).json({ error: `read ${r.status}` });
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return res.status(502).json({ error: "read body" });
  res.setHeader("Cache-Control", "no-store");
  return res.json(rows.map((x) => rowOf(x, q.fields, q.full, q.sup, q.vote)));
}
