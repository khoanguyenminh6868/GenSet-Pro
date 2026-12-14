# sua-nho-1412-b — 2 PR nháp: công suất 5 dòng (PR A) + 6 việc nhỏ (PR B) (Khoa duyệt 14/12/2026)

**Kết luận:** XONG cả hai, nháp, KHÔNG merge. Mọi giá trị đổi đều là ngoại lệ tường minh hoặc một chỗ sửa bộ đọc đã so trên MỌI bản ghi.
- **PR A #1692** `fix/cong-suat-5-dong` (base = main; đã gộp main 4ba7e1f1), đầu nhánh 46c14895. depco n2548 / n2632 / n2013 + genlitec n523:
  `fixpower` theo phần đầu / câu mở đầu trang; repower-gas n1001: sửa bộ đọc nhãn; + 5 trang depco Khoa duyệt thêm (soat-1679 mục 5):
  n2253 / n2518 / n2611 / n2612 / n2614 (đọc lại cả 5 nguồn: khớp). Tổng 16 bản ghi đổi, chỉ `power`.
- **PR B #1693** `fix/sua-nho-1412-b` từ main a9ad4fde, đã gộp main ae8f32d2 (gồm #1686), đầu nhánh 4cdc7e2d; nội dung so main y như trước.
  (1) genlitec n1041 `SHEET_BORE_ONLY`; (2) westinpower bỏ bảng n1118; (3) deman ghép 9 dòng tách (`joins`); (4) / (5) deman ĐÃ CÓ trên main;
  (6) koten tờ khác tần số = cấu hình riêng (3 tờ nạp).

**Số liệu chính (so theo nội dung MỌI bản ghi `fromSupplier`, bỏ số thứ tự bảng / dòng; script riêng)**
- PR A (main 4ba7e1f1 ↔ 46c14895): 80.947 → 80.947, **16 đổi, chỉ `power`** (depco 13, genlitec 1, repower-gas 2); sửa bộ đọc: chỉ repower n1001.
- PR B: 80.430 → 80.441: **+12** (deman 9 dòng ghép, koten 3 tờ), **−1** (westinpower n1118), **1 đổi** (genlitec n1041: +4 xi lanh, +2.3 L).
  spec-diff ghép theo VỊ TRÍ nên báo thêm 15 "cyl đổi" + 15 chuẩn hoá ở deman n5002 / 5003: đều là dòng dời chỗ do chèn dòng ghép, nội dung y cũ.
- koten: chạy lại `sheet-datasheets` 296 link bằng mã main và mã nhánh, cùng chữ (`pdf-dot-3/tai`): tờ nhận khác ĐÚNG 3 tờ, mọi tờ khác y cũ.
- Top 30 (do-gop, cùng bidhist 13:59Z, `GENBID_STD_ENGINE=0`, gốc main a9ad4fde, 1.129 lượt, 0 lỗi):
  PR B **1 / 1.129 lượt đổi, giải thích được**: IB2400043707#0 dòng tờ mới koten KDY-70/S 50 Hz vào, stephill 670KVA bị đẩy ra.
  PR A đo lại sau 5 trang thêm (gốc main 4ba7e1f1 ↔ 46c14895): **4 / 1.129 lượt đổi, 4 / 4 giải thích được**: DPK-DP-88 (n2611 / 2612)
  vào IB2400325367#0, ra IB2300083611#0; DPK-DM-550 n2253 vào IB2500371475#0, ra IB2500503506#0; dòng khác bị đẩy. (5 dòng đầu: 0 lượt.)
- verify 0 lỗi; `quality --check` không xấu đi (cả hai); test mới `cong-suat-5-dong.test.mjs` (6), `sua-nho-1412-b.test.mjs` (6), có ca âm.

**Xung đột có thể có**
- #1686 đã vào main: xung đột `suppliers/cn/koten-power.json` ĐÃ GIẢI (bản main + 3 bảng / 3 mục nguồn n1008 / 1023 / 1024 của PR B; script
  kiểm main không đổi 3 n đó, nhánh không đổi gì khác). Top 30 đo trên gốc a9ad4fde / 4ba7e1f1; main sau đó nhận #1698 / #1710 (đọc điều tốc, đơn vị kW động cơ): số đo có thể cũ.

**Câu chờ Khoa:** không có câu bắt buộc. Lưu ý để Khoa biết (không đổi gì thêm):
- genlitec n523: bảng đó là bảng "60Hz" (tiêu đề "68KVA Deutz Diesel Generator-60Hz"); câu mở đầu trang không ghi Hz. Đã sửa đúng như brief.
- KDY-70/S: tờ "thiếu tần số / dòng 60/1800" là n1009 ("60HZ YTO 70KVA", đầu tờ 50Hz) đã nạp từ #1663 và vẫn không đọc công suất / Hz;
  tờ 50 Hz nạp mới là n1008 ("50HZ YTO 65KVA", tự khớp 50/1500). Brief gọi gộp hai tờ là "KDY-70/S 50 Hz"; tôi làm theo chữ tờ.

---

## PR A — #1692 `fix/cong-suat-5-dong`
Đọc lại nguồn trước khi sửa: cả 5 dòng khớp báo cáo `cong-suat-ghi-sai.md` mục "Sai rõ".
| NCC | n | tổ máy | cũ | mới | căn cứ (nguyên văn) |
|---|---|---|---|---|---|
| depco-power | 2548 | DPK-DW-55 | P 30/38, S 33/41 | P 40/50, S 44/55 | phần đầu "PRP (kW): 40", "PRP (kVA): 50", "ESP (kW): 44", "ESP (kVA): 55" |
| depco-power | 2632 | DPK-DB-35 | P 18/23, S 20/25 | P 26/32, S 28/35 | phần đầu 26 / 32 / 28 / 35 |
| depco-power | 2013 | DPK-DYM-44 | trống | P 32/40, S 35/44 | phần đầu 32 / 40 / 35 / 44; bảng "35kW/344kVA" |
| genlitec | 523 | GPD68D6 / S6 (BF4M2012) | P 60/75, S 53/66 | P 54/68, S 60/75 | "…with prime power 54KW/68KVA and standby power 60KW/75KVA." |
| repower-gas | 1001 | 500GF-T7 | rated 660 kW | rated 500 kW / 625 kVA | "\| Rated power \| 500/625 kw/kva" |
- depco n2013: công suất trống vì ngoại lệ cũ `nopower` (Khoa 24/11/2026, "kVA gõ sai"). Mục mới `from: null` (mã `fixpower` nhận "ô trống") chạy SAU nó, chỉ điền khi ô còn trống. Test cũ `gia-tri-sai.test.mjs` sửa theo (CI lần 1 đỏ đúng chỗ này).
- genlitec n523: bản ghi không có tên tổ máy → mục khớp theo `model` động cơ BF4M2012 + dòng "Prime Power:60KW/75KVA".
- repower-gas: `fromLabelTable` đọc ô "a/b kw/kva" (hai số rồi hai đơn vị KHÁC nhau, cùng thứ tự). Trước đó ô không đọc được nên "| Rated power | 660 kw" (công suất động cơ, đề mục "1.2 Gas engine" không có trong bảng lưu) thành công suất tổ máy. Quét `cn/`: chỉ 4 ô có dạng này (repower-gas 2, jichai 2 do bộ đọc tờ riêng đọc).
- Khoa duyệt thêm 14/12/2026 (tin điều phối; `soat-1679.md` mục 5), tự đọc lại phần đầu từng nguồn — khớp cả 5:
  n2253 DPK-DM-550 362/450, 396/495 → 400/500, 440/550; n2518 DPK-DP-275 180/225, 200/250 → 200/250, 220/275; n2611 + n2612 DPK-DP-88
  52/65, 57/72 → 64/80, 70/88; n2614 DPK-DP-66 36/45, 40/50 → 48/60, 53/66 (8 bản ghi, máy + đầu phát cùng dòng).
  Chỉ liệt kê, KHÔNG sửa: n2612 phần đầu ghi "Engine Model: 1104A-44TG2" mà bản ghi động cơ là 1104A-44TG1 (bảng chi tiết), đã có từ trước.
- Mã: `web/catalog.js` (CONG_SUAT_GHI_SAI mục 4, `fixpower` nhận `from: null`, `fromLabelTable`), test `suppliers/cong-suat-5-dong.test.mjs`, `cong-suat-ghi-sai.test.mjs` (đếm chỉ mục của việc cũ), `gia-tri-sai.test.mjs`, `web/CLAUDE.md`.

## PR B — #1693 `fix/sua-nho-1412-b`
1. genlitec n1041 GSC20S6-II: "| Bore x Stroke (mm) | 80 x100" (4 × π/4 × 80² × 100 = 2,01 L ≠ "| Displacement (L) | 2.3") → mục `SHEET_BORE_ONLY` (như n1010 / n1012): giữ 4 xi lanh + 2.3 L. Ca âm: đổi chữ ô → bỏ cả ba như cũ.
2. westinpower n1118 TP220TS: xoá bảng ở `cn/` + `datasheets/`, mục `sources`, tệp `sources/westinpower/1118.md` (bản ghi mất: 1, động cơ 1106A-70TAG3 prime 197/158, standby 219/175, không tần số). Tờ 60 Hz n1125 / n1128 giữ. Sửa test: `pdf-dot-1a-westinpower`, `westinpower-tan-so` (ca "một bên không ghi điện áp" thử bằng bản chép), `sua-3-nhan-thong-so` (65 → 64 tờ "Engine air flow", 30 → 29 ô L/min).
3. deman 9 cặp dòng tách: `CATALOG_TEXT["deman-power"]` mục `joins` (chỉ 3 PDF dải): DM250C (5001, 50 Hz); DM450C, DM650C, DM688C (5002, 50 Hz); DM275C 6CTAA8.3-G9, DM275C NT855-GA, DM750C (5002, 60 Hz); DM1250C (5003, 50 Hz), DM1375C (5003, 60 Hz). Dòng ghép "| DM250C | 250kVA | 200kW | / | / | 6CTAA8.3-G9 | 6" → bản ghi standby kVA + kW, hãng Cummins (tên trang), xi lanh. Bảng n5001–5003 dựng lại từ chữ PDF đã lưu: mã main ra y bảng main (kiểm), mã nhánh chỉ thêm 9 dòng; `sources/deman-power/500{1,2,3}.md` phần bảng thêm dòng; câu trích thêm 9 dòng. Ca âm: cặp ngoài danh sách, hai dòng không liền nhau, mục khác → vẫn bỏ.
4. WP4D / WP6D mục "Deutz": main đã có (`DEMAN_BANG_DU` dropmake): 6 bản ghi không hãng. Chỉ thêm test.
5. "388VA" / "413VA" / "358VA" / DM650V "550kVA | 550kW": main đã bỏ (không có trong bảng). Chỉ thêm test.
6. koten: `SHEET_VARIANT["koten-power"]` = tần số bộ đọc cho; `FREQ_CONFIG` = {koten}: tờ khác tần số dòng web cùng động cơ nạp kind `cau-hinh-rieng`. NCC khác không đổi (test âm). Tờ nạp: n1008 KDY-70/S LR4B3Z-D 50 Hz (P 52/65, S 57/72), n1023 KDY-100/S LR4M3L-D 50 Hz (P 80/100, S 88/110), n1024 KDY-100/S 60 Hz (P 80/100, S 88/110, 289 A / 220 V). Mỗi tờ thay bảng tờ cũ "Datasheet: &#xe785; …Specification.pdf" (0 bản ghi) cùng URL, cùng n; chèn tay vào `cn/` + `datasheets/` (lượt chạy lại xoá nguồn bảng cũ khác: bẫy keepOld, không lấy).

## Top 30
- Cùng bidhist (tải 13:59:46Z, 1.630 doc, 990 gói / 1.129 lượt), `GENBID_STD_ENGINE=0` cả ba lần đo, 0 lỗi. Gốc main a9ad4fde; A = 8cc726ae (lần đo đầu bị hệ thống giết vì thiếu bộ nhớ khi chạy ba lượt song song, đo lại từ đầu); B = 0a06ee87 (43301e4c sau đó chỉ đổi test).
- A lần 1 (5 dòng đầu, gốc a9ad4fde ↔ 8cc726ae): 0 lượt đổi. A lần 2 (thêm 5 trang depco, gốc main 4ba7e1f1 ↔ 46c14895, cùng bidhist): 4 lượt đổi, mọi dòng vào / ra là dòng depco DPK-DP-88 / DPK-DM-550 đã sửa hoặc dòng bị chúng đẩy (`.tsv` mục `top30-a`). B: 1 lượt đổi (IB2400043707#0: vào koten KDY-70/S n1008 50 Hz, ra stephill 670KVA 1103A-33TG2 — bị đẩy ở ranh top 30). Không dòng "KHÁC".

## Cách đo / script (scratchpad, không commit)
- `dumpall.mjs` + `cmp.mjs` (mọi bản ghi `fromSupplier`, so theo nội dung, `IGN=row,table`), `regen-deman.mjs` (đọc lại 3 PDF dải: mã main ↔ mã nhánh), `kins.mjs` (chèn 3 tờ koten), `rm1118.mjs`, `topcmp.mjs` (mọi dòng vào / ra top 30, xếp theo cặp NCC + động cơ của bản ghi đổi).
- `.tsv` cùng tên: `ban-ghi` (mọi bản ghi đổi / thêm / mất của hai PR), `top30-b`, `top30-a`.
- Phép kiểm từ CI: suppliers / web / server / spec-diff xanh trên 8cc726ae (#1692) và 43301e4c (#1693). Tự chạy: verify, quality --check, test liên quan, so bản ghi, top 30.
- Một lần sửa JSON dữ liệu bằng script node trong scratchpad (cn / datasheets / sources), không phải heredoc / sed trên mã.
