# trung-ma-b1 (PR #1274, nhánh trung-ma-30-11) — 2026-12-01 UTC, XONG, chờ đo top 30 trên cloud
- Nguyên nhân: B1 chỉ đổi `model` của bản ghi ĐẦU PHÁT; config-bot tra đầu phát qua `other` của bản ghi ĐỘNG CƠ (`altOf`). energy-gruppi n2008–n2011 (tờ dọc, `labelAltLines`) giữ ô thô "ECO40-2S/4 C" ở `other` → altOf null (−40). endress không đổi: bản ghi động cơ endress không mang `other`.
- Sửa (catalog, một nơi): `splitEngineCells` đổi `other` của bản ghi động cơ qua CÙNG `ALT_CELL_LIST`, CHỈ 6 ô B1 (`ALT_OTHER_CELLS`). Không sửa ở `altOf` (config-bot): phải xuất danh sách ra ngoài catalog, web / bản chuẩn vẫn thấy ô thô.
- Theo điều phối 01/12: jinlongteng n101 "UCI274C(80KW)" để y như main (không nối, chờ Khoa quyết; ghi trong mã + test).
- altOf mọi dòng động cơ (12.623) main ↔ nhánh: chỉ 4 dòng energy-gruppi khác (về khoá gộp, vẫn nối); 0 mất / 0 thêm nối. candidates mẫu energy-gruppi: PR cũ 229/218/193/165/205 → nhánh 269/258/233/205/245 = main.
- Đã gộp origin/main (ebbb6274: #1278, #1271, #1279) + origin/googol-7-o (#1280); xung đột gia-tri-sai.test giải: googol 0 `weight`, 0 cờ.
- Bản ghi đổi main ↔ nhánh (fromSupplier + gensetsOf): 33 = 10 đầu phát đổi model, 1 genlitec n1016 bỏ compr, 18 tổ máy googol mất weight, 4 `other` energy-gruppi. build(): mất 6 khoá đầu phát cũ (gộp), 0 khoá khác mất.
- verify 0 lỗi; node --test suppliers 2.076/2.076, web/test 220/220. Đầu nhánh ff2c4b2f. PR vẫn nháp, không merge.
