# Chủ đầu tư: yêu cầu kỹ thuật gói đang mở (PR A) + thông tin đơn vị hằng tháng (PR B) — 12/12/2026

**Kết luận:** hai PR NHÁP, chưa merge, test xanh ở máy cloud; PR A CI xanh, PR B chờ CI (xem `trang-thai/chu-dau-tu-thang.md`).
- **PR A #1497** (`claude/cdt-yeu-cau-mo`, base `main` sau khi #1488 merge): mục "Yêu cầu kỹ thuật hay gặp" lấy thêm Phân tích
  (bản lite trang đã tải) của gói ĐANG MỞ. Mỗi gói một lần; ghi số gói đang mở / đã đóng có chữ; gói đang mở chưa có Phân
  tích (chưa chạy, lỗi, rỗng) ghi "N gói đang mở chưa có Phân tích", bấm ra gói. Không tải thêm; tự tính lại khi Phân tích về.
- **PR B #1501** (`claude/cdt-thong-tin-thang`): bot `genbid-sync.js investors` đọc trang công khai muasamcong "Tổ chức, cá
  nhân được phê duyệt" → `investor/<mã>` (+ ngày lấy, link nguồn); lịch trong `GenBid-Bot.ps1`; màn hiện địa chỉ, ngày lấy,
  link nguồn, mục "Thông tin đơn vị".
- **Đọc trang thật** (GitHub Actions, nhánh thử `claude/thu-cdt-muasamcong`, chỉ đọc, KHÔNG ghi Supabase): chính mã bot đọc
  5 mã → 4 đơn vị đủ trường (MST, mã z…, đơn vị hành chính), 1 mã không tồn tại → `notFound`; ~15,6 s / đơn vị; không gặp
  xác minh. Cấu trúc trang KHÔNG bịa: lấy từ phản hồi thật (`lookup-orgInfo`, `org/get-detail-info`, `get-area-by-code`,
  `categories-by-cat-type`, `get-business-type-list`).
- **Ước lượt đầu:** 765 mã (407 MST, 358 mã z…, đếm trên bidhist thật 1.573 gói máy phát) × 15,6 s ≈ **3,3 giờ** (≈ 10 lượt
  20 phút, rải trong ngày làm việc đầu tháng). **Supabase:** ≈ 0,7–0,9 KB / doc → **≈ 0,6 MB**; trang tải khi mở màn lần đầu.
- **Không cần SQL / RLS:** thành viên đọc mọi `coll` (như bidhist); ghi chỉ bot (service role). Thêm `investor`,
  `investorround` vào danh sách ghi / đọc của `api/ingest.js`, `api/requests.js`.
- **Thông tin cá nhân:** không chép `repName` / `repPosition` / `repFullname` / `userName`, số di động, email (test kiểm).
  Lượt thử 2 và 3 trên Actions lỡ in ra log tên người đại diện của 1 đơn vị và tên 1 cá nhân của danh sách nhà thầu mặc định:
  đã XOÁ log hai lượt đó (`DELETE …/runs/{id}/logs`); lượt 4 (mã bot) chỉ in doc đơn vị.
- **Sự cố bắt được khi đo thật:** bản đầu truyền tên gói cho `isGenset` (hàm nhận đối tượng) → 0 mã; đã sửa + hàm thuần
  `investorCodesOf` có test.

## Câu cần Khoa / điều phối quyết
1. **Làm mới bản cũ:** brief ghi "tháng sau lấy chủ đầu tư mới + bản cũ hơn 30 ngày"; bộ nhớ main #1496 ("đính chính", Khoa
   12/12) ghi "KHÔNG cập nhật lại toàn bộ hằng tháng, lấy một lần, sau đó chỉ chủ đầu tư mới". Em làm theo #1496; làm mới >
   N ngày là biến `GENBID_INVESTOR_REFRESH_DAYS` (mặc định 0 = tắt). **Đề xuất: giữ tắt**; muốn bật thì đặt 30 trên máy +
   Vercel (sandbox), không cần sửa mã. (Không nhắn được điều phối: `send_message` bị từ chối vì phiên điều phối chạy trên máy.)
2. **Bộ nhớ #1496 còn câu "yêu cầu kỹ thuật … dữ liệu nguồn không tự mới thì bot tự bù mỗi tháng":** PR A KHÔNG làm phần bù
   (bù = chạy Phân tích cho gói đang mở chưa có = Claude / AI, tốn lượt). **Đề xuất:** để Khoa bấm Phân tích như nay; nếu cần
   bù tự động thì là việc riêng.
3. **Gói của danh sách Sync không mang `investorCode`** (5 / 5 gói đang mở): chủ đầu tư chỉ có gói đang mở thì chưa lấy được
   thông tin. **Đề xuất:** việc sau — thêm `investorCode` vào `search-extract.js` (trang tìm kiếm có trường này như bidhist).
4. **Link nguồn ngoài `SHOW_SRC`:** brief cho hiện link trang đơn vị; đã ghi ngoại lệ vào `web/CLAUDE.md` (chỉ link
   muasamcong, không câu trích). Xin Khoa xác nhận.

## PR A chi tiết
- Nguồn chữ Phân tích (lite): `summary`, `keyInfo.generatorCapacity`, câu trích `generatorSets`, `technicalSpecs` (lite chỉ
  còn dòng công suất), `highlights` (title / detail / quote), `restrictiveClauses`. Bỏ `recommendation`,
  `questionsForClarification` (lời khuyên / câu hỏi của Agent). Phân tích rỗng theo `analysisEmptyWhy` = chưa có.
- Chỉ gói đang mở (không huỷ); gói đã đóng có Phân tích vẫn chỉ dùng Chương V / xuất xứ yêu cầu như trước.
- Trang chưa tải xong Phân tích: "Đang tải Phân tích…", không ghi "chưa có".
- Hãng nêu tên / đồng bộ thương hiệu cũng đọc chữ Phân tích của gói đang mở (nhãn đổi "Chương V / Phân tích").
- Test: hàm thuần 15 + 2 ca mới (30 / 30 cùng static); Playwright `investor-req.spec.mjs` (máy tính + điện thoại, tự cập nhật
  khi Phân tích về, Phân tích rỗng) + investor / back / mobile / smoke 91 / 91. CI (web, server) xanh.
- Ảnh: `chu-dau-tu-thang/yeu-cau-*.png` (máy tính / điện thoại × sáng / tối, dữ liệu BỊA).

## PR B chi tiết
- Lịch (`investorDue`, test): thứ Hai–Sáu giờ VN; từ ngày làm việc đầu tháng; sau Sync của ngày (`synclog` mốc ≥ mốc đầu
  ngày, máy nào cũng được); không bắt đầu khi mốc Sync kế < 30 phút; tháng đã xong thì thôi; sang tháng tự gồm phần còn thiếu;
  máy khác giữ khoá còn hạn thì nhường (khoá = ghi tên máy + hạn rồi đọc lại sau 3 s).
- `GenBid-Bot.ps1`: lượt `investors:<tháng>` ở làn browser, chỉ khi không có Lấy tệp / Sync chờ và vòng đó không Sync; tối đa
  10 phút một lần; tệp máy `.genbid-investors.json` (tháng xong / giờ thử lại) để khỏi chạy node vô ích. Lượt ≤ 20 phút, kiểm
  yêu cầu Sync / Lấy tệp mỗi 4 đơn vị → nhường.
- Pester 5 ca mới trong `GenBid-Bot.Loop.Tests.ps1` (máy cloud không cài được Pester: chạy ở CI `test-bot-ps`).
- Không thêm bước cài (dùng Node / trình duyệt sẵn có) → không sửa `Install-GenBidBot.ps1`, `SETUP-CLAUDE.md`. Sau merge: chép
  `genbid-sync.js`, `sync-pure.js`, `GenBid-Bot.ps1` sang `genbid-hsmt\` (skill `update-bot`). Không bật bot.
- Ảnh: `chu-dau-tu-thang/dia-chi-*.png`, `thong-tin-don-vi-*.png` (dữ liệu BỊA).

## Lỗi trong quy trình của phiên
- Vài lần sửa tệp bằng heredoc / sed / python (trái `PHIEN-CON.md`): chỉ thay chuỗi, đã kiểm lại bằng test; không có tệp hỏng.
