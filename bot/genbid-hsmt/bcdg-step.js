// Một gói: tải báo cáo đánh giá E-HSDT (BCĐG), đưa lên kho, đọc chữ, trả tài liệu bcdg/<TBMT> cần ghi (Khoa, 2026-11-12).
// Kèm quyết định phê duyệt KQLCNT (Khoa 12/12/2026): tệp có kind "decision" trong files, chỉ lưu lên kho, không đọc chữ.
// Tách khỏi genbid-sync.js để kiểm bằng test đơn vị (deps giả). Không tự ghi gì: trả { line, doc } (doc null = chưa có gì để ghi).
//
// Trạng thái trong bcdg/<TBMT>: { notifyNo, files:[{id,name,size,md5,path?,error?,skipped?,noText?}], reason, verdict ("fail" | "pass" | ""), scan, at,
//   error?, tries, giveUp?, decisionDone? }.
//  - decisionDone: quyết định phê duyệt KQLCNT đã xong (đã lên kho, quá lớn, trang không có, hoặc đã bỏ). Thiếu = tài liệu ghi trước
//    12/12/2026 hoặc còn lỗi: Get-GenBidBidderTargets.ps1 chọn lại gói, kể cả gói đã giveUp (khi đó đếm lại tries từ 0).
//  - tải / tải lên lỗi, không thấy tệp, tệp cắt ngắn: `error` ở cấp gói, tries+1; sau MAX_TRIES lần thì giveUp = true (không chọn nữa).
//    Get-GenBidBidderTargets.ps1 chọn lại gói có `error` khi `at` đã quá BACKOFF_HOURS[tries-1] giờ (1 giờ, rồi 6 giờ).
//  - hết giờ trước khi đọc chữ: tệp đã lên kho thì giữ, đánh dấu noText, `error` "chưa đọc chữ" nhưng KHÔNG tính vào tries
//    (lượt sau tải lại để đọc chữ, không tải lên lại).
//  - tệp quá lớn: không tải lên, ghi `skipped`; không phải lỗi.
"use strict";
const { bcdgReasonEx } = require("./bcdg-reason.js");
const MAX_TRIES = 3, BACKOFF_HOURS = [1, 6], MAX_BYTES = 50 * 1048576, OCR_MAX_MS = 10 * 60e3;

// deps: now(), download(todo[{id,name}]) -> [{id,file,bytes,md5}] (chỉ tệp đủ), upload(file, storedName) -> path,
//       text(file, timeoutMs) -> {text, ocr, timedOut}, stored(m) -> tên lưu, log(s)
// deadline: epoch ms; quá giờ thì để lượt sau (không ghi gì).
// A failed try: tries+1, and giveUp after MAX_TRIES (the same for a page that gave no report file or nothing usable).
const triesOf = (prev) => (prev?.giveUp && !prev.decisionDone ? 0 : prev?.tries || 0);
function failDoc(key, why, prev, at, files) {
  const t = triesOf(prev) + 1, giveUp = t >= MAX_TRIES;
  return { line: `${key}: BCĐG lỗi (${why})${giveUp ? ", bỏ sau " + t + " lần" : ""}`,
    doc: { notifyNo: key, files: files || prev?.files || [], ...(prev?.reason ? { reason: prev.reason } : {}), ...(prev?.verdict ? { verdict: prev.verdict } : {}), ...(prev?.scan ? { scan: true } : {}), ...(prev?.decisionDone || giveUp ? { decisionDone: true } : {}), error: String(why).slice(0, 200), tries: t, ...(giveUp ? { giveUp: true } : {}), at } };
}
// reread: only read the text again and take the reason, for a tender whose files are in the store already (path): the files are
// downloaded again for reading, never uploaded again; error / tries / giveUp are cleared. Files without a path are left as they are.
async function bcdgStep({ key, b, prev: prev0, deps, deadline = Infinity, maxBytes = MAX_BYTES, reread = false }) {
  const prev = reread && prev0 ? { ...prev0, error: undefined, tries: 0, giveUp: undefined } : prev0;
  const at = deps.now(), tries = triesOf(prev), left = () => deadline - Date.now();
  const fail = (why, files) => failDoc(key, why, prev, at, files);
  // --reread không tải lên: chỉ giữ quyết định đã có trong tài liệu, không lấy mới.
  const had0 = (f) => (prev?.files || []).some((o) => String(o.id).toLowerCase() === f.id.toLowerCase());
  const decisions = (b.decisionFiles || []).filter((f) => !reread || had0(f)).map((f) => ({ ...f, kind: "decision" }));
  const reports = b.reportFiles || [];
  // Trang không có báo cáo: báo cáo đã lưu từ trước thì giữ; chưa có thì vẫn lấy quyết định, và tính một lần thử cho báo cáo.
  const kept = reports.length ? [] : (prev?.files || []).filter((f) => f.kind !== "decision");
  const noReport = !reports.length && !kept.some((f) => f.path);
  const files = [...reports, ...decisions];
  if (!files.length && (noReport || reread)) return fail("không thấy tệp báo cáo trên trang");
  if (left() <= 0) return { line: `${key}: BCĐG để lượt sau (hết giờ)`, doc: null };

  // Tệp đã lên kho từ lượt trước giữ nguyên; chỉ làm lại tệp chưa lên hoặc chưa đọc chữ.
  const old = new Map((prev?.files || []).map((f) => [String(f.id).toLowerCase(), f]));
  // Tệp đã trên kho mang `error` là lỗi tải LẠI ở lượt trước: giữ tệp, bỏ lỗi cũ.
  const keep = (f) => { const o = old.get(f.id.toLowerCase()); return o && (o.skipped || (o.path && !o.noText && !reread) || (o.path && f.kind === "decision") || (reread && !o.path)) ? (o.path && o.error ? { ...o, error: undefined } : o) : null; };
  const todo = files.filter((f) => !keep(f));
  if (reread && !todo.length) return { line: `${key}: BCĐG không có tệp nào trên kho để đọc lại`, doc: null };
  if (!todo.length && prev && !prev.error && prev.decisionDone) return { line: `${key}: BCĐG đã có`, doc: null };

  let got = [];
  if (todo.length) {
    try { got = await deps.download(todo); } catch (e) { return fail("tải: " + String(e.message || e).split("\n")[0]); }
  }
  const out = [...kept], texts = [];
  let scan = !!prev?.scan, anyErr = false, anyNoText = false, ocrOut = false, ocrFail = false;
  for (const f of files) {
    const k = keep(f);
    if (k) { out.push(k); continue; }
    const m = got.find((x) => String(x.id).toLowerCase() === f.id.toLowerCase());
    const o = old.get(f.id.toLowerCase());
    const rec = { id: f.id, ...(f.kind ? { kind: f.kind } : {}), name: f.name || (m && m.file ? String(m.file).split(/[\\/]/).pop() : ""), ...(m ? { size: m.bytes, md5: m.md5 } : {}) };
    // Tệp đã lên kho mà tải lại để đọc chữ bị hỏng: giữ đường dẫn, cỡ, md5 (kho vẫn còn tệp).
    if (!m) { out.push({ ...(o?.path ? o : rec), error: "không tải được hoặc tệp bị cắt ngắn" }); anyErr = true; continue; }
    if (m.bytes > maxBytes) { out.push({ ...rec, skipped: `tệp lớn hơn ${maxBytes / 1048576} MB, không lưu` }); continue; }
    if (o?.path) rec.path = o.path; // đã lên kho từ lượt trước, chỉ thiếu chữ
    else {
      try { rec.path = await deps.upload(m.file, deps.stored(m)); }
      catch (e) { out.push({ ...rec, error: ("tải lên: " + String(e.message || e).split("\n")[0]).slice(0, 200) }); anyErr = true; continue; } // lỗi tải lên: không đọc chữ
    }
    if (f.kind === "decision") { out.push(rec); continue; } // chỉ lưu, không đọc chữ
    if (left() < 30e3) { out.push({ ...rec, noText: true }); anyNoText = true; continue; }
    const t = deps.text(m.file, Math.min(OCR_MAX_MS, left()), m);
    // A scan is told by ocr-pdf.js (its SCAN line comes before the first page is read), so it is also known when OCR timed out.
    if (t.ocr || t.scan) scan = true;
    // OCR quá giờ: giữ tệp đã lên kho nhưng coi là chưa đọc chữ và tính một lần thử (không để reason "" vĩnh viễn; giveUp sau MAX_TRIES).
    if (t.timedOut) { ocrOut = true; rec.ocrTimeout = true; rec.noText = true; out.push(rec); if (t.text) texts.push(t.text); continue; } // the pages read so far still give a reason
    // OCR lỗi (PDF hỏng, trang không dựng được ảnh): đọc chưa đủ, như quá giờ, không phải "đọc xong không thấy gì".
    if (t.failed) { ocrFail = true; rec.noText = true; out.push(rec); if (t.text) texts.push(t.text); continue; }
    out.push(rec);
    texts.push(t.text || "");
  }
  // A reason / verdict already in the document is only replaced by a new reading that finds something. A read that gave nothing keeps
  // them, unless this is a --reread that read every file completely (then the old one came from a worse reading and is cleared):
  // OCR out of time or an error must never empty a reason (Khoa, 2026-11-12: IB2400120387).
  const complete = !ocrOut && !ocrFail && !anyNoText && texts.length > 0 && !out.some((f) => f.kind !== "decision" && (f.error || f.noText));
  const r = texts.length ? bcdgReasonEx(texts.join("\n")) : { text: "", verdict: "" };
  const had = !!(prev?.reason || prev?.verdict);
  // Nothing found: keep the old (clear only on a complete --reread). Something found by an unfinished read: it does not replace an old one.
  const keepOld = r.text || r.verdict ? !complete && had : !(reread && complete);
  const reason = keepOld ? prev?.reason || "" : r.text, verdict = keepOld ? prev?.verdict || "" : r.verdict || "";
  const doc = { notifyNo: key, files: out, reason, verdict, scan, at };
  if (anyErr) {
    const t = tries + 1, giveUp = t >= MAX_TRIES;
    const bad = out.filter((f) => f.error);
    doc.error = `${bad.length}/${files.length} tệp ${bad.every((f) => f.path) ? "chưa tải lại được" : "chưa lên kho"} (${bad[0].error})`.slice(0, 200);
    doc.tries = t;
    if (giveUp) doc.giveUp = true;
  } else if (ocrOut || ocrFail) {
    const t = tries + 1;
    doc.error = ocrOut ? "OCR quá giờ, chưa đọc được chữ" : "OCR lỗi, chưa đọc đủ chữ"; doc.tries = t;
    if (t >= MAX_TRIES) { doc.giveUp = true; doc.files = out.map((f) => ({ ...f, noText: undefined })); } // bỏ: tệp vẫn tải được, chỉ thiếu đoạn trích
  } else if (reread && out.some((f) => f.error)) { // a file that never reached the store (reread does not upload): keep its error, the normal run retries it
    doc.error = String(out.find((f) => f.error).error).slice(0, 200); doc.tries = prev0?.tries || 1;
  } else if (noReport && !reread) {
    doc.error = "không thấy tệp báo cáo trên trang"; doc.tries = tries + 1;
    if (doc.tries >= MAX_TRIES) doc.giveUp = true;
  } else if (anyNoText) { doc.error = "chưa đọc chữ (hết giờ), để lượt sau"; doc.tries = tries; }
  if (reread ? prev0?.decisionDone : doc.giveUp || !out.some((f) => f.kind === "decision" && f.error)) doc.decisionDone = true;
  const isRep = (f) => f.kind !== "decision", okN = out.filter((f) => f.path && isRep(f)).length, dec = out.filter((f) => f.path && !isRep(f)).length;
  return { line: `${key}: BCĐG ${okN}/${out.filter(isRep).length} tệp${dec ? " + quyết định KQLCNT" : ""}${verdict === "pass" ? ", mình đạt" : reason ? ", có lý do" : ", chưa trích được lý do"}${scan ? " (OCR)" : ""}${ocrOut ? ", OCR quá giờ" : ""}${doc.error ? "; " + doc.error : ""}`, doc };
}
module.exports = { bcdgStep, failDoc, MAX_TRIES, BACKOFF_HOURS, MAX_BYTES, OCR_MAX_MS };
