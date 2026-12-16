# do-gop dựng cỡ máy như bot thật (C1 do-gop-hsmttext, Khoa duyệt 16/12/2026)

**Kết luận**: `do-gop.mjs` nay dựng cỡ máy như bot (`sizesFor` từ Phân tích + `partSizesOf`; một cỡ: `prepCapOf` = biểu thức `prep`); `--size bidhist` giữ kiểu cũ.
Trên main 8a2db8e3: kiểu cũ **1.129 lượt**, kiểu bot **1.005 lượt** (0 lỗi cả hai). **362 lượt đổi cỡ máy** (149 mất, 25 mới, 33 đổi cap, 155 chỉ đổi tập cỡ của gói) ở 179 gói.
**Top 30 đổi ở 202 lượt** (118 gói): 149 lượt mất (141 có dòng), 25 lượt mới, 29 đổi cap, 7 đổi tập cỡ. Dòng ra **4.109**, vào **1.142**. Lượt cùng cỡ + cùng tập cỡ mà top đổi: **0** (không dòng nào không giải thích được).
Nguyên nhân lớn nhất: **120 / 990 gói không có doc Phân tích trên web** → bot chỉ có tên gói; tên không ghi công suất thì không có cỡ → **118 lượt / 2.790 dòng ra** chỉ vì vậy.
**395 gói** có cỡ Phân tích khác cỡ bidhist (danh sách + lý do: `do-gop-co-may-goi.tsv`); 214 trong đó chỉ khác số lượng máy ("N x"), không đổi lượt.

- PR: #1836 (nháp) https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1836 — head 59f82ebf. CI trên 59f82ebf: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49870390387 xanh, server xanh.
- Đo: cây code = main 8a2db8e3 (worktree), script đo của nhánh; CHUNG bidhist (tải 2026-12-16T18:14Z, 1.630 doc, 990 gói) và CHUNG kho (18:15Z: hsmt 970, hsmttext 1.143, notice 0, configmatch 0, analysis 870); cả hai kiểu chữ HSMT = bot (mặc định #1783). Chạy song song: mới 3.598 s / RAM 5,26 GB, cũ 3.778 s / 5,55 GB.
- Kiểu cũ ra đúng 1.129 lượt như #1783 (chữ bot, cỡ bidhist). Meta kiểu bot: `coMay` phanTich 846, theoTen 144, khongCongSuat 135, nhieuLuot 118.
- Lượt mất 149: 118 gói không có doc Phân tích (tên không ghi công suất hoặc ra ít cỡ hơn kvas), 28 Phân tích ghi ít cỡ hơn / không ra cỡ, 3 Phân tích không ghi `generatorCapacity`.
- Lượt mới 25: Phân tích ghi cỡ mà kvas không có / không ra (vd. IB2400027657 kvas rỗng → nay 706 kVA standby), cỡ đơn vị khác (10 kW ↔ 10 kVA), cỡ dự phòng của Phân tích thành lượt.
- Đổi cap 33 lượt (29 đổi top): 30 là CÙNG SỐ nhưng cap bot mang mức `standby` (prepCapOf đọc chữ "dự phòng" của Phân tích khi tên gói không có số; 27 đổi top); 1.500 kW → 1.200 kW (IB2300248981, cùng máy 1.200 kW / 1.500 kVA); 8,5 → 0,5 kVA (IB2400121273, xem C2); 354.500 kVA → 300.000 kW (IB2600152962, top giữ).
- Đổi tập cỡ 155 lượt (7 đổi top): chỉ khác số lượng / cỡ khác của gói trong `sizing`; 7 lượt đổi top đều có đầu vào `hintsOf` khác (multiSize, phase, minCyl, minDisp, maxFuel…; cột `dau_vao_khac`).

## Cách đo
- Mới: `node suppliers/do-gop.mjs <wt-main> <wt-main>/suppliers/cn moi.json --bidhist bidhist.json --hsmt hsmt.json` (mặc định `--text bot --size bot`); cũ: thêm `--size bidhist`. Kho tải bằng `--save-bidhist` / `--save-hsmt` ở lượt mới, lượt cũ đọc lại cùng tệp.
- So (script phiên, không commit): dựng lại cỡ của từng gói ở hai kiểu bằng CHÍNH hàm của cây code (`sizesOf` + `runsOf` cũ, `HT.botSizesOf` mới), kiểm mọi khoá lượt dựng lại có trong tệp kết quả (0 thiếu, 0 thừa), ghép lượt theo nhãn cỡ (cap + mức + phần; gói một cỡ ↔ một cỡ thì ghép thẳng), rồi so top 30. Lượt ghép mà cap + tập cỡ giống nhau: đầu vào `candidates` giống hệt → top phải giống (944 / 944 giống; 0 khác). Lượt cùng cap khác tập cỡ: dựng lại `hintsOf` / `originOfHsmt` / `syncOfRun` / `partsOnlyOf` / `gensetOriginOf` ở hai `sizing` và ghi trường khác.
- Mọi dòng vào / ra quy về nguyên nhân của lượt chứa nó (lượt mất → mọi dòng ra; lượt mới → mọi dòng vào; đổi cap / tập cỡ → đầu vào candidates đổi đúng ở cap / sizing): `do-gop-co-may-dong.tsv` (5.251 dòng, cột `nguyen_nhan`).
- Danh sách: `do-gop-co-may.tsv` (362 lượt đổi cỡ: lượt cũ / mới, cap, loại, nguyên nhân, cỡ bidhist / Phân tích, tập cỡ, đầu vào khác, số dòng ra / vào, đổi thứ tự, đổi điểm), `do-gop-co-may-dong.tsv` (mọi dòng vào / ra), `do-gop-co-may-goi.tsv` (395 gói cỡ khác + lý do). Không có chữ HSMT: chỉ số TBMT, cỡ đã đọc ra, khoá dòng NCC, điểm.
- Kiểm: `node --test suppliers/do-gop-co-may.test.mjs suppliers/do-gop-hsmttext.test.mjs suppliers/do-gop-resume.test.mjs` 22 / 22 (tự chạy); CI suppliers (cả `suppliers/*.test.mjs`) xanh trên 59f82ebf.

## Vì sao cỡ Phân tích khác cỡ bidhist (395 gói, `do-gop-co-may-goi.tsv`)
- Cơ chế: kiểu cũ đọc `config.kvas` của bidhist (danh sách số TRƠ của bản trích Chương V) bằng `sizesOf` + ngữ cảnh chữ bidhist; bot đọc câu `generatorCapacity` của Phân tích ("2 x 250 kVA (liên tục …)") bằng `sizesOf` không ngữ cảnh, số đầu mỗi vế + chữ mức.
- 214: cùng số, Phân tích ghi số lượng "N x" (không đổi lượt; chỉ `sizing.sizes` có `qty`).
- 59: không có doc Phân tích → theo tên gói (50: tên không ghi công suất → không cỡ, không lượt).
- 38: khác số do hai định mức của cùng máy (liên tục ↔ dự phòng / tối đa ~3–60 %): một bên lấy số liên tục, bên kia số dự phòng / tối đa, hoặc Phân tích ghi "120/132KVA", "20/22 kVA".
- 23: cùng số, Phân tích ghi mức dự phòng (cap `standby`).
- 24: cùng tập cỡ nhưng cap lượt một cỡ khác (prepCapOf đọc Phân tích / `hsmt.capacity`; kvas không có).
- 14: bidhist có thêm cỡ là số dự phòng / tối đa của cùng máy tách thành cỡ riêng (vd. "8,5 kVA liên tục, dự phòng ≥ 12 kVA"); Phân tích ghi một cỡ.
- 11: cùng máy, khác đơn vị: Phân tích ghi kW trước ("16 kW / 20 kVA") nên cỡ bot là kW.
- 5: Phân tích có thêm cỡ (số dự phòng thành cỡ riêng; IB2300232318 "động cơ … công suất >=15.2kw" thành cỡ 15,2 kW, xem C2).
- 7 ca lẻ (5 không gần cỡ nào + 2 Phân tích không ghi `generatorCapacity`; tổng 214 + 59 + 38 + 11 + 23 + 24 + 14 + 5 + 7 = 395): IB2300248981 "≥ 1200/1500 (kW/kVA)" không ra cỡ; IB2400027657 kvas rỗng; IB2400121273 "8,5 + 0,5KVA"; IB2400215103 tên 15 kVA ↔ Chương V 5 kVA (bot cap theo tên 15); IB2400614433 "từ 10 KVA đến 250 KVA" (bot một cỡ 10); 2 gói Phân tích không ghi `generatorCapacity`.

## Câu hỏi cho Khoa (cũng ở `cau-hoi/do-gop-co-may.md`)
- C1: 120 gói bidhist không có doc Phân tích → kiểu bot mất 118 lượt (2.790 dòng ra) không do mã đổi. Đề xuất: gói KHÔNG có doc Phân tích thì lấy lại cỡ bidhist (như chữ HSMT lấy lại chữ bidhist, ghi `coMay.goiThay`), gói có Phân tích theo bot.
- C2: lỗi đọc cỡ của bot thấy khi đo (không sửa ở PR này): IB2400121273 bot đo cỡ 0,5 kVA; IB2300232318 công suất động cơ 15,2 kW thành cỡ; IB2300248981 "(kW/kVA)" không ra cỡ; gói một cỡ cap theo tên trước Phân tích (IB2400215103 15 ↔ 5 kVA). Đề xuất: việc riêng sửa `sizesOf` / `prepCapOf`, đo top 30.
