# yeu-cau-khac-model — 2026-12-13 15:3x UTC
- XONG (sửa sau soát #1651): PR nháp #1651, nhánh `claude/yeu-cau-khac-model-dau-phat`, SHA cuối `83bf7c10` (gộp `origin/main` `e612db65`, có #1637 / #1639 / #1641), CI xanh (suppliers, server), mergeable clean. Không merge.
- Lỗi soát đã sửa (commit `5cfa2913`): cấu hình dùng đúng model "Yêu cầu khác" nêu → check `alt_model` của HSMT ở MỤC KHÁC (model khác) thành chưa rõ "theo Yêu cầu khác" (`altUser`); check của chính người dùng không đụng. Lượt sau người dùng bỏ "Yêu cầu khác" → luật HSMT (chưa rõ + NCC chứng minh tương đương); người dùng đổi sang model khác → not_met.
- Test mới qua `rankConfigs` với hai mục khác nhau (HSMT "TAL-A44-J", người dùng "UCI274"): UCI274 được giữ, TAL-A44-J và UC274F bị bỏ; lũy đẳng qua hai lượt; bỏ / đổi "Yêu cầu khác". `yeu-cau-khac-model.test.mjs` 6 ca.
- Gộp main: xung đột chữ ở `suppliers/CLAUDE.md` (giữ cả dòng doc-nen-xuat-xu của main lẫn dòng "Ba ca" của nhánh).
- Trên cây gộp: suppliers 3.208 qua / 0 đỏ / 2 bỏ qua; verify 0 lỗi. Chấm lại 22 lượt: main `e612db65` ↔ PR giống từng byte (55 giữ / 38 bỏ), 0 đổi.
- Trước đó `fb73be6e`: luật "Yêu cầu khác" không đạt + L2 tên BĐK giữ chỗ (`nghiem-thu/yeu-cau-khac-model.md`). Không có câu chờ Khoa.
