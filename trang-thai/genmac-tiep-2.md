# genmac-tiep-2
- 2026-12-16 12:37 UTC: **#1822 ĐÃ MERGE** (khoanguyenminh6868 chuyển ready rồi merge, đầu 212cb461). Việc sau merge: đăng lại bản chuẩn (`spec-standard.mjs --post`; 7 doc đổi giá trị). Câu hỏi C1 `cau-hoi/genmac-tiep-2.md` còn mở (không chặn). Phiên con xong việc.
- 2026-12-16 ~10:55 UTC: XONG. PR nháp **#1822** `genmac-tiep-2/a`, đầu nhánh **212cb461ded294a1139b0a83a1c0631a3e498cf9** (từ main 9bdb48e5). **CI xanh hết** (suppliers, web, server, spec-diff, to-may-loc, khong-cat-chu), mergeable. Không merge.
- C1: 39 dòng `GM_ROWS` đọc (nguyên văn, test dẫn lại từ chữ PDF), 39 bảng Tìm NCC cũ xoá (chứa trọn, 0 số mất), còn n2097 G11KS-M5. C2: drop PYREX G141BS. C3: ALPHA GU40IO bỏ xi lanh. C4: giữ.
- verify 0; test 3.789 / 0 hỏng; quality xanh; so nội dung mọi NCC: chỉ genmac (39 thay / 1 mất / 1 đổi); modelFacts +39 cyl +14 disp −1 cyl; bản chuẩn 7 doc đổi giá trị (84 chỉ chỉ số bảng / dòng).
- Top 30: 70 / 1.129 lượt đổi, 113 vào / 113 ra, 0 dòng chưa giải thích, 0 dòng NCC khác đổi (dòng genmac mới thay dòng genmac cùng động cơ khi hòa điểm, hoặc thay dòng bảng cũ của chính máy).
- Báo cáo `nghiem-thu/genmac-tiep-2.md` + `-top30.tsv` / `-banghi.tsv` / `-banchuan.tsv`; câu hỏi `cau-hoi/genmac-tiep-2.md` (1 câu, không chặn). Sau merge: đăng lại bản chuẩn.
