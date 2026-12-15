# luat-dong-co-tiep — 2026-12-15 ~20:40 UTC
- XONG hai việc, PR nháp (không merge): #1787 `claude/doc-to-dong-co-1512` đầu `39e228a8` (đọc 7 tờ → 108 fact modelFacts);
  #1788 `claude/ncc-khac-dong-co-1512` đầu `a360e6af` (xi lanh / nén / điều tốc theo nguồn đúng mã, NCC khác; mâu thuẫn → cần xác nhận). CI xanh cả hai.
- 25 kết quả lưu: main 50 cấu hình → #1787 44 (−6 IB2600626251 nén < 19), #1788 48, gộp 43; check đổi 1 / 21 / 24.
- Top 30 (1.129 lượt): #1788 giống từng byte; #1787 228 lượt đổi `all`, 69 lượt đổi top 30, mọi dòng đổi là động cơ có fact mới.
- verify 0 lỗi, quality ok, spec-diff 0 đổi; bản chuẩn dựng tại chỗ đổi DM01VP / DM01PP (nén 17.0:1).
- Báo cáo `nghiem-thu/luat-dong-co-tiep.md` + `.tsv`; câu hỏi C1–C4 ở `cau-hoi/luat-dong-co-tiep.md` (không chặn).
