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
- Cập nhật cùng ngày: #1799 (catalogue-tiep-2) đã ghi lại mốc trên main (tank n = 6053, thiếu enclosure 58,3 %, `--check` xanh), nên PR
  này không đổi `quality-baseline.json` nữa, chỉ giữ lý do này để ai hỏi vì sao tank nhảy 54,6 → 58 % thì có câu trả lời.
- Chi tiết từng bản ghi: `nghiem-thu/soat-quality-enclosure.md` + `.tsv` trên nhánh `dieu-phoi`.
- Ghi lại mốc cũng làm nhích các khoá khác (do mốc cũ chưa theo kịp các lần nạp trước): `noise` thiếu "distance" 2,4 → 4 % (n 1395 → 1514),
  `cyl` layout 69,7 → 71 %; khoá `coolant`, `oil` vào mốc lần đầu. Đều dưới ngưỡng nên `--check` chưa báo; ghi để biết.
