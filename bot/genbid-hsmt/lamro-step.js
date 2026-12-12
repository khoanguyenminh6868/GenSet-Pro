// Làm rõ HSMT của một gói (Khoa 12/12/2026: tab Tổng quan có phần Làm rõ HSMT, nội dung cùng file đính kèm).
// Trang gói thầu chỉ tải phần này khi bấm tab "Làm rõ HSMT" (services/lcnt_tbmt_yclr); genbid-sync.js bấm tab, đưa câu trả lời
// vào đây. Tách khỏi genbid-sync.js để kiểm bằng test đơn vị (deps giả). Không tự ghi gì: trả { line, doc } (doc null = không ghi).
//
// lamro/<TBMT>: { notifyNo, at, files: [{id, name, size?, url?, error?}], items: [{ no, name, version, reqAt,
//   rounds: [{ resAt, rows: [{subject, question, answer}], reqFile?, resFile? }], more: [{ n, text, at, file? }] }] }
// reqFile / resFile / file là `id` của một mục trong files. Chỉ ghi cái trang gói thầu cho xem: câu trả lời và tệp trả lời
// chưa ký (signResDate trống) thì trang không hiện, ở đây cũng bỏ.
"use strict";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BYTES = 200 * 1048576; // như Publish-GenBidHsmt.ps1

const str = (v) => (v == null ? "" : String(v)).replace(/\r\n?/g, "\n").trim();
// Giờ của trang là giờ Việt Nam, không ghi múi giờ (có lúc kèm "Z" sai, trang tự bỏ). Không phải ISO thì giữ nguyên chữ.
const time = (v) => { const s = str(v); return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) ? s.replace(/Z$/, "").replace(/([+-]\d{2}:?\d{2})$/, "") + "+07:00" : s; };
const list = (s) => { if (Array.isArray(s)) return s; try { const a = JSON.parse(s); return Array.isArray(a) ? a : []; } catch { return []; } };
// Không phụ thuộc thứ tự khoá: jsonb của Supabase trả khoá theo thứ tự khác lúc ghi.
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v;
const desc = (a, b) => (Date.parse(b) || 0) - (Date.parse(a) || 0);

// Câu trả lời của trang → { items, files: [{id, name}] }, mới nhất trước. Ném lỗi khi trang không trả dữ liệu (nó trả một con
// số khi bận: "Vui lòng thử lại trong giây lát").
function lamroOf(data) {
  if (!data || typeof data !== "object") throw new Error("muasamcong chưa trả dữ liệu làm rõ");
  const files = new Map(), reqs = new Map(), seen = new Set();
  const file = (id, name) => { const k = str(id).toLowerCase(); if (!UUID.test(k)) return undefined; if (!files.has(k)) files.set(k, { id: k, name: str(name) || "Tệp đính kèm" }); return k; };
  for (const v of data.biduClarifyReqInvAndContentViewVersionDTOList || []) {
    for (const c of v?.biduClarifyReqInvAndContentViewList || []) {
      if (!c || (c.id && seen.has(c.id))) continue;
      if (c.id) seen.add(c.id);
      const key = c.reqNo || c.clarifyReqId || c.id;
      if (!reqs.has(key)) reqs.set(key, { no: str(c.reqNo), name: str(c.reqName), version: str(v.notifyVersion), reqAt: "", kids: [] });
      reqs.get(key).kids.push(c);
    }
  }
  const items = [...reqs.values()].map(({ kids, ...q }) => {
    kids.sort((a, b) => desc(time(a.signReqDate || a.reqDate), time(b.signReqDate || b.reqDate)));
    const rounds = kids.map((c) => {
      const signed = !!c.signResDate, res = list(c.clarifyResContent);
      let rows = list(c.clarifyReqContent).map((r) => ({ subject: str(r.subjectName || r.subjectCode), question: str(r.question),
        answer: signed ? str(r.response) || str(res.find((x) => x.id && x.id === r.id)?.response) : "" })).filter((r) => r.question || r.answer);
      // Nội dung không phải JSON: giữ nguyên chữ còn hơn mất câu hỏi.
      if (!rows.length && str(c.clarifyReqContent) && !/^[[{]/.test(str(c.clarifyReqContent))) rows = [{ subject: "", question: str(c.clarifyReqContent), answer: signed ? str(c.clarifyResContent) : "" }];
      const reqFile = file(c.clarify_file_id, c.clarify_file_name), resFile = signed ? file(c.clarifyResFileId, c.clarifyResFileName) : undefined;
      return { resAt: signed ? time(c.signResDate) : "", rows, ...(reqFile ? { reqFile } : {}), ...(resFile ? { resFile } : {}) };
    });
    // "Tiếp tục trả lời": trang lấy của lần trả lời mới nhất có nó.
    const add = [...kids].sort((a, b) => desc(time(a.signResDate), time(b.signResDate))).find((c) => c.replyAdditional);
    const more = list(add?.replyAdditional).map((r) => { const f = file(r.additionalFileId, r.additionalFileName); return { n: r.additionalCount ?? null, text: str(r.additionalContent), at: time(r.additionalTime), ...(f ? { file: f } : {}) }; });
    return { ...q, reqAt: time(kids[0].signReqDate || kids[0].reqDate), rounds, more };
  }).sort((a, b) => desc(a.reqAt, b.reqAt));
  return { items, files: [...files.values()] };
}

// deps: now(), download(todo [{id, name}]) -> [{id, file, bytes}] (chỉ tệp đủ), upload([{id, name, file}]) -> Map id -> url.
// Tệp đã có url giữ nguyên; tệp lỗi được thử lại ở lượt sau (gói còn mở thì Sync nào cũng đọc lại).
async function lamroStep({ key, data, prev, deps }) {
  const cur = lamroOf(data);
  // Trang không còn nội dung nào mà bản đã lưu có: giữ bản đã lưu.
  if (!cur.items.length) return { line: "", doc: null };
  const old = new Map((prev?.files || []).filter((f) => f.url || f.skipped).map((f) => [f.id, f]));
  const todo = cur.files.filter((f) => !old.has(f.id));
  let got = [], urls = new Map(), why = "";
  if (todo.length) {
    try { got = await deps.download(todo); } catch (e) { why = "tải về: " + String(e.message || e).split("\n")[0]; }
    const up = got.filter((m) => m.bytes <= MAX_BYTES).map((m) => ({ id: m.id, file: m.file, name: todo.find((f) => f.id === m.id)?.name || "" }));
    if (up.length) { try { urls = await deps.upload(up); } catch (e) { why = "tải lên: " + String(e.message || e).split("\n")[0]; } }
  }
  const files = cur.files.map((f) => {
    if (old.has(f.id)) return { ...old.get(f.id), name: f.name };
    const m = got.find((x) => x.id === f.id), url = urls.get(f.id), size = m ? { size: m.bytes } : {};
    if (url) return { ...f, ...size, url };
    if (m && m.bytes > MAX_BYTES) return { ...f, ...size, skipped: `tệp lớn hơn ${MAX_BYTES / 1048576} MB` };
    return { ...f, ...size, error: (why || "không tải được hoặc tệp bị cắt ngắn").slice(0, 200) };
  });
  const bad = files.filter((f) => f.error).length;
  const line = `${key}: ${cur.items.length} yêu cầu làm rõ, ${files.length - bad}/${files.length} tệp`;
  const same = prev && JSON.stringify(canon([prev.items, prev.files])) === JSON.stringify(canon([cur.items, files]));
  return { line: same ? "" : line, doc: same ? null : { notifyNo: key, items: cur.items, files, at: deps.now() } };
}
module.exports = { lamroOf, lamroStep, MAX_BYTES };
