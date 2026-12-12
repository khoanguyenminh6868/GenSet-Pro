# keypower
- 12/12/2026 (UTC). DỪNG theo điều phối (~44 % context), cần phiên mới. Bàn giao đủ: `nghiem-thu/keypower-ban-giao.md`.
- PR nháp 1478, nhánh `fix/crawl-chia-luot`, commit 8c91e640 (đang dở, KHÔNG merge). Chưa đổi dữ liệu NCC nào.
- Xong: hàng đợi chia lượt + sitemap, bỏ trần trang, số nguồn tràn 10001+ / 20001+, bỏ Related Products, tên bảng từ h1. Tải đủ 1.207 trang web.
- OCR thử 33 tờ: 18 khớp hết định danh với web; ~19 giây / tờ. 4 tờ PDF khác web thật về công suất (p1144, p307, p756, p974).
- CHẶN việc nhận số: vài tờ bị cắt mất chữ số đầu (p696, p549…), phải dò vạch chia từng tờ trước. Trường chỉ có ở PDF chưa đối chiếu mắt.
- Dữ liệu tải: `C:\Projects\GenSet Pro\genbid-work\keypower\` (HTML 78 MB, 33 PDF 113 MB). Còn ~900 PDF, ước 3 GB.
- OCR cần Tesseract 5 + eng.traineddata "best", poppler pdftoppm, Node; có tệp PDF thì cloud chạy được.
- Chưa làm: dữ liệu Keypower (PR 2), ưu tiên PDF ở merge-specs, test số tràn, `cao-thieu-ncc.md`.
- Câu chờ Khoa: PDF và web khác nhau về công suất thì lấy PDF (đề xuất, theo luật ưu tiên PDF) hay để trống chờ hỏi NCC?
