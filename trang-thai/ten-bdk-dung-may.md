# ten-bdk-dung-may (phiên con, nhánh ten-bdk-dung-may)
- 2026-12-13 08:40 UTC: ĐẦU CUỐI, chờ soát — b8926b66a66fdd6f44b6f4ec667d881775ed4d36. XONG, chờ soát số đo. PR #1584 nháp, không merge, không đẩy thêm lên nhánh mã.
- 08:49 UTC: trên GitHub có commit gộp main 32a9116e (cha b8926b66 + main 5cd9aef1, tài khoản chủ repo qua GitHub, không phải phiên này) → đầu PR nay là 32a9116e;
  mã của PR không đổi so với b8926b66. Số đo trên đây là của b8926b66 ↔ main 08968fc1.
- CI b8926b66: suppliers, web, server xanh. Test suppliers cục bộ 3.012 / 3.012 xanh.
- Số đo (main 08968fc1 ↔ nhánh, 988 gói / 1.126 lượt, 0 lỗi; không gọi API tốn tiền, không ghi web):
  - Top 30: đổi thành viên 0, thứ tự 0, điểm 0. Chỉ chữ lý do BĐK đổi (1.107 lượt / 25.664 dòng).
  - Cấu hình ghép: 2.408 → 2.408, 0 thêm / mất (động cơ y main); 605 đổi BĐK / nguồn, mọi dòng có lý do: 297 bộ cũ không cho máy này → tờ hãng, 174 + 26 bỏ askBy,
    41 cùng model chữ NCC không cho máy này, 36 tờ hãng chứng minh nhiều hơn, 19 → NCC khác chào đúng máy, 7 bộ chào đúng máy nhưng kém, 5 khác.
  - N3 trên b8926b66: 154 gói / 592 cấu hình y hệt cấu trúc, 274 chỉ đổi chữ; hỏi NCC ngoài cấu hình 272 → 0.
  - 22 Gợi ý đã lưu: 0 đổi hạng, 0 lỗi.
  - IB2600603983: 6M31G825/5 + LSA 49.3 M8 + DSE7320 MKII (tờ hãng); hạng thật 3 (rộng 2.130 > 2.000 mm), test chỉ khoá thứ tự theo điểm ước; không chỉnh luật ép hạng 1.
- Báo cáo: nghiem-thu/ten-bdk-dung-may.md (+ -ghep.tsv, -offer.tsv, -luu.tsv; bỏ -top30.tsv).
- Chờ Khoa: Q1 hạng 3 IB2600603983 (đề xuất giữ luật), Q2 danh sách lựa chọn trên trang riêng (đề xuất theo soát: câu chung khi ≥ 2 bộ, chưa làm), Q3 điểm "có dùng" (nay y main).
- Phê duyệt luật thứ tự BĐK ghép + "đẩy một đầu cuối" + "không đổi điểm ứng viên": tin của điều phối (13/12, 07:35 VN / 04:40Z / 04:51Z / 07:14Z), không phải Khoa trực tiếp.
- Bị chặn: không.

Commit từ 1dbba20b (đầu đã soát) tới b8926b66:
- dbd9c5e7 Cấu hình ghép: chọn BĐK chứng minh nhiều chức năng HSMT nhất; ghi "NCC X chào Y cho máy này (không chọn: …)"; noteDropped ghi lý do thật.
- 2d8854a1, b26d0ae1 gộp origin/main (tới 08968fc1); 22a8a642, b712e3fa, 7072e1bd, bec13f89, ea879cca, 08968fc1 là commit của main.
- d3da1ef8 suppliers/CLAUDE.md: thứ tự chọn BĐK ghép + lý do bỏ của noteDropped.
- 712e0245 ctl-offer: trang một tổ máy hai bản 50 / 60 Hz và trang sản phẩm = trang của đúng máy (soát #1584: koten-power, stone-power [107]; rà mọi NCC, 69 cặp).
- c6a24d27 suppliers/CLAUDE.md cho 712e0245.
- 5a23d08f candidates: điểm BĐK (+50 / +40 / +200 / −300, lọc, thứ tự) y main trên mọi mục hồ sơ; chỉ chữ lý do theo đúng máy.
- 40317e57 Test hạng IB2600603983 ghi rõ là điểm ước; CLAUDE.md: điểm ứng viên y main.
- b8926b66 Cấu hình ghép: "NCC X có dùng" / gap "có lắp cho tổ máy này không" chỉ hỏi NCC của cấu hình (soát #1584 N3).
