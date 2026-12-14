# web-dot-6 (phiên con, đợt 6 = NCC nhỏ chỉ có trang web) — cập nhật 2026-12-14T11:40Z
- 58 NCC (62 trừ 4 đã cào lại 12/12) đã cào xong trên Actions (`thu-cao/dot6-g1..g11`, vá lịch sự chỉ ở nhánh thử); 28 NCC có dữ liệu mới, 30 không.
- PR nháp: **#1666** `web-dot-6/p1` (14 NCC nhiều ô thiếu nhất) đầu 802c76e7; **#1667** `web-dot-6/p2` (14 NCC còn lại, base = `web-dot-6/p1`) đầu sau 2d28c139.
  Cả hai: 0 bản ghi / trường mất hoặc đổi (so theo nội dung), spec-diff 0 mất, đảo vai 0, verify 0 lỗi, tab-to-may-so 0 lệch; CI xanh ở đầu trước.
- 10 ô nén / dung tích / xi lanh mâu thuẫn mọi nguồn khác và làm đổi loại ứng viên: bỏ riêng (`WEB_DOT6_DROPSPEC` catalog.js, test web-dot-6).
- ĐANG: đo lại top 30 (do-gop, bidhist 13/12 22:00Z, main 4dbfe175) cho p1 và p1+p2 sau ngoại lệ; rồi giải thích từng dòng đổi, viết báo cáo.
- Báo cáo: sẽ ở `nghiem-thu/web-dot-6.md` + `.tsv`. Câu chờ Khoa: chưa. Bị chặn: không.
