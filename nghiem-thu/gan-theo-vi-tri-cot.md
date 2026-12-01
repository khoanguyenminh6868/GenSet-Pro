# Gán theo vị trí cột — bảng nhãn nhiều model (Q1, Q3 của Khoa 01/12/2026)
- **Nhánh `gan-theo-vi-tri-cot`, đầu `c1e4b644`** (từ main 155604fa), ĐÃ push, CHƯA mở PR (theo brief). Sửa `web/catalog.js` (`fromLabelTable`) + test + bẫy `web/CLAUDE.md`.
- **Cách sửa**: dòng model đầu tiên (nhãn model / type / 型号, ≥ 2 mã) là khung cột; dòng cùng số ô → gán theo VỊ TRÍ; mã đứng trên cột chỉ có ô đơn vị (mwm
  "TCG 2020" trên "kg") không là cột model. Bảng `strict` (≥ 20 % dòng đủ cột): dòng khác số ô chỉ đọc khi còn đúng một ô mỗi mã, còn lại (ô gộp Q3a, khối khác /
  2 ô mỗi model Q3b) KHÔNG đọc + note; ô nhãn thừa đầu dòng bỏ để định vị. Bảng không strict (tờ một tổ máy có biến thể "GPC150S5 | GPC150D5") giữ cách cũ.
- **So mọi bản ghi** (`fromSupplier` + `gensetsOf`): 66.700 → 66.691, **30 bảng / 13 NCC**; spec-diff 65.000 → 64.991 (76 đổi, 9 mất, 0 thêm), đảo vai 0 → 0. 304 giá trị
  (TSV `.tsv`, kèm dòng nguồn + lý do): theo vị trí 103 | Q3b 127 | Q3a 20 | bản ghi mất vì dòng mã khác số ô 49 (bison n1002 3 động cơ, changchai n2001 6 đầu phát) | cột đơn vị 5.
- **Đúng cột**: mhiet n105 S6B3-PTA SEP475 343 kW 135×170 **14,60** 2100 kg; S6A3-PTA SEP570 410 150×175 **18,56** 2500; S6R-PTA SEP730 544 170×180 **24,51** 3900;
  S12A2-PTA SEP1000 679 150×160 **33,92** 5100. mwm n1040 V12 K1 khối lượng **11,200** (main 11,700) ở bảng 85 và 87; công suất bảng 85 cũng theo vị trí.
- **Quét độc lập** (so vị trí ô ↔ ô mã, không dùng hàm của catalog): 298 bảng, 1.107 bản ghi, 1.563 giá trị: **lệch 0** (main 12 = mhiet 6 + mwm 6), `-quet.tsv`.
  Không đọc nữa: 340 dòng / 75 bảng (116 Q3a, 224 Q3b), chỉ 54 dòng từng cho giá trị (147 giá trị), từng dòng ở `-q3.tsv`.
- **Ngoài 4 bảng dự kiến**: kanpor ×9 (+xi lanh cột đầu, ô "QTY"), cameo n124, changchai n2001 / n2003 (main lệch một cột cả bảng) = về đúng cột; Q3 ở bison n113,
  genlitec n166 / 168, gtl n105, mingbang n102, slong n106, xinhengxin n101 / 102 / 104, yongcai n135 / 143 / 145, yunnei n104 / 106. Không bản ghi nào "trước đúng nay sai".
- **Đúng mà mất vì Q3 mặc định**: yunnei YN25PLUS 2,499 L / 90×98,2, D30TCIF 2,977 / 95×105 (ô gộp); yongcai n145 4DW81-23D 2,27 / 85×100, 4DW91-29D 2,54 / 90×100
  (khớp 4 NCC khác); gtl PWUG15 prime 15 kW; số 50 Hz cột đầu của genlitec / xinhengxin / yongcai (trước đúng nhờ may, cột sau sai).
- **`build()`** (`-build.tsv`): KHÔNG khoá nào đổi giá trị thắng; 3 khoá mất (bison B5…); mất số 4G33 / 4G33TC / M403 / M403TC / 178F / 186FAE / 188FAE / 192FB / D30TCIF /
  YN25PLUS / TCG2020; mhiet về đúng số. `modelFacts` không lấy số bảng nhãn nhiều model → số đông đường cũ không đổi ở 39 khoá đo.
- **Kỳ vọng top 30 cờ TẮT**: chỉ lượt có dòng đổi công suất / đầu phát: 5–17 kVA (bison n113 ×3, genlitec DE2V ×6, xinhengxin 192F / 195F, yongcai QC/N ×8 ra `all`), gtl
  PWUG15 ra, changchai n2003 30–110 kVA (đầu phát về đúng dòng, 4G33 +40), mwm khí 1000–1560 kW. 7 gói giả (S6R, S6A3, S12A2, 4G33, B5186F): top 30 không đổi.
  **Cờ BẬT**: hết 7 dòng `all` / 1 top 30 vào của S6R-PTA, hết 1 dòng ra của 4G33 và của B5186F(E). `spec_std`: 9.851 → 9.845 doc, 52 đổi + 6 mất (mục E).
- **Đã chạy**: verify 436 / 0 lỗi; quality --check không xấu đi; suppliers 2.168 pass / 0 fail; web/test node 238 / 0. Hai test cũ đổi theo Q3 (xinhengxin 192F 6 kW,
  gtl prime 15). **Chưa chạy**: CI (chưa PR), Playwright, `do-gop` toàn bộ, Supabase thật.
- **Câu cần Khoa quyết** (đề xuất in đậm):
  - K1 (Q3a B): ô gộp một giá trị gán cho MỌI model? +190 giá trị / 7 bảng (`-phuong-an-b.tsv`; changchai 4H11 cũng nhận 18,5). **Giữ không đọc**; yunnei / gtl ngoại lệ tường minh.
  - K2: dòng 2 ô mỗi model (50 / 60 Hz, 1500 / 1800: genlitec, xinhengxin n104, yongcai n135 / 143): **giữ không đọc**; đọc cặp theo dòng tần số = luật mới, PR riêng.
  - K3: yongcai n145 2 ô / 4 model (2 cột đầu khớp NCC khác): **giữ không đọc**, hoặc ngoại lệ tường minh. K4: ngưỡng strict 20 %: **giữ**.
- Tệp: `nghiem-thu/gan-theo-vi-tri-cot{.md,.tsv,-q3.tsv,-quet.tsv,-build.tsv,-phuong-an-b.tsv}`.

## A. Thiết kế (`web/catalog.js` `fromLabelTable`)
- Gốc lỗi: `fromLabelTable` gán mỗi dòng theo THỨ HẠNG của ô sau khi lọc (ô trống, ô `UNIT_CELL`). mhiet n105: "Unit" / "Litre" không có trong `UNIT_CELL` còn
  "kW" / "mm" / "kg" thì có, nên dòng "Model" (ô "Unit" chiếm hạng 0) và dòng dung tích lệch một cột so với dòng "Engine Model Name" (ô trống bị lọc). Đường đọc
  này là bảng nhãn (`isLabelTable`), không phải `columnSheets` (họ L1, vốn đã theo vị trí) và không phải nhánh `engineModel` (mhiet là `genset_oem`).
- `refCells` / `refCode`: dòng model đầu tiên có ≥ 2 mã `isCode` khác khoá; `unitCols`: vị trí mã mà mọi dòng cùng số ô chỉ có ô `UNIT_CELL` / chữ, không số.
- `cellsAt(c, keep)` thay mọi `vals.forEach((v, j)` / `sv.forEach` (động cơ, hãng, đầu phát, công suất, thông số, `Engine ref.`, model tổ máy) và `badCol`:
  `sameCols` (cùng số ô, không ô đơn vị ở vị trí mã) → theo vị trí; bảng `strict` → một ô mỗi mã (`fitOf`) hoặc không gì (`unplaced` + note); bảng không strict →
  như cũ (thứ hạng i → ô khác rỗng thứ i của dòng model, bỏ cột đơn vị; ô vượt số cột không gán ai — đo: không bản ghi nào khác đổi do việc này).
- `rjoin` chỉ ở bảng strict: bỏ 1–2 ô chữ (không số, không "/", không đơn vị) đầu dòng khi dòng dài hơn dòng model; NHÃN giữ ô đầu như cũ (không đọc thêm dòng
  nào; bản thử gộp nhãn đọc thêm "机组参数 | 额定功率(Kva)" và luật ghép 0,8 bỏ kW 25 đúng của 4G33 → đã bỏ). Ở bảng thường nó cắt mất "Water Cooled" của tecgen n125.
- Kiểm `M` của nhánh `engineModel` giữ nguyên trừ dòng `sameCols` (wudong n101: dòng "g/(kW·h)" 9 ô không bị đọc như trước).
- Đã thử, bỏ: ngưỡng "≥ 60 % dòng vừa khung" (changchai / bison không vào strict); ngưỡng "≥ 4 dòng đủ cột" (genlitec mất CẢ bản ghi động cơ của 13 bảng).

## B. Bản ghi đổi theo bảng (giá trị; TSV có từng dòng + dòng nguồn)
| NCC n | giá trị | lý do |
|---|--:|---|
| mhiet 105 | 8 | theo vị trí (dự kiến) |
| mwm 1040 (bảng 85, 87) | 12 | V12 K1 khối lượng 11,200 (dự kiến); công suất theo vị trí; TCG 2020 trên cột đơn vị mất power / bore / khối lượng; bảng 87 V12 K1 mất 1560 (số của V16 R) |
| changchai 2003 | 77 | 4G33 compr 18,5 (Q3a, dự kiến) + 9 ô gộp khác; dung tích / nạp khí / dầu (Q3b); đầu phát, công suất, dòng điện, khối lượng, kích thước về đúng cột (main lệch một cột) |
| bison 1002 | 29 | 3 bản ghi động cơ mất: dòng "DIESEL ENGINE \| I \| B5170F(E) …" 5 ô / 6 cột (dự kiến B5186F(E)); mọi số cũ của chúng là của khối 8S… |
| changchai 2001 | 87 | dòng "发动机 \| 发动机型号 \| M403 …" về đúng tổ máy (main lệch một: M403 ↔ CC15GS); dòng 7 ô / 5 tổ máy (Q3b) không đọc, 6 bản ghi đầu phát mất (162G ×2, 164C, 164D, 182J, 182K) |
| kanpor ×9 | 9 | + xi lanh cột đầu (ô "QTY" ở cột đơn vị); cột khác giữ số (main lệch nhưng cùng số) |
| cameo 124 | 13 | kích thước theo vị trí (ô đầu trống) 3; tiêu hao / giờ chạy 10 ô cho 5 model (Q3b) 10 |
| yongcai 135 / 143 / 145 | 20 | Q3b: 8 ô / 4 model (1500 / 1800), 2 ô / 4 model |
| genlitec 166 / 168 | 12 | Q3b: 6 ô / 3 model (50 / 60 Hz) |
| xinhengxin 101 / 102 / 104 | 15 | Q3b (2–4 ô / 5–7 model; 4 ô / 2 model) + Q3a "Alternator Type" |
| mingbang 102 | 7 | Q3b: tỉ số nén 3 ô / 7 model, dầu 4 ô / 7 model |
| bison 113 | 6 | Q3b: 5 ô / 3 model |
| gtl 105 / slong 106 / yunnei 104, 106 | 9 | Q3a: một ô cho cả dòng |

## C. Quét độc lập (`-quet.tsv`)
- Script: với mỗi bản ghi `fromSupplier` của bảng nhãn (không `line`, không `column`), dòng model = dòng có ô bằng mã của ≥ 2 bản ghi cùng bảng; mỗi thông số
  (nhãn + chữ) tìm dòng nguồn cùng số ô với dòng model, kiểm ô ở vị trí mã có chứa số đọc. Mã ghi ở ≥ 2 cột (kanpor "F3L912 | F3L912") và tờ cặp nhãn bỏ qua (135 bản ghi).
  Không định vị được (dòng khác số ô / không tìm thấy): 30 giá trị. Công suất không có nhãn nên không nằm trong quét (mhiet / mwm đã đối chiếu tay ở trên).
- Số khác 2.451 của phiên trước: phiên trước đếm nhóm bản ghi; ở đây đếm bảng (298) và bản ghi (1.107).

## D. Phương án B của Q3a (`-phuong-an-b.tsv`, đo bằng sửa tạm rồi hoàn lại; đầu ra nhánh khớp từng byte sau khi hoàn)
- +190 giá trị: changchai n2003 10 giá trị × 6 động cơ + 6 đầu phát (điện áp, PF, độ ồn, khí thải, tỉ số nén 18,5, điều tốc, cách điện, IP, kích từ, bồn), changchai
  n2001 8 × 5, gtl 3 × 3 bản ghi (gồm đầu phát RF-15 và động cơ 404D-24G3), slong 2 × 4, xinhengxin n104 1 × 2, yunnei 2 × 3 × 2.

## E. spec_std: doc đổi (52) / mất (6)
- Mất: alternator 162G, 182J, 182K (changchai n2001); engine B5178F(E), B5186FA, B5186F(E).
- Đổi: alternator 164C, 164D; engine 1100F, 178F, 186FA, 186FAE, 188FAE, 192F, 192FB, 192FC, 192FE, 195F, 195FE, 4DW8123D, 4DW9129D, 4G33, 4G33TC, 4G33TCL, 6BTA59G2,
  6LTAA89G2, BF4M2012, BF6M1013EC, D30TCIF, DE2V1000(2V92), DE2V1250(2V95), DE2V920(2V88), HP186FAE, HP188FAE, KTA19G3A, KTA38GA, KTA50G3, M403, M403TC, M403TCL, N485D,
  QC380D, QC385D, QC480D, S12A2PTA, S6A3PTA, S6B3PTA, S6RPTA, TCG2020, YN25PLUS; genset bison-zhejiang, cameo-power, changchai, genlitec, gtl-power, mhiet, slong-power,
  xinhengxin-fujian. (Doc động cơ mwm V12K1 / V12K / V16K không đổi: khối lượng tổ máy và công suất không nằm trong doc động cơ.)

## F. Chưa làm / chưa thử
- Chưa mở PR (brief); chưa CI; chưa Playwright; chưa `do-gop` toàn bộ; chưa đăng bản chuẩn. Q2 (kanpor F3L912 / F4L912, C6) không đụng: bảng đó không đổi bản ghi nào.
