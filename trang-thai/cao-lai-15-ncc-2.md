# cao-lai-15-ncc-2 — lấy bản cào lại 15 NCC (Khoa 12/12/2026: không giữ trang cũ, liệt kê chỗ lệch)
- 2026-12-12 ~18:00 UTC: XONG. 12 NCC lấy bản cào mới (giữ số n theo URL); camda cào lại `--force` trên Actions (run 48978289200, nhánh thử
  `thu-cao/15ncc-camda`, 0 × 401/403/429) chỉ để so, PR giữ camda cũ. Mọi nhánh đã gộp origin/main daf090a0; PR nháp, không merge.
- Đầu nhánh: #1511 e4bf4e85 · #1500 e8984094 · #1504 9c96468a · #1503 a3b0c83e · #1506 65f45861. Kiểm cục bộ mỗi PR: verify 0, test 0 fail,
  spec-diff đạt (đảo vai 0), tab-to-may-so 0 lệch; #1503/#1504/#1506 ghi lại quality-baseline (sửa catalog.js). Top 30 đổi tập 8/334/733/709.
- Báo cáo: `nghiem-thu/cao-lai-15-ncc-lech.md` + `.tsv` (10.475 dòng). Web đổi thật ít (ettes n105, elitech n162, powerzoo n169, koten n106);
  koten 19 trang + camda bộ đọc mất Hz → giữ cũ; powerpack / pingchang lượt mới không có dữ liệu → giữ cũ. AOKE-H55 / ZCDL-H55 đã vào + test.
- Chờ Khoa (đề xuất trong báo cáo): (1) nhận bản mới 8 chỗ web đổi đang giữ cũ; (2) giữ koten / camda cũ tới khi sửa bộ đọc; (3) powerpack /
  pingchang / 31 trang không ra bảng: giữ cũ, việc riêng; (4) bỏ bản cũ acepow n112 APN-25 (số của máy khác).
- Bị chặn: không. Nhánh thử `thu-cao/15ncc-g1..g4`, `thu-cao/15ncc-camda` cần xoá tay. Tiến trình nền: không còn (trừ CI GitHub).
