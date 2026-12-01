# dropspec-cyl: bỏ số xi lanh ghi sai ở dòng nguồn

**Tóm tắt (01/12/2026)**
- PR nháp **#1295** (nhánh `dropspec-cyl`, commit `3a77775a`, tạo từ `origin/dung-tich-285` đầu 3955d21e; **phụ thuộc #1293**, base `main`). Chưa merge, chưa `ready`.
- **Thêm 10 mục** `dropspec cyl` (khối cuối `ROW_EXCEPTIONS`, `web/catalog.js`), **để lại 6** (thiếu căn cứ). Ứng viên: 10 dòng N1z + yunding + victory ×2 mã + depco n2302; thực tế 16 dòng, victory đủ 6 dòng.
- Kiểm: `spec-diff git:origin/dung-tich-285 .` = 10 bản ghi đổi `{"cyl bỏ":10}`, 0 thêm / mất / đảo vai; `verify.mjs` 0 lỗi; `quality --check` đạt; `cand-*`, `geo-vote*`, `dung-tich-285` + test mới `suppliers/dropspec-cyl.test.mjs` (7 ca) đạt. CI: xem PR.
- Ảnh hưởng `candidates` (xi lanh là khoá `MAJ_KEYS`): 8 khoá đổi lá phiếu, chi tiết dưới. **Điều phối cần quyết có đo top 30 không** (đề xuất: có, nhưng chỉ cho gói đòi số xi lanh; 4 khoá hoà phiếu thành có số thắng).
- Sửa 1 dòng `suppliers/dung-tich-285.test.mjs` (khẳng định yunding cyl "9" của #1293 đổi thành bỏ). Sẽ xung đột nhẹ nếu #1293 sửa dòng đó (đầu nhánh đã khoá).
- Câu cần chủ dự án quyết: (1) 2 mục chỉ có căn cứ nội tại (genlitec) có giữ không; (2) 6 mục để lại, xem cuối bảng, nếu muốn bỏ thì chọn bỏ ô nào.
- Bẫy phát hiện: bảng nhãn depco ghi số xi lanh 2 lần trong cùng record (`| Cylinder | N | Cooling system | Water` và `...Water-cooling`); ngoại lệ khớp dòng `Water-cooling`.

## Bảng từng mục THÊM (10)

| # | NCC n | Model (tổ máy) | Dòng ghi → bỏ | Căn cứ |
|---|---|---|---|---|
| 1 | depco-power n2358 | BF8M1015CP-LA G1A (DPK-DDE-510) | 6 xi lanh | A: huatai n104, liangzi n113, world-power n103 ghi 8 cho đúng mã; depco n2331 cùng mã 8. Cùng record ghi Arrangement V8; 132×145×8 = 15.87 L = dung tích ghi |
| 2 | depco-power n2302 | CA6DF2D-16D (DPK-DFAW-130) | 4 xi lanh | A: waeta-fujian n112 cùng mã ghi 6 xi lanh / 6.55 L (110×115×6). Cùng record ghi Arrangement 6L |
| 3 | yunding-jiangsu n2008 | WP6D152E310 (YDW-132GF) | 9 xi lanh | A: hanyang n113 và fukangsi n2004 cùng mã ghi 6; 105×130×6 = 6.75 L = dung tích ghi |
| 4–9 | victory-generator n114 | WP4D100E200 (V64F, V75F, V88F), WP4D100E201 (V88F), WP4D118E200 (V100F), WP4D118E201 (V110F) | 6 xi lanh | A: WP4D100E200 ở 15 NCC khác ghi 4 (huipu, jianghao, yunding, kangwo...); WP4D100E201 và WP4D118E201 jianghao n109 ghi 4; WP4D118E200 haifeng n2010 ghi 4. Khối "6 / 105 / 120 / 6.25" chép chung cho WP4D/WP6D/WP10D... (đã ghi ở DISP_285_TABLES) |
| 10 | genlitec n145 | V1505-E2BG-CHN | 3 xi lanh | B (chỉ nội tại): 78×78.4×3 = 1.12 L nhưng dòng ghi 1.498 L = 78×78.4×4 khớp 4 chữ số. NCC khác chỉ ghi "V1505" / "V1505-E2BG" (4 xi lanh) — mã gần giống, KHÔNG dùng làm căn cứ |

Các số khác của dòng (đường kính × hành trình, dung tích, v.v.) giữ nguyên (test xác nhận). Victory: bore (105/120) không phải spec nên không đổi; dung tích 6.25 đã bỏ ở #1293.

## Để lại (6 dòng, KHÔNG thêm)

| NCC n | Model | Ghi | Lý do để lại |
|---|---|---|---|
| aosif n1058 | QSK38-G29 | 16 xi lanh, 159×159, 37.7 L (×12 = 37.9) | Không NCC khác ghi mã này; chính aosif n102 cũng ghi G29 là 16V (cùng NCC nhắc 2 lần) nên không chắc ô xi lanh sai; bỏ ở n1058 không đổi khoá vì n102 vẫn ghi 16. Nếu muốn bỏ: cần quyết kèm n102 |
| depco n2595 | S8000AM1.S550 | 3 xi lanh, 104×132, 4.5 L (×4 = 4.48) | Record ghi 3 xi lanh 4 lần (Arrangement 3L + Cylinder ×2): ô sai nhiều khả năng là hành trình / dung tích, không phải xi lanh |
| huipu n101 | HP425D, HP441D | 6 xi lanh, 135×150, 25.8 L (×12 = 25.77) | Không rõ ô sai là xi lanh hay dung tích (6 xi lanh = 12.88 L cùng bảng HP310D); cột dung tích của bảng này nhiều dòng lệch (HP61051ZLD, HPV…); chỉ một nguồn |
| kangwo n110 | S195M | 1 xi lanh, 95/115, 1.63 L (×2 = 1.63) | Cả bảng toàn 1 xi lanh; dung tích 1.63 chép chung cho S195M / S1100M / S1110M (hành trình 115 chung): cột dung tích là ô sai |
| mingbang n125 | TAG732GE | 4 xi lanh, 105×127, 3.3 L (×3 = 3.3) | Bảng n125 là bảng chép từ máy nhỏ (Khoa 20/11 đã bỏ xi lanh + dung tích 7 dòng Volvo TAD13/16); không NCC khác / tờ hãng trong repo ghi xi lanh TAG732GE; 3 xi lanh không có thật. Nếu muốn, bỏ cả xi lanh + dung tích như 7 dòng kia (cần Khoa duyệt) |

(5 mục, 6 dòng: huipu 2 dòng.)

## Ảnh hưởng `candidates` (so `build()` trước / sau, cột `uses` theo khoá, đủ mọi khoá)
Chỉ 8 khoá trong 6.314 đổi (phiếu xi lanh của `uses`):

| Khoá | Trước | Sau | Hệ quả |
|---|---|---|---|
| WP4D100E200 | 4:13, 4L:5, 6:3 | 4:13, 4L:5 | số đông 4 giữ, bỏ phiếu 6 |
| BF8M1015CPLAG1A | 8:6, 8L:1, 8V:3, 6:1 | không 6 | số đông 8 giữ |
| WP6D152E310 | 6:2, 9:1 | 6:2 | số đông 6 giữ |
| WP4D100E201 | 4:1, 6:1 | 4:1 | hoà → có số 4 |
| WP4D118E201 | 4:1, 6:1 | 4:1 | hoà → có số 4 |
| WP4D118E200 | 4L:1, 6:1 | 4L:1 | hoà → có số 4 |
| CA6DF2D16D | 4:1, "6 L":1 | "6 L":1 | hoà → có số 6 |
| V1505E2BGCHN | 3:1 | (không có) | **mất hẳn số xi lanh** (một nguồn) |

Gói đòi số xi lanh chính xác / tối thiểu với 5 khoá trên (4 khoá hoà + khoá mất) mới đổi lượt; dung tích, bore không đổi. Chưa đo top 30 (đúng brief).

## Thiếu / lưu ý
- Số khoá, số phiếu lấy từ `uses[].specs` của `build()` (giá trị chữ, chưa qua `majorityOf` của config-bot): đủ để khoanh khoá bị ảnh hưởng, không phải đo xếp hạng.
- Test lần chạy toàn bộ `suppliers/*.test.mjs` chạy nền ở phiên này: xem trạng thái PR / CI.
