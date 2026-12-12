# Soát độc lập 5 PR cào lại 15 NCC (12/12/2026, phiên con soát; không sửa PR, không merge, không cào web)

**#1511 ĐẠT** (d56fdf7e; giao e4bf4e85, SHA mới chỉ là gộp main vào nhánh, tệp test không đổi) · **#1500 KHÔNG ĐẠT** (e8984094) · **#1504 KHÔNG ĐẠT** (9c96468a) · **#1503 KHÔNG ĐẠT** (a3b0c83e) · **#1506 KHÔNG ĐẠT** (65f45861)
Kỹ thuật cả 5 đều xanh (CI từng PR xanh; verify 0 lỗi; spec-diff gate 0 → 0; tab-to-may-so 0 lệch; 2.802 test qua trên chuỗi gộp trên main 3bcb7a25). KHÔNG ĐẠT vì **quyết định Khoa 12/12 chưa áp** và có 1 lỗi gộp thật.

**Lỗi CHẶN** (chi tiết trong `.tsv`, cột `muc` = CHẶN):
1. #1500 koten: chuỗi gộp trên main mới nhất cba3c857 (đã có #1524) → **2 test hỏng** (`bo-doc-4-ncc.test.mjs` "koten n108 …" và "koten: bảng tổ máy đã tách …", TypeError vì `specTables.find(n === 108)` rỗng): #1500 bỏ n108 khỏi cn/koten, #1524 thêm test đọc thẳng n108. Trước #1524 không lỗi.
2. Quyết định Khoa 12/12 CHƯA ÁP trong cả 4 PR dữ liệu (PR giữ đúng như báo cáo cũ, SHA không đổi): #1500 koten n106 (KW50D5 / KW50D6 còn, nhận bản mới); #1504 elitech n162 (còn D722, phải D1105); #1506 powerzoo n169 (còn Y10P5 = 3TNV76-GGE, Y13P5 còn; phải 3TNV82A-GGE / bỏ Y13P5); #1503 acepow n112 APN-25 (còn JE493ZDB-04, phải bỏ). Trong `cao-lai-15-ncc-lech.tsv` đúng 8 dòng thuộc nhóm này (koten 2, elitech 1, powerzoo 2, acepow 1, camda 2); camda giữ cũ đúng quyết định.
3. Khi gộp: `suppliers/quality-baseline.json` xung đột ở #1503 (sau #1504) và #1506 (sau #1503); các tệp khác gộp sạch. Sau gộp `quality --check` hỏng 3 chỉ số (fuel75 thiếu đơn vị 10,2 %, tank thiếu enclosure 64,1 %, bore 57 model mâu thuẫn) → phải `--write-baseline` lại sau mỗi lần merge, không gộp tay.

**Đã áp đúng:** koten 19 trang bảng gộp, camda (482 bản ghi y nguyên), powerpack (126), pingchang (328) giữ bản cũ; AOKE-H55 (n162, n203) / ZCDL-H55 (n171) bỏ riêng dung tích, có test; ettes n105 nhận bản mới (8 tổ máy đổi + 6 bỏ, đúng báo cáo).
**Mất so với main:** 0 model mất. 7.287 bản ghi cũ → 6.797 y nguyên + 467 elitech y nguyên nhưng đổi n (n1001 → n203) + 16 ettes n105 (web đổi) + 1 acepow n127 (YTO của máy khác, bị lọc) + 6 bản ghi ở trang trùng URL bị bỏ (koten n108 / n145, yongcai n134; giá trị còn nguyên ở n107 / n142 / n132). Lệch số: không có số nào đổi ngoài ettes n105 và acepow n127. "Mất 1.279" của spec-diff chỉ là đánh số lại bảng.
**Lỗi NÊN SỬA (không chặn):** (a) elitech n1001 → n203 trái luật giữ n theo URL, 1001.md thành tệp mồ côi; thêm 3 URL có hai n (elitech n3001 + n174, powerzoo n2002 + n398, genlitec n2002 + n552); (b) 22 trang danh sách elitech + yongcai n133 (trang riêng YCM12YD) biến mất dù luật báo cáo là "giữ bản cũ", 0 model mất; (c) 50 / 60 Hz lẫn ở 6 bản ghi (genlitec n433 / 465 / 481 / 493 / 504, acepow n250): bộ đọc lấy Hz của tiêu đề, trái dòng "Frequency:" của chính bảng; (d) acepow n181 / n231: động cơ 6 xi lanh CA6DF2-17D / 19D, CA6DL2-30, CA6DM2J-39D mang 3,86 L, 102×118, nén 17, tiêu hao 7 L/h, kích thước "2480x9300x1400" (bảng mẫu 4 xi lanh của trang): tạo xung đột mới giữa NCC; (e) 147 dòng mới tự mâu thuẫn hình học (zhengchi 73, aoke 69, genlitec 5) chưa nằm trong danh sách dropspec (spec-value-check sai 59 → 214 trên chuỗi); (f) 113 bản ghi cũ đổi khoá dòng (chữ dòng bảng dọc ngắn đi do lọc khối Related); rowok trên web đang rỗng nên không mất quyết định nào.
**Top 30** (đo lại trên main 3bcb7a25, bidhist 1.630 doc, 943 gói / 1.083 lượt, cùng bidhist cho mọi lượt): đổi tập #1500 8 · #1504 362 · #1503 818 · #1506 789 · cả chuỗi 917 / 1.083. 881 lượt có dòng NCC của PR (máy mới / số mới) vào danh sách ứng viên, 585 có dòng của PR xuống hạng do điểm đổi, 95 có dòng của PR đổi khoá; dòng NCC khác chỉ bị đẩy / nhích theo. Không có căn cứ ở dữ liệu của PR: 5 lượt cgm-italia 12M26G2D0/S (−24 điểm, #1504) + 6 lượt dòng caterpillar / cat-tianjin / taihai / uleengen vào ra danh sách ứng viên (#1503, #1506); đều ≤ 1 dòng, không đổi nhiều top.
**Gộp thử chuỗi** #1511 → #1500 → #1504 → #1503 → #1506: lên main 3bcb7a25 (trước #1519): chỉ xung đột `quality-baseline.json`; lên main cba3c857 (đã có #1519, #1520, #1523, #1524, #1497): vẫn chỉ baseline + 2 test koten ở mục 1. #1519 / #1523 / #1524 đã merge (16:21 / 16:37 / 16:49) và không đụng chữ với 5 PR (merge-tree sạch từng cặp); đụng nghĩa duy nhất là #1524 ↔ #1500.

**Câu cần Khoa quyết (đề xuất):**
1. koten n108 / n145 (trang trùng URL): bỏ hẳn và sửa 2 test sang n107, hay giữ n108 trong cn? Đề xuất: bỏ, sửa test (bản mới đã ở n107, số y nguyên).
2. Sau #1524, 19 trang koten và camda đọc được bằng bộ đọc mới: lấy bản mới luôn (việc riêng, đo lại Hz) hay giữ cũ như 12/12? Đề xuất: lấy bản mới ở PR sau, không chặn chuỗi này.
3. Hz của 6 trang tự mâu thuẫn (genlitec ×5, acepow n250): theo dòng "Frequency:" của bảng, hay ghi "cần xác nhận"? Đề xuất: theo dòng bảng.
4. acepow n181 / n231 (CA6 mang số 4 xi lanh): dropspec tường minh (disp, bore, compr, fuel, dims) từng dòng? Đề xuất: có (5 dòng); 147 dòng hình học zhengchi / aoke: để chỉ báo, không dropspec hàng loạt (bình chọn đã bỏ dòng tự mâu thuẫn).
5. elitech n1001: giữ n1001 (đề xuất), hay chấp nhận n203?

---
## Chi tiết

### Phạm vi và cách soát
- SHA đã soát (lấy lại lúc cuối): #1511 d56fdf7e, #1500 e8984094, #1504 9c96468a, #1503 a3b0c83e, #1506 65f45861; CI từng PR (suppliers, server, web, spec-diff) xanh.
- Nguồn so: main 3bcb7a25 (rồi cba3c857 cho phần gộp). Script ở scratchpad, không commit. Bản ghi: `fromSupplier` của `catalog.js`, so MỌI bản ghi (7.287 cũ → 13.321 mới của 15 NCC), ghép theo NCC + n + vai + model, rồi so công suất, Hz, hãng, đầu phát, mọi thông số. Số của 7.287 bản ghi cũ khớp báo cáo cũ.
- Bảng cn: so từng trang theo n và theo URL (cn/*.json `sources`), không dùng specs/ (specs/ lệch cn theo bẫy đã ghi).
- Bản ghi MỚI (6.521): quét tự động: kVA / kW 1,0–1,6, prime ≤ standby, tốc độ ↔ Hz, công suất động cơ ≥ 0,9 × kW tổ máy, `spec-value-check` (cũ ↔ mới), xung đột hằng số động cơ (`quality --json`). Không soát tay từng giá trị mới (6.521 bản ghi); các lỗi tìm được liệt kê ở `.tsv`.

### Mất / đổi so với main (kết quả)
| NCC | PR | bản ghi cũ | y nguyên | đổi số | mất / đổi n | ghi chú |
|---|---|--:|--:|--:|--:|---|
| koten-power | 1500 | 566 | 562 | 0 | 4 | n108 / n145 bị bỏ, giá trị còn ở n107 / n142 |
| powerpack | 1500 | 126 | 126 | 0 | 0 | |
| zhengchi-power | 1504 | 617 | 617 | 0 | 0 | |
| elitech-power | 1504 | 492 | 25 | 0 | 467 | n1001 → n203, nội dung y nguyên |
| ettes-power | 1504 | 463 | 447 | 8 tổ máy | 6 tổ máy | n105 (web đổi) |
| eastern-lion-fuan | 1504 | 2.176 | 2.176 | 0 | 0 | |
| pingchang-yangzhou | 1504 | 328 | 328 | 0 | 0 | |
| acepow-fuan | 1503 | 918 | 917 | 1 (makes YTO → ∅, n127) | 0 | n112 APN-25 còn |
| bobig-power | 1503 | 429 | 429 | 0 | 0 | |
| aoke-yangzhou | 1503 | 175 | 175 | 0 | 0 | |
| camda-generator | 1503 | 482 | 482 | 0 | 0 | |
| powerzoo | 1506 | 104 | 104 | 0 | 0 | n169 giữ cũ |
| yongcai-elecmama | 1506 | 212 | 210 | 0 | 2 | n134 trùng n132 |
| genlitec | 1506 | 142 | 142 | 0 | 0 | |
| jiuan-power | 1506 | 57 | 57 | 0 | 0 | |
- Mất vì web đổi: ettes n105 (EC-180N5 / 280N5 / 450N5 và N6; các tổ máy này vẫn có ở n113 / n176); đổi vì web: 8 tổ máy ettes (mã động cơ, engPower 350 → 343, 570 → 560, đối chiếu từng dòng nguồn n105 mới). Mất vì bộ đọc: không có. Mất vì lượt cào thiếu: 22 trang danh sách elitech (23 bảng, 0 bản ghi), yongcai n133 (trang riêng 12 kW Yangdong, không bản ghi ở main) và n109 (đổi URL).
- Nguồn trỏ đúng trang: n của 100 % URL chung giữ nguyên trừ elitech n1001 → n203 và 3 URL có hai n; verify 0 lỗi; tệp nguồn thiếu: 0; tệp mồ côi mới: 1 (elitech 1001.md).
- Tần số / đơn vị / tổ máy: không số cũ nào bị đổi cột hay đơn vị. Lỗi ở số MỚI: xem `.tsv` (nhóm "50 / 60 Hz lẫn", "số sai hình học", "spec-value-check").

### catalog.js (#1504, #1503, #1506)
Chỉ đổi đúng các dòng nêu tên: #1504 thêm dropspec zhengchi n171 ZCDL-H55 và đổi MODEL_MAKES 4105ZLD elitech (n126 → n10614, dòng 90); #1503 thêm dropspec aoke n162 và n203; #1506 đổi số dòng của 16 mục MODEL_MAKES yongcai (n102). Không đổi code đọc. spec-diff chuỗi gộp chỉ đổi bản ghi ở 11 NCC trong danh sách; NCC ngoài danh sách 0 bản ghi đổi. Top 30: dòng của NCC ngoài danh sách chỉ đổi điểm khi mã động cơ trùng bản ghi mới của PR (phiếu hằng số).

### #1511
Bỏ qua mục MODEL_MAKES khi khoá đã có đúng một hãng, đúng hãng đó, từ nguồn NCC. Hãng khác hoặc nhiều hãng vẫn báo lỗi. Ghi nhận: sau khi các NCC cào lại có hãng, một mục danh sách cũ trở thành thừa mà test không báo nữa; đề nghị dọn danh sách ở việc riêng.

### Chuỗi gộp (lệnh đã chạy)
- main 3bcb7a25 + #1511 + #1500 + #1504: gộp sạch. + #1503: xung đột `quality-baseline.json`; giữ bản của #1504 cho qua. + #1506: lại xung đột baseline. verify 0 lỗi; `node --test suppliers/*.test.mjs` 2.804 test, 2.802 qua, 0 hỏng, 2 bỏ qua (442 giây); tab-to-may-so 0 lệch (5 mục); spec-diff `--gate` đạt: bản ghi 66.128 → 72.162, đảo vai 0 → 0, 19 đổi (ettes 18 + acepow 1); quality `--check` hỏng 2 chỉ số cho tới khi `--write-baseline`.
- main cba3c857 + chuỗi: verify 0 lỗi; tab-to-may-so 0 lệch; spec-diff gate đạt (66.149 → 72.231; koten +58 bản ghi mới do #1524 đọc bảng gộp); 2.830 test, 2.826 qua, **2 hỏng** (mục 1), 2 bỏ qua; quality hỏng 3 chỉ số. Sau khi sinh lại baseline thì `--check` qua (đổi 69 dòng).
- #1523 và #1524 gộp vào từng PR và vào chuỗi bằng `git merge-tree`: sạch, 0 tệp xung đột.

### Tệp
- `soat-cao-lai-15-ncc.tsv`: 99 dòng, mỗi dòng một chỗ lệch / lỗi / quyết định (cột pr, muc, nhom, ncc, n, model_hoac_trang, chi_tiet, nguyen_nhan, de_xuat).
- `soat-cao-lai-15-ncc-top30.tsv`: 1.083 lượt × 5 lần đo (#1500, #1504, #1503, #1506, gộp), lượt không giải thích được ở cột cuối.
