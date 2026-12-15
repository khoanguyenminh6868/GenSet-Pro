# catalogue-tiep — saonon / tide trang 1–2 / senci (tiếp catalogue-5-ncc mục 5)
- Kết luận: 3 PR NHÁP, CI xanh, verify 0 lỗi, không merge. Dữ liệu thêm 0 mất / 0 đổi bản ghi cũ; mọi bản ghi mới soát với chữ PDF bằng script riêng: 0 lệch.
- **#1793 saonon** `catalogue-tiep/saonon` (đầu nhánh df15d20f, đã gộp main 75c95d54): 8 tờ series 2019 tiếng Anh → n5001–5008, 300 dòng = **+600 bản ghi** (động cơ + đầu phát). Bộ đọc chung `sections` thêm `keep` / `side` / `drop`.
  - Soát chéo bản Trung / Nga cùng tờ: cột NƯỚC LÀM MÁT khác 58 dòng → không ghi cột đó; 5 dòng khác công suất / kích thước → bỏ. 23 dòng "S…CC" bỏ (danh mục đọc "250CC" như dung tích → bản ghi không tổ máy). Model bản vỏ ("…S") không ghi.
  - spec-diff main ↔ nhánh: chỉ saonon, 0 đổi / 0 mất / +600, đảo vai 0 → 0.
  - Top 30 (main 9d567566 ↔ dbb4842c, cùng bidhist 990 gói / 1.129 lượt): **153 lượt đổi** (58 chỉ đổi chỗ); 64 dòng saonon vào; 39 vào / 24 ra là dòng NCC khác cùng động cơ có bản ghi saonon mới (X13G2 Mitsubishi 28, X33G1 14, QSB5-G5 9…); 10 vào / 86 ra ở ranh của lượt có dòng mới; 2 cặp còn lại (wintpower ↔ eastern-lion / wintpower, IB2300046166#3, IB2400352866#0) là dòng mang đầu phát LSA47.2L9 — đầu phát saonon chào mới. 0 dòng chưa giải thích.
  - Test: `to-dau-phat-so-pha` 30 → 32 fact (LSA46.3M7 / M8 do saonon chào nhận dòng vreg LS 1010, phase 3).
- **#1794 tide trang 1–2** `catalogue-tiep/tide-trang-1-2` (đầu 2c72cc61, base #1789 `catalogue-5-ncc/tide`, đã gộp base mới fec6c961): C4 điều phối duyệt — trang 1–2 mượn tiêu đề trang 3 (`borrow`), MỌI dòng qua `TD_ORDER` (số trong model = PRP kVA; kW = 0,8 × kVA trong 0,5 kW / 2 %; ESP > PRP). **+126 dòng = +126 bản ghi động cơ**, 7 dòng trượt bỏ. Trên trang có tiêu đề phép kiểm trượt 8 / 447 (làm tròn, tên khác kVA; trang đó vẫn đọc theo tiêu đề riêng).
  - #1789 ↔ nhánh: 455 → 581 bản ghi, 0 mất / đổi. Top 30 (#1789 29123efd ↔ 6f620752): **83 lượt đổi** (0 chỉ đổi chỗ); 113 dòng tide mới vào; 1 dòng tide cũ (FB770-P) ra cùng lượt có 3 dòng tide mới (trần mỗi NCC); 29 + 3 dòng NCC khác cùng động cơ; 87 ra / 3 vào ở ranh; 1 cặp (kente ↔ eastern-lion, IB2300089150#0): dòng tide mới vào danh sách ứng viên dưới ranh làm điểm ranh đổi (188 → 189). 0 chưa giải thích.
- **#1795 senci** `catalogue-tiep/senci` (đầu 1d38e3b6, base #1793): catalogue 2025 `202504287584`, 6 trang MỘT bảng → n5001, **157 dòng = +157 bản ghi động cơ**; 12 bảng một ô n2001 cũ (0 bản ghi) bỏ, nguồn n2001 giữ. Bỏ: ESP ≤ PRP (2), 5 dòng WEICHAI 60 Hz có ô xi lanh trái mọi NCC khác ("8M33D1012E311 | 12": đọc thì `tach-mu-muon-so.test` đỏ), dòng gãy / "40HQ". Trang HAI bảng 50 | 60 Hz (DCEC 03–04, Yuchai, SDEC) KHÔNG đọc (chữ không nói nửa nào tần số nào).
  - Bản ghi senci 304 → 461, 0 mất. Top 30 (saonon dbb4842c ↔ senci b241ff43): **4 lượt đổi**, 0 dòng senci vào; 7 dòng NCC khác ra (động cơ có bản ghi senci mới: WP23D47E201, WP23D41E201, TAD550GE, TAD582VE) / 7 vào ở ranh. 0 chưa giải thích.
- KHÔNG làm: bobig (3 tờ, câu C6), genmac Professional + tờ 2018 (chờ C3 cũ của catalogue-5-ncc, câu C7), saonon tờ vỏ cách âm / Weichai (chỉ bản Trung) / sách GENSETS, tide bộ vỏ FC / HC (C5 cũ).
- Câu hỏi: `cau-hoi/catalogue-tiep.md` C1–C7, đều không chặn. Đề xuất chính: C3 sửa bộ đọc tên "S…CC" (PR riêng); C5 đọc trang hai bảng senci theo ảnh trên Actions; C2 không chọn bản in.
- Danh sách: `catalogue-tiep.tsv` (165 dòng bỏ có lý do, ba PR), `catalogue-tiep-top30-{saonon,tide,senci}.tsv` (mọi dòng vào / ra top 30 + nguyên nhân). Script: `catalogue-tiep-script/`.
- Lấy từ CI: suppliers + server xanh ở #1793 421d57e9, #1794 6f620752, #1795 b241ff43 (lượt mới sau gộp đang chạy). Tự chạy: verify, test liên quan, spec-diff (#1793), soát bản ghi, top 30 ×5 lượt.

## 1. saonon (#1793)
- Tệp (nhánh `pdf-dot-3/tai`): n5001 `20190627034437862` Cummins nhập 50 Hz (36 dòng), n5002 `…035137518` Perkins 50 Hz (57), n5003 `…035242674` CCEC | DCEC 50 Hz (22: hai bảng cạnh nhau, dòng 32 ô tách hai), n5004 `…035317330` Mitsubishi 50 Hz (23), n5005 `…042228893` Yuchai 50 Hz (67), n5006 `…043433565` Cummins nhập 60 Hz (21), n5007 `…043534034` DCEC | CCEC 60 Hz (37), n5008 `…043645877` Perkins 60 Hz (37).
- Cột ghi: Model (Open Type), Standby kVA / kW, Prime kVA / kW, Engine, Alternator, Fuel 100 % L/h, Dimension / Weight Open, Dimension / Weight Silent (`encSpecs`), Fuel tank L, Lube L. Thứ tự cột theo chữ `-layout` và tiêu đề bản Trung ("开式机组 | 静音机组 … 燃油箱 | 发动机型号 | 机油容量 | 冷却液容量").
- Soát chéo (script `sndiff.mjs`): 311 / 328 dòng đọc được trùng nguyên dòng với bản Trung; khác: nước làm mát 15 (CN) + 43 (RU), công suất 4 dòng (RU), kích thước trần 1 (RU, S90AC 2200 ↔ 1500); 13 + 2 dòng bản kia tách dòng (không so được).
- 27 tổ máy trùng bảng 2023 (cùng động cơ + kVA standby), 29 cùng tên khác động cơ (vd. S825YC YC6C1020-D31 ↔ 2023 YC6TD1000-D30): xem C4.

## 2. tide trang 1–2 (#1794)
- 50 Hz: trang 1 30 dòng, trang 2 37; 60 Hz: 30 + 29. Bỏ (TD_ORDER): FB21-SA (19 kW ↔ 23 kVA), PC31-LP, FB90-LP (100 kVA), FB100-LP (110), FB100X-LP, FB113X-LP, FB125X-LP.
- Câu trích nguồn n5001 / 5002 = mọi dòng bảng (cách #1789), `accessedAt` giữ 2026-12-13.

## 3. senci (#1795)
- Trang đọc: DCEC 50 Hz (trang 01) 22, CCEC 50 Hz 28, WEICHAI 50 Hz 25, WEICHAI 60 Hz 21, PERKINS 50 Hz 25, VOLVO PENTA 50 Hz 36.
- Bộ đọc chung thêm `kwOnly` (fits so kW ÷ 0,8, không ghi) và `above` (ESP > PRP). "TADS8OVE" giữ như in.

## 4. Bẫy mới (đã ghi `suppliers/CLAUDE.md` từng PR)
- `known` không bắt trùng với bảng một ô chữ `-layout` (saonon 2023, senci n2001).
- Tên tổ máy "S250CC" → bản ghi không tổ máy (bộ đọc tên tổ máy của catalog.js); "SC250CCF" đọc được.
- Hai PR cùng sửa `catalog-text.mjs` + một dòng `suppliers/CLAUDE.md` cạnh nhau: gộp tay mỗi lần base đổi (đã gộp 3 lần trong phiên).
