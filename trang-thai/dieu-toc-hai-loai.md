# dieu-toc-hai-loai — 2026-12-14 UTC
- XONG (phiên điều tra, không sửa mã / dữ liệu, không PR). Soát trên `main` 8ecd1221.
- 108 model điều tốc ra cả hai loại: (A) 28 ô / 24 model / 8 NCC; (B) 95 model / 38 NCC / 888 dòng. Giải được 22 model (G1 tuỳ chọn tờ Perkins 5, G2 tờ hãng đúng mã 11, G3 kim phun MEUI 3, G4 trang hỏng 3); 27 model NCC ghi cả hai kiểu (cần xác nhận, không phải mâu thuẫn); 59 chưa rõ.
- Common rail / EUI / EUP: 155 model, 145 có ô điều tốc → 142 chỉ điện tử, 3 ngoại lệ do NCC ghi trái; 10 model ô trống → luật "suy từ common rail".
- Đo: GAC / 电控 0 model đổi; S1 19 model, S2 thêm 11; gói có yêu cầu điều tốc 267 / 990; model đổi có trong top 30: S1 32 gói, S2 thêm 66 gói (do-gop 317 lượt, 0 lỗi).
- Báo cáo: `nghiem-thu/dieu-toc-hai-loai.md` (+ `.tsv` 968 dòng). 7 câu chờ Khoa (đều kèm đề xuất "đồng ý").
- Chặn: brief không ghi id phiên điều phối nên không gửi send_message; điều phối đọc tệp này.
