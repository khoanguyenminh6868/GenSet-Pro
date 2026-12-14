# ghep-dau-phat-sua (phiên con tiếp quản #1697) — cập nhật 2026-12-14 UTC
- Xong: sửa 6 mục soát #1697 trong chính PR #1697 (nháp, không merge), nhánh fix/ghep-dau-phat-theo-dong, đầu nhánh 2105531d (đã gộp main 9e28380b).
- Mục 1 (lỗi chặn) đầu phát AI đặt qua kiểm công suất ở mức của dòng, dưới mức → gỡ + chọn lại; 2 không dung sai 0,5 (số nhỏ nhất ở điện áp HSMT); 3 cosφ dòng ≤ 0,8; 4 gap dòng không ghi công suất; 5 noteDropped theo tổ máy + động cơ; 6 altAuto tìm tờ hãng ở mức của dòng.
- Đo: 626251 DP024CAP → LSA 42.3 M7 (45), 4TNV98 → LSA 42.3 S5 (40, thay TAL 042 E 39,5), hết ghi chú giả; 603983 y main từng byte; top 30 y từng byte cả hai gói; lũy đẳng. Cờ tắt (626251): y main từng byte.
- Test: suppliers 3406 qua / 0 đỏ trên 2105531d (gồm sua-1697.test.mjs 9/9). CI trên 2105531d: server xanh, Vercel xanh, suppliers đang chạy lúc ghi.
- Báo cáo: nghiem-thu/ghep-dau-phat-2.md (mục "Sửa theo soát" ở đầu). Câu chờ Khoa: cau-hoi/ghep-dau-phat-sua.md (1 câu, không chặn).
- Bị chặn: không.
