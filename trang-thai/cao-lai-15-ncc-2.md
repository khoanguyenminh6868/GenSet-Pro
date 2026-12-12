# cao-lai-15-ncc-2 — lấy bản cào lại 15 NCC (Khoa 12/12/2026: không giữ trang cũ, liệt kê chỗ lệch)
- 2026-12-12 ~21:30 UTC: XONG, DỪNG để soát. Đã áp quyết định Khoa (qua điều phối): nhận bản mới koten n106, powerzoo n169, acepow n112
  (+ test `cao-lai-ban-moi-<ncc>`); giữ cũ koten 18 trang (+ n107 để test bo-doc-4-ncc bám n108), camda, powerpack, pingchang, 31 trang.
- Đầu nhánh (đã gộp origin/main 58c24056; #1511 đã vào main, #1503/#1504/#1506 đổi base sang main), PR nháp, CI xanh (suppliers, server, web, spec-diff):
  #1500 46ef67de14c007acc1f90bb013db493a9f8913c0 · #1504 00fcfc160b322430eeccf03e58a1ef84c4f2ce22 ·
  #1503 0db9836a01bd6bb3dfbcb725e2f7c02a88b3a243 · #1506 0084a498b02af4086f4bd12ec8a8588f62289b6f · #1511 (đã merge) d56fdf7e7b078c55a513fc1f74074aa31b1c3c54.
- Kiểm cục bộ (gộp 3684b314): verify 0; test 2.824 / 2.825 / 2.827 / 2.824 pass, 0 fail; spec-diff đạt (đảo vai 0); tab-to-may-so 0 lệch; quality đạt (#1500 chỉ cảnh báo).
- Top 30 do-gop 1.001 lượt, bidhist 13:29:33Z, code main 3684b314: đổi tập #1500 2 · #1504 334 · #1503 733 · #1506 708; lượt đổi không có dòng NCC của PR 0 / 22 / 4 / 53.
- Báo cáo: `nghiem-thu/cao-lai-15-ncc-lech.md` + `.tsv` (10.483 dòng).
- CHỜ KHOA 1 câu: elitech n162 (D722 → D1105) nhận bản mới làm mục kubota-japan D722 của `V_SECOND_ENGINE` mất chỗ bám (test buoc-3-to-doc đỏ) →
  PR giữ bản cũ n162. Chọn (A) giữ / (B) bỏ D722 khỏi mục / (C) test nhận mã của chính hãng. Đề xuất (A).
- Bị chặn: `send_message` về điều phối bị từ chối (elevated_session_untrusted_device) → báo qua tệp này. Nhánh `thu-cao/*` GIỮ. Tiến trình nền: không còn.
