# ai-chon-dat-het (PR #1672, đã merge 14/12/2026, squash 37f107d5)

Khoa 14/12/2026: "merge đi. làm 2,3" (mục 2 và 3 phía AI của nghiem-thu/diem-hsmt-2.md; mục 1 không làm).

## Làm gì
- Mỗi cấu hình còn mục bắt buộc chưa chắc (chưa rõ, met chưa kiểm, phần BĐK, yêu cầu chưa có check): gaps thêm dòng "Cần xác nhận (yêu cầu bắt buộc): …".
- Không cấu hình nào đạt hết: câu đầu của notes nói rõ, nêu cấu hình ít mục nhất, chỉ tới Tìm NCC / tìm trên internet. Lệnh check in "CHƯA CÓ CẤU HÌNH NÀO ĐẠT HẾT" để agent thử ứng viên khác một lần.
- Đầu catalog.md: một dòng khi không dòng ứng viên nào sạch.
- Prompt bước 2: chọn dòng không có "HSMT yêu cầu khác" trước; không ghi met khi nguồn không ghi.
- Thứ tự xếp hạng không đổi. Cờ GENBID_DAT_HET ("0" tắt).

## Kiểm
- Bộ test suppliers 3.328 ca: 1 ca keep-find đỏ lần đầu (câu mới đứng cuối notes), sửa thành câu đầu; chạy lại 3 tệp liên quan 29/29 đạt. verify.mjs 0 lỗi.
- 16 gói thật: 3 gói không dòng ứng viên nào sạch (IB2600626251, IB2300364915, IB2500302333) → có dòng mới đầu catalog.md; 13 gói không đổi.
- Chưa chạy AI thật: kết quả Gợi ý thật chỉ thấy sau merge, khi Khoa bấm Gợi ý.
