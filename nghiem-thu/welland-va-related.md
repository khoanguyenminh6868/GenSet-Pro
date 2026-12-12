# welland-va-related — Welland cột ESP lệch (PR #1512) + tablesOf bỏ "Related Products" (PR #1510)

**Kết luận:** hai PR nháp, CI xanh, gộp sạch, chưa merge. #1512: 594 / 594 bản ghi welland đọc đúng ESP kVA (dự phòng), số pha, 50 Hz; chỉ welland đổi.
#1510: dựng lại 970 / 970 trang keypower từ `sources/` = `cn/keypower.json` hiện tại; NCC khác chỉ mất dòng máy khác dưới "Related Products".
- Gốc đo: main `980c1e91` (sau #1493). PR #1512 đầu nhánh `fix/welland-cot-esp` = `27ff3e10`; PR #1510 đầu nhánh `fix/tablesof-related-products` = `61777c04`.
- **Nguyên nhân Welland (đúng như nghi):** tiêu đề `| | GenName | ESP kVA | Phases | Freq | …` mở bằng ô trống; dòng có ô "View" cuối không tiêu đề → hai bên
  cùng 11 ô nên luật có sẵn "ô trống đầu là ô lạc khi dòng NGẮN hơn một ô" (`titledPowers`, `rowSpecs0`) không áp; "ESP kVA" trúng ô số pha.
  Tần số null vì không bộ đọc chung nào đọc số trơ "50" dưới cột "Freq".
- **Sửa hẹp:** danh sách tường minh `LINK_TAIL` trong `web/catalog.js` (NCC + dòng tiêu đề nguyên văn + ô "View" + ô tần số). Luật chung KHÔNG đổi.
- spec-diff (tự chạy + CI): 66.128 → 66.128 bản ghi; 594 đổi (power 594, freq 594), CHỈ welland; 0 mất / 0 thêm; đảo vai 0 → 0; spec-norm 0 đổi.
  22 bản ghi `specs` chỉ đổi THỨ TỰ hai mục (emission / phase), cùng giá trị. Ghi chú mới trong "chưa đọc được": "ô liên kết cuối dòng…: bỏ" 0 → 642.
- **Quét kho tìm bảng cùng kiểu lệch** (công suất = đúng ô pha 1/3, Hz 50/60 hoặc xi lanh 1–20 dưới cột đó, số không có ở ô khác của dòng):
  30 bảng / 381 bản ghi; LỆCH THẬT chỉ welland (297 động cơ). waeta-fujian 53, haifeng-taizhou 16, taihai-taizhou 15: trùng số do tiêu đề gộp ô,
  đọc đúng. Rộng hơn: 37 NCC có tiêu đề mở bằng ô trống cùng số ô với dòng (rcg, long-gen, cgm-italia, westinpower…): ô trống là ô trên cột model, căn đúng.
- **Top 30 (do-gop, cùng bidhist 12:15:38Z, 875 gói / 995 lượt, 0 lỗi mỗi bên):** 93 lượt đổi, 902 y hệt, 0 lượt chỉ đổi thứ tự.
  - VÀO 272 dòng: welland 219 (main 0 dòng welland); 53 dòng NCC khác (green-power 21, cgm-italia 12, tecnogen 6, aj-power 4, genmac 4, ade 3, agg 3).
  - RA 231 dòng: cgm-italia 60, tecnogen 49, green-power 36, aj-power 18, agg-power 16, coelmo 12, lister-petter 10, 15 NCC khác ≤ 6.
  - Vì sao: MỌI dòng khác vào / ra có điểm Y HỆT hai bên (53 / 53 vào, 231 / 231 ra). 18 dòng ra vì xuống dưới dòng cuối mới; 213 dòng ra vì trần
    (mỗi hãng / chỗ hãng G7–EU–G20 / luật B chia model): welland (Perkins 93 dòng, Baudouin 62, Cummins 28, …) chiếm chỗ của cùng hãng, dòng NCC khác
    cùng hãng ra và dòng hãng khác được lấp. 25 lượt top dài thêm (nhóm vốn < 30 dòng).
  - 219 dòng welland: ESP = 1,10–1,40 × cỡ lượt (trung vị 1,13; mọi cỡ ghi kVA); Hz: 190 khớp HSMT, 29 lượt HSMT không ghi Hz, 0 lệch; hạng 1: 4 lượt
    (IB2400208175, IB2400229394, IB2400367420, IB2600308125), 2–5: 40, 6–10: 110, 11–30: 65. Welland chỉ có ESP (dự phòng); không suy prime, không quy đổi.
- **#1510:** `tablesOf` cũ ↔ mới trên MỌI 4.886 tệp nguồn trang cào: 94 trang đổi, chỉ MẤT dòng có lần xuất hiện đầu sau "Related Products", 0 thêm,
  thứ tự giữ: keypower 67 (2.565 dòng, đúng 67 trang #1493 cắt tay), elitech-power 26 (195 dòng máy liên quan; bản ghi 492 → 492, 0 đổi), engga n115
  (21 dòng "Medium Bus Drive Motor"; engga 0 bản ghi). Bảng thật sau chữ đó (victory 31 trang, uleengen 17, minsun 14, mingbang 7, hanyang 6, …): y cũ.
**Câu cần Khoa quyết** — 1. Merge #1512 (welland vào Gợi ý: 219 dòng / 93 lượt, 4 lượt hạng 1)? Đề xuất: CÓ sau khi điều phối soát top 30 (bảng phần B / C của tệp .tsv).
2. Dòng welland chỉ ghi ESP (dự phòng) mà vẫn vào lượt HSMT ghi cỡ không nêu mức (`candidates` có sẵn xét standby ÷ 1,1, không phải luật mới của PR):
   giữ như mọi NCC chỉ ghi dự phòng? Đề xuất: GIỮ (đổi luật dải là việc riêng, đụng mọi NCC).
3. Merge #1510? Đề xuất: CÓ (không đổi dữ liệu, không đổi web). Cào lại elitech-power sẽ xoá 195 dòng thừa (0 bản ghi đổi) — đề xuất cào khi tiện.

## Test / kiểm
verify 0 lỗi; `node --test suppliers/*.test.mjs` 2.739 (0 fail, 2 skip); web/test 310 / 310; spec-norm 251; quality --check không xấu đi; tab-to-may-so
0 lệch; CI #1512 (suppliers, web, spec-diff, server) và #1510 (suppliers, server) xanh, cả hai `mergeable: clean`.

## Chi tiết PR 1 (#1512)
- Mã: `web/catalog.js` — trong vòng dòng của bảng (sau khi dựng `cells`): nếu `LINK_TAIL` khớp NCC + `t.header[0]` nguyên văn, dòng cùng số ô với tiêu đề và
  ô cuối đúng "View" → bỏ ô cuối (note), đọc `freqCell` (ô 3 sau khi bỏ, "50"/"60" trơn). Sau đó luật cũ `!h[0] && h.length === cells.length + 1`
  (công suất) và `titles.slice(1)` (thông số) tự căn. `line` của bản ghi giữ nguyên văn (cả "View").
- Đã thử cách rộng hơn và bỏ: (a) bỏ ô trống đầu tiêu đề mọi bảng → 37 NCC có ô trống đúng trên cột model sẽ lệch; (b) bỏ ô trống đầu khi dòng bắt đầu
  bằng mã → `rowSpecs0` đặt `shift = 1` (tiêu đề 10 ô, dòng 11) làm lệch thông số. (c) "GenName" vào regex tiêu đề model sửa được công suất nhưng không
  tần số, và đổi luật chung.
- Tự kiểm 594 bản ghi (script ở phiên): standby kVA = ô 2 của dòng, pha = ô 3, tần số = ô 4 → 594 / 594.
- Test `suppliers/welland-cot-esp.test.mjs`: dòng thật `sources/welland-power/101.md`; mọi bản ghi `cn/welland-power.json`; NCC khác với cùng tiêu đề vẫn như
  cũ; dòng không có ô View như cũ; n104 dòng máy trong tiêu đề (`headerRows`).

## Chi tiết PR 2 (#1510)
- Mã: `suppliers/crawl-specs.mjs` `tablesOf`, nhánh "tờ một model" (chỉ khi trang không có bảng "|"): tờ của cả trang (`sheet(lines)`) mà có ≥ 1 dòng
  đứng TRÊN dòng "Related Products" → chỉ giữ những dòng đó; phần trên tự đủ một tờ thì như cũ; không dòng nào ở trên (menu / thanh bên) thì cả trang như cũ.
- Ngưỡng: thử ≥ 2 trước (92 trang đổi); ≥ 1 thêm elitech n112 (chỉ "Model: EPS400VVA-3S | 400kVA" ở trên, dưới là "Power(kVA): 125.0" của máy YTO)
  và engga n115 (dưới là động cơ điện khác) — cả hai đúng là máy khác nên giữ ≥ 1.
- Test `suppliers/tablesof-related.test.mjs`: keypower n10055 (KP-C687S prime N.A.), n241 (trang máy khí: không lấy "250kW" của HMT13F), dựng lại 970 trang
  = `cn/keypower.json`, tiêu đề trước tờ (menu) + victory n118 giữ bảng, phần trên đủ tờ như cũ. `suppliers/CLAUDE.md` cập nhật bẫy.
- Không cào mạng; không đổi `cn/`, `specs/`, `sources/`.

## Tệp `.tsv` cùng tên
Phần A quét bảng lệch (kèm kết luận từng bảng); B mọi dòng vào / ra top 30 (hạng, điểm, NCC, hạng / điểm bên kia); C 219 dòng welland vào (ESP, Hz, cỡ,
tỉ số); D 94 trang `tablesOf` đổi (dòng giữ / bỏ).

Bẫy mới: không có ngoài các mục đã ghi vào `suppliers/CLAUDE.md` (PR #1510).
