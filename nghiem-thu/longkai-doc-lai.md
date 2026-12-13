# Đọc lại tờ PDF longkai-power bằng bộ đọc mẫu (Khoa 13/12/2026 "Đọc lại đi") — 13/12/2026

**Tóm tắt (30 dòng đầu cố định)**
- XONG, PR nháp **#1643** `pdf-dot-1a/longkai`, SHA cuối **61f5e2f6ec3e9fbace191e2bc8513dcccc7313b3** (gộp main 28c4501e, giữ cả hai bên; đo ở b053d2ad trên main e091b79f). CI xanh cả 5 việc. KHÔNG merge.
- Bộ đọc `SHEET_FORMATS` `longkaiLG` (`parts`, như fdk-energy) thay bảng tờ cũ "Datasheet: Download": **160 tờ** = 159 thay bảng cũ cùng n + **n1166 LG100WP-60HZ** (tờ mới thật: WP6D132E201, 60 Hz). 45 link trùng sha256: không nạp; n1064 / n1147 (cùng tệp n1062 / n1146 ở CDN khác) bỏ bảng; **4 tờ không đọc lại, giữ bảng cũ**: n1022 LG700SC (đầu tờ SC33W1150D2, thân SC33G1150D2), n1029 / 1031 / 1034 (đầu tờ LG110SD / LG150SD / LG200SD, thân LG…C).
- **Kiểm riêng chữ tờ** (mã riêng, không dùng bộ đọc, `sources/longkai-power/N.md`): **9.969 mục / 320 bản ghi, 0 lệch** (tên tổ máy 3 chỗ, động cơ 2 chỗ, đầu phát, prime / standby kW + kVA ↔ dòng đầu tờ + ô bảng, kW prime = số trong tên, tần số, 28 khoá thông số = ô ngay sau nhãn / ô đơn vị, bản trần / có vỏ đúng phía dấu "Silent", phạm vi khoá động cơ / đầu phát).
- **So hợp giá trị từng tờ cũ ↔ mới (mọi n, mọi khoá):** giữ 3.514 · **mất 191** · đổi 16 · thêm 2.183. MỌI mất / đổi có lý do (`.tsv` phần `gia-tri`): rated → standby cùng kVA 153 (+ 4 tờ đầu tờ ≠ bảng: không đọc standby); khối lượng tờ Denyo / Atlas 20 (18 tờ hai bản có vỏ: không đọc; n1045 / 1046 chỉ bản có vỏ: nay là khối lượng bản có vỏ); engPower 22 (6 mất + 16 đổi: luật kiểm chéo kW động cơ < kW tổ máy, số đổi là "Rated net power(with fan)" nay đọc được); rated kW 3 (= "Rated net power" của động cơ, nay engPower); dòng điện 3 (≠ kVA ÷ √3V); prime kVA 1 (LG136WP 170 ≠ 181.25); kích từ 1 ("Brushless," ô cắt). Thêm: tần số 159, standby kW 140, kích thước / khối lượng hai bản ≈ 800, BĐK 160, dầu / nước / khí xả / khí nạp ≈ 880, ổ đỡ 139, động cơ mới 8 tờ (n1067, 1074, 1080, 1082, 1084, 1111, 1112, 1166).
- spec-diff ↔ main: **khác 0**, chỉ cũ 315 / chỉ mới 326, 1 NCC; đảo vai 0; chuẩn hoá 0. Bản chuẩn: 10.561 doc giống, 207 đổi (đều có longkai), 0 thêm, 0 mất; **giá trị NCC khác mất 0**. tab-to-may-so 0 lệch cả 9 mục. verify 0 lỗi. quality --check qua (nén 89 / 787 = main; bore +4 mâu thuẫn vì nay có ô đơn vị "mm", số y như cũ). Test: suppliers 3.178 đạt / 0 lỗi / 2 bỏ qua; web 321 / 322 (`shim-data` lỗi cả trên main 28c4501e cục bộ, CI web xanh, không thuộc PR).
- **15 ngoại lệ theo n: kết quả giữ nguyên cả 15** (bảng mục 1). Bỏ hẳn (bộ đọc / luật tự cho đúng, có test): 114 / 117 mục LONGKAI_HEAD_KW (`fixtures/longkai-head-kw.json`, kW / kVA y danh sách), tiêu hao n1085, n1104, n1055, n1056. Chuyển sang `drop` của mẫu: xi lanh n1158 / 1159 / 1016, tờ thân khác động cơ n1053 / 1069 / 1144, tiêu hao n1107. Giữ: 3 mục headkw của 3 tờ không đọc lại, 5 tờ absurd không kW, MODEL_MAKES LK224F, CUT_JOIN_LINES 9 tờ "Turbo,".
- Câu 2: "Standby Power" đầu tờ đọc là **standby** (153 tờ; `rated` không còn ở tờ nào đọc lại). Khối lượng / kích thước theo **bản trần** (Open / Basic unit → `specs`) và **bản có vỏ** (Silent → `encSpecs`), bỏ phần trailer.
- Câu 3: ô nén / dung tích / xi lanh mâu thuẫn nguồn khác MỚI: 1 (WP6D132E201 n1166 nén 18 ↔ depco n2027 17.5) → bỏ ô nén bằng danh sách tường minh. Số chỉ longkai ghi (giữ, liệt kê): nén QSL8.9-G2 17.3 (n1074), QSNT-G1 14 (n1080), QSK38-G6 14.5 (n1111) — chúng **loại 159 dòng NCC khác ở 25 lượt** (QSL8.9-G2 94 dòng / 11 lượt, QSNT-G1 54 / 11, QSK38-G6 11 / 3; 20 NCC), 2 dòng rời top 30 (comappower COM350C QSNT-G1, 2 lượt) → câu hỏi 1.
- Câu 4: **n1012, n1013** ("250KW312.5KVA", thiếu "/") nay prime 250 kW / 312.5 kVA; **n1050** ("Prime Power: | 25KW/31.25KVA", tách ô) nay 25 kW / 31.25 kVA — khớp tên + kVA bảng, đúng soát #1551 câu 2; n1061 LG80C "75KW" vẫn không kW (khác tên, soát #1551 N2).
- Câu 5: 20 tệp test nhắc longkai: **3 tệp sửa** (đúng hơn, mục 3), 17 tệp không đổi và vẫn kiểm dữ liệu thật; 1 tệp mới `pdf-dot-1a-longkai.test.mjs` (9 ca).
- **Top 30** (do-gop tuần tự, cùng bidhist 990 gói / **1.129 lượt**, gốc main e091b79f): 683 lượt y hệt, **446 lượt đổi** (445 tập dòng khác, 1 chỉ đổi điểm); **chưa giải thích 0**. RA 977 (dòng longkai đổi khoá dòng 783, bị đẩy ra 187, điểm đổi 5, NCC khác bị loại 2) · VÀO 977 (dòng longkai 884, lấp chỗ 58, điểm đổi 35) · đổi điểm 15 (đều khoá có tờ) · đổi chỗ 1.460. Dòng NCC khác đổi điểm trong ứng viên 1.539, 100 % khoá có tờ longkai. Ứng viên NCC khác: thêm 0, bớt 159 (câu 3). Một tổ máy hai dòng: gốc 0 → nhánh **2 nhóm / 2 lượt** (LG160C QSL8.9-G2: dòng tờ n1074 có đầu phát LK274H + dòng web không đầu phát) → câu hỏi 3.
- **Câu cần Khoa quyết (đề xuất):**
  1. Nén một nguồn longkai: QSL8.9-G2 17.3 (n1074) là đúng số longkai in trên các tờ QSB (n1053 QSB3.9 "17.3：1", n1069 QSB6.7 "17.3：1": nghi chép khuôn), loại 94 dòng NCC khác; QSNT-G1 14, QSK38-G6 14.5 hợp họ động cơ. Đề xuất: bỏ ô nén n1074 (danh sách tường minh như n1166), giữ hai số kia.
  2. 5 tờ cờ absurd (n1053, 1094, 1107, 1158, 1165): bộ đọc đọc được kW đúng tên + kVA, đang giữ "chỉ kVA" theo soát #1542 N4. Đề xuất: giữ ở PR này; gỡ ở PR riêng nếu Khoa muốn (n1107 khi đó tự bỏ tiêu hao bằng luật, gỡ được `drop`).
  3. LG160C hai dòng (tờ có đầu phát + web không đầu phát), cùng lỗi soát #1620 mục 3: đề xuất việc chung "dòng web không đầu phát của tổ máy có tờ thì nhập vào dòng tờ" (PR riêng, mọi NCC).
  4. 4 tờ đầu tờ ≠ thân (n1022 / 1029 / 1031 / 1034) đang giữ bảng cũ (bộ đọc chung, số của thân): đề xuất giữ, liệt kê ở danh sách tờ tự mâu thuẫn.
- Bảng chi tiết: `nghiem-thu/longkai-doc-lai.tsv` (4.510 dòng: `gia-tri` mọi mất / đổi / thêm từng n, `ncc-khac-bi-loai` 159, `mot-to-may-hai-dong` 2, `top30` mọi dòng vào / ra / đổi điểm kèm nguyên nhân; "chỉ đổi chỗ" không liệt kê).

## 1. 15 ngoại lệ theo n: trước / sau / bằng chứng

| # | Ngoại lệ (trước) | Kết quả trước | Sau khi đọc lại | Bằng chứng |
|--:|---|---|---|---|
| 1 | LONGKAI_HEAD_KW 117 mục (soát #1542 N4): kW prime theo dòng "Prime Power: xKW/yKVA" | prime {kVA, kW} 117 tờ | bộ đọc đọc dòng đầu tờ (kVA = bảng, kW = số trong tên): 114 tờ y số; 3 mục giữ cho 3 tờ không đọc lại (n1022 / 1029 / 1034) | test `LONGKAI_HEAD_KW: 114 tờ…` duyệt cả 117 mục của fixture (`deepEqual` prime + dòng có trong bảng) |
| 2 | dropspec xi lanh n1158 LG1600WP 20M33D2020E310 | không cyl | `drop` của mẫu | test "ngoại lệ dropspec cũ" |
| 3 | dropspec xi lanh n1159 LG1800WP 20M33D2210E310 | không cyl | `drop` | như trên |
| 4 | dropspec xi lanh n1016 LG350SC SC25G610D2 ("12 in line") | không cyl | `drop` | như trên |
| 5 | tờ thân khác n1053 LG48C QSB3.9-G2 | không cyl / disp / bore / fuel ×3 | `drop` (disp vốn không đọc: "Liquid") | như trên + `bo-doc-tieu-hao` |
| 6 | tờ thân khác n1069 LG120C QSB6.7-G3 | không disp / bore / fuel ×3, giữ cyl | `drop`, cyl "6 in line" giữ | như trên |
| 7 | tờ thân khác n1144 LG520WP 6M33D633E200 | không cyl / disp / bore / fuel ×3 | `drop` | như trên |
| 8 | tiêu hao n1085 LG288C 18.3 / 13.8 / 9.1 L/h (Khoa 24/11) | không fuel | gỡ: `sheetGates` bỏ (0,06 L/kWh ở 288 kW) | test "tiêu hao ≈ 0,06 L/kWh"; `gia-tri-sai` vẫn đạt |
| 9 | tiêu hao n1104 LG520C 38.4 / 29.2 / 20.8 | không fuel | gỡ: `sheetGates` bỏ (0,07–0,08 L/kWh) | như trên |
| 10 | tiêu hao n1107 LG600C 37 / 27.5 / 19.3 | không fuel | `drop` (kW prime không đọc ở #13 nên luật không chạy) | test "ngoại lệ dropspec cũ" |
| 11 | tiêu hao n1055 (ghi tổ máy LG288C, tờ là LG50C) | chưa từng áp: fuel 17.6 / 13.2 / 9.1 giữ | gỡ; fuel giữ | test (n1055 fuel "17.6") |
| 12 | tiêu hao n1056 (ghi LG288C, tờ là LG60C) | chưa từng áp: fuel giữ | gỡ; fuel giữ | so hợp giá trị: 0 mất fuel n1056 |
| 13 | 9 tờ cờ absurd không thêm kW (soát #1542 N4; 5 tờ có dòng đầu tờ đúng dạng) | prime chỉ kVA | `LONGKAI_HEAD_KW_OFF` (bộ + động cơ) 5 tờ | `sot-1542` N4 + test "5 tờ cờ absurd" |
| 14 | MODEL_MAKES LK224F → Stamford (n1055 dòng 38 "\| STAMFORD \| LK224F") | hãng Stamford | giữ: tệp nguồn cùng số dòng; "LONGKAI" không là hãng ALT_BRANDS nên đầu phát vẫn chưa hãng, mục áp như cũ | `model-makes.test.mjs` đạt |
| 15 | CUT_JOIN_LINES (spec-standard) 9 tờ "Turbo," + "Air/Air Cooling"… | nạp khí "turbo_aftercooled" | giữ: bộ đọc giữ ô nạp khí nguyên văn kể cả ô cắt (như bộ đọc cũ), dòng nguồn không đổi | test (n1073 asp "Turbo,"); bản chuẩn 0 mất |

(Không theo n, giữ nguyên ý: config-bot "Engine-DCEC Cummins không đọc hãng" → bộ đọc không đọc hãng động cơ; `LONGKAI` n113 bảng web đầu phát: không đụng.)

## 2. Bộ đọc `longkaiLG` (web/catalog.js)
- Nhận tờ khi: ba dòng đầu "| POWER YOUR FUTURE | <động cơ>" / "… Prime Power:" / "| LGxx | Standby Power:"; "| Technical Data | LGxx" và "| Model | LGxx" (2 ô) cùng tên; đúng một "| Model | <động cơ đầu tờ>" (2 ô). Thiếu một điều → không đọc (4 tờ).
- Công suất: mỗi mức chỉ khi kVA đầu tờ = ô "Rated prime / standard power | kva" của bảng; kW "W" không K (19 tờ: 11 dòng prime, 17 dòng standby) không đọc; kW prime ≠ số trong tên (24 tờ) không đọc.
- Đọc thêm so với bộ đọc cũ: tần số ("Frequency | Hz", luật tốc độ), standby kW, BĐK (DSE…), dầu, nước, khí xả (nhiệt độ, lưu lượng, áp suất ngược), lưu lượng khí nạp, ổ đỡ, kích thước + khối lượng hai bản; "Rated net power(with | fan)" + "| Kw | N" (nhãn gãy dòng).
- Không đọc (như cũ hoặc thận trọng): dung tích ("Liquid" không là đơn vị), hãng động cơ (họ mẫu trang), mã Stamford tương đương, ổn áp (đơn vị tách ô), độ ồn, độ cao, đấu dây, hệ nhiên liệu, khởi động, tiêu hao dầu, rơ-le nhiệt, nước tối đa, quạt, "Prime power | KVA" của động cơ, trailer.
- `sheet-datasheets.mjs`: `NAMING["longkai-power"] = byFile`, chữ theo `<tệp>__<sha1 URL>`, hai link cùng chữ là một tờ (`sameFile`). Chạy hai lượt (bẫy `keepOld`): lượt 2 bỏ 4 tờ không đọc lại khỏi `--urls`.

## 3. Test (20 tệp nhắc longkai)
- Sửa (đúng hơn, không nới):
  - `longkai-maxpower.test.mjs`: ca 2 — standby nay là dòng "Standby Power" đầu tờ (trước: undefined, có `rated`); thêm khẳng định kW standby ≠ số "Max power(with fan)"; engPower chỉ ở bản ghi động cơ (bản ghi đầu phát 0). Ca 3 — n1015 standby 330 kW trùng số "Rated net power(with fan) 330": cho qua CHỈ khi dòng "Standby Power: 330KW/412.5KVA" có trong bảng (chứng minh nguồn của standby).
  - `no-nho-bo-doc.test.mjs` mục 1: n1009 engPower nay thêm "Rated net power(with fan) 208" (nhãn gãy dòng, bộ đọc cũ bỏ sót); engPower chỉ ở bản ghi động cơ.
  - `sot-1542.test.mjs` N4: n1012 / n1050 chuyển từ "không kW" sang khẳng định kW 250 / 25 (soát #1551 câu 2); n1054 / 1132 / 1115 giữ "không kW".
- Không đổi, vẫn đạt trên dữ liệu thật: `bo-doc-tieu-hao` (n1053 / 1069 / 1144, n1158), `gia-tri-sai` (n1085 fuel75), `buoc-4-h` (n1067), `chuan-hoa-329` (n1101), `to-may-tach-dong-co` (LG22C hai động cơ), `crawl-dropped` (trang web n101–126), `bang-roi-29` (n113), `catalog-luu-ncc`, `to-may-thong-so-bo-phan`; dữ liệu tự dựng: `cand-majority`, `cand-layout`, `cand-china-plant`, `catalog-a`, `spec-read`, `std-engine`, `engine-key-junk`, `ctl-twin`.

## 4. Đo
- Cây đo: gốc main e091b79f, nhánh b053d2ad (= mã của 61f5e2f6 trừ phần main #1626 / #1633: penlucky, long-gen, IndexedDB; spec-diff CI trên 28c4501e cũng 0 đổi, 315 / 326).
- Mã đo (scratchpad, không commit): `recs.mjs` + `cmp.mjs` (hợp giá trị), `kiem.mjs` (chữ tờ), `stdcmp.mjs` (bản chuẩn), `qdiff.mjs` (mâu thuẫn hằng số), `motnguon.mjs`, `top30.mjs`, do-gop có ghi lý do loại cho 25 lượt.
- Bẫy mới (đã ghi `suppliers/CLAUDE.md`): rowExceptions cũng áp bản ghi tờ `parts`; so trước ↔ sau phải theo hợp giá trị từng tờ vì `partsRecords` chia thông số theo phần; tờ không đọc lại phải để ngoài `--urls` lượt 2, link trùng tệp phải ở trong.
