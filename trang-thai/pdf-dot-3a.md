# pdf-dot-3a (PDF đợt 3, phần A: 17 NCC, tải + tách chữ + bộ đọc tờ có lớp chữ)
- 2026-12-14 UTC: TẢI XONG (nhánh `pdf-dot-3/tai`, run 49168369143, 17/17 job xanh): 2.509 link → 1.984 tờ HTTP 200. baifa dừng ở HTTP 403 (thư mục FADONGJI, không lách); 414 × 404 baifa, 33 lees.
- Tờ ảnh (mọi trang < 80 ký tự): 266 link = 80 tệp khác nhau (sha256), 427 trang; trộn 256. Khảo sát ước 929 tờ OCR là cao (lees 1.115 / 1.116 tờ có chữ).
- PR nháp **#1663** `pdf-dot-3/a1` SHA 7258f172 (base main 439cdcc2): koten 35 + kente 6 + teksan 18 tờ. Kiểm: test 3.294 đạt, verify 0, spec-diff 0 đổi, quality qua, tab 0 lệch.
- PR nháp **#1665** `pdf-dot-3/a2` SHA 89412dd8 (base `pdf-dot-3/a1`): lees 425 tờ, `LEES_DROP` 31 ô trái mọi NCC khác. Kiểm đang chạy.
- Top 30 (do-gop): đang đo (gốc main 439cdcc2 → a1 → a2).
- Chưa đọc (catalogue nhiều model / tờ hãng): genmac, saonon, tide, senci, bobig; baifa (chỉ tờ Stamford); keliang / lister / yto (vai hãng: không nạp); rcg / slong / yingtai / sunny: chỉ tờ ảnh.
- Báo cáo: `nghiem-thu/pdf-dot-3a.md` (đang viết). Câu chờ Khoa: chưa.
