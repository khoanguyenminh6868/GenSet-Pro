# g7-dien-ap — cập nhật 2026-12-14 19:47 UTC
- XONG cả hai PR NHÁP (không merge), CI xanh (suppliers, server), đã gộp main 88f5b2da.
- PR #1716 (G7 thương hiệu / câu chọn / nhãn 3 dòng), nhánh claude/g7-hang-lap-rap, đầu 415405bb38c79edde3b4f4e6510b04ec4ade0652. Mọi chữ (1.987 HSMT + 1.129 lượt lô): 8 mục / 4 gói đổi. Top 30: 1.127 / 1.129 y hệt, 2 lượt IB2500287209 đổi, 0 dòng đổi điểm. Bobig D905 (IB2300249535) vẫn không vào: Bobig không phải hãng tổ máy G7 (C1).
- PR #1717 (điện áp), nhánh claude/dien-ap-hsmt, đầu b00085eabc02eb717b916c34c0d126522f0fa649. Đo P = 2 / 5 / 9, chọn 5: 669 lượt top đổi, hạng 1 đổi 200, mọi chênh điểm đúng ±5. Bước chấm chỉ hạ check khi lệch (> 10 %), cùng mức giữ như stdChecks.
- Số top 30 đo trên gốc 9e28380b (trước khi gộp main); sau đo chỉ thêm suppliers/CLAUDE.md, sửa voltChecks (bước chấm) và gộp main. PR đụng candidates: chờ điều phối đo lại top 30 nếu cần.
- Báo cáo: nghiem-thu/g7-dien-ap.md (+ .tsv). Câu hỏi: cau-hoi/g7-dien-ap.md (C1–C4, không câu nào chặn).
- Không bị chặn; không nhắn được về điều phối (brief: chỉ báo qua tệp).
