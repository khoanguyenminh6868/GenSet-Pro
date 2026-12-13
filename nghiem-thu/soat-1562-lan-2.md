# Soát lần 2 PR #1562 (bộ đọc tổ máy không mã động cơ cho 8 NCC; ncc-0-model-tiep, Việc 1)
Soát 2026-12-13 · đầu PR **d6f83b5c0d0b653668c2638b5e46426d41dbbf9a** (nhánh `claude/ncc-0-model-tiep-bo-doc`) · KHÔNG sửa mã, KHÔNG merge · số tự đo lại, không lấy từ báo cáo tác giả.

KẾT LUẬN: **ĐẠT** (lần 1 đầu 4a495c2f: KHÔNG ĐẠT vì `sheetLabels` trùng; lỗi đó đã hết, phần còn lại giữ nguyên kết quả đã soát đạt ở `soat-1562-1563.md` mục 1).
- Phần PR đổi so với bản đã soát chỉ là gộp main (3d78af17) + đổi tên `sheetLabels` → `gsSheetLabels` (2 dòng mã + 1 dòng chú thích). Không còn tên cấp module trùng ở `web/catalog.js`.
- Gộp với `origin/main` MỚI NHẤT (037f45d3): `git merge-tree` sạch, `node --check` đạt, 0 tên trùng, verify / quality / toàn bộ test đạt (bảng dưới).
- Dữ liệu: 0 bản ghi `fromSupplier` đổi / mất / thêm; tổ máy `gensetsOf`: **287 thêm, 0 mất, 0 đổi**, đúng 8 NCC như lần 1 (51 / 4 / 67 / 6 / 38 / 113 / 1 / 7).
- Top 30 Gợi ý cấu hình: 1.132 lượt (992 gói), **tệp kết quả của gốc và nhánh GIỐNG HỆT TỪNG BYTE** (0 dòng đổi, 0 lượt đổi).
- Lỗi: 0 CHẶN, 0 TRUNG BÌNH mới. Hai mục lần 1 còn nguyên, chưa có quyết định của Khoa (xem cuối).

## 1. Phần đổi so với bản đã soát
| so sánh | kết quả |
|---|---|
| `git diff 8b06a03d d6f83b5c` (bản gộp main → đầu mới) | 1 tệp `web/catalog.js`, +3 −2: dòng khai báo `const gsSheetLabels = (line, pairs) => {` (+ 1 dòng chú thích) và nơi gọi `for (const [label, vals] of gsSheetLabels(line, x.pairs))` (catalog.js:7452, ~7522). Không đổi gì khác. |
| `git diff 8d4f928b 4a495c2f` (PR so với gốc cũ, bản đã soát) so với `git diff 3d78af17 d6f83b5c` (PR so với main hiện tại) | Các dòng thêm / bớt GIỐNG HẸT, chỉ khác đúng 3 dòng của đổi tên trên. |
| 5 tệp PR đổi so với main 3d78af17 | `suppliers/catalog-c.test.mjs`, `suppliers/ncc-0-model-tiep.test.mjs` (mới), `suppliers/spec-diff.mjs`, `web/CLAUDE.md`, `web/catalog.js` (+175 −1). Không đụng `cn/`, `specs/`, `sources/`, `quality-baseline.json`. |
| Tên cấp module trùng (script ngoài repo: mọi `function` / `const` / `let` thụt 2 ô trong catalog.js) | 455 tên, **0 trùng**, ở cả đầu PR và cây gộp main mới nhất. `sheetLabels` (3428, của #1544) chỉ còn một khai báo; `gsSheetLabels` một khai báo, một nơi gọi. |
| `node --check web/catalog.js` | đạt (đầu PR và cây gộp main 037f45d3) |

## 2. Chạy kiểm (Node 22.23.5, mỗi cây riêng)
| cây | verify.mjs | quality.mjs --check | `node --test suppliers/*.test.mjs` | web/test/spec-norm*.test.mjs |
|---|---|---|---|---|
| đầu PR d6f83b5c (đã gộp 3d78af17) | 0 lỗi (thoát 0) | đạt | 2.956 test, 2.954 qua, 0 hỏng, 2 bỏ qua | — |
| gộp thật `origin/main` 037f45d3 + d6f83b5c (merge-tree, cây dựng ngoài git) | 0 lỗi | đạt | 2.956 test, 2.954 qua, 0 hỏng, 2 bỏ qua | 255 / 255 qua |
Test mới `ncc-0-model-tiep.test.mjs` và `catalog-c.test.mjs` nằm trong hai lượt trên và qua. `quality-baseline.json` KHÔNG đổi trong PR, nên không có chuyện nới mốc.

## 3. spec-diff và so theo nội dung
- `node suppliers/spec-diff.mjs git:3d78af17 <cây PR>`: bản ghi 73.417 → 73.417, **0 đổi, 0 mất, 0 thêm**, ở 0 bảng; đảo vai 0 → 0; tự kiểm số 0; lớp chuẩn hoá spec-norm: 0 thông số đổi. Tổ máy `gensetsOf`: 1.700 → 1.987 = **0 đổi, 0 mất, 287 thêm**. "Chưa đọc được": bảng không cho bản ghi nào 4.536 → 4.401 (−135, vì 8 NCC nay có tổ máy); dòng "công suất rated không đọc được: để trống" 0 → 4, "prime lớn hơn standby: để trống cả hai" 4 → 5 (đều là dòng của tổ máy mới, để trống thay vì đoán).
- So lại theo NỘI DUNG (bỏ n / bảng / dòng, mọi trường còn lại, MỌI NCC, cả `fromSupplier` và `gensetsOf`): thêm **287**, mất **0**, đổi **0**; theo NCC dianbida 51, grupel 4, haut-power 67, kaichen-genset-jiangsu 6, liyu-power 38, mtu-rolls-royce 113, sevenpower-chengdu 1, stemac 7 (khớp từng NCC với số của soát lần 1). NCC khác: 0 thay đổi.

## 4. Top 30 trước / sau
`do-gop.mjs` (bidhist tải 2026-12-13 01:19 UTC, 1.630 doc, dùng CHUNG một bản cho cả hai cây; cn của mỗi cây): gốc `3d78af17` và nhánh `d6f83b5c`, đều 992 gói, 440 NCC, **1.132 lượt, 0 lượt lỗi**. `cmp` hai tệp kết quả (167.402.425 byte): **giống hệt**. Lý do giải thích được: `gensetsOf` "chưa nối Gợi ý" (ghi ngay trong dòng tóm tắt của spec-diff) và PR không đụng `candidates` / `modelFacts` / `cn/`, nên không dòng nào trong top 30 có thể đổi; không có dòng đổi nào cần giải thích.

## 5. Lưu ý còn mở (nguyên văn từ lần 1, không thêm không bớt, chờ Khoa)
- [TRUNG BÌNH] mtu-rolls-royce n101 (113 tổ máy): cùng model + mức mà khác kW theo nhiệt độ / mức khí thải, bản ghi không mang điều kiện (`20V4000 DS3000` rated 2790 (50°C) / 2800 (45°C); `20V4000 DS2800` standby 2790 (50°C) / 2800 (48°C)). Đề xuất: ghi điều kiện vào `other` / ghi chú, hoặc chỉ giữ dòng nhiệt độ chuẩn. Tổ máy chưa nối Gợi ý nên chưa ảnh hưởng xếp hạng.
- [THẤP] mtu "Data center continuous power" / stemac "COP" → `rated`: ánh xạ có chủ ý theo quy ước 20/11/2026.

## Việc cần làm
- Điều phối: #1562 có thể gộp (PR nháp, tự quyết); Khoa chọn mục TRUNG BÌNH ở trên nếu muốn xử lý trước khi nối tổ máy vào Gợi ý.
- Nếu `origin/main` đổi `web/catalog.js` thêm một tên cấp module trùng `gsSheetLabels` hay tên khác của PR, lỗi sẽ lại lặp (git không báo): CI chạy trên merge-commit mới thấy.

Cây đo và script (so theo nội dung, kiểm tên trùng): ngoài repo, không commit. Tái lập: `git merge-tree --write-tree origin/main d6f83b5c` → `node --check web/catalog.js` → `node suppliers/verify.mjs` → `node suppliers/spec-diff.mjs git:3d78af17 .` → `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs … --bidhist <tệp chung>`.
