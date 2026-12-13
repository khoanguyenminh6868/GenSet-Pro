// histCfgPick (sync-pure.js): chọn tệp đọc chữ yêu cầu theo tên. Danh sách tên là tên thật trên muasamcong (đo 12–13/12/2026).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require("../genbid-hsmt/sync-pure.js");
const F = (...names) => names.map((name) => ({ name }));
const pick = (names, o) => P.histCfgPick(F(...names), o).map((x) => x.name);
const legacy = (names) => names.filter((n) => P.CFG_FILE_RE.test(n.normalize("NFC")) && !P.CFG_SKIP_RE.test(n.normalize("NFC"))).slice(0, 2);

test("gói chào hàng rút gọn: nhận Chương III, YCKT, TCKT, HSYC, yêu cầu báo giá (tên thật)", () => {
  const cases = [
    [["Ban-yeu-cau-bao-gia-may-phat-dien.pdf", "Oct-11-Doc-2.pdf"], ["Ban-yeu-cau-bao-gia-may-phat-dien.pdf"]],
    [["TieuChuanDanhGiaKyThuat.docx", "PhuLuc.docx", "HopDong.docx", "Doc0189.pdf"], ["TieuChuanDanhGiaKyThuat.docx", "PhuLuc.docx"]],
    [["Chương III.docx", "Chương IV Phu luc HD.docx", "Chương IV Hop dong.docx", "QD Phe duyet HSMT.pdf"], ["Chương III.docx"]],
    [["6. HSYC - Phu tung may phat dien.rar", "9. QD phe duyet HSYC.pdf"], ["6. HSYC - Phu tung may phat dien.rar"]],
    [["Chương III YCKT.pdf", "Chương IV Dự thảo HĐ.pdf", "1736 QĐ phe duyêt bản YCBG mua may no.pdf"], ["Chương III YCKT.pdf"]],
    [["Chương 3.pdf", "Phụ Lục.pdf", "Chương 4 Dự thảo.pdf", "TT phe duyet YCBG goi bảo trì máy phát.pdf"], ["Chương 3.pdf", "Phụ Lục.pdf"]],
    [["YCKT MNo .pdf", "Ban CHCT rút gọn May no Duyet .pdf", "Dư thao HĐ.pdf", "QD 298 phe duyet YCBG may no.pdf"], ["YCKT MNo .pdf", "Ban CHCT rút gọn May no Duyet .pdf"]],
    [["yêu cầu ký thuật.docx", "PHỤ LỤC HĐ.docx", "Chương IV Dự thảo HĐ.docx", "CamScanner 05-15-2023 09.54.pdf"], ["yêu cầu ký thuật.docx"]],
    [["Tiêu chuẩn đánh giá.docx", "Tiêu chuẩn đánh giá kỹ thuật.docx", "mẫu HĐ.docx"], ["Tiêu chuẩn đánh giá kỹ thuật.docx"]],
    [["ho so yeu cau.pdf", "QD409 BT may phat dien khi nen.pdf"], ["ho so yeu cau.pdf"]],
    [["Mục 3.doc", "Phần 2 YCKT.doc", "Mẫu số 17.doc", "IB2400559944_QuyetDinhPheDuyetHSMT_09_12_2024.pdf"], ["Phần 2 YCKT.doc"]],
    [["2025126142555723_Chuong III_09MPĐ Site cấp 2_21032025_edit.docx", "C5 + Banve_goi 9 may.rar"], ["2025126142555723_Chuong III_09MPĐ Site cấp 2_21032025_edit.docx"]],
    [["HSYC - may phat dien-R.docx", "Ban ve may phat dien Nhà H2.pdf", "QĐPD HSYC.pdf"], ["HSYC - may phat dien-R.docx"]],
    [["YCCG_gói DV bảo trì T17 và kho B1 năm 2025_phát hành.pdf", "QĐ 69_phê duyệt YCCG_gói DV bảo trì T17 và kho B1 2025.pdf"], ["YCCG_gói DV bảo trì T17 và kho B1 năm 2025_phát hành.pdf"]],
  ];
  for (const [names, want] of cases) {
    assert.deepEqual(legacy(names), [], names[0]); // trước đây: không tệp nào
    assert.deepEqual(pick(names), want, names[0]);
  }
});

test("có dấu / không dấu / NFD, hoa / thường, gạch dưới đều như nhau", () => {
  for (const n of ["Chương III.pdf", "CHƯƠNG III.PDF", "chuong_iii.pdf", "CHUONG-III.docx", "Chương_3.pdf", "ChuongIII.pdf", "YCKT.pdf", "yckt_may phat.doc", "01_YCKT_MPD.pdf", "HSYC.pdf", "Hồ sơ yêu cầu.pdf", "HO_SO_YEU_CAU.rar", "Hồ_sơ_yêu_cầu.zip"])
    for (const v of [n, n.normalize("NFD")]) assert.deepEqual(pick([v]), [v], v);
});

test("KHÔNG nhận: quyết định, kế hoạch, hợp đồng, biểu mẫu, tờ trình, chương khác, ảnh scan không tên", () => {
  for (const n of ["QĐ phê duyệt HSYC gói Sửa chữa nhà vận hành máy phát điện dự phòng và nhà kho.pdf", "QĐPD HSYC.pdf", "QĐ_PD_HSYC.pdf", "9. QD phe duyet HSYC.pdf", "QD409 BT may phat dien khi nen.pdf",
    "QĐ 818 Vv phê duyệt điều chỉnh hồ sơ mời thầu (HSMT) gói thầu GT2025.II-BS020.pdf", "IB2500062950_QuyetDinhPheDuyetHSMT_21_03_2025.pdf", "326 QĐ-BVNĐ.pdf", "QD-PTC3 Phe duyet BCKTKT MFĐ.pdf",
    "1148. KHLCNT.pdf", "KHLCNT- ĐƯỜNG DÂY ĐIỆN ,MÁY PHÁT ĐIỆN.pdf", "276 phe duyet KHNT máy phát điện_0001.pdf", "20261021-1983-QD-Phe duyet KHMS SH2026.II-BS65.pdf",
    "HopDong.docx", "HD.docx", "Dư thao HĐ.pdf", "mẫu HĐ.docx", "Mẫu 14_Hợp đồng.doc", "Chương IV Dự thảo HĐ.docx", "PHỤ LỤC HĐ.docx", "Hợp đồng kỹ thuật.docx", "Phụ lục hợp đồng.pdf",
    "12. Mẫu số 12D CGTT PTV rút gọn.docx", "18. Mẫu số 03 - CHCTTTRG - Bảo dưỡng MPĐ năm 2025 27.6.docx", "Biểu mẫu HSYC.docx", "TT phe duyet YCBG goi bảo trì máy phát.pdf", "Tờ trình HSYC.pdf",
    "Chương IV.pdf", "Chương VIII.pdf", "Chương II.pdf", "Chương 13.pdf", "Chương 30.pdf", "Tiêu chuẩn đánh giá.docx", "Scan_0066445.pdf", "img0379.pdf", "Doc0189.pdf", "541.pdf", "Chương III.jpg"])
    for (const v of [n, n.normalize("NFD")]) assert.deepEqual(pick([v]), [], v);
});

test("có Chương V / HSMT / yêu cầu kỹ thuật thì như cũ: tệp tên mới không chen vào", () => {
  for (const names of [["Chương III.pdf", "YCKT.pdf", "Chương V.pdf"], ["HSYC.pdf", "Yêu cầu về kỹ thuật.docx", "Phụ lục.pdf"], ["Chương III.docx", "E-HSMT.pdf", "Chương V YCKT.docx", "HSMT.pdf"], ["YCKT.pdf", "Phạm vi cung cấp.xlsx"]]) {
    assert.ok(legacy(names).length);
    assert.deepEqual(pick(names), legacy(names));
    assert.deepEqual(pick(names, { hasReq: true }), legacy(names));
  }
});

test("bộ E-HSMT đủ chương: Chương III là tiêu chuẩn đánh giá, không đọc (IB2400014966: máy hàn 23 kW)", () => {
  assert.deepEqual(pick(["Chương III.pdf", "Phần 2.pdf", "Chương VII.pdf", "Chương VIII.pdf", "20240119 QD 179 phe duyet HSMT XD TBA, be may phat.pdf"]), []);
  assert.deepEqual(pick(["Chương III.pdf", "Chương VII.pdf"]), []);
});

// Soát #1594 (nghiem-thu/soat-1594): tên nhận quá rộng, và tệp thật bị bỏ vì có tệp bậc khác.
test("tên KHÔNG nhận: phòng TCKT, Phần 2 / KT / C05 trơn, yêu cầu chung, thi công, thiết kế, YCKT của hàng khác", () => {
  for (const n of ["TCKT.pdf", "Phòng TCKT gửi.pdf", "TCKT - Tài chính kế toán.pdf", "Báo cáo tài chính TCKT 2024.pdf", "Công văn phòng TCKT.pdf", "Tờ trình TCKT.pdf", "Bản vẽ kỹ thuật thi công.pdf", "Bản vẽ.pdf", "Phụ lục bản vẽ.pdf",
    "Thiết kế kỹ thuật.pdf", "Chỉ dẫn kỹ thuật.pdf", "Phần 2.pdf", "Phần II.pdf", "Phần 2 - Quy trình thanh toán.pdf", "Phần 2 Tổ chức thi công.pdf", "Phần 2 Bảng giá.xlsx", "KT.pdf", "C05.pdf", "Cấu hình.pdf",
    "Yêu cầu nhà thầu có kinh nghiệm.pdf", "Yêu cầu về tài chính.pdf", "Yêu cầu bảo hành.pdf", "Yêu cầu chung.pdf", "Yêu cầu sửa đổi.pdf", "Yêu cầu về năng lực nhà thầu.pdf", "Văn bản yêu cầu làm rõ.pdf", "Văn bản yêu cầu nộp bổ sung.pdf",
    "YCKT máy hàn.pdf", "YCKT máy cắt thép.pdf", "YCKT hàng hóa 2 - máy biến áp.pdf", "YCKT lô 3 điều hòa.pdf", "3. TCKT UPS.pdf", "HSYC thang máy.pdf", "Chương III. Biểu mẫu.pdf", "Báo cáo kinh tế kỹ thuật.pdf"])
    for (const v of [n, n.normalize("NFD")]) assert.deepEqual(pick([v]), [], v);
});

test("tên vẫn nhận: YCKT, Yêu cầu KT, TSKT, Tiêu chuẩn kỹ thuật, Chuong-V, tên có máy phát (tên thật)", () => {
  for (const n of ["YCKT máy phát điện 500kVA.docx", "Yeu cau KT.docx", "YC KT.pdf", "TSKT.pdf", "Tiêu chuẩn kỹ thuật MPĐ.pdf", "C5.YCKT-14MPD-FN.docx", "Chương 3_Yêu cầu KT.pdf", "15. QCKT MF DU PHONG GIU DIEN.pdf", "20230215_ 10_ Chỉ dẫn kỹ thuật máy phát điện.pdf",
    "4-Chuong-V-Tieu-Chuan-KT-Ra-Soat-G43-F.docx", "Chương V sửa đổi.pdf", "HSMT-DANH MUC-YCKT-TCDG-2348 (1).pdf", "CHUONG III VA BAN VE KEM THEO.rar", "BYCBG - TCKT 2022.pdf", "Hồ sơ mời thầu thuê máy phát.pdf", "HSYC sửa chữa máy phát, máy bơm.pdf"])
    for (const v of [n, n.normalize("NFD")]) assert.deepEqual(pick([v]), [v], v);
});

test("kịch bản A–F, K của soát #1594: HSYC, Chương III thật không bị bỏ vì tệp khác; gói nhiều hàng chỉ lấy tệp máy phát", () => {
  assert.deepEqual(pick(["QĐ 12.pdf", "HSYC máy phát.pdf", "Phòng TCKT gửi.pdf"]), ["HSYC máy phát.pdf"]); // A
  assert.deepEqual(pick(["Chương III.pdf", "Phần 2 - Quy trình thanh toán.pdf", "QĐ 5.pdf"]), ["Chương III.pdf"]); // B
  assert.deepEqual(pick(["Chương III.pdf", "Chương IV.pdf", "Chương VI - Biểu mẫu.pdf"]), ["Chương III.pdf"]); // C
  assert.deepEqual(pick(["Chương III.pdf", "Phần 3 Biểu mẫu.pdf"]), ["Chương III.pdf"]); // D
  assert.deepEqual(pick(["YCKT máy hàn.pdf", "YCKT máy cắt.pdf", "YCKT điều hòa.pdf", "YCKT máy phát điện.pdf"]), ["YCKT máy phát điện.pdf"]); // E
  assert.deepEqual(pick(["YCKT điều hòa.pdf"]), []); // F
  assert.deepEqual(pick(["Chương V sửa đổi.pdf", "Chương III.pdf"]), ["Chương V sửa đổi.pdf"]); // K
  assert.deepEqual(pick(["HSYC.pdf", "YCKT.pdf", "Chương III.pdf"]), ["YCKT.pdf", "HSYC.pdf", "Chương III.pdf"]);
  assert.deepEqual(pick(["YCKT.pdf", "YCKT máy phát.pdf"]), ["YCKT máy phát.pdf", "YCKT.pdf"]); // tên có máy phát trước
});

test("đã có chữ Chương V webform (không thấy công suất): chỉ nhận tên nói yêu cầu kỹ thuật", () => {
  assert.deepEqual(pick(["Chương III.pdf", "HSYC.pdf", "Phụ lục.pdf", "Tiêu chuẩn đánh giá kỹ thuật.docx"], { hasReq: true }), []);
  assert.deepEqual(pick(["Chương III.pdf", "TSKT.pdf"], { hasReq: true }), ["TSKT.pdf"]);
  const src = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
  assert.match(src, /histCfgPick\(f\.files, \{ hasReq: !!\(kc\?\.text \|\| wc\?\.text\) \}\)/);
});

test("tối đa 3 tệp; danh sách rỗng / thiếu không lỗi", () => {
  assert.equal(pick(["YCKT 1.pdf", "YCKT 2.pdf", "YCKT 3.pdf", "YCKT 4.pdf"]).length, 3);
  assert.deepEqual(P.histCfgPick([]), []);
  assert.deepEqual(P.histCfgPick(undefined), []);
});

// N2: tệp nén của gói có Chương V (wide không bật), hay bên trong có Chương V dù tên NFD: đúng thứ tự và bộ tệp như luật cũ.
const path0 = (x) => x.split("/").pop();
const oldArchive = (files, focus) => { const t = (x) => (P.CFG_FILE_RE.test(path0(x)) ? 1 : 0); return focus && files.some(t) ? files.filter(t).slice(0, 6) : [...files].sort((a, b) => t(b) - t(a)).slice(0, 6); };
test("trong gói nén: có Chương V thì y như cũ (kể cả tên NFD, hơn 6 tệp); tệp nén tên mở rộng thì YCKT, Chương III trước bản vẽ", () => {
  const extra = ["a/Bản vẽ 1.pdf", "a/Bản vẽ 2.pdf", "a/QĐ 1.pdf", "a/YCKT_MPĐ.docx", "a/Chương III.docx", "a/HSYC.docx", "a/Hợp đồng.docx", "a/Dự toán.xlsx", "a/Phụ lục.pdf"];
  for (const ch5 of ["a/Chương V.docx", "a/Chương V.docx".normalize("NFD"), "a/E-HSMT.pdf", "a/Yêu cầu kỹ thuật.pdf".normalize("NFD")]) for (const focus of [false, true]) for (const wide of [false, true])
    for (const list of [[...extra, ch5], [ch5, ...extra], [...extra.slice(0, 3), ch5]]) assert.deepEqual(P.histArchivePick(list, { focus, wide }), oldArchive(list, focus), `${ch5} ${focus} ${wide}`);
  assert.deepEqual(P.histArchivePick(extra), oldArchive(extra, false)); // không có Chương V, tệp nén không phải tên mở rộng: y như cũ
  assert.deepEqual(P.histArchivePick(extra, { wide: true }).slice(0, 3), ["a/YCKT_MPĐ.docx", "a/Chương III.docx", "a/HSYC.docx"]);
  assert.deepEqual(P.histArchivePick(extra, { focus: true, wide: true }).slice(0, 3), ["a/YCKT_MPĐ.docx", "a/Chương III.docx", "a/HSYC.docx"]);
  const src = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
  assert.match(src, /const wide = histPickIsWide\(pick\), configOf = wide \? histWideConfigOf : histConfigOf;/);
  assert.equal(P.histPickIsWide(F("Chương V.pdf")), false);
  assert.equal(P.histPickIsWide(F("YCKT.pdf")), true);
  assert.equal(P.histPickIsWide([]), false);
});

// Chốt nội dung (soát #1594 N1). Chữ dưới đây tự viết theo kiểu của các gói đã đo, không chép HSMT.
const kv = (t) => P.histWideConfigOf(t.join("\n"), "x").kvas.map((p) => p.v + p.u);
test("công suất chỉ lấy của máy phát điện: máy hàn, máy cắt, máy biến áp, UPS, bơm không thành kvas", () => {
  assert.deepEqual(kv(["Máy hàn 23 kW", "Máy cắt thép 5 kW", "Máy biến áp 250 kVA", "Công suất máy phát điện 500 kVA"]), ["500kVA"]);
  assert.deepEqual(kv(["Máy phát điện diesel", "Công suất liên tục: ≥ 500 kVA", "Bảo hành 24 tháng", "Máy bơm chữa cháy", "Công suất 90 kW", "UPS", "Công suất 20 kVA"]), ["500kVA"]);
  assert.deepEqual(kv(["Thay máy biến áp 3 pha công suất 25kVA đến 2000kVA", "Đấu nối vào trạm biến áp 400KVA hiện hữu", "Tổ máy phát điện model: GIA500, liên tục 450KVA/360KW, dự phòng 500KVA/400KW"]), ["450kVA", "360kW", "500kVA", "400kW"]);
  assert.deepEqual(kv(["Gói thầu: Tổ máy phát điện diesel 2500 kVA, máy biến áp 630 kVA 22/0,4 kV"]), ["2500kVA"]);
  assert.deepEqual(kv(["Gói thầu: trạm biến áp 750kVA và lắp đặt máy phát điện 250kVA"]), ["250kVA"]);
});
test("máy cũ, máy thi công của nhà thầu, hợp đồng tương tự, mô tơ khởi động: không phải công suất cần mua", () => {
  assert.deepEqual(kv(["Nâng công suất máy phát dự phòng từ 3P-143KVA lên 3P-550KVA"]), ["550kVA"]);
  assert.deepEqual(kv(["Tháo gỡ thu hồi: Máy phát điện 3P-143KVA hiện hữu", "Lắp đặt máy phát điện 500KVA"]), ["500kVA"]);
  assert.deepEqual(kv(["Thi công bệ máy phát điện", "Yêu cầu về thiết bị thi công chủ yếu dự kiến huy động", "Máy hàn ≥ 23 kW", "Máy phát điện ≥ 5 kVA 01 cái", "Máy đầm ≥ 1,5 kW"]), []);
  assert.deepEqual(kv(["Hợp đồng tương tự: đã cung cấp máy phát điện ≥ 175 kVA", "Máy phát điện 250 kVA"]), ["250kVA"]);
  assert.deepEqual(kv(["Máy phát điện 12 kVA", "Công suất mô tơ khởi động", "≥ 3,0 kW", "Công suất liên tục ≥ 12 kVA"]), ["12kVA"]);
});
test("bảng thông số dài: hết 12 dòng không nhắc máy phát thì ngưng, dòng 'Công suất liên tục' mở lại, trừ khi đã sang thiết bị khác", () => {
  const pad = Array.from({ length: 20 }, (_, i) => `Mục ${i + 1}: đạt`);
  assert.deepEqual(kv(["Tổ máy phát điện", ...pad, "Công suất liên tục", "≥ 100 kVA/80kW"]), ["100kVA", "80kW"]);
  assert.deepEqual(kv(["Tổ máy phát điện 100 kVA", ...pad, "Điện trở 500 kW"]), ["100kVA"]);
  assert.deepEqual(kv(["Tổ máy phát điện 100 kVA", "Máy nén khí", ...pad, "Công suất liên tục ≥ 55 kW"]), ["100kVA"]);
});
test("chữ thường gặp trong bảng máy phát không bị coi là thiết bị khác; tên máy phát ngắt dòng trong ô bảng vẫn nhận", () => {
  for (const l of ["Cảm biến áp suất dầu bôi trơn", "Máy đảm bảo hoạt động liên tục", "Đèn LED báo trạng thái: Run, Stop", "Máy cắt loại 3 vị trí On-Off-On", "Máy CAT, Cummins hoặc tương đương", "Máy bao gồm: vỏ chống ồn, ắc quy", "Kết nối máy tính qua cổng USB", "Vỏ container tiêu chuẩn"])
    assert.deepEqual(kv(["Máy phát điện 100 kVA", l, "Công suất dự phòng", "≥ 110 kVA/88kW"]), ["100kVA", "110kVA", "88kW"], l);
  for (const l of ["Máy biến thế", "MBA", "Trạm biến áp", "Load Bank", "Máy cắt thép", "Máy đầm cóc", "Bộ lưu điện"])
    assert.deepEqual(kv(["Máy phát điện 100 kVA", l, "Công suất tối đa ≥ 630 kVA"]), ["100kVA"], l);
  assert.deepEqual(kv(["VTTB và Máy", "3   Máy   10   2", "phát điện công", "suất 40kVA"]), ["40kVA"]);
  assert.deepEqual(kv(["Máy phát điện 100 kVA", "Công suất phần tản nhiệt két nước 55 kW"]), ["100kVA"]);
});
// Soát #1594 lần 2, R1: web lấy số ĐẦU của kvas làm công suất gói, nên số của thiết bị phụ không được lọt, càng không được đứng trước.
test("thiết bị phụ (tủ rack, quạt, đèn, camera, bơm nhiên liệu, mô tơ) không thành công suất, kể cả khi đứng trước công suất chính", () => {
  const KHAC = ["Tủ rack 4 kW", "iii. Comms Room: 2 racks per room, 4kW per rack.", "Quạt 1,5 kW", "Hệ thống chiếu sáng 2 kW", "Camera 0,2 kW", "Bơm nhiên liệu 0,75 kW", "Quạt thông gió phòng máy 3 kW", "Tủ điện 15 kW", "Máy tính 0,5 kW", "Pa lăng 3 kW",
    "17 ≥ 14V - 0.5kW", "Thiết bị văn phòng 6 kW", "Đo mức tiêu hao nhiên liệu ở tải 6.4kW", "Công suất mô tơ ≥ 3,0kW", "Điện trở sấy 2 kW"];
  for (const l of KHAC) {
    assert.deepEqual(kv(["Máy phát điện 500 kVA", l]), ["500kVA"], l);
    assert.deepEqual(kv(["Máy phát điện diesel", l, "Công suất liên tục 500 kVA"]), ["500kVA"], l);
    assert.deepEqual(kv(["Máy phát điện diesel", l, "Công suất liên tục", "≥ 500 kVA/400 kW"]), ["500kVA", "400kW"], l);
  }
  assert.deepEqual(kv(["Máy phát điện", "Quạt", "Công suất 1,5 kW", "Công suất dự phòng 110 kVA"]), ["110kVA"]);
  // Số không nhãn đứng trước nhãn công suất: số có nhãn lên đầu.
  assert.equal(kv(["Máy phát điện diesel", "Thiết bị kèm theo 10 kVA", "Công suất liên tục 500 kVA"])[0], "500kVA");
});
test("bảng thật: ô chỉ có số ngay sau nhãn, công suất động cơ theo vòng/phút, số và đơn vị ngắt dòng, một dòng nhiều mục", () => {
  assert.deepEqual(kv(["Máy phát điện 10 kVA", "(PRP) đầu ra Net", "10 ≥ 17 kW Đạt Không đạt"]), ["10kVA", "17kW"]);
  assert.deepEqual(kv(["Máy phát điện 8 kVA", "Loại động cơ", "≥ 11KW ở 1500 vòng/ phút"]), ["8kVA", "11kW"]);
  assert.deepEqual(kv(["Máy phát điện 30 kVA", "Công suất động cơ không quạt", "29,5/32,2KW"]), ["30kVA", "32.2kW"]);
  assert.deepEqual(kv(["Máy phát điện", "Làm mát: két nước kết hợp quạt gió", "Công suất > 403 kW tại 1.500 rpm"]), ["403kW"]);
  assert.deepEqual(kv(["Cung cấp máy phát điện 500", "KVA cho trung tâm"]), ["500kVA"]);
  assert.deepEqual(kv(["Máy phát điện: công suất liên tục 100kVA, quạt 2 kW, công suất dự phòng 110kVA, mô tơ đề 3 kW"]), ["100kVA", "110kVA"]);
});
test("tên khác của máy phát: tổ / bộ / thiết bị phát điện, generating set, máy nổ; điện mặt trời thì không", () => {
  for (const l of ["Tổ phát điện 100 kVA", "Bộ phát điện 100 kVA", "Thiết bị phát điện 100 kVA", "Diesel generating set 100 kVA", "Máy nổ 100 kVA"]) assert.deepEqual(kv([l]), ["100kVA"], l);
  assert.deepEqual(kv(["Thiết bị phát điện mặt trời 100 kW"]), []);
});
test("không có phần máy phát: không chữ, không công suất, nguồn ghi lý do; có phần máy phát thì chỉ giữ chữ phần đó", () => {
  const none = P.histWideConfigOf(["Container 20 feet dùng cho máy phát điện", "Số lượng: 01", "Xuất xứ: nhà thầu nêu"].join("\n"), "tệp HSMT: HSMCG.pdf");
  assert.deepEqual([none.kvas, none.text], [[], ""]);
  assert.match(none.src, /không có phần yêu cầu máy phát điện/);
  assert.equal(P.histWideConfigOf("", "tệp HSMT: a.pdf (bản scan, không đọc được chữ)").src, "tệp HSMT: a.pdf (bản scan, không đọc được chữ)");
  const part = P.histWideConfigOf(["Bàn lãnh đạo, xuất xứ Việt Nam", "Điều hòa công suất 5 kW", "Máy phát điện 30 kVA, xuất xứ G7", "Động cơ diesel, hãng sản xuất nêu rõ", "Máy in laser, model mới"].join("\n"), "x");
  assert.deepEqual(part.kvas, [{ v: 30, u: "kVA" }]);
  assert.match(part.text, /G7/); assert.match(part.text, /Động cơ diesel/);
  assert.doesNotMatch(part.text, /Bàn lãnh đạo|Điều hòa|Máy in/);
  // Không nêu công suất nhưng đủ loại thông số máy phát: giữ chữ.
  const spec = P.histWideConfigOf(["Máy phát điện theo thiết kế", "Động cơ diesel 4 kỳ", "Đầu phát không chổi than, AVR", "Tần số 50 Hz", "Điện áp 220/380 V"].join("\n"), "x");
  assert.deepEqual(spec.kvas, []); assert.ok(spec.text.length > 50);
});
test("chữ OCR mất dấu, NFD, 'máy nổ phát điện', MPĐ vẫn nhận; máy phát thanh / phát sóng thì không", () => {
  for (const l of ["May phat dien 45 kVA", "Máy phát điện 45 kVA".normalize("NFD"), "Máy nổ phát điện 45 kVA", "MPĐ 45 kVA", "Genset 45 kVA", "MÁY PHÁT 45KVA"]) assert.deepEqual(kv([l]), ["45kVA"], l);
  assert.deepEqual(kv(["Máy phát thanh 5 kW", "Máy phát sóng 10 kW"]), []);
});
test("T1 soát #1594: máy nổ của bơm / máy cày, điện mặt trời, điện gió không phải máy phát", () => {
  for (const l of ["Bơm nước chạy máy nổ 7 kW", "Máy cày dùng máy nổ 12 kW", "Máy xay xát máy nổ 15 kW", "Thiết bị phát điện năng lượng mặt trời công suất 100 kW", "Tổ phát điện sức gió 3 kW", "Tổ phát điện gió, công suất 3 kW"]) {
    assert.deepEqual(kv([l]), [], l);
    assert.deepEqual(kv(["Máy phát điện 500 kVA", l]), ["500kVA"], l);
  }
  assert.deepEqual(kv(["Bộ phát điện", "mặt trời 100 kWp công suất 100 kW"]), []);
  assert.deepEqual(kv(["Máy phát điện 500 kVA", "Vỏ chống ánh nắng mặt trời", "Công suất liên tục 500 kVA", "Công suất dự phòng 550 kVA"]), ["500kVA", "550kVA"]);
  assert.deepEqual(kv(["Tổ phát điện diesel 100 kVA làm mát bằng gió"]), ["100kVA"]);
  assert.deepEqual(kv(["Máy nổ phát điện công suất 10 kW"]), ["10kW"]);
});
test("T2 soát #1594: gói nhiều máy khác cỡ giữ thứ tự HSMT, kể cả khi số nằm ở ô riêng không nhãn", () => {
  assert.deepEqual(kv(["Máy phát điện loại 1", "Bộ", "1000 kVA", "Máy phát điện loại 2: 250 kVA"]), ["1000kVA", "250kVA"]);
  assert.deepEqual(kv(["Máy phát điện loại 1", "Bộ", "02", "800 kW", "Máy phát điện loại 2: 250 kVA"]), ["800kW", "250kVA"]);
  assert.deepEqual(kv(["Máy phát điện loại 1: 250 kVA", "Máy phát điện loại 2", "1000 kVA", "Máy phát điện loại 3: 500 kVA"]), ["250kVA", "1000kVA", "500kVA"]);
  assert.deepEqual(kv(["Máy phát điện", "Mô tơ đề", "4 kW", "Công suất liên tục 500 kVA"]), ["500kVA"]);
});
test("T3 soát #1594: công suất tải / phụ tải / tiêu thụ không phải công suất máy; 'công suất tại …' thì phải", () => {
  for (const l of ["Công suất tải 300 kW", "Công suất phụ tải 300 kW", "Công suất của phụ tải: 300 kVA", "Phụ tải ưu tiên 300 kVA", "Tủ ATS 800A, công suất tiêu thụ 0,2 kW"]) {
    assert.deepEqual(kv(["Máy phát điện", l, "Công suất liên tục 500 kVA"]), ["500kVA"], l);
    assert.deepEqual(kv(["Máy phát điện 500 kVA", l]), ["500kVA"], l);
  }
  assert.deepEqual(kv(["Máy phát điện", "Công suất tại 1500 vòng/phút: 400 kW"]), ["400kW"]);
  assert.deepEqual(kv(["Máy phát điện", "Công suất tải liên tục 400 kVA"]), ["400kVA"]);
  assert.deepEqual(kv(["Máy phát điện dự phòng cấp điện cho phụ tải, 500 kVA"]), ["500kVA"]);
});
