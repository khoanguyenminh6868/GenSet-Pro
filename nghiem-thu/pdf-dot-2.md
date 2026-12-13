# PDF đợt 2 — penlucky, long-gen, uleengen, mecca-power (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- PR nháp **#1626** `pdf-dot-2/bang`, SHA cuối **50a5828c75405a88bacf16e06ed2e72016fbbd19**, base `main` 8f94f707 — XONG, chờ soát. Một PR cho cả 4 NCC. cgm-italia: CHƯA làm (mục 5, bàn giao).
- Hạ tầng mới: `suppliers/catalog-text.mjs` đọc catalog nhiều model từ CHỮ đã lưu (không cần PDF); dấu nhận = mọi dòng tiêu đề của từng mục, nguyên văn. Dòng giữ khi đúng số ô tiêu đề + đúng dạng cột + số trong model khớp công suất; dòng đã có trên web không thêm.
- penlucky catalog: **14 dòng mới** (dòng PLR: động cơ R485 / R490 / R4100D / R6105AZLD…, đầu phát SWT…), 139 dòng đủ ô đã có trên web, 232 dòng bỏ (129 sai số ô, 96 mảnh dòng PDF tách, 7 lệch cột).
- long-gen Product-catalogue: **0 dòng mới** — 240 dòng đủ ô đều đã có trên web; 204 bỏ (gồm 18 dòng "N/A" ở prime, cả trang Yanmar / Kubota / FPT bị PDF tách dòng, dòng có chữ cột trái chen vào).
- Tờ một tổ máy (3 mẫu mới `longgenLG` / `uleenGF` / `meccaTD`, dấu nhận riêng, test: không nhận tờ của NCC nào khác): long-gen 2 / 2 (LGFS-187 cùng web; LGXL-17 LG490BD cấu hình riêng), uleengen 7 / 8 (5 model mới, 2 cấu hình riêng UW50GF WP4.1D66E200, UY30GFS Y4100D; tờ MTU 2000KVA không in tên tổ máy: không nạp), mecca 1 / 1 (MC110YT model mới).
- Kiểm: mã riêng catalog 140 giá trị / 28 bản ghi đúng ô của cột có nhãn hợp, mọi dòng là dòng nguyên văn của chữ PDF; tờ 274 giá trị có trong chữ tờ, 238 giá trị đúng nhãn → **0 sai**.
- spec-diff (gốc origin/main): **0 đổi**, 1 mất (WHI164D của bảng nhãn đọc cũ long-gen n1001, nay ở bản ghi tờ), 46 thêm, chỉ 4 NCC này; đảo vai 0; chuẩn hoá 0. verify 0 lỗi · quality --check qua · tab-to-may-so 0 lệch · test suppliers 3.046 đạt / 2 bỏ qua (1 lỗi mecca-specs đã sửa: test chỉ so trang n < 1000, đạt) · spec-norm 251 đạt.
- Top 30 (cùng bidhist 990 gói / 1.129 lượt): 181 lượt đổi (25 chỉ đổi chỗ), 436 dòng vào / 436 ra, **0 chưa giải thích**. 46 lần dòng mới của catalog / tờ vào top. Phần lớn do đầu phát mã khung trơn có số tờ uleengen: 274K +176, 184G +58, 274C +27 / −40, TAL-A42-G +23; động cơ Y4100D −28, R6105AZLD −11 / +1, YC6MK350L-D20 +12, BFM3C +11 / −1.
- Nguồn duy nhất (33 bản ghi, `.tsv` loại "nguồn duy nhất"): 22 mã mới chỉ catalog penlucky có (R485…, SWT184ES…), LG490BD, MC80; thông số chỉ tờ ghi: 274K / 184G / 274C / TAL-A42-G (altPhase, pf, ip, excit, vreg, freg), JE493DB-03 (asp, compr, speed, oil), BFM3C (asp, oil), NEF67TM4.S500 (weight).

**Câu cần Khoa quyết (kèm đề xuất)**
1. uleengen ghi đầu phát bằng mã khung trơn "274K", "184G", "274C" ("Stamford technology alternator Wattek/ | 274K": loại Stamford-clone, không gán hãng). Bản ghi gộp với "274K" của NCC khác (koten, jet…) và mở 176 dòng vào top 30. Giữ hay không dựng bản ghi đầu phát khi tờ chỉ ghi mã khung trơn không hãng? Đề xuất: **không dựng** (mã khung trơn là của nhiều xưởng khác nhau; số tờ uleen không nên tính cho 274K của NCC khác) — sửa nhỏ ở `uleenGF` nếu Khoa đồng ý.
2. uleengen tờ 25KVA in tên "UI25GF/S" (web có UI25GF và UI25GFS): đang nạp là model mới "UI25GF/S". Đề xuất: **giữ model riêng** (không chọn một trong hai tên).
3. Dòng PDF tách hai dòng / có nhãn trang chen đầu dòng (penlucky 225 dòng, long-gen ~180): theo brief đang bỏ. Có cho ghép khi soát bằng toạ độ chữ (`-bbox-layout`, cần tải lại PDF trên Actions)? Đề xuất: **chưa**, hầu hết dòng này đã có trên web.
4. LGFS-187: tờ ghi 120/150 kW/kVA prime, web 136/170 cùng động cơ NEF67TM4.S500: đang nạp cùng model (luật "cùng model + động cơ"). Đề xuất: giữ, hai nguồn cùng hiện.

## 1. Catalog từ chữ (`catalog-text.mjs`, n5001 penlucky)
- Mục penlucky (6): PLW 50 / 60 Hz (Leroy-Somer), PLC 50 / 60 Hz (Stamford), PLY 50 Hz, PLR 50 Hz (SURIRELLA). Tiêu đề ghi lại: `| Penlucky Model | Standby(KVA) | Prime（KVA) | Engine Model | Alternator <hãng> | Dimension mm Open Type | Dimension mm Soundproof Type`. Bộ đọc chung đọc: model, Standby / Prime kVA, động cơ, đầu phát, kích thước bản trần; "ISO 20’ft HQ" ở cột vỏ không là kích thước.
- Lỗi in giữ nguyên trong dòng đã có trên web (không thêm lại): "PLC688K | 688 | 6250" (bộ đọc bỏ công suất vì prime > standby). "PLC700Q | 3575 | 3250 | QSK19-G4" và "PLY200 | 2000 | 1875" bị bỏ (lệch ô / số model không khớp).
- long-gen (12 mục, `twin` cho DOOSAN / VOLVO / Yanmar 50 | 60 Hz cùng dòng): dòng "N/A | N/A" ở prime bỏ vì bộ đọc chung sẽ đọc standby thành "rated".

## 2. Tờ một tổ máy
- `longgenLG`: "| Set | LGFS-187 | 50Hz" / "| Diesel | Generating Set | LGXL-17 | 50Hz", công suất đầu tờ, động cơ đầu tờ phải = "Engine model" phần động cơ, kích thước + N.W. hai bản; bộ điều khiển HGM6120NC (LGHGM6120NC không là model: ghi chú).
- `uleenGF`: tên tổ máy chỉ ở chữ tờ (tên tệp ghi công suất + hãng; test so công suất + hãng tên tệp với tờ cho cả 7 tờ). Không đọc: "/224E" (UW50GF, ô đầu phát khác mẫu), kích thước dạng "| Overall | Size: …" tách ô.
- `meccaTD`: "17:01" (tỉ số nén), "Protection | 23" bỏ theo dạng; khối lượng không ghi bản: không đọc.

## 3. Top 30 (`do-gop.mjs`, gốc main 8f94f707 ↔ nhánh 50a5828c, bidhist tải 13/12)
| nguyên nhân | vào | ra |
|---|--:|--:|
| đầu phát có bản ghi mới | 230 | 43 |
| động cơ + đầu phát có bản ghi mới | 75 | 2 |
| động cơ có bản ghi mới | 26 | 43 |
| dòng của NCC đợt 2 (trần mỗi NCC: dòng web uleengen bị dòng 274K / 184G của chính uleengen đẩy ra, vd UP250GF 37 lượt) | 1 | 98 |
| ranh top 30 (lượt có dòng mới / có bản ghi mới vào, ra, đổi chỗ) | 104 | 250 |
| chưa giải thích | 0 | 0 |

## 4. Không làm (theo brief)
taihai-taizhou (chờ Khoa), tecnogen, generatordieselchina, tài liệu marine Weichai (penlucky 00-Weichai-Marine-Guide), long-gen Opreation-manual (chữ rỗng).

## 5. Bàn giao cgm-italia `2026-catalogo-industrial` (chưa làm)
- Trang hai cột đan nhau: dòng model trái "| 10P | 10 | 8 | 11 | 8,8 | 403A-11G" (PRP kVA / kW, LTP kVA / kW, dấu phẩy thập phân), sau đó các dòng "| M | 0 | 2 | 55 | B20 | 360 | 1400x700x1400 | C20 | … | 30F | 30 | 24 | 33 | 26,4 | S8000 AM1" có MODEL CỘT PHẢI chen vào cuối. Cần đọc tiêu đề cột từng trang; dòng M / E là bản vỏ (B20 / C20) — xét có nạp không. cgm có luật riêng `GP_CGM_TONG` (bảng tổng ≠ tờ riêng): đối chiếu trước khi nạp. PR riêng.
- Cách chạy: `node suppliers/catalog-text.mjs <id> --text /…/pdf-dot-1b/text/<id> --accessed 2026-12-12 --log <log>` (thêm mục vào `CATALOG_TEXT`); kiểm bằng `nghiem-thu/pdf-dot-2-script/catcheck.mjs`, so top 30 `topcmp2.mjs` (sửa danh sách NCC).
- Script phiên: `nghiem-thu/pdf-dot-2-script/` (run.sh cho tờ; catcheck / sheetlabel kiểm chữ + nhãn; sole nguồn duy nhất; topcmp2; tsv).
