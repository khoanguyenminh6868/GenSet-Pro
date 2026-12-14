# pdf-dot-3a (PDF đợt 3, phần A: 17 NCC, tải + tách chữ + bộ đọc tờ có lớp chữ)
- 2026-12-14 UTC: XONG. Tải trên Actions (nhánh `pdf-dot-3/tai`, run 49168369143, 17/17 job xanh): 2.509 link → 1.984 tờ. baifa dừng ở HTTP 403 (không lách).
- 2026-12-14 14:10 UTC: sửa 4 việc soát #1665 (điều phối): **#1665 SHA cuối 795dc944** (LEES_NO_MAKE n1253 / n1264, LEES_SKIP n1611, LEES_DROP nhất quán, báo cáo đủ 11 ô cũ mất n1166 / n1167). Test 3.354 đạt / 0 lỗi, verify 0, quality qua, tab 0 lệch, spec-diff chỉ đổi đúng các ô sửa; top 30 lượt dính: 2 đổi, 0 chưa giải thích. **CI xanh** (suppliers, web, server, spec-diff) — ngừng đẩy.
- 2026-12-14 13:20 UTC: **#1663 ĐÃ GỘP** vào main. #1665 đã gộp main (SHA **38569aca**), base đổi sang `main`, chờ CI.
- PR **#1663** `pdf-dot-3/a1` SHA **5824b640** (đã gộp main 4dbfe175; base main): koten 35 + kente 6 + teksan 18 tờ. CI xanh. Top 30: 24 lượt đổi, 0 chưa giải thích.
- PR nháp **#1665** `pdf-dot-3/a2` SHA **44d33e9f** (base `pdf-dot-3/a1`): lees 425 tờ, `LEES_DROP` 31 ô. CI xanh. Top 30: 101 lượt đổi, 0 chưa giải thích.
- Hàng đợi OCR `nghiem-thu/pdf-dot-3-ocr.tsv`: 266 tờ ảnh = 80 tệp khác nhau (427 trang) + 256 tờ trộn.
- Báo cáo `nghiem-thu/pdf-dot-3a.md` + `.tsv` + `-top30-a1.tsv` / `-top30-a2.tsv`; script `nghiem-thu/pdf-dot-3-script/`.
- Câu chờ Khoa (4, kèm đề xuất, ở báo cáo): lees 103 tổ máy nhiều bản khác chữ; lees 40 tổ máy đã có bảng tờ cũ; baifa 37 link sau 403; OCR 80 tệp.
- Chưa đọc: catalogue genmac / saonon / tide / senci, bobig 3 tờ một model (bàn giao phần sau).
