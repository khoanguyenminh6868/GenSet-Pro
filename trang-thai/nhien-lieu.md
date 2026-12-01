# nhien-lieu (phiên con điều tra, cloud)
- 2026-12-01 00:39 UTC: XONG điều tra câu 4 "đọc nhiên liệu cho đúng" (main e2a30df8; không sửa mã, không PR, không gọi mạng).
- Báo cáo: `nghiem-thu/nhien-lieu.md` (30 dòng đầu tóm tắt) + TSV `nghiem-thu/nhien-lieu-*.tsv`; script tạm `dau-vao/nhien-lieu/` (README).
- Số chính: 858/66.700 bản ghi có `fuel` (diesel chỉ 8); ô nhãn "Fuel | Diesel…" 868 ô / 783 bảng / 26 NCC; "Fuel | Diesel" ở bảng khí/xăng: 0; mâu thuẫn A/C/D 15 dòng (10 cặp bảng), toàn bộ 510 dòng ở TSV.
- Đo top 30 trên 28 gói xăng của bản chụp bidhist 02–19/11 (ƯỚC, 0 gói khí): P1 ra 3/vào 2; P3 21/13; P4 225/171; P5 672/483; 34 gói diesel+hỗn hợp: 0 đổi.
- Đề xuất: P1 (nhãn Fuel của chính bảng, 898 bản ghi, 12 NCC) rồi P2 (tờ Volvo Penta theo cột, +825); KHÔNG làm P5 / P6.
- Câu chờ Khoa: (1) nới luật 24/11 sang nhãn Fuel của bảng NCC? (2) thêm tờ Volvo Penta theo cột? (3) tên trang "Diesel Generator" có là nguồn mức T? (4) HFO / dual fuel / HVO: giữ trống?
- Bị chặn: không. PR: chưa mở (chờ Khoa chọn phương án; PR đụng candidates để nháp chờ đo top 30).
