# Script tạm đo nhiên liệu (01/12/2026), không vào nhánh mã

Chạy trên checkout `main` (e2a30df8). `REPO=<thư mục repo> node nl1.mjs <thư mục ra>` rồi nl4 (đối chiếu), nl6 (cờ phương án), nl12 (gắn số dòng nguồn).
Mọi đường dẫn `out/` trong script là thư mục ra. Thứ tự: nl1 → nl3 → nl4 → nl6 → nl12; nl2 (hiện trạng bản ghi / bản chuẩn); nl5, nl10, nl11, nl13, nl14 (phụ).

Đo top 30 (gói xăng): worktree tạm từ `main`, chèn MỘT dòng vào `web/catalog.js` ngay sau dòng gán `o.fuel` của `fromSupplier` (`else if (globalThis.__FUELTAB && ...) { o.fuel = "diesel"; o.fuelFrom = "A"; ... }`),
`preload.mjs` đọc `GENBID_FUELTAB` (JSON khoá `ncc|n|bảng` hoặc `ncc|n|bảng|khoá-động-cơ`); `mktab.mjs` / `mkO5.mjs` / `mkB.mjs` sinh JSON từng phương án;
`node --import preload.mjs suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out.json> --bidhist <tệp>` rồi `so-run.mjs base.json X.json`.
Tệp bidhist con (`hs.mjs`, `hs2.mjs`) lọc từ bản chụp có sẵn `dau-vao/cyl-ky/bidhist-snap.json` (không gọi mạng); tệp con có chữ HSMT nên KHÔNG đưa vào repo.
