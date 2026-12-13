# doc-nen-xuat-xu (phiên con) — cập nhật 2026-12-13 UTC
- XONG cả 4 mục: đọc sót 40/40 gói đúng số + dấu (12 gói vẫn trống); 13 dòng / 11 gói hết "tham khảo" oan; comprFit: số nguồn VIẾT nguyên vắt ngưỡng thập phân → chưa rõ ("17.0" vẫn không thoả); reqGroupOf: G7/ASIA, ASEAN, nước liệt kê, "hoặc tương đương" (IB2600594596 cỡ 400 KOHLER D440 xuất xứ → đạt).
- PR #1639 (NHÁP), nhánh `claude/doc-nen-xuat-xu`, base `claude/ti-so-nen-goi-y` (#1627 chưa vào main, CHƯA gộp main), đầu nhánh d282fffdb405e0cd48826e0e73ee92ed6b5453d5; CI xanh (web, suppliers, server). Không đụng rankConfigsOf.
- Kiểm: suppliers 3.056 + mới / 0 lỗi, web 322/322, verify 0 lỗi; 318 gói tỉ số nén (51 đổi), 1.121 gói xuất xứ (229 dòng / 124 gói đổi, đều mở rộng), top 30 1.129 lượt (44 đổi, mọi dòng có lý do), configmatch 93 cấu hình (1 check đổi).
- Báo cáo: nghiem-thu/doc-nen-xuat-xu.md (+ .tsv).
- Chờ Khoa: 3 câu (giữ "đạt dưới ngưỡng" 187 số / 19 lượt theo luật 20/11; "G7 hoặc tương đương" = cần xác nhận; bản chuẩn đọc theo số) — đề xuất giữ cả ba.
- GỘP MAIN (13/12): #1627 + #1634 đã vào main → base #1639 đổi về `main`; gộp origin/main 0d72ecc5, SHA CUỐI adb8e6d88ca48a0643c19474f1afa6935c2cc7d3 (CI xanh: web, suppliers, server). Xung đột chỉ do squash #1627 + dòng CLAUDE.md cạnh dòng của #1634 (giữ cả hai); rankConfigsOf / dropNotMet giữ y main. Phần riêng KHÔNG đổi so với d282fffd (diff 0a980e32..d282fffd và main..adb8e6d8 giống từng dòng ở cả 5 tệp). Test lại: suppliers 3.156 / 0 lỗi, web 322/322, verify 0 lỗi.
- Việc sau: sau merge đăng lại bản chuẩn (đổi web/spec-std.js). Bị chặn: không.
