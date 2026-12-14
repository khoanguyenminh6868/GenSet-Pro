# Keypower: 24 tờ in MODEL KHÁC trang chứa nó (câu C5 của keypower-233) — CHỈ BÁO CÁO, KHÔNG NẠP (14/12/2026)

**Kết luận:** 24 tờ (C5 ghi "23 tờ + p178"; báo cáo này gồm cả p178). Đọc lại bằng ảnh 88 ô (ô model + động cơ của cả 24 tờ, 40 ô OCR chưa chắc), hai người đọc độc lập **88 / 88 trùng**.
- **22 tờ "cùng máy, chỉ khác tên"**: công suất (prime · standby), mã động cơ (ảnh) và Hz = trang chứa tờ; chỉ tên model in khác.
  - 10 tờ nhóm S/P (p41 p47 p50 p51 p59 p531 p679 p680 p681 p683): trang "…S" (chỉ dự phòng), tờ in tên "…P" nhưng ô PRP ghi N.A. / TBD, ESP = trang. Model "…P" in trên tờ: hệ thống có KP-C450P (p31 QSZ13-G5, p43 KTA19-G3), KP-C1250P (p60 KTA50-G3) — đều MÁY KHÁC (động cơ, công suất, kích thước khác: 23 ô giống / 27 khác, 23 / 19); 7 model còn lại hệ thống chưa có.
  - 12 tờ khác số: tờ p80 p181 p403 p440 p452 p779 p846 p1107 p1139 in tên của một model KHÁC đã có trang riêng (p79 / p180 / p402 / p439 / p451 / p778 / p845 / p1106 / p1140) nhưng công suất + động cơ của tờ là của trang chứa nó, không phải của model in tên (vd p403 tờ "KP-125P" in 120/150 · CA6DF2-19D = trang KP-150P; KP-125P thật là 100/125 · CA6DF2-17D) → tên tờ sai. Ba tờ có vẻ TRANG ghi sai tên: p223 (trang "KP-W375P" mà công suất 320/400, tờ "KP-W400P"), p524 (trang "KPX-C494P" 315/394, tờ "KPX-C394P"), p497 (trang KP-H900P, tờ "KP-H913P" = tên trang p500 cùng công suất 730/912.5 nhưng động cơ DP222CCK; tờ in DP222CC = trang p497).
- **p178 "máy khác"**: tờ "KP-D70P" 48/60 · 52/65, trang KP-D73P 58/72.5 · 64/80 (cùng động cơ BF4M2012C G1); hệ thống không có KP-D70P.
- **p1113 "không rõ"**: tờ in "KPX-YC69P" (OCR đọc "KPX-YCE69P"), công suất 55/69 · 60/75 = trang p1113 (KPX-YC55P), nhưng động cơ in **YC4D80Z-D20** (ảnh, hai người trùng) = động cơ của trang KHÁC p1112 (KPX-YC55P 44/55); trang p1113 ghi YC4D100Z-D20. So tờ p1112 (n1377): 31 ô giống, 16 khác (kích thước, khối lượng, bồn, tiêu hao lớn hơn) → không phải máy p1112.
- **Tờ có gì hệ thống chưa có:** so với model trang (bảng trang + tờ đã nạp / cổng nhận cùng model), mỗi tờ có **34–48 ô mới** (kích thước, khối lượng, bồn, tiêu hao 50 / 75 / ESP, ắc quy, động cơ: xi lanh, dung tích, bore, nén, kWm, dầu, nước, xả, nạp khí, đầu phát). Trang S chỉ có công suất / tiêu hao 100 % / động cơ. Ô khác giá trị trang (ảnh xác nhận tờ in vậy): p403 tiêu hao 100 % 33.765 L/h (trang 34.4), p524 87 L/h (trang 75), p846 PRP "290/262.5" (trang 290/362.5: tờ in lỗi, cổng bỏ ô này), p531 ESP 600/750 = trang.
- **(c) cùng động cơ:** chỉ 9 tờ có tờ khác cùng mã động cơ đã có ô (p49, p538, p834, p837, p1013, p682, p350…): đều là máy khác cỡ / tần số (công suất, Hz, tiêu hao khác) — dùng để thấy ô động cơ thuần (xi lanh, bore, dung tích, nén) trùng: vd p50 ↔ p49 (KTAA19-G6A) 38 giống / 10 khác (khác: công suất, kích thước, khối lượng). Tờ không ghi model đầu phát nên không so được "cùng đầu phát".

**Đề xuất (Khoa quyết, `cau-hoi/keypower-207.md` C1–C3):**
1. 22 tờ "cùng máy, chỉ khác tên": nạp vào model TRANG như NGOẠI LỆ TƯỜNG MINH từng tờ (tờ in tên X, công suất + động cơ + Hz = trang; ghi chú tên in trên tờ trong tệp nguồn); KHÔNG tạo model mới theo tên tờ, không gộp vào model in tên (máy khác). Cần mã nhỏ (ô model soát mắt mang `alias` + ngày Khoa duyệt) — chưa làm.
2. p178, p1113: không nạp.
3. Ba trang có vẻ ghi sai tên (p223, p524, p497): chỉ ghi nhận, không sửa trang (dữ liệu web là nguồn riêng).
Không sửa mã, không nạp. Ảnh: lượt `49332675218-1` (nhánh tạm `tmp/keypower-crops-power-49332675218-1`, chờ xoá tay). Chi tiết từng ô: `keypower-23-khac-model.tsv`.

## Chi tiết
| tờ | trang (model · động cơ · công suất) | tờ in (ảnh) | động cơ tờ (ảnh) | (a) giống/khác/mới | (b) model tờ trong hệ thống | kết luận |
|---|---|---|---|---|---|---|
| p41 | KP-C450S · NTAA855-G7A · N.A · 360/450 | KP-C450P | NTAA855-G7A | 3/0/48 | p31 (QSZ13-G5), p43 (KTA19-G3): máy khác, 23/27 | cùng máy, khác tên |
| p47 | KP-C650S · KTA19-G8 · N.A · 520/650 | KP-C650P | KTA19-G8 | 4/0/42 | chưa có | cùng máy, khác tên |
| p50 | KP-C687S · KTAA19-G6A · N.A · 550/687 | KP-C687P | KTAA19-G6A | 3/1*/45 | chưa có | cùng máy, khác tên |
| p51 | KP-C687S · KTAA19-G7 · N.A · 550/687 | KP-C687P | KTAA19-G7 | 4/0/45 | chưa có | cùng máy, khác tên |
| p59 | KP-C1250S · KTA38-G9 · N.A · 1000/1250 | KP-C1250P | KTA38-G9 | 3/0/41 | p60 (KTA50-G3): máy khác, 23/19 | cùng máy, khác tên |
| p531 | KPX-C750S · KTAA19-G6A · N.A · 600/750 | KPX-C750P | KTAA19-G6A | 2/1*/43 | chưa có | cùng máy, khác tên |
| p679 | KPX-W475S · WP13D440E311 | KPX-W475P | WP13D440E311 | 3/0/39 | chưa có | cùng máy, khác tên |
| p680 | KPX-W525S · WP13D510E311 | KPX-W525P | WP13D510E311 | 4/0/42 | chưa có | cùng máy, khác tên |
| p681 | KPX-W550S · WP13D510E311 | KPX-W550P | WP13D510E311 | 4/0/42 | chưa có | cùng máy, khác tên |
| p683 | KPX-W720S · 6M33D670E201 | KPX-W720P | 6M33D670E201 | 3/0/43 | chưa có | cùng máy, khác tên |
| p80 | KP-C3363P · QSK95-G4 · 2690/3363 | KP-C2750P | QSK95-G4 | 4/0/40 | p79 (QSK78-G9, 2200/2750): máy khác, 22/17 | cùng máy, khác tên |
| p181 | KP-D112P · BF4M1013EC G2 · 90/112 | KP-D100P | BF4M1013EC G2 | 4/0/41 | p180 (EC G1, 80/100): máy khác, 36/9 | cùng máy, khác tên |
| p223 | KP-W375P · WP13D405E200 · 320/400 | KP-W400P | WP13D405E200 | 39/7/2 (so p222: KP-W375P 300/375 khác máy) | chưa có | cùng máy; tên TRANG có vẻ sai |
| p403 | KP-150P · CA6DF2-19D · 120/150 | KP-125P | CA6DF2-19D | 4/1*/43 | p402 (CA6DF2-17D, 100/125): máy khác, 27/17 | cùng máy, khác tên |
| p440 | KP-B45P · 4M06G50/5 · 36/45 | KP-B40P | 4M06G50/5 | 4/0/46 | p439 (4M06G44/5, 32/40): máy khác | cùng máy, khác tên |
| p452 | KP-B400P · 6M21G440/5 · 320/400 | KP-B375P | 6M21G440/5 | 4/0/45 | p451 (6M21G400/5, 300/375): máy khác | cùng máy, khác tên |
| p497 | KP-H900P · DP222CC · 730/912.5 | KP-H913P | DP222CC | 5/0/34 | p500 KP-H913P (DP222CCK, cùng công suất; chỉ bảng trang) | cùng máy với trang p497; tên = trang p500 |
| p524 | KPX-C494P · NTA855-G3 · 315/394 | KPX-C394P | NTA855-G3 | 3/1*/45 | chưa có | cùng máy; tên TRANG có vẻ sai |
| p779 | KPX-S70P · 4HT4.3-G22 · 56/70 | KPX-S63P | 4HT4.3-G22 | 4/0/42 | p778 (4HT4.3-G21, 50/62.5): máy khác | cùng máy, khác tên |
| p846 | KPX-D363P · BF6M1015CP-LA G1B · 290/362.5 | KPX-D350P | BF6M1015CP-LA G1B | 3/1*/37 | p845 (BF6M1015C-LA G3B, 280/350): máy khác | cùng máy, khác tên (tờ in 290/262.5) |
| p1107 | KP-YC2750P · YC16VC3600-D31 · 2200/2750 | KP-YC2500P | YC16VC3600-D31 | 5/0/41 | p1106 KP-YC2500P (n1373): máy khác, 30/13 | cùng máy, khác tên |
| p1139 | KPX-YC1125P · YC12VTD1500-D32 · 900/1125 | KPX-YC1250P | YC12VTD1500-D32 | 3/1*/46 | p1140 (YC12VTD1680-D32, 1000/1250): máy khác, 36/14 | cùng máy, khác tên |
| p178 | KP-D73P · BF4M2012C G1 · 58/72.5 | KP-D70P | BF4M2012C G1 | 3/2/38 (công suất khác) | chưa có | **máy khác** |
| p1113 | KPX-YC55P · YC4D100Z-D20 · 55/69 | KPX-YC69P | **YC4D80Z-D20** | 31/16/2 (so p1112 cùng tên, 44/55) | chưa có | **không rõ** |
\* ô "khác" là OCR (GBA ↔ G6A; ảnh = trang) hoặc tờ tự in khác (tiêu hao, lỗi in) — xem cột ảnh trong `.tsv`.
Cách đo: script tạm (không commit) chạy `judge` của cổng với model = model tờ để biết ô nào qua phiếu / khoảng (cột "chắc (cổng)"), so từng ô với (a) bảng trang + tờ cổng nhận / đã nạp cùng model trang, (b) bảng trang + tờ của model in trên tờ, (c) tờ khác cùng mã động cơ. Dữ liệu: `ocr/keypower-run` `1ad67869`, main `f7b34c49`. Hai người đọc: phiên này + agent con chỉ mở ảnh đã đổi mã ngẫu nhiên.
