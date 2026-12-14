# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (3)
- dien-ap-sua · C1 | không chặn | Dung sai điện áp 10 % không bắc cầu: HSMT 400 V khớp máy 440 V (lệch đúng 10 %), HSMT 380 V thì không; người soát đề nghị nhóm cố định {380, 400, 415}, {220, 230, 240}, 440 riêng. PR #1717 GIỮ cách cũ (brief: giữ 380 / 400 / 415 cùng mức, chờ Khoa C3 của g7-dien-ap). Đổi sang nhóm cố định không? | đề xuất: có, PR nhỏ riêng sau khi Khoa chốt C3; đo lại top 30.
- dien-ap-sua · C2 | không chặn | Gói nhiều cỡ: cỡ không có dòng điện áp của CHÍNH nó (điện áp chỉ ghi ở dòng "Máy 11 kVA: …" của cỡ khác) nay không có điện áp cần (0 điểm; 32 lượt). Trước #1717 mượn điện áp của cỡ khác (có ca sai: lượt 750 kVA nhận 6.300 V của máy 2.500 kVA). Có cho mượn khi mọi cỡ cùng số pha và cùng một mức điện áp không? | đề xuất: giữ như nay (không mượn, như luật ngưỡng gói nhiều cỡ "không mượn của cỡ khác").
- web-dot-6-lan-3 · C6 | không chặn | Sau soát lần 3 (bỏ hãng "tên trang" trái mã ở tecgen / sunkings), còn 3 bản ghi supermaly n111 (YD480D ×2, YSD490D) mang hãng "Ricardo" theo tên trang "China Generator Powered by Ricardo Engine…" trong khi mọi nguồn khác ghi mã này là Yangdong (62 / 57). Người soát đề xuất giữ (M4: Ricardo là nhãn trang ghi). Giữ, hay bỏ hãng cho cùng luật "tên trang trái mã → chưa rõ hãng" như sunkings n188 / tecgen n763? | Bỏ hãng cho cùng một luật (PR nhỏ sau, không chặn #1666 / #1667).

## Đã hỏi, chờ Khoa đáp (0)
- (không có)

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (3)
- nghiem-thu/dien-ap-sua.md
- nghiem-thu/web-dot-6-lan-4.md
- trang-thai/dien-ap-sua.md
