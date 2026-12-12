# to-may-dau-cham — nghiệm thu (Khoa duyệt 12/12/2026)

**Kết luận PR 1:** PR NHÁP **#1521** (nhánh `claude/to-may-dau-cham`, đầu nhánh `6072276da1c58b061c1db4cee438305d29348270`, đã gộp main fae41787). Không merge.
Khoá TỔ MÁY mới `gensetKeyOf` = `keyOf` nhưng GIỮ dấu chấm giữa hai chữ số; dùng ở `build().gensets`, "Genset rows" của `spec-standard.mjs`
(khoá doc `genset:<NCC>` / `api/specstd ?key=`), tab Tổ máy + mục Tổ máy hồ sơ NCC (`GenbidToMay.indexOf(cat, CAT.gensetKeyOf)`).
Động cơ / đầu phát / BĐK giữ `keyOf` (6KTAA25-G31.1 = G311, WP4.1 vẫn gộp); `engine-variant.mjs`, `roleKey` (cờ dòng / `rowok`), config-bot KHÔNG đổi.

**Soát 60 khoá (tự quét lại, mở dòng nguồn cả 60):** 60 khoá / 15 NCC, 121 tên (excel EP-PE11.25 / 112.5 / 1125 là ba). **Cả 60 đều là hai (một khoá ba) máy
khác nhau**: công suất lệch đúng 10 lần theo tên, động cơ khác (vd. GKW-1.5GF 1,5 kW 170F đơn xi lanh ↔ GKW-15GF 15 kW L28M; EP-CU27.5 4B3.9-G1 50 Hz ↔
EP-CU275 6LTAA8.9-G3 60 Hz). **0 cặp** là trang gõ lỗi dấu chấm của cùng một máy. Từng dòng: `to-may-dau-cham.tsv` (khoá gốc, tên, n, công suất, động cơ).
Cặp chỉ khác "*" cuối và zhengdian "2 0GF" / "20GF" vẫn gộp (test).

**Số đo** (gốc main ↔ nhánh, cùng `cn`):
- Model tổ máy 33.651 → **33.712** (+61 = 121 tên − 60 khoá). 33.591 model y hệt nội dung; 60 khoá tách đúng (dòng nguồn các phần = dòng nguồn khoá cũ).
  302 model khác chỉ đổi CHỮ khoá (tên có dấu chấm, không trùng ai, nội dung y hệt). Danh mục động cơ 6.356 / đầu phát 3.049 / BĐK 256 y hệt.
- Bản chuẩn (`standardOf`): 9.661 doc động cơ / đầu phát / BĐK y hệt; tổ máy 33.591 y hệt, 60 khoá tách, 61 tên mới, 0 mất.
- `tab-to-may-so.mjs`: 33.712 / 33.712, **lệch 0** cả 7 chỉ số (đo lại sau gộp main).
- **Top 30 `do-gop`**: 1.039 lượt (bidhist 908 gói, tải 12/12 14:09Z), gốc e17f3b17 ↔ nhánh 9a439e3e: **giống từng byte** (134.173.895 byte). Không dòng nào đổi để giải thích.
- `verify` 0 lỗi; `quality --check` đạt; `node --test suppliers/*.test.mjs` 2.764 đạt (1 test cũ `spec-standard.test` tra doc tổ máy bằng `keyOf` → sửa sang `gensetKeyOf`);
  web node test 53 đạt; playwright `tab-to-may` 11/11. Test mới `suppliers/to-may-dau-cham.test.mjs` (dòng thật kangwo, excel-power, tecnogen, zhengdian).
- CI #1521: server, spec-diff xanh; suppliers, web đang chạy lúc ghi (xem trang-thai).

**Link / cờ cũ:** URL tab chỉ `#to-may` (không khoá) → không link nào hỏng. Cờ `rowok` khoá theo `roleKey` (không đổi) → còn khớp. Bản chuẩn ĐÃ ĐĂNG còn khoá cũ:
trang báo lý do "mã đọc đổi" (dấu `web/catalog.js`) tới lần đăng sau, không hiện im; sau lần đăng, 302 + 121 khoá có dấu chấm.
`spec-value-check` dupCodes: nhóm tổ máy chỉ khác dấu chấm giữa hai chữ số xếp loại `dau-cham` (chỉ báo cáo).

**Câu cần Khoa quyết:** không có (phạm vi đã duyệt 12/12/2026). Đề xuất merge #1521 TRƯỚC các PR cào lại dữ liệu (#1503 bobig-power, #1504 elitech-power):
chúng đổi đúng các NCC có khoá tách; sau merge chạy lại `tab-to-may-so.mjs`.

## Cách đo / tái lập
Script tạm ở phiên (không commit): quét `TM.indexOf(CAT.build(cn), keyOf | gensetKeyOf)`, nhóm khoá có tên khác nhau ngoài dấu "*" cuối / dấu cách;
so dòng gốc ↔ nhánh ghép theo tập dòng nguồn (NCC, n, bảng, dòng, tên). `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out> --save-bidhist / --bidhist`
hai lượt song song (1.134 s / 1.127 s, 0 lượt lỗi), `cmp`.
