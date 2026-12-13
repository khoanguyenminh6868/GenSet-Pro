// Bản chuẩn thông số cho trang (bảng RIÊNG spec_std, suppliers/spec-standard.mjs; bước 5 chuẩn hoá datasheet, Khoa chốt
// 24/11/2026: không realtime, đọc qua API riêng). Đọc bằng token của thành viên đang đăng nhập: chính sách RLS spec_std_read
// (web/supabase/schema.sql) quyết ai được đọc, hàm không dùng khoá dịch vụ.
// GET ?part=engine&fields=cylinders,cyl_layout[&has=cylinders][&sup=1][&vote=1][&from=N][&full=1]
//   → tối đa 1000 dòng [{ id, key, hash, model, make, fields: { <trường>: [...] } }], thứ tự theo id.
// Mỗi mục của trường chỉ giữ value / unit / cond / missing / suppliers / origin: `raw` (chữ nguồn) và `src` (vị trí dòng nguồn)
// trang không dùng (SHOW_SRC = false), chỉ trả khi `full=1`. `ids` (id các NCC ghi giá trị, Q2 bước 5) chỉ trả khi `sup=1`
// (nhóm gộp giá trị cần hợp NCC: tỉ số nén); `maker` (cờ tờ của hãng) trang chưa dùng: chỉ `full=1`. Bỏ ở đây chỉ bớt phần Vercel → trình duyệt; Supabase → Vercel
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
const KEEP_SUP = [...KEEP, "ids"];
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
  for (const [f, items] of Object.entries(m.fields)) if (Array.isArray(items)) fields[f] = items.map((it) => { const o = slim(it); const s = srcSlim(it?.src); if (o && typeof o === "object" && s) o.src = s; return o; });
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
// fields } | null: MỘT doc (`id=eq.`, không `in.()`), mọi trường, mỗi mục giữ như KEEP (không `raw`, `src`, `ids`, `maker`).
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
export function partDocOf(x, part, key) {
  if (!x || !x.fields || typeof x.fields !== "object") return null;
  const fields = {};
  for (const [f, items] of Object.entries(x.fields)) if (Array.isArray(items)) fields[f] = items.map((it) => slim(it));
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

// Đồng bộ bản chuẩn về máy (to-may-hien-ngay, điều phối 13/12/2026): trang giữ doc tổ máy + bộ phận ở IndexedDB, mỗi lần chỉ tải
// doc ĐỔI từ lần trước (mọi lần ghi spec_std đặt updated_at = lúc ghi, spec-standard.mjs publish; chỉ doc khác hash mới được ghi).
// GET ?sync=genset|part[&since=<updated_at>&skip=N] → { rows: [{ id, hash, at, doc | null }], more, cursor: { since, skip } }.
// Thứ tự updated_at rồi id; `since` + `skip` = đã nhận `skip` dòng có updated_at = since (con trỏ không phụ thuộc chữ của id:
// khoá có dấu phẩy / ngoặc kép). Doc "gone" trả `doc: null` (trang xoá). Doc cắt như ?part=genset&key= (gensetModelOf: mỗi model)
// và ?part=&key= (partDocOf). Mỗi lượt tối đa SYNC_ROWS dòng và ~SYNC_MAX byte sau khi cắt (Vercel giới hạn phản hồi ~4,5 MB;
// doc tổ máy lớn nhất ~1,5 MB đã cắt), luôn ít nhất một dòng.
export const SYNC_ROWS = { genset: 20, part: 1000 }, SYNC_MAX = 3000000;
const STAMP_RE = /^\d{4}-\d{2}-\d{2}[T ][0-9:.]+(?:Z|[+-]\d{2}(?::?\d{2})?)?$/;
export function syncQueryOf(q) {
  const kind = String(q.sync ?? "");
  if (kind !== "genset" && kind !== "part") return { error: "sync" };
  const since = q.since == null || q.since === "" ? null : String(q.since);
  if (since && !STAMP_RE.test(since)) return { error: "since" };
  const skip = q.skip == null || q.skip === "" ? 0 : Number(q.skip);
  if (!Number.isInteger(skip) || skip < 0 || skip > MAX_FROM) return { error: "skip" };
  const select = kind === "genset" ? "id,hash,updated_at,models:data->models"
    : "id,part,hash,updated_at,model:data->model,make:data->make,suppliers:data->suppliers,fields:data->fields";
  const qs = `select=${select}&part=${kind === "genset" ? "eq.genset" : "in.(engine,alternator,controller)"}${since ? `&updated_at=gte.${encodeURIComponent(since)}` : ""}&order=updated_at.asc,id.asc`;
  return { kind, since, skip, qs, range: `${skip}-${skip + SYNC_ROWS[kind] - 1}` };
}
// Một dòng spec_std (như PostgREST trả theo select của syncQueryOf) → mục của ?sync.
export function syncRowOf(x, kind) {
  const key = String(x.id).slice(String(x.id).indexOf(":") + 1), at = x.updated_at ?? null;
  if (x.hash === "gone") return { id: x.id, hash: "gone", at, doc: null };
  if (kind === "genset") {
    const models = {};
    for (const [k, m] of Object.entries(x.models && typeof x.models === "object" ? x.models : {})) {
      const d = gensetModelOf({ id: x.id, hash: x.hash }, m, k, "sync");
      if (d) models[k] = { model: d.model, fields: d.fields };
    }
    return { id: x.id, hash: x.hash, at, doc: { models } };
  }
  return { id: x.id, hash: x.hash, at, doc: partDocOf(x, x.part, key) };
}
// Cắt lượt theo byte và đặt con trỏ tiếp theo: rows = mục đã cắt theo thứ tự; full = PostgREST trả đủ SYNC_ROWS dòng.
export function syncPageOf(rows, q, full, max = SYNC_MAX) {
  const out = [];
  let bytes = 0;
  for (const r of rows) {
    const n = JSON.stringify(r).length;
    if (out.length && bytes + n > max) break;
    out.push(r);
    bytes += n;
  }
  // cursor: vị trí ngay sau dòng cuối đã trả (lượt sau / lần đồng bộ sau hỏi tiếp từ đây); more: còn dòng chưa trả.
  if (!out.length) return { rows: out, more: false, cursor: { since: q.since, skip: q.skip } };
  const t = out[out.length - 1].at, same = out.filter((r) => r.at === t).length;
  return { rows: out, more: out.length < rows.length || full, cursor: { since: t, skip: (t === q.since ? q.skip : 0) + same } };
}
async function syncOf(req, res, q) {
  let r;
  try {
    r = await fetch(`${SB_URL}/rest/v1/spec_std?${q.qs}`, { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: req.headers.authorization, Range: q.range } });
  } catch (e) { return res.status(502).json({ error: `read ${e.message}` }); }
  if (!r.ok) return res.status(r.status === 401 ? 401 : 502).json({ error: `read ${r.status}` });
  const rows = await r.json().catch(() => null);
  if (!Array.isArray(rows)) return res.status(502).json({ error: "read body" });
  res.setHeader("Cache-Control", "no-store");
  return res.json(syncPageOf(rows.map((x) => syncRowOf(x, q.kind)), q, rows.length >= SYNC_ROWS[q.kind]));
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
