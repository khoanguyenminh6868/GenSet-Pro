# Dọn sau soát #1306 / #1308 — 02/12/2026

**KẾT LUẬN: xong cả hai việc, hai PR NHÁP (không merge). Cờ `GENBID_STD_ENGINE` vẫn TẮT; cờ tắt thì hành vi không đổi.**

- PR 1 [#1310](https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1310), nhánh `don-soat-1306` (S4, S5). CI xanh (suppliers, server) sau lần sửa thứ hai.
- PR 2 [#1311](https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1311), nhánh `test-dot-bien-1308` (M5, M7, M9). CI xanh (suppliers, server).
- Không làm S1 (Khoa để sau). Không đụng `web/catalog.js`, `suppliers/spec-standard.mjs`, `web/spec-std.js`, `bot/genbid-hsmt/`.

## Số liệu đột biến
- PR 1, bộ 19 đột biến TỰ DỰNG lại (tôi không tìm thấy script gốc của soát #1306 nên không chắc 19 đột biến giống hệt; gồm M2, M3, M12, M13, M14 tên theo báo cáo + 14 đột biến khác trên `std-engine.mjs`, `stamp-gate.mjs`, `config-bot.mjs`): **19 đỏ, 0 sống, 0 treo**. Trước PR (theo soát): 14 đỏ, 1 treo, 4 sống. Chạy lại bằng tệp `mutate.mjs` ở scratchpad của phiên (không commit).
- PR 2: M5, M7, M9 đều ĐỎ khi áp lên `web/spec-std.js` (rồi hoàn lại). Không đột biến nào tương đương thật: mỗi cái có đầu vào phân biệt (chỉ là dữ liệu hôm nay không có).
- Lỗi mã mà đột biến lộ ra: KHÔNG có. Bốn đột biến sống (M2, M12, M13, M14) là lỗ test.
- Tìm thấy thêm một đột biến sống ngoài danh sách: M9 của #1306 (đầu dấu cùng `done` nhưng `at` đổi lúc tải), đã thêm test (trùng tên M9 với đột biến của #1308, hai PR khác nhau).

## Chi tiết PR 1
- S4: `SE.withGateNote(notes, note)` ở `std-engine.mjs`; `mergeFindIntoConfig` gọi `if (stdRun) result.notes = SE.withGateNote(result.notes, stdRun.note)`. Mỗi kết quả giữ đúng MỘT câu lý do của cổng (tiền tố "Không dùng được bản chuẩn, lượt này chạy đường cũ"); lượt dùng được bản chuẩn thì gỡ câu cũ. Test chạy thật với sáu loại câu do `stdOfRun` sinh ra (`suppliers/std-don-sau-soat.test.mjs`), kèm cập nhật test dò mã ở `cover-prep.test.mjs`. Chưa chạy được `mergeFindIntoConfig` nguyên bản (cần `doc` / `post` web), nên phần "gọi đúng chỗ" vẫn là dò mã.
- S5: test M2, M12, M13, M14, M9; đồng hồ ảo của `std-engine.test.mjs`, `spec-stamp.test.mjs`, `cover-prep.test.mjs` ném lỗi khi quá 3 giờ ảo nên M3 / M11 ĐỎ thay vì treo; sửa `out.checked =await`.
- Bẫy gặp khi làm: `spec-stamp.test.mjs` dùng `now0` là epoch thật; chốt chặn phải tính từ `t - now0` (lần đầu quên, CI đỏ, đã sửa).

## Chờ Khoa quyết
Không có.
