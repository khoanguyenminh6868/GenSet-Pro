# GenBid VNeGP: app điện thoại (Android, iOS)

Mở muasamcong.mof.gov.vn trong app và tải tệp HSMT ngay trên điện thoại: **không cần VNeGP Client Agent, sandbox hay máy chủ GenBid**.
Trang gọi Agent ở `localhost:1234`; `page/bridge.js` đổi lệnh đó sang đường tải công khai của chính trang
(`/o/egp-portal-home/services/public/file/get-url` → `/api/unau/edocproxy/file/share/<mã>`).

- **Làm được:** tra cứu, bấm nút tải của trang, tải cả gói ("Tệp của gói"), "Tải TBMT", mở / chia sẻ / lưu tệp.
- **Không làm được:** ký số, nộp hồ sơ dự thầu và mọi chức năng khác của Agent. App báo cần máy tính Windows.
- Đây không phải app chính thức của Bộ Tài chính. muasamcong đổi đường tải thì app phải sửa theo (`npm run test:live "<link gói>"` để kiểm).

## Build
Workflow `mobile` (chạy trên PR đụng `mobile/`, hoặc bấm Run workflow) ra `GenBid-VNeGP.apk` và `GenBid-VNeGP-unsigned.ipa`.
- Android: cài thẳng tệp .apk. Ký bằng khoá debug có sẵn của mẫu React Native (khoá công khai): chỉ để tự cài, không lên Play Store.
- iOS: Apple bắt ký trước khi cài. Ký bằng Apple ID thường (Sideloadly / AltStore, phải làm lại mỗi 7 ngày) hoặc tài khoản Apple Developer trả phí (TestFlight).

## Sửa mã
Node ≥ 20.19.4. `npm ci`, `npm run gen` (sau khi sửa `page/bridge.js` hoặc `bot/genbid-hsmt/files-extract.js`), `npm test`.
Mã chạy trong trang phải là chuỗi ở `src/generated.js`, đừng dùng `hàm.toString()` (Hermes bản phát hành trả `[bytecode]`).
