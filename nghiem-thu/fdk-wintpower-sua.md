# Sửa #1619 (fdk-energy) và #1620 (wintpower) theo soát độc lập (13/12/2026)

**KẾT LUẬN: XONG cả hai, CI xanh, PR vẫn NHÁP (không merge).** #1619 `pdf-dot-1a/fdk-tiep` = `a18b42bd4157974ccdab14a35ee7283785ddc706`; #1620 `pdf-dot-1a/wintpower` = `9456184feb1f3d4ff39b0db5b15c8565a105a44a` (đủ SHA ở mục 6). Cả hai đã gộp origin/main `5c185722`.
Gốc đo = main `5c185722`; bidhist tải 13/12/2026 09:36 UTC (990 gói / 1.129 lượt), dùng chung cho mọi lượt đo. Không lấy mẫu.
**Số chính:**
- #1619: Nianfeng giữ "NIANFENG NF…" ở 158 / 158 bản ghi đầu phát tờ → bản chuẩn 10.714 → 10.714 doc (0 thêm, 0 mất; trước sửa +38 doc song song). Bỏ ô nén 11 tờ mâu thuẫn nguồn khác. Hãng Cummins từ "Engine Manufacturer" ở 9 tờ; n1043 có tần số 50.
- #1620: kiểm chéo hình học mẫu R → bỏ xi lanh + dung tích ở đúng 7 / 38 tờ (n1074, 1084, 1058, 1060, 1035, 1045, 1050). Bỏ ô nén 7 tờ (4 tờ điều phối nêu + 3 tờ làm mâu thuẫn mới).
- `quality` mâu thuẫn nén (strict): main 83 → #1619 82 · #1620 82 · cây gộp hai PR 81. Mốc `quality-baseline.json` = bản của main (KHÔNG ghi lại); `--check` qua ở cả ba cây.
- Top 30, dòng NCC KHÁC **được mở loại: 0** ở cả hai (soát: 201 / 16 lượt và 403 / 20 lượt). Bị loại (nén một nguồn, giữ theo quyết định 3): #1619 96 dòng / 4 lượt (5 động cơ), #1620 633 dòng / 39 lượt (16 động cơ). Chưa giải thích: 0 / 0.
- Một tổ máy hai dòng top 30 cùng đầu phát (lỗi Nianfeng): #1619 0 nhóm mới. #1620: 6 nhóm / 6 lượt dòng web không ghi đầu phát + dòng tờ (KHÔNG gộp: khoá dòng Gợi ý = NCC + động cơ + đầu phát, chưa có cơ chế; điều phối báo luật chung làm ở nhánh `claude/mot-to-may-mot-dong`), 14 nhóm hai đầu phát khác nhau thật (giữ hai cấu hình).
- Kiểm đủ: spec-diff (0 đổi, NCC khác 0), verify 0 lỗi, tab-to-may-so 0 lệch × 10 mục, bản chuẩn NCC khác mất 0 / thêm 0, test suppliers 3.098 / 3.096 đạt 0 lỗi, web 322 / 322 — cả hai nhánh.
**Câu cần Khoa quyết (đề xuất kèm):**
1. Ô nén MỘT nguồn (không mâu thuẫn ai) làm loại dòng NCC khác — giữ nguyên chữ tờ như điều phối quyết (3); danh sách mục 3. Đề xuất: giữ (số tier A nguyên văn của tờ), Khoa duyệt danh sách 21 động cơ / 729 dòng.
2. fdk n1088 FDK-P165/H1 ghi "| Compression Ratio | 6:1" (1106A-70TAG2; NCC khác 16 / 18.2) — đã có y hệt trên main (bảng tờ cũ), PR không đổi. Đề xuất: thêm vào `FDK_COMPR_DROP` ở PR riêng (rõ là số hỏng); cùng loại còn 7 tờ fdk mâu thuẫn có từ main (mục 2.2).
3. Hai câu cũ của tác giả #1619 (ghép "FDK-CG250/H1" ↔ "CG250-H1 CONTACT"; bản 2021 ↔ 2026) chưa đụng.

Tệp: `fdk-wintpower-sua.tsv` (cột `phan`: nen-bo / nen-mot-nguon / nen-mau-thuan-co-tu-main / hinh-hoc-bo / top30 (mọi dòng top 30 đổi kèm nguyên nhân) / trung-to-may).

## 1. Trả lời từng lỗi của `soat-1619.md`

| Lỗi soát | Trả lời |
|---|---|
| 1 QUAN TRỌNG Nianfeng mất hãng, tách khoá | SỬA. `fdkFDK`: khi "Alternator manufacturer" = NIANFENG và ô phần tổ máy = "NIANFENG " + mã, model = ô phần tổ máy ("NIANFENG NF184D", như bảng web, `CN_ALT_CODE`). 158 / 158; `other` của bản ghi động cơ cũng "NIANFENG …"; doc `alternator:NF…` không hãng: 38 → 0; nhóm trùng tổ máy cùng đầu phát mới trong top 30: 3 → 0. `makes` của bản ghi vẫn [] như bản ghi web cũ (hãng Nianfeng do bảng hãng của mã, như trước). |
| 2 QUAN TRỌNG nén một mình fdk loại / mở loại | MỞ LOẠI: SỬA — `FDK_COMPR_DROP` (mục `drop` của SHEET_FORMATS) bỏ ô nén 11 tờ, mỗi tờ kèm dòng nguyên văn + số nguồn khác (mục 2.1). Mở loại còn 0 dòng (trước 201). LOẠI một nguồn: giữ (quyết định 3), liệt kê mục 3. Mốc compr KHÔNG nâng (bỏ thay đổi mốc của tác giả, lấy bản main). |
| 3 TRUNG BÌNH số tác giả lệch | Ghi nhận số đúng: 172 bản ghi mất `rated` (108 Friction + 36 Typical + 8 Regenerative + 20 Prime trùng), đo lại ra y 172. Top 30 đo lại sau sửa: mục 5. |
| 4 THẤP hãng / tần số mất | SỬA. Không có "Engine Make" thì đọc "Engine Manufacturer" phần động cơ: 9 tờ (n1034, 1042, 1043, 1044, 1048 + n1324, 1327, 1328, 1332 mới) → Cummins. n1043 nhãn "Output Frequency/ Rated speed" → 50 Hz. Hai dòng mới vào `rows` (dựng lại `rows` từ `sources/`, đọc lại ra y: 10 dòng thêm, 0 bớt, 301 bảng giữ y). 4 tờ "SME" và "PerkinsCHINA": không đổi (không có trong danh sách hãng). n1331 prime = standby: đúng luật, không đổi. |
| 5 THẤP sửa test `buoc-4-h` | Giữ như tác giả (altPhase chỉ ở bản ghi đầu phát của tờ tách phần); nêu để điều phối biết. |
| Câu (c) ghép tên / 2021 ↔ 2026 | Không làm (ngoài phạm vi), xem câu 3 ở trên. |

## 2. Ô tỉ số nén bỏ (tường minh)

Cách đo (`compr-conflict.mjs`, không lấy mẫu): mỗi bản ghi động cơ của tờ có ô nén → số chuẩn hoá (spec-norm) ↔ số của MỌI nguồn khác cùng khoá động cơ (NCC khác + bảng web của chính NCC). Bỏ khi: số tờ không trùng nguồn nào (MÂU THUẪN), mà trên main chưa mâu thuẫn; cộng tờ trùng thiểu số nhưng làm động cơ mất số thắng của `quality` (6KTAA25-G311, WP13D490E310, 4BT3.9-G2, 4BTA3.9-G2).

### 2.1 Danh sách (điều phối 13/12/2026, soát #1619 mục 2 / #1620 mục 1)

| NCC | n | tổ máy | động cơ | dòng tờ | nguồn khác |
|---|--:|---|---|---|---|
| fdk | 1203 / 1205 / 1207 | FDK-SC165V1/H1 / SC206V1 / SC220V1 | 6HTAA6.5-G32 / G33 / G34 | "\| Compression Ratio \| 16:1" | 17.3 pauway-tianjin, voltgent |
| fdk | 1211 | FDK-SC275V1/H1 | 6DTAA8.9-G33 | "… \| 18:1" | 16.5 pauway, voltgent |
| fdk | 1275 | FDK-W1250/H1 | 12M33D1108E200 | "… \| 15:1" | 15.7 depco-power |
| fdk | 1285 | FDK-SC69V1/H1 | 4HTAA4.3-G32 | "… \| 16:1" | 17.3 pauway |
| fdk | 1286 / 1287 | FDK-CC275/H1 | MTA11-G2 / MTA11-G2A | "… \| 16.0:1" | 16.1 depco, longkai, sanq / 16.1 weiman |
| fdk | 1289 | FDK-CC350/H1 | NTA855-G2 | "… \| 14.5:1" | 14 depco, jinlongteng, pauway, zhengdian |
| fdk | 1224 | FDK-SC563V2/H1 | 6KTAA25-G311 | "… \| 16:1" | 14.5 voltgent (depco ghi cả 14.5 và 16) |
| fdk | 1268 | FDK-W550/H1 | WP13D490E310 | "… \| 16:1" | 15 landtop, longkai, shanhua; 16 depco |
| wintpower | 1083 | WT-C550 | QSZ13-G3 | "\| Compress the ratio \| 13.9:1" | 17 (9 NCC) / 17.1 longkai |
| wintpower | 1027 | WT-C880 | KTA38-G2B | "… \| 13.0:1" | 14.5 (10 NCC) |
| wintpower | 1017 | WT-C88 | 4BTA3.9G11 | "… \| 16.5:1" | 17.3 (9 NCC) |
| wintpower | 1031 | WT-R100 | 4RT55-88D | "\| Compression ratio \| 17:1" | 16 powerpack |
| wintpower | 1016 | WT-C44 | 4BT3.9-G2 | "\| Compress the ratio \| 16.5:1" | 18 (9 NCC) / 16.5 chenxing, zhengdian / 17.3 depco, sanq |
| wintpower | 1063 / 1077 | WT-C70 / WT-C55 | 4BTA3.9-G2 | "… \| 16.5:1" | 17.3 (8 NCC) / 16.5 chenxing, fdk, zhengdian / 18 aosif, fdk |

Sau bỏ: fdk còn 0 tờ mâu thuẫn mới; wintpower 0. `quality --conflicts` compr: so với main chỉ còn fdk / wintpower đứng cùng một phía của mâu thuẫn ĐÃ CÓ (KTAA19-G5, KTAA19-G6A, QSK50-G3, SC13E550D2, SC13G420D2, WP13D385E200, 6KTAA25-G39 / G310); hết mâu thuẫn: WP6D152E200 (fdk 18 thành số thắng), KTA50-GS8.

### 2.2 Ô nén fdk mâu thuẫn ĐÃ CÓ trên main (không đổi, không bỏ)
n1014 6LTAA8.9G2 16.5 · n1088 1106A-70TAG2 "6:1" · n1132 / 1134 / 1137 YC4D80/90/105-D34 17.5 (pauway 16.7) · n1194 / 1196 / 1198 4HTAA4.3-G33/34/36 16 (pauway / voltgent 17.3). Bảng tờ cũ trên main đã có y số; PR không làm mở / loại thêm (đo top 30: 0 dòng mở loại).

## 3. Ô nén MỘT nguồn (giữ chữ tờ) — để Khoa xem

Dòng NCC khác bị loại khỏi ứng viên vì số đó (top 30 đo đủ 1.129 lượt; luật `compr` "tỉ số nén N (bản chuẩn), HSMT ghi N:1"):

| NCC | động cơ (n) | nén | dòng bị loại / lượt |
|---|---|--:|--:|
| fdk | 12M33D1320E200 (1278) | 15:1 | 36 / 2 |
| fdk | 12M33D1500E310 (1280) | 15:1 | 33 / 2 |
| fdk | 12M33D1240E310 (1277) | 15:1 | 18 / 2 |
| fdk | 12M33D1320E310 (1279) | 15:1 | 7 / 3 |
| fdk | 8M33D975E310 (1274) | 14:1 | 2 / 1 (cyl + compr) |
| wintpower | 6126A-260DE (1035) | 16:1 | 98 / 9 |
| wintpower | N4100DS-30 (1036–1038) | 17:1 | 90 / 6 |
| wintpower | JE493DB-02 (1069) | 18.2:1 | 87 / 5 |
| wintpower | JE493ZDB-04 (1071) | 18.2:1 | 82 / 4 |
| wintpower | JE493DB-04 (1070) | 18.2:1 | 70 / 8 |
| wintpower | 6126-42DE (1032–1034) | 16:1 | 45 / 9 |
| wintpower | R6105ZLDS (1046) | 17:1 | 39 / 7 |
| wintpower | JE493ZLDB-02 (1072) | 18.2:1 | 32 / 2 |
| wintpower | R6110ZLDS (1047) | 17:1 | 19 / 5 |
| wintpower | N4105DS-38 (1039) | 17:1 | 15 / 2 |
| wintpower | WT12D-308E (1048, 1075) | 17:1 | 13 / 6 |
| wintpower | R6105ZDS (1045) | 17:1 | 11 / 4 |
| wintpower | WT13-360DE (1050) | 16.5:1 | 10 / 2 |
| wintpower | Y485BD (1084) | 18:1 | 9 / 2 |
| wintpower | R4105BZLDS (1044, 1074) | 17:1 | 8 / 4 |
| wintpower | N4105DS-42 (1040) | 17:1 | 5 / 1 |

Cộng 729 dòng (fdk 96 / 4 lượt, wintpower 633 / 39 lượt). Các tờ một nguồn khác (fdk 30 tờ, wintpower 1 tờ: n1049 WT13-330DE) không loại dòng nào. Danh sách đủ: TSV `nen-mot-nguon`.

## 4. Trả lời từng lỗi của `soat-1620.md`

| Lỗi soát | Trả lời |
|---|---|
| 1 QUAN TRỌNG nén một mình wintpower | MỞ LOẠI: SỬA, `WT_COMPR_DROP` 7 tờ (mục 2.1) → mở loại 0 dòng (trước 403). LOẠI một nguồn: giữ, mục 3 (633 dòng; soát 700 — 67 + 6 dòng Y485BD bằng dung tích 1.81 L nay hết vì dung tích n1084 bị bỏ theo mục 2 dưới). Không ghi mốc. |
| 2 QUAN TRỌNG tờ tự mâu thuẫn hình học | SỬA. `wintpowerR` đọc "\| Bore(mm) \|" + "\| Stoke(mm) \|" (chỉ để kiểm, không nạp), xi lanh × π/4 × nòng² × hành trình ↔ "Total displacement(L)" > 5 % → bỏ xi lanh + dung tích, không sửa số. 38 tờ đủ bốn số; bỏ đúng 7: n1074 WT-R80 R4105BZLDS 6 × 105 × 135 = 7.01 L / ghi 4.67 (+50 %); n1084 WT-R17 Y485BD 2.04 / 1.81 (+13 %); n1058 WT-YD17 YD4KD 1.81 / 2.043 (−11 %); n1060 WT-YD12 YD385D 1.36 / 1.532 (−11 %); n1035 WT-R300 6126A-260DE 10.10 / 10.97 (−8 %); n1045 WT-R100 R6105ZDS 7.01 / 6.49 (+8 %); n1050 WT-R440 WT13-360DE 11.97 / 12.94 (−7.5 %). So bản ghi trước ↔ sau: đổi đúng 14 ô này + 7 ô nén, 0 khác. Mở loại 10 dòng xi lanh R4105BZLDS: hết. `rows` dựng lại: 76 dòng thêm (nòng / hành trình), 0 bớt, đọc lại ra y. |
| 3 TRUNG BÌNH một tổ máy hai dòng top 30 | KHÔNG gộp (quyết định 5 + tin điều phối: luật chung làm ở PR riêng). Đo lại: 20 nhóm mới / 20 lượt = 6 nhóm dòng web không đầu phát + dòng tờ cùng động cơ (WT-R55 ×2, WT-R344 ×2, WT-R66, WT-R83) + 14 nhóm hai đầu phát khác thật (WT-IS22 WT184G18 ↔ PI144D ×11, WT-C110 TAL-A44-D ↔ UCI274C ×2, WT-IS28 ×1). Khoá dòng `choiceKey` = NCC + động cơ + đầu phát; `sheetConfigs` / `cfgRow` (#1582 câu 8 d) chỉ gắn tờ vào dòng web ghi thêm MÃ động cơ, không gộp đầu phát; #1616 không có cơ chế (tờ powerzoo không ghi đầu phát nên trùng khoá sẵn). |
| 4 THẤP 19 bản ghi R không `other`, 4 tờ không đọc đầu phát, n1020 | Giữ (đúng thận trọng), không đổi. |
| 5 THẤP số tác giả | Đo lại sau sửa: mục 5. |
| Câu (d) thứ tự merge | Mục 6. |

## 5. Top 30 đủ mọi lượt (gốc main 5c185722 ↔ nhánh, cùng bidhist; `do-gop.mjs` tuần tự, không song song)

| Chỉ số | #1619 fdk | #1620 wintpower |
|---|--:|--:|
| lượt y hệt (khoá + điểm) | 693 | 555 |
| lượt top đổi (tập dòng / thứ tự / chỉ điểm) | 436 (387 / 35 / 14) | 574 (519 / 46 / 9) |
| lượt ứng viên đổi; top đổi mà ứng viên không đổi | 871; 0 | 796; 0 |
| dòng NCC đó thêm / bớt / đổi điểm | 6.716 / 4.037 / 697 | 1.841 / 59 / 1.413 |
| dòng NCC KHÁC được giữ lại (mở loại) | **0** | **0** |
| dòng NCC KHÁC bị loại | 96 / 4 lượt | 633 / 39 lượt |
| dòng NCC khác đổi điểm (mọi dòng khoá có tờ; khoá không có tờ: 0) | 10.291 | 13.180 |
| nhóm trùng tổ máy mới trong top 30 (gốc → nhánh) | 21 → 23: 3 mới, đều khác đầu phát (FDK-CC688V1/H1 HCI544FS ↔ S5L1DF41, 3 lượt) | 1 → 21: 20 mới (mục 4) |

Mọi dòng top 30 đổi (TSV `top30`): #1619 2.037 dòng — RỜI: đẩy ra khi chọn lại (cùng điểm) 720, điểm đổi rồi rớt 45, dòng fdk đổi dòng nguồn 43, NCC khác bị loại 9; VÀO: dòng fdk mới (khoá có tờ) 360, điểm đổi rồi vào 312, lên khi chọn lại 145; đổi điểm trong top 403. #1620 2.296 dòng — RỜI: 1.013 / 11 / 4 / NCC khác bị loại 19; VÀO: 528 / 403 / 116; đổi điểm 202. Chưa giải thích: 0 / 0. Lý do từng dòng NCC khác bị loại lấy từ `R.dropped[].why` của hai cây (4 + 39 lượt): toàn luật `compr` (fdk thêm 1 ca `cyl+compr`).

## 6. SHA, CI, gộp

- #1619 `pdf-dot-1a/fdk-tiep`: `a18b42bd4157974ccdab14a35ee7283785ddc706` (cb819dae Nianfeng / hãng / tần số, f4276838 gộp main, a18b42bd bỏ nén + test + ghi chú). CI: suppliers, spec-diff, web, server xanh.
- #1620 `pdf-dot-1a/wintpower`: `9456184feb1f3d4ff39b0db5b15c8565a105a44a` (d30f4d66 gộp main, 9456184f hình học + nén + test + ghi chú). CI xanh.
- Gộp main: #1619 xung đột `suppliers/CLAUDE.md` (dòng fdk ↔ dòng "PDF đợt 1b" chèn cạnh nhau) + `quality-baseline.json` (lấy bản main, theo quyết định 2). #1620 xung đột `web/catalog.js` (khối wintpower ↔ khối aurora của #1605 chèn cùng chỗ) + `suppliers/CLAUDE.md`: giữ cả hai bên.
- **Cách gộp cho #1620 khi #1619 vào main trước** (đã gộp thử a18b42bd + 9456184f): xung đột đúng 2 tệp — `suppliers/sheet-datasheets.mjs` (`NAMING["fdk-energy"]` ↔ `NAMING["wintpower"]` sau `NAMING["voltgent"]`) và `suppliers/CLAUDE.md` (dòng "PDF đợt 1a tiếp, fdk-energy" ↔ "…, wintpower"): giữ cả hai khối, chỉ bỏ dấu `<<<<<<< ======= >>>>>>>`; `web/catalog.js` và `quality-baseline.json` tự gộp. Cây gộp: `node --check` ổn; test fdk + wintpower + buoc-4-h 30 / 30; verify 0 lỗi; quality --check qua, compr 81.

## 7. Kiểm (mỗi nhánh)

| Lệnh | #1619 | #1620 |
|---|---|---|
| `spec-diff` main ↔ nhánh | 76.261 → 76.539; 0 đổi, 340 mất, 618 thêm (310 bảng fdk); NCC khác 0; đảo vai 0 → 0; chuẩn hoá 0 | 76.261 → 76.384; 0 đổi, 0 mất, 123 thêm (71 bảng); NCC khác 0; đảo vai 0; chuẩn hoá 0 |
| so bản ghi từng tờ cũ ↔ mới | 170 tờ: mất asp 7 / bore 3 / cyl 3 / engPower 2 (như soát), rated 172, `other` 95 bỏ tiền tố "Stamford" (cùng mã); hãng / tần số / Nianfeng: 0 | trước ↔ sau sửa: 21 ô (mục 4), 0 khác |
| bản chuẩn | 10.714 → 10.714; 372 đổi (đều có fdk), 0 thêm, 0 mất; NCC khác mất 0 / thêm 0 | 10.714 → 10.725; 84 đổi, 11 thêm, 0 mất; NCC khác 0 / 0 |
| verify / quality --check | 0 lỗi / qua (compr 82) | 0 lỗi / qua (compr 82) |
| tab-to-may-so | 0 lệch × 10 mục | 0 lệch × 10 mục |
| test suppliers / web | 3.100: 3.098 đạt, 0 lỗi, 2 bỏ qua / 322 / 322 | 3.098: 3.096, 0, 2 / 322 / 322 |

Test mới: `pdf-dot-1a-fdk.test.mjs` +3 ca (Nianfeng 158, Engine Manufacturer + n1043, 11 ô nén bỏ + một nguồn giữ); `pdf-dot-1a-wintpower.test.mjs` +2 ca (7 / 38 tờ hình học, 7 ô nén bỏ + một nguồn giữ). Bẫy mới ghi ở `suppliers/CLAUDE.md` mục fdk (6)(7), wintpower (6)–(8).

## 8. Giới hạn
Không mở PDF gốc (chỉ `sources/*.md`); không biết tỉ số nén thật (không dùng nguồn ngoài); chưa đo top 30 trên cây gộp hai PR (đo từng nhánh). Script đo ở scratchpad phiên (không commit): `compr-conflict.mjs`, `regen-rows.mjs`, `rec-diff.mjs`, `std-cmp.mjs`, `tong.mjs` + script soát `soat-1619-1620-*.mjs` (do-gop-why đọc danh sách lượt từ biến `WHY_RUNS`).
