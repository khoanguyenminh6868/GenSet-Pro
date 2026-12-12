# soat-1463-lan-2 (phiên con soát độc lập lần 2 PR nháp #1463, nhóm D: gói không nêu tần số → 60 Hz xếp sau)
- 2026-12-12 ~08:30Z: XONG. **KHÔNG ĐẠT, chỉ vì N1**. PR #1463, đầu 2478903f (gộp main 30ac73b5); không sửa, không merge.
- Đạt: khoá `late` đứng đầu mọi lần xếp; điểm / `all` / `dropped` giống main ở 989 lượt, 0 dòng âm mới; tập dòng đủ điều kiện ghép giống hệt (không dòng nào rơi khỏi ghép).
- Đạt: do-gop 127 lượt đổi top (123 không nêu + 4/6 gói freq null→50), 0 lượt nêu tần số khác đổi. Top nhánh 0 dòng silent60 trước dòng không-60. Regex chỉ đổi đúng 6 gói. 3 ca đạt; IB2600603983 không có chữ. Test 2660/2662, 0 lỗi; test mới đỏ trên main vì assert. CI xanh.
- N1: `silent60` thiếu `hzOfCode(e)`: 1.519 dòng longkai Baudouin "/6" (luật 50 Hz có sẵn loại) không xếp sau; 27 dòng top đứng trước dòng không-60 ở 27 lượt. Sửa 1 điều kiện + test + đo lại.
- Báo cáo: nghiem-thu/soat-1463-lan-2.md + .tsv. Chờ Khoa: không. Bị chặn: không.
