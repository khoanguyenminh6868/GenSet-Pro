# trung-ma-b1 (PR #1274, nhánh trung-ma-30-11) — 2026-12-01 UTC, XONG, chờ đo top 30 trên cloud
- Nguyên nhân: B1 chỉ đổi `model` của bản ghi ĐẦU PHÁT; config-bot tra đầu phát qua `other` của bản ghi ĐỘNG CƠ (`altOf`). energy-gruppi n2008–n2011 (tờ dọc, `labelAltLines`) giữ ô thô "ECO40-2S/4 C" ở `other` → khoá "ECO402S/4C" không còn → altOf null (−40). endress không đổi vì bản ghi động cơ endress không mang `other` (bản ghi đầu phát của nó nằm riêng).
- Sửa (catalog, một nơi): `splitEngineCells` đổi `other` của bản ghi động cơ qua CÙNG `ALT_CELL_LIST` (chỉ mục một mã, khớp `keyOf`). Đã cân nhắc sửa ở `altOf` (config-bot): bỏ vì phải xuất danh sách ra ngoài catalog và web / bản chuẩn vẫn thấy ô thô.
- Kèm: jinlongteng n101 4 dòng "UCI274C(80KW)" (mục có từ 24/11/2026, cùng lỗi) nay nối UCI274C-80KW: +43 điểm ở cỡ 100 kVA (139 → 182). Cần điều phối xác nhận chấp nhận.
- altOf mọi dòng động cơ (12.622) main ↔ nhánh: 0 mất nối; energy-gruppi 4 về khoá gộp, jinlongteng 4 thêm nối. candidates mẫu: energy-gruppi PR cũ 229/218/193/165/205 → nhánh 269/258/233/205/245 = main.
- Đã gộp origin/main (ebbb6274: #1278, #1271, #1279) + origin/googol-7-o (#1280); xung đột gia-tri-sai.test giải: googol 0 `weight`, 0 cờ.
- Bản ghi đổi main ↔ nhánh (fromSupplier + gensetsOf): 37 = 10 đầu phát đổi model, 1 genlitec n1016 bỏ compr, 18 tổ máy googol mất weight, 8 `other` động cơ (energy-gruppi 4, jinlongteng 4). build(): mất 6 khoá đầu phát cũ (gộp), 0 khoá khác mất.
- verify 0 lỗi; test liên quan 70/70. Đầu nhánh 99b0e9f1. PR vẫn nháp, không merge.
