# Bản trần / bản vỏ đủ hai bản (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận:** xong trên PR NHÁP #1498 (nhánh `claude/tran-vo-du-hai-ban`, đầu nhánh fe53b148, từ origin/main 264f8307). Không merge.
Bản chuẩn nay giữ ĐỦ bản trần + bản vỏ khi dòng bảng ghi cả hai cột của cùng trường, mỗi giá trị kèm `cond.enclosure` theo đúng tiêu đề.
- **Model tổ máy có đủ hai bản** (khối lượng hoặc kích thước) trong bản chuẩn: **23 → 2.347** (23 NCC; khối lượng 23 → 1.408, kích thước 23 → 2.279).
- **Giá trị cũ mất / đổi số: 0.** `specs` của `fromSupplier` giống từng byte trên 65.301 / 65.301 bản ghi; `build()` md5 (bỏ `encSpecs`) y main.
  Bản chuẩn: 9.848 / 9.870 doc y hệt; 22 doc tổ máy đổi, CHỈ `weight` / `dimensions`: **4.109 giá trị thêm**, **2.630 giá trị cũ chỉ thêm
  `cond.enclosure`** (số, raw, nguồn y cũ; bỏ `enclosure` khỏi `missing`) — giải thích ở "Giá trị cũ đổi điều kiện". Doc động cơ / đầu phát / BĐK y hệt.
- **Gợi ý cấu hình / chấm / màn Thông số không đổi**: top 30 `do-gop` 995 lượt main ↔ nhánh cùng bidhist: **995 / 995 giống từng byte**
  (config-bot, `modelFacts`, `khoaRules`, danh mục đọc `specs`; chỉ `spec-standard.mjs` đọc `encSpecs`).
- **Danh sách nghi 1.011 model** (1.389 dòng model × trường, `tab-to-may-tran-vo.tsv`) đo lại: **553 đủ hai bản** ở mọi trường nghi; **134 nguồn
  thật chỉ có một bản** (ô bản vỏ "/" awt 78 dòng, tên container "ISO 20'ft GP" / "40HQ" 46, "—" / trống kaihua 49); **1 ô nguồn hỏng**
  (AWT-P379 kích thước trần "3350*12002000": để chưa đọc, khối lượng đủ 3300 / 4600); **323 bố cục chưa đọc** (xinhengxin 221 ô ghép
  "2300x850x1300/1300", shunfeng 135 dòng = 72 khối lượng + 63 kích thước, tiêu đề phủ hai ô, long-gen 30 dòng ô container chặn lượt đọc) — phần 2 của `.tsv`.
- **Quét toàn bộ NCC** (không chỉ 6): 24 NCC có thêm giá trị (20 NCC ngoài danh sách nghi: shengfeng-fuan, excel-power, wintpower, rise, bobig, jet, penlucky, sr-genset,
  victory, gtl, kachai, weiman, keliang, kanpor, jinlongteng, longkai, previa, gb-power, hosem, changchai; gb-power bảng nhãn không ghi tên tổ máy nên chưa có doc tổ máy). Bảng nêu cả hai bản mà vẫn chưa đủ: phần 3.
- **Không gán ngược:** test dòng thật cả bảng ghi bản vỏ TRƯỚC (wintpower "Genset canopy data | Genset open data", jinlongteng "Silent … | Open …");
  kiểm tự động 6.831 cặp: 31 cặp bản trần > bản vỏ, đều là số nguồn tự ghi (vd penlucky PLY200 "2550*950*15550", victory V680C 7100 / 4150) — phần 4.
- **Kiểm:** test mới `suppliers/tran-vo-du-hai-ban.test.mjs` 17 ca (dòng thật + ca âm, gồm weiman GF-240, keliang WT-C1400, penlucky "ISO 20’ft GP" do điều phối gửi); suppliers 2.739 đạt / 0 lỗi; `verify.mjs` 0 lỗi; `quality --check`
  đạt; `spec-standard-check` 1 ca "H 级" (SC314G300D7) có sẵn y hệt trên main; spec-diff: 0 đảo vai, chuẩn hoá 0 đổi, 2 giá trị cần soát (dưới);
  web node 33 / 0; Playwright cat-saved + tab-to-may + spec-std 45 / 45. CI fe53b148: suppliers, web, spec-diff, server xanh.
- **Chi phí:** lần dựng danh mục đầu (Node) 7,6–9,1 s → 8,9–10,9 s (+~1,3–1,8 s: 50 NCC có bảng hai bản được đọc lần hai). Bản lưu (IndexedDB) đổi khoá
  vì băm `catalog.js` đổi: lần mở đầu sau deploy dựng lại như mọi lần đổi `catalog.js`.

**Câu cần Khoa quyết (kèm đề xuất):**
1. kachai-hangzhou n2005 SPI/U24M (30 kVA): ô bản vỏ "10000" kg (bản trần 750) — nguồn gần như chắc gõ thừa số 0. Đề xuất: `dropspec` riêng ô đó (ngoại lệ dòng), không sửa số.
2. Bố cục còn chưa đọc (đề xuất mỗi cái một việc riêng, đo top 30 nếu đụng `specs`): (a) shunfeng "开架机组尺寸(mm×mm) 重量 (kg)" một tiêu đề phủ hai ô (135 dòng);
   (b) rise-power n110 / n120 "Dimension | Weight" phủ "Open | Sound Proof | Open | Sound Proof" (33 dòng); (c) long-gen ô "20\" container" / "40HQ" làm lượt đi dừng
   nên khối lượng bản vỏ 10000 không đọc (30 dòng); (d) xinhengxin ô ghép "kích thước/khối lượng" (221 dòng) — brief cấm tách, đề xuất giữ.
3. Gợi ý cấu hình chưa dùng bản thứ hai (HSMT đòi bản có vỏ thì `khoaRules` vẫn chỉ thấy một số). Đề xuất: việc riêng, đo top 30.

---

## Cách làm (mã)
- `web/catalog.js`: lượt đọc thường KHÔNG đổi. NCC có bảng (tiêu đề / dòng, kể cả `HEADER_LINES`) nêu cả chữ trần lẫn vỏ được đọc lần hai với
  `encRead` (biến tạm trong một lần gọi `fromSupplier`): khoá trùng = khoá + bản (`encId`, `dupKey`); `walkedSpecs` dùng khoá ghép nội bộ (`rkey` = khoá thật);
  `lined` so cả bản. `encMerge` ghép bản ghi hai lượt theo (n, bảng, dòng, vai, model, tổ máy, cột, dòng nguồn); `encExtra` mỗi khoá: lượt hai phải giữ MỌI giá trị
  lượt một (cùng nhãn + ô; nhãn khác thì đúng một giá trị trùng chữ ô — jet "Weight" / "Kg"), mỗi giá trị một bản, các bản khác nhau; nhãn cũ tự ghi bản khác → bỏ khoá.
- Bản: chữ tiêu đề (`buildOf` = bản sao OPEN / SILENT của `enclosureIn` ở spec-norm, test so) + cấu trúc (`lineBuilds`): ô chỉ ghi bản cạnh ô kích thước
  ("Dimension mm Open Type | Soundproof Type"); khối cùng khoá trên một dòng ("Open Type Size | Weight | Silent Type Size | Weight"); khối lượng ngay sau ô chỉ ghi bản ("Open type | Weight | Silent type | Weight", shengfeng); dòng bản liền nhau trên dòng khoá
  hai tầng (block i ↔ ô bản i); `encSpan`: "Dimension" phủ "OPEN | SILENT" khi dòng có đúng m ô kích thước liền nhau bắt đầu từ ô lượt một đọc. Còn lại: không bản.
- `web/spec-norm.js` `encOf`: `spec.build` (chỉ giá trị `encSpecs`). `suppliers/spec-standard.mjs` `withEnc`. `suppliers/spec-diff.mjs`: "khoá@bản".

## Giá trị cũ đổi điều kiện (2.630, phần 1 `.tsv` dòng "cũ (không còn y hệt)")
Mọi mục ghép được với mục mới cùng doc#model + trường + số + raw; khác duy nhất: `cond.enclosure` undefined → open / enclosed và bỏ "enclosure" khỏi
`missing` (828 khối lượng thiếu basis, 646 kích thước thiếu thứ tự + đơn vị, 536 không còn thiếu gì, 300, 195, 124). Nguồn: tiêu đề hai tầng (gtl, victory, rise,
kachai, jet, wintpower, excel "OPEN | SILENT", bobig, longkai, previa, keliang, jinlongteng). 1 mục gtl-power DCW150T5 (hai dòng nguồn cùng model): 1900 kg là bản
vỏ của dòng 2 và bản trần của dòng 3, nay tách hai mục theo bản.

## Cần soát tay (spec-diff)
kachai n2005 SPI/U24M weight@enclosed 10000 (2 bản ghi động cơ + đầu phát cùng dòng): xem câu 1.

## Cách đo / tái lập (script ở phiên, không commit)
fromSupplier main ↔ nhánh mọi NCC; `spec-standard --out` hai bên + so từng doc / model / mục; `do-gop.mjs` hai bên `--save-bidhist` / `--bidhist`;
`spec-diff git:origin/main . --gate`; phân loại danh sách nghi theo chữ ô nguồn.

## Ca điều phối gửi thêm (soát #1490, `soat-1490-tran-vo.tsv` cận trên 1.455 model)
- weiman GF-240: nay khối lượng 2130 (trần) / 2920 (vỏ) + kích thước 3280*1050*1750 / 3900*1400*2260, mỗi giá trị có bản (test).
- penlucky / weiman / keliang / jinlongteng / shengfeng: đều trong phép quét mọi bảng (phần 3 `.tsv`); shengfeng thêm luật "khối lượng ngay sau ô chỉ ghi bản" (19 dòng).
- Ca âm giữ đúng (test): penlucky "Soundproof Type = ISO 20’ft GP" không thành kích thước; keliang WT-C1400 chỉ một kích thước (ô kia "40HQ").
- shunfeng: 72 model / 135 dòng model × trường (72 khối lượng + 63 kích thước), đều chưa đọc (câu 2a).
