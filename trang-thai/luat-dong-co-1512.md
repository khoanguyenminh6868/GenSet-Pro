# luat-dong-co-1512 — 2026-12-15 UTC (sửa sau soát #1774)
- PR nháp #1774, nhánh `claude/luat-dong-co-1512`, đầu `57303bbb` (gộp main `683bcf2b`). Không merge.
- Sửa theo soát: `sourceTextInfo` quét chữ `sources/` trước khi chấm "không nguồn → không đạt" (bắt 7 / 7 ca bỏ sót); nguồn số cực đúng fact.
- Đo lại 25 lượt lưu (main 683bcf2b ↔ 57303bbb): not_met mới nén 8 / điều tốc 6 / xi lanh 2 / tốc độ 0; cấu hình 62 → 55; về 0: 3 → 3;
  7 cấu hình bị bỏ đều trong danh sách "ĐÚNG" của soát; 4 ca bỏ oan nay giữ chưa rõ + tệp:dòng.
- Top 30 đủ 990 gói / 1.129 lượt trên main 683bcf2b ↔ 57303bbb: giống từng byte. CI #1774 xanh. XONG, chờ soát lại.
- Báo cáo `nghiem-thu/luat-dong-co-1512.md` + `.tsv`; câu hỏi mới C6, C7 ở `cau-hoi/luat-dong-co-1512.md` (không chặn).
