# soat-1697-lan-2 (soát lại độc lập PR #1697) — 2026-12-14 UTC
- Xong: soát lại PR #1697 (`fix/ghep-dau-phat-theo-dong`), đầu nhánh `2105531d73db4d66864a5e1b24e93940c8e953bc` (đúng SHA được giao), gộp thử main `4ba7e1f1` sạch.
- KẾT LUẬN: **ĐẠT**, 0 lỗi chặn (3 ghi chú không chặn: N1 AI đặt đầu phát NCC chào ngoài danh sách vẫn giữ như main; N2 `noteDropped` có thể nêu nhầm tên khi hai cấu hình cùng tổ máy + động cơ; N3 `altFill=[]` không chạy `more`, không xảy ra qua prep).
- Đạt: 6 mục (AI đặt / altAuto / makerAlts / dòng ngoài 30 / chỉ dự phòng / chỉ kW / không công suất đều ≥ mức của dòng; `strict` không đổi dòng NCC tự ghi; `noteDropped` giữ ghi chú cấu hình bỏ thật; 1 pha / hãng / không ứng viên có lý do; lũy đẳng 626251 y byte, `GENBID_COMPOSED=0` y main từng byte, top 30 y từng byte; hai chỗ Python đọc kỹ diff).
- CI trên `2105531d`: `suppliers`, `server` xanh (không chạy lại).
- Báo cáo: `nghiem-thu/soat-1697-lan-2.md`; script `dau-vao/soat-1697-lan-2/`.
- Câu chờ Khoa: không có (`cau-hoi/soat-1697-lan-2.md`).
- Bị chặn: không. Không merge, không sửa mã PR.
