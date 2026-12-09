# Gợi ý web 3d (altFill trên màn Gợi ý cấu hình)

PR nháp: #1441 (nhánh `claude/goi-y-web-3d`, từ origin/main 9b9e9eb7). Chưa merge.

## Đã làm
- `web/index.html`: cấu hình có `alternator.altFill` hiện chip `cfgaltfill` (cảnh báo) đúng chữ ALT_FILL_LABEL ("Đầu phát ghép, NCC chưa ghi trên dòng chào") + dòng `cfgaltsrc`:
  - kind `maker`: "datasheet hãng <hãng> [n]" + "<kVA> kVA ở cột <nhãn>";
  - kind `catalog`: "NCC <X> chào [n]; tờ hãng <Y> [m]: <kVA> kVA ở cột <nhãn>";
  - có `sheet.derated`: thêm ", <số> kVA sau suy giảm (hệ số <derate>)". Số lấy nguyên từ `altFill.sheet`, không tính lại.
- `cfgKind`: `altFill` → "Cấu hình ghép" (không còn "NCC chào trọn bộ"), khớp `wholeSupplier` (đã loại altFill ở #1430).
- Không có `altFill`: không vẽ gì thêm, như trước.

## Test
- `web/test/cfg-composed.spec.mjs`: ca mới "đầu phát ghép (altFill)" (maker có suy giảm, catalog không suy giảm, cấu hình thường). Đỏ trên main, xanh trên nhánh.
- `suppliers/cfg-kind-web.test.mjs`: thêm tổ hợp altFill vào so khớp web / `wholeSupplier`: xanh (2/2).
- Chạy cả `web/test cfg-*`: 13/13 xanh. Chưa chạy toàn bộ web test.

## Lưu ý
- Nhãn trên web là hằng sao chép ALT_FILL_LABEL (web không import config-bot); nếu đổi chữ ở bot phải đổi cả `web/index.html`.
- Kind `maker` còn thêm chip cũ "NCC chưa chào" (do `fromMaker`), nên chip đứng cạnh nhãn mới.
- Chưa xem trên dữ liệu thật gói 603983 (không có dữ liệu thật trong phiên); test dùng dữ liệu tổng hợp theo đúng hình dạng `altFillPut`.
