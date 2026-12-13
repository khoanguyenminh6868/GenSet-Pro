# Bộ đọc cho bảng Edge: traknus, fg-wilson, stephill, kigerpower (13/12/2026)

**Kết luận:** bộ đọc đã lấy được các số có sẵn trong bảng nguồn mà bản ghi còn trống. Chỉ 4 NCC đổi: 233 bản ghi đổi, 0 mất, 0 thêm, 0 đảo vai. Mọi giá trị thêm đều đối chiếu với dòng nguồn nguyên văn (`bo-doc-edge.tsv`, phần `spec-diff`).

**PR:** #1606 (NHÁP, không merge), nhánh `bo-doc-edge`, commit bộ đọc `2e608792`. Nhánh nằm trên commit gộp `16aa7fe2` = main `5843198e` + #1579 + #1586 + #1597 (ba PR này chưa merge). Khi ba PR merge thì rebase nhánh lên main.

**Đã làm**
1. traknus (`POWER_AFTER_PARTS`, 3 dòng tiêu đề nguyên văn): 104 / 104 bản ghi (52 động cơ + 52 đầu phát) có công suất. Mỗi ô đọc theo tiêu đề cột "Prime" / "Standby" và ô đơn vị cùng cột. "Base Load" không đọc. Ô "7,2" đọc là 7.2. PL300P (n105, n121) standby "339 | 220" (kW / kVA = 0,65) để trống mức standby, prime 307 / 246 giữ, có note.
2. fg-wilson / stephill / kigerpower (`LABEL_SPEC_SHEETS`): 129 bản ghi thêm 315 giá trị. Gồm đường kính × hành trình 80, dung tích 109, bồn dầu 48, khối lượng 46, độ ồn 32. Giá trị nguyên văn, kể cả quy ước của hãng: "MGW 1755 KG", "794 KG KG", "67dBA @ 7 metres". fg-wilson: hai dòng "77 mm (3 in)" + "81 mm (3.2 in)" đọc thành "77 × 81 mm"; "1.1l (69 cu. in)" đọc thành "1.1l". Số inch không đọc, không quy đổi.
3. Không nới luật chung. Không trùng tên hàm cấp module. Không đọc số trong khoá `keyOf`.

**Số liệu đo**
- `verify` 0 lỗi; `quality --check` không chỉ số nào xấu đi; `tab-to-may-so` 0 lệch mọi mục (48.041 dòng tổ máy).
- Test: suppliers 2.978 test, 0 hỏng (có `bo-doc-edge.test.mjs` mới, 10 ca); spec-norm 251 / 251; web node 59 / 59.
- Playwright: 353 / 360 đạt. 7 test hỏng đều là tải tệp / PDF (file-transfer, lam-ro:67, web3:62). Chạy riêng trên bản gốc thì 5 test hỏng y hệt; 2–3 test tải lên đổi theo lượt chạy. Không test nào dính catalog.
- Top 30 (`do-gop.mjs`, 992 gói / 1.132 lượt, chung bidhist + `cn`): 128 lượt đổi, giải thích đủ ở dưới.

**Câu cần Khoa quyết** (đề xuất kèm theo)
1. Các nhãn khác trên cùng các tờ chưa đọc: tốc độ, điện áp, kích thước, dầu bôi trơn, tỉ số nén "23:01" (lỗi Excel của tờ fg-wilson), giờ chạy stephill. Ngoài ra còn bồn "DAILY TANK (LITRES)" của traknus n102, và bộ điều khiển "ENGINE PANEL" DSE4520 / 6020 / 7320 của traknus n108–134. Đề xuất: làm ở phiên riêng; phải đo top 30 vì mỗi khoá fact động cơ mới cộng 8 điểm.
2. fg-wilson n2001–2008 in mỗi ô hai lần ("1.1l (69 cu. in) 1.1l (69 cu. in)") nên không đọc. Đề xuất: cào lại hoặc bỏ phần lặp ngay ở dữ liệu, không sửa bộ đọc.
3. kigerpower n2010 KG13000E chưa có bản ghi nào: dòng sản phẩm ghi "Rated Power (VA)" nên không ra bản ghi để gắn thông số. Đề xuất: để nguyên.
4. Trong 22 model fg-wilson hai tần số, bản ghi chỉ có prime 50 Hz. Công suất do dòng sản phẩm quyết, phiên này không đụng. Đề xuất: việc riêng nếu cần.

## Top 30: giải thích mọi dòng đổi
Danh sách từng dòng ở `bo-doc-edge.tsv`, phần `top30` (645 dòng: lượt, loại, NCC, khoá dòng, trước, sau). Có 6 loại thay đổi:
- **Đổi điểm (111 dòng):** mọi điểm đổi là +8 (28 dòng) hoặc +16 (83 dòng), tức 8 × số khoá fact động cơ mới (`eKeys` của `candidates`: bore, disp). Chỉ xảy ra ở động cơ mà tờ mới cho số: 404D-22G1, 1103D-33G3, 1103C-33TG2/3, 1104C/D-44TG2/3, 1506D-E88TAG4, 5016A(C)-E61TRG3 (fg-wilson) và KG186F / KG186FA / KG188F / KG192F / KG178F / KG1100F (kigerpower). 9 dòng của NCC khác cùng động cơ cũng được cộng vì lý do này: voltgent ×2, koten, world-power-fuzhou (404D-22G1); hgi ×2, tecnogen (1103D-33G3); kaihua, mecca (5016A(C)-E61TRG3). Không dòng nào bị trừ điểm.
- **Vào top mà trước không là ứng viên (16 dòng, đều traknus):** nay có công suất nên qua được lọc cỡ máy.
- **Rời hẳn danh sách ứng viên (17 dòng: fg-wilson 9, kigerpower 8, ở 9 lượt):** dung tích mới đọc thấp hơn ngưỡng HSMT, luật dung tích tối thiểu đang có. Đã đọc chữ HSMT từng lượt: IB2400159665 "tổng dung tích ≥ 2,67 lít" ↔ KG1100F / 1103F / 1105F (660–762 cc); IB2400529458 "≥ 4.2 lít" ↔ 1103C-33TG2/3 3.3l; IB2400531851 "≥ 2300 cc", IB2500189560 / 460613 / 471911 / 476713 / 531255 "≥ 2,3 lít" ↔ 404D-22G1 2.2l; IB2400275648 (Phần 3, 60 kVA "dung tích xilanh ≥ 4,…") ↔ 1104D-44TG2/3 4.4l.
- **Vào top, đã là ứng viên (41 dòng):** 26 dòng tự lên điểm (kigerpower +8 ×16, fg-wilson +16 ×8, hgi +16, tecnogen +16). 15 dòng giữ điểm (ade 6, cgm 2, conductorjasa, agg-fuzhou, kangwo, bobig, jet, lees, genmac) và được kéo lên vì dòng ở trên rời danh sách (dung tích, xem dưới).
- **Rời top nhưng vẫn là ứng viên (51 dòng: cameo 14, ade 6, cgm 5, lister / tecnogen / welland 4…):** bị đẩy xuống dưới hạng 30 do dòng ở trên được +8 / +16 hoặc dòng traknus mới vào. Điểm của chính chúng không đổi.
- **Đổi hạng, cùng điểm (409 dòng):** chỉ dời vị trí vì dòng mới chen vào hoặc dòng khác lên điểm. Điểm không đổi.

## Cách đo
- `spec-diff`: `node suppliers/spec-diff.mjs git:16aa7fe2 . --gate` (gốc đã có dữ liệu ba PR, bộ đọc cũ). Kết quả: 74.819 → 74.819 bản ghi; 315 giá trị chuẩn hoá đổi, đều là thêm. "Chưa đọc được": 2 → 4 "kW / kVA của một mức không khớp" (PL300P ×2), 0 → 1 "đường kính / hành trình không đủ cặp" (fg-wilson n102 thiếu dòng Bore). verSpec báo "không kiểm được / KHÔNG xác nhận" cho bore / tank / noise (không có luật kiểm) và cho 30 dung tích kigerpower: luật kiểm đòi 0,4–100 L, mà số nguồn ghi là cc (296–1247); spec-norm đổi đúng sang L (0,296–1,247 L).
- Đối chiếu nguồn: mọi giá trị power / disp / noise / tank / weight có nguyên văn trong dòng nguồn; bore khớp hai dòng "Bore" / "Stroke" (script tạm, không commit).
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <gốc 16aa7fe2 | nhánh 2e608792> suppliers/cn …`, bidhist tải 2026-12-13T03:15:48Z (lưu ngoài repo), 1.132 lượt mỗi bên, 0 lượt lỗi.

## Bẫy mới (đã ghi `web/CLAUDE.md`)
- Cho bảng traknus đi nhánh `mesinRow` (`ei: -1`) vẫn không ra công suất: hai cột "Base Load" đứng trước "Prime" nên dòng đơn vị bắt đầu ở cột khác `tp`, và `titledPowers` trả `{ power: null }`.
- `specFits` loại "280.0 Litres" (`isCode`) nên bộ đọc theo nhãn dùng `SPEC[key].ok` như `ENGINE_TABLES`. Bản ghi `fromLine` không có `lines`, nên khi gắn thông số phải đặt `lines` để bản chuẩn kiểm câu trích tìm được dòng.
