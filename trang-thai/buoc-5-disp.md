# buoc-5-disp (30/11/2026 19:36 UTC)
- XONG: màn Thông số đọc dung tích động cơ từ bản chuẩn (chỉ số L; gộp làm tròn; số NCC = hợp ids; không có số L thì đường cũ).
- PR NHÁP #1281, nhánh `buoc-5-disp`, đầu nhánh b81d649c (gốc fce1fcc5). Không merge.
- Số chính: 2.733 model; sau gộp khớp 2050, gộp 489, bằng phiếu 105, đầu khác 15, mất / thêm 0, chỉ đường cũ 74; 115 mục thiếu đơn vị không hiện.
- Test api + static + compare 235 qua, Playwright spec-std 4 qua. Không đo top 30; chưa thử Supabase thật.
- Báo cáo: `nghiem-thu/buoc-5-disp.md` (+ `.tsv`).
- Chờ Khoa: D-A giữ 3 nhóm gộp bắc cầu lệch 1,25 % (đề xuất giữ); D-B 57 model không tính NCC thiếu đơn vị (đề xuất giữ ở PR này).
- Không bị chặn.
