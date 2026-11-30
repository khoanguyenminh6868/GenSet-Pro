# Bước 5 (phiên con) — cập nhật 2026-11-30 14:15Z
- Xong A: kiểm kê + kế hoạch + thiết kế Q1 "một nguồn, không lệch" ở `nghiem-thu/buoc-5-ke-hoach.md` (mục 1–7; tóm tắt ở đầu tệp).
- PR #1269 NHÁP (nhánh `buoc-5-a`, đầu b2430145): API `web/api/specstd.js` + màn Thông số đọc số xi lanh từ bản chuẩn; đã sửa đủ 6 điểm soát của điều phối. So khớp 2.901 model: mất 0, thêm 0.
- PR #1275 NHÁP (nhánh `buoc-5-b`, base `buoc-5-a`, đầu 4c5430ac): tỉ số nén, 1.056 model: khớp 805, gộp 180, bằng phiếu 61, đầu khác 10, mất / thêm 0.
- Chưa thử với Supabase thật (preview Vercel bị bỏ qua): lọc `data->fields->x=not.is.null`, RLS; thử ngay sau merge #1269.
- Chờ Khoa: Q1-A (NCC web chưa vào bản chuẩn: dừng hay chạy không có, đề xuất chạy không có + ghi rõ), Q1-B (kiểm chặt mã đọc, đề xuất có), Q1-C (hạn chờ, đề xuất 20 phút).
- Bị chặn: Q2 (danh sách NCC + cờ tờ hãng trong `spec-standard.mjs`) chờ #1252 merge; code Q1 chờ Q1-A/B/C. send_message tới điều phối bị từ chối (phiên cloud → máy Khoa), báo qua tệp này và PR.
- Việc web kế tiếp theo kế hoạch: dung tích (chưa bắt đầu, chờ điều phối giao).
