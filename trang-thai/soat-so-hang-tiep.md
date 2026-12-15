KẾT LUẬN (UTC 2026-12-15 03:50): #1738 A ĐẠT 7839dd93e7fb277661c29ff1854649d8afe13300 | #1739 B ĐẠT 75882bbfbe6ef74f24315e5fb6bc5ab0bb7c00b7 | #1740 C ĐẠT e723e04489fbcda11c0fd9d1d4290f8fb37bed72 (chồng A, merge A trước) | #1742 E KHÔNG ĐẠT fccd02ae27acad80e06f9fc64e7c0d9b9c077e81 | #1743 D ĐẠT dcabb434c1d5d994ac52dc140c2cd64f69c29c79
- Xong soát độc lập so-hang-tiep (A, B, C, E; D không soát). Không sửa mã, không đẩy nhánh PR, không merge.
- A + C: 928 số mới tự so với chữ tờ hãng, 0 lỗi; 4 điều Khoa duyệt 15/12 đúng từng ca. B: chỉ `makers` của 5 doc Mitsubishi. 0 doc / mục / id mất.
- E KHÔNG ĐẠT: gộp điều kiện làm mất cặp mức ↔ tốc độ ở 5 mục (TAD840GEB, S12HPTA, S16RPTAA2, DP054CBK, 2206CE13TAG2), 28 số gộp nhiều giá trị cùng loại. Đề xuất sửa: chỉ gộp khi mỗi loại ≤ 1 giá trị.
- Gợi ý không đổi: 6 bản (main, A, B, C, E, chuỗi) cùng băm đầu vào Gợi ý (catalog, modelFacts, spec-norm, std-engine). Không chạy top 30 cloud.
- Gộp thử main 0d342c9f06f55ab8fba85d5629b72e1f71c26339: cả bốn PR và cả chuỗi sạch; #1738 hiện KHÔNG xung đột. Triển khai: bot chạy `extMaker` (A) trước khi đăng bản chuẩn.
- Chuỗi gộp: verify 0 lỗi, suppliers 3.551 (0 hỏng), spec-norm 254, web 70, Playwright 122, quality, tab-to-may-so 0 lệch.
- Báo cáo: `nghiem-thu/soat-so-hang-tiep.md` (+ `.tsv`). Câu hỏi: `cau-hoi/soat-so-hang-tiep.md` (C1 chặn #1742). Không bị chặn.
- D (#1743): 15.061 ô dung tích kiểm hết, 0 lỗi; chỉ coolant / oil đổi, 0 NCC mất; Gợi ý: otherOf đổi 1.953 động cơ, top 30 giữ (không đo cloud lại). Chi tiết `nghiem-thu/soat-so-hang-tiep.md` mục D.
