# cao-lai-15-ncc-2 — lấy bản cào lại 15 NCC (Khoa 12/12/2026), sửa theo soát `soat-cao-lai-15-ncc.md` (điều phối 12/12, Khoa 13/12)
- 2026-12-12 ~21:40 UTC: XONG, DỪNG để soát. Nhánh đã gộp origin/main 58c24056, base main; PR nháp, CI xanh (suppliers, server, web, spec-diff):
  #1500 2784e0151e03886b5c3a47be697ef17fa4d7549c · #1504 c80c391e6fc171d79fdf74a840055410a3b21933 ·
  #1503 9006df3ed167aa5b0e5e6cf126e9cefd267e69df · #1506 69654a791e1c94c00eecce2a99e40396af3713f4 (merge lần lượt #1500 → #1504 → #1503 → #1506).
- Phần đổi: #1500 koten n106 bản mới, n108 / n145 bỏ hẳn, n107 bản mới, 2 test bo-doc-4-ncc sang n107 · #1504 elitech n162 D1105 (+ ca tường minh
  kubota-japan D722 ở test buoc-3-to-doc), giữ n1001 · #1503 acepow n112 bỏ JE493ZDB-04, 6 bản ghi CA6 n181 / n231 dropspec disp + compr + bore
  (Khoa 13/12; tiêu hao / kích thước giữ vì không phải số cột 4 xi lanh), n250 Hz 50 (act mới `setfreq`) · #1506 powerzoo n169 bản mới, genlitec 5 trang Hz theo dòng bảng.
- Kiểm cục bộ: verify 0; test 2.852 / 2.855 / 2.859 / 2.854 pass, 0 fail; spec-diff đạt; tab-to-may-so 0 lệch; quality đạt (không phải sinh lại baseline).
- Top 30 do-gop 1.001 lượt (bidhist 13:29:33Z; main 3684b314 ↔ nhánh): đổi tập 2 / 349 / 732 / 708; không có dòng NCC của PR 0 / 36 / 4 / 53.
  11 lượt soát: giải thích từng lượt ở cuối `nghiem-thu/cao-lai-15-ncc-lech.md` (cgm 12M26G2D0/S do khoá "12M26" của dòng elitech "Baudouin 12M26";
  6 lượt #1503 / #1506 do bản ghi aoke / yongcai mới cho bản chuẩn số dung tích / xi lanh; 4 lượt #1504 lần đo này không đổi, chưa đo trực tiếp).
- Câu chờ Khoa (đề xuất): (1) elitech "Baudouin 12M26" (tên họ thành mã động cơ, hút fact tờ họ Baudouin): bỏ bản ghi đó ở PR dữ liệu sau;
  (2) aoke 6135AD-3 ghi 4 L (6 × 105 × 124 = 6,44 L), C7.1 ghi 6 L: thuộc 147 dòng hình học, đang để nguyên — nên dropspec như CA6?
- Không làm: ettes EC-150N5, elitech EPS125IZA-3S; 3 URL hai n (elitech n3001 + n174, powerzoo n2002 + n398, genlitec n2002 + n552). Nhánh thu-cao/* GIỮ.
- Bị chặn: send_message về điều phối bị từ chối (elevated_session_untrusted_device) → báo qua tệp này. Tiến trình nền: không còn.
