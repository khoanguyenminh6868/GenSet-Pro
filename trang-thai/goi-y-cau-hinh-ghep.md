# goi-y-cau-hinh-ghep (phiên con cloud; PR 1 #1362, PR 2 #1372 đã merge, nay PR 3)
- 2026-12-08 19:32Z: PR 3 #1381 ĐÃ MERGE (Khoa; CI xanh: suppliers, server). Nhánh `claude/goi-y-8-cau-hinh-pr3`, đầu 0bed4b97 (từ main 8f1652dd). Đã thôi theo dõi PR.
- Gồm (sau cờ GENBID_COMPOSED): bỏ bản sao BĐK (BĐK ghép: NCC động cơ → NCC khác của lượt → tờ hãng); "BĐK thấp nhất đủ" → ghi chú `offerNote` + `lowCtl`; makerAltFix giữ đầu phát NCC chào + check "không đạt theo tờ hãng", bản sửa là cấu hình ghép (`fixFirst` ở prep); S1 (AMF trước "chỉ tự khởi động", rồi pick); S2 (`wholeSupplier` đủ 3 model).
- Cờ tắt ↔ main: check + rankConfigs 24/24 giống byte; prep 25/25 (540 tệp); top 30 995 lượt giống byte.
- Cờ bật ↔ PR 2: 9/24 lượt giống, 15 đổi (bảng ở báo cáo mục 2); NCC trọn bộ 68 → 49 (19 ca S2); prep ghép 77 → 77, BĐK tờ hãng 8 → 0. Lũy đẳng: 19/21 gói 0 khác, 601812 main 107 → 0, 603983 / 612866 lỗi có sẵn.
- Test 2.483 qua / 0 lỗi / 2 bỏ qua. Báo cáo: nghiem-thu/goi-y-cau-hinh-ghep-pr3.md; script chk-on2.mjs.
- Câu cho điều phối: (1) BĐK NCC chào bậc cao hơn đứng trước bộ tờ hãng bậc thấp (601829-80: DSE7320 genmac thay DSE4520 MKII) — đề xuất giữ; (2) dòng không ghi đầu phát → cấu hình NCC để trống đầu phát — đề xuất giữ.
- Chưa làm: S3, S4 (hiếm), S6 → PR 4. PR 4 (web) chờ điều phối giao.
- Bị chặn: không.
