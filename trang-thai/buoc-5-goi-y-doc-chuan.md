# buoc-5-goi-y-doc-chuan (01/12/2026 ~03:30 UTC) — XONG, dừng
- PR NHÁP #1290 (nhánh `buoc-5-goi-y-doc-chuan`, đầu 124a99d1, gốc e2a30df8). Không merge. CI không check đỏ.
- Làm: Gợi ý lấy xi lanh / tỉ số nén / dung tích từ bản chuẩn sau cờ `GENBID_STD_ENGINE=1` (mặc định tắt); luật chọn = hàm của `web/spec-std.js`; nguồn thật `/api/requests?kind=specstd` (chỉ test nguồn giả); `stamp-gate` nối ở `prep` (20 phút, lỗi → đường cũ + ghi chú lượt).
- Cờ tắt = main từng byte (996 lượt do-gop + JSON đầy đủ 40 lượt). Cờ bật: 224 lượt, 11.568 dòng `all`, top 30: 705 ra / 690 vào; chưa giải thích 0; ~80 % do tỉ số nén.
- Báo cáo: `nghiem-thu/buoc-5-goi-y-doc-chuan.md` (+ `.tsv`, `-dong.tsv`); thiết kế phần còn lại ở mục D.
- Chờ Khoa: K1 luật loại trên số bản chuẩn (đề xuất giữ luật đã chốt: ≥3 NCC & gấp 3; tỉ số nén nhất trí); K2 chép bảng + hình học (đề xuất bản chuẩn ghi thêm); K3 chấp nhận D1/C6/C7; K4 ca chỉ lệch NCC (đề xuất mặc định `old`).
- Không bật cờ thật khi chưa có K1–K2. Không cần update-bot khi merge với cờ tắt.
- Không bị chặn.
