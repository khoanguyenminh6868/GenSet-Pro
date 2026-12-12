# Trình cào: không giới hạn trang + tờ PDF trước trang web (12/12/2026)

**Kết luận:** phần trình cào của PR #1478 xong, chờ soát; KHÔNG merge, không đổi dữ liệu NCC. SHA cuối: xem dòng PR dưới.

- PR nháp #1478, nhánh `fix/crawl-chia-luot`, commit cuối 927723ef (6 mục của brief). `suppliers/ocr-sheets.mjs` đã rời PR (phiên khác giữ, lấy từ 8c91e640).
- Test: `node --test suppliers/*.test.mjs` 2.674 pass / 0 fail trên cloud (5 phút 43). `verify.mjs` 0 lỗi. `quality --check` không chỉ số nào xấu đi.
- Tờ PDF trước trang web (Khoa (a)): `preferSheet` trong `web/catalog.js` (cuối `fromSupplier`). Trên `cn/` hiện có: 98 số / 79 bản ghi /
  6 NCC đổi, 0 bản ghi mất / thêm, đảo vai 0. Danh sách đủ `uu-tien-pdf-doi.tsv` (98 dòng: NCC, n trang, bảng, dòng, vai, model, Hz,
  trường, số web, n tờ, số tờ, dòng web nguyên văn). 67 chỉ khác làm tròn (≤ 3 %), 31 lệch thật.
- Workflow (Khoa (b)): `supplier-crawl.yml` mặc định không giới hạn trang ở cả hai lượt, giữ `timeout 150m`; `ids` chạy riêng NCC,
  `merge-specs` chỉ gộp NCC đó.
- Bộ test số tràn / chống lặp bắt được lỗi thật: trang viết `www.` và không `www.` bị đọc hai lần → sửa bằng `urlKey`.
- `cao-thieu-ncc.md` (+ `.tsv`): 49 NCC có dấu hiệu cào thiếu, xếp theo lợi ích; chưa cào.

**Câu cần Khoa quyết:**
1. 31 số lệch thật giữa tờ và trang (longkai LG460C web 460 kW ↔ tờ 520 kW; endress ECP32 khối lượng 1.047 ↔ 1.809 kg, kích thước
   2230×1050×1423 ↔ 4671×2145×2680): theo luật (a) giữ số tờ. Đề xuất: giữ luật, soát tay 31 dòng trước khi merge (có thể tờ là
   bản khác của tổ máy: endress tờ ghi kích thước container).
2. Keypower không đọc được từ GitHub Actions (run 48946209507: 0 trang). Việc cào Keypower đầy đủ phải chạy ở máy khác máy Khoa
   có IP đọc được site, hoặc dùng bản tải sẵn trên máy Khoa (`genbid-work\keypower\cache\`, `--urls` + cache). Đề xuất: phiên Keypower
   dựng dữ liệu từ bản tải sẵn, không cào lại.
3. Cào lại 15 NCC nhóm 2–10 của `cao-thieu-ncc.md` trên Actions, mỗi NCC một PR dữ liệu nháp? Đề xuất: có, bắt đầu powerpack, koten-power.

## Chi tiết

### 1. ocr-sheets.mjs
`git rm` trong commit 927723ef; tệp còn nguyên ở 8c91e640 cho phiên OCR. Không tệp nào khác import nó.

### 2. Test số tràn + chống lặp (`suppliers/crawl-so-tran.test.mjs`, 9 ca)
- Dải số: `pageNo` / `sheetNo` / `nextPageNo` / `nextSheetNo` đi đúng 101…999 → 10001…19999 và 1001…1999 → 20001…29999; mọi số 0–40.000
  thuộc nhiều nhất một dải; 1–100, 1000, 2000–10000, 20000, 30000+ (Tìm NCC, BĐK, OCR, catalog, nơi SX, brochure) không thuộc dải nào.
- Cào thật (`crawl-specs.mjs --urls`, site giả 127.0.0.1) 905 trang có bảng: tệp 101–999 rồi 10001–10006; tệp 5, 1001, 1999, 20001, 2001,
  3001, 4001, 5001 còn nguyên; tệp trang cũ không dùng bị xoá.
- `merge-specs` (bản sao trong thư mục tạm): nguồn 10001+ / 20001+ vào hồ sơ như 101+ / 1001+; bảng + nguồn 2001 / 3001 giữ; tệp trang cũ
  102 / 10002 không bảng nào dùng bị xoá.
- Chống lặp: `crawlQueue` (một địa chỉ một lần dù thấy ở trang + sitemap, "/" cuối, `#0kva`, đã `skip`), `sitemapUrls` (lặp trong tệp,
  giữa tệp của index, `&amp;`, CDATA, host khác bỏ), `readSite` (mọi trang dẫn lại nhau theo 5 cách viết → mỗi trang mở một lần),
  `QUERY_GUARD` (phân trang vô tận dừng ở 300, báo "hơn 300 bộ lọc"), `PAGE_GUARD` (đặt `CRAWL_PAGE_GUARD=40`: dừng ở 40, báo "chạm chốt"),
  site lỗi hàng loạt dừng ở 4 × chốt.
- Lỗi tìm được: `bareUrl` không bỏ `www.` / `https` nên cùng trang đọc hai lần. `urlKey` (export) dùng ở hàng đợi, `readSite` và chỗ
  `crawl()` xét trang cũ chưa đọc tới. `crawl-queue.test.mjs`, `crawl-keep.test.mjs` vẫn xanh.

### 3. supplier-crawl.yml
- `max` mặc định `''` (trước `150`); lượt Chromium dùng cùng `max` (trước cứng `--max 60`). `${MAX:+--max "$MAX"}`: trống thì không truyền.
- Giữ `timeout -k 60 150m` mỗi lượt, `timeout-minutes: 340` của job, `CRAWL_SUPPLIER_MIN` 90 phút / NCC trong `crawl-specs`.
- `commit.sh`: `merge-specs.mjs $IDS` (trước gộp cả 440 hồ sơ ở mỗi lượt, kể cả yto / yuchai / kubota-japan đang lệch sẵn với `merge-specs`).
- Thử thật: run 48946209507 (`ids=keypower`, `render=false`) trên nhánh `crawl/thu-trinh-cao-1478` (nhánh thử, không PR, không merge).
  Kết quả: workflow chạy đúng (lượt Chromium bỏ qua theo `render=false`, lượt đọc thường không `--max`, `merge-specs keypower`,
  verify, "No changes."), nhưng `keypower: 0 trang đọc, 100 trang có bảng, 4428 dòng, giữ 100 trang cũ chưa đọc lại` sau 18 phút:
  www.keypower.com không trả trang nào cho máy GitHub Actions (log không ghi mã lỗi; bàn giao Keypower tải được cả 1.207 trang từ
  máy Khoa). Dữ liệu cũ giữ nguyên đúng luật "trang lỗi giữ bảng". Thử một NCC khác (powerpack) bị từ chối quyền ở phiên này: chưa
  chạy. Vậy trình cào không giới hạn trang CHƯA được thử trên site thật nào; chỉ có test trên site giả.

### 4. Tờ PDF trước trang web
- Chỗ quyết số là `web/catalog.js` (bản ghi → `build()` → candidates, bản chuẩn, quality); `merge-specs` chỉ gộp bảng (đổi thứ tự / xoá
  bảng ở đó làm mất số chỉ trang có và làm lệch các ngoại lệ khoá theo n), nên không sửa `merge-specs`.
- Luật: cùng NCC, vai, `keyOf(model)`, tần số (cả hai trống = cùng; một bên trống thì không xét). Số của chính bộ phận (`SPEC.scope`
  = vai) so theo model bộ phận; công suất + số tổ máy chỉ khi cùng model tổ máy. So theo dãy số (`numbersOf`; "2,100" = 2100,
  "9.5L" = "9.5", "9,46" ≠ "9.5"). Nguồn 2001+ không là tờ.
- Test `suppliers/uu-tien-pdf.test.mjs` (4 ca): thay số khác, giữ số trùng + chỗ chỉ web có, tổ máy khác cùng động cơ, khác / thiếu tần số,
  số viết khác chữ, dải tràn 10001+ / 20001+, nguồn 2001 không thắng.
- Đo (`spec-diff git:origin/main .`): 65.301 → 65.301 bản ghi, khác 79 (`power` 69, `disp bỏ` 6, `weight bỏ` 4, `dims bỏ` 4,
  `engPower bỏ` 2), chuẩn hoá 16 thông số đổi, note mới "ưu tiên tờ PDF" 0 → 98, mọi loại note khác y gốc.
- Hệ quả cần biết: bản ghi trang giữ mức chỉ nó có, nên một tổ máy có thể có prime từ tờ và standby từ trang ở hai bản ghi
  (longkai LG460C: tờ prime 520 kW / 650 kVA, trang standby 633 kVA / 506 kW < 520). Bảng 31 số lệch thật ở `uu-tien-pdf-doi.tsv`.
- Còn lọc tờ theo 1001–1999 cũ: `catalog.js` `sheetFormatOf` (`SHEET_FORMATS`, green-power / cgm), `volvo-penta.mjs` (xoá 101–1999 của chính
  nó). Chưa NCC nào vượt 999 tờ; đổi sang `isSheetNo` khi cần.

### 5. NCC cào thiếu
`nghiem-thu/cao-thieu-ncc.md` + `.tsv`.

### 6. CI
Xem trạng thái PR #1478 (ghi ở `trang-thai/trinh-cao.md`).
