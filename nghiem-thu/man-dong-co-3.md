# man-dong-co-3 — màn Động cơ theo số của hãng (Khoa duyệt 14/12/2026) + gộp #1709 / #1710 sau #1704

**Kết luận:** Bước 1 XONG: #1709 đầu **19297c7c** (gộp main 4ba7e1f1), #1710 đầu **c8e0e318** (gộp #1709); CI hai SHA xanh (web, suppliers,
server). Bước 2 XONG (chờ CI): PR nháp **#1721** `feat/man-dong-co-3` (chồng #1710), đầu **4acb7ccb**. Không merge. Thứ tự merge: #1709 → #1710 → #1721.
**Bước 1 — đo main 4ba7e1f1 ↔ #1710 c8e0e318 (6.952 động cơ, 33.114 nhóm, cùng cách tách của màn):** số hãng đổi ngoài đơn vị **0**;
114 nhóm chỉ đổi chữ đơn vị (kWm → kW); 12 nhóm đường cũ → bản chuẩn (cùng số); nhóm không tách được 0 / 0; nhóm có số hãng 1.838 = 1.838;
189 dòng "tờ hãng chưa hiện" = 189. "Số mất" 12 nhóm, đều đã giải thích (#1709): rpm / Hz chuyển sang điều kiện (Y4100… "75/3000" → 75 HP @ 3000 rpm;
"1500 RPM (50Hz) / 1800 RPM (60Hz)" → "1500 / 1800 rpm"), 961500 / 8901500 → 96 / 890 (ngoại lệ C4 #1709). Gộp có 3 xung đột (`powerOf`,
`groupOf`, test lượt tải) + `index.html` (lượt `more` ↔ lượt `makers`): giữ cả hai. 3 kỳ vọng test #1704 đổi theo luật đơn vị (#1710): "103 kWm" → "103 kW",
"80 kWm" → "80 kW"; 1 kỳ vọng HP trơn (#1709: phần chỉ có HP nay ra số cả khi không `part`). Danh sách: `man-dong-co-3-buoc1-main-1710.tsv`.
**Bước 2 — đo trên dữ liệu thật (6.952 động cơ, 614 doc có NCC hãng):**
- Ô lọc theo số hãng: **122 động cơ** đổi khoá (tỉ số nén 11, tốc độ 10, khí thải 39, điều tốc 42, nạp khí 17, làm mát 7, khởi động 6);
  Perkins 2506D-E15TAG2 tỉ số nén 17 → **16**. Bộ đo riêng `node suppliers/loc-dong-co-so.mjs` (thêm phần số hãng viết riêng): **0 lệch**. `man-dong-co-3-loc-truoc-sau.tsv`.
- 189 dòng "Tờ của hãng có ghi…" → **189 / 189** hiện số của tờ (bore 67, làm mát 41, nạp khí 28, dầu 25, kiểu động cơ 19, khí thải 5, điện áp 2,
  điều tốc 1, phun nhiên liệu 1). `man-dong-co-3-to-hang.tsv` (từng dòng + số của tờ).
- Tab Tổ máy phần động cơ: 6.952 doc — **mục mất 0**, đếm dòng lệch 0, không tách được 0; 614 có số hãng (2.292 mục hãng), 6.338 một câu + một khối gập.
- Chốt soát #1704: makers rỗng / lỗi → "Chưa tách được…" (Danh mục) / `MK_NOSPLIT` (Tổ máy), không có câu "Không có thông tin chính thức" (test).
- Đơn vị công suất: như nguồn ghi (#1710), không quy đổi, không ghi chú nghi ngờ.
- Egress: doc động cơ API giữ `ids` + `maker` → tổng 6,41 → 8,39 MB (+1,98 MB); mở một chi tiết trung vị 513 → 571 byte, p95 2,96 → 4,31 KB.
  Kho máy đổi khoá `sync-v3`: **mỗi máy đồng bộ lại ~20 MB một lần**. `?makers=1` thêm `sheet` (4 trường, chỉ mục có cờ).
**Test:** mới Node 7/7 (`suppliers/man-dong-co-3.test.mjs`), Playwright 4/4 (`web/test/man-dong-co-3.spec.mjs`); tự chạy API 239/239, Node liên quan
xanh, Playwright spec-std / dong-co / man-dong-co / loc-dong-co / to-may / tab-to-may / chi-tiet-dong-co 129/129 + 43/43. CI #1721 trên 4acb7ccb: web, api, server, suppliers xanh.
**Ảnh (dữ liệu thật: 438 NCC + 6.952 doc standardOf qua fake-shim, tỉ lệ 2):** `man-dong-co-3/` — lọc tỉ số nén 16, chi tiết 2506D-E15TAG2,
tờ hãng 1103A-33G, tab Tổ máy AJ33 (AJ Power, Perkins 1103A-33G), mỗi ảnh máy tính 1366 + điện thoại 375.
**Câu hỏi:** `cau-hoi/man-dong-co-3.md` (C1–C3, không câu nào chặn).

---

## Chi tiết

### Ô lọc (việc 1)
- `GenbidLocDongCo.withMakers(k, catGroups(e), ids, { keys, sheet })` sau `withStd` ở `catLkOf`; memo theo `ids` (object chung `CAT_MK_EMPTY` cho
  model không có NCC hãng). Worker vẫn dựng `e.lk` cũ (makers chỉ có trên trang, tới sau).
- Nhóm bản chuẩn: makerSplit → groupOf phần hãng; khoá = MỌI số hãng (như chi tiết in đậm hết), kể cả `nums` (ô hai tốc độ), `members`.
- Bố trí: chỉ đổi khi phần hãng ghi bố trí (lần đo đầu làm 88 động cơ mất bố trí vì hãng chỉ ghi số xi lanh → sửa: không có số hãng thì như cũ).
- Đường cũ: giá trị catalog có NCC hãng; không có mà `makerKeys` có khoá → `sheet` (điều tốc, làm mát, khởi động, nạp khí). Khí thải tờ hãng
  (5 dòng) KHÔNG vào ô lọc (khí thải bản chuẩn là `{scale, level}`, ô lọc đọc chữ bằng spec-norm) → C2.
- "Ô lọc công suất" của Danh mục lọc theo công suất TỔ MÁY của các dòng nguồn (`u.power`), không có khái niệm số hãng → không đổi (C1).

### Tờ hãng (việc 2)
- Không thêm nhóm GROUPS mới (không đổi số của mọi động cơ khác): chỉ dòng `CAT_MK_HIDDEN` đổi thành số của tờ (`.mkval.mksheet`), chữ như tab Tổ máy (`partItem`).
- Doc tải khi mở chi tiết (một yêu cầu, cùng bộ nhớ `gsPartStd` / kho máy của tab Tổ máy); dấu kiểm riêng NCC của doc.

### Tab Tổ máy (việc 3)
- NCC hãng = lượt `?makers=1` (tải một lần khi rê / mở dòng có động cơ, ~70 KB; dùng lại nếu màn Thông số đã tải).
- Mục hãng không in "N NCC ghi" (thay bằng "số của hãng <tên>"); mục NCC trùng số hãng vẫn có trong khối gập (như màn Thông số).

### Ghi chú quy trình
- Một lần dùng `sed -i` sửa một dòng của `suppliers/loc-dong-co-so.mjs` (PHIEN-CON cấm sed): dòng đã kiểm lại đúng, nằm trong commit 4acb7ccb.
- Script đo ở scratchpad (không commit): `shot.mjs` + `cmp.mjs` (bước 1), `lk.mjs`, `tm.mjs`, `egress.mjs`, `realseed.mjs` + spec tạm chụp ảnh dữ liệu thật.
