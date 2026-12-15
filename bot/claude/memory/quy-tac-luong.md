---
name: quy-tac-luong
description: "Quyết định của Khoa cho từng luồng GenBid (Sync, chuỗi tự động, specs, phân tích, nhà thầu, NCC trên web) và vì sao Thảo Nguyên từng bị loại kỹ thuật"
metadata:
  node_type: memory
  type: project
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-07T13:11:28.507Z
---

Chỉ ghi quyết định của Khoa và hiểu biết nghiệp vụ. Bẫy code ở `web/CLAUDE.md`, `suppliers/CLAUDE.md`; việc dở ở sổ điều phối. Luật chấm Gợi ý cấu hình: [[config-suggest]].

- **Sync:** 10:10, 14:10, 18:10 giờ VN, thứ Hai–thứ Sáu; thứ Bảy, Chủ nhật KHÔNG Sync theo lịch, cả máy Windows lẫn sandbox (Khoa 18/11/2026). Mọi máy Windows tắt thì Vercel Cron đánh thức sandbox ([[vercel-sandbox]]). Chỉ tìm gói "máy phát điện" chưa đóng. Sync KHÔNG cào lịch sử, KHÔNG chạy specs (`genbid-sync.js history` / `history-config` / `specs` chạy tay). Sync theo lịch lỗi thì không tính xong mốc: tự thử lại, lưu ảnh trang lỗi, nhật ký, banner "Sync lỗi" (Khoa 24/11).
- **Chuỗi tự động sau Sync:** gói MỚI → tải tệp → Phân tích → Gợi ý cấu hình → Giá gợi ý. Bấm Phân tích tay giữa chừng thì chuỗi dừng. Gói dịch vụ (bảo dưỡng, sửa chữa, thuê, di dời, vật tư…) mà không mua máy: KHÔNG tự Phân tích (Khoa 07/12/2026, trước đó 12/11 chỉ bỏ Gợi ý cấu hình); vẫn hiện trong danh sách, bấm Phân tích tay được. Gói ghi "không bao gồm … máy phát điện" và máy phát của nhà máy điện ("tổ máy phát điện số 2") không phải gói máy phát (07/12).
- **Gói lịch sử và gói hiện tại là MỘT khái niệm** (web gộp theo key; bot vẫn 3 nơi lưu).
- **Nhà thầu gói Đã đóng** (04/11): lấy biên bản mở thầu / kết quả cho mọi gói Đã đóng và Bỏ qua, trừ Đã hủy, Không trúng, dự án. Thấy công ty mình ([[company-thao-nguyen]]) thì gói tự sang Đã nộp / Trúng / Không trúng.
- **Chủ đầu tư** (Khoa 12/12, quyết định cuối): KHÔNG có lượt hằng tháng. Sync hằng ngày lấy luôn: mã chủ đầu tư, chữ yêu cầu từ Chương V vừa đọc, và ghi `bidhist` cho gói vừa có kết quả (đổi một phần quyết định 03/11). Không gọi AI để bù. Thông tin đơn vị lấy một lần rồi chỉ chủ đầu tư mới; chủ đầu tư cá nhân KHÔNG lưu; màn được hiện link muasamcong.
- **specs** (03–04/11): có Chương V webform đủ nội dung → không OCR tệp scan; có tệp Chương V / YCKT riêng → không tải E-HSMT cả bộ; tệp trùng MD5 đọc 1 bản; không có tài liệu kỹ thuật → bảng "Danh mục hàng hóa". Không giới hạn dung lượng / số trang. Không nhận ra tệp YCKT riêng thì tải tối đa 4 tệp không phải quyết định phê duyệt (Khoa xác nhận 17/11). Dừng gọn: tạo `genbid-work\specs-stop`.
- **Phân tích:** không cảnh báo thủ tục ([[phan-tich-bo-canh-bao]]); có mục Điều khoản hợp đồng (phạt, tạm ứng, thanh toán, bảo đảm). Đối chiếu HSDT tự kiểm chéo, phát hiện có bằng chứng tính vào điểm và kết luận (12/11). HSDT chỉ lưu ở máy bot `Downloads\GenBid-HSDT\`, không lên git.
- **Ngưỡng độ ồn / tiêu hao trong Phân tích** (Khoa 13/11): bảng `NORM_BANDS` ở `sync-pure.js` theo dải kVA (bình quân + tốt nhất). HSMT chặt hơn mức bình quân → điểm Quan trọng, kể cả khi còn trong mức tốt nhất ("nên để thành Quan Trọng chữ không phải Thông Tin"); lỏng hơn → im. Phân tích cũ phải bấm Phân tích lại.
- **Chữ HSMT trên nhánh `dieu-phoi`** (Khoa 22/11 "Giữ nguyên", đừng hỏi lại): không gỡ, không .gitignore, không viết lại lịch sử. Tệp soát MỚI có trích chữ HSMT ghi ở `genbid-work\doc-cache\` hoặc scratchpad, không trong `dieu-phoi\`.
- **NCC trên web:** yêu thích (☆, chung cả nhóm; dropdown Báo giá chỉ hiện NCC yêu thích); Loại trừ (mọi bot bỏ qua). Nhật ký hoạt động chỉ giữ 1 ngày.
- **Egress Supabase:** PR liên quan phải qua nghiệm thu của điều phối. Khoa bảo bỏ (12/11): lọc realtime `hsmttext`, chờ số Usage để lên Pro.

**Vì sao Thảo Nguyên bị loại kỹ thuật** (19 gói, báo cáo ở `C:\Projects\GenSet Pro\genbid-test\bcdg\`): xuất xứ chỉ là lý do ở 1 gói. Còn lại: lỗi soạn hồ sơ (nộp nhầm tệp gói khác, mã hàng lệch catalogue, không trả lời làm rõ, cam kết 48h thay vì 24h); thiếu catalogue / xác nhận hãng / test report / BPTC; linh kiện trượt một chỉ tiêu (BĐK Smartgen HGM6120 thiếu bảo vệ ngắn mạch, hiệu suất đầu phát, tiêu hao 50 % tải, khí thải). Các chỉ tiêu này thành cảnh báo trên cấu hình hạng 1–3.

Liên quan [[bidprice-suggest]], [[supplier-db]], [[bot-ops]].
- **Màn Thông số động cơ (Khoa 14/12/2026, #1704):** số của hãng in đậm (chỉ khi là động cơ của CHÍNH nhà cung cấp đó), không có thì ghi "Không có thông tin chính thức từ hãng", số NCC gập trong "Số liệu từ Nhà Cung Cấp"; tab Tổ máy làm cùng cách. Đơn vị công suất hiện ĐÚNG như nguồn ghi (kW / kWm / HP), không quy đổi, không ghi chú nghi ngờ. Ô lọc theo số hãng khi có.
