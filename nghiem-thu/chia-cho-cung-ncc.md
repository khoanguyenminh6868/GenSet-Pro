# Dòng lặp cùng NCC + cùng động cơ chờ NCC khác (chia-cho-cung-ncc, lần 2 — 14/12/2026)

**Kết luận lần 2:** đã làm điều kiện Khoa duyệt 15/12: máy đạt tỉ số nén KHÔNG nhường chỗ vì luật dòng lặp. PR nháp **#1703**, đầu nhánh **9aaa192b** (gộp main 9e28380b), CI xanh (suppliers run 49345369072, server run 49345369025). Đo lại main 9e28380b ↔ 9aaa192b: **không lượt nào giảm số máy đạt nén**; hạng 1–5, số dòng, trần đều không xấu đi. Chưa merge, chờ soát độc lập trên 9aaa192b.

| Khoa cần biết | main 9e28380b → 9aaa192b |
|---|---|
| Lượt đổi top 30 (do-gop, 1.129 lượt, 0 lỗi, bidhist 14/12 15:49Z) | **177 lượt**, 265 dòng ra / 266 dòng vào |
| Hạng 1–5 | không đổi ở lượt nào |
| Số dòng mỗi lượt | không lượt nào ít hơn; 1 lượt thêm 1 dòng (IB2400617546#0 22 → 23) |
| Trần NCC > 4 / động cơ > 3 | 0 → 0 |
| Trần hãng > 10 | 1 → 1: cùng lượt IB2400238834#0, SDEC 11 cả hai bên (lượt lấp `free`, như trước) |
| Máy đạt tỉ số nén (`comprMet`) trên lượt đổi | **729 → 730**; lượt giảm: **0** (IB2500410768#2 17 → 18) |
| Dòng dư cùng NCC + cùng động cơ | 918 → 723 (lượt có dư 593 → 480) |
| NCC / model / hãng TB (mọi lượt) | 14,36 → 14,42 · 18,19 → 18,20 · 7,96 → 7,96 |
| Điểm TB dòng vào / ra | 269,5 / 285,3 (vào < ra ở 187 / 265 cặp, có chủ ý: NCC khác của model thường điểm thấp hơn) |
| Điểm TB cả 30 dòng | 296,14 → 296,02; lượt đổi TB −0,80 / lượt |

**Điều kiện mới** (`candidates`): gói đòi tỉ số nén ≥ / ≤ / khoảng (`hints.comprReq`, cờ điểm thông số bật — đúng điều kiện của `comprTier`) mà lượt có dòng lặp phải chờ → chọn lại CẢ lượt không có luật dòng lặp; bản đó nhiều dòng `comprMet` hơn thì lấy bản đó. Dùng cờ `comprMet` của bước chấm, không chấm lần hai. Bản không có luật dòng lặp chính là luật của main, nên số máy đạt không bao giờ thấp hơn main.
- Xét ở **35 / 219** lượt đòi nén (lượt có dòng lặp phải chờ); đổi kết quả ở **2** lượt: IB2300094137#0 (đạt 16 → 18) và IB2500533266#0 (20 → 21), nay top 30 GIỐNG HỆT main. Danh sách 35 lượt: `chia-cho-cung-ncc-nen.tsv`.
- **C2** (luật B 3 chỗ một hãng G7 / G20, chưa đổi): điều kiện mới chạm đúng hai lượt trên — cả hai là ca `MAKE_ROWS` Baudouin của lần 1 (mục 4). 33 lượt còn lại được xét nhưng giữ bản có luật (số đạt bằng nhau).
- So từng lượt `pick` KHÔNG đủ: dò ngẫu nhiên 400 bộ dữ liệu nhỏ, bản so theo từng `pick` vẫn mất máy đạt ở 4 / 400 bộ (chỗ nhường ở lượt 3 chỗ một hãng làm máy đạt mất chỗ ở lượt lấp chung sau); bản so cả lượt: 0 / 400. Ca đó vào test.
- Test: `chia-cho-cung-ncc.test.mjs` 8 ca (thêm: ca lỗi cũ — gói đòi nén, cefe212b ĐỎ, 9aaa192b xanh; và gói không đòi nén thì luật dòng lặp vẫn áp). `cand-ab` + `chia-cho-model` xanh.
- Mọi dòng đổi: `chia-cho-cung-ncc.tsv` (531 dòng, cột `nguyen_nhan`): ra 196 dòng lặp chờ NCC khác + 69 dây chuyền; vào 178 NCC khác của model có dòng lặp ra + 54 NCC mới của model đã có trong top + 34 dây chuyền. 175 lượt còn lại đổi y như lần 1 (main 9e28380b không đổi top 30 so với 77982116 trên bidhist này: cùng số liệu mọi lượt).
- Chưa đo 6 gói kiểm chuẩn (không có trong bidhist).
- Câu hỏi: không có câu mới.

---

## Lần 1 (đầu nhánh cefe212b, base 77982116 — đã thay bằng lần 2)
**Kết luận:** đã sửa, PR nháp **#1703** (nhánh `fix/chia-cho-cung-ncc`, đầu nhánh `cefe212b`, base main `77982116`), CI xanh. Luật chạy đúng ý: số dòng dư cùng NCC + cùng động cơ giảm 21 %, số NCC tăng nhẹ, hạng 1–5 / trần / số dòng giữ nguyên. Đổi lại, các dòng vào có điểm thấp hơn dòng ra mà chúng thay (thấp hơn ở 191 / 270 cặp, TB −18 điểm; điều này là có chủ ý, vì NCC khác của model thường điểm thấp hơn) và có 3 lượt đổi số máy đạt tỉ số nén (−2 dòng thực). Không thấy danh sách tệ đi rõ. **Đề xuất: merge.**

| Khoa cần biết | main 77982116 → nhánh |
|---|---|
| Lượt đổi top 30 (do-gop, 1.129 lượt, 0 lỗi) | **179 lượt** (15,9 %), 270 dòng ra / 271 dòng vào |
| Hạng 1–5 | **không đổi ở lượt nào** |
| Số dòng mỗi lượt | 1.128 lượt bằng nhau; 1 lượt **thêm** 1 dòng (IB2400617546#0 22 → 23); không lượt nào ít hơn |
| Vi phạm trần (NCC > 4, động cơ > 3) | 0 → 0. Hãng > 10: 1 → 1 (cùng một lượt; lượt lấp cuối `free` bỏ qua trần hãng, như trước) |
| Dòng dư cùng NCC + cùng động cơ (khác đầu phát) | **918 → 723** (lượt có dư 593 → 479). #1685 đo 914 trên bidhist cũ |
| Số NCC / model / hãng khác nhau TB (mọi lượt) | NCC 14,36 → **14,42** · model 18,19 → 18,20 · hãng 7,96 → 7,96 |
| Trên 179 lượt đổi | NCC tăng ở 65 lượt, giảm ở 5; model tăng 22 / giảm 8; hãng tăng 1 / giảm 5 |
| Điểm TB dòng vào / dòng ra | 269,2 / 287,1 (ghép cặp theo thứ hạng điểm: vào < ra ở 191 / 270 cặp) |
| Điểm TB cả 30 dòng | mọi lượt 296,14 → 295,99; lượt đổi TB −0,91 / lượt, tệ nhất IB2300094137#0 −12,5 |
| Dòng đạt tỉ số nén (`comprMet`) trên lượt đổi | 768 → 766: IB2300094137#0 18 → 16, IB2500533266#0 21 → 20, IB2500410768#2 17 → 18 |

**Ví dụ** (vào thay ra, điểm): IB2300171891#0 fdk-energy 403A-15G2 251 thay dòng lặp kaihua 403A-15G2 251 · IB2300268389#0 sanq 4006-23TAG3A 379 thay jet-power lặp 380 · IB2300346506#0 stone-power 6LTAA8.9-G3 353 thay wintpower lặp 357 · IB2600327799#1 green-power 6M16G2D0/S 199 thay welland lặp 307 · IB2400617546#0 cgm-italia VTA28-G5 199 thay ade lặp 272, ade được thêm một chỗ (VTA28-G6 33).

**Câu cần Khoa quyết** (`cau-hoi/chia-cho-cung-ncc.md`):
1. Merge #1703 dù dòng vào thấp hơn dòng ra TB 18 điểm và 3 lượt đổi số máy đạt tỉ số nén (−2 dòng thực)? **Đề xuất: merge** (đúng luật Khoa duyệt; 30 dòng chỉ tụt TB 0,15 điểm).
2. Ca IB2300094137#0 / IB2500533266#0 (máy đạt nén điểm cao bị thay bằng model mới điểm thấp ở lượt `MAKE_ROWS` 3 chỗ một hãng) là luật B "model mới trước dòng thứ ba" có sẵn. **Đề xuất: giữ**, không sửa trong PR này.

---

## 1. Luật mới
`pick({ models: true })` (luật B, chỉ ở lượt `CN_ROWS`, `MAKE_ROWS`, lượt lấp khi có trần hãng; lượt giữ chỗ Đồng bộ `exempt` và lượt `free` không đổi):
- **Dòng lặp** = dòng của NCC đã có dòng của model đó (cùng NCC + cùng khoá động cơ, chỉ khác đầu phát / tổ máy).
- Dòng lặp **chờ** khi model đó còn dòng của NCC chưa có dòng model đó, điểm > 0, **với tới** danh sách: số dòng mở đứng trước dòng NCC khác đó − số dòng chờ cùng hãng (như #1685) − số dòng lặp của chính model đó đứng trước nó < số chỗ còn lại. Hết dòng như vậy thì dòng lặp vào như luật B cũ.
- Không lượt nào ít dòng hơn: dòng NCC khác mà dòng lặp chờ có cùng số dòng đã chọn của model, nên nó được chọn ngay khi dòng lặp được chọn (nếu là NCC mới thì `fresh`). Đo: 0 lượt ít dòng hơn.
- Tất định: chỉ dùng danh sách đã xếp bằng `rowOrder`. Test đảo thứ tự NCC / dòng, 6 cỡ danh sách, cùng kết quả.
- Dòng không rõ hãng không xét (như luật B).
- Sửa chữ (soát #1685 mục 6.1): chú thích `pick` và `suppliers/CLAUDE.md` nay ghi "số dòng mở đứng trước nó của MỌI hãng − số dòng chờ cùng hãng", đúng như mã. Cách đếm không đổi.

## 2. Kiểm
- `suppliers/chia-cho-cung-ncc.test.mjs` (6 ca): dòng lặp chờ NCC khác với tới; biên (thiếu một chỗ thì dòng lặp vào như cũ, đủ 5 dòng); đủ chỗ thì cả ba dòng vào; NCC khác điểm cao; bằng điểm / đảo thứ tự. Trên main ca 2 đỏ, trên nhánh 6 / 6 xanh. `cand-ab` (12) + `chia-cho-model` (6) xanh, không sửa.
- CI PR #1703 trên `cefe212b`: `suppliers` xanh (run 49327755971), `server` xanh.
- Đo: `do-gop.mjs` hai cây, CÙNG bidhist tải 14/12 15:49Z (1.630 doc, 990 gói, 1.129 lượt, 438 NCC, 0 lượt lỗi), cùng `cn` của main. Chạy lại các lượt đổi ở hai cây bằng script probe (cùng cách dựng lượt như do-gop) để lấy hãng, `comprMet`, `named`. Script đo / probe chỉ ở scratchpad, không commit.
- 6 gói kiểm chuẩn (603983, 595853, 609805, 594596, 574589, 604739) không có trong bidhist. Lần này không dựng lại chữ HSMT nên **chưa đo** các gói đó.

## 3. Mọi dòng đổi có nguyên nhân (`chia-cho-cung-ncc.tsv`, cột `nguyen_nhan`)
Phân loại bằng cách so top main ↔ nhánh, không ghi vết từng bước. Hai ca tụt nhiều nhất đã ghi vết từng bước `pick` (mục 4).
- Dòng ra: **198 `lap_cho_ncc_khac`** (cặp NCC + động cơ có ≥ 2 dòng ở main, ít hơn ở nhánh: dòng lặp đã chờ) · **72 `day_chuyen`** (chỗ đổi theo sau: trần NCC 4 / động cơ 3 / hãng, luật B model mới, 3 chỗ một hãng `MAKE_ROWS`).
- Dòng vào: **179 `ncc_khac_cua_model_co_dong_lap`** (NCC mới của đúng model có dòng lặp ra) · **54 `ncc_moi_cua_model_khac`** (NCC mới của một model đã có trong top mà không có dòng lặp ra ở cùng lượt: dòng lặp chờ ở một lượt `pick` trước, hoặc trần NCC được nhả ra, vd. ade VTA28-G6) · **38 `day_chuyen`**.
- Hãng: Perkins 65 ra / 68 vào, Cummins 37 / 38, Baudouin 30 / 35, Yangdong và Yanmar đổi nhiều dòng trong cùng hãng; số dòng mỗi hãng gần như giữ.
- Mỗi lượt: 101 lượt đổi 1 dòng, 66 lượt 2 dòng, 8 lượt 3 dòng, 3 lượt 4 dòng, 1 lượt 1 ra / 2 vào (IB2400617546#0).

## 4. Ca tụt nhiều (vết từng bước `pick`, nhánh)
- **IB2300094137#0** (G7, `MAKE_ROWS` Baudouin 3 chỗ): 6M16G350/5 đã có 2 dòng. Lần chọn 1: chỗ cho model mới 6M16G8D3/5 (rcg 363). Lần 2: dòng lặp rcg 6M16G8D3/5 chờ, voltgent 345 (NCC khác) vào. Lần 3: luật B thấy model mới với tới (`least` 0) nên kaihua "WP10D320E200 6M16G350/5" 216 vào (trên main chỗ này là dòng lặp rcg). Dòng lặp kaihua 6M16G350/5 400 vẫn vào ở lượt lấp chung, đẩy hai dòng Perkins 2206C-E13TAG2 390 (đạt nén) ra. Mitsubishi rcg RDC13-N1 157 vào ở chỗ Mitsubishi (dây chuyền). Đạt nén 18 → 16, TB 30 dòng −12,5.
- **IB2500533266#0** (`MAKE_ROWS` Baudouin): rcg 4M12G1D3/5 434 → voltgent 336 (NCC khác) → dòng lặp rcg 434 chờ. Chỗ thứ ba đi vào model mới elitech 4M11G70/5 165 (luật B "model mới trước dòng thứ ba"), nên dòng lặp 434 (đạt nén) ra. Đạt nén 21 → 20.
- Cả hai ca đều do luật B có sẵn: một khi dòng lặp không chiếm chỗ thứ hai, chỗ thứ ba phải nhường model mới nếu model đó với tới. Luật mới không vi phạm trần, cũng không tự loại máy đạt nén.

## 5. Tệp
- `nghiem-thu/chia-cho-cung-ncc.tsv`: 541 dòng vào / ra (lượt, hướng, NCC, model, hãng, điểm, đạt nén, nguyên nhân, khoá dòng).
- Mã: `suppliers/config-bot.mjs` (`pick`), `suppliers/chia-cho-cung-ncc.test.mjs`, `suppliers/CLAUDE.md` (mục luật A / B).
