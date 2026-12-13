# mot-to-may-mot-dong: một tổ máy một chỗ + calcL theo chữ số thập phân của ngưỡng (13/12/2026)

**Kết luận**
- PR nháp #1637 (nhánh `claude/mot-to-may-mot-dong`, đầu `7d96ae8f`), CI xanh (suppliers, server). Chỉ sửa bước ứng viên `candidates` + phần in của chính nó trong `suppliers/config-bot.mjs`; không đụng `rankConfigsOf`, tỉ số nén, xuất xứ.
- Luật 1 (`oneSetRows`): dòng bảng web + dòng tờ PDF (`sheetParts`) cùng NCC + khoá động cơ + tên tổ máy (`gensetKeyOf`) + tần số (một bên trống = không mâu thuẫn; hai số khác = không gộp), công suất không mâu thuẫn (mỗi mức/đơn vị cả hai ghi: lệch ≤ 1 VÀ ≤ 1 %), một bên KHÔNG ghi đầu phát → một chỗ. Giữ dòng ĐIỂM CAO HƠN (điểm không đổi); phần thiếu (đầu phát, tần số, mức công suất, thông số dòng) ghi `sameSet` kèm nguồn đúng dòng kia, `catalogMd` in dòng đó. Hai đầu phát khác nhau: giữ cả hai. `all` vẫn đủ dòng.
- Luật 2: `calcL` dưới ngưỡng chỉ khi số hình học < ngưỡng VÀ không `roundCompat` với ngưỡng (làm tròn về số chữ số của ngưỡng ra đúng ngưỡng và lệch ≤ 1 %). 61,1227 ↔ ≥ 61,123 đạt; ↔ ≥ 61,124 / 61,13 loại; 3,6 ↔ ≥ 4 vẫn loại (lệch 10 %).

**Số đo (do-gop đủ 990 gói / 1.129 lượt, 0 lượt lỗi, cùng bidhist tải 2026-12-13T09:55:08Z, cờ bản chuẩn bật như bot)**
- main `66d2bfe6` → nhánh `7d96ae8f`: 3 / 1.129 lượt đổi top 30; vào 2, ra 3, **đổi điểm 0**. Ra: 1 gộp (pauway PWY4500-60 web n102 → tờ n1354, IB2400391446, lượt chỉ 9 ứng viên nên top 9 → 8), 2 bị dòng calcL đẩy (rcg-power RWB20D5S, xingguang XG18S; điểm không đổi). Vào 2: penlucky PLW16.5/B1 WP2.3D25E201 (main loại «2.29 L < 2.3 L»).
- Cặp một tổ máy hai dòng trong top 30 (cùng NCC + động cơ + tổ máy + tần số tương thích, ≥ 1 dòng tờ): main 10 → nhánh 9; 9 còn lại đều là kaihua HAI ĐẦU PHÁT KHÁC (HC-660GF S5L1D-E41 ↔ HCI544E1 ×5; HC-BD70 S1L2-Y1 ↔ TAL-A42-H ×2; HC-BD220 UCI274H1 ↔ N200G4; HC-BD880 S6L1D-C4 ↔ S6L1D-C41): giữ theo luật.
- main·#1604 (`c7ca62ef` gộp main, `99f32c99`) → nhánh·#1604 (`688744b8`): 64 / 1.129 lượt đổi; vào 80, ra 87, **đổi điểm 0**. Ra 87 = 66 gộp vào dòng cùng tổ máy + 2 calcL đẩy + 19 chia chỗ lại theo luật B / trần sau gộp (7 ở lượt có gộp trong top, 12 ở 6 lượt chỉ gộp ngoài top 30: soát bằng mã từng lượt). Vào 80 = 66 chỗ trống / chia lại + 12 luật B (6 lượt trên) + 2 calcL. 5 lượt ít hơn 30 ứng viên nên ngắn đi 7 dòng (87 − 80).
- **32 cặp fg-wilson của fg-wilson-sua.tsv (1604-cu): 32 / 32 nay ≤ 1 dòng trong top 30** (31 gộp, P550-2 không vào top cả trước lẫn sau). Cặp còn lại trên nhánh·#1604: 12 = 9 kaihua hai đầu phát + 3 fg-wilson P13.56 (tờ n1007 prime 15 kVA ↔ web n107 12,5 kVA: công suất mâu thuẫn, không gộp đúng luật).
- **4 dòng 5016-E61TRG3 ở IB2300233670 lại là ứng viên** (main·#1604: 4 dòng bị loại «61.12 L < 61.123 L»; nhánh·#1604: trong `all`, kaihua KH1800GF 216, mecca MC2500P ×2 176, agg P2500E5 126; ngoài top 30 như ở main).
- calcL ở lượt main → nhánh: 37 lượt-dòng hết bị loại dung tích (5,88 ↔ ≥ 5,9 ×17; 2,29 ↔ ≥ 2,3 ×10; 8,27 ↔ ≥ 8,3 ×5; 18,94 ↔ ≥ 19 ×4; 12,94 ↔ ≥ 13 ×1), 30 trong đó vẫn bị luật khác loại; 0 dòng mới bị loại.
- Test: `mot-to-may-mot-dong.test.mjs` 12 test (gộp; dòng web giữ nhận đầu phát + nguồn tờ; catalogMd; KHÔNG gộp khi hai đầu phát / công suất / tần số / tên tổ máy khác, hai dòng cùng web, nhóm xếp; calcL đạt / loại, không dung sai %). `node --test suppliers/*.test.mjs` (đầu b0515d89): 3.105 test, 3.103 đạt, 2 bỏ qua, 0 hỏng; CI suppliers xanh ở `7d96ae8f`.

**Câu cần quyết (đề xuất kèm)**
1. calcL làm tròn theo ngưỡng chữ số NGUYÊN / một chữ số: nay 6BT 5,88 L đạt "≥ 5,9 L", KT19 18,94 L đạt "≥ 19 L" (lệch < 1 %, đúng luật brief + roundCompat). (a) ĐỀ XUẤT: giữ (cùng cách NCC ghi tròn "5.9 L"); (b) chỉ áp khi ngưỡng có ≥ 2 chữ số thập phân.
2. Khác nhóm xếp (`late`: máy 60 Hz khi HSMT không nêu, trái đồng bộ thương hiệu): PR chỉ gộp khi dòng giữ (điểm cao hơn) ở nhóm SAU (fg-wilson P250-5 ×4 trái đồng bộ, pauway PWY4500-60); dòng web điểm cao hơn ở nhóm trước thì KHÔNG gộp (để không che 60 Hz / trái câu). Đo: không lượt nào gặp ca này. (a) ĐỀ XUẤT giữ; (b) luôn gộp theo điểm.
3. kaihua HC-BD880 tờ "S6L1D-C4" ↔ web "S6L1D-C41": coi là hai đầu phát (không gộp mã gần giống). Nếu Khoa chốt là một mã thì làm ngoại lệ tường minh.
4. #1620 (wintpower) chưa đo: theo luật, 6 nhóm web-không-đầu-phát sẽ gộp nếu công suất khớp, 6 nhóm hai đầu phát giữ cả hai.

## Chi tiết

### Mã
- `oneSetRows(rows, tierOf)` chạy sau `rows.sort(rowOrder)`; dòng rời khỏi danh sách chọn (`choose`), `all` = bản đủ trước gộp. Dòng giữ: `sameSet[] = { u, a, other, freq, power, specs }` + một câu ở `why` ("cùng tổ máy X với dòng tờ PDF / bảng n …: tính một chỗ; bổ sung …"). Điểm, `choiceKey`, `rowOrder` không đổi.
- Nhiều dòng web không đầu phát cùng tổ máy (kaihua n122 ×2) gộp cùng vào một dòng tờ; dòng web đã giữ (nhận đầu phát) không ghép tiếp với dòng có đầu phát khác.
- `catalogMd`: tiêu đề "đầu phát X (theo dòng cùng tổ máy, <NCC> n <n>)" khi dòng giữ không có đầu phát; in dòng gộp (supplierId, n, chữ dòng) + "bổ sung từ dòng đó"; mục thông số đầu phát bổ sung. `altFillOf`: không ghép đầu phát cho dòng đã nhận đầu phát từ tờ.
- calcL: `calcX` (không làm tròn) so `hints.minDisp` bằng `STD.roundCompat`; chữ "dung tích 61.12 L < …" giữ số 0,01 L như cũ.

### Cách đo
- `do-gop.mjs` chép ra phiên (không commit) thêm `det` (NCC, khoá động cơ, đầu phát, tổ máy, tần số, n, sheetParts, công suất, `sameSet`) và `dropDisp`; bốn cây: main, nhánh, main·#1604, nhánh·#1604 (gộp `c7ca62ef` không xung đột). So theo `rowKey` mọi lượt; lý do từng dòng ở TSV. Lượt có dòng vào / ra mà không gộp trong top 30 (6 lượt) chạy lại bằng mã in mọi dòng có `sameSet`: cả 6 có gộp ngoài top 30 (IB2400030643: 18 gộp pauway / fg-wilson) → luật B tính lại "số model còn mở của hãng".

### TSV (`mot-to-may-mot-dong.tsv`)
- `main-nhanh` / `1604-nhanh1604`: `ra` (lý do: gộp vào dòng nào + điểm; bị đẩy + điểm không đổi), `vao` (calcL + câu main loại; chỗ trống / chia lại + điểm trước), `cap-sau` (cặp còn lại + loại + tần số / công suất). `doi-diem`: 0 dòng.
- `calcL:*`: mọi lượt-dòng hết bị loại dung tích. `32-cap-fg-wilson-sua`: từng cặp (kể cả kaihua / pauway của cùng phần) với dòng trong top 30 ở main·#1604 và nhánh·#1604 (`1006t←106` = dòng tờ giữ, gộp dòng web 106).

### Bẫy mới
- Dòng web nhiều NCC không ghi tần số (u.freq null) trong khi tờ ghi: điều kiện "cùng tần số" phải coi trống là không mâu thuẫn, không thì 0 cặp fg-wilson / pauway được gộp.
- Gộp dòng NGOÀI top 30 vẫn đổi top 30 qua luật B (`least` theo số model còn mở của hãng): đừng chỉ soát lượt có gộp trong top.
