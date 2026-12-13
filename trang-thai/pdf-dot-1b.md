# pdf-dot-1b (PDF đợt 1b: 5 NCC đợt 1 còn lại + 8 NCC catalogue)
- 2026-12-13T01:00Z mốc 2 — DỪNG, cần phiên mới (bộ nhớ phiên tới ngưỡng 45 %). Báo cáo + bàn giao: `nghiem-thu/pdf-dot-1b.md` (+ `.tsv`).
- Tải + tách chữ xong 13 / 13 NCC: nhánh `pdf-dot-1b/tai` b1dd6bb4 (chữ ở `pdf-dot-1b/text/<id>/`), 0 lần 401 / 403 / 429 / CAPTCHA.
- 4 PR nháp (base `pdf-dot-1/kaihua`, đã gộp base 491ad50e), KHÔNG merge: #1571 sanq 254190a8 (180 tờ) · #1572 hosem 54778660 (9 + 38 chờ) · #1577 superwatt dee1ceb3 (29 + 35 chờ) · #1578 agg da6e7208 (32 + 549 chờ). CI `web` đỏ do test bộ chọn Xuất xứ của #1576 (đỏ cả trên base).
- Cả 4: kiểm chữ bằng mã riêng 0 thiếu; spec-diff 0 đổi; verify 0 lỗi; top 30 mọi dòng đổi có nguyên nhân; tờ chờ luật "model chưa có trên web / khác động cơ" liệt kê ở `.tsv`.
- Chưa làm: powerzoo (801 tờ chữ có sẵn) và đợt 2 (8 NCC). Script tạm của phiên ở /tmp (mất khi container đóng): run.sh / ins.mjs (chèn cn giữ n theo URL) / check.mjs / topcmp.mjs — phiên mới viết lại theo mô tả mục 5 báo cáo.
- Câu chờ Khoa: 4 câu cuối báo cáo (tên "（S）" sanq, luật kg/kVA, tờ tải hai lần, "EPS" của agg).
