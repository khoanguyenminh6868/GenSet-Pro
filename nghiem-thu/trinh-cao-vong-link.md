# Trình cào: vòng link powerpack, chuyển hướng sang host khác, trang đã gỡ (12/12/2026; việc từ `bo-doc-4-ncc.md`)

**Kết luận:** sửa cả 3 lỗi ở PR nháp **#1532** (`fix/trinh-cao-vong-link`, `0a2d0d97a40c886171c70c87b0d08f0520642ebb`, từ main
`3bcb7a2545a52e6893aee72f72bc50bba8249221`). Chỉ mã cào + test (`crawl-specs.mjs`, `crawl-datasheets.mjs`, test mới
`crawl-vong-link.test.mjs`, bẫy ở `suppliers/CLAUDE.md`); không đụng `web/catalog.js`, không đụng `suppliers/cn`.
- **powerpack**: gốc là `<base href="https://www.powerpackgenerator.com/">` trên mọi trang mà `linksOf` bỏ qua → "products/x.html"
  nối thành `/products/products/…`. Nay nối theo `<base>` (cả `datasheetLinks`) + chốt link TƯƠNG ĐỐI làm địa chỉ lặp đoạn nhiều hơn
  trang chứa nó và chính link. Không chặn: địa chỉ ghi đầy đủ, trang bắt đầu, trang cũ, sitemap, link trong trang đã có đoạn lặp thật.
- **Host khác** (pingchang → Aliyun): lỗi "chuyển sang host khác (<host>)", không lấy chữ / link, giữ bảng cũ (theo địa chỉ hỏi VÀ
  địa chỉ đích); mọi trang bắt đầu như vậy → DỪNG site. www / m. / http / https cùng tên miền không tính.
- **Trang đã gỡ** (ettes n106–118, elitech n163): chữ ghi dưới địa chỉ MỚI, trang đích đã đọc thì không đọc lại; dòng kết quả ghi
  ", N trang đã gỡ, chuyển về <url> (<địa chỉ cũ>…)"; bảng cũ không giữ (như trước, theo "không giữ trang cũ").
**Thử thật Actions, chỉ powerpack** (nhánh `thu-cao/vong-link-powerpack` `9e148e6cd916e7dbd9a818c6c8594c9cacc5ca6c`, đọc thường,
`--delay 1500`, không merge; run 48999065313 + 48999660545 có DEBUG): **131 trang đọc** (run cũ 48964093190: 4.032), **0** trang
`/products/products/`, **126 / 126** trang máy cũ đọc lại ở địa chỉ gốc (có pg1000-b), 4 × HTTP 404, không 401 / 403 / 429. Dữ liệu
không đổi ("1 trang có bảng, 4 dòng (ít hơn lần trước, giữ 4662 dòng cũ)", "No changes").
**Đo luật trên URL đã lưu** (440 NCC, 10.691 URL; không cào): lặp đoạn 4 URL → 0 đổi; host khác ở trang cào 5 URL → nay lỗi, giữ
bảng cũ; cùng trang nhiều số n 27 nhóm → chỉ shanhua 5 trang đổi (lưu 1 bản thay vì 2–3). Danh sách: `trinh-cao-vong-link.tsv`.
**Kiểm:** `node --test suppliers/*.test.mjs` 2.810 test 0 lỗi, `verify.mjs` 0 lỗi, CI #1532 (suppliers, server) xanh.
**Câu cần Khoa quyết (kèm đề xuất):**
1. powerpack vẫn KHÔNG cào mới được: `tablesOf` đọc trang máy (bảng dọc) ra 1 dòng ở mọi bản mã (126 / 126 tệp đã lưu) → bị bỏ theo
   luật "< 2 dòng"; hồ sơ dựng bằng bộ đọc dọc riêng (`specs-hold`). Đề xuất: **việc riêng** cho bộ cào lưu trang của NCC trong
   `specs-hold` dù < 2 dòng (bộ đọc dọc dựng bảng), chưa làm ở đây.
2. genpower-turkey n101 (`genpower.com`, website `genpower.com.tr`) và xingguang-jiangsu n120–123 (`starlightgenset.com`, website
   `jsxggx.com`) từng đến bằng chuyển hướng; nay chỉ GIỮ, không đọc lại. Đề xuất: PR dữ liệu thêm host đó vào `otherWebsites`
   (luật 18/11) sau khi kiểm nguồn là cùng công ty.
3. Trang chỉ đổi địa chỉ cùng máy (elitech `cummins-25kva` → `25kva-cummins`) cũng báo "trang đã gỡ" và bỏ bảng cũ; trang mới lưu số n
   mới. Đề xuất **giữ như vậy** (bộ cào không biết đích có cùng máy); ghép n theo quyết định 3 của `bo-doc-4-ncc` ở PR dữ liệu.
4. Thấy thêm (cũ, ngoài phạm vi): `bareUrl` bỏ "/" cuối rồi hỏi luôn địa chỉ đó → powerpack `/corporate/`, `/spare-parts/`,
   `/certificates/` thành 404. Đề xuất việc nhỏ riêng: hỏi đúng địa chỉ như viết, chỉ dùng `urlKey` để so.

## Chi tiết

### Cách đo (script ở scratchpad phiên, không commit)
- `do-url.mjs <repo> <tsv>`: mọi URL của `cn/<id>.json` sources, `specs/`, `datasheets/`, dòng "URL:" của `sources/<id>/*.md`.
  (A) `repeats(path) > 0`; (B) host (bỏ www. / m.) không thuộc `websitesOf` và là trang cào (n 101–999, 10001–19999); (C) một `urlKey`
  ở > 1 tệp trang cào.
- `pp-links.mjs`: `linksOf` main ↔ nhánh trên HTML thật của powerpack (lượt thử run 48989894759, nhánh `thu-cao/pingchang-chu`).
- `pp-tables.mjs`: `tablesOf` của 4 bản `crawl-specs.mjs` gần nhất trên 126 tệp `sources/powerpack/1xx.md`: luôn 1 dòng / trang.

### Từng nhóm URL đổi cách xử lý (`trinh-cao-vong-link.tsv`)
- **A lặp đoạn (4, 0 đổi)**: huipu-power n2 `/about-us/about-us/` (nguồn chọn tay, là trang bắt đầu, không qua `linksOf`); krauter
  n2001–2003 `/assets/Uploads/Uploads/…pdf` (Tìm NCC). Không URL trang cào nào có đoạn lặp → chốt không bỏ trang nào đã lưu.
- **B host khác (5)**: genpower-turkey n101, xingguang-jiangsu n120–123. Trước: chữ của host đích được lưu như trang của site. Nay:
  lỗi, bảng cũ giữ (`carryOver` khớp địa chỉ đích), không đọc lại. pingchang không có trong nhóm vì lượt 12/12 đọc 0 bảng (chữ cũ còn).
- **C cùng trang nhiều n (27)**: shanhua 5 trang (`/power-range/…`, 101/106/113…, cùng Accessed 2026-10-28, chỉ khác khối tin
  tức) = một lượt đọc trang đích nhiều lần qua chuyển hướng → nay 1 bản. 22 nhóm còn lại (camda 1, koten 5, lees 1, nenjo 1,
  pauway 8, rise-power 5, world-power 1) có hai ngày Accessed khác nhau (bản cũ + bản mới của PR dữ liệu / lượt trước) → luật mới không đổi.

### Lượt thử powerpack
- Run 48999065313: "powerpack: 131 trang đọc, 1 trang có bảng, 4 dòng (ít hơn lần trước, giữ 4662 dòng cũ), lỗi: 4 × HTTP 404";
  `merge-specs` bỏ qua powerpack (`specs-hold`); "No changes".
- Run 48999660545 (DEBUG + `probe/pp-vong.mjs`): 131 trang "+" = 126 trang máy `/…-diesel-generator-pgNN-x.html` + diesel-generators,
  trang chủ, light-towers, voltage-stabilizers, synchronization-systems; 4 "x" = 404. Trang pg20-b / pg1000-b: 136 dòng chữ,
  `tablesOf` 1 bảng 1 dòng ("| 400V, 50 Hz | 18 kVA / 14,4 kW | 20 kVA / 16 kW"); bảng 37 dòng của `specs/` là của bộ đọc dọc.

### Test mới (`crawl-vong-link.test.mjs`, 12 ca)
`baseOf` (tuyệt đối / tương đối / trống / hỏng); `repeats`; `linksOf` có `<base>`; không `<base>`: chặn lặp nhưng giữ địa chỉ đầy đủ,
link tự ghi lặp, link cùng thư mục của trang có đoạn lặp thật, đoạn trùng tên không liền nhau; site giả kiểu powerpack (có / không
`<base>`); host khác ở trang bắt đầu (dừng site, không hỏi trang cũ / sitemap) và giữa chừng; www / http / m. không tính; giữ bảng cũ
lưu dưới host đích; trang đã gỡ (báo, ghi dưới địa chỉ mới, đọc đích một lần; trang mới chuyển hướng không báo); `movedText`.
