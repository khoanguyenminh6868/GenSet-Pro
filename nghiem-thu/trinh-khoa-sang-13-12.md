# Trình Khoa sáng 13/12/2026

Khoa 12/12 ~23:15: đi ngủ, điều phối làm tiếp việc còn lại / chưa giao; việc cần duyệt gom vào đây. Tệp này điều phối cập nhật trong đêm, sáng báo Khoa rồi ghi vào bộ nhớ / sổ theo trả lời.

## Cần Khoa duyệt

1. Tổ máy có tên gần giống nhau, chưa chắc là một hay hai máy: hosem A-P226H, pauway PWY60-60, kaihua HC-65GF-60, huayuan HY20MC, kingway YC6C935N-D30; đầu phát KH420-1-4 ↔ KH420-14. Phải mở nguồn lấy số rồi mới hỏi.
(Các câu khác Khoa đã trả lời 13/12 ~00:25, ghi ở sổ.)

## Cần Khoa tự làm

1. SQL R024 đã chạy: kiểm bằng một tài khoản thành viên thường (không phải superadmin).
2. Xoá tay thư mục rỗng `C:\Projects\GenSet Pro\wt-cdt-giao-dien` (lệnh xoá của điều phối bị chặn).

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
- #1528 đã merge: tổ máy tách theo động cơ, 33.712 model thành 43.423 dòng.
- #1533 (chặn ô công suất đọc sai ở tờ Keypower) và #1532 (trình cào hết đi vòng link, không lấy chữ của web khác) đã merge.
- #1530 đã merge: chi tiết tổ máy hiện luôn thông số động cơ, đầu phát, bộ điều khiển đi kèm; trường trống ghi "Chưa có số". Đã mở web thật kiểm.
