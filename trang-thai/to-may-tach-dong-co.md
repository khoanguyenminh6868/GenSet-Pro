# to-may-tach-dong-co — trạng thái

- 2026-12-12 UTC: XONG cả hai việc, chờ soát / merge (không tự merge).
- PR 1 #1528 (tách theo động cơ), nhánh `claude/to-may-tach-dong-co` đầu f134c2f, base `claude/to-may-dau-cham` (#1521).
- PR 2 #1530 (thông số chuẩn động cơ / đầu phát / BĐK trong chi tiết, trường trống "Nguồn không ghi"), nhánh `claude/to-may-thong-so-bo-phan` đầu a20d3397, base nhánh #1528.
- Báo cáo: `nghiem-thu/to-may-tach-dong-co.md` (+ 3 tệp .tsv, ảnh ở `nghiem-thu/to-may-tach-dong-co/`).
- Đo: 33.712 model → 43.423 dòng; 48.996 dòng bảng trước = sau; tab-to-may-so 0 lệch; doc bộ phận không đổi; egress mở chi tiết 2,5 KB trung vị.
- Top 30 Gợi ý: CHƯA đo bằng do-gop.mjs (cloud không có bidhist / token) → điều phối đo trên máy bot nếu cần.
- Câu chờ Khoa: 5 câu ở cuối phần tóm tắt báo cáo (model 1 động cơ + dòng không mã; 170 cặp mã gần giống; ô hai mã; chữ "Nguồn không ghi"; chữ cấu hình `@-`).
- Bị chặn: không.
