# do-gop-luot-13 (phiên ĐO #1293 dung-tich-285)
- 01/12/2026 ~08:30 UTC: XONG đo gộp lượt 13. Gốc origin/main ae8f5e26; cây đo = đầu nhánh 3955d21e (đã chứa ae8f5e26).
- Kết luận: MERGE ĐƯỢC về số đo; 0 chưa giải thích (top 30 và all); 0 lượt lỗi; rowflag 0 lượt đổi.
- Top 30: 294 dòng đổi / 12 lượt (29 ra, 28 vào, 237 hạng; 26 trực tiếp + 268 hệ quả). all: 428 dòng / 120 lượt (131 đổi điểm, đều −8; 259 ra; 38 vào). dropped đổi 39 lượt.
- 6 khoá mất hẳn dung tích: đúng 6/6; 131/131 dòng −8; HP9D310D2 và WD12D255E10 0 dòng trong 996 lượt.
- Lệch kỳ vọng: 8 khoá khác (WP41D100E200, YC4A140LD20, YM6H4LD, WP4D100E201, 8M33G1000/5, WP12D317E200, WP4D118E201, CA6DF2D16D) mất 1 số dung tích sai làm 258 dòng-lượt rời all; 38 dòng vào all (4 khoá nhóm A), không dòng nào vào top 30.
- Main nay 5e5aafa2 (+#1291, #1292 chỉ thêm API cache, không đụng candidates): không đo lại.
- Báo cáo: nghiem-thu/do-gop-luot-13.md (+ -pr.tsv, -all.tsv). PR #1293 giữ nháp, không sửa, không merge.
- Chờ Khoa/điều phối: duyệt phần "lệch kỳ vọng" (8 khoá nhóm B) trước khi merge.
