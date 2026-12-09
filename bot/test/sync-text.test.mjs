// HSMT text handling of genbid-sync.js moved to sync-pure.js: chapters (splitSections), what each AI request keeps
// (trimHsmt, Khoa 27/10, 04/11), the technical part for specs (chapterV), compact, the cut guard (headCut, densestCut:
// no silent cut, 12/11), and the quote check of an analysis (checkResult / found). OCR-like spellings from real HSMT.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";
const P = createRequire(import.meta.url)("../genbid-hsmt/sync-pure.js");
const body = (tag, n) => Array.from({ length: n }, (_, i) => `${tag} dòng ${i + 1}: nội dung quy định của chương để đủ dài.`).join("\n");

// ---------- chương ----------
test("chia chương: 'Chương V', chữ OCR 'CHUONG', 'Chirong', 'Chu'o'ng' đều là đầu chương; 'Chống sét' thì không", () => {
  const t = ["Mở đầu", "Chương I. CHỈ DẪN NHÀ THẦU", "a", "CHUONG II BẢNG DỮ LIỆU", "b", "Chirong III TIÊU CHUẨN", "c", "Chu'o'ng V. YÊU CẦU VỀ KỸ THUẬT", "Chống sét van", "d", "Phần 2. YÊU CẦU VỀ PHẠM VI", "e"].join("\n");
  assert.deepEqual(P.splitSections(t).map((s) => s.chap), ["", "I", "II", "III", "V", "P2"]);
  assert.match(P.splitSections(t)[4].text, /Chống sét van/);
});
test("chia chương: dấu '--- Tệp: … ---' bắt đầu tệp mới; dòng dài hơn 120 ký tự không phải đầu chương", () => {
  const t = ["--- Tệp: a.pdf ---", "x", `Chương V ${"y".repeat(130)}`, "--- Tệp: b.pdf ---", "Chương V. Yêu cầu kỹ thuật", "z"].join("\n");
  const s = P.splitSections(t);
  assert.deepEqual(s.map((x) => [x.file, x.chap]), [["a.pdf", ""], ["b.pdf", ""], ["b.pdf", "V"]]);
});

// ---------- phần HSMT gửi theo từng loại yêu cầu ----------
const HSMT = ["--- Tệp: E-HSMT.pdf ---", "Chương I. Chỉ dẫn nhà thầu", body("I", 60), "Chương II. Bảng dữ liệu", body("II", 60), "Chương III. Tiêu chuẩn đánh giá",
  body("III", 30), "Mục 3. Tiêu chuẩn đánh giá về kỹ thuật", body("KT", 30), "Mục 4. Tiêu chuẩn đánh giá về giá", body("GIA", 30),
  "Chương V. Yêu cầu về kỹ thuật", body("V", 60), "Chương VI. Điều kiện chung của hợp đồng", body("VI", 60), "Chương VIII. Biểu mẫu hợp đồng", body("VIII", 60)].join("\n");
test("Phân tích giữ chương II, III, V, VII và dự thảo hợp đồng (Khoa 04/11); bỏ Chỉ dẫn nhà thầu, Điều kiện chung", () => {
  const r = P.trimHsmt(HSMT, "analysis");
  for (const k of ["II dòng 1", "III dòng 1", "V dòng 60", "VIII dòng 1"]) assert.match(r.text, new RegExp(k));
  assert.doesNotMatch(r.text, /^I dòng 1:/m);
  assert.doesNotMatch(r.text, /VI dòng 1:/);
  assert.equal(r.dropped.length, 2);
  assert.match(r.dropped[0], /^E-HSMT\.pdf \/ Chương I\. Chỉ dẫn nhà thầu \(\d/);
});
test("Tạo bản tiếng Anh chỉ giữ Chương V; Đối chiếu TLKT chỉ giữ mục kỹ thuật của Chương III (Khoa 27/10) và Chương V", () => {
  const en = P.trimHsmt(HSMT, "translation").text;
  assert.match(en, /V dòng 1:/);
  assert.doesNotMatch(en, /II dòng 1:|VIII dòng/);
  const tl = P.trimHsmt(HSMT, "tlkt").text;
  assert.match(tl, /KT dòng 30/);
  assert.doesNotMatch(tl, /GIA dòng 1|III dòng 1:/, "Chương III chỉ còn Mục 3 kỹ thuật");
});
test("một chương có hai bản cùng nội dung (tệp .docx và E-HSMT đầy đủ): giữ bản dài hơn", () => {
  const t = ["--- Tệp: ngan.docx ---", "Chương V. Yêu cầu kỹ thuật", body("DAI", 40), "--- Tệp: day-du.pdf ---", "Chương V. Yêu cầu kỹ thuật", body("DAI", 80)].join("\n");
  const r = P.trimHsmt(t, "translation");
  assert.match(r.text, /--- Tệp: day-du\.pdf ---/);
  assert.equal(r.text.match(/^Chương V\./gm).length, 1);
  assert.equal(r.dropped.length, 1);
});
test("không thấy đầu chương nào: giữ hết", () => {
  const t = "--- Tệp: a.pdf ---\n" + body("X", 200);
  assert.equal(P.trimHsmt(t, "analysis").text, t);
});

// ---------- Chương V cho specs ----------
test("Chương V: văn bản ngắn (≤ 80.000 ký tự) gửi cả, đã thu gọn cột", () => {
  assert.equal(P.chapterV("a      b\n  c  "), "a | b\nc");
});
const big = (...parts) => ["--- Tệp: hsmt.pdf ---", ...parts].join("\n");
const filler = (tag) => body(tag, 1500); // ~ 90,000 characters
test("Chương V dài: lấy chương tiêu đề yêu cầu kỹ thuật, không lấy chương hợp đồng", () => {
  const t = big("Chương I. Chỉ dẫn", filler("I"), "Chương V. YÊU CẦU VỀ KỸ THUẬT", body("V", 100), "Chương VI. Điều kiện hợp đồng", body("VI", 100));
  const r = P.chapterV(t);
  assert.match(r, /^--- Tệp: hsmt\.pdf ---\nChương V\. YÊU CẦU VỀ KỸ THUẬT/);
  assert.match(r, /V dòng 100/);
  assert.doesNotMatch(r, /VI dòng 1:|I dòng 1:/);
});
test("HSYC: yêu cầu kỹ thuật ở Chương IV, Chương V là hợp đồng: lấy Chương IV (tiêu đề đọc không dấu)", () => {
  const t = big("Chương I. Chỉ dẫn", filler("I"), "Chương IV. Yeu cau ky thuat", body("IV", 100), "Chương V. Dự thảo hợp đồng", body("V", 100));
  const r = P.chapterV(t);
  assert.match(r, /IV dòng 100/);
  assert.doesNotMatch(r, /^V dòng 1:/m);
});
test("Chương V chỉ là mấy dòng tóm tắt đầu HSMT, lớp chữ hỏng phông (IB2500302333): lấy từ dòng 'Phần 2' cuối tới 'Phần 3'", () => {
  const t = big("Mục lục", "Phần 2 YEU CAU", "Chương V. Yêu cầu kỹ thuật", "Chương này nêu các yêu cầu về kỹ thuật", "Chương VI. Điều kiện cụ thể của hợp đồng", filler("I"), "Phân 2. YEU CAU YE 1(2 THUJT", body("P2", 50), "Phần 3. Điều kiện hợp đồng", body("P3", 50));
  const r = P.chapterV(t);
  assert.match(r, /^Phân 2\. YEU CAU YE 1\(2 THUJT/);
  assert.match(r, /P2 dòng 50/);
  assert.doesNotMatch(r, /P3 dòng 1:/);
});
test("không đầu chương nào, có khối 'YÊU CẦU KỸ THUẬT' viết hoa một dòng sau mục lục (Vietsovpetro IB2600547578): lấy khối đó", () => {
  const t = big("YÊU CẦU KỸ THUẬT", filler("HD"), "YÊU CẦU KỸ THUẬT", body("YC", 100));
  const r = P.chapterV(t);
  assert.match(r, /YC dòng 1:/);
  assert.ok(r.length < t.length / 2);
});

// ---------- thu gọn, cắt có báo ----------
test("thu gọn: khoảng trắng rộng (cột pdftotext) thành ' | ', dòng đầu/chân trang lặp ≥ 5 lần giữ một, dòng danh sách lặp vẫn giữ", () => {
  const head = "Hồ sơ mời thầu gói thầu số 05 - trang";
  const t = Array.from({ length: 6 }, () => `${head}\n- Bản vẽ lắp: có\nĐộng cơ        Cummins`).join("\n");
  const r = P.compact(t).split("\n");
  assert.equal(r.filter((l) => l === head).length, 1);
  assert.equal(r.filter((l) => l === "- Bản vẽ lắp: có").length, 6);
  assert.equal(r.filter((l) => l === "Động cơ | Cummins").length, 6, "dòng ngắn (≤ 20 ký tự) không coi là đầu trang");
});
test("cắt phần đầu: vừa thì không ghi chú; dài thì cắt ở cuối dòng và ghi rõ dòng đã lược", () => {
  assert.deepEqual(P.headCut("abc", 10), { text: "abc", note: "" });
  const t = Array.from({ length: 10 }, (_, i) => `dòng ${i + 1} xxxxxxxx`).join("\n");
  const r = P.headCut(t, 60);
  assert.ok(r.text.length <= 60 && !r.text.endsWith("\n"));
  assert.equal(r.from, r.text.split("\n").length + 1);
  assert.equal(r.all, 10);
  assert.match(r.note, new RegExp(`đã lược dòng ${r.from}–10 / 10`));
});
test("trang thông báo: bỏ phần chân trang từ 'Quay trở lại'", () => {
  assert.equal(P.noticeBody("Thông tin cơ bản\nMã TBMT IB1\n Quay trở lại \nLiên hệ\nĐịa chỉ"), "Thông tin cơ bản\nMã TBMT IB1");
});
test("cắt chỗ nhiều thông số nhất: giữ đoạn liền có nhiều 'kVA / xi lanh / prime' nhất, ghi số chỗ thông số bị lược", () => {
  const t = [body("CHUNG", 300), ...Array.from({ length: 40 }, (_, i) => `Máy ${i}: 500 kVA prime, 6 xi lanh, đầu phát Stamford`), body("CUOI", 300)].join("\n");
  const r = P.densestCut(t, 6000);
  assert.ok(r.text.length <= 6000);
  assert.match(r.text, /Máy 0: 500 kVA/);
  assert.match(r.text, /Máy 39: 500 kVA/);
  assert.equal(r.hits, 0, "không lược chỗ thông số nào");
  assert.match(r.note, /^đã lược dòng 1–\d+, \d+–640 \/ 640/);
  assert.deepEqual(P.densestCut("ngắn", 100), { text: "ngắn", note: "", hits: 0 });
});

// ---------- kiểm trích dẫn của Phân tích ----------
const SRC = ["Chương V. Yêu cầu kỹ thuật", "Máy phát điện công suất liên tục 500 kVA, dự phòng 550 kVA, động cơ 6 xi lanh làm mát bằng nước.",
  "Đầu phát: hiệu suất ≥ 93%, cấp cách điện H.", "Bộ điều khiển có bảo vệ ngắn mạch, quá tải, quá áp.", "Tiêu hao nhiên liệu ở 75% tải không quá 98 lít/giờ.",
  "Thời gian bảo hành 24 tháng kể từ ngày nghiệm thu."].join("\n").repeat(2);
const check = (result, src = SRC) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "t5-chk-"));
  try { fs.writeFileSync(path.join(dir, "src-req.txt"), src); return P.checkResult({ kind: "analysis" }, result, dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
};
test("Phân tích: trích dẫn có thật (khác ngắt dòng, dấu câu) được giữ; trích dẫn bịa bị bỏ và báo", () => {
  const r = { highlights: [{ title: "Công suất", quote: "công suất liên tục 500 kVA dự phòng 550 kVA" }, { title: "Bịa", quote: "Máy phải có xuất xứ Nhật Bản hoặc châu Âu" }], technicalSpecs: [] };
  const notes = check(r);
  assert.equal(r.highlights[0].quote, "công suất liên tục 500 kVA dự phòng 550 kVA");
  assert.equal(r.highlights[1].quote, null);
  assert.match(notes[0], /^Kiểm tra tự động: 1 trích dẫn không thấy nguyên văn trong HSMT nên đã bỏ trích dẫn: Bịa\./);
});
test("Phân tích: con số yêu cầu không có trong HSMT thì đánh dấu chưa kiểm (95% thay 93%)", () => {
  const r = { technicalSpecs: [{ item: "Đầu phát", requirement: "Hiệu suất ≥ 95%", quote: "hiệu suất ≥ 95%" }, { item: "Bảo hành", requirement: "24 tháng", quote: "Thời gian bảo hành 24 tháng" }] };
  const notes = check(r);
  assert.equal(r.technicalSpecs[0].unverified, true);
  assert.equal(r.technicalSpecs[0].quote, null);
  assert.equal(r.technicalSpecs[1].unverified, undefined);
  assert.match(notes.join(" "), /1 mục có con số không thấy trong HSMT.*Đầu phát \(95\)/);
});
test("Phân tích: HSMT chủ yếu là bản scan (< 300 ký tự chữ) thì không kiểm, báo cần đối chiếu tệp gốc", () => {
  const r = { highlights: [{ title: "x", quote: "bất kỳ" }] };
  assert.match(check(r, "ít chữ")[0], /^Không kiểm chứng tự động được: HSMT chủ yếu là bản scan/);
  assert.equal(r.highlights[0].quote, "bất kỳ");
});
test("trích nhiều đoạn nối bằng '…' kiểm từng đoạn; số trong trích phải có trong nguồn", () => {
  const s = P.sourceOf(SRC);
  assert.equal(P.found("công suất liên tục 500 kVA … bảo hành 24 tháng kể từ ngày nghiệm thu", s), true);
  assert.equal(P.found("bảo hành 36 tháng kể từ ngày nghiệm thu", s), false);
});
test("Đối chiếu: điểm và kết luận tính từ trạng thái (bắt buộc ×2, đạt một phần ½); mục bắt buộc không đạt thì trượt", () => {
  assert.deepEqual(P.scoreItems([{ status: "met", critical: true }, { status: "partial" }, { status: "met" }]), { overallScore: 88, verdict: "at_risk" });
  assert.deepEqual(P.scoreItems([{ status: "met" }, { status: "not_met", critical: true }]), { overallScore: 33, verdict: "fail" });
  assert.deepEqual(P.scoreItems([{ status: "met" }]), { overallScore: 100, verdict: "pass" });
  assert.deepEqual(P.scoreItems([]), { overallScore: 0, verdict: "pass" }, "khoá hành vi: không có mục nào thì 0 điểm nhưng 'pass'");
});

// ---------- review Codex nhóm C (09/12/2026): R181, R194–R196, R198 ----------
test("Đối chiếu không có mục nào là lỗi, không đăng (R181); Phân tích và bản dịch không bị chặn", () => {
  assert.equal(P.comparedNothing({ kind: "compare" }, { items: [] }), true);
  assert.equal(P.comparedNothing({ kind: "tlkt" }, {}), true);
  assert.equal(P.comparedNothing({ kind: "tlkt", translate: true }, {}), false);
  assert.equal(P.comparedNothing({ kind: "analysis" }, {}), false);
  assert.equal(P.comparedNothing({ kind: "compare" }, { items: [{ status: "met" }] }), false);
});
test("trích chỉ có '…' hay '-' không phải trích dẫn (R195)", () => {
  const s = P.sourceOf(SRC);
  for (const q of ["…", "...", "-", " … … "]) assert.equal(P.found(q, s), false, q);
});
test("số thập phân khác số nguyên viết liền (R196): 12,5 không phải 125; 1.500 là 1500; 12,50 là 12.5", () => {
  assert.deepEqual(P.numsOf("12,5 kVA; 125 kVA; 1.500 vòng; 1,500; 12,50; 0,8; 1.500,5; ngày 05.12.2026"), ["12.5", "125", "1500", "1500", "12.5", "0.8", "1500.5", "05122026"]);
  assert.deepEqual(P.numsOf("mục (3,6,18,24,35); 1,500,000 đồng"), ["18", "24", "35", "1500000"]);
  const r = { technicalSpecs: [{ item: "Công suất", requirement: "12,5 kVA" }] };
  check(r, "Máy phát điện công suất liên tục 125 kVA, động cơ diesel làm mát bằng nước.\n".repeat(6));
  assert.equal(r.technicalSpecs[0].unverified, true);
});
test("trích dẫn của máy được kiểm cả khi đọc một lần gọi (R198)", () => {
  const body = SRC.repeat(2);
  const out = P.specsFinish({ notifyNo: "IB1" }, [{ i: 1, v: { generatorSets: [{ primeKva: 500, quote: "tổ máy 500 kVA xuất xứ Nhật Bản nguyên chiếc" }], technicalSpecs: [] } }], body, null);
  assert.equal(out.result.generatorSets[0].quote, null);
  assert.match(out.checked.join(" "), /trích dẫn của máy .* không thấy nguyên văn/);
});
test("Tự kiểm: trích nằm ở tệp khác tệp được nêu thì ghi đúng tệp có câu đó (R194)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "t5-chk-"));
  const pad = "Nội dung mô tả hàng hoá chào thầu của nhà thầu. ".repeat(10);
  try {
    fs.writeFileSync(path.join(dir, "src-req.txt"), SRC);
    fs.writeFileSync(path.join(dir, "src-sub.txt"), `--- Tệp: A.pdf ---\n${pad}\n--- Tệp: B.pdf ---\n${pad}\nĐộng cơ model QSB7 công suất 160 kW.`);
    const result = { items: [{ status: "met", requirement: "bảo hành 24 tháng kể từ ngày nghiệm thu", offered: "Động cơ model QSB7 công suất 160 kW" }],
      selfChecks: [{ kind: "model_consistency", status: "problem", finding: "Lệch model", evidence: [{ file: "A.pdf", quote: "Động cơ model QSB7 công suất 160 kW" }] }] };
    P.checkResult({ kind: "compare" }, result, dir);
    assert.equal(result.selfChecks[0].evidence[0].file, "B.pdf");
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});

// ---------- Chương V bị cắt theo trang / bản sửa đổi (review Codex R197, 09/12/2026) ----------
const spec = (tag, from, n) => Array.from({ length: n }, (_, i) => `${tag} mục ${from + i}: công suất liên tục ${100 + from + i} kVA, bộ làm mát bằng nước.`).join("\n");
test("tiêu đề đầu trang lặp 'Chương V' (IB2400313681): các trang ghép lại, không chỉ giữ trang dài nhất", () => {
  const page = (n) => `CHUONG V-YEU CAU VE KY THUAT-MAYPHATDIEN-2024 ${n}\n${spec("TRANG" + n, n * 100, 28)}`;
  const t = ["--- Tệp: v.pdf ---", page(1), page(2), page(3)].join("\n");
  const r = P.trimHsmt(t, "analysis");
  for (const n of [1, 2, 3]) assert.match(r.text, new RegExp(`TRANG${n} mục`));
  assert.deepEqual(r.dropped, []);
  assert.equal(P.chapterRuns(t).filter((s) => s.chap === "V").length, 1);
});
test("bản sửa đổi ngắn hơn có con số khác (IB2600412115): giữ cả hai và báo các tệp; bản chép lại y hệt thì bỏ", () => {
  const old = spec("M", 1, 60), neu = spec("M", 1, 45).replace("công suất liên tục 120 kVA", "công suất liên tục 150 kVA");
  const t = (b) => ["--- Tệp: E-HSMT 30.07.pdf ---", "Chương V. Yêu cầu kỹ thuật", old, "--- Tệp: E-HSMT 06.08 sửa.pdf ---", "Chương V. Yêu cầu kỹ thuật", b].join("\n");
  const r = P.trimHsmt(t(neu), "analysis");
  assert.match(r.text, /liên tục 150 kVA/);
  assert.deepEqual(r.versions, [{ chap: "V", files: ["E-HSMT 30.07.pdf", "E-HSMT 06.08 sửa.pdf"] }]);
  const same = P.trimHsmt(t(spec("M", 1, 45)), "analysis");
  assert.equal(same.versions.length, 0);
  assert.equal(same.dropped.length, 1);
});
test("mỗi lô một Chương V: giữ đủ các lô", () => {
  const t = ["--- Tệp: lo1.pdf ---", "Chương V. Lô 1", spec("LOMOT", 1, 40), "--- Tệp: lo2.pdf ---", "Chương V. Lô 2", spec("LOHAI", 500, 30)].join("\n");
  const r = P.trimHsmt(t, "translation");
  assert.match(r.text, /LOMOT mục 1:/);
  assert.match(r.text, /LOHAI mục 500:/);
});
