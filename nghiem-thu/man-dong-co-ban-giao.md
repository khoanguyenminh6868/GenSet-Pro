# Bàn giao — màn Thông số động cơ (C1, C3, C4, C5 cho phiên mới)

Phiên con dừng sau C2 vì context đã quá 45 % (PHIEN-CON.md). Điều phối (14/12/2026) giao thứ tự: C2 trong #1704 → CI xanh → C1, C4, C5
mỗi việc một PR nháp base main.

## Đã xong
- PR #1704 (nháp), nhánh `feat/man-dong-co-chinh-hang`, đầu nhánh 6b5c42f8 (gồm C2). Không merge. Báo cáo `nghiem-thu/man-dong-co-chinh-hang.md`.
- Quyết định đã nhận (Khoa 14/12/2026 qua điều phối): C2 làm trong #1704 (xong: `OWN_ENGINE`); C1 KHÔNG duyệt mẫu đề xuất, chốt "nguồn
  sao ghi vậy"; C4, C5 duyệt; C3 chưa quyết, chưa làm; C6 chấp nhận.

## Việc dở (mỗi việc một PR nháp base main; cả ba đụng mã của #1704 → base main nếu #1704 đã merge, không thì chồng lên
`feat/man-dong-co-chinh-hang` và ghi rõ "PR chồng #1704")
1. **C1 đơn vị công suất "nguồn sao ghi vậy"**: `web/spec-std.js` `powerLabel` in "kWm" cho mọi mục cột `kwm` (bản chuẩn đặt `kwm` cho
   mọi ô kW). Phải: ghi kW → "kW", ghi kWm → "kWm", HP → "HP", không ghi → không thêm đơn vị; không quy đổi, không ghi chú kW điện;
   mức + tốc độ giữ như nay. Bản chuẩn KHÔNG giữ chữ đơn vị nguồn ghi (mục có `unit: "kW"` cho cả ô "1380KW" lẫn nhãn "kWm") → cần thêm
   trường đơn vị nguồn (vd. `cond.unitText` / `unitRaw` = "kW" | "kWm" | …) ở `suppliers/spec-standard.mjs` (từ ô + nhãn cột / ô đơn vị
   của spec-norm), rồi `powerLabel` đọc nó; doc cũ thiếu trường → đường cũ hay "kW"? (quyết khi làm; đừng in kWm khi không biết).
   Số đo khởi điểm: `nghiem-thu/man-dong-co-chinh-hang-don-vi.tsv` (A kWm rõ 590 mục, B "kW" 5.545, C không đơn vị 76, HP 250 ở bản
   chuẩn). Bộ phân loại của phiên: regex trong `kwboth.mjs` (scratchpad, không commit) — viết lại độc lập khi đo. Đổi `spec-standard.mjs`
   / `spec-std.js` → đăng lại bản chuẩn, chạy `spec-std-compare.mjs --group power` (mất 0), test `spec-std.spec.mjs` ca công suất.
2. **C4 chuyển trường tờ hãng có ghi mà màn chưa hiện sang bản chuẩn**: nhóm có `makerKeys` mà màn ghi "Tờ của hãng có ghi mục này nhưng
   màn chưa hiện được số của tờ" (189 dòng: đường kính × hành trình 67, làm mát 41, nạp khí 28, dầu 25, kiểu động cơ 19, khí thải 5,
   điện áp hệ thống 2, điều tốc 1, hệ nhiên liệu 1). Cách làm như các nhóm đã chuyển (web/CLAUDE.md mục bản chuẩn): thêm vào `GROUPS` +
   nhánh `groupOf` của `web/spec-std.js` + `GROUP_DEF` của `suppliers/spec-std-compare.mjs`, so cũ ↔ mới MỌI model (mất 0), mỗi nhóm
   `ids: true`. Giá trị enum (governor "electronic", aspiration "turbo") cần nhãn tiếng Việt; khí thải là mảng { scale, level }.
   Thứ tự đề xuất: đường kính × hành trình, làm mát, nạp khí, dầu, kiểu động cơ. Mỗi nhóm thêm một lượt tải (N_ENG của test spec-std*).
3. **C5 tab Tổ máy, mục Thông số động cơ**: `web/to-may.js` `partHtml` (doc bộ phận qua `?part=engine&key=`, `partDocOf` của
   `web/api/specstd.js` cắt theo KEEP: KHÔNG có `ids`, `maker`) → cần doc bộ phận mang `ids` + `maker` + `makers` (đổi `partDocOf` / kho
   đồng bộ `gsStore`, `?sync=part`; kho trên máy phải tự lấy lại doc khi khoá đổi — doc đổi băm là đủ, sync keyset theo updated_at), rồi
   tách số hãng / "Số liệu từ Nhà Cung Cấp" cùng cách (dùng lại `makerSplit` / `makerSplitOld` của spec-std.js và câu chữ của
   `catEngOwnHtml`). Đo egress doc bộ phận trước → sau. Test `web/test/to-may-*.spec.mjs`, `tab-to-may-so.mjs`.

4. **C3 ô lọc (Khoa CHƯA quyết, không làm khi chưa có quyết định)**: `web/loc-dong-co.js` `withStd(k, groups)` / `keysOf` / `layOf` lấy
   "giá trị chính" = `std.top` (nhiều NCC nhất) hoặc `values[0]` + giá trị ngang số NCC; chi tiết nay in đậm số của hãng. Nếu Khoa chọn
   "số hãng là giá trị chính": `withStd` cần `makers` (`specStdMk` của index.html) + `makerSplit`; worker dựng `e.lk` không có bản chuẩn
   (`catLkPrep` so băm) → phải tính lại trên trang khi bản chuẩn về; sửa cả bộ đọc riêng `suppliers/loc-dong-co-so.mjs` và `expectOf` của
   `web/test/loc-dong-co.spec.mjs` (cố ý không gọi GenbidLocDongCo), đo lại toàn bộ.

## Script đo (nhánh dieu-phoi `dau-vao/man-dong-co-chinh-hang/`, chạy từ gốc repo)
- `dump.mjs <repo> <out.json>`: CAT.build + standardOf mọi NCC (~2 phút) → engines (specs, uses) + doc động cơ + vai NCC.
- `do.mjs <repo> <json> <out.tsv>`: tách số hãng / NCC như màn trên mọi động cơ (có / không / tờ hãng chưa hiện, không tách, mất, lệch NCC).
- `docdiff.mjs <main.json> <nhanh.json>`: doc y nhau khi bỏ `makers` / `makerKeys`, byte thêm.
- `dumpkw.mjs` + `kwan.mjs` / `kwboth.mjs`: mục công suất ↔ kW tổ máy cùng dòng; đơn vị A/B/C/H cả hai đường (C1).
- `unk.mjs`: model chưa rõ hãng đang in đậm + nguồn (C2).

## Bẫy mới (đã ghi web/CLAUDE.md mục "Thông số động cơ")
- Tách số hãng làm theo DỮ LIỆU (chia `fields` rồi gọi lại `groupOf`), `groupOf(…, { part: true })` cho phần chỉ có HP.
- Màn chụp: modal chỉ `.mscroll` cuộn; `fullPage` chụp trang nền.
- Playwright trong container cloud: 5 ca tải tệp (file-transfer, lam-ro:67, web3:62) đỏ cả trên main.
