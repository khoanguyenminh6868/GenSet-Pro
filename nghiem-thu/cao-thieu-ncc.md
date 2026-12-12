# NCC có dấu hiệu cào thiếu (12/12/2026, phiên trình cào, PR #1478)

**Kết luận:** 49 NCC có ít nhất một dấu hiệu (danh sách đủ: `cao-thieu-ncc.tsv`). CHƯA cào lại NCC nào. Nên cào lại không giới hạn
trang (supplier-crawl.yml trên GitHub Actions, từng NCC) theo thứ tự ở bảng dưới; nhóm "bộ đọc" cào lại không giúp.

- Dấu hiệu đo được từ dữ liệu trong repo (không có log số trang đọc của các lượt cào trên máy Windows):
  `tran150` = số trang CÓ BẢNG ≥ 40 (lượt cũ dừng ở 150 trang ĐỌC, kể cả trang không bảng; ≥ 100 là gần chắc chạm trần),
  `tran60` = đọc đủ 60 trang ở lượt Chromium 09/11/2026 (log run 42684019815), `mot-hang` = ≥ 85 % bản ghi động cơ có hãng
  là một hãng (không tính NCC hãng động cơ), `pdf-anh` = tờ PDF ảnh trong `datasheets/_scans.json` chưa OCR.
- "Còn link chưa đọc" KHÔNG đo được khi chưa cào lại: từ PR #1478 dòng kết quả của `crawl-specs` ghi "CÒN N link chưa đọc".
- Số tờ PDF đã biết = tờ đã đọc (nguồn 1001+) + tờ ảnh chưa OCR. Keypower: theo bàn giao còn ~900 tờ chưa tải (`keypower-ban-giao.md`).

| # | NCC | Dấu hiệu | Trang có bảng | Model động cơ / tổ máy | Tờ PDF đã đọc + ảnh | Vì sao đứng đây |
|---|---|---|---|---|---|---|
| 1 | keypower | tran150, mot-hang, pdf-anh | 100 | 99 / 71 | 0 + 59 (≈ 900 chưa tải) | web có 965 máy, 17 hãng; đang có 100 bảng, toàn Yuchai |
| 2 | powerpack | tran150 (126) | 126 | 124 / 126 | 0 | 126 trang có bảng: gần chắc dừng ở 150 trang |
| 3 | koten-power | tran150, pdf-anh | 77 | 304 / 430 | 20 + 75 | nhiều model + 75 tờ ảnh |
| 4 | zhengchi-power | tran150 | 62 | 490 / 471 | 0 | nhiều model nhất nhóm |
| 5 | elitech-power | tran150 | 72 | 270 / 485 | 1 | |
| 6 | eastern-lion-fuan | tran150 | 49 | 365 / 396 | 0 | |
| 7 | ettes-power | tran150 | 49 | 250 / 403 | 0 | |
| 8 | pingchang-yangzhou | tran150 | 69 | 197 / 130 | 0 | |
| 9 | acepow-fuan, bobig-power, aoke-yangzhou, camda-generator | tran150 | 41–54 | 137–200 | 0 | |
| 10 | powerzoo, yongcai-elecmama, genlitec, jiuan-power | tran150 | 57–78 | 40–92 | 0–24 | |
| 11 | aosif | pdf-anh | 23 | 495 / 523 | 134 + 65 | 65 tờ ảnh (cần OCR, không cần cào) |
| 12 | suneco-linyi, stone-power, sunkings, fengmao-weifang, byc-power, honto-power, sutong-fujian, cldj-fujian, sunny-weifang, beidou-yangzhou, eastpower-genset, longhong-foshan | mot-hang | 0–29 | 15–126 | 0 | phần lớn chỉ 1–4 trang có bảng: cần xem site có hãng khác không (rẻ) |
| 13 | pramac, jcb-power, isuzu-motors, aksa-power, generac, volvo-penta, mtu-rolls-royce, deutz-ag, baudouin | tran60 | 0–21 | 0–155 | 0–17 | site dựng bằng JS, lượt Chromium dừng ở 60; lợi chưa rõ |

Không nên cào lại (nhiều trang, ít / không bản ghi: bộ đọc, không phải trình cào): haut-power 77 → 1, teksan 73 → 13 (+3 tờ ảnh),
ronsun-power 59 → 5, younes-bros 58 → 1, dianbida 53 → 0, endress-stromerzeuger 52 → 12, mpmc-powertech 44 → 30, astra-fuan 50 → 44 (0 hãng).

**Câu cần Khoa quyết:** cho cào lại nhóm 2–10 (15 NCC) trên GitHub Actions, mỗi lượt một NCC, không giới hạn trang, rồi mỗi NCC
một PR dữ liệu nháp? Đề xuất: có, bắt đầu powerpack và koten-power (lớn, chưa có phiên khác giữ); keypower để phiên Keypower.

## Chi tiết

### Cách đo
Script phiên (không commit) đọc `suppliers/cn/*.json` của nhánh `fix/crawl-chia-luot` (trùng `main` ở phần dữ liệu), dựng bản ghi bằng
`GenbidCatalog.fromSupplier`, đếm: nguồn trang (`isPageNo`), nguồn tờ (`isSheetNo`), mục `_scans.json`, khoá động cơ / đầu phát /
tổ máy (`keyOf`), hãng đầu tiên của bản ghi động cơ. Bỏ hồ sơ không website, `incomplete`, `controller_maker`.

### Hạn chế
- Ngưỡng 40 / 100 trang có bảng là ước lượng: không biết NCC đó đọc bao nhiêu trang không bảng. NCC dưới 40 trang vẫn có thể
  đã chạm trần (site nhiều trang tin / danh mục). Chỉ lượt cào lại mới cho số "CÒN N link".
- "mot-hang" đúng cả khi NCC chỉ bán một hãng (suneco-linyi, fengmao Cummins; honto, sutong Perkins): cần mở trang chủ xem.
- Tờ PDF không ảnh mà `crawl-datasheets` chưa tải (trần cũ 40 link / NCC) không có trong repo: không đếm được. Không NCC nào có đúng
  38–40 tờ (dấu hiệu chạm trần cũ).

### Cột của `cao-thieu-ncc.tsv`
id, role, website, dau_hieu, trang_co_bang, to_pdf_da_doc, to_pdf_anh_chua_ocr, model_dong_co, model_dau_phat, to_may,
hang_dong_co_top4 (số bản ghi), accessed_trang_moi_nhat.
