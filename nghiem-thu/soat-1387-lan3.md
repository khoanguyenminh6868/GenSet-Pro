# Soát độc lập #1387 lần 3 (fix/s1l2-r1-pha 6aae4c87, tờ đầu phát theo số pha) — 09/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: KHÔNG ĐẠT.** Đã sửa đúng L2 lần 2. 91 lượt đổi hạng 1 đều có lý do đúng. Nhưng luật Khoa chốt 09/12 mới áp được một phần (L1, L2 dưới).
- **(1) 29 nguồn L2: ĐẠT.** `sheetPhaseOf` trên 565 nguồn có fact đầu phát so với bảng đọc tay lần 2: **565 / 565 đúng**. Đổi so với lần 2 chỉ có 29 nguồn L2
  (himoinsa ×13, himoinsa-china ×13, aosif 1065, sanq-power 1001 / 1069) + beidou 103 (ghi cả hai → null, N1 lần 2). Đọc lại từng trang himoinsa: **12 ba pha /
  14 một pha** — tác giả đúng. Lần 2 ghi tóm tắt "11 / 15" là đếm nhầm (từng dòng bảng A lần 2 vẫn đúng).
- **(2) Luật mới: KHÔNG ĐẠT.**
  - Đặc tính khung dùng cho mọi tổ máy: ĐÚNG (excit / insul / ip / overspeed của tờ ghi cả hai không mang số pha).
  - **L1 (chặn): "công suất lấy đúng cột 3 ph. / 1 ph." mới áp cho `altColumns` (cân bằng công suất `comboChecks`).** `contKva` vẫn lọc cứng
    `x.phase === 3`, nên `altFit` (kiểm C), `makerAltFix.below` (đầu phát dòng ghi dưới mức tờ hãng) và `makerAlts` (danh sách đầu phát theo tờ hãng)
    vẫn lấy CỘT BA PHA cho gói một pha. Ví dụ đo trên nhánh, yêu cầu 1 pha 12 kVA, 50 Hz, cấp H: TALA40C cột 1 ph. liên tục = **7 kVA** mà `altFit` trả
    **"ok", 13 kVA** ("Continuous cấp H 125 K / 40 °C, 50 Hz, 3 pha, 380 / 400 / 415 V"); TAL040D 1 ph. 10,5 → "ok" 15; TAL042C 1 ph. 19 → 32. TALA40C
    đứng hạng 1 ở 3 lượt HSMT một pha trên nhánh (rcg-power 403D11G / 403D15G), nên lỗi chạm tới cấu hình thật. Sửa: truyền số pha tổ máy vào
    `altNeedOf` / `contKva` (một pha: cột 1 ph., điện áp 100–260 V), test bằng TALA40C.
  - **L2 (chặn): "THD / điều chỉnh áp CHỈ tổ máy 3 pha" chưa đúng.** (a) tờ ghi cả hai mà đề mục không ghi pha — leroy-somer-fuzhou 1004 (TAL-A46), 1010
    (LSA 46.3), 1018 (TAL 046, bảng "| Phase | 3 ph. | 1 ph. …") và kwise-generator 1002 ("| Phase | 3-Phases | 3-Phases | 1-Phase") — THD / vreg vẫn
    `phase` null = dùng cho MỌI tổ máy, kể cả một pha: **30 fact** (1004 vreg 6, 1010 vreg 4, 1018 thd 12 + vreg 6, kwise thd 1 + vreg 1) + **18 thuộc
    tính** `lsSheetAttrs` vreg (1004 / 1010 / 1018 mỗi tờ 6). (b) PR làm THÊM điều Khoa không chốt: vreg của phần "Dedicated single-phase" (1015–1017,
    "| Voltage regulation (*) | ± 1 %", **17 fact**) mang phase 1 → cộng cho tổ máy một pha; test `to-dau-phat-so-pha` khoá hành vi này. Sửa đề
    xuất: với nguồn ghi cả hai số pha, khoá thd / vreg luôn phase 3 (đề mục ba pha hoặc không ghi pha); phần một pha → bỏ, trừ khi Khoa đồng ý (b).
    Ảnh hưởng đo được hôm nay: 0 — các đầu phát đó (TAL046, TALA46, LSA463, KAL184E3, TAL040 / 042 / 044) không có trong top 30 lượt một pha nào.
  - Test: `to-dau-phat-so-pha.test.mjs` + `ratings.test.mjs` 20 / 20 qua trên 6aae4c87; CI suppliers / server xanh. Nhưng chưa có test cho L1, và test (b) khoá
    hành vi lệch luật.
- **(3) Top 30: ĐẠT** (đo lại độc lập, main 88796014 ↔ 6aae4c87, CÙNG bidhist tải 2026-12-09T04:57:40Z, 875 gói / 995 lượt, 0 lỗi): **174 lượt top 30 đổi**
  (tác giả 181, bidhist khác bản 08/12 22:47Z), **7.233 dòng-lượt giảm điểm, 0 tăng** (so theo đa tập điểm từng khoá dòng). **91 lượt đổi hạng 1 — đúng y
  tập 91 lượt của tác giả**, cả 91 là HSMT MỘT pha (tính lại `hintsOf` có cỡ như do-gop). Lý do từng lượt (bảng `soat-1387-lan3.tsv`): dòng hạng 1 cũ luôn
  giảm điểm vì đầu phát của nó mất khoá chỉ có ở fact nguồn BA pha (S0L1H1 mất 10 khoá: stamford 1081, fdk-energy 1077, airflow himoinsa 127 / 136 / 139
  ba pha; PI044F 6: stamford 1006, gb-power 1002, huachai-deutz 108; S0L2G1 9; S0L2P1 / S0L1P1 / NF184G 5: fdk-energy "| Phase | Three"; S164G128 3:
  genlitec 1010; PI144E 3: gb-power 1004). Dòng hạng 1 mới: đầu phát chỉ còn khoá từ nguồn null / một pha / đặc tính khung (S184G20 / G22 giữ insul /
  excit / avr của genlitec 1002 / 1003 ghi cả hai; TALA40F giữ đặc tính khung, mất vreg ba pha — đúng luật mới). 33 lượt dòng mới giữ điểm, 58 lượt dòng mới
  cũng giảm nhưng ít hơn.
- **N1 (báo cáo tác giả):** `s1l2-r1-hang1.tsv` ghi "dòng mới giữ điểm X" ở cả 58 lượt mà cột điểm của chính bảng cho thấy dòng mới GIẢM (vd IB2200053768
  S0L1L1 287→272). Sửa chữ giải thích.
- **Câu cần Khoa quyết:** (1) trả #1387 về tác giả sửa L1 + L2 (đề xuất: có); (2) vreg phần "Dedicated single-phase" của tờ Leroy-Somer (± 1 %, AVR R121)
  có được dùng cho tổ máy MỘT pha không — đề xuất: **không** (giữ đúng câu chốt 09/12 "THD / điều chỉnh áp chỉ tổ máy 3 pha"; nếu Khoa muốn dùng thì ghi
  thành quyết định mới).
- Còn mở từ lần 2 (không chặn): N3 (30 tờ Stamford / Wintpower ra 3 nhờ chữ "three-phase … rectifier" / "MX341 … rms"), N2 kwise eff "50Hz400V".

## Cách soát
- `phase-a.mjs`: `sheetPhaseOf` của nhánh cho 565 nguồn ở bảng A lần 2 (`soat-1387-lan2.tsv`), so `so_pha_doc_tay` (beidou: luật ghi cả hai → null).
  Đọc tay dòng "| | Voltage | Frequency | Phase | …" của 26 trang himoinsa.
- `thd-vreg.mjs`: `modelFacts` + `sourceRatings` trên toàn `cn/` của nhánh, mọi fact / thuộc tính thd / vreg của 16 nguồn ghi cả hai số pha, theo `phase`.
- `contkva.mjs`: `contKva` / `altFit` của nhánh trên TALA40C, TAL040D, TAL042C với yêu cầu một pha.
- `do-gop.mjs` hai cây trên cùng bidhist (lưu ngoài repo); `cmp.mjs` (top 30, hạng 1, điểm theo đa tập, số pha HSMT có cỡ); `why.mjs` (khoá đầu phát mất ở
  gói một pha theo `phaseFits`, kèm nguồn).
