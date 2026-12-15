# Soát độc lập #1759 lần 3 (15/12/2026): ĐẠT

**Kết luận.** #1759 @`f13e319031d4a26395205a2657be57a55cadcaf3` ĐẠT. Phần đổi thêm so với lần 2 (`46905ac0`): bộ điều kiện chỉ 1 NCC không ghi "(1)", từ 2 NCC giữ số. Tôi quét lại mọi ô: 8.236 ô / 1.844 động cơ như lần 2, 0 sai; **7.670 dòng bị bỏ "(1)", 0 dòng còn kết thúc "(1)", 1.709 dòng giữ "(n)" với n ≥ 2**, tổng 11.161 dòng không đổi. Không cắt chữ ở 360–1920 px sáng + tối. Nhánh đã gồm origin/main `0d20f2ee` (main chưa đổi từ lần 2). Không sửa mã, không đẩy PR, không merge.

**SHA đã soát**: #1759 `f13e319031d4a26395205a2657be57a55cadcaf3` (commit `a04ee469` đổi "(1)" + merge main `0d20f2ee`).

**Số liệu chính (tự đếm)**
- 7.103 doc động cơ; 8.236 ô có điều kiện / 1.844 động cơ (phần hãng 1.740, NCC 1.357, đầy đủ 5.139). 0 ô sai ở các phép của lần 2: nối " · " → ", " ra đúng chuỗi cũ, không dòng lặp, mỗi phần là một trong năm dạng chữ nguồn đúng thứ tự, mọi bộ có mặt trong tập (mức, rpm, Hz, output) của mục bản chuẩn (kể cả `cond.ratings`).
- Phần đổi thêm: so với danh sách lần 2 (cùng 11.161 dòng), 7.670 dòng mất đuôi " (1)", phần còn lại giữ nguyên; dòng "không ghi điều kiện" của bộ 1 NCC cũng không có "(1)".
- Danh sách: `nghiem-thu/soat-1759-lan-3.tsv` (8.236 dòng: doc, khung nhìn, ô, các dòng hiển thị).
- Playwright: 16 / 16 ca ngoài (8 động cơ × 5 bề rộng × sáng / tối: không cắt chữ, không "điều kiện:", không dòng nào kết thúc "(1)") + 78 / 78 ca spec liên quan (`tach-dieu-kien`, `so-hang-tiep-e`, `spec-std`, `dong-co-chinh-hang`, `man-dong-co-don-vi`, `so-hang-con-thieu`, `loc-dong-co-cs`; 1 bỏ qua là ca chụp). Node `tach-dieu-kien.test` 3 / 3.

**Ghép với PR khác (thử trên `f13e3190`)**
- #1766 (`fix/gp11-403j`): gộp sạch, 0 xung đột.
- #1750 (`feat/gop-nhan-dong-co`): còn xung đột 3 tệp (`web/index.html` `mkVals`, `web/to-may.js` `Object.assign`, `web/test/so-hang-con-thieu.spec.mjs`), cách xử như báo cáo lần 2 mục 3. Khoa đã đáp 15/12 (soat-1759-lan-2 C1): giữ ô gộp của #1750 một dòng như #1750; chỉ ô KHÔNG gộp đi theo dòng "•", nên `plain` / `condNote` trong `mkPowerMerge` phải gọi `mkNote` của #1759 khi gộp.

**Câu cho Khoa**: không có câu mới (`cau-hoi/soat-1759-lan-3.md`). Đề nghị: cho merge #1759.

## Phép nào lấy từ đâu
- **CI:** tác giả báo xanh trên đúng `f13e3190` (web, khong-cat-chu, suppliers, server; lượt 49496351936 / 49496351577 / 49496351525). Tôi không chạy lại bộ test chung; chạy lại các spec liên quan vì chúng đọc chữ điều kiện.
- **Lấy từ tác giả:** ảnh trước / sau, lời "không cần đo top 30" (tôi xác nhận bằng diff lần 2: không đụng `spec-std.js`, bản chuẩn, cách chọn máy; lần 3 chỉ đổi `catStdCondItems` ở index.html và phần gộp main).
- **Tự chạy:** quét 8.236 ô (script `scan4.mjs` ngoài nhánh), 16 ca Playwright ngoài (không commit), 78 ca spec liên quan, gộp thử #1766 / #1750.
- Không chạy: toàn bộ bộ test, `quality --check`, `tab-to-may-so`, top 30.
