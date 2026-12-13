# Nghiệm thu: nạp tờ thông số tổ máy Winco (13/12/2026)

Nhánh `pdf/winco`, SHA cuối `73d3562f` (đã gộp main), PR nháp #1609, chưa merge. Danh sách model: `winco-model.tsv` cạnh tệp này.

- Đã nạp 68 / 70 tờ SP-…, nguồn n1013–1080 (URL PDF wincogen.com trong `danh-sach.tsv`, ngày truy cập 2026-12-13).
- Hai tờ không nạp: SP-300 W3000H/D và SP-284 W10000VE-03/B, trùng URL với n1002 và n1003 đang có; chữ hai bản giống hệt nhau.
- Không tờ nào không đọc được. `Catalog_Current.pdf` (48 trang) không nạp: catalogue, không phải tờ một tổ máy.
- Ra 104 tên tổ máy (DR 23, DE 4, RP 6, GRP 3, PSS 9, PTO 30, xách tay / công nghiệp nhỏ 29); 94 có công suất; 35 mã động cơ, 35 mã đầu phát.
- Mỗi tên tổ máy × mỗi dòng điện áp / pha là một bản ghi, giữ điện áp, pha, hệ số công suất, dòng điện, áp-tô-mát của đúng dòng đó.
- 10 tên để trống công suất, đều là máy khí in LP khác NG: PSS11B2W, PSS20B2W/D, PSS30F4, PSS45R4, PSS65F4, PSS100P4/A, PSS150, GRP215P4, GRP310P4, GRP460P4.
- "Derate 15% / 22% for 50Hz" (ba tờ GRP): máy vẫn 60 Hz, không tính công suất 50 Hz, dòng giữ nguyên văn, có ca test.
- 18 bảng winco cũ giữ nguyên từng byte.
- Không truy cập wincogen.com, không dùng trang đại lý, không commit PDF / ảnh.

Kiểm:

- CI trên `73d3562f` xanh: verify 0 lỗi; `quality --check` không chỉ số nào xấu đi; test suppliers 3.014 ca (3.012 đạt, 0 hỏng, 2 bỏ qua), spec-norm 251 / 251, web và server đạt.
- spec-diff với main: 0 đổi, 0 mất, 362 bản ghi thêm (đều của winco), tổ máy thuần thêm 6, đảo vai 0 → 0.
- `tab-to-may-so`: 0 lệch ở cả 10 mục, 48.238 dòng. Chạy trên `da20096a`, chưa chạy lại sau commit cuối (commit đó chỉ bỏ nhiên liệu ở bản ghi đầu phát).
- Top 30: CHỈ ĐO MỘT PHẦN, 11 / 992 gói (12 lượt) có ở cả hai bên; top 30 đổi 0 lượt, 2 lượt đổi ngoài top 30 (mục 5). Phép đủ 992 gói chưa chạy, để người soát chạy trên cloud.
- Giá trị: 9.625 lượt so với chữ PDF, 9.481 khớp tự động, 144 soát tay, không thấy số sai; so mắt 17 tờ với ảnh.

Câu cần Khoa quyết: xem mục 1.

## 1. Câu cần Khoa quyết

1. Máy khí ghi LP và NG hai công suất khác nhau. Danh mục chưa có trường loại khí nên 10 tên trên để trống công suất, tiêu hao máy khí cũng không đọc. Có thêm trường loại khí không?
2. Kích thước tờ ghi bằng inch (137" x 51" x 80"). Bộ chuẩn hoá chưa nhận inch cho kích thước nên đang để trong dòng gốc, chưa gắn trường. Có nhận inch không, và giữ inch hay đổi sang mm?
3. Tờ EC22000VE chỉ in tên -03/B và -03/C nhưng có ba dòng 3 pha. Tên -04/B, -17/B, -18/B lấy theo trang sản phẩm của hãng (cột model trong `danh-sach.tsv`), không in trên tờ. Giữ hay bỏ ba tên này?
4. Các số tờ tự mâu thuẫn ở mục 2 đang để trống. Có muốn hỏi lại hãng không?
5. Bảng winco cũ đang đọc sai từ trước: n1004, 1005, 1008, 1010, 1011 lấy tên tổ máy ("PPG28", "DE23", "DE4040", "DE50") làm mã động cơ; n103 lấy "19,000 Max". PR này không sửa. Có sửa không?
6. 29 máy xách tay / công nghiệp nhỏ (Honda GX, Vanguard, Kohler…) và DR600B4: tờ không in loại nhiên liệu nên để trống. Gợi ý cấu hình coi dòng không ghi nhiên liệu là diesel, nên máy động cơ Honda GX / Vanguard có thể lọt vào gói diesel 60 Hz hoặc gói không nêu tần số. Có muốn khai nhiên liệu cho các tên này bằng danh sách tường minh không?

## 2. Tờ tự mâu thuẫn

Số sai để trống, không sửa thay; dòng gốc vẫn lưu.

| Tờ | Tờ ghi | Xử lý |
|---|---|---|
| SP-211 DR20I4 | 120/240 3 pha: standby 20,000 W / KVA "2" (các dòng 3 pha khác ghi 25) | bỏ mức standby của dòng này |
| SP-209 RP50F4 | 3 pha: prime 53,438 W / 53.438 kVA, lớn hơn standby 47,500 W | bỏ prime hai dòng 3 pha |
| SP-209 RP50F4 | tiêu hao 100 % = 3.60, 80 % = 3.65 GAL/HR | bỏ tiêu hao |
| SP-302 RP130F4 | cột KVA ghi 110,000 / 137,000 (theo VA) | giữ kW, bỏ kVA |
| SP-302 RP130F4 | đường kính × hành trình "10 mm x 132 mm", dung tích 4.5 L | bỏ xi lanh, đường kính, dung tích |
| SP-302 RP130F4 | RATING "TIER IV FINAL", EPA ghi "TIER V FINAL" | không gắn khí thải |
| SP-310 DR300F4 | 125 x 140 mm, 6 xi lanh = 10,31 L, tờ ghi 8.7 L; DR250F4 cùng mã C87TE 1PV ghi 117 x 135 mm | bỏ cả ba |
| SP-341 DP7500HE | 88 x 64 mm = 0,39 L, tờ ghi 270CC | bỏ cả hai |
| SP-308 DP14000VE | 75.5 x 70 mm, 2 xi lanh = 0,63 L, tờ ghi 667CC | bỏ cả hai |
| SP-258 DR100F4 | prime 120/240 3 pha 94,500 W / 115 kVA (dòng 120/208 ghi 118) | giữ như tờ ghi (lệch dưới 4 %) |
| SP-296 DE4040F4 | 1 pha 37,000 W nhưng 166 A (tính ra 154 A) | bỏ dòng điện |
| SP-296 DE4040F4 | hai dòng OIL CAPACITY: 10 QT và 3.17 QT | bỏ cả hai |
| SP-327 RP25I4 | 120/240 3 pha prime 26.25 kVA nhưng 73 A (tính ra 63 A) | bỏ dòng điện |
| SP-287, 288, 296, 306, 209, 289 | lưu lượng khí nạp / khí xả 0.36, 0.41, 0.656 CFM | bỏ, nghi sai đơn vị ở tờ |
| SP-334 GRP460P4 | NG prime 390,000 W / 462.5 kVA (0,8 thì 487.5) | chưa đọc (LP khác NG) |
| SP-312, 187, 315 | cột KVA của PSS65, PSS150, PSS11 có ô ghi theo VA | chưa đọc (LP khác NG) |
| SP-300 và SP-101 | W3000H: 1.3 GAL/HR ở tờ này, 1.3 QT/HR ở tờ kia | hai tờ cũ, không đụng |
| SP-332 EC25000XE-18/A | tờ ghi 277/480, tên trang hãng ghi 346/480 | theo tờ |
| SP-260 | tên tệp DR600F4, tờ in DR600V4 | theo tờ |
| SP-271 | mục REQUIRED INPUT HP ghi 100PTOS-3, 105PTOS-4… trong tờ W145 / W150 / W165 | không đọc mục này |
| SP-326 EC25000VE | dòng "120/240 1-PH(1)" 22,000 W và ba dòng 3 pha không có tên in trên tờ | không gán cho máy nào |

## 3. Quy ước đọc

- W ÷ 1000 = kW. kVA chỉ giữ khi tờ in và khớp hệ số công suất của dòng trong 4 %.
- CONTINUOUS (PTO), RUNNING WATTS (xách tay) và bảng không ghi mức (PSS21, PSS40) ghi là `rated`, không là prime. STARTING WATTS không đọc.
- Tần số chỉ lấy từ dòng FREQUENCY; PTO và ba tờ xách tay cũ không ghi nên để trống.
- Đầu phát "VARIES" để trống model. PTO không có bản ghi động cơ.
- Ô động cơ chỉ ghi dung tích hoặc tên họ ("4.3L", "22L", "61", "VANGUARD 61") không thành mã động cơ.
- Hãng động cơ Briggs & Stratton / Vanguard, PSI, Ford, Origin, CRX không có trong danh sách hãng của danh mục nên để trống hãng.
- Chưa gắn trường, còn trong dòng gốc: kích thước inch, hiệu suất đầu phát, bồn dầu tuỳ chọn, "V-TWIN" / "SINGLE", tiêu hao 25 %, HP/kWm "860/642" của DR600B4, áp-tô-mát không ghi đơn vị (DR350F4, DR600B4).

## 4. So mắt ảnh render

17 tờ: SP-159, 203, 209, 211, 233, 239, 258, 271, 274, 298, 302, 312, 315, 326, 334, 336, G535. Mỗi tờ xem trang có bảng công suất hoặc trang động cơ (SP-258 và G535 xem cả hai trang đầu), không xem mọi trang của mọi tờ. Không thấy số nào khác chữ đã đọc.

## 5. Kiểm bổ sung sau khi mở PR

- CI lượt đầu (`da20096a`) đỏ một ca do PR: bất biến "một khoá đầu phát không vừa diesel vừa khí" của `fuel-p1-p2.test.mjs`. UCI224F1L (n1056), UCI274F (n1057), UCDI274K (n1058) có trên tờ diesel, và cũng có trên máy khí (winco n1040, n1060, rise-power n122). Sửa ở `73d3562f` bằng danh sách tường minh `WINCO_ALT_NO_FUEL`: bản ghi đầu phát của ba tờ đó không ghi nhiên liệu, bản ghi động cơ vẫn diesel. Không nới test; thêm một ca test.
- Top 30, đo một phần. Gốc là cây `b712e3fa`, nhánh là `f9f31483` cộng bản sửa trên (trước khi gộp main). Đã dừng theo yêu cầu điều phối. Hai lượt đổi:

| Gói | Đổi | Nguyên nhân |
|---|---|---|
| IB2200004914 | 2 dòng NEF67TE2PV (sr-genset, cgm-italia) rời danh sách ứng viên | code đọc HSMT ra trần dung tích 5,89 L; trước đó không nguồn nào ghi dung tích động cơ này, nay tờ DR175F4 ghi 6.7L nên bị loại |
| IB2200005800 | kachai-hangzhou 6ETAA118G21 + S4L1D-D: điểm 170 → 188 | tờ GRP310P4 thêm thông số đầu phát S4L1D-D (AVR, cách điện, IP, ổ đỡ, bước quấn, THD…), mỗi khoá cộng 3 điểm; +18 khớp 6 khoá, chưa liệt kê từng khoá |

Người soát nên để ý: cả hai kiểu đổi sẽ lặp lại ở các gói khác, vì tờ Winco là nguồn mới cho động cơ và đầu phát mà nhiều NCC khác cũng chào.

- `winco-model.tsv`: 104 tên, 128 dòng (mỗi bộ công suất một dòng). Nhiên liệu: 32 diesel, 12 khí, 60 để trống vì bộ đọc chưa gắn (30 PTO không có động cơ, 29 xách tay / công nghiệp nhỏ, DR600B4).
