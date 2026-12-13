# pdf-dot-1b (PDF đợt 1b: 5 NCC đợt 1 còn lại + 8 NCC catalogue)
- 2026-12-13T01:00Z mốc 2 — DỪNG, cần phiên mới (bộ nhớ phiên tới ngưỡng 45 %). Báo cáo + bàn giao: `nghiem-thu/pdf-dot-1b.md` (+ `.tsv`).
- Tải + tách chữ xong 13 / 13 NCC: nhánh `pdf-dot-1b/tai` b1dd6bb4 (chữ ở `pdf-dot-1b/text/<id>/`), 0 lần 401 / 403 / 429 / CAPTCHA.
- 2026-12-13T03:30Z: #1544 / #1546 / #1552 đã vào main → gộp origin/main (ccb0ebc2) vào cả 4 nhánh, base cả 4 = `main`, KHÔNG merge: #1571 sanq 3d3aff48 (180 tờ; gộp thêm main 22a8a642, mốc quality ghi lại) · #1572 hosem c1e1ff2e (9 + 38 chờ) · #1577 superwatt fb411d63 (29 + 35 chờ) · #1578 agg 497343e7 (32 + 549 chờ).
- #1577 / #1578 (soát ĐẠT ở dee1ceb3 / da6e7208): dữ liệu riêng y hệt — `git diff <SHA soát> HEAD` của `cn/<id>.json`, `datasheets/<id>.json`, `sources/<id>/`, `pdf-dot-1b-<ncc>.test.mjs` RỖNG. Gỡ xung đột chỉ ở `web/catalog.js` + `sheet-datasheets.mjs` (mỗi khối một bên rỗng: giữ bộ đọc pauway / voltgent của main + khối của PR). Sau gộp: verify 0 lỗi, quality --check qua, kiểm chữ 0 thiếu, test bộ đọc đợt 1 + 1b + sheet-formats + duong-kinh 0 lỗi (cả 4 nhánh).
- Cả 4: kiểm chữ bằng mã riêng 0 thiếu; spec-diff 0 đổi; verify 0 lỗi; top 30 mọi dòng đổi có nguyên nhân; tờ chờ luật "model chưa có trên web / khác động cơ" liệt kê ở `.tsv`.
- Chưa làm: powerzoo (801 tờ chữ có sẵn) và đợt 2 (8 NCC). Script tạm của phiên ở /tmp (mất khi container đóng): run.sh / ins.mjs (chèn cn giữ n theo URL) / check.mjs / topcmp.mjs — phiên mới viết lại theo mô tả mục 5 báo cáo.
- Câu chờ Khoa: 4 câu cuối báo cáo (tên "（S）" sanq, luật kg/kVA, tờ tải hai lần, "EPS" của agg).
- 2026-12-13T04:00Z: CI xanh toàn bộ + gộp sạch (base main) cả 4: #1571 3d3aff48 · #1572 c1e1ff2e · #1577 fb411d63 · #1578 497343e7. Chờ điều phối / Khoa; không merge.
