// Làm rõ HSMT (lamro-step.js): câu trả lời của services/lcnt_tbmt_yclr → lamro/<TBMT>. Mẫu 1 là dữ liệu thật của IB2600626251
// (đọc 12/12/2026); các mẫu nhiều lần hỏi, chưa trả lời, "Tiếp tục trả lời" dựng theo trường mà trang dùng để vẽ.
import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const { lamroOf, lamroStep } = createRequire(import.meta.url)("../genbid-hsmt/lamro-step.js");

const Q = "604073af-1eca-4ac7-a8b0-e100e4fc1294", A = "e7ad4020-13f0-4333-b984-6ab1ccb5e1f2", M = "11111111-2222-4333-8444-555555555555";
const rows = JSON.stringify([{ id: "b720ce44", subjectCode: "YCKT", subjectName: "Yêu cầu về kỹ thuật", question: "- Làm rõ việc cung cấp hàng mẫu và các yếu tố khác (theo file đính kèm)", response: "Nội dung trả lời chi tiết tại Phụ lục đính kèm. Văn bản này là một phần của E-HSMT." }]);
const REAL = { id: "ee9299ba", reqNo: "CID2600016712", reqName: "Yêu cầu làm rõ E-HSMT", clarify_file_id: Q, clarify_file_name: "Lam_ro_EHSMT_Dong_Thap_40kVA_.pdf", clarifyResFileId: A,
  clarifyResFileName: "CV 3487 Cong van tra loi lam ro E-HSMT.pdf", reqDate: "2026-12-08T23:58:25", clarifyReqContent: rows, clarifyResContent: rows, signReqDate: "2026-12-08T23:58:46", signResDate: "2026-12-11T15:59:21", replyAdditional: null };
const wrap = (...list) => ({ biduClarifyReqInvAndContentViewVersionDTOList: [{ notifyVersion: "00", biduClarifyReqInvAndContentViewList: list }] });
const deps = (o = {}) => ({ now: () => "T", download: async (t) => t.map((f) => ({ id: f.id, file: "/tmp/" + f.id, bytes: 1000 })), upload: async (fs) => new Map(fs.map((f, i) => [f.id, "/_gh/" + (i + 1)])), ...o });

test("IB2600626251: câu hỏi, trả lời, ngày giờ Việt Nam, hai tệp", () => {
  const d = lamroOf(wrap(REAL));
  assert.deepEqual(d.files, [{ id: Q, name: REAL.clarify_file_name }, { id: A, name: REAL.clarifyResFileName }]);
  assert.equal(d.items.length, 1);
  const [q] = d.items;
  assert.deepEqual([q.no, q.version, q.reqAt], ["CID2600016712", "00", "2026-12-08T23:58:46+07:00"]);
  assert.equal(q.rounds[0].resAt, "2026-12-11T15:59:21+07:00");
  assert.equal(q.rounds[0].rows[0].subject, "Yêu cầu về kỹ thuật");
  assert.match(q.rounds[0].rows[0].answer, /^Nội dung trả lời chi tiết/);
  assert.deepEqual([q.rounds[0].reqFile, q.rounds[0].resFile], [Q, A]);
});

test("chưa ký trả lời: không lấy câu trả lời và tệp trả lời, như trang", () => {
  const d = lamroOf(wrap({ ...REAL, signResDate: null }));
  assert.equal(d.items[0].rounds[0].rows[0].answer, "");
  assert.equal(d.items[0].rounds[0].resAt, "");
  assert.deepEqual(d.files.map((f) => f.id), [Q]);
});

test("cùng reqNo gộp thành nhiều lần hỏi đáp; trùng id giữa hai phiên bản chỉ lấy một; yêu cầu mới đứng trước; tiếp tục trả lời có tệp", () => {
  const again = { ...REAL, id: "x2", signReqDate: "2026-12-10T08:00:00", clarify_file_id: null, replyAdditional: JSON.stringify([{ additionalCount: 1, additionalContent: "Bổ sung bản vẽ", additionalFileId: M, additionalFileName: "bv.rar", additionalTime: "2026-12-12T09:00:00" }]) };
  const other = { ...REAL, id: "x3", reqNo: "CID9", signReqDate: "2026-12-12T08:00:00" };
  const d = wrap(REAL, again, other);
  d.biduClarifyReqInvAndContentViewVersionDTOList.push({ notifyVersion: "01", biduClarifyReqInvAndContentViewList: [REAL] });
  const r = lamroOf(d);
  assert.deepEqual(r.items.map((q) => [q.no, q.rounds.length]), [["CID9", 1], ["CID2600016712", 2]]);
  assert.deepEqual(r.items[1].more, [{ n: 1, text: "Bổ sung bản vẽ", at: "2026-12-12T09:00:00+07:00", file: M }]);
  assert.ok(r.files.some((f) => f.id === M && f.name === "bv.rar"));
});

test("trang bận trả một con số, hoặc không có gì: ném lỗi; danh sách null / rỗng là không có làm rõ", async () => {
  assert.throws(() => lamroOf(429)); assert.throws(() => lamroOf(null));
  assert.deepEqual(lamroOf({ biduClarifyReqInvAndContentViewVersionDTOList: null }), { items: [], files: [] });
  const s = await lamroStep({ key: "IB1", data: wrap(), prev: { items: [{}], files: [] }, deps: deps() });
  assert.equal(s.doc, null, "không xoá bản đã lưu");
});

test("lượt đầu tải và đăng hai tệp; lượt sau không đổi thì không tải, không ghi; có thêm tệp thì chỉ tải tệp mới", async () => {
  const first = await lamroStep({ key: "IB1", data: wrap({ ...REAL, signResDate: null }), prev: null, deps: deps() });
  assert.deepEqual(first.doc.files, [{ id: Q, name: REAL.clarify_file_name, size: 1000, url: "/_gh/1" }]);
  const none = deps({ download: async () => assert.fail("không được tải lại") });
  // Khoá đảo thứ tự như jsonb của Supabase trả về (12/12/2026: bản không đổi vẫn bị ghi lại).
  const flip = (v) => Array.isArray(v) ? v.map(flip) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).reverse().map(([k, x]) => [k, flip(x)])) : v;
  const prev = flip(JSON.parse(JSON.stringify(first.doc)));
  assert.equal((await lamroStep({ key: "IB1", data: wrap({ ...REAL, signResDate: null }), prev, deps: none })).doc, null);
  let asked;
  const next = await lamroStep({ key: "IB1", data: wrap(REAL), prev, deps: deps({ download: async (t) => { asked = t.map((f) => f.id); return t.map((f) => ({ id: f.id, file: "f", bytes: 5 })); } }) });
  assert.deepEqual(asked, [A]);
  assert.equal(next.doc.files.length, 2);
});

test("tải về hoặc đăng lỗi: nội dung vẫn ghi, tệp mang lỗi và được thử lại ở lượt sau", async () => {
  const s = await lamroStep({ key: "IB1", data: wrap(REAL), prev: null, deps: deps({ upload: async () => { throw new Error("gh hỏng"); } }) });
  assert.equal(s.doc.items.length, 1);
  assert.ok(s.doc.files.every((f) => !f.url && /gh hỏng/.test(f.error)));
  assert.match(s.line, /0\/2 tệp/);
  const ok = await lamroStep({ key: "IB1", data: wrap(REAL), prev: s.doc, deps: deps() });
  assert.ok(ok.doc.files.every((f) => f.url && !f.error));
});
