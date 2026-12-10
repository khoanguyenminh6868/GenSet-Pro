# codex-sua-D — 2026-12-10 (phiên tiếp nối)
- #1449, #1458, #1459 MERGED (#1459: R230 theo Khoa 10/12). #1451 (vận hành, R239 theo Khoa (b)) nháp.
- #1460 nháp (`claude/codex-sua-d-so-cau`, đầu c709a6cb): R229, R232, R236. Đã sửa R236 theo soát (nguồn đồng ý một bore / một số xi lanh khác dòng vẫn tính dung tích; test ca 1004G). Chờ điều phối soát nhẹ + đo top 30 trên cloud.
- #1463 nháp MỚI (`claude/codex-sua-d-tan-so-50`, từ origin/main ab1b667d): HSMT không nêu tần số → máy 60 Hz (tần số của chính dòng) trừ 150 điểm, không loại (Khoa 10/12). Test `codex-d-tan-so.test.mjs` đỏ main / xanh nhánh. Nhờ điều phối đo top 30 cloud (ca IB2200094981, IB2300067107, IB2400116021).
- Worktree còn: wt-d-sc (#1460), wt-d-hz (#1463), wt-d-vh (#1451). wt-d-xx sẽ xoá (#1459 đã merge).
