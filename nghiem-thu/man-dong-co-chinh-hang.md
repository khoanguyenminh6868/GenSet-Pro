# man-dong-co-chinh-hang — Thông số động cơ: số hãng in đậm, số NCC gập

**Kết luận:** xong, PR nháp #1704 (`feat/man-dong-co-chinh-hang`, đầu nhánh 9ca41efb), chưa merge. Mục "Thông số động cơ" ở chi tiết Danh mục:
số tờ hãng của đúng mã in đậm + "số của hãng <NCC hãng>"; không có → "Không có thông tin chính thức từ hãng"; mọi số NCC (cả trùng số
hãng) + giá trị một nguồn trong khối gập sẵn "Số liệu từ Nhà Cung Cấp: N giá trị · M NCC". Động cơ không có số hãng: một câu đầu mục +
MỘT khối gập cho cả mục. Đầu phát, bộ điều khiển, "Thông số tổ máy dùng model này", tab Tổ máy: không đổi.

**Chính hãng:** dùng định nghĩa sẵn có — cờ `maker` của bản chuẩn (`isPartMaker`: NCC vai `engine_maker`, hãng model khớp NCC hoặc model
chưa rõ hãng; bảng "Datasheet:" NCC tổ máy đăng lại KHÔNG tính — repo đã có luật này nên không cần câu hỏi; `MAKER_EXCLUDE`). Bản chuẩn
mang cờ theo mục nhưng KHÔNG nói id nào là hãng, và nhóm đường cũ (catalog) không có cờ → thêm `makers` (id NCC hãng) + `makerKeys` vào doc
động cơ, API `?part=engine&makers=1`, `maker` trả cùng `sup=1`. Không có bản lưu danh mục nào đổi (catalog.js / worker không đổi; bản
chuẩn tải mỗi lần mở trang).

**Số đo (mọi động cơ, `suppliers/cn` main 77982116, bộ đếm `do.mjs` dùng chính hàm của `web/spec-std.js`):**
- 6.952 động cơ: 629 có số hãng đang hiện; 4 chỉ có "tờ hãng có ghi, màn chưa hiện số"; 6.319 không có số hãng (một câu + một khối gập).
- 33.063 dòng thông số: tách được 33.063 (0 dòng giữ cách cũ); mất 0 chữ đang hiện; số NCC từng giá trị trước = hãng + NCC sau: lệch 0.
- Theo trường (có số hãng / tờ hãng chưa hiện / không có): xi lanh 278 / 0 / 3.245; dung tích 295 / 0 / 3.183; đường kính × hành trình
  311 / 67 / 2.626; tốc độ 333 / 0 / 1.818; công suất 138 / 0 / 1.893; tỉ số nén 66 / 0 / 1.732; điều tốc 160 / 1 / 1.565; khí thải
  141 / 5 / 1.008; nạp khí 53 / 28 / 1.343; dầu 34 / 25 / 2.102; làm mát 12 / 41 / 1.182; nước làm mát 22 / 0 / 1.354; khởi động 33 / 0 /
  878; nhiệt độ khí xả 17 / 0 / 1.029; kiểu động cơ 1 / 19 / 1.042; hệ nhiên liệu 9 / 1 / 134; điện áp hệ thống 0 / 2 / 586; lưu lượng
  khí xả, áp suất ngược, khí nạp, công suất đề, gió làm mát, dòng sạc, làm mát khí nạp: 0 số hãng. Danh sách đủ: `man-dong-co-chinh-hang.tsv`.
- Doc bản chuẩn: 6.952 / 6.952 y main khi bỏ hai khoá mới; 636 doc đổi băm, +41.124 byte (13,06 MB). Egress trang: lượt makers ~69 KB;
  `ids` + `maker` cho nhóm xi lanh / 7 trường mới ~0,58 MB Vercel → trình duyệt mỗi lần mở màn Động cơ (Supabase → Vercel không đổi).
- Test: mới `web/test/dong-co-chinh-hang.spec.mjs` 8/8, `suppliers/dong-co-chinh-hang.test.mjs` 5/5; Node liên quan 443/443; Playwright
  cả bộ 430/435 — 5 ca tải tệp (file-transfer ×3, lam-ro:67, web3:62) lỗi y như vậy trên origin/main trong container (môi trường).
- Ảnh: `nghiem-thu/man-dong-co-chinh-hang/` (máy tính 1366 + điện thoại 375; đủ số hãng / một phần / không có), dữ liệu thử fake-shim.

**Điều tra đơn vị (chỉ báo, không đổi; cả hai đường theo điều phối 14/12/2026):** A = nguồn ghi rõ kWm / flywheel / mechanical,
B = nguồn ghi "kW" (ô hoặc nhãn cột công suất động cơ), C = không ghi đơn vị, H = HP / PS. Bản chuẩn (in "kWm" cho cả A, B): A 590 mục /
232 động cơ, B 5.545 / 1.872, C 76 / 62, H 250 / 134; đường cũ khi có bản chuẩn (43 động cơ): B 20, C 1, H 44; cả màn về đường cũ (in
chữ ô): A 640 / 242, B 4.486 / 1.716, C 977 / 494, H 49 / 45. Mục B bằng đúng kW điện của chính dòng tổ máy: 268 mục / 217 động cơ
(hãng 3, NCC 217). Danh sách: `man-dong-co-chinh-hang-kwm.tsv` (bản chuẩn, so kW tổ máy), `man-dong-co-chinh-hang-don-vi.tsv` (cả hai
đường, kèm mức + tốc độ). → C1 (mẫu ghi thống nhất).

**Bổ sung theo điều phối 14/12/2026 (đầu nhánh df197fa9):** cách hiện mới áp cho CẢ nhóm đường cũ lẫn bản chuẩn khi biết NCC hãng (đã
có từ 9ca41efb, `makerSplitOld`); khối gập hiện đủ mọi giá trị đường cũ, không cắt ở 8. Khi chưa biết NCC hãng (bản chuẩn lỗi / khác
dấu — cả màn đường cũ) thì không tách được (không có dữ liệu hãng), màn hiện như trước kèm câu "Chưa tách được…". Ảnh màn Khoa gửi
("1097 (cột Engine power/kw · 7 nhà cung cấp, 8 dòng)") là ca này hoặc model có ô khoảng chuỗi cũ trong bản chuẩn đã đăng.
CI `api` đỏ ở 9ca41efb (`requests.test.mjs` kind=specstd chưa biết `maker` đi cùng `sup=1`): đã sửa, api 239/239.

**Câu cần Khoa quyết** (`cau-hoi/man-dong-co-chinh-hang.md`, không câu nào chặn PR): C1 chữ "kWm" (đề xuất: in đơn vị như nguồn ghi);
C2 giữ "model chưa rõ hãng" là chính hãng (đề xuất giữ); C3 ô lọc theo số hãng (đề xuất PR riêng); C4 chuyển trường đường cũ sang bản
chuẩn để hiện số tờ hãng (đề xuất có); C5 tab Tổ máy cùng cách (đề xuất PR riêng); C6 MAKER_EXCLUDE ở đường cũ (đo 0 ca).

**Sau merge:** đăng lại bản chuẩn (đổi `spec-standard.mjs`, `web/spec-std.js` → dấu `readers`); tới lúc đó màn đi đường cũ cả màn.

---

## Chi tiết

### Cách làm
- Tách theo DỮ LIỆU, không theo chữ trên màn: `makerSplit` chia mục của một nhóm thành hai bộ `fields` (hãng = `ids` ∩ `makers` của mục
  có cờ; NCC = phần còn lại + mục không cờ + giá trị một nguồn), rồi gọi lại `groupOf` cho từng bộ — gộp làm tròn, điều kiện, bố trí đi
  theo đúng luật cũ. `groupOf(…, { part: true })` cho phép phần hãng chỉ có HP (Perkins ghi HP, NCC ghi kWm: 15 dòng trước sửa).
- Nhóm đường cũ: `makerSplitOld` theo id NCC của giá trị catalog. Không áp được MAKER_EXCLUDE theo nguồn (đo: 0 ca).
- Kiểm không mất: chữ đang hiện của nhóm (`catStdShown`: nhãn, cách nguồn ghi khi gộp, bố trí) phải nằm trong hai phần; không thì dòng
  đó hiện như cũ + câu "Chưa tách được" (0 dòng hôm nay).
- Chưa biết NCC hãng (bản chuẩn lỗi / khác dấu / lượt makers lỗi): mục hiện như cũ + một câu, không khối gập.
- "Tờ hãng có ghi mà màn chưa hiện số" (`makerKeys`): số tờ "Datasheet:" của NCC hãng (`makerSheetUses`) chỉ vào bản chuẩn, nhóm đường
  cũ không có; màn nói đúng điều đó thay vì "Không có thông tin chính thức". 46 ca ngược lại ở khí thải: giá trị catalog của NCC hãng
  ("Non-Road Emission Exempt" của weichai) không ra mục khí thải ở bản chuẩn — màn hiện giá trị catalog đó là số của hãng (đúng chữ nguồn).
- Nhóm bản chuẩn có cờ nhưng không có nhóm trên màn (vd. hệ nhiên liệu của model không có giá trị catalog): không có dòng, như trước.

### Ví dụ kWm
- eastern-lion n143 1003G: nhãn "Engine power (kW)" = 28, tổ máy cùng dòng standby 28 kW.
- bobig n125 1103A-33G: "Engine power/kw" 24 = prime 24 kW của tổ máy.
- pauway n1416 6ETAA11.8-G32: "主用功率 / 备用功率" 280 = standby 280 kW (mục chung hãng sdec + NCC).
- mamo n105 1103A-33G: "ENGINE RATED POWER (KW)" 31 (tổ máy 24 / 26): nhãn nói của động cơ, không bằng kW điện.
- ettes n143 10V1600G10F: "Max Power (kW/Hp)" 448 (tổ máy 360 / 400).

### Ghi chú quy trình
- Trong phiên có vài lần sửa tệp bằng heredoc / sed (vá `spec-standard.mjs` bằng python có kiểm chuỗi, thêm một test vào cuối
  `web/api/test/specstd.test.mjs`, đổi tên ảnh trong spec): trái PHIEN-CON ("Sửa mã bằng Edit / Write"); nội dung đã soát lại, test xanh.
