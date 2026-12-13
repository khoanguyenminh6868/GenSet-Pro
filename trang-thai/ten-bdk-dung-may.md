# ten-bdk-dung-may (phiên con, nhánh ten-bdk-dung-may)
- 2026-12-13 07:16 UTC: ĐẦU MÃ CUỐI b8926b66a66fdd6f44b6f4ec667d881775ed4d36, đo đang chạy. Đã đẩy lên PR #1584 (nháp; trước là d3da1ef8). Không merge, không gộp main thêm.
- Test suppliers trên b8926b66: 3.012 / 3.012 xanh (cục bộ). CI: đang chạy.
- Dự kiến đo xong: ~08:30 UTC (phần cuối ở gói 780 / 988; sau đó chạy lại 57 lượt N3 trên b8926b66).
- Số đo tạm (781 lượt, main 08968fc1 ↔ cây 5a23d08f = mã b8926b66 trừ N3): top 30 đổi thành viên 0, thứ tự 0, điểm 0 (chỉ chữ lý do BĐK);
  cấu hình ghép 1.530 → 1.530, 0 thêm / mất (động cơ y main), 339 đổi BĐK / nguồn BĐK.
- Bản 03:50 UTC trước (đầu 1dbba20b) đã bị soát KHÔNG ĐẠT (trang-thai/soat-1584.md); báo cáo nghiem-thu/ten-bdk-dung-may.md sẽ viết lại khi đo xong.

Commit từ 1dbba20b (đầu đã soát) tới b8926b66:
- dbd9c5e7 Cấu hình ghép: chọn BĐK chứng minh nhiều chức năng HSMT nhất; ghi "NCC X chào Y cho máy này (không chọn: …)"; noteDropped ghi lý do thật.
- 2d8854a1, b26d0ae1 gộp origin/main (tới 08968fc1); 22a8a642, b712e3fa, 7072e1bd, bec13f89, ea879cca, 08968fc1 là commit của main.
- d3da1ef8 suppliers/CLAUDE.md: thứ tự chọn BĐK ghép + lý do bỏ của noteDropped.
- 712e0245 ctl-offer: trang một tổ máy hai bản 50 / 60 Hz và trang sản phẩm trên bảng cả dãy = trang của đúng máy (soát #1584: koten-power 14 trang, stone-power [107]).
- c6a24d27 suppliers/CLAUDE.md cho 712e0245.
- 5a23d08f candidates: điểm BĐK (+50 / +40 / +200 / −300, lọc, thứ tự) y main trên mọi mục hồ sơ; chỉ chữ lý do theo đúng máy (quyết định 04:51Z).
- 40317e57 Test hạng IB2600603983 ghi rõ là điểm ước; CLAUDE.md: điểm ứng viên y main.
- b8926b66 Cấu hình ghép: "NCC X có dùng" / gap "có lắp cho tổ máy này không" chỉ hỏi NCC của cấu hình (soát #1584 N3; trên dữ liệu đo: 124 / 1.569 cấu hình, 57 lượt).
