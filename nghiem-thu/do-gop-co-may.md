# do-gop dựng cỡ máy như bot thật (C1 do-gop-hsmttext 16/12/2026; C1 do-gop-co-may Khoa 17/12/2026)

**Kết luận**: `do-gop.mjs` `--size bot` (mặc định) dựng cỡ như bot (`sizesFor` từ Phân tích + `partSizesOf`; một cỡ `prepCapOf`); gói KHÔNG có doc Phân tích lấy lại cỡ bidhist (Khoa 17/12/2026, meta `coMay.goiThay`); `--size bidhist` = kiểu cũ.
Đo lại trên main 8a2db8e3 (head nhánh cd7cb9c8): kiểu cũ **1.129 lượt**, kiểu bot **1.122 lượt**, 0 lỗi. **237 lượt đổi cỡ máy** (31 mất, 24 mới, 33 đổi cap, 149 chỉ đổi tập cỡ) ở 123 gói.
**Top 30 đổi ở 91 lượt** (64 gói): 31 lượt mất, 24 lượt mới, 29 đổi cap, 7 đổi tập cỡ. Dòng ra **1.319**, vào **1.112**. Lượt cùng cỡ + cùng tập cỡ mà top đổi: **0** (mọi dòng vào / ra quy được về lượt chứa nó).
120 gói không có doc Phân tích: lấy lại cỡ bidhist → 0 lượt đổi (lần đo 16/12 theo bot: mất 118 lượt / 2.790 dòng ra chỉ vì thiếu doc).
**336 gói** có Phân tích mà cỡ khác bidhist (danh sách + lý do: `do-gop-co-may-goi.tsv`); 214 trong đó chỉ khác số lượng máy ("N x"), không đổi lượt.

- PR: #1836 (nháp) https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1836 — head cd7cb9c8. CI trên cd7cb9c8: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49947150612 xanh, server https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49947150573 xanh.
- Đo: cây code = main 8a2db8e3 (worktree), script đo của nhánh cd7cb9c8; CHUNG bidhist (tải 2026-12-16T18:14Z, 1.630 doc, 990 gói) và CHUNG kho (18:15Z: hsmt 970, hsmttext 1.143, notice 0, configmatch 0, analysis 870) như lần đo 16/12; chữ HSMT kiểu bot ở cả hai. Chạy song song: mới 3.530 s / RAM 5,27 GB, cũ 3.655 s / 5,32 GB. Kết quả kiểu cũ y TỪNG BYTE lần đo 16/12.
- Meta kiểu bot: `coMay` phanTich 846, theoTen 24 (có doc Phân tích mà không ghi công suất), bidhistThay 120, khongCongSuat 33, nhieuLuot 117.
- Lượt mất 31: 28 Phân tích ghi ít cỡ hơn kvas / không ra cỡ (vd. số dự phòng của kvas thành cỡ riêng, Phân tích ghi một cỡ), 3 Phân tích không ghi `generatorCapacity` (theo tên, tên không ghi công suất).
- Lượt mới 24: Phân tích ghi cỡ mà kvas không có / không ra (vd. IB2400027657 kvas rỗng → nay 706 kVA standby), cỡ khác đơn vị (10 kW ↔ 10 kVA), cỡ dự phòng của Phân tích thành lượt; 3 gói Phân tích không ghi công suất mà tên có số.
- Đổi cap 33 lượt (29 đổi top): 30 là CÙNG SỐ nhưng cap bot mang mức `standby` (prepCapOf đọc chữ "dự phòng" của Phân tích khi tên gói không có số; 27 đổi top); 1.500 kW → 1.200 kW (IB2300248981, cùng máy 1.200 kW / 1.500 kVA); 8,5 → 0,5 kVA (IB2400121273); 354.500 kVA → 300.000 kW (IB2600152962, top giữ). Lỗi đọc cỡ của bot: C2, giao phiên khác.
- Đổi tập cỡ 149 lượt (7 đổi top): chỉ khác số lượng / cỡ khác của gói trong `sizing`; 7 lượt đổi top đều có đầu vào `hintsOf` khác (multiSize 6, minCyl 5, phase 4, cylLayout 4, maxFuel 4, minDisp 3, minPrime 3, maxFuel75 3, comprReq 2, volt / sizeNote / maxFuel50 1; cột `dau_vao_khac`).
- So với lần đo 16/12 (chưa luật C1): 362 → 237 lượt đổi cỡ, 202 → 91 lượt đổi top, dòng ra 4.109 → 1.319, vào 1.142 → 1.112; phần chênh đúng bằng các lượt của 120 gói không có Phân tích.

## Cách đo
- Mới: `node suppliers/do-gop.mjs <wt-main> <wt-main>/suppliers/cn moi.json --bidhist bidhist.json --hsmt hsmt.json` (mặc định `--text bot --size bot`); cũ: thêm `--size bidhist`.
- So (script phiên, không commit): dựng lại cỡ từng gói ở hai kiểu bằng CHÍNH hàm của cây code (`sizesOf` + `runsOf` cũ; `HT.botSizesOf` mới, gói không có doc Phân tích = kiểu cũ), kiểm mọi khoá lượt dựng lại có trong tệp kết quả (0 thiếu, 0 thừa), ghép lượt theo nhãn cỡ (cap + mức + phần; gói một cỡ ↔ một cỡ thì ghép thẳng), rồi so top 30. Lượt ghép cùng cap + tập cỡ: đầu vào `candidates` giống hệt → top giống (1.062 / 1.062; 0 khác). Lượt cùng cap khác tập cỡ: dựng lại `hintsOf` / `originOfHsmt` / `syncOfRun` / `partsOnlyOf` / `gensetOriginOf` ở hai `sizing`, ghi trường khác.
- Mọi dòng vào / ra quy về nguyên nhân của lượt chứa nó (lượt mất → mọi dòng ra; lượt mới → mọi dòng vào; đổi cap / tập cỡ → đầu vào candidates chỉ khác ở cap / sizing): `do-gop-co-may-dong.tsv` (2.431 dòng, cột `nguyen_nhan`).
- Danh sách: `do-gop-co-may.tsv` (237 lượt đổi cỡ: lượt cũ / mới, cap, loại, nguyên nhân, cỡ bidhist / Phân tích, tập cỡ, đầu vào khác, số dòng ra / vào, đổi thứ tự, đổi điểm), `do-gop-co-may-dong.tsv`, `do-gop-co-may-goi.tsv` (336 gói + lý do). Không có chữ HSMT: chỉ số TBMT, cỡ đã đọc ra, khoá dòng NCC, điểm.
- Kiểm: `node --test suppliers/do-gop-co-may.test.mjs suppliers/do-gop-hsmttext.test.mjs suppliers/do-gop-resume.test.mjs` 22 / 22 (tự chạy; test mới kiểm gói không có Phân tích ra y kiểu cũ + `coMay.goiThay`); CI suppliers (mọi `suppliers/*.test.mjs`) xanh trên cd7cb9c8.

## Vì sao cỡ Phân tích khác cỡ bidhist (336 gói có Phân tích, `do-gop-co-may-goi.tsv`)
- Cơ chế: kiểu cũ đọc `config.kvas` của bidhist (danh sách số TRƠ của bản trích Chương V) bằng `sizesOf` + ngữ cảnh chữ bidhist; bot đọc câu `generatorCapacity` của Phân tích ("2 x 250 kVA (liên tục …)") bằng `sizesOf` không ngữ cảnh, số đầu mỗi vế + chữ mức.
- 214: cùng số, Phân tích ghi số lượng "N x" (không đổi lượt; chỉ `sizing.sizes` có `qty`).
- 38: khác số do hai định mức của cùng máy (liên tục ↔ dự phòng / tối đa ~3–60 %), hoặc Phân tích ghi "120/132KVA", "20/22 kVA".
- 24: cùng tập cỡ nhưng cap lượt một cỡ khác (prepCapOf đọc Phân tích / `hsmt.capacity`; kvas không có).
- 23: cùng số, Phân tích ghi mức dự phòng (cap `standby`).
- 14: bidhist có thêm cỡ là số dự phòng / tối đa của cùng máy tách thành cỡ riêng; Phân tích ghi một cỡ.
- 11: cùng máy, khác đơn vị: Phân tích ghi kW trước ("16 kW / 20 kVA").
- 5: Phân tích có thêm cỡ (số dự phòng thành cỡ riêng; IB2300232318 công suất động cơ 15,2 kW thành cỡ).
- 7 ca lẻ: IB2300248981 "≥ 1200/1500 (kW/kVA)" không ra cỡ; IB2400027657 kvas rỗng; IB2400121273 "8,5 + 0,5KVA"; IB2400215103 tên 15 kVA ↔ Chương V 5 kVA; IB2400614433 "từ 10 KVA đến 250 KVA"; 2 gói Phân tích không ghi `generatorCapacity`. (214 + 38 + 24 + 23 + 14 + 11 + 5 + 7 = 336.)
- 120 gói không có doc Phân tích (2022: 22, 2023: 39, 2024: 30, 2025: 16, 2026: 13; không lệch id với danh sách stamps `analysis`) không vào danh sách: lấy lại cỡ bidhist.

## Câu hỏi
- C1, C2 (cau-hoi/do-gop-co-may.md) Khoa đã đáp 17/12/2026: C1 đã làm ở cd7cb9c8; C2 giao phiên khác. Không có câu mới.
