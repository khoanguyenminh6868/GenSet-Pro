# Test giao diện web

- `static.test.mjs` — kiểm tĩnh `web/index.html` (không cần trình duyệt): không có hai `function` trùng tên ở cấp ngoài
  cùng, mọi màn của `navSnap` có trong `navRestore`, `SHOW_SRC = false`, thứ tự mặc định. `node --test web/test/static.test.mjs`.
- Playwright trên `index.html` thật (job `web` của `.github/workflows/test-web.yml`, chỉ khi đụng `web/**`):
  - `smoke.spec.mjs` — danh sách gói theo tab, mở gói và các tab, Nhà cung cấp, Nhà thầu, Danh mục, Chủ đầu tư, Back, không
    câu trích nguồn nào lộ ra, thao tác ghi đổi `updated_at`.
  - `price.spec.mjs` — Báo giá NCC, tỷ giá + thuế dùng chung (`quote/_cost`), Chi phí phát sinh, giá vốn, bảng lợi nhuận kỳ
    vọng, báo giá cũ > 180 ngày, Sổ báo giá.
  - `requests.spec.mjs` — các nút gửi yêu cầu cho bot (Phân tích, Gợi ý cấu hình, Tìm NCC, Gợi ý giá, Lấy tệp), "đang chờ",
    "máy bot tắt" (nhịp tim > 3 phút).
  - `files.spec.mjs` — YCKT tiếng Anh, Đối chiếu TLKT, Tạo HSDT, Đối chiếu HSDT: đọc tệp PDF / DOCX / XLSX, gửi yêu cầu, hiện
    kết quả, tệp PDF / Word tải về có nội dung.
  - `mobile.spec.mjs` — điện thoại 390×844 có cảm ứng: thẻ gói, ghi chú, Back 4 bước, bảng rộng cuộn ngang, không tràn ngang.
  - `lam-ro.spec.mjs` — Tổng quan, mục Làm rõ HSMT (`lamro/<TBMT>`): nội dung, tệp mở đúng địa chỉ, không có thì không hiện.
  - `back-link.spec.mjs` — Back khi trang mở thẳng bằng link (`#goi/…`, `#cdt/…`, `#nha-thau`, `#nha-cung-cap`, `#dong-co`),
    máy tính và điện thoại: Back về màn của link, rồi danh sách, rồi vẫn ở trang.
  - `back-forward.spec.mjs` — Forward của trình duyệt sau Back từ link thẳng (5 link × máy tính / điện thoại), cả khi Back hết về trang chủ; Forward khi không còn mục kế; bước mới xoá nhánh Forward.
  - `file-transfer.spec.mjs` — tệp báo giá NCC (Upload, mở / tải về, xoá) và tệp HSMT / dự án (tải về, xem PDF, tải tay lên, bỏ tệp); `genbidFetch`, kho tạm, `/api/quote`, kho `assets` đều giả dựng trong ca.
  - `cat-saved.spec.mjs` — danh mục dựng ở luồng nền (`catalog-worker.js`) và giữ trên máy: F5 không dựng lại, NCC đổi thì dựng lại, không có worker thì trang tự dựng.
  - `misc.spec.mjs` — bộ lọc cột / thứ tự tạm, xoá gói, tạo dự án, chi tiết Danh mục, giao diện sáng / tối, `_lite` + `db.full`.
  - `spec-std-loi.spec.mjs` — màn Thông số khi bản chuẩn (spec_std) không dùng được: tải lỗi 401 / 403 / 500 / 502 (in mã), quá hạn 30 s (nhóm / dấu / mã đọc, fake-shim mô phỏng), lỗi ném sau khi tải xong, mảng rỗng, dấu lạ / đổi / ahead, tải một phần, tải lại trang thử lại; mỗi ca đòi đường cũ + câu lý do đúng. `shim-specstd.test.mjs` (node, không trình duyệt) chạy ba hàm tải của `shim.js` THẬT với fetch giả (kể cả hạn chờ từng yêu cầu, hằng rút ngắn); `api/test/specstd-loi.test.mjs` các đường lỗi của `api/specstd.js` và `?kind=specstd-meta`.
  - `spec-std-bdk.spec.mjs` — mục Thông số của bộ điều khiển theo bản chuẩn (man-thong-so-bdk): một lượt tải 41 trường, ba nhóm cũ + khối "Bảo vệ, hiển thị" (tên chuẩn + mã ANSI, nhóm con, tên nguồn, bool không lặp, tên kép 81O/U, dòng riêng "Dừng khẩn", "Tên khác" và cả dòng Cảnh báo gập sẵn — bấm mới mở, io / hoà tối đa), giá trị khớp bản chuẩn, model không dữ liệu không có mục, ô chọn Thông số, bản chuẩn lỗi; desktop 1280 và mobile 375 (chữ không vỡ, không tràn ngang). `BDK_SHOT=<thư mục>` thì chụp ảnh khối thứ tư.
  - `danh-muc-bdk-doi.spec.mjs` — màn Danh mục, bộ điều khiển NCC ghi không có số trong bản chuẩn: tra đời / biến thể như tab Tổ máy (một đời: số + câu "số của datasheet X, cần hỏi lại NCC", cả ô tóm tắt; nhiều đời: liệt kê gập sẵn, không chọn).
  - `tab-to-may.spec.mjs` — tab Tổ máy của Danh mục (tab-to-may): danh sách mọi NCC từ danh mục (đếm, lọc công suất theo mức), chi tiết từ bản chuẩn THẬT của các NCC trên trang (`standardOf` + cắt như `api/specstd.js`) đủ mọi mục, bản trần / vỏ, nguồn [n], dải chỉnh điện áp, bấm sang tab Động cơ; mục Tổ máy của hồ sơ NCC (cùng bảng, bấm mở chi tiết, "← NCC"); bản chuẩn khác dấu / máy chủ lỗi; điện thoại 390 + máy tính, sáng / tối. `TM_SHOT=<thư mục>` thì chụp ảnh.
  - `tang-toc-to-may.spec.mjs` — tab Tổ máy nhanh (tang-toc-to-may): gõ nhanh chỉ vẽ một lần và là kết quả của chữ cuối (chữ cũ không đè), gõ rồi mở ngay một dòng thì hẹn vẽ không đè chi tiết, mọi bộ lọc × kiểu sắp = cách cũ `sortRows(rows.filter(matches))` tính ở Node, "← Danh sách" và Back giữ bộ lọc + chỗ cuộn; máy tính và điện thoại 390.
  - `to-may-bdk.spec.mjs` — khối "Thông số bộ điều khiển" của chi tiết tổ máy (to-may-bdk): ô hai bộ "một trong hai, theo nguồn", đời NCC không ghi → datasheet đời có tờ hãng + "cần hỏi lại", chỉ hãng / không nhận ra / không ghi, NCC hãng vừa sửa, lỗi 503, 390 px. `BDK_TM_SHOT=<thư mục>` thì chụp ảnh.
  - `to-may-hien-ngay.spec.mjs` — tab Tổ máy hiện ngay (to-may-hien-ngay, sửa soát #1633): ba số (mở lần đầu / tổ máy chưa từng xem / sau F5), doc bộ phận đổi ở nhóm updated_at cuối vẫn tải (dữ liệu dạng DB), mở từ kho mà dấu đổi → "đang đăng", NCC vừa sửa, đang đăng, đồng bộ lỗi, 401 / 403 xoá kho, kho thiếu store, 390 px; mạng chậm giả lập `patch.specstdDelayMs` (`HIEN_NGAY_DELAY`). `HIEN_NGAY_SHOT=<thư mục>` thì chụp ảnh.
  - `ba-viec-man-hinh.spec.mjs` — (1) chi tiết Tổ máy hiện đủ dòng tờ riêng (repower-gas 35 dòng gập / mở hết, kaichen một phần), 0 yêu cầu mạng khi mở; (2) Gợi ý cấu hình → chi tiết Tổ máy đúng NCC + model, Back / Escape về Gợi ý (cả khi danh mục dựng sau lượt bấm), không tìm được thì hồ sơ NCC (superadmin / thành viên); (3) "Bảng gốc từ website" cuối hồ sơ chỉ superadmin, NCC 0 tổ máy (abz-power); `findRow` theo động cơ; máy tính + điện thoại 390. `BVMH_SHOT=<thư mục>` thì chụp ảnh.
- `serve.mjs` — server thử: phục vụ `web/`, thay `/shim.js` (Supabase) bằng `fake-shim.js` (DB trong bộ nhớ, ghi lại mọi lần
  ghi ở `window.__gb.writes`, yêu cầu gửi bot ở `window.__gb.api`), nạp `fixtures/seed.json`, bỏ thẻ script supabase-js.

## Chạy cục bộ (Windows)
```
cd web/test
npm ci
node serve.mjs 4317            # xem bằng Browser pane: http://127.0.0.1:4317/ , #goi/IB2600586587 ...
$env:PW_CHANNEL="msedge"; npx playwright test   # dùng Edge có sẵn (máy này không tải được chromium của Playwright)
$env:PW_PORT="4391"            # cổng khác khi 4317 đang bận (worktree khác đang chạy server thử)
```

## Chạy trên Claude Code cloud
`npm ci` rồi `npx playwright test`, KHÔNG chạy `npx playwright install` (không tải được). Máy cloud có sẵn Chromium ở
`/opt/pw-browsers` nhưng là bản của Playwright khác (vd. 1243, dự án 1.64.1 cần 1248): `playwright.config.mjs` tự tìm tệp chạy
ở đó và dùng qua `executablePath`. Muốn dùng tệp khác: `PW_CHROMIUM=/đường/dẫn/chrome`.

## Dữ liệu
- `fixtures/seed.json` do `fixtures/make-seed.mjs` dựng từ `genbid-work\doc-cache` (analysis, configmatch, bidhist), 5 NCC
  của `suppliers/cn` và lượt hồi quy T4 `suppliers/fixtures/runs/IB2600586587` (Giá gợi ý). Dựng lại:
  `node web/test/fixtures/make-seed.mjs` rồi xem diff. Không đưa giá vốn, báo giá NCC (`quote/*`), token, email vào đây
  (repo công khai). Câu trích nguồn được gắn tiền tố `SRCQ_` để test `SHOW_SRC` phát hiện nếu lộ ra. Gói đang mở là gói giả
  `IB2699…`, ngày đóng thầu 2030 để test không phụ thuộc giờ hệ thống. Đổi gói mẫu thì sửa bảng `TAB` ở đầu `smoke.spec.mjs`.
- Dữ liệu riêng của một ca: `test.use({ patch: { colls, full, scratch } })` (xem đầu `fake-shim.js`): trộn tài liệu vào seed
  (null = bỏ), bản đầy đủ cho `db.full` của tài liệu `_lite`, `scratch: "fail"` để trang tự đọc chữ trong tệp,
  `failSet: ["tracked", "deleted"]` để `set()` của các collection này ném lỗi mất kết nối.
- `fixtures/fake-data.mjs` — dữ liệu BỊA: báo giá, tỷ giá, chi phí, 60 gói lịch sử (giá trúng 0,80 / 0,90 / 0,98 giá gói)
  để đường xác suất thắng tính được bằng tay. Số mong đợi tính từ công thức của `web/bidprice.js`.
- `fixtures/real-api.mjs` — cho yêu cầu trang gửi đi qua handler thật `web/api/webreq.js` (Supabase giả của
  `web/api/test/harness.mjs`): kiểm trường nào bot thật sự nhận.
- `fixtures/files.mjs` — tệp mẫu nhỏ (PDF viết tay, DOCX, XLSX) và đọc lại tệp trang xuất ra (pdf.js legacy, mammoth).

## Thư viện CDN
`fixtures.mjs` chặn mạng ngoài; thư viện của `LIBS` trong `index.html` (jsPDF, docx, xlsx, pdf.js + worker, mammoth) và
phông DejaVu (`/_blob/<id>`, `ITALIC_URL`) được trả từ `node_modules` (devDependencies cùng phiên bản), nên SRI của trang vẫn
được trình duyệt kiểm. Đổi phiên bản trong `LIBS` thì đổi cả `package.json` và bảng `LOCAL` trong `fixtures.mjs`.

## Bẫy
- Thông báo (`toast()` của trang) là một thẻ `.toast` riêng cho mỗi lần, sống 2,6 giây: khẳng định bằng `.last()` (thẻ mới nhất),
  không `.first()`. Hai thông báo nối nhau thì `.first()` là thẻ cũ tới khi nó tự xoá, thẻ mới chỉ còn là `.first()` trong đúng
  khoảng cách giữa hai lần; đo 23/11/2026: cách 50 ms đỏ 5/5, 150 ms đỏ 2/5, ≥ 250 ms 0/5 (`.last()` 0/35).
- `page.clock.setFixedTime` làm giờ đứng yên: `updatedAt` của hai lần lưu liền nhau trùng nhau nên khung chi tiết không vẽ
  lại. Dùng `page.clock.install({ time })` (giờ chạy tiếp). Đồng hồ giả còn làm lệch mốc 3 giây của "Đã gửi yêu cầu phân
  tích": chỉ cài giờ cho ca cần ngày cố định (báo giá cũ, nhịp tim bot, mã dự án).
- Hàm trong `index.html` không phải biến toàn cục: không gọi được từ `page.evaluate`; đọc qua giao diện hoặc `window.__gb`.

Lỗi tìm thấy để ở `test.fixme` (không làm đỏ CI): xem `genbid-work\dieu-phoi\nghiem-thu\test-t7.md` và `test-h2-web.md`.
