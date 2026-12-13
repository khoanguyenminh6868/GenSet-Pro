import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const P = require(process.argv[2] + "/bot/genbid-hsmt/sync-pure.js");
const { histCfgPick, cfgWideRank, CFG_FILE_RE, CFG_SKIP_RE } = P;
const strictOf = (n) => CFG_FILE_RE.test(n.normalize("NFC")) && !CFG_SKIP_RE.test(n.normalize("NFC"));
// [tên, mong đợi]: Y = nên đọc (yêu cầu kỹ thuật máy phát), N = không nên
const T = [
  ["Chương III. Yêu cầu kỹ thuật.pdf", "Y"], ["Chuong III - YCKT.pdf", "Y"], ["YCKT.pdf", "Y"], ["YCKT máy phát điện 500kVA.docx", "Y"],
  ["TCKT.pdf", "Y"], ["Tiêu chuẩn kỹ thuật MPĐ.pdf", "Y"], ["Phần 2 - Yêu cầu về kỹ thuật.pdf", "Y"], ["Phần 2.pdf", "Y"],
  ["HSYC máy phát điện dự phòng.pdf", "Y"], ["HSYC.docx", "Y"], ["Yêu cầu báo giá.pdf", "Y"], ["YCBG số 12.pdf", "Y"],
  ["Chương III.pdf", "Y"], ["CHUONG 3.pdf", "Y"], ["Chương III_ Yêu cầu về kỹ thuật.rar", "Y"], ["BYCBG.pdf", "Y"],
  ["Hồ sơ yêu cầu.pdf", "Y"], ["Thông số kỹ thuật MPĐ.xlsx", "Y"], ["Phụ lục danh mục hàng hóa.pdf", "?"], ["Phạm vi cung cấp.pdf", "Y"],
  // phải từ chối
  ["Chương III. Tiêu chuẩn đánh giá về kỹ thuật.pdf", "N?"], ["Chương III - Tiêu chuẩn đánh giá.pdf", "N"], ["Tiêu chuẩn đánh giá.pdf", "N"],
  ["Mẫu hợp đồng.docx", "N"], ["Dự thảo hợp đồng.pdf", "N"], ["Hợp đồng kỹ thuật.pdf", "N"], ["Quyết định phê duyệt HSYC.pdf", "N"],
  ["QĐ 123 phê duyệt kế hoạch.pdf", "N"], ["Kế hoạch lựa chọn nhà thầu.pdf", "N"], ["Báo cáo kinh tế kỹ thuật.pdf", "N"],
  ["Phần 2 - Điều kiện hợp đồng.pdf", "N"], ["Phần 2 - Quy trình thanh toán.pdf", "N"], ["Phần 2 Tổ chức thi công.pdf", "N"],
  ["Phần 2 Bảng giá.xlsx", "N"], ["TCKT - Tài chính kế toán.pdf", "N"], ["Phòng TCKT gửi.pdf", "N"], ["Công văn phòng TCKT.pdf", "N"],
  ["Tờ trình TCKT.pdf", "N"], ["Báo cáo tài chính TCKT 2024.pdf", "N"], ["Bản vẽ.pdf", "N"], ["Bản vẽ kỹ thuật thi công.pdf", "N"],
  ["Biên bản mở thầu.pdf", "N"], ["Thông báo mời thầu.pdf", "N"], ["Mẫu số 01 đơn dự thầu.docx", "N"], ["Chương IV - Biểu mẫu hợp đồng.pdf", "N"],
  ["Chương VI.pdf", "N"], ["Chương II - Bảng dữ liệu đấu thầu.pdf", "N"], ["Chương I - Chỉ dẫn nhà thầu.pdf", "N"],
  ["YCKT máy hàn.pdf", "N?"], ["YCKT máy cắt thép.pdf", "N?"], ["YCKT hàng hóa 2 - máy biến áp.pdf", "N?"], ["YCKT lô 3 điều hòa.pdf", "N?"],
  ["Yêu cầu về kỹ thuật thi công xây dựng.pdf", "N?"], ["Chỉ dẫn kỹ thuật.pdf", "N?"], ["Thiết kế kỹ thuật.pdf", "N"],
  ["Yêu cầu nhà thầu có kinh nghiệm.pdf", "N?"], ["Yêu cầu về tài chính.pdf", "N?"], ["Yêu cầu bảo hành.pdf", "N?"], ["Yêu cầu chung.pdf", "N?"],
  ["Hồ sơ năng lực.pdf", "N"], ["Hồ sơ mời thầu.pdf", "(strict?)"], ["Danh mục hàng hóa.pdf", "?"], ["Phụ lục 1.pdf", "N?"],
  ["Phu luc bieu mau.pdf", "N"], ["DKCT.pdf", "N"], ["Điều kiện cụ thể hợp đồng.pdf", "N"], ["Yêu cầu làm rõ HSMT.pdf", "N"],
  ["Văn bản yêu cầu làm rõ.pdf", "N?"], ["Văn bản yêu cầu nộp bổ sung.pdf", "N?"], ["Yêu cầu sửa đổi.pdf", "N"],
  ["Thông tin yêu cầu gói thầu.pdf", "?"], ["Chương III. Biểu mẫu.pdf", "N?"], ["Chương 3.docx", "Y?"],
  ["CHƯƠNG III - TIÊU CHUẨN ĐÁNH GIÁ VỀ KỸ THUẬT.pdf", "N?"], ["Quy cách kỹ thuật.pdf", "?"], ["Cấu hình.pdf", "?"], ["Cấu hình máy phát.pdf", "Y"],
  ["TSKT.pdf", "Y"], ["KT.pdf", "?"], ["C05.pdf", "?"], ["Chương 3_Yêu cầu KT.pdf", "Y"], ["scan_0001.pdf", "N"], ["CamScanner 12-05-2026.pdf", "N"],
  ["YCKT.zip", "Y"], ["Yeu cau ky thuat.pdf", "strict"], ["Chương V.pdf", "strict"], ["Chuong_V.pdf", "strict"], ["Chương 5.pdf", "strict"], ["E-HSMT.pdf", "strict"],
  ["Yêu cầu kỹ thuật.rar", "strict"],
  ["Phần 3 - Biểu mẫu hợp đồng.pdf", "N"], ["Phần 1 - Thủ tục đấu thầu.pdf", "N"], ["Phần 2 - Yêu cầu về phạm vi cung cấp.pdf", "Y"], ["Phần 2 - Yêu cầu về kỹ thuật.pdf", "Y"],
  ["PHAN 2.pdf", "Y?"], ["Phần II.pdf", "Y?"], ["Phần 2 - Điều kiện chung.pdf", "N"], ["Phần 2 - Biểu mẫu.pdf", "N"],
  ["Quyết định số 55 phê duyệt kết quả.pdf", "N"], ["Quyết định phê duyệt YCKT.pdf", "N"], ["Phê duyệt dự toán.pdf", "N"],
  ["Yêu cầu báo giá - Dự thảo hợp đồng.pdf", "N?"], ["Yêu cầu báo giá và mẫu hợp đồng.pdf", "N?"], ["Hồ sơ yêu cầu và hợp đồng.pdf", "N?"],
  ["HSYC + Hợp đồng.pdf", "N?"], ["Chương III-IV.pdf", "?"], ["Chương III, IV.pdf", "?"], ["Chương IV - Dự thảo HĐ.pdf", "N"],
  ["Tiêu chuẩn kỹ thuật đánh giá.pdf", "N?"], ["Yêu cầu về kỹ thuật_khối lượng.xlsx", "?"], ["Yêu cầu kỹ thuật và tiến độ.docx", "?"],
  ["Khối lượng mời thầu.xlsx", "N"], ["Dự toán.xlsx", "N"], ["Yêu cầu về năng lực nhà thầu.pdf", "N?"], ["Yêu cầu tài chính.pdf", "N?"],
];
const rows = [];
for (const [n, exp] of T) {
  const pick = histCfgPick([{ id: 1, name: n }]).length;
  const pickReq = histCfgPick([{ id: 1, name: n }], { hasReq: true }).length;
  const full = histCfgPick([{ id: 1, name: n }, { id: 2, name: "Phần 2.pdf" }, { id: 3, name: "Chương V.pdf" }]);
  rows.push([n, exp, strictOf(n) ? "STRICT" : "-", cfgWideRank(n), pick ? "đọc" : "bỏ", pickReq ? "đọc" : "bỏ"]);
}
console.log("tên\tmong\tstrict\trank\tchọn(không có CV)\tchọn(hasReq)");
for (const r of rows) console.log(r.join("\t"));
console.log("tổng tên:", T.length);
