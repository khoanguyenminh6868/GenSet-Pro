# web-dot-5 (phiên con, đợt 5 khảo sát datasheet) — cập nhật 2026-12-13T02:50Z — DỪNG, phần web đợt 5 còn lại do phiên mới
- #1561 ĐÃ GỘP (Khoa, 13/12 01:45Z): walter-yangzhou + ettes-power. Soát mục 4 (top 30) đã giải thích ở `nghiem-thu/web-dot-5.md` mục "Top 30 #1561".
- #1568 (nháp) minsun-motor + rise-power + acepow-fuan: đã sửa theo soat-1579-1586-1568, đầu nhánh `web-dot-5/hz-awt-minsun-acepow-rise` = **2cbf8411** (gộp main 31b0a2ec).
  (1) bỏ mục minsun n111 GF-P30 (bảng dưới "(0Hz)"), test doc-hz-gtl dừng ở mọi dòng "Hz" khác; (2) n109 theo bảng 60 Hz (CAPTION_WINS, Khoa 13/12); (3) bỏ 2 dòng acepow thừa.
  spec-diff ↔ main: 624 đổi chỉ freq + 2 thêm (GF-S400 60 Hz), 0 mất / 0 đảo vai; so bản trước 56 bản ghi (46 null → 60, 10 50 → null). verify / quality / tab-to-may-so / test 2.919 đạt.
  Top 30: so bản trước 4 lượt đổi (ra 4 dòng minsun n109 nay 60 Hz, vào 4 dòng lấp chỗ); ↔ main 56 lượt, mọi dòng có lý do (`nghiem-thu/web-dot-5-top30.tsv`, pr = #1568-soat-*).
- CI trên 2cbf8411: XANH hết (web, suppliers, server, spec-diff); PR gộp được (clean), vẫn nháp — chờ điều phối / Khoa.
- Đã cào chưa dùng: nhánh `thu-cao/dot5-{comappower,victory-generator,jet-power,agestar}`. Còn lại: xem `nghiem-thu/web-dot-5-ban-giao.md`.
- Câu chờ Khoa: câu 1–2 đầu báo cáo (khối chung / câu dưới bảng; điện áp ở tiêu đề cột). Câu 3 (chú thích thắng tên trang) Khoa đã duyệt 13/12.
- Bị chặn: không. send_message bị chặn theo brief: chỉ báo qua tệp.
