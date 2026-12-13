# PDF đợt 4b — tờ PDF chữ của NCC nhỏ, phần tiếp PR 1 (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Kết luận: 2 PR nháp, CI `suppliers` / `spec-diff` / `server` xanh. `web` đỏ ở một test có sẵn trên main (`to-may-bdk.spec.mjs:121`, jiuan-power DSE6120 MKII; chạy lại tại chỗ trên main e858acd2 cũng đỏ). Đã ghi bình luận ở hai PR, KHÔNG phải lỗi của PR.
- **#1648** `pdf-dot-4/pr2` SHA **ba1de647**: biao-xiamen 43 tờ (model mới UC… / UW80; 42 tờ chữ giống hệt nạp một) · genlitec 248 tờ (231 khớp web, 13 cấu hình riêng, 4 model mới; 73 bảng tờ cũ giữ nguyên, 22 bảng cũ / 11 URL đọc lại) · younes-bros 53 tờ (model mới).
- **#1650** `pdf-dot-4/pr3` SHA **09ffe4f0**: genesal-energy 13 tờ (model mới GEN…) · plus-power 79 tờ (model mới; 7 tờ chữ giống hệt nạp một).
- Kiểm mỗi PR: so chữ từng ô 0 thiếu (biao 1.244 · genlitec 10.579 · younes 582 · genesal 213 · plus 1.759 giá trị) · nhãn / ô / công suất / tần số / mã 0 sai (1.072 · 8.666 · 488 · 163 · 1.029 mục) · spec-diff khác 0 (theo nội dung: mất 0; genlitec đổi 22 = 11 URL đọc lại) · verify 0 lỗi · quality --check qua · tab-to-may-so 0 lệch · test suppliers PR2 3.178 đạt / 0 lỗi (sau sửa 1 test), PR3 3.174 đạt / 0 lỗi.
- Top 30 (do-gop, gốc main 28c4501e → nhánh, tuần tự, cùng bidhist): PR2 đổi 210 / 1.129 lượt (32 chỉ đổi thứ tự), 614 dòng ở 169 gói; PR3 đổi 530 / 1.129 lượt (95 chỉ đổi thứ tự), 1.926 dòng ở 375 gói. Mọi dòng đổi có nguyên nhân là bản ghi mới của NCC trong PR (vào / ra / xô ranh top 30), 0 dòng không giải thích (`pdf-dot-4b-top30-pr2.tsv`, `-pr3.tsv`).
- Ô mâu thuẫn mọi nguồn khác bỏ bằng `drop` tường minh: genlitec 12 tờ (11 ô nén, NTA855-G1B dung tích + nén + nòng), plus-power 21 ô dung tích. Số một nguồn giữ + liệt kê: 225 (`.tsv` loại `mot-nguon`).
- Shanhua: nhánh tải `pdf-dot-4/tai-shanhua` (50 link host shanhuachina.cn, 17 đã có chữ → 33 tải mới; bỏ mọi link ngoài site), đẩy lúc 16:01 UTC, một máy, dừng ngay ở 401 / 403 / 429 / không-phải-PDF. Kết quả: xem `trang-thai/pdf-dot-4b.md`.
- CHƯA làm (bàn giao `pdf-dot-4b-ban-giao.md`): repower-gas / jichai-huanneng (máy khí, mỗi tờ một bố cục), deman / aj / kingway / rehlko (catalog-text), bộ đọc shanhua, việc thêm gfe 67 model (điều phối giao 13/12, chờ #1646 gộp main).

**Câu cần Khoa quyết (kèm đề xuất)**
1. maverick (7 PDF) và powerco (13 tờ series) đã có bảng "Tìm NCC" n2001+ từ CÙNG URL (chỉ công suất / đầu phát). Đề xuất: thay bảng 2001+ bằng bảng tờ đầy đủ đọc lại (cùng URL, giữ một bảng), PR riêng.
2. genesal in tên "GEN110F" / "GEN110FC" mà web ghi "GEN110F-A": đang nạp làm model mới (không gộp mã gần giống). Đề xuất: giữ như vậy; nếu muốn gộp vào GEN110F-A thì cần ngoại lệ tường minh từng model.
3. genesal "STP power" (định nghĩa trên tờ: PRP + 10 % quá tải 1 h / 12 h) — đang KHÔNG đọc làm standby (web hiện đọc "PRP/STP" làm standby). Đề xuất: giữ không đọc ở tờ; xem lại cách web đọc STP.
4. younes "YBLP 83 – LP443G3": tên tổ máy lấy phần trước "–" ("YBLP 83", có dấu cách), phần sau phải trùng "TYPE" động cơ. Đề xuất: giữ.

## 1. Từng NCC
| NCC | PR | tờ chữ | nạp | không nạp (lý do) |
|---|---|---|---|---|
| biao-xiamen | #1648 | 85 | 43 | 42 chữ giống hệt tờ đã nạp; 8 tờ ảnh (đợt OCR) |
| genlitec | #1648 | 422 | 248 | 174 không phải tờ GP/GS: bảng series "DIESEL GENERATOR SET" (~71), Cat® (20), ATS GTS (13), tháp đèn GLT (37), FG Wilson (4), máy xách tay…; 8 tờ hai trang ghi hai mã động cơ / đầu phát khác nhau (6CTAA8.3-G2 ↔ 6CTA8.3-G2, 4Z3.2-G12 ↔ G21, KTA50-G3 thiếu hãng, SC13E500D2, 4Z3.0-G11/G21 ↔ 4Z23, 2806A-E18TAG2, 1104A-44TG1 + S224G64 ↔ S224G864); GSC1250S5 (dòng Model ghi GSC1205S5); GSC900S5-I (đầu tờ thiếu -I ở bản D) |
| younes-bros | #1648 | 111 | 53 | YBLP 16 (2 tờ khác chữ: 16KVA / Deif), YBC 500K (2 tờ 50 / 60 Hz cùng tên); 3 tờ không đọc công suất ("550." dấu chấm thừa…); 55 tài liệu khác (chào giá CAT CG260 khí, tháp đèn, tờ hãng Cummins / Lister Petter, "Specification Sheet" cũ) |
| genesal-energy | #1650 | 19 | 13 | GEN700S (2 link chữ giống hệt): mã "DC16 093A (02-54)" có ngoặc, không đọc; 4 chứng chỉ ISO |
| plus-power | #1650 | 202 | 79 | 7 chữ giống hệt; 116 bảng series (catalog) |
| maverick | — | 8 | 0 | câu hỏi 1 |
| powerco | — | 104 | 0 | câu hỏi 1; tờ TAL / ECP / S…L…D là tờ hãng đầu phát |

## 2. Bộ đọc (web/catalog.js, chèn khác chỗ #1646 để gộp không xung đột)
- `biaoU`: "| Fujian Biao Group Co.，Ltd | UKKMS®", "| Model | UC24", "| Prime Power | 24KW / 30KVA"; mục "Diesel Engine" / "Generator"; nhãn có "：" (UW80); đơn vị trong nhãn ("Displacement-L", "Bore(mm)/Stroke(mm)") → `unitCell`. UW80 "Form: V-Type" ↔ "Number of cylinder: 4L": không đọc số xi lanh.
- `genlitecG`: đầu tờ "GPC150S5 | GPC150D5" (tên đầu = bản cách âm = tên web, giữ hậu tố -I / -II / -SP), động cơ + đầu phát phải trùng hai trang ("| MODEL: CUMMINS 6BTAA5.9-G12 | MODEL: GENLITEC S274G120"), nhiên liệu 100 / 75 / 50 % (L/H), khối lượng hai bản, nhãn ghi một lần. `shape speed` "1500RPM".
- `younesYB`: nhãn "|  | BRAND" + giá trị "| : | …" dòng kế; ô bị cắt (dòng kế không phải nhãn) không đọc; `shape disp` "4.3 Liter".
- `genesalG`: "S POWER" + "GEN110F" + "GEN110FC"; chỉ dòng tiếng Anh; phẩy thập phân giữ nguyên; chỉ PRP.
- `plusPP`: hai cột đan dòng, thứ tự "| Model: |" (tổ máy, động cơ; đầu phát, BĐK) kiểm trên đủ 86 tờ; kVA đầu tờ = Prime.
- Bộ lọc có sẵn tự bỏ thêm: 9 tờ genlitec hình học xi lanh lệch dung tích > ngưỡng (vd. 4 × 85 × 110 ↔ 2.3 L), 49 BĐK không nhận ra model ("UK7000", "SMARTGEN HGM420N", "DEEPSEA DSDE6120 MKII").

## 3. Sửa ngoài bộ đọc
- `sameTextPick` của #1645 chép GIỐNG HỆT vào cả hai PR (hunk giống hệt → gộp không xung đột).
- Test `trung-ma-30-11` (PR2): giả định genlitec không ghi số nén 1104C-44TAG2; tờ mới ghi 18.2 / 18.23:1 (khớp 6 NCC khác) → assertion chỉ còn kiểm số 18.3 của n1016 đã bỏ.

## 4. Top 30
Gốc main 28c4501e (cùng gốc hai nhánh), bidhist lưu một lần ngoài repo, tuần tự gốc → PR2 → PR3. Nguyên nhân (`topcmp2.mjs`, đếm theo dòng):
- PR2: động cơ + đầu phát bản ghi mới vào 48 / ra 165; động cơ bản ghi mới vào 135 / ra 38; ranh top 30 vào 121 / ra 105; dòng NCC mới vào 1 / ra 2. Nhóm lớn: genlitec GSC (SDEC 4Z…/6…) ~140 dòng, biao UC (GP737…) 28, younes 8; còn lại là dòng NCC khác bị đẩy ra / vào ranh.
- PR3: động cơ + đầu phát mới vào 524 / ra 24; đầu phát mới vào 175 / ra 15; động cơ mới vào 48 / ra 325; ranh vào 205 / ra 599; dòng mới vào 12. plus-power 438 dòng; dòng NCC khác đổi do bị đẩy ra ranh (uleengen 309, acepow 159, jet 156, bobig 149, yongcai 138, longkai 122…). Đợt này đổi nhiều vì plus-power thêm 79 máy nhỏ (13–500 kVA, FAWDE / Isuzu / Yunnei / Ricardo / SIDA / Lovol) đúng dải nhiều gói thầu.

## 5. Chi tiết
`pdf-dot-4b.tsv`: tờ nạp theo loại (nap-web / nap-moi / nap-cau-hinh-rieng), không nạp (chữ giống hệt, nhiều tờ, không đọc được), số một nguồn, ô bỏ genlitec. Ô bỏ plus-power: mục `drop` của `plusPP` (21 dòng, kèm số nguồn khác).
