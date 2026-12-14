# Luật B chỉ chờ model còn với tới danh sách (chia-cho-model, 14/12/2026)

**Kết luận:** sửa xong, PR nháp **#1685** (nhánh `fix/chia-cho-model`, đầu nhánh `43b821e6`, gộp main `e905f0d4` có #1670 / #1671 / #1672), CI xanh. CHƯA merge: chờ Khoa xem số đo dưới đây.

| Khoa cần biết | Số |
|---|---|
| Lượt Gợi ý đổi top 30 (do-gop mọi gói trong bidhist) | **726 / 1.129 lượt** (64 %), 2.589 / 33.870 dòng (7,6 %) |
| 5 dòng đầu (hạng 1–5) | **không đổi ở lượt nào** |
| Dòng vào có điểm ≥ dòng ra nó thay | 2.533 / 2.589 cặp; 56 cặp ngoại lệ đều có lý do (xem mục 4) |
| Số model khác nhau trong 30 dòng (TB) | 19,59 → **18,19** |
| Số hãng động cơ khác nhau (TB) | 8,27 → **7,90** |
| Số NCC khác nhau (TB) | 14,52 → **14,35** |
| Dòng cùng NCC + cùng động cơ (khác đầu phát) trong 30 dòng | 464 → **914** (319 → 595 lượt) |
| Hãng được thêm / mất nhiều chỗ nhất | Perkins +412, Cummins +189, FAWDE +76, Baudouin +70 · SDEC −210, Weichai −58, Volvo Penta −57, Deutz −57 |
| 6 gói kiểm chuẩn | 603983, 595853, 609805, 594596#1 không đổi; 594596#0 đổi 2 dòng, 574589 đổi 3 dòng; 604739 là gói bảo dưỡng (không đo) |

**5 ví dụ trước → sau** (điểm; dòng ra bị thay bởi dòng vào cùng thứ hạng điểm):

| Gói | Vào (sau) | Ra (trước) | Vì sao trước đây dòng vào phải chờ |
|---|---|---|---|
| IB2500281552#0 (1.500 kVA) | rcg S12R-PTAA2 **417**, westinpower 4012-46TAG2A **397**, dingbo YC12VC2070-D31 **389** | mingbang KTA50-GS8 249, jianghao 4012-46TWG3A 249, wintpower 4012-46TWG4A 229 | chờ model cùng hãng điểm thấp ở hạng 42–178 (S12R-PTA2-C 346, 4012-46TWG3A 249, YCTD52TA… 200) |
| IB2400433961#1 (1.500 kVA) | rcg 12M33G1650/5 **357**, rcg 12M33G14D3/5 **357**, penlucky 12M33D1500E310 **357** | yunding / jianghao 12M33D1320E20x 249, penlucky 16M33G2D3/5 246 | chờ 16M33G2D3/5 (246, hạng 51) và 12M33D1320E200 |
| IB2300127113#0 | jet SC15G500D2 **389**, penlucky YC6T550L-D21 **373**, sanq DP158LC **353** | biao GP738GA 261, GP738G5 254, GP738G6 247 (hãng chưa rõ) | chờ 12V135AZLD (211, hạng 63), YC6K450LC20 (198, hạng 98), XHXD320 (228) |
| IB2600574589#0 (kiểm chuẩn, 400 kVA) | fdk 2206C-E13TAG3 347, koten 6ZTAA13-G4 338, uleengen 2506C-E15TAG1 334 | fdk QSZ13-G7 347, dingbo YC6T550L-D21 329, bobig YC6K520-D30 329 | Perkins chờ 2506C-E15TAG1 / 2406J-E13TAG3 (hạng 57–176) |
| IB2600594596#0 (kiểm chuẩn, 400 kVA) | jet 6ETAA11.8-G22 389, comappower P126TIII 349 | jet 6ETAA11.8-G21 381, comappower 2806A-E18TAG2 345 | SDEC chờ SC15G500D2; Doosan chờ P126TI (259, hạng 34) |

**Câu cần Khoa quyết (đề xuất kèm theo):**
1. Merge luật mới dù số model / hãng trong 30 dòng giảm? Mức đa dạng cũ một phần do chính lỗi này (dòng điểm thấp chặn → chỗ rơi sang hãng khác). **Đề xuất: merge.**
2. Dòng thứ hai CÙNG NCC + cùng model (khác đầu phát) nay vào trước NCC thứ hai điểm thấp hơn của model đó (464 → 914 dòng). Đây là luật B có sẵn (chỉ "NCC mới" được qua ngay, không ép dòng cùng NCC chờ) mà lỗi cũ che đi. **Đề xuất: PR riêng có đo**, cho dòng cùng NCC + cùng model chờ khi model đó còn dòng NCC khác với tới; không làm trong PR này.

---

## 1. Lỗi và luật mới
`candidates()` → `choose(true, …)` → `pick({ models: true })`: `least[hãng]` = số dòng ít nhất đã chọn trong các model của hãng; dòng của model đã có nhiều hơn `least` dòng (và không phải NCC mới) phải chờ. Trước đây mọi model có dòng mở điểm > 0 đều tính, kể cả model mà dòng tốt nhất không bao giờ vào nổi 30 dòng → `least` = 0 suốt lượt, các dòng thứ ba điểm cao chờ mãi, chỗ đi sang hãng khác (ca IB2500291421#0 Mitsubishi S6A3-PTAA 160 trong `web-dot-5.md` dòng 42–52; ở main hôm nay ca này không còn đổi vì #1561 đã đưa dòng ettes 60 Hz ra khỏi danh sách, test dựng lại ca đó bằng dữ liệu giả).

**Luật mới, một câu:** model chỉ được giữ chỗ chờ khi dòng tốt nhất của nó (dòng đầu tiên của nó trong danh sách của lượt `pick`) vẫn vào kịp các chỗ còn lại nếu mọi dòng cùng hãng đứng trước nó mà phải chờ thật sự chờ: *số dòng mở đứng trước nó − số dòng chờ đó < số chỗ còn lại*.
- Tất định: chỉ dựa vào danh sách đã xếp bằng `rowOrder` (điểm, cỡ máy, băm), không dựa vào thứ tự dữ liệu (test "bằng điểm" đảo thứ tự NCC + dòng, 5 cỡ danh sách, cùng kết quả).
- Một hàm `pick` nên áp cho MỌI lượt `models: true`: 12 chỗ hãng TQ (`CN_ROWS`), chỗ mỗi hãng G7 / G20 (`MAKE_ROWS`, danh sách xếp theo cỡ máy trước), lượt lấp dòng không trái câu đồng bộ, lượt lấp chung. Cả bốn cùng lỗi (vết đo thấy dòng đổi ở cả bốn).
- Giữ nguyên: model mới đủ điểm vẫn chia chỗ trước dòng thứ ba (test `cand-ab` ca NTA855-G2A + ca mới); 5 dòng hạng 1–5 ghim; trần hãng 10 / NCC 4 / động cơ 3; chỗ giữ TQ / G7 / G20 / đồng bộ; `late`, `syncOff`, `comprTier` (#1671); `B_MIN_SUPPLIERS` = 2.
- Sau #1670 / #1671 / #1672: không PR nào đụng `pick` / `least`; #1671 thêm `comprTier` vào `rowOrder` (máy đạt tỉ số nén đứng trước) nên "dòng tốt nhất" theo THỨ TỰ DANH SÁCH vẫn đúng ý (một luật điểm thì sẽ trái #1671). Luật vẫn cần: đo trên main mới còn 726 lượt đổi.

## 2. Ba cách "với tới" đã so
| Cách | Kết quả | Chọn? |
|---|---|---|
| A. Dòng tốt nhất nằm trong 30 dòng của xếp hạng khi B TẮT (mức điểm dòng cuối `choose(false)`) | Model mới thường CHỈ vào được vì dòng thứ ba chờ: ca NTA855-G2A của `cand-ab.test.mjs` (Khoa duyệt 20/11) đỏ; lượt 12 chỗ TQ / `MAKE_ROWS` có danh sách riêng nên một mức cắt chung không áp được | Không |
| B. Hạng của dòng tốt nhất trong các dòng còn mở < số chỗ còn lại (không trừ dòng chờ) | Cùng lỗi A (NTA855-G2A đứng sau dòng thứ ba đang chờ nên "ngoài tầm") | Không |
| C. Như B nhưng trừ các dòng cùng hãng phải chờ đứng trước nó | Giữ mọi test cũ; đúng biên (test "biên với tới": thừa một chỗ thì chờ, thiếu một chỗ thì không) | **Chọn** |
| D. Điểm ≥ điểm dòng thấp nhất sẽ vào | Danh sách không xếp theo điểm thuần (`comprTier`, `late`, `syncOff`, `MAKE_ROWS` theo cỡ máy) nên điểm không nói dòng có vào kịp | Không |

## 3. Kiểm
- Test mới `suppliers/chia-cho-model.test.mjs` (6 ca): Mitsubishi (dòng thứ ba S6R2-PTA vào, B tắt cùng kết quả), model mới đủ điểm vẫn chen trước dòng thứ ba, biên với tới, hãng một model (như cũ), bằng điểm / đảo thứ tự dữ liệu, NCC thứ hai ngoài tầm không giữ `least`. Trên main: 3 / 6 ca đỏ (ca 1, 3, 6), trên nhánh 6 / 6 xanh.
- `cand-ab.test.mjs` 12 / 12 không sửa. `node --test suppliers/*.test.mjs` 3.316 đạt / 0 đỏ (main 4dbfe175 trước khi gộp main mới); CI PR #1685 xanh trên `43b821e6`.
- Đo: `do-gop.mjs` hai cây, CÙNG bidhist tải 14/12 00:28Z (1.630 doc, 990 gói, 1.129 lượt, 438 NCC, 0 lượt lỗi), mỗi lần ≤ 2 tiến trình. Gói kiểm chuẩn không có chữ HSMT trong bidhist: chữ dựng bằng `hsmtTextOf` của bot (hsmt + hsmttext + notice) + `generatorCapacity` của analysis, chỉ đọc web. Nguyên nhân từng dòng: bản có vết (chỉ ở scratchpad) ghi mỗi dòng mà luật cũ bắt chờ, lượt `pick`, model mà luật cũ chờ (số dòng, NCC, điểm, hạng trong các dòng mở, số chỗ còn lại). Script đo không commit.

## 4. Mọi dòng đổi có nguyên nhân
- 2.522 / 2.589 dòng vào: vết ghi trực tiếp "luật cũ chờ model X" (X ngoài tầm với); 67 dòng vào còn lại là dây chuyền (chỗ đổi do trần NCC / động cơ / hãng sau khi dòng khác vào).
- 56 cặp dòng vào điểm < dòng ra (27 lượt), cột `ngoai_le` + `ly_do_dong_ra` của .tsv:
  - 36: dòng vào ở tầng trên của `rowOrder` (máy đạt tỉ số nén `comprTier` #1671 đứng trước máy chưa rõ, bất kể điểm) — đúng ý #1671;
  - 16: NCC của dòng ra đã đủ 4 dòng (hoặc động cơ của nó đủ 3 dòng) ở top mới: dòng điểm cao khác của chính NCC / động cơ đó vào;
  - 4: lượt `MAKE_ROWS` (G7 / G20), danh sách mỗi hãng xếp theo cỡ máy trước điểm; 1 trong 4 là dây chuyền (IB2300000242#0: Mitsubishi lấy dòng thứ hai của rcg S6R2-PTAA 281 thay stone 253, MTU agg 75 vào chỗ dư);
- Ghép cặp vào ↔ ra theo thứ hạng điểm là để so điểm, không phải "dòng này đẩy dòng kia".

## 5. Đa dạng trong 30 dòng (trước → sau)
- TB: model 19,59 → 18,19; hãng 8,27 → 7,90; NCC 14,52 → 14,35. Lượt giảm: model 656, hãng 315, NCC 281.
- Giảm nhiều nhất — model: IB2400382139#0 21 → 14, IB2200092179#0 18 → 12, IB2300092659#0 19 → 13, IB2300139646#0 21 → 15, IB2300177056#0 21 → 15; hãng: IB2300370623#0 9 → 5, IB2400514548#2 10 → 6, IB2500222084#0 12 → 8, IB2200029877#0 9 → 6, IB2300088930#0 12 → 9; NCC: IB2300074496#0 17 → 13, IB2400514548#2 17 → 13, IB2400602840#1 17 → 13, IB2200065469#0 17 → 14, IB2300032777#1 14 → 11.
- Vì sao giảm: trước đây chỗ của dòng thứ ba (điểm cao) bị nhường cho hãng khác điểm thấp — tức một phần đa dạng cũ là tác dụng phụ của lỗi. Số dòng mỗi lượt đổi: 1 dòng 109 lượt, 2–5 dòng 506 lượt, 6–9 dòng 111 lượt.
- Dòng cùng NCC + cùng động cơ (khác đầu phát): 464 → 914 (câu 2 ở đầu báo cáo).

## 6. Gói kiểm chuẩn (main e905f0d4 ↔ nhánh)
- IB2600603983#0, IB2600595853#0, IB2600609805#0, IB2600594596#1: top 30 y hệt (cả thứ tự).
- IB2600594596#0: +jet 6ETAA11.8-G22 389 (thay jet -G21 381, SDEC chờ SC15G500D2 ở lượt 12 chỗ TQ), +comappower P126TIII 349 (thay comappower 2806A-E18TAG2 345, trần 4 dòng / NCC). Model 22 → 21, hãng / NCC giữ.
- IB2600574589#0: +fdk 2206C-E13TAG3 347 (thay fdk QSZ13-G7 347, trần NCC), +koten 6ZTAA13-G4 338 (dây chuyền), +uleengen 2506C-E15TAG1 334 (thay Yuchai 329 ×2). NCC 12 → 11.
- IB2600604739: gói bảo dưỡng ("Bảo dưỡng, sửa chữa…"), `do-gop` không tính (không phải gói mua máy).

## 7. Tệp
- Danh sách mọi dòng vào / ra kèm điểm + nguyên nhân: `nghiem-thu/chia-cho-model.tsv` (2.589 dòng).
- Mã: `suppliers/config-bot.mjs` (`pick`), `suppliers/chia-cho-model.test.mjs`, `suppliers/CLAUDE.md` (mục luật A / B).
