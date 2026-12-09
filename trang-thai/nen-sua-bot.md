# nen-sua-bot (phiên con, 2026-12-09 UTC)
- Xong: N1 soát #1405 (ocr-pdf.js --locate không báo FAILED sai) + 3 mục nên sửa soát #1397 (tên phần ×2 ở bidders-extract.js, audit vỏ thua, liên danh mã lạ ở goods-read.js).
- PR nháp #1439, nhánh fix/nen-sua-bot, commit 44669673. Không merge.
- Test: bot/test/extract.test.mjs (+4), ocr-locate-failed.test.mjs (mới); 219/219 xanh; trên main 6 đỏ.
- Đổi hành vi: test cũ 'một dòng mỗi phần' nay kỳ vọng note 'P1' (không còn rỗng) cho nhà thầu chỉ dự một phần.
- Không chép sang genbid-hsmt (theo brief). Nếu merge: Khoa/điều phối chép goods-read.js, bidders-extract.js, ocr-pdf.js sang máy bot.
- Câu chờ Khoa: không. Bị chặn: không (gh pr create bị chặn GraphQL, đã dùng gh api).
