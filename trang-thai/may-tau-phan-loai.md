# may-tau-phan-loai (phiên con) — 2026-12-15T15:05Z
- Xong: phân loại "tàu" (marine[] 184 mục / 40 NCC, theo chữ nguồn), lấy lại 12 trang tàu đã bỏ (#1730, #1764, #1666, #1667), luật Gợi ý Khoa đáp (dòng tàu chỉ là ứng viên khi HSMT ghi rõ tàu: marineOff / marineOfHsmt, 16 / 990 gói), ô lọc Loại + khối lọc Tổ máy 2 dòng.
- PR A #1779 nháp, đầu nhánh dd3dfe55 (gộp main 5bd5f4ae); CI 0ee16c85 xanh hết, dd3dfe55 suppliers đang chạy. PR B #1780 nháp (base nhánh A), đầu 4e052bf5, CI xanh (web, khong-cat-chu, to-may-loc mới).
- So trước / sau: danh mục +350 bản ghi, 0 mất; bản chuẩn 0 giá trị mất. Top 30 (main b06ac47c ↔ 0ee16c85): 145 lượt đổi, 315 dòng tàu ra, 308 dòng bờ vào, 9 dòng bờ ra (vẫn trong ứng viên), 16 gói tàu không đổi.
- Chưa đo lại top 30 sau khi nhánh gộp #1770 / #1720 của main.
- Báo cáo: nghiem-thu/may-tau-phan-loai.md + .tsv + thư mục may-tau-phan-loai/ (ảnh trước / sau, TSV).
- Câu chờ Khoa: cau-hoi/may-tau-phan-loai.md (C1 tên trường `application` chặn merge #1779; C3–C7 không chặn).
- Bị chặn: không. Container hết RAM một lần (do-gop + test + Playwright cùng lúc), đã chạy lại.
