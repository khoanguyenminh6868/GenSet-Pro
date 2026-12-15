# dung-tich-in3 — dung tích "lít (inch khối)" (C3 so-hang-tiep, Khoa duyệt 15/12/2026)

**Kết luận:** hai PR NHÁP, CI XANH, không merge.
- **#1755** (`feat/dung-tich-in3`): đã gộp origin/main a9da1744 (có #1738) bằng merge commit. SHA chốt **27ab06dc94b7ba0d61bbec8641fe9e521a29b485**, CI xanh: suppliers, web, server, spec-diff, khong-cat-chu. Lần chốt trước: 39da50a2 trên main 22aa6075.
- **#1761** (`feat/dung-tich-in3-c2`, base `feat/dung-tich-in3`, làm C2 theo điều phối): SHA chốt **013236fed2e3ccb7b1b46e7b5794711e3e89d0d1**, CI xanh: suppliers, server. Web và spec-diff không chạy vì PR chỉ đổi `suppliers/`.
- **C2:** `SOURCE_ROW_OK.disp` nhận "(số in.3)"; ô "in.3" mà spec-norm không ra số thì không thêm mục. Bản chuẩn #1755 ↔ #1761: 11.518 / 11.523 doc giống, 5 doc đổi. Đó là KTA50G3, KTA50G8 (50,3 L), KTA38G5, KTA38G9 (37,8 L), VTA28G6 (28 L): số dung tích đã có thêm id cummins-engines + cờ hãng (`ext` / `extMaker`), và `makerKeys` thêm disp. Không số mới, không mất số. QSB7G5 không đổi (không có mục "ambiguous").
- **Top 30 trên main mới:** a9da1744 ↔ #1761 013236fe (gồm cả #1755), bidhist 05:15Z, 990 gói, 1.129 lượt, 0 lỗi. Kết quả **giống từng byte**. `extMaker` bị noExt bỏ cho Gợi ý, và 8 số genlitec bằng số đông.
**Sửa:** (1) cổng `SPEC.disp.ok` của `web/catalog.js` nhận thêm "số + lít (số + in.3 / in³ / cu in)"; trước đó ô bị chặn ở đây, chưa tới spec-norm. (2) `web/spec-norm.js` `litreIn3`: đọc số lít như ghi, CHỈ khi số inch khối đổi bằng `l_from_cuin` lệch ≤ 2 % (nguồn làm tròn mỗi số riêng: "19L (1150 in³)" = 18,84 L, "37.8 litre (2300 in.3)" = 37,69 L). Lệch hơn thì như trước ("ambiguous").
**Đổi trên main hôm nay: 8 bản ghi, 1 NCC (genlitec), chỉ THÊM dung tích, 0 đổi, 0 mất:**
- KTA38-G2 38 L (#98) · NTA855-G1A / G4 / G2A, NTAA855-G7 14 L (#107 / #309 / #501 / #456) · KTA19-G4 / G3A, KTAA19-G5 19 L (#289 / #438 / #383).
**Số đo:**
- Mọi đầu vào dung tích đi qua spec-norm (fromSupplier + gensetsOf + toàn bộ bản chuẩn): main 21.601 ↔ nhánh 21.617. 21.601 giống từng trường, 16 thêm (8 bảng genlitec, nhiều ngữ cảnh gọi), 0 đổi, 0 mất.
- spec-diff (tự chạy + CI): 84.838 bản ghi, khác 8 ("disp thêm" 8), 0 đảo vai, bảng chưa đọc y nguyên.
- Bản chuẩn động cơ: 7.022 doc giống, 1 doc đổi (NTAA855G7: genlitec thêm vào ids của số 14 L). Các model kia đã có genlitec trong ids (số 14 / 19 / 38 gộp làm tròn với 14 / 18,9 / 37,8).
- **Top 30 (do-gop, cloud, cùng bidhist 03:44Z):** 990 gói, 1.129 lượt, 0 lượt lỗi. Tệp kết quả main ↔ nhánh **giống từng byte**: 0 lượt đổi. Lý do: 8 số mới bằng số đông đã có (hoặc làm tròn của nó) nên dung tích dùng cho cách chọn máy không đổi.
- verify 0 lỗi. quality --check đạt. spec-norm test 266 / 266, `suppliers/dung-tich-in3.test.mjs` 3 / 3.
**Quét mọi ô dạng "lít (inch khối)"** (cn/ specTables + sources/*.md, `dung-tich-in3.tsv`, 92 ô khác nhau): ngoài 3 ô genlitec (8 bảng) thì không ô nào đổi. Lý do từng nhóm:
- fg-wilson (26 ô): giữ trống theo `litreRound` của LABEL_SPEC_SHEETS (soát #1606 A, 13/12), luật riêng, không đổi; 8 ô ghi hai lần thì cổng vẫn chặn.
- 6 tờ Cummins `cummins-engines` n1001–1004, n1006, n1007: chỉ có ở sources/, tới bộ đọc qua `makerSourceUses` của #1738 (đã merge d837ecf7). Regex riêng `SOURCE_ROW_OK.disp` chặn "(… in.3)" cho tới #1761 (C2). Với #1761: KTA50-G3 / G8 50,3 L, KTA38-G5 / G9 37,8 L, VTA28-G6 28 L vào số hãng; QSB7-G5 "6.69 litre (275 in.3)" không đọc (275 in³ = 4,51 L): câu C1.
- sunkings #214, agco-power #6: bảng không cho bản ghi ("7,5 l" có phẩy thập phân, cổng chặn).
- fdk-energy, engine-traits, cummins-inc, sinogen: chữ văn xuôi / PDF cả câu hoặc chỉ ở sources/, không là ô bảng của cn/.
**Câu chờ Khoa:** `cau-hoi/dung-tich-in3.md` C1 (ngoại lệ đọc 6,69 L cho QSB7-G5, đề xuất cho; chờ Khoa, chưa làm), không chặn. C2 đã làm ở #1761 theo điều phối.
**Thứ tự:** merge #1755 trước, rồi #1761 (base của #1761 tự chuyển sang main khi nhánh #1755 được xoá; không thì đổi base). Đổi catalog.js / spec-norm.js / spec-standard.mjs nên phải đăng lại bản chuẩn (dấu `readers`) sau merge. Bot Windows cần std-engine.mjs có noExt / extMaker (đã có từ #1738).
**Quy trình:** sửa tiêu đề test #1761 bằng sed (lệch PHIEN-CON "không sed"; nội dung đã soát, test 7 / 7).

---

## Chi tiết

### Luật
- Dạng ô (sau NFKC): `^<số> <l|lt|ltr(s)|litre(s)|liter(s)>[.] (<số> <in.3|in3|in 3|cu. in.|cu in|cubic inch(es)>)$`. Số không có phẩy (phẩy nghìn "3,069" / phẩy thập phân "7,5" không nhận).
- Kiểm cùng thể tích: |b × 0,016387064 − a| ≤ 0,02 × a. Không quy đổi số được đọc (số lít như nguồn ghi). Không ghi thêm trường (như luật nhãn "L (cu in)" của soát #1365 N2).
- Ô không khớp dạng hoặc lệch quá 2 % → đi tiếp đường cũ, kết quả y main (kiểm trên 21.601 đầu vào).
- Cổng catalog nhận cả ô lệch. Trên cn/ hôm nay không ô lệch nào tới cổng; nếu có thì spec-norm vẫn "ambiguous".

### Phép kiểm và nơi chạy
- CI (SHA 39da50a2): suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49458100966, web 49458100968, server 49458100971, spec-diff 49458100979.
- Tự chạy (script tạm ở scratchpad, không commit): gom đầu vào disp bằng bản spec-norm có ghi log trên main và trên nhánh, so kết quả spec-norm trên mọi đầu vào; quét ô cn/ + sources/; bản chuẩn trên toàn 438 NCC (main, nhánh, nhánh + #1738); do-gop top 30 main 22aa6075 ↔ nhánh 39da50a2.
- Bẫy mới ghi ở `web/CLAUDE.md` (mục "Dung tích lít (inch khối)").
