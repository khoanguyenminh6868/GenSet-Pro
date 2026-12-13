# manual-bdk-4 — 5 operator manual Deep Sea còn lại, PR nháp #1638 (77a0bccb), 13/12/2026
- Nạp: n1087 057-112 (DSE6010 / 6020 trơn, 7→10 / 8→11 giá trị), n1088 057-111 (DSE4410 / 4420 trơn, 9→12 / 10→13), n1089 057-236 (DSE6110 / 6120 MKII, 0→54 mỗi model), n1090 057-095 (DSE6110 / 6120 trơn, 0→5), n1091 057-113 (DSE7110 / 7120 trơn, 0→3). Không model nào mất giá trị.
- Kiểm (tác giả tự báo): verify 0 lỗi; quality đạt; spec-diff 0 đổi; 513 dòng 0 sai so chữ PDF; câu dài nhất 25 từ; CI 3.114 qua / 0 lỗi; 0 / 264 gói đổi bộ thấp nhất đủ. CHƯA đo top 30.
- `genbid-work\dse-datasheets\trich-manual\` là bản CŨ hơn PR: đừng chạy lại `nap.mjs` từ đó cho 5 cuốn này.
- Cổng CAN của 1087 / 1088 / 1090 / 1091 để ở Options (biến thể -01 không có).
- Không nạp: 057-074 (DSE72xx / 73xx quyển chung, phải tách theo dòng máy vì RS485); G7300 / G7400 / G8600 / G8660 / G8900 (không gắn được model; G7300 / G7400 còn câu 51 từ); 057-088 (DSE7510 MK1, chưa rõ đời); 057-253 ISSUE 10 (đã có ISSUE 8 ở n1016).
- Hệ quả cần soát: DSE6110 / 6120 trơn nay có tờ riêng → `GENERATION` (DSE6120 → MKIII) không còn áp: Gợi ý giữ tên NCC, màn Tổ máy (#1631) hiện tờ trơn 5 giá trị thay tờ MKIII 26 trường.
- Nợ nhỏ: 1 ca `ten-bdk-dung-may.test.mjs` trượt trên Windows (cả main), nghi `URL.pathname`.
