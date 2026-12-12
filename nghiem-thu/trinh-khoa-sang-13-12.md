# Trình Khoa sáng 13/12/2026

Khoa 12/12 ~23:15: đi ngủ, điều phối làm tiếp việc còn lại / chưa giao; việc cần duyệt gom vào đây. Tệp này điều phối cập nhật trong đêm, sáng báo Khoa rồi ghi vào bộ nhớ / sổ theo trả lời.

## Cần Khoa duyệt

1. Tổ máy có tên gần giống nhau, chưa chắc là một hay hai máy: hosem A-P226H, pauway PWY60-60, kaihua HC-65GF-60, huayuan HY20MC, kingway YC6C935N-D30; đầu phát KH420-1-4 ↔ KH420-14. Phải mở nguồn lấy số rồi mới hỏi.
2. Tách theo động cơ: 366 model có hai mã động cơ chỉ khác 1–2 ký tự cuối (170 cặp, vd. KTA38-G2 / G2A, 4008TAG2 / TAG2A, 6KTAA25-G33 / G33.1). Đang TÁCH thành hai dòng. Đề xuất giữ tách; cặp nào là một động cơ thì Khoa chỉ. Danh sách `to-may-tach-dong-co-nghi-cung-ma.tsv`.
3. Câu đồng bộ còn mơ hồ, đang đọc là KHÔNG đòi cùng thương hiệu (đề xuất giữ): IB2400120387 "Máy phát điện và động cơ được sản xuất đồng bộ cùng một hãng sản xuất/thương hiệu"; IB2400446772 "…thiết kế và bảo hành bởi 1 nhà sản xuất"; IB2400030643 "…do hãng sản xuất máy phát điện thiết kế và lắp đặt đồng bộ"; IB2600573539 "Tổ máy được nhà sản xuất tổ máy thiết kế, lắp ráp đồng bộ…".
4. 45 NCC chế tạo tổ máy có bảng gốc mà web chưa đọc ra tổ máy nào (trong 104 NCC loại này): sau khi "Bảng gốc từ website" chỉ superadmin thấy, thành viên thường không thấy thông số của họ. Đề xuất giữ ẩn, sửa bộ đọc cho 45 NCC này sau. Danh sách `ba-viec-man-hinh.tsv`.
5. HSMT mua nhiều cỡ máy, mỗi cỡ đòi nhóm nước khác nhau (IB2500280002: máy 15 kVA động cơ EU / G7, máy 11 kVA động cơ EU / G7 / G20): hiện cả hai cỡ lọc theo nhóm rộng hơn. Đề xuất làm việc riêng: đọc nhóm nước theo từng cỡ.
6. acepow: 5 dòng máy động cơ CA6 (6 xi lanh) mang dung tích, đường kính, tỉ số nén, tiêu hao, kích thước của máy 4 xi lanh. Đề xuất bỏ trống các số đó. Web đang giữ nguyên.
7. 147 dòng hình học động cơ zhengchi / aoke tự mâu thuẫn trên web NCC: đề xuất để nguyên (bản chuẩn đã tự loại).
8. "Bảng gốc từ website": quản trị (owner / admin) cũng không thấy, chỉ superadmin, đúng chữ anh duyệt. Đề xuất giữ.
9. Trình cào: thêm `genpower.com` (genpower-turkey) và `starlightgenset.com` (xingguang-jiangsu) vào web của hai NCC này, sau khi kiểm là cùng công ty. Đề xuất đồng ý.

## Cần Khoa tự làm

1. SQL R024 đã chạy: kiểm bằng một tài khoản thành viên thường (không phải superadmin).
2. Xoá tay thư mục rỗng `C:\Projects\GenSet Pro\wt-cdt-giao-dien`.

## Đã quyết hoãn, nhắc khi cào xong datasheet

- Bỏ trống công suất trang NCC ghi sai (Elitech EPS…SDA-3, 4 model Keypower, 2 model Depco, longkai LG22C tờ n1049).
- Quét khối lượng / kích thước / tiêu hao / tần số mọi NCC.
- Tự so số Gợi ý dùng ↔ bản chuẩn.
- Chuyển Gợi ý sang đọc bản chuẩn theo model + động cơ.

## Đã làm trong đêm

- #1519 (đọc thêm số máy trần / máy có vỏ) merge 23:25, 192732f5.
- #1520 (Gợi ý so đúng máy trần / máy có vỏ HSMT đòi) đã merge; top 30 giống hệt trước.
- #1523 (số gió hipower, teksan) đã merge; top 30 đổi 180 lượt do đầu phát hipower có thêm số gió, đúng nguồn.
- #1497 (màn Chủ đầu tư: yêu cầu kỹ thuật tự cập nhật theo Sync) đã merge, bot trên máy đã cập nhật, vẫn tắt.
- #1524 (bộ đọc koten, camda) đã merge.
- #1531 đã merge: chi tiết Tổ máy hiện bảng gốc của máy là tờ riêng; Gợi ý bấm tổ máy mở thẳng chi tiết; "Bảng gốc từ website" chỉ superadmin thấy.
