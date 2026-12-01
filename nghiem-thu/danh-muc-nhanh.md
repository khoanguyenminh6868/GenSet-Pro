# Mở danh mục nhanh hơn: 3 cải tiến (01/12/2026)

TÓM TẮT
- Khoa duyệt 01/12/2026 ("việc chậm: làm 3 cải tiến như em đề xuất"). Kết quả: 2 PR nháp, cải tiến 3 làm rồi BỎ.
- PR #1291 `danh-muc-luu-tung-ncc` (cải tiến 1, bản đọc từng NCC): worker giữ kết quả đọc mỗi NCC trong IndexedDB
  (`r:<id>`, khoá = băm 2 script + id + updated_at), chỉ đọc lại NCC đổi. Edge, 436 NCC:
  | Ca | main | nhánh |
  |---|---|---|
  | 1 NCC đổi khi đã có bản lưu | 27,6 / 28,3 / 30,1 s | 8,2 / 7,0 / 9,7 s |
  | F5 có bản lưu | 1,7 / 1,6 / 1,5 s | 1,8 / 1,7 / 2,2 s |
  | lần mở đầu, không bản lưu | 27,0 / 24,7 / 32,3 s | 26,4 / 26,2 / 29,2 s (không đổi) |
- Giống hệt: md5 toàn bộ `build()` + `origin` 8 ca (trống, đủ, 1 NCC đổi / xoá / mới, lưu thiếu + hỏng, thứ tự ngược) =
  dựng từ đầu trên main bf96cf2d (sau #1283); `fromSupplier` mọi NCC 0 khác; spec-diff 0 / 65.000 bản ghi, đảo vai 0 → 0;
  `cand-*` 120 / 120 → candidates không đổi, không cần top 30.
- Ranh giới chéo NCC theo mã + test: chỉ `rowsOf` lưu theo NCC; `madeFrom` (useManufacturing), gộp model, bỏ phiếu, sắp xếp,
  origin luôn tính lại. Test khoá danh sách trạng thái chung của module.
- PR #1292 `danh-muc-cho-dong-bo` (cải tiến 2): chờ catchUp của NCC (tối đa 90 s) rồi mới dựng. Bản NCC mới về sau 15 s:
  bấm → danh sách 48,1 / 50,3 s (main, 2 worker, 1 bị bỏ) → 38,9 / 45,8 s (1 worker, 0 bỏ). Luật "NCC đổi lúc đang dựng thì
  dừng, dựng lại" giữ nguyên.
- Cải tiến 3 (ghi nhớ 5 hàm chuỗi): trúng 87–100 % nhưng KHÔNG nhanh hơn ngoài nhiễu (Edge 26,4 / 26,2 ↔ 27,0 / 24,7 s; Node CPU
  xen kẽ 59,1 / 52,7 / 73,9 ↔ 65,0 / 64,2 / 66,6 s). Đã bỏ khỏi PR 1 (điều phối: không giữ mã không đem lại lợi ích).
- CI: hai PR xanh ở lượt trước khi gộp main; lượt sau gộp xem trang PR.
- Lỗi bắt được khi test: worker từng xoá hết bản đọc từng NCC khi trang cũ (không gửi `stamps`) bảo lưu; đã sửa + có ca test.
- Chưa kiểm: trang thật đã đăng nhập (thời gian catchUp thật), điện thoại.

CÂU CHỜ KHOA
- (a) Hạn chờ đồng bộ 90 s (PR 2): đề xuất giữ (fetch lỗi kết thúc ngay; hạn chỉ dùng khi kết nối treo; catchUp quan sát ~44 s).
- (b) Bản đọc từng NCC tốn thêm ~54 MB IndexedDB mỗi máy (cạnh danh mục ~69 MB): đề xuất chấp nhận.
- (c) Hai PR độc lập, merge thứ tự nào cũng được.

---

## 1. PR 1: bản đọc từng NCC (#1291)
- `catalog.js`: `readsOf(s)` (= `rowsOf`), `useReads(s, r)` (nhận bản đã lưu nếu đúng dạng, trả true / false).
- `catalog-worker.js`: tin `{ suppliers, stamps, code }`; `code` phải trùng băm worker tự tính (chờ tối đa 5 s); đọc `r:*`, NCC
  có `k` khớp thì `useReads`, còn lại đọc mới; lưu trong lượt `{ save }` (cùng chốt `born`, băm): ghi bản mới, xoá mọi `r:`
  không còn hợp lệ. Trang cũ (không `stamps`): không đọc, không đụng `r:`. Bản đọc hỏng làm `build()` ném lỗi →
  `importScripts` lại, đọc hết, ghi đè. Không đổi phiên bản database.
- `index.html` `catWork`: gửi `stamps` (docStamp từng NCC) + `code` (phần băm của khoá).
- md5 (`dau-vao/danh-muc-nhanh/cmp.cjs`, log `cmp-bf96cf2d.log`): lưu trống / lưu đủ / NCC mới / lưu thiếu + hỏng fc8d87fe…;
  1 NCC đổi 8a601556…; 1 NCC xoá 1e0b57ce…; thứ tự ngược f127c06d…; gốc = nhánh ở cả 8 ca. Lần chạy trên main cũ 3e058ce1
  (trước #1283) cũng giống hệt (996e8923…).
- Bản lưu: 329 NCC có bảng, 53,7 MB JSON.
- Playwright `cat-saved.spec.mjs` 24 / 24 (5 ca mới), các spec danh mục khác qua.

## 2. PR 2: chờ đồng bộ (#1292)
- `shim.js` `db.synced(coll)`; `index.html` `catSynced` (một lần mỗi trang, `CAT_SYNC_WAIT` 90 s) trước `onBuild` / `catWork`
  trong `catEnsure`; NCC đổi trong lúc chờ → đọc bản lưu của bản mới trước. Đọc bản lưu không chờ.
- `fake-shim.js` `patch.catchUp` giả lập; `cat-sync.spec.mjs` 3 ca (ca chính đỏ trên main).
- Đo: `do-sync.cjs` (serve-full với fake-shim có catchUp ở cả hai bên).

## 3. Ghi nhớ hàm chuỗi (bỏ)
- Số chuỗi khác nhau một lần dựng: cellsOf 112.129 (~46 MB nếu không giới hạn), isCode 96.666, undot 3.738, unitsOfTitle 480,
  rateOfTitle 470. Với trần 20.000 / hàm: trúng cellsOf 94,9 %, isCode 87,3 %, còn lại ≥ 99,8 %; bộ nhớ ≤ ~10 MB.
- Thời gian: xem tóm tắt. Phiên điều tra trước đo −24 % (45,9 → 34,9 s) trên bản ghi nhớ không giới hạn lúc máy rảnh hơn; lần
  này không lặp lại được. `memo-ab.cjs`, `memo-size.cjs` để đo lại khi máy rảnh nếu muốn thử lại.

## Cách chạy lại (script ở `dau-vao/danh-muc-nhanh/`, chạy ngoài git)
- `node cmp.cjs <catalog.js gốc> <catalog.js nhánh> <repo>/suppliers/cn` — md5 8 ca.
- `node do-3-ca.cjs <web/test/node_modules> <cổng>` với `dau-vao/danh-muc-cham/serve-full.mjs <repo> <cổng>`.
- `node do-sync.cjs <web/test/node_modules> <cổng> <repo>/suppliers/cn 15000` (fake-shim phải có `patch.catchUp`).
- `node memo-ab.cjs <catalog.js có memoOf> <cn>` (chỉ chạy được trên commit còn ghi nhớ, 2ea3da33 / 21e858f3).
