**ĐO LẠI TOP 30 #1696 (điều phối 15/12 trả C1 của sua-1696-b1: CÓ)** — cây đo = đầu mới #1696 `bee237137300a79fa6cbb7aca41caa660d98c16e` (= `7ea5de35` + main HIỆN TẠI `22aa607542bfdc74de5343de2a57d2198b1c7a88`, merge sạch, đã đẩy lên nhánh PR) ↔ main `22aa6075`. Cùng bidhist (tải 03:33Z 15/12: 1.630 doc, 990 gói, 1.129 lượt), mỗi cây `cn` của nó, `do-gop.mjs` trên cloud: 0 lượt lỗi cả hai.
Vì sao gộp main mới: main sau `02a19fd8` nhận thêm #1735 (G7 / OECD), #1731, #1730, #1666 (cào lại 14 NCC), #1747, #1713 (sửa dữ liệu NCC) → đo đầu cũ `7ea5de35` với main hiện tại sẽ trộn thay đổi của main vào số của PR.
**SHA chốt #1696: `0df203a0560b2f5675e86978d186dc788c1c5832`** (CI xanh suppliers / web / server / khong-cat-chu). Trong lúc đo, main đi tiếp (#1738 / #1740 / #1739 so-hang-tiep A–C, #1743 D, #1742 E, #1741, #1752, #1723, #1737, #1667, #1733, #1754): `22237e8d` (test-only, so-hang-tiep-a: xi lanh 1103A-33TG1 nay qua tờ n1070) + `0df203a0` (gộp main `6e086e75`, xung đột CHỈ ở 4 tệp test: so-hang-con-thieu test / spec, so-hang-tiep-a / -d — gộp tay giữ nhãn đúng nguồn: "10,2 L" của #1743 + "10.2 (2.7)" của n1070; dầu 7,9 L + "8.3 (2.2)"). Không đổi dữ liệu / mã đọc của PR sau `bee23713`. Số đo dưới đây trên `bee23713` ↔ `22aa6075`; KHÔNG đo lại trên main `6e086e75`: các PR main sau đó theo mô tả của chúng không đổi Gợi ý (so-hang-tiep A–E: mục `ext`, ô lọc, màn) trừ dữ liệu NCC #1667 / #1723 / #1737 (dòng mới, luật PR áp như #1666) — điều phối quyết có đo lần ba khi merge không.
**Deutz / MTU (#1727): 0 dòng loại, 0 dòng mở, 0 dòng đổi điểm** trên toàn tập (mọi lượt), 0 trong top. Fact động cơ (modelFacts) của Deutz / MTU y hệt hai cây. 20 động cơ Deutz có fact tờ hãng (huachai-deutz 17, deutz-ag 3: F3L912 / F4L912 / F6L912); MTU 0 (5 tờ MTU không vào dạng tờ một model). Đo thấy luật "tờ hãng đúng mã thắng" không đổi dòng nào của các động cơ này ở mọi lượt (không loại, không mở, không đổi điểm). Dòng Deutz / MTU có mặt ở danh sách top đổi chỉ là bị đẩy / lấp chỗ trong lượt có dòng Perkins / Volvo Penta đổi (5 Deutz bị đẩy, 3 Deutz + 1 MTU lấp chỗ).
**Top 30:** 114 lượt đổi top; ra 247 (146 bị loại: Perkins 123 + Volvo Penta 23; 101 bị đẩy), vào 230 (3 mở thêm Perkins 1104D-44TG2; 65 điểm tăng: Perkins 61 + Volvo Penta 4; 162 lấp chỗ), 53 đổi điểm trong top (Perkins 50, Volvo Penta 3). Cân từng lượt: (số ra − số vào) = (độ dài top cũ − mới) ở 114 / 114, 0 lệch. MỌI lượt đổi top (114 / 114) có ít nhất một dòng của 132 động cơ Perkins đổi fact hoặc 6 động cơ Volvo Penta có tờ hãng (TAD1341–1345GE-B, TAD1650GE) bị loại / mở / đổi điểm: 0 lượt không giải thích. Danh sách từng dòng: `do-lai-top30-1696.tsv`.
**Toàn tập:** 566 lượt đổi tập; loại 3.792 (Perkins 3.357 ở 132 động cơ đổi fact, Volvo Penta 435); mở 12 (IB2400562787#0 1104D-44TG2, HSMT 18,2:1 = tờ 18,2); đổi điểm 2.952 (Perkins 2.919, Volvo Penta 33). Ngoài 132 Perkins + 6 Volvo Penta: 0 dòng đổi. Fact đổi: 132 động cơ, đều Perkins (y soát lần 2).
**So với soát lần 2 (3.613 dòng loại, main `3a2aca37`):** +252 / −73 theo (lượt, NCC, động cơ):
- +252: đều 8 NCC mà #1666 cào lại / thêm dòng (tecgen-fujian 68, wiseke-taizhou 63, superwatt-power 60, jinlongteng-fujian 31, jlmech-wuhan 9, sunkings 9, fukangsi-yangzhou 8, simpson-power 4) — dòng mới của main, luật cũ áp lên.
- −73: 72 dòng (elitech-power 37, awt-aiweite 20, baifa-power 12, bobig-power 3 = cả 3 dòng Kofo 4YT2320D của IB2400232269#0) nay KHÔNG còn trong tập ứng viên ở CẢ hai cây: main hiện tại tự bỏ (dữ liệu 4 NCC này không đổi sau `3a2aca37` → do mã main: #1735 / #1730 / #1731 / #1713…), không do PR; 1 dòng westinpower 1106A-70TAG3 IB2300359120#0 (main nay 3 dòng thay 4, #1715) — PR vẫn loại cả 3.
- Kofo: 0 dòng loại mới (soát lần 2: 3) vì lý do trên.
**Gói còn ít ứng viên:** không lượt nào ≥ 5 → < 5, không lượt nào về 0 (16 lượt < 5 ở cả hai, y nhau). Giảm ≥ 20 %: 10 lượt (IB2400229394#0 44 → 16, IB2500281552#0 465 → 234, IB2200019427#0 45 → 25, IB2300371415#0 117 → 70, IB2400122841#0 948 → 590, IB2300233670#0 316 → 205, IB2400546306#0 848 → 592, IB2400303471#0 818 → 587…). Top ngắn đi 7 lượt (thấp nhất IB2400229394#0 22 → 13).
**Test trên `bee23713` (tự chạy):** suppliers + spec-norm 3.818 / 3.820 (2 bỏ qua, 0 hỏng); web/api 239 / 239; web/test node 73 / 73; `verify.mjs` 438 bản ghi 0 lỗi. Trên `0df203a0` (chốt): suppliers + spec-norm 3.861 / 3.863 (2 bỏ qua, 0 hỏng), web/api 239 / 239, web/test node 77 / 77, verify 0 lỗi, Playwright Động cơ (so-hang-con-thieu, dong-co-chinh-hang, man-dong-co*, chi-tiet-dong-co, power-label, loc-dong-co) qua; CI xanh: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49473891132 , web + khong-cat-chu …/49473891234 , server …/49473891116.
**Kết luận:** số đo của soát lần 2 vẫn đúng về luật (cùng 132 động cơ Perkins + 6 Volvo Penta, cùng 11 → 12 dòng mở của IB2400562787#0); chênh chỉ do dữ liệu / mã main mới. #1727 (Deutz / MTU) không tương tác với PR. Không câu hỏi mới.

---
## Chi tiết

### Cách đo (script riêng ở scratchpad, không commit)
- `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist / --bidhist` (main lưu bidhist, PR dùng lại cùng tệp; tệp bidhist là chữ HSMT, ngoài repo). main 3.061 s, PR 2.885 s, RAM đỉnh ~5,5 GB mỗi lượt, chạy song song.
- So theo BỘ (khoá dòng, điểm) trong từng lượt (khoá trùng: hai biến thể cùng chữ dòng — bẫy soát lần 2 ghi; bản đầu của tôi so theo khoá đơn báo nhầm ~400 dòng đổi điểm ở hãng khác, so theo bộ thì 0).
- Nhóm theo động cơ: fact động cơ (`modelFacts`, cùng cách do-gop nạp) dump ở cả hai cây, so từng động cơ → 132 động cơ đổi fact, đều Perkins; động cơ có fact `sheet` (tờ hãng) ở cây PR → nhóm "tờ hãng" (luật tờ thắng áp được).
- Top 30 không xếp thuần theo điểm (luật chọn đa dạng của `candidates`): "bị đẩy" / "lấp chỗ" giải thích ở mức lượt (cân số ra / vào + lượt có dòng PR đổi), không ghép từng cặp.

### Phân loại top (dòng trong .tsv)
| loại | Perkins (fact đổi) | Volvo Penta (tờ hãng) | hãng khác |
|---|---|---|---|
| ra-bi-loai | 123 | 23 | 0 |
| ra-bi-day | 21 | 2 | 78 (Cummins 16, Yanmar 6, Deutz 5, FPT 5, Baudouin 8, …) |
| vao-mo-them | 3 | 0 | 0 |
| vao-diem-tang | 61 | 4 | 0 |
| vao-lap-cho | 6 | 3 | 153 (Cummins 28, Weichai 14, Mitsubishi 12, SDEC 8, Deutz 3, MTU 1, …) |
| doi-diem | 50 | 3 | 0 |
