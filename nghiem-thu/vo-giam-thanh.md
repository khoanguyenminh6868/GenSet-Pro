# Vỏ giảm thanh: chữ trên màn, đọc 4 bố cục, Gợi ý theo đúng bản (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận: XONG cả ba PR nháp (không merge).**
- **PR 1 #1515 XONG, đã được merge vào main (acfe9a21)** (nhánh `claude/vo-giam-thanh-chu`, SHA 0ecab98e; CI suppliers / web / server xanh): chữ trên màn
  "Bản trần" → **"Máy trần"**, "Bản vỏ (cách âm)" → **"Máy có vỏ giảm thanh"**, "Không ghi bản" → **"Không ghi máy trần hay máy có vỏ giảm thanh"**;
  ghi chú thiếu "nguồn không ghi máy trần hay máy có vỏ giảm thanh" (tab Tổ máy, hồ sơ NCC, `spec-std.js`); lý do "Code chưa so" của Gợi ý cấu hình
  ("là số của máy trần" / "là số của máy có vỏ giảm thanh" thay chữ khoá trơ "bản open" / "bản enclosed"). Khoá dữ liệu `open` / `enclosed` và chữ nguồn không đổi.
- **PR 2 #1519** (nháp, nhánh `claude/vo-giam-thanh-doc`, SHA 4d1e9bdd0b7a94bb554bd78a257d55419e21e1bd (gộp main fae41787 + nhãn genset_type + dropspec SV500); CI suppliers / web / spec-diff / server xanh):
  đọc 4 bố cục bằng danh sách TƯỜNG MINH `ENC_LAYOUTS`, chỉ thêm `encSpecs` (bản chuẩn). Bản chuẩn: **1.650 giá trị thêm, 0 mất**, 40 giá trị cũ
  đổi (39 kích thước chỉ thêm `enclosure: open`, 1 khối lượng giữ số, đổi `src` sang dòng sớm hơn ghi cùng số); 9.886 / 9.890 doc y hệt; model có đủ
  hai bản **2.347 → 2.743** (shunfeng +71, rise +33, long-gen +30, xinhengxin +262). Truy nguồn 1.650 / 1.650 đúng ô, đúng tiêu đề.
- **PR 3 #1520** (nháp, nhánh `claude/vo-giam-thanh-goi-y`, SHA 70bf18206f186c398397c0d839ee2ce428a0117f (mã 393a37a0 + gộp nhánh PR 2), **xếp trên #1519**: base = nhánh PR 2; CI suppliers / server xanh): `khoaRules` so khối lượng /
  kích thước / độ ồn với ĐÚNG bản HSMT đòi; nguồn chỉ có số bản kia → "xác nhận khi đặt hàng", không mượn số. **Top 30 do-gop main ↔ nhánh: 1.016 / 1.016
  lượt giống từng byte** (892 gói, cùng bidhist + cn, 0 lỗi): không dòng vào / ra / đổi hạng (`candidates` không đọc ba trường này; `khoaRules` chạy sau agent).

**Câu cần Khoa quyết (kèm đề xuất):**
1. ~~Nhãn `genset_type`~~ ĐÃ LÀM (Khoa duyệt qua điều phối 12/12): "Loại máy (máy trần / máy có vỏ giảm thanh, cố định / di động)" ở `spec-fields.json` + `web/to-may.js`, commit riêng fd7ba67b trong #1519; bộ tìm giá trị một nguồn chỉ dùng id / key / type, không dùng chữ nhãn; doc bản chuẩn không chứa nhãn (hash không đổi).
2. ~~SV500 41149 kg~~ ĐÃ LÀM (Khoa quyết 12/12): `dropspec` tường minh shunfeng n101 SV500 `keys: ["weight"], builds: ["open"]` (dropspec nay nhận `builds`: chỉ bỏ giá trị của bản đó); bản chuẩn bỏ trống khối lượng máy trần, giữ 6480 kg máy có vỏ; test trong `vo-giam-thanh-bo-cuc.test.mjs`. Bản chuẩn: 1.650 → 1.649 giá trị thêm.
3. ~~Ô container~~ Khoa quyết GIỮ (12/12), không đổi gì: shunfeng SP-480…SP-1364 ô kích thước máy có vỏ "20′/40′标准集装箱" không đọc, nhưng khối lượng cùng tiêu đề "静音机组…重量" (7.848–17.520 kg)
   VẪN đọc là khối lượng máy có vỏ (8 dòng); long-gen tương tự (khối lượng cạnh "40HQ" / "20\" container"), đúng brief (c). Đó là khối lượng máy
   đặt trong container, không phải vỏ cách âm riêng. Đề xuất: giữ (chữ nguồn), như soát #1498 câu 2.

4. (PR 3) Các quy tắc tôi tự đặt trong `buildAsked` / `khoaRules` — ĐIỀU PHỐI ĐÃ NHẬN CẢ 8 (12/12):
   a. Bản HSMT đòi đọc từ CHÍNH mục + mục "Vỏ cách âm" (canopy) + "Loại tổ máy" (genset_type); không đọc các mục khác (vd "Cấp bảo vệ vỏ IP23" của đầu phát).
   b. Chữ "máy có vỏ": "vỏ" + cách âm / giảm âm / giảm thanh / chống ồn, canopy, soundproof, sound attenuated, silent type. "giảm âm" / "cách âm" KHÔNG kèm "vỏ"
      không tính (bộ giảm âm ống xả, phòng cách âm); riêng đường cũ vẫn giữ luật cũ của chính mục ("cách âm" trơ).
   c. Chữ "máy trần": máy trần, loại / kiểu / khung trần, open type / frame / skid. Chưa tính "không vỏ" (dễ lẫn với "không yêu cầu vỏ").
   d. Chữ có "không yêu cầu / không cần / không có / không kèm / không bắt buộc / tùy chọn / option" → bỏ cả mục đó; HSMT nêu cả hai bản → không xét bản.
   e. Chỉ khi HSMT có trần (≤ / tối đa) và không ghi ±; số cố định giữ luật cũ ("số cố định, có thể chép từ một model").
   f. Dòng có số chưa rõ bản cùng số bản kia → như cũ (không nói "nguồn chưa ghi"), vì số chưa rõ bản có thể là của bản HSMT đòi.
   g. HSMT đòi bản ở mục riêng + dòng chỉ có số chưa rõ bản → không so (trước đây so). Áp cho khối lượng / kích thước, không cho độ ồn (như luật cũ).
   h. Đúng bản có hai số khác nhau (hai dòng nguồn) → không quyết, giữ check của agent.

---

## PR 3 — Gợi ý theo đúng bản (#1520)
- Mã: `suppliers/config-bot.mjs` `buildAsked`, `BUILD_VI`, `rowBuilds` (specs + encSpecs của dòng `uses` trong `build()`, bản từ spec-norm `encOf`;
  `normFig` nhận `s.build`), khối mới trong `khoaRules` trước luật "không có số → xác nhận khi đặt hàng"; đường cũ dùng `asked` (câu 4g).
- Hành vi (test `suppliers/vo-giam-thanh-goi-y.test.mjs`, dòng thật long-gen): LGXL-11 (400 kg trần / 600 kg vỏ), HSMT "≤ 500 kg" + "có vỏ cách âm" → KHÔNG ĐẠT
  "600 kg (máy có vỏ giảm thanh, KG (silent))"; HSMT "máy trần" → ĐẠT 400 kg; HSMT không nêu → không đổi (như main). LGMS1815 (kích thước vỏ "40HQ"):
  HSMT đòi vỏ → "xác nhận khi đặt hàng: nguồn chưa ghi kích thước của máy có vỏ giảm thanh … không dùng số của máy trần"; đòi trần → so 6150*2150*2400.
- Bồn: hôm nay Gợi ý không so số bồn (reqcodes `fuel_tank: "order"` = xác nhận khi đặt hàng): không đổi. Độ ồn: so theo bản khi dòng có độ ồn ghi bản
  (hiếm; đa số độ ồn không ghi bản → như cũ).
- Đo top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs` main e17f3b17 ↔ nhánh 393a37a0, cùng bidhist (1.630 doc, tải 13:43Z, lưu ngoài git) + cùng
  `suppliers/cn` của main: 892 gói, 1.016 lượt, 0 lỗi; `cmp` hai tệp 130.964.702 byte: giống từng byte (md5 e3ba9b0e…). Không có dòng nào vào / ra / đổi hạng
  nên không có gì phải giải thích. Lưu ý: do-gop đo `candidates`; `khoaRules` là bước chấm sau agent (cần chạy Gợi ý thật trên bot để thấy check đổi).
- Kiểm: `node --test suppliers/*.test.mjs` 2.779 (2.777 đạt, 0 lỗi, 2 bỏ qua); `verify` 0; `quality --check` đạt; `spec-diff` (so nhánh PR 2) 0 khác;
  `tab-to-may-so` lệch 0; web node 316 / 316.

## PR 2 — đọc 4 bố cục (#1519)
- Mã: `web/catalog.js` `ENC_LAYOUTS` + `encLayoutValues` + `encLayouts` (gọi sau `encMerge` trong `fromSupplier`, cả NCC không qua lượt hai).
  Khoá mỗi mục = NCC + n + MỌI dòng tiêu đề nguyên văn + số ô của dòng; mỗi ô `[ô, khoá, bản, nhãn nguyên văn]`. Ô sai dạng / container / "/" bỏ
  riêng ô đó; ô ghép xinhengxin chỉ khi đúng "D x R x C / số"; giá trị bản ghi đã có phải khớp đúng một ô (khác → bỏ cả khoá); khoá bị
  `ROW_EXCEPTIONS` drop / fix / flag không thêm; chặn `likely` (dải chung).
  - (a) shunfeng 4 bảng (n101–104): tiêu đề "开架机组尺寸(mm×mm) 重量 (kg)" phủ ô 7–8, "静音…" ô 9–10 (dòng 11 ô). Nhãn = tiêu đề nguyên văn (spec-norm ra mm / kg).
  - (b) rise-power n110 / n120 (4 bảng): ô 5–8 của dòng 9 ô (dòng 8 ô RDL560-60 không đọc). Nhãn "Dimension" / "Weight" (nguồn không ghi đơn vị → thiếu đơn vị).
  - (c) long-gen 7 dạng tiêu đề (n102, 106×2, 107, 109, 110×2): CHỈ dòng có ô container ở cột kích thước máy có vỏ.
  - (d) xinhengxin 3 dạng (n105; n106–121 trừ 112; n112). Ô vỡ "1350x750x10501469", "4100x15002100/4706" bỏ; XHX-D550 (11 ô, thừa "|") bỏ.
- Đo main e17f3b17 ↔ nhánh (mọi NCC, mọi bản ghi): `fromSupplier` 66.128 / 66.128, ngoài `encSpecs` giống từng byte; `encSpecs` khác 563 bản ghi,
  chỉ 4 NCC, 0 giá trị mất. `build()` md5 bỏ `encSpecs` y main (danh mục / Gợi ý không đổi đầu vào).
- Bản chuẩn: mới 1.650 = shunfeng 281 (kích thước trần 73 / vỏ 64, khối lượng 73 / 71), rise 136 (34 × 4), long-gen 90 (kích thước trần 34,
  khối lượng trần 23 / vỏ 33), xinhengxin 1.143 (283 / 283 / 288 / 289). Danh sách đủ: `vo-giam-thanh.tsv` (doc, model, trường, giá trị, điều kiện, raw, nguồn).
- Truy nguồn bằng script riêng (đọc `suppliers/cn` + tiêu đề, không dùng bộ đọc): 1.650 / 1.650 đúng ô, đúng (trường, bản).
- Hợp lý: 789 cặp cùng dòng, 2 ngược (chữ nguồn): SC-300 trần 4495 > vỏ 4200; SV500 41149 (câu 2).
- spec-diff `--gate`: 0 đảo vai; "cần soát tay 145" = khối lượng shunfeng (bản ghi không có công suất nên công cụ không tự xác nhận); kiểm tay
  kg / kVA theo ô công suất của chính dòng: 145 / 145 trong 2,5–150.
- Kiểm: `node --test suppliers/*.test.mjs` 2.773 (2.771 đạt, 0 lỗi, 2 bỏ qua; test mới `vo-giam-thanh-bo-cuc.test.mjs` 12 ca; ca âm cũ #1498 đổi
  theo quyết định mới); `verify` 0; `quality --check` đạt; `tab-to-may-so` lệch 0; web node 316 / 316; Playwright cat-saved + tab-to-may + spec-std* +
  sup-gensets 91 / 91; CI xanh.

## PR 1 — chữ trên màn (#1515)
- `web/to-may.js`: `ENCLOSURE` = { open: "Máy trần", enclosed: "Máy có vỏ giảm thanh" }, `ENC_NONE` = "Không ghi máy trần hay máy có vỏ giảm thanh", tiêu đề khối
  "Kích thước, khối lượng, độ ồn (theo máy trần / máy có vỏ giảm thanh)", `MISSING.enclosure`. Điều kiện trong ghi chú (`condText`) viết thường "máy có vỏ giảm thanh".
- `web/spec-std.js` `FIG_MISS.enclosure` (hôm nay màn Thông số chưa có trường mang điều kiện này; thêm để không bao giờ hiện chữ khoá trơ).
- `suppliers/config-bot.mjs` `NORM_VI` (lý do "Code chưa so: số của dòng tổ máy …"): chỉ chữ ghi chú; điểm, trạng thái không đổi. `normWhyVi` xuất ra để test.
- `index.html`: không có chữ trần / vỏ nào của hai bản (chỉ "vỏ cách âm" là HẠNG MỤC báo giá / chi phí: không phải tên bản, không đổi).
- Kiểm: `node --test suppliers/*.test.mjs` 2.752 (2.750 đạt, 0 lỗi, 2 bỏ qua); `web/test/*.test.mjs` 316 / 316; Playwright `tab-to-may` + `spec-std*` 64 / 64;
  `verify.mjs` 0; `quality --check` đạt; `spec-diff git:origin/main . --gate` 0 khác; `tab-to-may-so.mjs` mọi nhóm lệch 0; CI xanh.
- Ảnh (máy tính 1280 + điện thoại 390, hosem-power A-C633 có đủ ba đầu dòng, awt AWT-P379): `vo-giam-thanh-*.png` cạnh báo cáo. Chữ dài nhất
  "Không ghi máy trần hay máy có vỏ giảm thanh:" xuống dòng gọn trong ô; kiểm tự động: không ô `.tmval` / `dd` / `dt` nào tràn, trang không cuộn ngang.
