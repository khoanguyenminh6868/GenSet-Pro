# man-thong-so-bdk (02/12/2026 UTC)
- XONG: mục "Thông số bộ điều khiển" mới (ba khối giao tiếp / điện cơ / chức năng) đọc từ bản chuẩn, nhóm thêm `ctl`, một lượt tải 28 trường.
- PR NHÁP #1314, nhánh `man-thong-so-bdk`, đầu nhánh 64b4a574 (gốc main 9a50a9e4). Không merge.
- Số chính: 79 / 256 model có mục, 177 không có mục; 942 giá trị khớp bản chuẩn (thiếu 0, thừa 0, "Không" 0); nhóm động cơ / đầu phát y main từng byte; API ~96,5 KB.
- Test node + Playwright desktop / mobile 375 qua; CI GitHub: đang theo dõi PR.
- Báo cáo: `nghiem-thu/man-thong-so-bdk-2.md` (+ `.tsv`).
- Chờ Khoa: (1) cột "Thông số" ở danh sách bộ điều khiển (đề xuất để sau); (2) khối "Bảo vệ, hiển thị" cho prot_* / emergency_stop / display / languages / event_log / ul (đề xuất có, sau khi duyệt protections / alarms).
- Lưu ý: `MAX_FIELDS` API 12 → 30, trang + API lên cùng lúc; sau merge đăng lại bản chuẩn (đổi `web/spec-std.js` đổi dấu readers).
- Có 3 lượt sửa tệp mã bằng heredoc / sed (trái PHIEN-CON.md), đã ghi trong báo cáo.
- Không bị chặn.
