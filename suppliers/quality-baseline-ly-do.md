# Lý do ghi lại `quality-baseline.json`

Mỗi lần `node suppliers/quality.mjs --write-baseline` thêm một mục ở ĐẦU danh sách (mới nhất trên cùng).

## 16/12/2026 — bồn dầu saonon n5001–n5008 (#1793)

- `quality --check` đỏ ở khoá `tank`: thiếu "enclosure" 58 % > mốc 54,6 % + 2. Mốc cũ (n = 5265) đã cũ so với dữ liệu trước #1793
  (n = 5407, 53,3 %); #1793 thêm đúng 600 bản ghi bồn, cả 600 thiếu "enclosure" → 58,0 % (n = 6007).
- 600 bản ghi = 300 dòng × 2 (bản ghi động cơ + bản ghi máy phát của cùng dòng, cùng một ô bồn), toàn bộ từ `saonon.json` n5001–n5008.
  #1794 (tide) và #1795 (senci) không thêm bản ghi bồn nào; không bản ghi bồn cũ nào đổi kết quả.
- Nguyên nhân là dữ liệu đúng: tờ saonon chỉ có MỘT cột "Fuel tank capacity (L)", không có chữ vỏ / enclosure nào ở tên cột, ô hay tiêu
  đề; các cột kích thước / khối lượng thì tách "Open Type" và "Silent Canopy" nhưng cột bồn không nằm trong cặp nào. Không suy
  bồn thuộc bản trần hay bản có vỏ (luật dữ liệu: không đoán). Không phải lỗi bộ đọc.
- Cập nhật cùng ngày: #1799 (catalogue-tiep-2) đã ghi lại mốc trên main trước (tank n = 6053, thiếu enclosure 58,3 %, `--check` xanh), nên
  mốc của PR này chỉ còn là lần ghi lại thứ hai (xem dưới). Các số 6007 / 58,0 % ở trên là cây lúc soát (main 1b9a4861).
- Ghi lại lần hai (Khoa duyệt 16/12/2026, cây = main 61246896 sau #1799 / #1800 / #1802 / #1804): khoá `tank` KHÔNG đổi so với mốc #1799
  (n 6053, thiếu enclosure 58,3 %). Mốc nhích ở 13 chỗ, đều từ dữ liệu nạp thêm (n tăng), đều nhỏ hơn ngưỡng:
  xấu đi `dims` order 51,1 → 51,2, `weight` basis 80,3 → 80,5; tốt lên `fuel` load 50,3 → 50, unit 4,7 → 4,6, `dims` enclosure 75,4 → 74,8,
  unit 23,2 → 23, `weight` enclosure 72,9 → 72,3, `cyl` layout 70,9 → 70,7, `oil` value 2,7 → 2,6, unit 15 → 14,8, công suất tổ máy
  rating 12,7 → 12,6, freq 55,9 → 55,7. Mâu thuẫn hằng số (mốc `before` / `strict` / `loose`): `disp` strict 163 → 164 (loose 161 → 163),
  `cyl` before 101 → 105 (strict 11 không đổi). Lý do: thêm bản ghi của tờ hãng #1802 (35 tờ động cơ lô 5 / 6) và các lần đọc lại saonon
  #1799 / #1800; không đổi bộ đọc (`web/` không đổi trong khoảng này).
- Chi tiết từng bản ghi: `nghiem-thu/soat-quality-enclosure.md` + `.tsv` trên nhánh `dieu-phoi`.
- Lần ghi đầu (từ mốc cũ trước #1793) làm nhích các khoá khác (do mốc cũ chưa theo kịp các lần nạp trước): `noise` thiếu "distance" 2,4 → 4 % (n 1395 → 1514),
  `cyl` layout 69,7 → 71 %; khoá `coolant`, `oil` vào mốc lần đầu. Đều dưới ngưỡng nên `--check` chưa báo; ghi để biết.
