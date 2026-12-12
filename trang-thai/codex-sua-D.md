# codex-sua-D — 2026-12-12 (phiên tiếp nối)
- #1449, #1458, #1459, #1460 MERGED. #1451 (vận hành, R239 theo Khoa (b)) nháp.
- #1463 nháp (`claude/codex-sua-d-tan-so-50`, đầu 2478903f, đã gộp origin/main 30ac73b5), bản 2 theo `nghiem-thu/soat-1463.md`: bỏ trừ 150 điểm, máy 60 Hz xếp sau bằng khoá `late` đứng đầu mọi lần xếp của `candidates`; điểm giữ nguyên, không loại.
  - Đọc thêm "50 (Hz)", "50 ± 0,5 Hz", "(50 ± 0,2) Hz": quét 1.259 gói, đổi đúng 6 gói (null → 50). Hệ quả: 6 gói này theo luật gói 50 Hz sẵn có, máy 60 Hz bị LOẠI chứ không chỉ xếp sau.
  - `codex-d-tan-so.test.mjs` 5/5 xanh nhánh; main 3/5 đỏ ở assert. Toàn bộ suppliers/*.test.mjs của bản 2 CHƯA chạy xong trên máy (dừng theo điều phối 12/12 cho nhẹ máy): phiên soát cloud + CI chạy.
  - Chưa làm: IB2600321165 ghi "1800 vòng/phút" (ngầm 60 Hz) vẫn coi là không nêu tần số.
  - Không push thêm trong lúc soát. Chờ soát + top 30 trên cloud.
- Worktree còn: wt-d-hz (#1463), wt-d-vh (#1451). wt-d-sc xoá khi dọn (#1460 đã merge).
