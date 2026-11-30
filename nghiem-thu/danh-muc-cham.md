# Vì sao mở danh mục (nút "Thông số") chậm — điều tra 01/12/2026

TÓM TẮT
- Nguyên nhân chính: KHÔNG có bản lưu khớp khoá thì trang dựng lại TOÀN BỘ danh mục từ 436 NCC (10.585 bảng, 266.672 dòng).
  Một lần dựng đo được: Edge 37 s (máy rảnh hơn), Node 43–47 s khi máy rảnh, 93–132 s khi máy bận (KhoaMiniPC là Intel N100
  4 nhân, đo lúc tải CPU 100 %: bot + Edge 3,8 GB). 94 % thời gian là đọc từng dòng bảng (`fromSupplier`), không tập trung ở
  vài NCC (10 NCC nặng nhất chỉ chiếm 22 %).
- 140 s quan sát 30/11 ≈ hai lần dựng: lần 1 (giây 18 → 60, ~42 s) bị BỎ vì khoá NCC (`catSig`) đổi giữa chừng; lần 2 dựng lại
  TỪ ĐẦU (giây 60 → ~155, ~95 s, máy bận). Ba mục `/catalog-worker.js` = 1 fetch băm của `catStore` (giây 16) + 2 Worker (18, 60):
  đã xác nhận trên Edge cục bộ mỗi lần dựng tạo đúng hai mục (fetch + "other"). Không có lần nào quá hạn 3 phút.
- Điều kích lần dựng lại ở giây 60: chỉ `catRecheck` / `catWork` dừng bản dựng, và chỉ khi `catSig` đổi (updated_at của NCC /
  supdeleted). Lượt `supplier-publish` 22:42–22:45Z KHÔNG ghi NCC ("No supplier record added or changed"), nên nghi nhất là
  `catchUp` của shim.js (trang bắt đầu dựng trên bản NCC cũ trong IndexedDB, rồi bản mới từ máy chủ về → khoá đổi) hoặc bot
  ghi NCC qua realtime. CHƯA ĐO trên trang thật (phiên này không đăng nhập web thật).
- Bản lưu hoạt động: lần mở sau F5 có bản lưu mất 1,8 s (Edge cục bộ). Nhưng khoá là MỘT khoá cho cả danh mục: mọi NCC đổi
  (dù 1 NCC) hoặc mọi deploy đổi `catalog.js` đều làm mất bản lưu của mọi người → dựng lại toàn bộ. 30/11 có 5 commit đổi
  `catalog.js` (20–25/11: 8–15 commit/ngày), 0 commit đổi `suppliers/cn`; NCC do bot ghi lên web: chưa đếm được (cần Supabase).
- Không PR nào gần đây làm chậm rõ: đo thời gian CPU `build()` cùng dữ liệu main ở 8 commit từ 24/11 tới main: 50–72 s CPU,
  dao động theo tải máy, không có bước nhảy theo PR (các PR 30/11 #1269/#1271/#1275/#1279/#1281 không đụng `catalog.js`).

3 ĐỀ XUẤT ĐẦU
1. Bản lưu theo TỪNG NCC (kết quả đọc `rowsOf` khoá id + updated_at + băm mã): đo thử dựng lại khi 1 NCC đổi 4,8 s thay vì
   38–47 s, md5 toàn bộ danh mục (cả `origin`) GIỐNG HỆT dựng từ đầu. Đụng catalog.js, catalog-worker.js, index.html.
2. Không dựng trên bản NCC chưa đồng bộ / không bỏ phí bản dựng đang chạy: chờ `catchUp` của shim xong rồi mới dựng (không
   đổi kết quả); ca quan sát bỏ phí ~42 s, ca thử cục bộ bỏ phí 20 s (62,2 s thay vì 38,4 s).
3. Ghi nhớ kết quả 5 hàm chuỗi thuần của catalog.js (cellsOf, undot, unitsOfTitle, rateOfTitle, isCode): 45,9 → 34,9 s
   (−24 %), md5 giống hệt. Chỉ đụng catalog.js, rủi ro thấp; nên làm kèm 1.

CÂU CHỜ KHOA
- (a) Duyệt làm đề xuất 1 + 3 (một PR, có so mọi bản ghi) và 2 (PR riêng, đụng shim.js)?
- (b) Khi NCC đổi lúc đang dựng: giữ luật hiện tại (bỏ, dựng lại; với đề xuất 1 chỉ còn vài giây) hay cho hiện bản vừa dựng
  kèm dòng "đang cập nhật" rồi thay (lệch một nhịp, trái nguyên tắc "dữ liệu chỉ là 1")? Đề xuất: giữ luật hiện tại.
- (c) Dựng sẵn ở máy chủ / lúc đăng (đề xuất 4) cần quyết về egress và về NCC web khác git: đề xuất CHƯA làm.

---

## 1. 140 giây đi đâu

Số đo cục bộ (Edge headless qua Playwright, `serve-full.mjs`: trang thật + DB giả nạp đủ 436 NCC của `suppliers/cn` main
58600293, 19,9 MB), máy KhoaMiniPC đang tải nặng:

| Ca | Bấm "Thông số" → hiện danh sách | Chi tiết |
|---|---|---|
| Lần mở đầu, không bản lưu | 38,4 s | Worker tạo +0,1 s; gửi 436 NCC 0,06 s (đồng bộ); worker trả sau 36,9 s; luồng trang bận 0,83 s (nhận + vẽ) |
| F5, có bản lưu | 1,8 s | đọc IndexedDB + vẽ; luồng trang bận 0,80 s |
| NCC đổi ở giây +20 lúc đang dựng | 62,2 s | worker 1 bị dừng ở 20,1 s, worker 2 dựng lại từ đầu 41,4 s |

Trong một lần dựng (Node, CPU profile, `prof-sum.cjs`): `build` 36,3 s trong đó `rowsOf`/`fromSupplier` 34,7 s (đọc từng dòng),
phần gộp/`finish` ~2–4,5 s; tính `origin` (nước thương hiệu, nơi sản xuất) trong worker thêm 3,0–8,9 s; JSON của danh mục
69,4 MB. Hàm tốn nhất (tính gộp): vòng đọc dòng bảng thường (`catalog.js:1859`) 24,1 s, `titledPowers` 8,6 s, `rowSpecs` 5,2 s,
`fromLabelTable` 3,8 s, `cellsOf` 3,6 s, `walkedSpecs` 3,0 s, `madeOf` 3,0 s. Tự thân (self): `(dòng 1859)` 3,6 s, `cellsOf` 3,1 s,
`titledPowers` 2,5 s, `read` (trong titledPowers) 1,6 s, GC 1,4 s, `fromLabelTable` 1,2 s, `walkedSpecs` 0,9 s, `specKey` 0,8 s,
`signsIn` 0,7 s, `finish` 0,6 s. Nhiều việc của TIÊU ĐỀ bảng (cellsOf tiêu đề, unitsOfTitle, undot…) làm lại cho MỖI dòng.

10 NCC đọc lâu nhất (đọc riêng, nguội): comappower 1,35 s (650 dòng), longkai-power 1,21 s (9.249), rcg-power 1,02 s (972),
fdk-energy 1,00 s (10.934), mecca-power 1,00 s (1.751), eastern-lion-fuan 1,00 s (1.258), sanq-power 0,98 s (3.936), depco-power
0,95 s (27.804), uleengen 0,92 s (1.411), lees-power 0,84 s (8.345). Cộng 10.3 s / 46,2 s; trung vị 13 ms/NCC.

Chia 140 s quan sát (ước theo mã + số đo trên, phần trang thật CHƯA đo): 0–16 s tải trang, nạp NCC từ IndexedDB, mở màn;
16–18 s đọc bản lưu (băm worker, IndexedDB) → không khớp; 18–60 s dựng lần 1 rồi bỏ (~42 s); 60–~155 s dựng lần 2 (~95 s,
khớp Node 93–132 s khi máy bận); ~1 s nhận + vẽ. Các lần gọi `/api/specstd` (1,5–4 s) bắt đầu SAU khi dựng xong, không nằm
trong 140 s.

## 2. Worker tải 3 lần
- Mỗi lần dựng sinh 2 mục resource: `fetch` (băm `catalog-worker.js` của `catStore.key`, `no-cache`, nhớ trong `served`) và
  `other` (tạo Worker). Đo: `do-entries.cjs` → fetch 4,34 s, other 4,50 s, 1 Worker. Vậy quan sát 16 / 18 / 60 s = băm + Worker 1 +
  Worker 2 (băm không tải lại vì `served` đã có).
- Worker 2 chỉ được tạo khi bản cũ bị dừng; mã chỉ dừng khi `catSig` đổi (`catRecheck` từ `supChanged`, hoặc `catWork`).
  `CAT_BUILD_LIMIT` (3 phút) không phải nguyên nhân (đường đó dựng trên trang, không tạo Worker). Mỗi lần dừng mất trắng phần
  đã dựng và dựng lại TOÀN BỘ.
- Kẻ kích: lượt `supplier-publish` lúc đó không ghi NCC. Còn lại: (i) shim.js `loadColl` cho snapshot từ bản IndexedDB trước,
  `catchUp` đọc NCC đổi từ máy chủ rồi `notify` → khoá đổi; (ii) realtime khi bot / web ghi `supplier/*` (lúc đó 4 NCC web khác
  git). Không phân biệt được (i)/(ii) khi chưa có trang thật đăng nhập.

## 3. Bản lưu
- Có ghi và có đọc: F5 1,8 s (cục bộ). `cat-saved.spec.mjs` cũng kiểm.
- Mất hiệu lực khi: bất kỳ NCC nào đổi updated_at, NCC bị xoá/khôi phục, hoặc `catalog.js` / `catalog-worker.js` đổi (deploy).
  Một NCC đổi = dựng lại TOÀN BỘ. Kho chỉ giữ MỘT bản (khoá "cat"), bản mới đè bản cũ.
- Tần suất khoá đổi do mã: commit đổi `catalog.js` trên main theo ngày (giờ VN): 20/11: 14, 21/11: 8, 22/11: 14, 24/11: 15,
  25/11: 14, 26–29/11: 0–1, 30/11: 3–5. Mỗi lần là mọi người dựng lại một lần.
- Do dữ liệu: commit đổi `suppliers/cn`: 24/11: 21, 25/11: 4, 26–30/11: 0; lượt supplier-publish 20–25/11: 7–34/ngày (chỉ lượt
  có cn đổi mới ghi NCC). NCC do bot (Tìm thông số) ghi: CHƯA đếm (cần đọc Supabase, không làm).

## 4. So với trước
Cùng dữ liệu `suppliers/cn` của main, `catalog.js` của từng commit (`do-ver.cjs --cpu`, 2 vòng xen kẽ, CPU giây / wall giây):

| commit | vòng 1 | vòng 2 |
|---|---|---|
| 4e791e06 (24/11) | 50,6 / 81,4 | 60,2 / 75,1 |
| c0e39634 (R3, 25/11) | 68,2 / 86,3 | 64,9 / 67,0 |
| 7289b51f | 58,8 / 78,8 | 61,1 / 58,0 |
| 5df43d93 (#1263) | 56,6 / 81,5 | 60,4 / 44,8 |
| 0f252c14 (#1245) | 59,9 / 90,1 | 58,5 / 47,6 |
| 2787de52 (#1252) | 71,4 / 131,9 | 61,7 / 48,7 |
| ebbb6274 (#1278) | 66,6 / 93,3 | 66,7 / 50,1 |
| c670a4ab (#1274, main) | 71,6 / 94,2 | 60,4 / 43,4 |

Không có bước nhảy theo PR; chênh lệch nằm trong nhiễu của tải máy (wall cùng mã dao động 43–132 s). #1262 / #1267 chỉ đổi đường
chạy (worker, bản lưu), không đổi `catalog.js`. So mốc 26/11 trong web/CLAUDE.md ("~25 s, Edge máy bot"): nay Edge 37 s cùng máy
nhưng tải khác nhau, không kết luận được là chậm thêm.

## 5. Đề xuất (lợi ích / rủi ro)
1. Bản lưu theo từng NCC. Worker giữ kết quả `rowsOf` (rows, ctrls, gensets) của mỗi NCC trong IndexedDB, khoá id + updated_at +
   băm mã; lần sau chỉ đọc lại NCC đổi rồi gộp. Đo (`thu-tang-dan.cjs`): kết quả đọc từng NCC 53,7 MB JSON; dựng lại khi depco-power
   (NCC nhiều bảng nhất) đổi: 4,8 s (gồm origin) so 38,2–47,4 s; md5 cả danh mục giống hệt (996e8923…). Giảm ~35–40 s mỗi lần NCC đổi
   (~90 s khi máy bận). KHÔNG đỡ được khi `catalog.js` đổi (mã đổi thì phải đọc lại hết). Đụng: catalog.js (xuất/nhận `rowsOf`),
   catalog-worker.js, index.html (`catStore`, gửi stamp từng NCC), test cat-saved. Kết quả không đổi nhưng phải so mọi bản ghi
   (md5 như trên + test). Rủi ro: trung bình (đúng luật bản lưu của web/CLAUDE.md: `born`, chỉ lưu bản trang nhận, băm mã).
2. Không dựng trên bản NCC chưa đồng bộ: shim.js cho biết `catchUp` của `supplier` / `supdeleted` xong (ví dụ `db.synced(coll)`),
   `catEnsure` chờ nó rồi mới đọc bản lưu / dựng. Bỏ được lần dựng phí (quan sát ~42 s; thử cục bộ 20 s). Không đổi kết quả. Đụng
   shim.js, fake-shim.js, index.html. Rủi ro thấp; mạng chậm thì chờ tải NCC lâu hơn trước khi dựng (vẫn ngắn hơn một lần dựng).
3. Ghi nhớ hàm thuần chuỗi (`thu-memo.cjs`): 45,9 → 34,9 s, md5 giống hệt (643556b7…). Đụng catalog.js; rủi ro thấp (hàm trả mảng
   phải trả bản sao). Bước sau cùng hướng: tính phần tiêu đề MỘT lần mỗi bảng thay vì mỗi dòng (`titledPowers` 8,6 s): chưa đo.
4. Dựng sẵn lúc đăng / ở máy chủ: mở gần như ngay, nhưng NCC trên web khác git (bot ghi; lúc đo 4 NCC "ahead"), danh mục 69 MB
   (egress), cần Khoa quyết. Chưa đo.
5. Hiện tab đang xem trước: ít lợi vì ba tab cùng đọc một lượt dòng (đọc dòng là 94 % thời gian). Không đề xuất.
Phụ: `CAT_BUILD_LIMIT` 3 phút: máy bận đo 93–132 s một lần dựng; tải nặng hơn có thể vượt và rơi về dựng trên luồng trang (treo
trang). Đề xuất 1 làm hết rủi ro này với lần NCC đổi; lần đổi mã vẫn còn.

## Chưa đo được
- Trang thật đã đăng nhập (thời gian tải 20 MB NCC, `catchUp`, kẻ đổi khoá ở giây 60): phiên không đăng nhập web thật.
- Số lần bot ghi `supplier/*` mỗi ngày (cần Supabase).
- Điện thoại.

## Cách chạy lại (script ở `dau-vao/danh-muc-cham/`, chạy ngoài git)
- `node do-build.cjs <repo> --per` — thời gian build, origin, từng NCC. `node --cpu-prof do-build.cjs <repo>` + `node prof-sum.cjs <tệp>`.
- `node do-ver.cjs <catalog.js> <repo>/suppliers/cn --cpu` — một phiên bản.
- `node thu-memo.cjs <repo>`, `node thu-tang-dan.cjs <repo>` — hai thử nghiệm (sửa bản sao trong bộ nhớ, không sửa repo).
- `node serve-full.mjs <repo> 4391` rồi `node do-trang.cjs <repo> 4391` (`DOI=20` cho ca NCC đổi giữa chừng), `do-entries.cjs`.
  Cần `npm ci` ở `web/test`.

## Cần ghi nhớ
- Đọc dòng (`fromSupplier`) là 94 % thời gian dựng; mỗi NCC đọc độc lập với NCC khác (md5 giống hệt khi lấy kết quả đọc đã lưu).
- Đo thời gian trên KhoaMiniPC phải dùng thời gian CPU hoặc chạy xen kẽ: wall cùng mã dao động 2–3 lần theo tải máy.
