# Hoàn tất 3 PR dữ liệu (#1644 → #1647, #1620, #1604) — 13/12/2026

**Kết luận:** cả ba phần sửa xong, CI xanh ở SHA cuối của tôi. #1644, #1647, #1620 điều phối đã merge; #1604 còn mở (nháp), sạch với main `de4c8e0d`.
**SHA cuối tôi đẩy:** #1644 `c51e5867` (sau đó GitHub gộp main thành `bb34a609`, merge `36491f64`) · #1647 `2c5b2252` (điều phối đổi thành `296741a6`) · #1620 `94862185` (điều phối đổi thành `a238cc72`, merge `de4c8e0d`) · **#1604 `a28265d151dcda86effe84fcfbf0358abb8f99af` (a28265d1), CI xanh 5 / 5.**
1. **#1644:** `KP_SPEC_SKIP` thêm nén n1405 (S12R-PTAA2-C "| Compression ratio | 14:1" ↔ 13.5:1 của aosif #1135, fdk-energy #1120, jet-power #127, pauway-tianjin #1032, voltgent #1226, westinpower #1024 / 1025 / 1026), n1476 + n1477 (CA6DF2-21D "17.5:1" ↔ depco-power #2300 "17.0 : 1"); dòng tờ + tệp nguồn giữ; test `keypower-voltgent.test.mjs` (note 10 → 13). spec-diff `254b4c97` ↔ phần sửa: đúng 3 ô compr bỏ, 0 khác. **Top 30 main ↔ nhánh (cc555bce, bidhist 13/12 16:47Z, 1.129 lượt, 0 lỗi): 0 lượt đổi top; MỞ LOẠI 0 (trước sửa 99); LOẠI MỚI 0;** `all` đổi 561 lượt = +1.681 dòng keypower (0 NCC khác), 113 dòng đổi điểm đều TĂNG và đều mã CA6DF2-21D (số khác của tờ n1476 / 1477), 881 dòng keypower mới vào thẳng danh sách loại. Cùng số trên main 48e34e72.
2. **#1647:** gộp #1644 mới ba lần (9b893edb → c51e5867 → bb34a609), xung đột 1 dòng `suppliers/CLAUDE.md` (giữ cả hai); verify 0 lỗi, `keypower-voltgent` + `ocr-sheet-load` 11 / 11; sau gộp KHÔNG còn ô nén 14:1 / 17.5:1 của S12R-PTAA2-C / CA6DF2-21D ở keypower.
3. **#1620:** gộp main (xung đột `suppliers/CLAUDE.md` + `sheet-datasheets.mjs`, giữ cả hai khối); `WT_GEOM_DROP` (cùng cơ chế `drop` của `WT_COMPR_DROP`) bỏ 8 ô: n1022 disp "8.3" + bore "114X1135", n1023 bore "114X1135", n1025 / n1064 disp "8.3", n1078 disp "10.8", n1083 disp "18.9" + bore "159X159" (20–39 nguồn khác cùng số, số nguồn ghi trong mã); test `pdf-dot-1a-wintpower.test.mjs` (7 / 7). spec-diff phần sửa: đúng 8 ô bỏ; main ↔ nhánh: chỉ wintpower +123, 0 đổi. 8 tờ GIỮ (mục B).
4. **#1604:** gộp main 4 lần (a95f879f… → 36491f64; xung đột `CLAUDE.md`, `sheet-datasheets.mjs` giữ cả hai khối; `web/catalog.js` giữ khối fgWilson + khối winco; `sheetGates` lấy bản main: ô đơn vị dung tích tính cho mọi NCC từ #1618 nên luật riêng fg-wilson thừa). **Sửa mới:** nhánh đổi luật chung "kích thước đọc số thập phân" làm westinpower n1001 (#1628) thêm `dims` 6010mm*2200mm*2783.5mm → nay chỉ fg-wilson (test mới). spec-diff main 36491f64 ↔ nhánh: chỉ fg-wilson +178 / −8 (8 = đổi số bảng n2001+), 0 đổi, đảo vai 0, chuẩn hoá 0.
5. **Lỗi soát cũ #1604:** (1) landtop n1037: hết (main #1618 tự bỏ; nhánh = main). (2) dung tích tròn: hết (0 / 170 bản ghi tờ có dung tích, 157 note). **(2b) 4 dòng 5016 ở IB2300233670 VẪN bị loại, lý do MỚI: tỉ số nén một nguồn — tờ fg-wilson n1076 / 1077 / 1078 "| Compression Ratio | 13.8:1", không NCC khác ghi** (calcL đã sửa ở #1637). (3) tổ máy hai chỗ: còn **6 cặp / 4 lượt** (mục C).
6. **Top 30 #1604 (main 36491f64 ↔ a28265d1, cùng bidhist, 1.129 lượt, 0 lỗi): 210 lượt đổi top; vào 360 / ra 362 (fg-wilson 270 / 232), đổi điểm trong top 41, 1.736 dòng đổi hạng giữ điểm; `all` 663 lượt: +474 ứng viên (fg-wilson 401), 2.216 dòng đổi điểm (đều TĂNG), MỞ LOẠI 186 / 6 lượt, LOẠI MỚI 98 / 42 lượt, 18 dòng đổi khoá rồi bị loại. Mọi dòng đổi giải thích được: A = dòng fg-wilson, B = NCC khác có mã động cơ / đầu phát nằm trong 100 mã của tờ fg-wilson (số tờ vào phiếu chung), C = bị đẩy / chọn lại trong lượt có dòng A / B đổi; 0 dòng chưa giải thích.**
7. Kiểm: verify 0 lỗi, `quality --check` 0, `tab-to-may-so` 0 lệch ở cả ba nhánh (mọi lần gộp); test suppliers #1644 3.217 / 3.219, #1620 3.222 / 3.224, #1604 3.225 / 3.227 (0 hỏng, 2 bỏ qua); spec-norm 251 / 251; `web/test/*.test.mjs` 322 / 322 cả ba. Không gọi OCR / AI.
8. BỊ CHẶN: `send_message` về điều phối bị từ chối (`elevated_session_untrusted_device`), không lách; báo qua `trang-thai/hoan-tat-3-pr.md`. #1620 `94862185` và #1647 `2c5b2252` đẩy TRƯỚC khi đọc tin "không đẩy thêm".

**Câu cần Khoa quyết (đề xuất):**
 (a) #1604 MỞ LOẠI 186 dòng: tờ fg-wilson ghi nén "18.3:1" cho 1104C-44TAG2 (n1030, n1032) ↔ 18.23 / 18.2 của 23 nguồn / 16 NCC (agg-power, depco-power, fdk-energy, genlitec, kaihua, keypower, mpmc-powertech, pauway, powerpack, powerzoo, sanq, shanhua, uleengen, voltgent, weiman, westinpower), 165 dòng; "13.0:1" cho 4016-61TRG3X (n1065) ↔ pauway #1247 "12.8:1", 21 dòng. Cùng loại lỗi #1644 mục 6 → **đề xuất bỏ ô nén n1030 / n1032 / n1065 bằng danh sách tường minh** (PR nhỏ sau, đo lại).
 (b) 5016 13.8:1 một nguồn (mục 5): đề xuất giữ (luật số một nguồn như #1620 quyết định 3); 4 dòng IB2300233670 ra khỏi ứng viên.
 (c) Tổ máy hai chỗ: web fg-wilson ghi tên "P1250-1M / P1250-1", tờ ghi "P1250-1M" → `gensetKeyOf` khác, `oneSetRows` (#1637) không gộp. Đề xuất: luật chung — khớp khi tên tờ là MỘT vế của tên web "A / B" (cần đo top 30).
 (d) #1620: 8 tờ chỉ lệch bảng wintpower n103 cũ giữ ô (mục B) — Khoa chọn nguồn đúng.

## A. #1644 / #1647 chi tiết
- `web/catalog.js` `KP_SPEC_SKIP`: 1405 / 1476 / 1477 `{ compr: { line, why } }`, chỉ khi dòng tờ còn y nguyên văn (cơ chế sẵn có). Test: n1405 bản ghi không có `asp` từ trước ("Tarbocharged with after cooler", note "giá trị không đúng dạng") → test "ô khác giữ" trừ thêm khoá cổng giá trị đã bỏ.
- Đo trước sửa (soát #1644, d30303d0): 99 dòng mở loại ở 6 lượt. Sau sửa: 0. Đo bằng `soat-ly-do-gop` (bản ghi cả dòng bị loại + lý do), so ba nhóm: ứng viên ↔ bị loại ↔ vắng, khoá dòng có mặt cả hai nhóm ở cùng một bên (dòng 50 / 60 Hz trùng khoá) không tính.

## B. #1620: 8 tờ giữ ô (chỉ lệch bảng n103 cũ của chính wintpower)
| khoá | tờ (n: dung tích) | wintpower n103 | NCC khác |
|---|---|---|---|
| N4100DS-30 | 1036 / 1037 / 1038: 3.61 | 4.33 | comappower #127 "3.61L" — khớp TỜ |
| N4105DS-38 | 1039: 4.15 | 4.33 | không NCC nào |
| N4105DS-42 | 1040: 4.15 | 4.33 | không NCC nào |
| WT12D-308E | 1048 / 1075: 11.6 | 11.97 | không NCC nào |
| WT13-330DE | 1049: 11.97 | 12.94 | gordon-power #101: nòng 131 × 160, 6 xi lanh, không ghi dung tích |
(n103 ghi nòng N4100DS-30 105 × 125 × 4 xi lanh = 4,33 L; bảng nguồn ghi gì là việc Khoa chọn, tôi không suy.)

## C. #1604: tổ máy hai chỗ trong top 30 (a28265d1)
- Thật: P1250-1M (IB2300080302, IB2300369012), P1875-1M + P2000-3M (IB2400229394), P2000-3M + P2250-3M (IB2500068145): web n170 / 171 / 174 / 178 tên "X / Y", tờ n1066 / 1067 / 1070 / 1074 tên "X"; công suất trùng; `gensetKeyOf` "P12501M/P12501" ≠ "P12501M".
- Không phải lỗi: P13.5-6 (3 lượt, web n107 12,5 kVA ↔ tờ n1007): test #1637 ghi ca này là mâu thuẫn công suất (60 Hz 15 ↔ 12,5 kVA) — không xác định được từ khoá dòng tờ trong top là bản 50 hay 60 Hz. Cặp 403A-15G2 "P12-1S ↔ 145KVA/116KW" là hai tổ máy khác nhau (web là P16-1), bộ đếm thô bắt nhầm.
- Main 36491f64 cùng bộ đếm: 4 cặp (kaihua 2, saudi-diesel 2), nhánh giữ nguyên 4 cặp đó.

## D. #1604 LOẠI MỚI / MỞ LOẠI theo khoá (lý do in từ `candidates`, chỉ mã luật)
- MỞ LOẠI 186: 1104C-44TAG2 compr 165, 4016-61TRG3X compr 21 (mục a).
- LOẠI MỚI 98 (42 dòng fg-wilson web bị loại bằng số tờ của chính hãng): 2806A-E18TAG1 compr 19 (+ cyl), 1103D-33G3 cyl 16 + cyl,compr 12, 404D-22G1 compr 12, 5016 compr 14, 1103C-33TG2/3, 2806A-E18TTAG6, 1104D-44TG2/3, 1506D-E88TAG4, 1104C-44TG2/3: đều số một nguồn của tờ fg-wilson (vd 2806A-E18TAG1 n1057 "14.5:1", 1104D-E44TAG1 n1029 "16.7:1").
- 18 "ứng viên mất": genlitec FG Wilson P605-3 (2806A-E18TAG1): khoá dòng đổi (đầu phát FG33A450 không còn gán) và dòng mới bị loại "compr 14.5" — cùng nguyên nhân.
- Danh sách từng dòng: `hoan-tat-3-pr.tsv` (1.065 dòng: vào / ra / đổi điểm top, MỞ LOẠI, LOẠI MỚI, mất; cột "giải thích" = A / B / C; lý do chỉ ghi mã luật, không chép chữ HSMT).

## E. Cách đo
- `do-gop` bản có lý do (`nghiem-thu/soat-ly-do-gop.mjs`) sửa để đọc / ghi tệp phần > 512 MB theo byte, không giữ kết quả trong RAM (bản gốc hết RAM ở 3 lượt song song); so bằng mã riêng (băm từng lượt, đọc lại lượt khác băm). Mã ở scratchpad, không commit.
- Bẫy: main tiến 10 PR trong phiên; GitHub tự gộp main vào #1644 (bb34a609). Nhánh dữ liệu đổi luật chung (#1604 `dims`) chỉ lộ khi gộp main có NCC mới (westinpower #1628): luôn chạy spec-diff sau MỖI lần gộp.
