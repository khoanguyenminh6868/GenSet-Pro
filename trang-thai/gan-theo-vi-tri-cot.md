# gan-theo-vi-tri-cot
- Cập nhật: 2026-12-01 (UTC). XONG phần việc được giao; chờ điều phối bảo mở PR.
- Nhánh `gan-theo-vi-tri-cot` đầu `c1e4b644` đã push, CHƯA mở PR (theo brief: đang có 3 PR cùng sửa `web/catalog.js`).
- Sửa `fromLabelTable`: gán theo vị trí cột; bảng strict không đọc ô gộp / dòng khác số ô (Q3 mặc định). mhiet n105, mwm n1040 đúng cột; quét độc lập 0 lệch.
- Đổi: 30 bảng / 13 NCC, 304 giá trị (TSV kèm dòng nguồn); build(): 0 khoá đổi số thắng; spec_std 52 doc đổi + 6 mất.
- Đã chạy: verify 0 lỗi, quality --check ok, suppliers 2.168 / 0 fail, web/test node 238 / 0. Chưa: CI, Playwright, do-gop toàn bộ.
- Báo cáo: `nghiem-thu/gan-theo-vi-tri-cot.md` (+ `.tsv`, `-q3.tsv`, `-quet.tsv`, `-build.tsv`, `-phuong-an-b.tsv`).
- Chờ Khoa: K1 ô gộp gán mọi model (+190 giá trị)?; K2 dòng 2 ô / model; K3 yongcai n145; K4 ngưỡng 20 % — đề xuất ở báo cáo.
- Bị chặn: không.
