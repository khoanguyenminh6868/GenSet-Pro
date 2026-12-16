# bobig-2026 — catalogue BOBIG 2026 (Khoa cung cấp 16/12/2026) → bobig-power n5001
- Kết luận: có dữ liệu mới → PR NHÁP **#1820** `bobig-2026` 2179965e8ebf0153292326d71ccc38adea3e31d1 (base main 612468969bac), không merge. Nạp 660 / 664 dòng; dòng khác số giữ cả hai (bảng web cũ không đổi).
- PDF: **14 trang, cả 14 là ảnh** (pdftotext 0 ký tự mọi trang, JPX 2516×1719 @150 ppi, Creator WPS), **0 trang chữ**. Trang 1–4 giới thiệu (bìa, công ty, nhà máy, kiểu vỏ: không có số model); trang 5–14 mỗi trang 2 bảng = **25 bảng** theo hãng động cơ, 11 cột, 50 Hz / 1500 rpm ("Parameters of 60Hz/1800rpm are available": không có bảng 60 Hz).
- Đọc chữ: chép tay từ ảnh trang 150 dpi (664 dòng, `genbid-work\bobig-2026\eye\`) = người đọc 1; Tesseract 5 (eng best, psm 6, ảnh nửa trang ×3) = người đọc 2: 6.611 ô, 5.596 ô OCR xác nhận, 1.015 chưa → lọc thêm (kW = 0,8 kVA, số trong tên = kVA standby, mã động cơ có ở NCC khác) còn 561 ô / 314 dòng → soát mắt trên ảnh phóng 1,6× (40 ảnh, trang 5–14 cả hai nửa): **0 lỗi chép**.
- So với main (mỗi dòng theo tổ máy + động cơ, 50 Hz, bản ghi engine của bobig-power): **458 MỚI** (tổ máy + động cơ chưa có), **114 THÊM GIÁ TRỊ** (không mâu thuẫn: 114 công suất động cơ standby, 34 kích thước trần, 31 cách âm, 2 standby kW / kVA), **92 KHÁC SỐ**, **0 TRÙNG HẲN**. Công suất 4 ô của tổ máy: 0 xung đột (BY11: bảng cũ n331 ghi standby 8.8 kW khác n197 / n424 = 9, cũ đã mâu thuẫn; mới = 9).
- Nạp: 660 dòng = 455 mới + 114 thêm + 91 khác số; bỏ 4 có lý do (BK8 [khác số], BYN6, BYN8: standby ≤ prime ĐÚNG như in → `drop` tường minh; BFA415 [mới]: số trong tên ≠ kVA, cùng 4 số với BFA41).
- Khác số (92 dòng, giữ cả hai): đầu phát 49, kích thước trần 42, cách âm 54, công suất động cơ prime 9 (thật khác 7: BC385 NTA855-G2A 312↔313 n111, BWC1513 12M33D1320E200 1200↔1280 n135, BK7 D905 6.6↔7, BK8 8.4↔8 (bỏ), BK11 V1505 11.1↔11, BK14 D1703 12.8↔13 n328, BSD550 6ETAA12.8-G310 450↔441 n558; BY33 / BY83 "33" ↔ "33/1500RPM" chỉ khác cách viết). Danh sách đủ: `bobig-2026.tsv`.
- Bản ghi n5001: 1.312 (652 động cơ + 660 đầu phát). 8 dòng không ra bản ghi động cơ (chỉ đầu phát, ô giữ như in): Isuzu "JE493…机械" ×5, "1706A-E93TAG1made in USA", Scania "DC16 078A 40505", Doosan "SP344CC" (bẫy `engineCell` đã biết).
- Kiểm (so toàn bộ, không lấy mẫu): 664 dòng chép = 664 dòng chữ trong `5001.md`; 660 dòng bảng = dòng chép (4 dòng bỏ đúng log); mọi giá trị (công suất, động cơ, công suất động cơ, đầu phát, kích thước, tên) của 1.312 bản ghi là ô của chính dòng nguồn: 0 lệch. Hồ sơ cũ: 151 bảng / 1.663 dòng / 154 nguồn y nguyên, chỉ thêm 25 bảng + nguồn n5001.
- modelFacts (gốc 612468969bac ↔ nhánh, mọi NCC, GENBID_SPEC_NORM=1): 220.214 → 221.487, **mất 0**, thêm 1.273 = bobig-power 1.265 + yuchai 8 (tờ hãng n1001 / n1008 nay gắn cho YCA4.8TAA140-G20 và YCMJ12540-G30, model lần đầu có NCC chào; YCMJ12540-G30 tờ hãng 365 / 402 kW, bobig in 365 / 406).
- Bản chuẩn: STD_PLACEHOLDER
- spec-diff mọi NCC: SPECDIFF_PLACEHOLDER
- verify: VERIFY_PLACEHOLDER. Test: `catalogue-bobig-2026.test.mjs` (mới, 4 test) + catalogue-genmac / saonon / saonon-2023 / senci / tide, pdf-dot-2, schema-keys, catalog-luu-ncc: 34 / 34 xanh. CI: CI_PLACEHOLDER
- Không đo top 30 (theo brief: soát cloud đo).
- Câu hỏi (`cau-hoi/bobig-2026.md`, đều không chặn):
  - C1 URL nguồn là website in trên bìa (verify đòi http) → đề xuất: Khoa cho phép thì tải PDF lên release `datasheets-upload` (như app-power-anpu) và đổi URL; chưa tự tải (phát hành công khai).
  - C2 91 dòng khác số với bảng web cũ → đề xuất giữ cả hai như đã nạp; muốn catalogue thắng bảng web thì là việc riêng.
  - C3 4 dòng bỏ (BK8 / BYN6 / BYN8 / BFA415) → đề xuất giữ bỏ.
  - C4 8 dòng không ra động cơ → đề xuất ngoại lệ `engineCell` cho SP344CC n5001 (việc nhỏ, đo spec-diff); Isuzu "…机械" chờ Khoa; còn lại giữ như in.
  - C5 số in lạ giữ như in (BYN66 động cơ 90 / 100 kW cho tổ máy 48 kW; BYU2338 động cơ prime 1680 < 1700 kW tổ máy; Woling "…E-5" cạnh "…E-S") → đề xuất giữ.
- Báo cáo đủ: dòng 30 trở đi; danh sách từng dòng: `bobig-2026.tsv` (664 dòng: loại, trang, bảng, 11 ô, so với main / ghi chú).

## Cách làm
- Tệp: chép sang `genbid-work\bobig-2026\BOBIG 2026 Catalogue.pdf`; ảnh trang `pdftoppm -png -r 150` (`p-NN.png`), cắt nửa trang `eye\pNNS.jpg`, OCR `ocr\`, đối chiếu `xcheck.tsv` / `xcheck2.tsv`, ảnh soát `zoom\`, chữ nạp `text\BOBIG-2026-Catalogue.txt` + `_index.tsv`, log nạp `load-log.json`, kết quả đo `kiem\`. Không commit PDF / ảnh.
- Lệnh nạp: `node suppliers/catalog-text.mjs bobig-power --text <bobig-2026\text> --accessed 2026-12-16 --log <load-log.json>`.
- Mã: `catalog-text.mjs` mục `CATALOG_TEXT["bobig-power"]` (25 mục `bb(...)`, dấu nhận = tiêu đề bảng nguyên văn, `header` 3 dòng, dạng cột `bbEng` / `bbNum` (ô trống được) / `bbDims` ("**" được), `drop` 3 dòng, `via`), `readCatalog` nhận `header` mảng, dòng Via lấy `spec.via`. `web/` không đổi.
- Bẫy ghi ở `suppliers/CLAUDE.md` (mục "Catalogue ẢNH bobig-power 2026").
