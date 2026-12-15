# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (0)
- (không có)

## Đã hỏi, chờ Khoa đáp (2)
- dien-ap-sua · C1 | không chặn | Dung sai điện áp 10 % không bắc cầu: HSMT 400 V khớp máy 440 V (lệch đúng 10 %), HSMT 380 V thì không; người soát đề nghị nhóm cố định {380, 400, 415}, {220, 230, 240}, 440 riêng. PR #1717 GIỮ cách cũ (brief: giữ 380 / 400 / 415 cùng mức, chờ Khoa C3 của g7-dien-ap). Đổi sang nhóm cố định không? | đề xuất: có, PR nhỏ riêng sau khi Khoa chốt C3; đo lại top 30.
- soat-sua-ncc-1512 · C1 | không chặn (#1693) | westinpower n1118 TP220TS (tờ 60 Hz, "DIESEL GENERATING SET 277/480V", link thư mục /50Hz/) bị bỏ khỏi #1693 làm mất cấu hình 277/480 V 60 Hz duy nhất của TP220TS (n1125 là 220/127 V, n1128 là 380/220 V); xác nhận bỏ vì link lệch chữ tờ, hay giữ n1118 thành cấu hình riêng 277/480 V? | đề xuất: bỏ như PR (chữ tờ và link tự mâu thuẫn); nếu Khoa cần máy 277/480 V thì tải lại đúng tờ.

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (0)
- (không có)
