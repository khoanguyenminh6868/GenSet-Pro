# Khảo sát PDF NCC: lượt thử 10 NCC (12/12/2026)

**Kết luận lượt thử**: 3/10 NCC có tờ PDF một tổ máy cho gần đủ model, đều có lớp chữ (0 tờ cần OCR) và ghi 15–21 / 25
trường bắt buộc. Đây là chỗ bù được nhiều nhất: pauway-tianjin (499 tờ / 500 model), voltgent (2.407 PDF / 666 model),
kaihua-genset (277 tờ / 428 model). 5 NCC khác không có PDF nào (agg-fuzhou, previa-ningde, waeta-fujian, bdadl-shanghai,
yanan-power). Ở đó trang sản phẩm chỉ thêm được tần số / số pha / loại máy / kích thước. green-power-generators trả 429
(xin đi chậm) ngay trang thứ 3 nên đã dừng. landtop-fuzhou có 509 link tờ nhưng script tách sai địa chỉ (đã sửa, chạy lại
trong lượt toàn bộ).
- Số liệu (ước, để xếp thứ tự; chi tiết ở `khao-sat-pdf-ncc-thu-10.tsv`):

| NCC | model | ô bù ước | PDF (tờ) | MB ước | tờ mẫu: trang, chữ/OCR | trường ở tờ mẫu | mã chưa có |
|---|---|---|---|---|---|---|---|
| pauway-tianjin | 500 | 9.985 | 508 (499) | 1.895 | 3/5/6 tr, 3 chữ | 21 | 77 mã ở tên tệp (PWGM1250, PWM1875, PWS720…) |
| voltgent | 666 | 9.324 | 2.407 (2.407) | 943 | 6/6/6 tr, 3 chữ | 15 | 1 |
| kaihua-genset | 428 | 5.234 | 277 (277) | 365 | 7/7/4 tr, 3 chữ | 20 | 38 mã ở bảng web (KH44GF, HC20GF…) |
| previa-ningde | 583 | 1.709 | 0 | 0 | — | — (web: tần số, kích thước, loại máy) | 2 |
| agg-fuzhou | 785 | 1.570 | 0 | 0 | — | — (web: tần số, số pha) | 23 (H88E5, M900E5…) |
| waeta-fujian | 469 | 1.407 | 0 | 0 | — | — (web: tần số, điện áp, loại máy) | 2 |
| bdadl-shanghai | 304 | 700 | 0 | 0 | — | — (web: thương hiệu, loại máy) | 0 |
| landtop-fuzhou | 495 | (chạy lại) | 509 link, 0 đọc được | ? | 3 lỗi 404 do tách sai link | — | — |
| green-power-generators | 346 | 0 | 22 (catalogue / profile / chứng chỉ, tiếng Ý) | ? | không lấy mẫu: dừng vì 429 | — | — |
| yanan-power | 447 | 0 | 0 | 0 | — | 0/447 model của mình có trên site (model lấy từ nguồn khác) | — |

- Mẫu bố cục: mỗi NCC có 1–2 mẫu riêng (chữ ký thứ tự nhãn: pauway 93232d53 / d503307b, voltgent cb755fa4 / ae8ad664,
  kaihua cd2aa2d4 / b74c5231). Trong 10 NCC này chưa thấy hai NCC nào dùng chung mẫu; lượt toàn bộ sẽ gom lại.
- Đã soát bằng mắt và sửa script 3 lần (mục 2). Workflow chạy trên GitHub Actions, nhánh `khao-sat/pdf-ncc`. Không PR,
  không đổi `suppliers/`, không lưu PDF.
- Câu cần Khoa quyết: không có. Lượt toàn bộ (≈ 357 NCC có website, trừ keypower) chạy tiếp ngay sau báo cáo này.

## 1. Cách làm
- `khao-sat/khao-sat-pdf.mjs` (nhánh `khao-sat/pdf-ncc`) dùng `readSite` / `crawlQueue` / `sitemapUrls` / `websitesOf` /
  `tablesOf` của nhánh `fix/crawl-chia-luot` (PR #1478) qua checkout thứ hai, không sửa. Không giới hạn số trang (chỉ có
  chốt 5.000 trang của #1478 và 100 phút mỗi NCC).
- Lịch sự: tuân robots.txt (bỏ 172 trang bị cấm ở yanan và kaihua), cách ≥ 1,5 s mỗi host (Crawl-delay nếu lớn hơn). Gặp 429
  thì giãn ×4. 401 / 403 / 429 / CAPTCHA / trang đăng nhập 3 lần là dừng site, không lách.
- PDF: link `.pdf` ở mọi trang, cả địa chỉ trong JS và địa chỉ CDN khác host, link trong sitemap. Link tải không đuôi .pdf
  (download / datasheet / attachment…) thì hỏi 2 KB đầu, tối đa 150 link mỗi NCC. Dung lượng lấy từ Content-Range của
  ≤ 300 PDF mỗi NCC; phần còn lại ước theo trung bình.
- Mẫu 3 tờ mỗi NCC: ưu tiên tờ một tổ máy trên trang sản phẩm, rồi catalogue; bỏ chứng chỉ / hướng dẫn. Mỗi tờ đo
  `pdfinfo` (số trang, Producer), `pdffonts` + số ký tự mỗi trang (< 80 ký tự / trang = ảnh, cần OCR), và trường nào của
  `spec-fields.json` có nhãn (`C.specKey` của catalog.js + mẫu chữ cho trường chưa có khoá đọc). Mẫu bố cục = thứ tự
  12 khoá nhãn đầu.
- "Ô bù ước" = Σ trường (số model THIẾU trường đó) × tỉ lệ model với tới được (số tờ một tổ máy / số model, hoặc model
  của mình có trên web), chỉ tính trường có ở tờ mẫu hoặc ở ≥ 30 % trang sản phẩm. Đây là ước lượng có nhãn để xếp
  thứ tự, CHƯA đọc giá trị.

## 2. Soát bằng mắt: lỗi đã sửa trước lượt toàn bộ
1. Lần 1: khớp model chỉ theo tiêu đề trang nên ra 0 khớp ở cả 10 NCC. Trang của các NCC này là trang dải công suất có
   bảng nhiều model. Nay khớp TRỌN mã trong ô / từ / cặp từ của cả trang (không khớp chuỗi con: PWC100 ≠ PWC1000), và
   trang có bảng ≥ 2 dòng cũng là trang sản phẩm (agg 0 → 166 trang).
2. Producer của pdfinfo bị đọc lẫn dòng sau. Đã sửa.
3. Lần 2: landtop ghi link tờ trong JSON (`//yunpan.cdn…pdf`) nên địa chỉ sai, 3/3 mẫu 404. voltgent đặt tên tệp
   bằng mã băm nên loại theo tên ra "khác" và ô bù ước gần 0. Nay giải `/` trước khi tách link, và loại "tờ một tổ máy"
   theo mẫu đã đọc (≤ 8 trang, ≤ 1 model, ≤ 4 mức kVA, ≥ 5 trường).
4. "Model của mình có trên web" = số model ở 8/10 NCC: đúng, vì dữ liệu vốn cào từ chính các bảng này. Riêng yanan-power
   0/447: model của mình (IYN500V, YN1000B…) không có trên site, site chỉ có trang dải "C 0 - 200 kVA" và BESS.
5. Còn nhiễu, ghi để đọc số cho đúng: (a) "mã chưa có" từ ô đầu bảng web lẫn mã không phải tổ máy (landtop lượt 1: 603 mã
   ML7112… là động cơ điện). Phải soát tay trước khi coi là "cào thiếu". (b) Trường ở trang web dò theo nhãn nên menu /
   chân trang làm phồng genset_type, standards. (c) Mẫu chữ không chắc giá trị đọc được: tờ mẫu chỉ chứng minh có NHÃN.

## 3. Đề xuất cho lượt toàn bộ / đợt làm (sẽ chốt sau khi chạy hết)
- Đợt 1 (tờ chữ, một NCC một mẫu): pauway-tianjin, voltgent, kaihua-genset (≈ 3.200 tờ, ≈ 3,2 GB, 0 OCR). Tải + đọc ≈ 1,5 s
  giãn cách + 1 s đọc mỗi tờ, ≈ 2,5 giờ trên Actions. Cần bộ đọc mẫu riêng từng NCC (`sheet-datasheets.mjs` có sẵn 2 mẫu
  green-power / cgm, chưa có ba mẫu này).
- pauway có 77 mã ở tên tệp mà dữ liệu chưa có (dòng PWGM / PWM / PWS): cào thiếu, đáng làm cùng đợt 1.
- NCC không PDF: chỉ bù tần số / số pha / kích thước từ trang web, không thuộc việc đọc PDF.
- green-power-generators: thử lại với giãn cách 10–20 s. Nếu vẫn 429 thì bỏ (không lách).
