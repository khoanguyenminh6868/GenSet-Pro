# Soát độc lập lần 2: 4 PR cào lại NCC (12/12/2026, phiên con soát; không sửa PR, không merge, không cào web)

**#1500 ĐẠT** (46ef67de14c007acc1f90bb013db493a9f8913c0) · **#1506 ĐẠT** (0084a498b02af4086f4bd12ec8a8588f62289b6f)
**#1504 ĐẠT CÓ ĐIỀU KIỆN** (00fcfc160b322430eeccf03e58a1ef84c4f2ce22): mã sạch, nhưng elitech n162 CHƯA áp quyết định Khoa 12/12 (giữ D722); chỉ merge khi Khoa chọn (A) giữ.
**#1503 KHÔNG ĐẠT** (0db9836a01bd6bb3dfbcb725e2f7c02a88b3a243): acepow 5 dòng CA6 (quyết định "Khoa 13/12") chưa áp; n112 APN-25 đã áp đúng.
SHA đầu nhánh lấy lúc soát = đúng SHA trong `trang-thai/cao-lai-15-ncc-2.md`; CI cả 4 PR xanh (suppliers, server, web, spec-diff).

**Chuỗi gộp #1500 → #1504 → #1503 → #1506 lên main a4559cb9 (đã có #1529, #1534, #1540):**
- Xung đột: DUY NHẤT `suppliers/quality-baseline.json`, ở bước #1503 (sau #1504) và #1506 (sau #1503). #1500 → #1504 sạch; mọi tệp khác sạch.
- Trên cây gộp cuối (baseline lấy tạm một bên): verify 0 lỗi (440 bản ghi); test `node --test suppliers/*.test.mjs` 2.877 test, 2.875 qua, 0 hỏng, 2 bỏ qua (2 test koten của #1524 giờ QUA, vì #1500 giữ n108); tab-to-may-so 0 lệch (8 nhóm); spec-diff `--gate` main → chuỗi: bản ghi 66.149 → 72.224, đảo vai 0 → 0, gate thoát 0 (ghi chú: 23 đổi, 11 NCC); quality `--check` hỏng 3 chỉ số (fuel75 thiếu đơn vị, tank thiếu enclosure, bore 57 model mâu thuẫn) cho tới khi sinh lại baseline; sau `--write-baseline` thì `--check` qua (baseline đổi 69 dòng thêm / 68 dòng bớt).
- Cách gỡ đúng (mỗi lần merge một PR): merge main vào nhánh PR, gặp xung đột `quality-baseline.json` thì KHÔNG gộp tay: `git checkout --ours suppliers/quality-baseline.json` (hoặc theirs, bản nào cũng được), rồi `node suppliers/quality.mjs --write-baseline` trên cây ĐÃ gộp, `--check` phải qua, commit, push, chờ CI, squash. Phải làm sau MỖI PR (baseline sinh theo dữ liệu hiện có), không làm một lần cho cả chuỗi. #1500 và #1504 không cần bước này nếu merge theo thứ tự (#1500 không sửa baseline).

## (a) 8 mục: đã sửa thật chưa
8 dòng nhóm "quyết định Khoa 12/12" ở `cao-lai-15-ncc-lech.tsv` (koten 2, elitech 1, powerzoo 2, acepow 1, camda 2). Bằng chứng: so từng bản ghi main 58c24056 ↔ đầu nhánh (script ngoài git, cùng khoá NCC + n + vai + model + tổ máy).
| Mục | Kết quả | Bằng chứng |
|---|---|---|
| koten n106 KW50D5 / KW50D6 | **ĐÃ SỬA** | `106.md` có `| Model | KW45D5 | KW50D6`, `Prime 36kW/45kVA`, `Standby 40kW/50kVA` (KW45D5), 40/50 và 44/55 (KW50D6). Bản ghi n106: KW45D5 p45/36 s50/40 50 Hz, fuel 5,3 / 7,9 / 10,8 = đúng ô; KW50D5 (p50/40) hết; KW50D6 giữ, thêm tiêu hao 6,7 / 9,1 / 13,1 (đúng ô). Test `cao-lai-ban-moi-koten.test.mjs` thêm. |
| elitech n162 D722 → D1105 | **CHƯA ÁP (có chủ ý)** | `720e2a46` hoàn lại `6f69ca0b`: `162.md`, `cn`, `specs` của n162 y hệt main (diff rỗng), xoá test `cao-lai-ban-moi-elitech`. Còn chờ Khoa, xem (f). |
| powerzoo n169 Y10P5 / Y13P5 | **ĐÃ SỬA** | `169.md` dòng 115: `Y10P5 … 3TNV82A-GGE`; bản ghi Y10P5 giờ động cơ 3TNV82A-GGE (p10/8 s11/8.8); Y13P5 (3TNV88-GGE) không còn ở n169 (chỉ còn ở `600.md`, mục khác). Test `cao-lai-ban-moi-powerzoo.test.mjs`. |
| acepow n112 APN-25 JE493ZDB-04 | **ĐÃ SỬA** | `cn/acepow-fuan.json` n112 bỏ 7 dòng trích `Engine Model: JE493ZDB-04 / JE493DB-15 / Alternator / Frequency…` (đều nằm sau tiêu đề "Other Products" của `112.md`, dòng 156–165). Bản ghi `engine JE493ZDB-04 APN-25` mất, không bản ghi nào khác của acepow đổi ngoài n127 YTO (đã nhận ở lần 1). Test thêm. |
| camda 2 mục (giữ cũ) | **ĐÚNG** | 482 bản ghi y nguyên so với main (camda "same", 0 đổi / 0 mất). |
Còn lại sau sửa: **elitech n162 chưa áp; acepow CA6 (mục mới ở (b)) chưa áp.**

## (b) acepow 5 dòng CA6 (#1503): CHƯA LÀM
Đầu nhánh 0db9836a: `web/catalog.js` của #1503 chỉ thêm dropspec AOKE-H55 (n162, n203); KHÔNG có dropspec / test cho acepow n181 / n231; `cn/acepow-fuan.json` không đổi chữ ở hai trang này so với trước sửa. Cây gộp vẫn ra 6 bản ghi CA6 mang số bảng mẫu 4 xi lanh (xem `fromSupplier`):
- n181: CA6DF2-17D (APX-125), CA6DF2-19D (APX-150); n231: CA6DF2-17D, CA6DF2-19D, CA6DL2-30 (APX-250), CA6DM2J-39D (APX-313); mọi dòng: disp=3,86, bore=102*118, compr=17,0:1, fuel=7 (≤7), dims `2480x9300x1400` (n181 / n231 APX-125/150) hoặc 2700x1120x1380 / 3150x1000x1500.
- Tôi KHÔNG tìm thấy quyết định "Khoa 13/12" ở repo / nhánh dieu-phoi (grep `13/12/2026` chỉ ra tệp khác, không phải acepow); và đếm được 6 bản ghi (4 mã máy APX) chứ không phải "5 dòng". Cần điều phối nói rõ: bỏ trống TRƯỜNG nào (công suất ở `Rated Power(kW)` 110 / 132 / 220 / 275 của bảng, hay dung tích / bore / nén / tiêu hao / kích thước như đề xuất lần 1) và dòng nào là 5. Chưa rõ nên **không đoán**; khi có, mỗi dòng một `dropspec` tường minh `{supplierId, n, model, line, act:"dropspec", keys, khoa, why}` + test, chỉ n181 / n231, không đụng dòng khác.

## (c) Sửa lần này có gây lỗi mới không
So bản ghi trước ↔ sau sửa, ghép NCC + n + vai + model + tổ máy, so MỌI bản ghi 7 NCC chịu sửa (koten, elitech, powerzoo, acepow) từ main 58c24056:
- Chỉ 6 commit sửa (`ba79fc69`, `51d459c0`, `6f69ca0b`, `720e2a46`, `e0853346`, `49c692b4`), mỗi cái 4–5 tệp (cn, sources, specs, test). KHÔNG đổi `web/catalog.js` hay bộ đọc.
- koten: n107 / n108 y nguyên main (n108 thêm lại 108.md; hai test bo-doc-4-ncc qua). Mất so với main: 9 bản ghi, mọi giá trị còn nguyên ở chỗ khác: n109 (KW45D5 → n106 cùng số; KW50D6 → n106, thêm tiêu hao), n145 → n142 (KS20D5 / KS20D6: giá trị y nguyên), duy nhất KW50D5 50 Hz p50/40 mất (đúng quyết định). 1 đổi: n106 KW50D6 thêm 3 ô tiêu hao (từ bảng mới).
- elitech: n162 y main. Mất 467 bản ghi ở n1001 (đều có ở n203, giá trị y nguyên): CHƯA SỬA lỗi "NÊN SỬA" lần 1 (giữ n theo URL) vì ngoài 8 mục.
- powerzoo: Y10P5 đổi động cơ, Y13P5 mất ở n169, yongcai n134 (2 bản ghi trùng n132, giữ như lần 1). **Mới thấy**: bảng web ghi `Y12P5 … 33TNV88-GGE` (dòng 116) thay cho `Y13P5 … 3TNV88-GGE`; bản ghi Y12P5 mang khoá động cơ `33TNV88-GGE` (nghi lỗi gõ của web; không ai chào mã này). Không sửa theo luật "không đoán"; ghi để Khoa biết.
- acepow: mất đúng 1 bản ghi (JE493ZDB-04); `112.md` chỉ đổi dòng `Accessed: 2026-11-13 → 2026-12-12`, thân tệp y nguyên. Tức tệp nguồn là bản cũ ghi lại ngày mới, không phải chữ cào mới (nghi vấn, xem câu 3).
- Test cả chuỗi 2.877 qua; không lỗi mới.

## (d) Mất model / số lấy đúng ô nguồn
- Mất model web còn: **0**. 4 bản ghi koten mất (KW50D5 và 3 bản trùng n109 / n145) hợp quyết định hoặc còn ở n106 / n142; powerzoo Y13P5 web bỏ; acepow JE493ZDB-04 là của máy khác.
- Số lấy đúng ô: kiểm tay koten KW45D5 / KW50D6 (6 ô công suất, 6 ô tiêu hao) khớp `106.md`; powerzoo Y10P5 8/10 · 8,8/11 khớp dòng 115; acepow bản ghi còn lại không đổi.
- Chú ý nguồn tự mâu thuẫn: `106.md` dòng 97–98 (đoạn mô tả) ghi "Prime Power 40KW / 50KVA" cho cả 50 Hz và 60 Hz, bảng ghi KW45D5 = 36 kW / 45 kVA prime. Bản ghi theo bảng, đúng luật.

## (e) Chuỗi gộp: xem phần đầu. Kết quả đo ở trên (2.875 qua / 0 hỏng).

## (f) elitech n162 giữ bản cũ: có hợp lý không
Kết luận: hợp lý tạm thời, KHÔNG đẹp lâu dài. Chốt thật: test `buoc-3-to-doc.test.mjs:74` đòi mỗi mã của `V_SECOND_ENGINE` là khoá động cơ của NCC KHÁC; mục `{kubota-japan, "D1703 D722 V2203 V3300"}` (`web/catalog.js:5025`) dựa vào elitech n162 là nguồn duy nhất khác có D722. Mã D722 xuất hiện ở 6 bản ghi kubota-japan (GL-9000, J108, J310, J110, J313, GL-11000) + 1 elitech (EPS8KBA-3S). Nhận D1105 mà bỏ D722 khỏi mục (B) thì nhiều khả năng 6 bản ghi kubota-japan mất đọc động cơ (suy từ cách `V_SECOND_ENGINE` làm việc, chưa chạy thử), tức mất dữ liệu có thật vì một test an toàn.
- (A) Giữ cũ: không mất bản ghi nào, nhưng catalog còn ghi EPS8KBA-3S = D722 trong khi web nay ghi D1105: đây là số cũ có chủ ý, đã nêu trong trạng thái, chỉ một mục.
- (C) Sửa test nhận mã mà bảng kubota-japan tự chứng (có `| Model | - | D722` ở nhiều bảng của chính hãng): giữ cả kubota-japan lẫn nhận D1105. Đây là đổi luật an toàn của test nên cần Khoa duyệt tường minh.
Đề xuất của tôi: (A) giờ, vì tác giả làm đúng luật "danh sách tường minh mất chỗ bám thì không tự quyết", rồi (C) ở việc riêng nếu Khoa muốn bản web mới của elitech n162.

## Lỗi (mức, tệp:dòng, ca tái hiện)
1. **CHẶN #1503**: acepow n181 / n231 CA6 chưa dropspec (xem (b)). `web/catalog.js` của #1503 chỉ có dropspec AOKE-H55; tái hiện: `node` nạp `web/catalog.js`, `C.fromSupplier(acepow-fuan.json)`, lọc n181 / n231 model `^CA6`: 6 bản ghi disp=3.86.
2. **ĐIỀU KIỆN #1504**: elitech n162 giữ D722 (xem (f)); câu Khoa dưới.
3. NÊN SỬA #1503 `suppliers/sources/acepow-fuan/112.md:2`: chỉ đổi ngày `Accessed`, thân tệp không đổi; nếu lượt cào mới thật sự cho cùng chữ thì ổn, nếu không thì ngày sai. Kiểm: so `thu-cao/15ncc-g3` với `112.md`.
4. NÊN SỬA #1506 `suppliers/sources/powerzoo/169.md:116`: `33TNV88-GGE` (Y12P5), nghi gõ sai của web; bản ghi mới khoá `33TNV88-GGE`.
5. Lỗi NÊN SỬA lần 1 còn nguyên (ngoài 8 mục, tác giả không sửa): elitech n1001 → n203 (467 bản ghi, tệp mồ côi `1001.md`), URL có hai n (elitech 3001 + 174, powerzoo 2002 + 398, genlitec 2002 + 552), Hz lẫn 6 bản ghi (genlitec ×5, acepow n250), 147 dòng hình học mới tự mâu thuẫn, 22 trang danh sách elitech + yongcai n133 biến mất.

## Câu cần Khoa quyết (đề xuất)
1. elitech n162: (A) giữ D722 / (B) bỏ D722 khỏi mục kubota-japan (mất 6 bản ghi) / (C) test nhận mã tự chứng. Đề xuất: (A) ngay, (C) việc riêng.
2. acepow CA6 "5 dòng": trường nào bỏ trống, dòng nào là 5 (tôi đếm 6 bản ghi / 4 mã APX ở n181, n231)? Quyết định "Khoa 13/12" không có ở repo; xin điều phối chép nguyên văn vào brief.
3. acepow n112: ngày `Accessed` mới trên thân cũ có chấp nhận không (câu 3 lỗi)?
4. powerzoo Y12P5 / `33TNV88-GGE`: giữ như web (đề xuất) hay đánh dấu "cần xác nhận"?

---
## Lần 3 (12/12/2026, soát chỉ commit mới sau lần 2; theo tin điều phối chuyển quyết định Khoa 13/12 ~00:25 "ok")

**#1500 ĐẠT** 2784e0151e03886b5c3a47be697ef17fa4d7549c · **#1504 ĐẠT** c80c391e6fc171d79fdf74a840055410a3b21933 · **#1503 ĐẠT** 9006df3ed167aa5b0e5e6cf126e9cefd267e69df · **#1506 ĐẠT** 69654a791e1c94c00eecce2a99e40396af3713f4

Mỗi PR một commit mới, đều đúng phạm vi:
- **#1500** `2784e015`: bỏ hẳn koten n108 / n145, n107 lấy bản mới; test bo-doc-4-ncc đổi sang n107 (không nới: vẫn kiểm tần số từng cột, tiêu hao, thêm assert "không còn n108"). So bản ghi main ee8285e3 ↔ đầu nhánh: giá trị n108 (KW20D5 / KW25D6) và n145 (KS20D5 / KS20D6) còn NGUYÊN ở n107 / n142; KW45D5 / KW50D6 ở n106 đúng ô; chỉ mất KW50D5 p50/40 (quyết định 12/12). Hai test koten của #1524 qua.
- **#1504** `c80c391e`: elitech n162 nhận D1105 (bản ghi `EPS8KBA-3S` D1105, p8, đúng bản mới); giữ n1001, `203.md` bỏ (hết tệp mồ côi / đổi n: 467 bản ghi giờ y nguyên, 0 mất ngoài ettes n105 như cũ). Test `cao-lai-ban-moi-elitech`. Ca tường minh ở `buoc-3-to-doc.test.mjs` (3 dòng): chỉ bỏ qua khi `kubota-japan` + mã `D722` + không NCC nào khác chào (`every(y === kubota-japan)`); mã khác và NCC khác vẫn bị kiểm. **6 bản ghi kubota-japan D722 (GL-9000, J108, J310, J110, J313, GL-11000) y nguyên so với main** (0 mất, 0 đổi).
- **#1503** `9006df3e`: 6 dropspec `{disp, compr, bore}` cho CA6 n181 (APX-125, APX-150) và n231 (APX-125, 150, 250, 313), mỗi mục có `khoa: "Khoa 13/12/2026"`, line riêng, genset riêng; không đụng dòng khác. Đo thật: 6 bản ghi CA6 hết dung tích / tỉ số nén / bore; công suất (p125/100 … p313/250), tiêu hao 7 / ≤7, kích thước giữ; cột 4DX23-65D (APX-100, 4 xi lanh) giữ 3.86 / 17.0:1 / 102*118. n250 API-60: tần số 50 theo dòng bảng (`setfreq`, chỉ khi đọc ra đúng 60). Test `acepow-ca6-tan-so.test.mjs` (4 test, kiểm cả nguồn).
- **#1506** `69654a79`: 5 `setfreq` genlitec n433 / 465 / 481 / 493 / 504, khoá theo dòng `Frequency: …Hz` của bảng, chỉ đổi khi bản ghi đọc ra tần số `from`; test kiểm nguồn (tên trang ↔ dòng Frequency / Speed) + bản ghi. `setfreq` là nhánh mới của `applyException` (3 dòng mã, cùng ở #1503 và #1506: **hai PR cùng thêm cùng một khối `setfreq`, git gộp sạch, không trùng lặp** vì hai bản y hệt).

**Lưu ý nhỏ (không chặn):** CA6 còn `dims 2480x9300x1400` (n181 / n231 APX-125 / 150): "9300" gần chắc gõ sai (máy cùng cỡ 2480×930×1400), Khoa nói giữ số khác nên đúng ý, nhưng đáng một câu hỏi riêng sau. Powerzoo Y12P5 `33TNV88-GGE` và acepow n112 `Accessed` mới trên thân cũ (câu 3, 4 ở trên) chưa có trả lời.

**Chuỗi gộp #1500 → #1504 → #1503 → #1506 lên main ee8285e3** (đã có #1536, #1541, #1542, #1545):
- Xung đột: vẫn DUY NHẤT `suppliers/quality-baseline.json`, ở #1503 và #1506; #1500 → #1504 sạch. Cách gỡ như phần đầu (checkout --ours, rồi `quality.mjs --write-baseline` sau MỖI merge, `--check` qua, commit).
- Trên cây gộp cuối: test 2.898, 2.896 qua, 0 hỏng, 2 bỏ qua; verify 0 lỗi (440 bản ghi); tab-to-may-so 0 lệch cả 9 nhóm; spec-diff `--gate` main → chuỗi thoát 0, đảo vai 0 → 0 (bản ghi 66.154 → 72.229); quality `--check` hỏng 4 chỉ số (fuel75 thiếu đơn vị 10,2 %, tank thiếu enclosure 64,1 %, engPower thiếu speed 61,7 %, bore 54 model mâu thuẫn) cho tới khi `--write-baseline`; sau đó qua.
- CI từng PR ở SHA lần 2 xanh; chưa kiểm CI ở SHA lần 3 (đẩy sau lần soát; xem trạng thái PR trước khi merge).

**Không còn câu chặn.** Còn mở: câu 3 (acepow n112 ngày Accessed), câu 4 (powerzoo Y12P5), lỗi "nên sửa" lần 1 ngoài phạm vi (URL hai số n của elitech 3001 + 174, powerzoo 2002 + 398, genlitec 2002 + 552; 147 dòng hình học mới tự mâu thuẫn).
