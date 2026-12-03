# gop-main-1316 — XONG 2026-12-03T03:35Z
- PR #1316 nhánh `sua-gia-tri-sai-67`: đã `git merge origin/main` (5b5b185c: #1314, #1317, #1315), không rebase / force. Đầu nhánh mới: **b5922e5359a3d8713ad9fb9fc5006be9bf8e9725** (cha 4cab1bb6 + 5b5b185c). KHÔNG merge PR.
- Xung đột: chỉ `suppliers/CLAUDE.md` (dòng ban-chuan-hp: giữ câu sửa của PR về ricardo 36 kW + 1500 rpm; giữ nguyên dòng mới `ratings` đầu phát ban-chuan-winding của main). web/CLAUDE.md tự gộp.
- (1) Diff `origin/main...nhánh` = diff 9d54d808...4cab1bb6 từng dòng +/- (9 tệp, +157 −10), không khác biệt.
- (2) spec-value-check: main 69 sai → nhánh 53 sai; mất đúng 18 ca (15 `hinh-hoc` displacement depco, 4D35ZD tính 2 dòng n2165/n2166; ricardo 495ZD, wintpower WTYTO261, tecgen TG34YDS), thêm đúng 2 (TG41YD, TG41YDS `nham-muc` standby 33 kW / 34 kVA). 95 "chưa chuẩn" giống hệt. Tổng giá trị 340.747 → 340.742.
- (3) Test: suppliers/*.test.mjs + web/test/spec-norm: 2.532 test, 2.530 xanh, 2 skip có sẵn, 0 đỏ; web/api/test 221/221; web/test static + shim-specstd + cap-read 31/31; verify.mjs 436 bản ghi 0 lỗi, one-source 0 lỗi.
- Câu chờ Khoa: giữ nguyên 2 câu trong nghiem-thu/soat-1316.md (TG41YD/TG41YDS, luật ricardo). Không có việc bị chặn.
