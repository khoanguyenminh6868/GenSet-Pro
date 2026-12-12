# soat-1463-lan-3 (phiên con soát độc lập lần 3 PR nháp #1463, bản sửa N1: mã Baudouin "/6")
- 2026-12-12 ~09:40Z: XONG. Kết luận **ĐẠT**. PR #1463, đầu 21ccea75 (gốc main 30ac73b5); không sửa, không merge.
- Diff 2478903f..21ccea75: đúng 1 dòng (`hzOfCode(e)` thêm vào `silent60`) + 1 test.
- do-gop: so với 2478903f có 27 lượt đổi top, đều là lượt có dòng "/6" trong top; 28 dòng "/6" ra, 28 dòng không-60 vào; điểm / all / dropped 0 đổi; gói nêu tần số 0 đổi. 0 dòng 60 Hz (kể cả theo mã) đứng trước dòng không-60. Ghép chỉ đổi 1 lượt.
- Dòng "/6" có ô 50 Hz bị xếp sau: 0, nhưng dữ liệu chưa có ca này (đảm bảo nhờ thứ tự `hzOfRow` trước). Test 2661/2663, 0 lỗi; test mới đỏ trên 2478903f; CI xanh.
- Báo cáo: nghiem-thu/soat-1463-lan-3.md + .tsv. Chờ Khoa: không. Bị chặn: không.
