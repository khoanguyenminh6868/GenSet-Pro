# loc-dong-co-cs — ô lọc công suất động cơ + khí thải tờ hãng + hàng ô lọc không mất chữ (Khoa duyệt 15/12/2026)

**Kết luận:** XONG, PR nháp **#1741** `feat/loc-dong-co-cs` (nền main 646093a0, có #1721 / #1725), đầu **786b61e8165fe9deb1a034e32830acbc9e81ebac**;
CI trên SHA này XANH: web, khong-cat-chu (12 ca không mất chữ), suppliers (3.526 + 254, quality không xấu đi), api, server (Supabase Preview bỏ qua). Không merge, ngừng đẩy.
**1. Ô "Công suất động cơ" (kWm / HP):** số của hãng khi có (luật tách withMakers của #1721), không thì số NCC ghi cho ĐỘNG CƠ (nhóm `power` bản chuẩn /
`engPower` đường cũ); KHÔNG kVA / kW của tổ máy. Đơn vị như nguồn (kW, kWm → "kW"; HP, bhp → "HP"; PS), số hiển thị không đổi; khác đơn vị so bằng
`kw_from_hp` / `kw_from_ps` của web/conversions.js. Lựa chọn "chưa có số (N)" + câu đỏ "N động cơ khớp các ô khác nhưng chưa có số công suất động cơ nên
không hiện" (hiện cả trên điện thoại). Ô "Tổ máy cần" giữ nguyên; nhãn "Công suất động cơ" ↔ "Tổ máy cần".
- Dữ liệu thật (6.953 động cơ): **2.270 có số** (183 theo số hãng, 2.087 theo bản chuẩn NCC, 0 chỉ chữ catalog), **4.683 chưa có số** (12 trong đó có ghi mà chữ
  không đọc ra số / không ghi đơn vị). Danh sách từng máy: `loc-dong-co-cs-cong-suat.tsv`.
**2. Khí thải theo tờ hãng:** `?makers=1` thêm `sheet.emission`; {thang, mức} → mã ô lọc bằng bảng tường minh (EPA Tier / EU Stage / CN / Euro / IMO, mức
1–6 + A/B/F/i); thang null → "Mức … (không rõ thang)", không gán thang. Trước ↔ sau: **16 động cơ đổi ô khí thải, đều đúng chữ tờ hãng** (Perkins 12, Lister
Petter 4; 9 trong đó trước không có khí thải vì không NCC nào ghi); `loc-dong-co-cs-khi-thai-truoc-sau.tsv`. Ô lọc khác: **0 đổi** trên mọi động cơ.
**3. Không mất chữ (cả ô cũ):** trước (main, dữ liệu thật, thử mọi lựa chọn): **115–185 chữ bị cắt mỗi bề rộng** (vd. "Thương hi…", "Nhiều nhà…", "Hãng:
Chongqing Camel Power Machinery Co., Ltd (1)" cần 353 px, ô 122 px). Sau: **0** ở 360 / 390 / 768 / 1024 / 1366 / 1920 px × sáng / tối, cả trạng thái
"mọi ô chọn lựa chọn dài nhất + số dài nhất" và câu "chưa có số". Cách: hàng tự xuống dòng, ô chọn rộng theo chữ đang chọn ở mọi bề rộng (chữ dài hơn dòng
điện thoại thì bớt cỡ chữ tới 11 px), điện thoại: khung từ–đến xuống dòng bên trong, vùng lọc mở tự cuộn dọc (62 % màn), màn Danh mục bớt lề.
**Kiểm:** `node suppliers/loc-dong-co-so.mjs` (bộ đọc viết riêng): **0 lệch** — khoá công suất từng động cơ, 2.235 khoảng lọc kWm / HP (cả [số, số] của mọi
số có ghi), "chưa có số", số đếm, mọi giá trị khí thải; chạy lại trên main mới 646093a0: cùng số, 0 lệch. Test tự động mới: Node 4 ca (`loc-dong-co.test.mjs`),
Playwright 15 ca (`loc-dong-co-cs.spec.mjs`: 3 chức năng, 1 tự kiểm bộ đo, 12 "không mất chữ" đo scrollWidth ↔ clientWidth, bề rộng mỗi lựa chọn, khung che,
chiều dọc; dữ liệu thật = mọi NCC của suppliers/cn). CI: ca "không mất chữ" chạy ở job mới `khong-cat-chu` (job web đã ~10/15 phút).
**Tự chạy:** Node web 15/15, api 239/239, suppliers 3.505 + spec-norm 254, verify 0 lỗi, quality --check không xấu đi; Playwright cả bộ 444/451 — 6 ca tải / xem
tệp (file-transfer, lam-ro, web3) đỏ y hệt trên origin/main ở máy này (môi trường), 1 ca đổi chủ ý (dưới); sau sửa: loc-dong-co + loc-dong-co-cs 22/22.
**Đổi kỳ vọng test cũ:** `loc-dong-co.spec.mjs` "máy tính 1280: 3 dòng" → "tối đa 4 dòng, 19 ô, không chữ nào bị cắt" (3 dòng thì phải cắt chữ: **C1**).
**Câu hỏi:** `cau-hoi/loc-dong-co-cs.md` C1–C3, không câu nào chặn.
**Ảnh:** `loc-dong-co-cs/` — `mac-dinh-<px>-<sang|toi>.png`, `dai-nhat-…` (lựa chọn / số dài nhất); 360 / 390: hai ảnh `-dau` / `-cuoi` (vùng lọc cuộn); `truoc-*` = main.

---

## Chi tiết

### Khoá lọc `pow` (web/loc-dong-co.js)
- `powOld(v)` (chữ catalog, spec-norm `engPower`): số + đơn vị nguồn; spec-norm đã đổi HP / PS → kW thì lấy lại `conv.from` (số gốc). Worker không nạp
  conversions.js nên spec-norm để nguyên "hp": cùng kết quả "HP|n". Ô hai số loại prime/standby → mỗi số một khoá; chữ không đọc được → "khac".
- `powStd(c)` (nhóm power bản chuẩn / phần hãng): cột kwm → kW, hp → HP (nhãn " PS" → PS), khoảng → "kW|a-b"; cột figure (nguồn không ghi đơn vị), raw → "khac".
- Ví dụ chữ thật: "Max Power (kW/Hp) | 1380/1849" → kW|1380; "Prime power / Speed (KW/RPM) | 28.2kw/1500" → kW|28.2; "额定功率/转速（kw/rpm）| 75-118/3000" → kW|75-118.
- Lọc: đoạn số [a, b] giao khoảng lọc; cùng đơn vị so thẳng, khác đơn vị đổi cả hai về kW (1 hp = 0,7457 kW; 1 PS = 0,73549875 kW). Ví dụ: 134,1 HP =
  99,998 kW không vào "từ 100 kWm"; 103 kW = 138,1 hp vào "138–139 HP".

### Khí thải tờ hãng
- 16 động cơ (tsv): Perkins 1106D-E70TAG2/3/4 "?stage|3A ?tier|3" → "EPA Tier|3 EU Stage|3A" (tờ "EU Stage IIIA/U.S. EPA Tier 3/China"); 1106D-E70TAG5,
  1104D-E44TG1 (không có → EPA Tier 3 + EU Stage IIIA); 1706J-E93TAG1/2 → EPA Tier 4F + EU Stage V; 904J-E36TAG3 → EU Stage V; 5012AC-E46TAG1–4 → EPA Tier 2
  ("Equivalent to U.S. EPA Tier 2"); Lister Petter LP612G3, TR2 → "Mức II (không rõ thang)" ("Stage II"), LP625EG3, LP665EG4 → "Mức III" ("Stage III") — C2.
- Như luật số hãng của #1721: có số tờ hãng thì ô theo số tờ (giá trị NCC khác không còn làm động cơ khớp, vd. 1706J-E93TAG2 mất "?tier|3").

### Bố cục
- CSS `.gsfilt.lkfilt` flex-wrap; `fitSel` cho `.lkfilt` ở mọi bề rộng (width inline !important); ô số máy tính 76 px (đủ "1500.5", "vd. 500"), điện thoại 52 px+.
- Lần đo trung gian bắt được: chữ gợi ý "vd. 500" đè nhãn (khung xuống dòng), lựa chọn dài làm tràn hàng điện thoại, vùng lọc dài bị khung che (không cuộn
  tới) → đã sửa và thêm phép kiểm tương ứng vào `khong-cat-chu.mjs`.

### CI lần 1 (04dd3a8b) đỏ job khong-cat-chu — đã sửa
- Máy CI phông khác: `fitSel` ước bề rộng bằng canvas hụt 2 px ("Briggs & Stratton (1)" cần 166, ô 164, 360 px) → nay đo bằng một ô chọn ẩn cùng kiểu
  (bề rộng trình duyệt thật cần), chữ dài hơn dòng thì bớt cỡ. Kéo theo ô tìm máy tính tối thiểu 300 px (tên hãng dài nhất gõ vào vừa). Commit 786b61e8.

### Egress
- `?makers=1` thêm `s_emission`: 111 mục có cờ hãng (vài KB). Không đổi API khác.

### Ghi chú quy trình
- Hai sửa nhỏ (`web/api/specstd.js` MAKER_SHEET, `web/test/fake-shim.js`) làm bằng python heredoc (PHIEN-CON cấm): đã kiểm lại diff, nằm trong commit của PR.
- Script đo ở scratchpad (không commit): dump dữ liệu, `truocsau.mjs` (trước ↔ sau với loc-dong-co.js của main), spec chụp ảnh dữ liệu thật + bản chuẩn.
