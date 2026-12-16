# Soát `quality --check` đỏ: tank thiếu "enclosure" (C5 genmac-tiep)

**Kết luận:** dữ liệu đúng, KHÔNG có lỗi bộ đọc. CẬP NHẬT 16/12: #1799 (catalogue-tiep-2) đã ghi lại mốc trên main (tank n = 6053, 58,3 %, `--check` xanh) nên `quality --check` hết đỏ; #1810 (nháp) đã bỏ phần đổi mốc, chỉ còn tệp lý do `suppliers/quality-baseline-ly-do.md` — đóng hoặc giữ tuỳ Khoa. Không merge, không đụng #1798.

**Số liệu (so toàn bộ bản ghi `tank`, không lấy mẫu):**
- Trước #1793 (d60e529e^): n = 5.407, thiếu enclosure 2.883 = 53,3 % (mốc cũ 54,6 %, n = 5.265 đã cũ).
- origin/main 1b9a4861: n = 6.007, thiếu 3.483 = 58,0 % → 58 > 54,6 + 2 nên đỏ.
- Chênh: +600 bản ghi thêm, 0 bản ghi bớt, 0 bản ghi cũ đổi `missing`. Cả 600 là `saonon` n5001–n5008 (#1793), 100 % thiếu enclosure.
- #1794 (tide) và #1795 (senci): 0 bản ghi bồn thêm / đổi.

**Từng nhóm bản ghi mới** (nguyên danh sách ở `soat-quality-enclosure.tsv`, 600 dòng): saonon n5001 72 · n5002 114 · n5003 44 · n5004 46 · n5005 134 · n5006 42 · n5007 74 · n5008 74. Mỗi dòng bảng (300 dòng: 36+57+22+23+67+21+37+37) cho 2 bản ghi (bản ghi động cơ + bản ghi máy phát, cùng một ô bồn). Nhãn "Fuel tank capacity (L)", giá trị là số ô nguyên văn.

**Tờ có ghi vỏ cho bồn mà bộ đọc bỏ sót không?** Không. 8 / 8 bảng chỉ có MỘT cột bồn "Fuel tank capacity (L)". Kích thước và khối lượng thì tách "Open Type" / "Silent Canopy", nhưng cột bồn nằm sau và không thuộc cặp nào; 0 / 300 ô dòng có chữ silent / canopy / enclosure / sound / open. Gán bồn cho bản trần hay bản vỏ là suy diễn (luật dữ liệu: không đoán) → thiếu enclosure là đúng.

**Phương pháp:** script riêng (scratchpad, không commit) nạp `web/` của main, chạy `fromSupplier` + `normalizeRecord` trên `suppliers/cn` của d60e529e^ và của main, ghép bản ghi theo (NCC, n, bảng, dòng, model, nhãn, giá trị), đếm lệch hai chiều. `web/` và `quality.mjs` không đổi giữa hai mốc. Chưa chạy lại test CI (PR chỉ đổi JSON mốc + một tệp .md); `quality --check` sau khi ghi mốc: "không chỉ số nào xấu đi".

**Lưu ý:** ghi lại mốc làm nhích cả các khoá khác (mốc cũ chưa theo kịp các lần nạp trước), đều dưới ngưỡng: `noise` thiếu "distance" 2,4 → 4 % (n 1395 → 1514), `cyl` layout 69,7 → 71 %; `coolant`, `oil` vào mốc lần đầu. Hệ quả phụ: tank có thể đổi bản ghi trùng ở saonon (2 bản ghi / dòng) — không thuộc việc này.

**Câu cần Khoa quyết:** xem `cau-hoi/soat-quality-enclosure.md` (C1).
