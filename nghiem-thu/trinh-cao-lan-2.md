# Trình cào lần 2 (PR #1478): bỏ preferSheet, ghi lý do tải hỏng, dừng site sớm (12/12/2026)

**Kết luận:** xong 4 mục của brief. PR nháp #1478, nhánh `fix/crawl-chia-luot`, SHA cuối **ed99765ff3b8a9f43c854c5e4df574d1f31402d7**
(commit 8042cccb + gộp origin/main 95f29b28). KHÔNG merge. **Không đổi dữ liệu**: spec-diff toàn bộ 65.301 → 65.301, 0 đổi.

- `preferSheet` + `uu-tien-pdf.test.mjs` + đoạn CLAUDE.md đã rời PR; `web/catalog.js` = main + `isPageNo` / `isSheetNo` (cho
  `sheetFormatOf`, xuất ra `GenbidCatalog`). Mã `preferSheet` giữ ở nhánh `feat/uu-tien-pdf` = 927723ef (không PR).
- Lý do tải hỏng: dòng kết quả `crawl-specs` / `crawl-datasheets` ghi "lỗi: N × <loại>" (HTTP xxx, hết giờ kết nối, hết giờ chờ trang,
  DNS, TLS, từ chối / ngắt kết nối…, mã lấy cả ở `e.cause.code`) và "DỪNG <host>: <vì sao>".
- Trang đầu không trả lời → hỏi lại sau 10 s rồi 30 s; vẫn không → dừng site (không sitemap, không hỏi trang cũ, bảng cũ giữ).
  401 / 403 / 429 không hỏi lại; 429 dừng site; 20 trang liền hỏng dừng site. Keypower lần 1 với mã mới: ~1 phút thay vì 18 phút.
- Workflow: NCC trong `ids` mà mọi lượt đọc 0 trang → bước "Check every supplier named read pages" ĐỎ (dữ liệu cũ đã commit).
- N6: `makerAlts`, `sheetFormatOf`, `volvo-penta.mjs` dùng hàm dải số chung; `crawl-datasheets` có chốt giờ + 3.000 link, báo CÒN,
  link theo `urlKey`; sitemap bị cắt thì báo; hết dải 19999 / 29999 thì ném lỗi.
- Run 48946209507 lần 2 (08:12–08:38 UTC, mã lần 1): keypower **5.000 trang đọc, 2.788 trang có bảng, 20.599 dòng** (main: 100 trang,
  4.428 dòng), "giữ 14 trang cũ chưa đọc lại, CÒN 149 link chưa đọc (chạm chốt 5000 trang)". Commit 61bd8f6a trên nhánh thử
  `crawl/thu-trinh-cao-1478` (không PR), verify ở nhánh đó 440 bản ghi 0 lỗi. Lần 1 và lần 2 cùng image ubuntu-26.04, khác máy.
- Test (nhánh đã gộp main): suppliers 2.689 (2.687 pass, 2 skip, 0 fail); bot 229 (228 + 1 skip); web static + shim 33 pass;
  `verify.mjs` 0 lỗi. CI trên ed99765f XANH: suppliers, web, server, spec-diff.
- Lệch quy tắc phiên: một lần sửa `config-bot.mjs` / `volvo-penta.mjs` bằng script python (heredoc) thay vì Edit; nội dung đã soát
  lại trong diff (2 dòng + 1 import), các sửa sau đều bằng Edit.

**Câu cần Khoa quyết:**
1. Dữ liệu keypower lần 2 (61bd8f6a, 20.599 dòng / 2.788 trang) thành PR dữ liệu nháp? Đề xuất: **có, ở phiên riêng**, soát trước
   (so bản ghi với main, xem 5.000 trang có phải trang máy thật hay bản sao ngôn ngữ / lọc), không merge thẳng từ nhánh thử.
2. Keypower chạm `PAGE_GUARD` 5.000 (149 link còn lại): nâng chốt? Đề xuất: **chưa**, quyết sau khi soát (1) cho biết vì sao bàn giao
   Keypower trên máy Khoa chỉ 1.207 trang mà Actions đọc 5.000.
3. Lượt chạy đỏ chỉ khi NCC đọc 0 trang ở MỌI lượt (một lượt 0 trang là cảnh báo, vì lượt Chromium có thể đọc được site lượt thường
   không đọc). Đề xuất: giữ như vậy.

## Chi tiết

### 1. Bỏ preferSheet
- `git checkout origin/main -- web/catalog.js`, rồi thêm `isPageNo` / `isSheetNo` (bản sao của `crawl-specs.mjs`, trình duyệt không
  import được) cạnh `sheetFormatOf`, xuất trong `api`. Test `crawl-loi.test.mjs` so hai bản trên mọi số 0–40.000.
- `git rm suppliers/uu-tien-pdf.test.mjs`; xoá gạch đầu dòng "Tờ PDF trước trang web" ở `suppliers/CLAUDE.md`.
- `git push origin 927723ef:refs/heads/feat/uu-tien-pdf` (mã preferSheet đầy đủ + test + CLAUDE.md của lần 1).

### 2. Lý do tải hỏng
- `failOf(e)` (`crawl-specs.mjs`): "HTTP 403" → `{kind: http}`; `fetch failed` + `cause.code` → `{kind: conn, label}`:
  UND_ERR_CONNECT_TIMEOUT / ETIMEDOUT = "hết giờ kết nối", HEADERS / BODY_TIMEOUT và TimeoutError của `AbortSignal.timeout(25000)` =
  "hết giờ chờ trang", ENOTFOUND / EAI_AGAIN = "DNS", CERT_* / ERR_TLS_* / UNABLE_TO_* = "TLS", ECONNREFUSED, ECONNRESET /
  UND_ERR_SOCKET, EHOSTUNREACH. Chỉ nhận mã dạng chữ (DOMException có `code` số 23).
- `readSite` trả `fails` (Map loại → số trang hỏng hẳn; trang trả lời ở lần thử lại không tính), `ended`, `sitemapCut`.
  `resultLine` giữ đầu dòng "<id>: N trang đọc" (workflow đọc), thêm ", lỗi: …", ", DỪNG <host>: …", ", CÒN …", sitemap.
- Dừng site: chưa trang nào trả lời mà lỗi kết nối → hỏi lại theo `CRAWL_RETRY_MS` (mặc định "10000,30000") rồi dừng; 429 dừng;
  `CRAWL_FAIL_IN_A_ROW` (20) trang liền không trả lời / 401 / 403 / 429 dừng; 404 / 410 là "site có trả lời" (đếm lại).
  `--urls` (không theo link) giữ luật cũ: 403 / 429 dừng danh sách.
- Keypower lần 1 (suy từ thời gian, log không có mã): ~103 lượt × 10,5 s ≈ 18 phút khớp hết giờ kết nối 10 s của undici. Với mã mới:
  3 lượt × 10 s + nghỉ 10 s + 30 s ≈ 70 s, rồi "DỪNG www.keypower.com: trang đầu không trả lời (hết giờ kết nối (…), thử 3 lần)",
  bảng cũ 100 trang giữ, lượt chạy đỏ. Lỗi thật của lần 1 không đo lại được (máy đó không còn).
- `crawl-datasheets`: `readSheets` (tách khỏi `crawl` để test) cùng luật theo host; `sheetLine` ghi lỗi / DỪNG / "CÒN N link + M trang".
  `_scans.json` chỉ thay mục của NCC đọc hết (không hỏng, không còn link / trang).

### 3. N6
- `config-bot.mjs` makerAlts: `!CAT.isSheetNo(Number(x.n))` (trước `>= 1001 && < 2000`).
- `catalog.js` `sheetFormatOf`: `isSheetNo(+t.n)`.
- `volvo-penta.mjs`: import từ `crawl-specs.mjs`; đánh số bằng `nextPageNo` / `nextSheetNo`; xoá tệp cũ theo `isPageNo || isSheetNo`.
- `crawl-datasheets`: chốt `CRAWL_SUPPLIER_MIN` (90) phút + `CRAWL_LINK_GUARD` (3.000) link; link đếm một lần theo `urlKey`
  (trước theo URL thô, và `left` đếm trùng mà không in).
- `sitemapUrls`: thuộc tính `cut` (không liệt kê, mảng vẫn so bằng như cũ): "bỏ N tệp sitemap sau 5 tệp đầu", "bỏ N địa chỉ sitemap
  sau 5000"; `readSite` → dòng kết quả.
- `pageNo` / `sheetNo` / `nextPageNo` / `nextSheetNo`: quá 19999 / 29999 ném "hết dải số …: không ghi gì" (NCC đó ra dòng "lỗi …",
  không ghi tệp). Hiện không tệp nguồn nào ≥ 10000 trên main (đã quét `suppliers/sources`), nên mọi chỗ đổi không đổi kết quả.

### 4. Chứng minh không đổi dữ liệu
- spec-diff `git:origin/main .` trước và sau khi gộp main: 65.301 → 65.301, khác 0, chỉ cũ 0, chỉ mới 0, đảo vai 0 → 0, tự kiểm 0,
  chuẩn hoá 0 thông số đổi, mọi loại note y gốc, gensetsOf 1.700 → 1.700 0 đổi.
- Test: xem tóm tắt. Test mới `suppliers/crawl-loi.test.mjs` 11 ca: `failOf` (cả lỗi thật ECONNREFUSED), thử lại có giãn cách,
  trang đầu trả lời ở lần thử lại, 401 / 403 / 429 / 404, `inARow`, sitemap cắt, dòng kết quả, cào thật trên site giả ngắt mọi kết
  nối (trang đầu hỏi đúng 3 lần, 100 trang cũ không hỏi, bảng cũ giữ, dòng kết quả có lý do), `readSheets`, hai bản dải số khớp.
  `crawl-so-tran.test.mjs` sửa ca dải số: hết dải thì ném lỗi.
- Bước workflow mới thử tại chỗ trên tệp pass giả: keypower 0 trang → error + summary, NCC không có dòng → error, một lượt 0 → warning.

### 5. Run 48946209507 lần 2
- Job 150557776914, 08:12:09–08:38:48 UTC, Pass 1 26,5 phút, Pass 2 bỏ (render=false). Dòng kết quả nguyên văn:
  `keypower: 5000 trang đọc, 2788 trang có bảng, 20599 dòng, giữ 14 trang cũ chưa đọc lại, CÒN 149 link chưa đọc ở https://www.keypower.com/ (chạm chốt 5000 trang)`.
- `merge-specs keypower`: "1 nhà cung cấp có bảng cấu hình, 15955 dòng model". Commit 61bd8f6a "Nhà cung cấp: cào lại bảng thông số
  (đọc thường: keypower)" trên `crawl/thu-trinh-cao-1478`: 2.015 tệp (1.284 tệp nguồn 10001+), `specs/keypower.json` 2.893 bảng.
- Lần 1 (job 150542528163, 07:18–07:37): `keypower: 0 trang đọc, 100 trang có bảng, 4428 dòng, giữ 100 trang cũ chưa đọc lại`.
  Cùng mã, cùng image: khác nhau chỉ ở máy chạy (IP), đúng như workflow OCR cùng giờ tải được ở runner khác.
- Nghĩa là trình cào không giới hạn trang ĐÃ chạy trên một site thật: thứ tự hàng đợi, đánh số 10001+, giữ trang cũ, báo CÒN đều
  hoạt động; chốt 5.000 trang bị chạm.
