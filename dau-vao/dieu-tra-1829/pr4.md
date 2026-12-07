## Tóm tắt
Khoa 07/12/2026 ("làm 4", điều tra IB2600601829 — `nghiem-thu/dieu-tra-IB2600601829.md` nhánh `dieu-phoi`): bảng "MODELLO MODEL | … | MOTORE ENGINE" của green-power-generators có cột "CIL." (số xi lanh, tiêu đề ba tầng "CIL." / "N.") mà đường đọc chung không đọc. Vì vậy 6BTA5.9G5 của GP88 A/C (6 xi lanh) không có số xi lanh nào trong hệ thống, và Gợi ý không loại được ở HSMT đòi đúng 4 xi lanh.

- Thêm MỘT mục vào danh sách tường minh `COLUMN_SPECS` (`web/catalog.js`): 15 bảng n105–n114, n116, n118–n121; khớp chữ tiêu đề "MOTORE ENGINE" / "REG" / "CIL."; ô 4 = động cơ, ô 6 = số xi lanh. n115 / n117 / n126 đã đọc ở `ENGINE_CELL_TABLES` từ trước nên không liệt kê. Dòng thiếu ô REG (cột lệch) → ô không có dạng số xi lanh → để trống (thà thiếu).
- `dropspec` `cyl` cho 3 dòng green-power ghi sai (Khoa 07/12/2026 "1. Ok", khối `cil-green-power`):
  - DC09 072A 02 11: bảng ghi 6; tờ PDF GP280 của chính green-power ghi 5, tecnogen ghi 5.
  - DC13 072A 02 14: bảng ghi 8; tờ PDF GP560 ghi 6, tecnogen ghi 6.
  - 6M31G1000/5: bảng và tờ PDF ghi 12, chép của dòng 12M26 ngay trên; Baudouin / Weichai ghi 6. Số 12 này làm hỏng `tach-mu-muon-so.test.mjs`, vì khoá có số riêng thì thôi mượn số 6 của khoá `^`.
- `dropspec` `cyl` cho 8M21G660/5 (GP610 A/B, n110) theo luật chung Khoa 07/12/2026 "một tờ hãng đủ để dropspec bỏ ô sai" (bộ nhớ chuan-hoa-datasheet): bảng và tờ PDF GP610 ghi 6 xi lanh; tờ hãng Baudouin (`sources/baudouin/117.md`, baudouin.com/engine_product/8m21/) ghi 8, 127 × 165, 16,72 L. Bảng không có cột dung tích nên chỉ bỏ `cyl` (02a3437d).
- Test `suppliers/cil-green-power.test.mjs` (6 ca, dòng thật).

## Đo
- `spec-diff` (CI, main afef0d1a ↔ cd4ec0bc): **216 bản ghi đổi, chỉ green-power, chỉ "cyl thêm"**; 0 mất, 0 thêm, 0 đảo vai; ngoại lệ theo dòng 942 → 945. `quality --check`: không chỉ số nào xấu đi.
- Đối chiếu số xi lanh green-power với mọi nguồn khác cùng khoá / khoá `^` (dòng NCC khác + tờ hãng, `modelFacts`): sau 3 `dropspec` còn 2 khoá mà số green-power không phải số đông:
  - **8M21G660/5** (GP610 A/B, n110): bảng và tờ PDF GP610-BAUDOUIN ghi 6 xi lanh / 19600 cc; Baudouin (hãng) ghi 8, 127 × 165, 16,72 L. **Chờ Khoa duyệt `dropspec` như 3 dòng trên.**
  - 18V2000G26F: green-power 18 ↔ kangwo 12. Đọc ở n115 từ trước PR này, không đổi.
- Top 30 Gợi ý (do-gop, 875 gói, 995 lượt, cùng bidhist 16:01Z; main fd86da63 ↔ nhánh **594ec588, tức trước bản `dropspec`**): 915 giống hệt, 50 chỉ đổi thứ tự, **30 có dòng ra / vào**. Giải thích từng dòng:
  - **17 lượt — dòng có số xi lanh mới được +8 điểm, vượt dòng ngang điểm.** Khoá động cơ nay có số xi lanh (từ green-power), nên mọi dòng của khoá đó, của mọi NCC, được cộng điểm thông số. Danh sách: genmac TCD2013L064V (IB2300215868); jet-power DM03VG / DM02VP (IB2300247709, IB2400120387, IB2400299108#1, IB2400587900); ade-power 6BTA59G5 (IB2300278731), 6BTAA59G6 (IB2300307974); genmac KDI2504TM40 (IB2400060910, IB2400146806, IB2500512614#1); cgm 4BTAA33G13 (IB2400191578); cgm N67TM7 (IB2500017038, IB2500271735, IB2600075436#1, IB2600112737#1, IB2600327799#1); baifa F36ETVP03A94 (IB2500611943). Dòng ra đều còn trong danh sách, cùng điểm, chỉ tụt một bậc.
  - **6 lượt — dòng bị loại đúng, vì số xi lanh mới khớp hãng / số đông.** Dữ liệu chỉ đổi số xi lanh, nên dòng bị loại theo luật xi lanh (hoặc dung tích tính từ xi lanh):
    - 20M33G2250/5: 20 xi lanh (green-power + Weichai + Baudouin ↔ yanan 16); longkai IB2300233670, elcos IB2500360458.
    - DC09320A0261: 5 xi lanh; kaihua IB2300305099, IB2400111485.
    - F36ETVP03A85 / A94: 4 xi lanh; voltgent IB2300356137, IB2600252022.
  - **3 lượt — do số sai 6M31G1000/5 (12), đã bỏ ở cd4ec0bc:** cgm 6M31G1000/5 ra ở IB2400027592, vào ở IB2600438484 và IB2600472762. Bỏ số 12 thì khoá mượn lại số 6 của khoá `^` như main.
  - **4 lượt — do số sai 8M21G660/5 (6):** kaihua 8M21G660/5 vào ở IB2200083057, IB2300092659, IB2500474803; ade 8M21G660/5 vào ở IB2400453053. Main loại các dòng này; số 6 của green-power mâu thuẫn số 8 của Baudouin nên dòng không còn bị loại. Hết sau `dropspec` 8M21 nếu Khoa duyệt.

- **Đo lại trên đầu nhánh cd4ec0bc** (cùng bidhist, cùng main fd86da63): 920 giống hệt, 48 chỉ đổi thứ tự, **27 có dòng ra / vào** — đúng 30 lượt trên trừ 3 lượt 6M31G1000/5. So 594ec588 ↔ cd4ec0bc: chỉ 3 lượt đó đổi (cgm 6M31G1000/5 về như main), 990 giống hệt, 2 chỉ đổi thứ tự. Còn lại: 17 (+8 điểm), 6 (loại đúng theo xi lanh), 4 (8M21G660/5, chờ Khoa).

- **Đo lại trên đầu nhánh 02a3437d** (sau `dropspec` 8M21, cùng bidhist / main fd86da63): 923 giống hệt, 49 chỉ đổi thứ tự, **23 có dòng ra / vào** = 17 (+8 điểm) + 6 (loại đúng theo xi lanh), đều đúng. So cd4ec0bc ↔ 02a3437d: chỉ 4 lượt 8M21 đổi (dòng 8M21G660/5 của kaihua / ade ra lại, dòng của main vào lại), 991 giống hệt.

PR đụng dữ liệu danh mục → để nháp, chờ điều phối soát.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
