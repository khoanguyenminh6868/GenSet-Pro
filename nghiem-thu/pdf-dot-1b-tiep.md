# PDF đợt 1b tiếp — powerzoo + khảo sát đợt 2 (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Việc 1 powerzoo: XONG, PR nháp **#1616** `pdf-dot-1b-tiep/powerzoo` SHA cuối **7e373a8c8fb6b1680d7cb0948bb342b34c13a1f6** — XONG, chờ soát. Base `main` 28b59550; không đụng #1571 / #1572 / #1577 / #1578.
- powerzoo 801 tờ: **nạp 748** (693 cùng web, 44 model mới, 11 cấu hình riêng động cơ khác web); không nạp 53 = 33 tên tệp khác tên tổ máy / động cơ tờ in + 14 hai tờ cùng model + động cơ + 6 không đúng mẫu. Danh sách đủ ở `.tsv`.
- verify 0 lỗi · kiểm chữ mã riêng: 748 tờ, 20.309 giá trị, 0 thiếu (20 mã Deutz là hai ô kề nhau của một dòng) · kiểm nhãn / cột 16.777 giá trị 0 sai · spec-diff khác 0, mất 0, thêm 748, đảo vai 0, chuẩn hoá 0 · tab-to-may-so 0 lệch · test 3.284: 3.282 đạt, 0 lỗi, 2 bỏ qua.
- quality: ghi lại mốc — chỉ tỉ số nén mâu thuẫn 87 → 96 model quá ngưỡng, nhưng số model so được 571 → 722 (tỉ lệ 15,2 → 13,3 %); là số tờ in khác NCC khác, không phải lỗi đọc. Độ phủ doc tổ máy powerzoo 4 → 12 / 26 trường.
- Top 30 (cùng bidhist 990 gói / 1.129 lượt): 707 lượt đổi, 3.752 dòng vào / ra, **0 chưa giải thích** (động cơ có tờ 1.096 vào / 718 ra; ranh top 30 257 / 682; 173 lượt chỉ đổi chỗ).
- Việc 2 (đợt 2, 8 NCC): CHƯA làm PR nào — bộ nhớ phiên tới ngưỡng sau powerzoo. Đã khảo sát chữ cả 8 NCC (mục 3): thực tế chỉ 3 NCC có bảng nhiều model (penlucky, long-gen "Product-catalogue", cgm "catalogo-industrial"); uleengen / mecca / long-gen 2 tệp là tờ MỘT tổ máy; tecnogen (thông cáo báo chí) và generatordieselchina (tài liệu Cummins / Stamford chung) không có dữ liệu nạp; taihai 50 tờ là tờ "凯华公司" KH-… (câu hỏi 1).
- Cần phiên mới cho đợt 2 (bàn giao mục 4).

**Câu cần Khoa quyết (kèm đề xuất)**
1. taihai-taizhou: 50 tờ PDF trên trang taihai (host tzfdjz.com) là tờ của "凯华公司" model "KH-V100GF"…, không phải model TH-…GF của taihai. Nạp vào taihai (model mới KH-…), nạp vào kaihua-genset, hay bỏ? Đề xuất: **bỏ** (không gán hãng theo suy đoán; kaihua đã có tờ của chính kaihua).
2. powerzoo 14 tờ hai bản cùng model + động cơ (cùng tệp ở hai host CDN `rlrorwxhk…` / `jororwxhk…`, hoặc tải lại): đang không nạp (như câu 3 của pdf-dot-1b: superwatt / sanq). Đề xuất: như câu 3 cũ — cho nạp MỘT khi chữ hai tờ giống hệt (sửa chung `sheet-datasheets.mjs`).
3. powerzoo 11 tờ cấu hình riêng mà mã tờ in gần mã web (H460P5 "P158LC" ↔ web "DP158LC", H400P6 "P128LE" ↔ "DP128LE", Y12P5 "3TNV88-GGE" ↔ "33TNV88-GGE", I40P5 "JE493ZDB-02" ↔ "JE493ZLDB-02", C105P6 "6BT5.9-G2(QC86)" ↔ "6BT5.9-G2"…): theo luật câu 8 (b) là cấu hình riêng, không gộp mã gần giống. Đề xuất: giữ; soát mắt PDF khi có dịp (có thể một bên gõ sai).

## 1. powerzoo — bộ đọc `powerzooP` (catalog.js) + `NAMING.powerzoo` (sheet-datasheets.mjs)
- Mẫu tờ: trang 1 "| GENERATOR MODEL | B100P5"; "| Generator | PRP" + "ESP" trên "| Power | kW/kVA | 80/100 | 88/110" (PRP ô trước, ESP ô sau; 30 tờ "80/100." có dấu chấm, 26 tờ hai cặp chung một ô: cùng thứ tự, đọc như ghi); "| Rated speed | r.p.m. | 1500"; "| Available voltages | V | 380~415"; "| … | Frequency" + "| Hz | 50"; Phase; Cosφ; bảng "| OPEN | SILENT TYPE" + "TYPE" → "Dry weight" / "Fuel tank" hai bản. Trang 2 "Engine Specifications" (9 tờ "| Engine | Specifications"): hai cột đan dòng, nhãn ghi một lần.
- Không có đầu phát / bộ điều khiển (tờ không ghi model: "| ALTERNATOR | ALTERNATOR"): một bản ghi động cơ mỗi tờ.
- Số bỏ (ghi chú bộ đọc, `.tsv` phần "bỏ số"): 1.025 không đúng dạng (TBD / TBA, "17:01" ô ngày giờ Excel, điều tốc "E" / "M/E", nạp khí "TCA"…), 211 số trơ không đơn vị (khí xả, áp suất ngược, lưu lượng), 173 trái luật kiểm chéo (tiêu hao 100 > 75 > 50 %, kg/kVA, hình học xi lanh), 79 kW / kVA không khớp (vd "1100/137.5"), 8 không thấy tần số ("| Hz | 600" và 7 tờ SDEC P6 không dòng Hz), 3 dung tích không đơn vị.
- Không nạp vì tên (33): tờ in tên khác tệp ("KP-S625P", "S40P4", "V450P5" cho tệp V450P6…), tên tệp cắt ("B1250P+" ↔ B1250P5), hoặc động cơ tờ in ≠ động cơ tên tệp ("Y9P5（3TNV76-GGE）" in 3TNM68-GGE; "Y60P5（4TNV106T-GGE）" in 4TNV106-GGE; Deutz "BF6M1015CP-LA+G" ↔ G1A…).

## 2. Top 30 (gốc main 28b59550 ↔ nhánh 7e373a8c, `do-gop.mjs`, bidhist tải 06:40Z, dùng chung)
| nguyên nhân | vào | ra |
|---|---|---|
| động cơ có tờ powerzoo | 1.096 | 718 |
| ranh top 30 (điểm giữ nguyên; dòng có tờ vào / ra / đổi chỗ trong lượt) | 257 | 682 |
| chưa giải thích | 0 | 0 |
- 5 dòng tờ vào top ở 4 lượt (đều động cơ có tờ). 2 dòng web powerzoo đổi ở ranh: IB2300252125 H400P6 DP128LE (365 điểm, hoà ranh); IB2400060910 I40P5 JE493ZLDB-02 (197 điểm không đổi, bị dòng tờ I40P5 JE493ZDB-02 229 và Y40P6 4TNV98C/Z-GGE lên 229 đẩy ra).

## 3. Khảo sát đợt 2 (chữ ở `pdf-dot-1b/tai`, `pdf-dot-1b/text/<id>/`)
| NCC | tệp | dạng | đề xuất |
|---|---|---|---|
| penlucky | PENLUCKY-POWER-CATALOG (518 dòng) | bảng nhiều model sạch: "| PLW16.5/B1 | 16.5 | 15 | WP2.3D25E200 | TAL-A40-D | 1458*723*1058 | 2290*1060*1680" (Standby kVA, Prime kVA, động cơ, đầu phát LS, kích thước trần / vỏ); 00-Weichai-Marine-Guide là tài liệu Weichai | làm trước: bộ đọc bảng, kiểm số ô = số tiêu đề |
| long-gen | Product-catalogue (895) | bảng nhiều model "| LGCS-24 | 17 | 21 | 19 | 24 | 4B3.9-G11 | S0L2-G1 | WHI184ES | 1750*800*1350 | 750 | 2280*950*1510 | 1100"; BẪY lệch cột: dòng "| GENERATOR | LGCS-30 | …" thừa một ô đầu | bộ đọc bảng; dòng sai số ô bỏ + ghi |
| long-gen | CATALOGUE-GENSET-LGFS-187 / LGXL-17 | tờ một tổ máy (bảng điện áp "| 220/380V | 120.0 | 150.0 | 132.0 | 165.0 | 50 | 3 | 0.8 | 227.9") | bộ đọc tờ riêng (2 tờ); Opreation-manual rỗng |
| cgm-italia | 2026-catalogo-industrial (2.000) | bảng nhiều dòng mỗi model ("| 10P | 10 | 8 | 11 | 8,8 | 403A-11G" rồi các dòng "| M | 0 | …" / "| E | …"), dấu phẩy thập phân | khó nhất; tách riêng; rental / torri-faro (tháp đèn) / eco-power (pin) / portable: xét sau |
| uleengen | 8 tờ "…-diesel-generator-specification" | tờ một tổ máy "| GENERATOR | UC100GFS", "| Standby Power(50HZ) | 88KW/110KVA" | bộ đọc tờ (đợt 1 kiểu) |
| mecca-power | 1 tờ MC110YT | tờ một tổ máy "| Genset Model | MC110YT", "| Prime Power | 80KW / 100KVA" | bộ đọc tờ (1 tờ) |
| tecnogen | 4 tệp | thông cáo báo chí Hydrogen Flybrid | không nạp |
| generatordieselchina | 3 tệp | tài liệu Cummins / Stamford chung (ISO 8528-5, tp7070) | không nạp |
| taihai-taizhou | 50 tờ | tờ "凯华公司" KH-V100GF… | chờ câu hỏi 1 |

## 4. Bàn giao cho phiên mới
- Script tạm (không commit vào nhánh mã): `nghiem-thu/pdf-dot-1b-tiep-script/` — `run.sh <wt> <id>` (chọn tờ lại từ đầu + chèn cn + kiểm chữ + kiểm nhãn; sửa đường scratchpad `S=` trong tệp), `checkpz.mjs` (kiểm chữ, cho phép mã ghép hai ô), `label.mjs` (nhãn / cột / PRP-ESP), `tsvpz.mjs` (bảng chi tiết), `topcmp.mjs` (top 30). Đo top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs . suppliers/cn <out> --save-bidhist <tệp ngoài repo>` cho gốc, `--bidhist` cho nhánh (~18 phút / lượt, RAM ~4 GB).
- Đợt 2 thứ tự đề xuất: penlucky → long-gen (Product-catalogue + 2 tờ) → uleengen → mecca → cgm. Bảng nhiều model: hạ tầng `catalog-pdf.mjs` cần tệp PDF (không có trong container; chữ đã có) — hoặc thêm đường đọc từ chữ, hoặc tải lại PDF bằng Actions như `pdf-dot-1b.yml`. Mỗi số phải đúng cột model: dòng khác số ô tiêu đề thì bỏ.
- Phiên song song (fdk / wintpower / westinpower / longkai) cũng sửa `sheet-datasheets.mjs` / `catalog.js` / `suppliers/CLAUDE.md`: #1616 chỉ thêm khối của powerzoo (sau khối voltgent, NAMING sau pauway, một mục CLAUDE.md sau "PDF đợt 1a").
