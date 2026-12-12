# Vỏ giảm thanh: chữ trên màn, đọc 4 bố cục, Gợi ý theo đúng bản (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận (đang làm, cập nhật sau mỗi PR):**
- **PR 1 #1515 XONG** (nháp, không merge; nhánh `claude/vo-giam-thanh-chu`, SHA 0ecab98e; CI suppliers / web / server xanh): chữ trên màn
  "Bản trần" → **"Máy trần"**, "Bản vỏ (cách âm)" → **"Máy có vỏ giảm thanh"**, "Không ghi bản" → **"Không ghi máy trần hay máy có vỏ giảm thanh"**;
  ghi chú thiếu "nguồn không ghi máy trần hay máy có vỏ giảm thanh" (tab Tổ máy, hồ sơ NCC, `spec-std.js`); lý do "Code chưa so" của Gợi ý cấu hình
  ("là số của máy trần" / "là số của máy có vỏ giảm thanh" thay chữ khoá trơ "bản open" / "bản enclosed"). Khoá dữ liệu `open` / `enclosed` và chữ nguồn không đổi.
- **PR 2 #1519** (nháp, nhánh `claude/vo-giam-thanh-doc`, SHA e1ca77ed = c795a6f5 + gộp main e17f3b17; CI suppliers / web / spec-diff / server xanh):
  đọc 4 bố cục bằng danh sách TƯỜNG MINH `ENC_LAYOUTS`, chỉ thêm `encSpecs` (bản chuẩn). Bản chuẩn: **1.650 giá trị thêm, 0 mất**, 40 giá trị cũ
  đổi (39 kích thước chỉ thêm `enclosure: open`, 1 khối lượng giữ số, đổi `src` sang dòng sớm hơn ghi cùng số); 9.886 / 9.890 doc y hệt; model có đủ
  hai bản **2.347 → 2.743** (shunfeng +71, rise +33, long-gen +30, xinhengxin +262). Truy nguồn 1.650 / 1.650 đúng ô, đúng tiêu đề.
- **PR 3**: đang làm (xem dưới).

**Câu cần Khoa quyết (kèm đề xuất):**
1. Nhãn trường `genset_type` "Loại máy (trần / vỏ cách âm, cố định / di động)" (tên trường trong `spec-fields.json`, tab Tổ máy hiện y chữ này) CHƯA đổi:
   nó là bản sao `spec-fields.json` (test so), tệp đó dùng chung cho bộ tìm giá trị một nguồn. Đề xuất: đổi thành "Loại máy (máy trần / máy có vỏ giảm thanh,
   cố định / di động)" ở cả hai nơi trong một PR nhỏ riêng nếu Khoa muốn; hiện trường này 0 giá trị trên màn.
2. shunfeng n101 SV500: ô khối lượng máy trần "41149" kg (máy có vỏ 6480, SV450 cùng bảng 3555): gần như chắc gõ thừa số. Giá trị MỚI do PR 2 đưa vào
   bản chuẩn (chữ nguồn đúng là 41149). Đề xuất: ngoại lệ dòng `dropspec` weight riêng dòng này (`encLayouts` tôn trọng `ROW_EXCEPTIONS`), không sửa số.
3. Ô container: shunfeng SP-480…SP-1364 ô kích thước máy có vỏ "20′/40′标准集装箱" không đọc, nhưng khối lượng cùng tiêu đề "静音机组…重量" (7.848–17.520 kg)
   VẪN đọc là khối lượng máy có vỏ (8 dòng); long-gen tương tự (khối lượng cạnh "40HQ" / "20\" container"), đúng brief (c). Đó là khối lượng máy
   đặt trong container, không phải vỏ cách âm riêng. Đề xuất: giữ (chữ nguồn), như soát #1498 câu 2.

---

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
