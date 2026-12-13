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
    [["YCKT MNo .pdf", "Ban CHCT rút gọn May no Duyet .pdf", "Dư thao HĐ.pdf", "QD 298 phe duyet YCBG may no.pdf"], ["YCKT MNo .pdf"]],
    [["yêu cầu ký thuật.docx", "PHỤ LỤC HĐ.docx", "Chương IV Dự thảo HĐ.docx", "CamScanner 05-15-2023 09.54.pdf"], ["yêu cầu ký thuật.docx"]],
    [["Tiêu chuẩn đánh giá.docx", "Tiêu chuẩn đánh giá kỹ thuật.docx", "mẫu HĐ.docx"], ["Tiêu chuẩn đánh giá kỹ thuật.docx"]],
    [["3. TCKT UPS.pdf", "5. KT UPS.pdf", "Mẫu 14_Hợp đồng.doc", "4.QD-phe-duyet-HSMT UPS.pdf"], ["3. TCKT UPS.pdf", "5. KT UPS.pdf"]],
    [["ho so yeu cau.pdf", "QD409 BT may phat dien khi nen.pdf"], ["ho so yeu cau.pdf"]],
    [["Mục 3.doc", "Phần 2 YCKT.doc", "Mẫu số 17.doc", "IB2400559944_QuyetDinhPheDuyetHSMT_09_12_2024.pdf"], ["Phần 2 YCKT.doc"]],
    [["2025126142555723_Chuong III_09MPĐ Site cấp 2_21032025_edit.docx", "C5 + Banve_goi 9 may.rar"], ["C5 + Banve_goi 9 may.rar", "2025126142555723_Chuong III_09MPĐ Site cấp 2_21032025_edit.docx"]],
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

test("bộ E-HSMT đủ chương: Chương III là tiêu chuẩn đánh giá, đọc Phần 2 (IB2400014966: máy hàn 23 kW)", () => {
  assert.deepEqual(pick(["Chương III.pdf", "Phần 2.pdf", "Chương VII.pdf", "Chương VIII.pdf", "20240119 QD 179 phe duyet HSMT XD TBA, be may phat.pdf", "20230831 Ban ve thiet keo theo 1580.pdf"]), ["Phần 2.pdf"]);
  assert.deepEqual(pick(["Chương III.pdf", "Chương VII.pdf"]), []);
});

test("đã có chữ Chương V webform (không thấy công suất): chỉ nhận tên nói yêu cầu kỹ thuật", () => {
  assert.deepEqual(pick(["Chương III.pdf", "HSYC.pdf", "Phụ lục.pdf", "Tiêu chuẩn đánh giá kỹ thuật.docx"], { hasReq: true }), []);
  assert.deepEqual(pick(["Chương III.pdf", "TCKT.pdf"], { hasReq: true }), ["TCKT.pdf"]);
  const src = fs.readFileSync(new URL("../genbid-hsmt/genbid-sync.js", import.meta.url), "utf8");
  assert.match(src, /histCfgPick\(f\.files, \{ hasReq: !!\(kc\?\.text \|\| wc\?\.text\) \}\)/);
});

test("tối đa 3 tệp; danh sách rỗng / thiếu không lỗi", () => {
  assert.equal(pick(["YCKT 1.pdf", "YCKT 2.pdf", "YCKT 3.pdf", "YCKT 4.pdf"]).length, 3);
  assert.deepEqual(P.histCfgPick([]), []);
  assert.deepEqual(P.histCfgPick(undefined), []);
});

test("trong gói nén: YCKT, Chương III, HSYC trước quyết định, bản vẽ; không bỏ tệp khi gói ≤ 6 tệp", () => {
  const z = ["a/Bản vẽ 1.pdf", "a/QĐ phê duyệt HSYC.pdf", "a/HSYC.docx", "a/Hợp đồng.docx", "a/YCKT_MPĐ.docx"];
  const r = P.histArchivePick(z, { focus: true });
  assert.deepEqual(r.slice(0, 2), ["a/YCKT_MPĐ.docx", "a/HSYC.docx"]);
  assert.deepEqual([...r].sort(), [...z].sort());
  const many = [...Array(8)].map((_, i) => `a/Bản vẽ ${i}.pdf`).concat("a/Chương III.docx");
  assert.equal(P.histArchivePick(many)[0], "a/Chương III.docx");
  assert.equal(P.histArchivePick(["a/YCKT.docx", "a/Chương V.docx".normalize("NFD")], { focus: true }).length, 1); // Chương V thật (NFD) vẫn thắng
});
