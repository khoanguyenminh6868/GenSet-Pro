# Nợ nhỏ bộ đọc (7 mục) — báo cáo, 2026-12-12
**Kết luận:** dựng lại được cả 7 lỗi (mục 7 chỉ trên dữ liệu cào lại `thu-cao/15ncc-g1`; `cn/` của main không có ô đó); đã sửa cả 7, mỗi mục một commit, tách 2 PR nháp (mục 3 đọc HSMT, đổi `minPrime` 31 gói → PR riêng). Không merge.
- PR #1542 `claude/no-nho-bo-doc` (mục 1, 2, 4, 5, 6, 7), đầu `cf0a5ee18ee2b098afa7c467b6e6423aee340d09`; PR #1543 `claude/no-nho-minprime` (mục 3), đầu `e88d88820cc7fafe5515d381b475a69b4e4fba64`; cả hai từ main `cba3c857abbb6ad9d7e7a2799f88d0e2d662e4bd` (có #1519 / #1523 / #1524). Không đụng khoá tổ máy (#1528) và `brandSyncOf` (#1529).
- Kiểm (mã đủ 7 mục): `node --test suppliers/*.test.mjs` 2.831 test, 2.829 pass, 0 lỗi, 2 bỏ qua; từng cây: PR 1 2.830 / 2.828 / 0 lỗi, PR 2 2.825 / 2.823 / 0 lỗi; `node --test web/test/*.test.mjs` 322 / 322; Playwright `tab-to-may` + `sup-gensets` 13 / 13; `verify.mjs` 440 hồ sơ 0 lỗi, one-source 0 lỗi; `quality.mjs --check` đạt; `spec-diff --gate` thoát 0 (đảo vai 0 → 0); `tab-to-may-so.mjs` 33.712 model, 0 lệch ở cả 8 chỉ số.
- Bản ghi `fromSupplier` (MỌI NCC, 440 hồ sơ): 67.849 → 67.854; 302 đổi, 84 thêm, 79 mất, CHỈ 11 NCC: longkai 474 dòng-trường, long-gen 42, sr-genset 32, jet-power 28, sanq 18, agestar 18, kachai 12, rcg 4, uleengen 4, aj-power 2, rise 3. 0 NCC khác đổi.
- Bản chuẩn (`standardOf`, mọi NCC): 9.890 → 9.847 doc (45 doc giả mất: 34 "động cơ" là mã đầu phát, 11 "đầu phát" là mã Doosan; 2 doc đầu phát thêm); 180 doc đổi, 279 mục thêm, 334 mất, 45 chỉ đổi nguồn — mọi lớp giải thích ở mục chi tiết.
- spec-value-check: `alternator.air_flow` 22 lần báo sai → 0 (11 giá trị scfm hipower × 2 luật); tổng "sai" 81 → 59; mọi trường khác 0 đổi số báo.
- Top 30 (`do-gop`, bidhist tải 16:57Z, 957 gói / 1.107 lượt, cùng một tệp cho mọi cây, 0 lượt lỗi):
  - PR 1: 204 lượt đổi tập top, 4 đổi hạng 1, 284 chỉ đổi `all`, 112 chỉ đổi `dropped`; 507 giống. Mọi dòng đổi: `no-nho-bo-doc.tsv` phần `top30-dong-pr1` (2.464 dòng, mỗi dòng có lý do).
  - PR 2: 3 lượt đổi tập top, 1 đổi hạng 1 (IB2400159665); 1.104 giống. 47 dòng đổi, đều ở 3 lượt đó.
- Mục 7 trên `cn/` main: 0 bản ghi đổi; trên dữ liệu cào lại: đúng 2 bản ghi động cơ (182 / 418 kW standby).

## Câu cần Khoa quyết (kèm đề xuất)
1. Mục 1 làm 9 tờ longkai (18 bản ghi) bị cờ `absurd` của row-flags (công suất động cơ mới đọc < 0,9 × kW tổ máy theo kVA × 0,8, vd LG24WP n1124 động cơ 18 kW / tổ máy 32,5 kVA; LG1600WP 488 kW / 2.000 kVA) → dòng ra khỏi Gợi ý, hiện ở "Dòng nghi sai" chờ Superadmin. Đó là tờ tự mâu thuẫn (đã có ngoại lệ bo-doc-tieu-hao-3 cho n1053 / 1069 / 1144: thân tờ là của tổ máy khác). Đề xuất: **giữ** (đúng luật "thà thiếu còn hơn sai").
2. Mục 1: 50 tờ có số động cơ trùng đúng kW tổ máy (LG55SC 55 kW…) nay tổ máy chỉ còn kVA (kW của dòng tiêu đề "Prime Power: 55KW/68.75KVA" không nằm trong ô bảng đọc được). Đề xuất: **giữ** (không lấy số động cơ làm số tổ máy); việc đọc dòng tiêu đề tờ là việc riêng nếu Khoa muốn.
3. Mục 6 áp luật chung (không riêng teksan): bỏ mục "kVA không kW" khi có mục cùng mức / kVA / Hz đủ kW ở 8 NCC (kaihua 78, longkai 51, green-power 41, teksan 22, deman 12, lees 11, depco 2, hosem 2); không mất số nào. Đề xuất: **giữ luật chung**; muốn riêng teksan thì đổi thành danh sách.
4. Mục 2 mở rộng ngoài 6 tổ máy của soát #1453: cùng loại lỗi ở agestar (thêm 4 bảng), long-gen / jet-power / kachai / sr-genset / sanq / rise (mã Doosan đảo vai, lộ dần qua cổng spec-diff). Đề xuất: **nhận** (danh sách tường minh từng bảng).
5. PR 2 (mục 3): 31 gói đổi `minPrime` (28 null → mức dòng tổ máy). Đề xuất: **merge sau PR 1**, độc lập về mã (chỉ `config-bot.mjs`).

## Dựng lại trên main (trước khi sửa)
1. longkai: `fromSupplier` main cho 72 tờ prime kW lấy từ "| Prime power | KW |" của động cơ; 22 số khác số trong tên tổ máy (21 sai + LG75WP 80 kW trùng tình cờ dòng tiêu đề "80KW/100KVA"), vd LG180SC 184 kW / 225 kVA, LG160SD 200 kW / 200 kVA, LG1100C 1.120 kW / 1.375 kVA. Thêm 28 tờ "| Rated net power(with fan) | Kw | N" (động cơ) vào `rated` kW tổ máy (LG320C 358 kW).
2. engine_model nhiễm đầu phát: đúng 6 tổ máy của soát #1453 (ô động cơ "WP6D l 32E200", "SP344CC", "SDEC & 6ETAA12.8-G310", "12平方米33cd748e200 / 968e200" không là mã → mã đầu phát kế bên làm động cơ). Quét mọi NCC (mã ở vai động cơ mà chỉ NCC đó / NCC khác đọc là đầu phát): thêm agestar GF42 / GR138 / GC-450, rcg R-WB150D5-S, long-gen n108 (WHI… làm động cơ, P086TI làm đầu phát), jet-power n126 (JET… ↔ P086TI…), kachai n2004 (K274I ↔ P086TI); sau khi sửa ba bảng Doosan, cổng spec-diff lộ sr-genset n2010 (6), sanq n105 / n110 ("P126T I"), rise n120 ("P086TⅠ-1").
3. IB2400159665: `powerRead` main → minPrime 11 / 11 (đầu phát); bỏ riêng dòng "Năm sản xuất: Động cơ, đầu phát…" thì ra 8,5.
4. `alternator.air_flow` chỉ nhận m3/s, m3/min: 11 giá trị scfm hipower bị báo sai 2 lần.
5. `has(HGM6110U / 6120U, Modbus / BMS)` = true trên main nhờ dòng "MODBUS protocol;" (smartgen 1002 dòng 105, gãy từ dòng 104 "With RS485 communication port…").
6. `genset:teksan` 22 mục `kw: null` trùng mục đủ kW (đúng soát #1523 N1).
7. `cn/` main: "| Rated power | 409 kW | 418 kW" (không "(Standby)") → không dựng được; dữ liệu `thu-cao/15ncc-g1` n174 / n275 + mã main: 6M11G176/6 và WP13D460E311 công suất rỗng.

## Chi tiết từng mục (PR 1 trừ mục 3)
**Mục 1** (`web/catalog.js fromLabelTable`, `twoCol && engLead`): hai nhãn đúng chữ "Prime power" / "Rated net power(with fan)" + ô "KW" sau dòng "Engine-…" là `engPower` của bản ghi (cờ `engPrime`: "Max power(with fan)" vẫn được giữ, vì `dupKey` cho một `engPower` mỗi bản ghi). Đo: 87 tờ đổi `power` (72 bỏ prime kW, 28 bỏ rated kW), 150 tờ thêm `engPower` (mọi số khác của bản ghi y gốc: đã so specs gốc = specs mới trừ mục engPrime trên cả 1.360 bản ghi longkai). Chỉ longkai có "Prime power | KW" ở tờ hai cột (xinhengxin: 2 dòng "KVA", không đụng). Bản chuẩn: engine `power_kwm` +172 mục (prime / không mức theo nhãn), 39 chỉ đổi nguồn; genset longkai `power` −95 / +27 (bỏ kW sai, gộp mục còn kVA).
**Mục 2** (`ROLE_FIX_ROWS`): 50 dòng nguồn ở 18 bảng / 10 NCC (long-gen 12, agestar 8, sr-genset 8, jet-power 7, sanq 6, kachai 3, rcg 2, uleengen 2, aj-power 1, rise 1); bản ghi: mỗi dòng đổi vai (mất bản ghi động cơ giả, thêm đầu phát / động cơ đúng); long-gen 2 dòng "SP344CC" chỉ mất bản ghi động cơ WHI224G (đầu phát TAL đã có). Bản chuẩn: 34 doc động cơ giả mất (ASG184H / 274D / 274E / 544C, JET274F/H/K, JET444D/F/FS, K274I, K314B/C, MA2114F, MX-H-630/830, WHI…, WR274EL, WR544C, SA274-…, SAC4-…), 11 doc đầu phát giả mất (P086TI, P126TI…), `engine_model` / `alternator_model` tổ máy đúng vai; P086TI / P126TI / P158LE thêm nguồn đường kính / dung tích (số giữ nguyên); jet-power 7 khối lượng bản mở mất đơn vị "kg" (đi từ ô động cơ mới, như các dòng DP… cùng bảng); sanq SQD275 / 300 / 330 khối lượng 3.400 / 3.200 / 4.450 (bản vỏ, đi từ ô đầu phát cũ) → 2.000 / 2.800 / 2.550 (bản mở) + tiêu hao 52 / 58,1 / 61 L/h, như các dòng cùng bảng. Gián tiếp: generatordieselchina RCC313D5/S `alternator_model` S4L1D-D4 → TAL-A46-G (dòng hai đầu phát chỉ giữ một: thứ tự duyệt khoá đổi khi doc giả mất; bẫy có sẵn).
**Mục 4**: `byUnit` trong `spec-value-check`; khảo sát 301 dòng nhãn gió có đơn vị (phần `khao-sat-gio`): 284 đã đọc (airflow 83, coolAir 95, intakeAir 106), 17 không: genlitec "Radiator Cooling Airflow: | m³/min (cfm)" 12 dòng (bảng con không ra bản ghi nào: không phải isCode, muốn đọc phải gắn qua bảng khác → không làm), hosem "N.A." / "Turbocharged" 2, teksan "x m3/min" 1 (không có số), wintpower "Exhaust air flow (m3/min)" 2 (khí xả, nhãn không khớp exhFlow). Ô "N cfm / m3/h / m3/min" bị isCode bỏ: 0. Không đổi bộ đọc.
**Mục 5**: đúng 2 fact (`lk` phần `bdk-lacks`). Bản chuẩn BĐK: 0 đổi (đã không cho Modbus hai model này). Top 30: 0 lượt đổi do mục này.
**Mục 6**: chi tiết NCC ở câu 3. tab Tổ máy dùng cùng luật (`web/to-may.js` bản sao), `tab-to-may-so` 0 lệch.
**Mục 7**: luật ô "(Standby)" / "(Prime)" trong `fromLabelTable`; 0 đổi trên `cn/`.

## Top 30 PR 1: giải thích các lớp (từng dòng ở .tsv)
- longkai ra 124 / đổi hạng 107 / vào 24: (a) tổ máy mất kW sai → lượt đòi kW không xét dòng (`near`: không có kW), lượt kVA tính dải theo kVA thật (vd LG460C 575 kVA = 460 kW ngoài 100–120 % của 500 kW; trước lọt nhờ kW động cơ); (b) 9 tờ bị cờ `absurd` (câu 1), gồm hạng 1 IB2300315082 (LG600C KT38-GA, động cơ 500 kW / 750 kVA).
- jet-power vào 76 / ra 8 / đổi khoá 3, sanq vào 72, rise vào 16, sr-genset vào 5 / ra 3 / đổi khoá 2, long-gen vào 2: dòng nay có động cơ Doosan thật (P086TI / P126TI-II / P158LE, có tờ hãng + số đông) thay mã đầu phát, đủ thông số để chấm; 3 hạng 1 (IB2400495088, IB2500597081#1, IB2600448676) sang sanq SQD330 (P126TI-II) thay camda KDGC260S.
- "bị đẩy" (1.694 đổi hạng, 194 ra, 134 vào): dòng không đổi, hạng / có mặt đổi vì các dòng trên vào / ra.

## Top 30 PR 2
- IB2400159665: minPrime 11/11 → 8,5/8,5; hạng 1 xingguang ZS195 (chưa đọc prime) → acepow YN25GB APYN10; 4 dòng khác vào (comappower COM12K, ettes EP12, mecca MC12Y…), đúng dự đoán soát #1458 ghi chú 2.
- IB2400514819, IB2500471911: minPrime null → 12 kVA / 12 kW (dòng "Tổ máy: Công suất liên tục … ≥ 12,0 kVA/12,0 kW"); airman D1503 (12,5 kVA / 10 kW) ra vì 10 kW < 12 kW.

## HSMT mục 3 (phần `hsmt-powerRead`, 55 gói đổi; không chữ HSMT trong .tsv)
31 đổi minPrime, mỗi gói đã soát dòng HSMT: 28 null → số của dòng "Tổ máy…: Công suất liên tục ≥ …" (trước bị chặn vì dòng trên nhắc "động cơ / đầu phát", hoặc vì số đầu phát lệch > 15 % làm `minPrime` = null); 3 số → số: IB2400159665 (11 → 8,5), IB2200016199 (12 của đầu phát → 8,5 ±5 của tổ máy), IB2400296884 (12 của đầu phát → 11,5 = "12 ± 0,5" của tổ máy, `lowest` như luật cũ). 24 gói chỉ đổi danh sách số (bỏ số trùng của dòng đầu phát), minPrime giữ. Đã thử và BỎ: bỏ hẳn số dòng "Đầu phát" (mất mức ở ~20 gói chỉ ghi đầu phát).

## Đã chạy / chưa chạy
- Script đo ở scratchpad phiên (không commit): dump bản ghi, so bản chuẩn, powerRead mọi HSMT, row-flags, withLacks, do-gop × 3 cây, phân lớp top 30.
- Chưa chạy: Playwright đủ bộ (chỉ tab-to-may, sup-gensets).
