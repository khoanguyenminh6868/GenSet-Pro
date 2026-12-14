# Keypower: 233 tờ cổng nhận chưa nạp + 53 tờ cổng loại — CHỈ THỐNG KÊ (14/12/2026)

**Kết luận:** đếm lại khớp brief: 968 trang máy có tờ, 861 đọc (55 trang không PDF), **808 cổng nhận, 575 đã nạp (n1001–1575, nhánh PR #1699 `b2c4c68c`), 233 nhận mà chưa nạp, 53 cổng loại** → 286 tờ, mỗi tờ một nhóm (`keypower-233.tsv`).
Phần lớn cứu được bằng soát mắt ô ĐỘNG CƠ: 207 / 233 tờ cổng nhận chỉ thiếu ô động cơ "không đủ phiếu" (chữ dễ lẫn 6/B/8, S/5, O/0), chưa ai soát.
Thử đọc 13 tờ có sẵn ảnh (26 ô, hai người đọc độc lập): **26 / 26 ô trùng**; 9 / 9 tờ nhóm (a) đọc ra đúng mã trang (7 tờ cần luật 0/O).
Ước cứu được ~95 % nhóm (a) (thử 9 / 9; #1644 nhóm chữ dễ lẫn 89 / 92, bỏ dấu câu 19 / 19). **Phải cắt thêm ảnh cho 225 / 234 tờ (a)** bằng workflow `sheets-power-crops`, không tốn API.
Không sửa mã, không nạp, không PR. Mô phỏng nạp chỉ chạy trong worktree tạm, không commit.

| nhóm | tờ | nhận / loại | ảnh có sẵn | ô genset bắt buộc bù | ô động cơ bắt buộc bù | tờ không thêm ô |
|---|--:|---|---|--:|--:|--:|
| (a) model / động cơ chưa soát, cứu được bằng ảnh | **234** | 207 / 27 | 9 (đã thử, 9 / 9 = trang); 225 phải cắt | 1.406 (1.240 + 166¹) | 111 (88 + 23¹) | 0 |
| (b) đã soát, chữ vẫn không rõ | 9 | 9 / 0 | 9 (đã soát #1644) | 44 | 2 | 0 |
| (c) tờ in động cơ KHÁC trang | 18 | 16 / 2 | 8 đã soát; 10 phải cắt | 112² | 6 | 4 (+ p551 trùng PDF p550) |
| (d) không ghi động cơ / không phải tờ tổ máy | 0 | – | – | – | – | – |
| (e) lý do khác | 25 | 1 / 24 | 5 | 238¹ ³ | 7 | 1 |
| tổng | 286 | 233 / 53 | | | | |
Ô bắt buộc = trường có `req` trong `spec-fields.json` (26 genset, 19 động cơ), đếm như `do-phu-to-may-1212`: so bản chuẩn (`standardOf`) trước ↔ sau khi nạp giả định; genset theo khoá model keypower (đã gồm trang web keypower), động cơ theo khoá động cơ chung MỌI NCC. Mỗi khoá đếm một lần.
¹ Tờ cổng loại: cổng không giữ ô nào → dùng ô OCR đã bỏ phiếu (chưa qua cổng) làm CẬN TRÊN. ² Phần lớn là cấu hình riêng `<model>@<động cơ>` mới (cả công suất, Hz).
³ 23 / 24 tờ (e) cổng loại là tờ ghi MODEL KHÁC trang: nạp theo model tờ là tạo model trang web không có → số ô ở đây không nên tính là bù.
Ô (a) bù nhiều nhất: điện áp / số pha / cos φ 232 model mỗi trường, tiêu hao 75 % 188, 50 % 180, khối lượng 146, bồn 137; động cơ: khởi động 21, công suất kWm 20, nạp khí 11.
Trùng model đã đủ thông số: (a) 0 tờ (mọi tờ thêm ≥ 3 ô; 14 tờ chỉ thêm điện áp / pha / cos φ); (c) 4 tờ thêm 0 ô (p13 p505 p506 chỉ thêm khoá động cơ có hậu tố; p395) + p551 cùng PDF với p550 đã nạp.
**Câu chờ Khoa** (`cau-hoi/keypower-233.md`): C1 cứu 27 tờ cổng loại oan cần sửa mã; C2 cấu hình riêng cho (c): 4 tờ đủ điều kiện, 4 tờ vướng luật 0/O; C3 p799 chỉ khác dấu chấm; C4 luật I / l cho 5 tờ (a); C5 23 tờ ghi model khác trang.
Việc đề xuất tiếp (một PR dữ liệu): cắt ảnh ô engine 207 tờ (a) cổng nhận → hai người đọc → `ocr-eye-keypower.json` → nạp; thêm p401 (đã soát, đạt luật hiện có).
Số liệu: SHA đã đọc — `ocr/keypower-run` `1ad67869…` (thư mục `ocr-data/keypower`, 19 tệp `_gate`), `dieu-phoi` lúc bắt đầu, main `6a4380cb`, PR #1699 `b2c4c68c` (575 tờ). Mọi phép đếm do tôi tự chạy (script tạm, không commit).

## Chi tiết

### Đếm lại
- `_gate-*.json` (19 lượt): `ids` 916 = 861 đọc + 55 không PDF; 861 = 808 nhận + 53 loại; không id ở hai lượt. 575 tờ nạp = `sources/keypower/1001–1575.md` của #1699 (`From:` → trang), cả 575 đều thuộc 808 nhận. 808 − 575 = **233**. Khớp brief.
- 233 theo lý do bộ nạp (`keypower-pr-du-lieu.tsv`): ô động cơ không đủ phiếu 212, "khác trang" chưa nạp 10, model không đọc được 5, chữ dễ lẫn 3, "9 nét chữ" 2 (P126TI-II), "không thấy vạch chia cột" 1 (p538).

### (a) 234 tờ
- 207 cổng nhận: ô động cơ không đủ phiếu (204; 8 tờ khác của lý do này có phiếu nhất quán khác trang → nhóm c) + p486 p1001 ("9 nét chữ", I hoa) + p538 (bộ đọc không thấy vạch cột; ô engine vẫn đọc được bằng ảnh). 138 / 204 có MỘT phiếu OCR trùng mã trang từng ký tự; số còn lại chỉ lệch ở chữ dễ lẫn.
- 27 cổng loại oan vì ô MODEL (OCR "KP-ME50P" cho KP-M650P, "KP-MS00P", "KP-P80OP", phiếu hoa / thường…): sheet in đúng model trang (thử 5 tờ có ảnh: p127 p231 p289 p455 p989 → 5 / 5 model + động cơ = trang). Bộ nạp hiện bỏ MỌI tờ cổng loại và soát mắt chỉ lấp ô cổng để trống → cần sửa mã (C1).
- Ô cần đọc có 0 / O: 163 tờ (luật 0/O 13/12 cho nhận khi hai người trùng + = trang). Có I / l: 5 tờ (p387 p483 p486 p765 p1001) — chưa có luật (C4).
- Ảnh: chỉ 9 tờ có sẵn (p267 p324 p350 p726 + 5 tờ cổng loại trên) — đều đã thử. 225 tờ phải cắt (`rows: model,engine`; tờ cổng loại cần cả model).

### Thử đọc 14/12 (13 tờ, 26 ô)
Người đọc 1 = phiên này; người đọc 2 = agent con, chỉ mở ảnh đã đổi tên ngẫu nhiên (o01–o26), không thấy giá trị trang / OCR. 26 / 26 chuỗi trùng; người 2 ghi KHONG_RO 14 ô chỉ vì 0/O cùng nét (đúng bẫy đã biết).
- (a) 9 tờ: p267 4TNV98T-GGE, p324 S6R2-PTAA-C, p350 4HT4.3-G22, p726 4TNV98T-GGE; p127 KP-V200P / TAD733GE, p231 KP-W900P / 12M26D902E200, p289 KP-M650P / 12V 1600 G20F, p455 KP-B600P / 6M33G660/5, p989 KPX-SN650P / DC16 072A 02-11 → **9 / 9 = trang từng ký tự**.
- (e) 4 tờ: p41 tờ in "KP-C450P" (trang KP-C450S), p403 "KP-125P" (trang KP-150P), p524 "KPX-C394P" (trang KPX-C494P), p679 "KPX-W475P" (trang KPX-W475S) → xác nhận tờ ghi model khác, không phải OCR sai. Động cơ 4 tờ = trang.

### (b) 9 tờ — đã soát #1644, không rõ
p309 p311 p312 p763 p1007 (ô model I / 1 hoặc nhoè), p375 (6KTAA25-G310: người 2 không rõ), p806 (KDI 2504TCR / không rõ; trang KDI1903TCR — có thể là (c)), p997 p998 (P086TI / không rõ). Bù nếu nạp: 44 ô genset, 2 ô động cơ.

### (c) 18 tờ in động cơ khác trang (luật Khoa 13/12: nạp cấu hình riêng `<model>@<động cơ>`; MÃ CHƯA CÓ)
| tờ | model | tờ ghi | trang ghi | công suất tờ = trang | soát | nạp riêng được? |
|---|---|---|---|---|---|---|
| p395 | KP-30P | 4DX21-45D | 4DW92-39D-HMS20W | có | 2 người trùng | được (khi có mã) |
| p410 | KP-450P | CA6DM3J-46DG33 (tên PDF cũng vậy) | CA6DM3-46DG33 | có | trùng | được |
| p489 | KP-H460P | P158LC | DP158LC | có | trùng | được |
| p496 | KP-H800P | DP222CB (tên PDF cũng vậy) | DP222CBS | standby có (prime tờ không nhận) | trùng | được |
| p280 | KP-M2750P | 20V 4000 G63 | 120V 4000 G63 | có | trùng, có 0 | KHÔNG theo luật 0/O (≠ trang); trang có vẻ in sai "120V" |
| p568 | KPX-P213P | 1206A-E70TAG1 (tên PDF cũng vậy) | 1206A-E70TTAG1 | có (233 ↔ 233.75) | trùng, có 0 | KHÔNG theo luật 0/O |
| p269 | KP-Y60P | 4TNV106-GGE | 4TNV106T-GGE | có | ảnh lượt 3 (một người) | cổng loại + 0 ≠ trang → không |
| p729 | KPX-Y67P | 4TNV106-GGE | 4TNV106T-GGE | có | ảnh lượt 3 | như p269 |
| p551 | KPX-C2844P | QSK78-G7 | QSK78-G11 | có | trùng | PDF trùng p550 đã nạp → không thêm gì |
| p799 | KPX-S750P | 6KTAA25-G321 | 6KTAA25-G32.1 | standby có | trùng | chỉ khác dấu chấm (C3) |
| p29 | KP-C438P | QSZ13-G2 (6 / 6 phiếu, như tờ p30) | 6ZTAA13-G4 (tên PDF cũng vậy) | có | CHƯA | cần ảnh; nếu đúng thì trùng cấu hình p30 |
| p124 | KP-V125P | TAD532GE (tên PDF cũng vậy) | TAD531GE | **KHÁC**: tờ 100/125 · 110/137.5, trang 80/100 · 88/110 | CHƯA | cần ảnh; tờ là máy khác cỡ |
| p719 | KPX-Y21P | 4TNV88-BGGE (tên PDF cũng vậy) | 4TNV88-GGE | có | CHƯA | cần ảnh |
| p724 | KPX-Y40P | 4TNV98-ZGGE (5 / 5 phiếu) | 4TNV98-GGE (tên PDF) | có | CHƯA | cần ảnh |
| p849 | KPX-D475P | BF8M1015C-LA G1B (không P) | BF8M1015CP-LA G1B | có | CHƯA | cần ảnh |
| p13 | KP-C65P | 4BTA3.9-G2(AC58) (hậu tố, ký tự lẫn) | 4BTA3.9-G2 | standby có | CHƯA | thêm 0 ô (chỉ khoá động cơ mới có hậu tố) |
| p505 / p506 | KPX-C105P / C125P | 6BT5.9-G2(AC86) / (AC96…) | 6BT5.9-G2 | có | CHƯA | thêm 0 ô |

### (e) 25 tờ
- p401: đã soát, hai người trùng "CA6DF2D - 14D", không 0/O, bằng trang khi bỏ dấu cách (`same` của bộ nạp) → nạp được NGAY theo luật hiện có, chỉ chưa ghi vào `ocr-eye-keypower.json`; nạp thêm 0 ô (KP-100P đã đủ các ô tờ có).
- 24 tờ cổng loại vì tờ ghi MODEL KHÁC trang (OCR đọc nhất quán; 4 tờ đã thử ảnh xác nhận): 10 tờ trang "…S" mà tờ "…P" (p41 p47 p50 p51 p59 p531 p679 p680 p681 p683; công suất tờ = trang standby), 13 tờ khác số (p80 p181 p223 p403 p440 p452 p497 p524 p779 p846 p1107 p1113 p1139; công suất tờ = trang), p178 (tờ KP-D70P 48/60 ≠ trang KP-D73P 58/72.5: máy khác).
  Ba tờ đã có trang riêng của model tờ được nạp (p41 ↔ p31 KP-C450P n1002, p403 ↔ p402 n1432, p1107 ↔ p1106 n1373). C5.

### Cách đo / tệp
- Mô phỏng: worktree tạm từ #1699; ocr-data chép riêng, đặt ô model / engine giả định (a, b: mã trang; c: mã tờ; e: model tờ), bộ nạp chép (`decide` bỏ qua), rồi `standardOf` trên mọi `cn/*.json`. Đây là SỐ ƯỚC nếu soát ảnh ra đúng như giả định, không phải dữ liệu.
- `keypower-233.tsv`: mỗi tờ một dòng (nhóm, nguồn, model / động cơ / công suất trang, công suất tờ, lý do bộ nạp, ghi chú, ảnh, soát trước, thử đọc, ô bù genset / động cơ, URL trang, URL PDF).
