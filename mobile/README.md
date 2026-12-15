# GenBid VNeGP: app điện thoại (Android, iOS)

Mở muasamcong.mof.gov.vn trong app và tải tệp HSMT ngay trên điện thoại: **không cần VNeGP Client Agent, sandbox hay máy chủ GenBid**.
Trang gọi Agent ở `localhost:1234`; `page/bridge.js` đổi lệnh đó sang đường tải công khai của chính trang
(`/o/egp-portal-home/services/public/file/get-url` → `/api/unau/edocproxy/file/share/<mã>`).

- **Làm được:** tra cứu, bấm nút tải của trang, tải cả gói ("Tệp của gói"), "Tải TBMT", mở / chia sẻ / lưu tệp.
- **Không làm được:** ký số, nộp hồ sơ dự thầu và mọi chức năng khác của Agent. App báo cần máy tính Windows.
- Đây không phải app chính thức của Bộ Tài chính. muasamcong đổi đường tải thì app phải sửa theo (`npm run test:live "<link gói>"` để kiểm).

## Build
Workflow `mobile` (chạy trên PR đụng `mobile/`, hoặc bấm Run workflow) ra `GenBid-VNeGP.apk` và `GenBid-VNeGP-unsigned.ipa`.
- Android: cài thẳng tệp .apk (chỉ arm64, khoảng 20 MB; máy ảo trong CI dùng bản có thêm x86_64). Ký bằng khoá debug có sẵn của mẫu React Native (khoá công khai): chỉ để tự cài, không lên Play Store.
- iOS: Apple bắt ký trước khi cài. Ký bằng Apple ID thường (Sideloadly / AltStore, phải làm lại mỗi 7 ngày) hoặc tài khoản Apple Developer trả phí (TestFlight).

## iPhone không cần ký: bản Safari
`web/vnegp.user.js` (sinh từ `page/safari.js` + `page/bridge.js`) chạy trong Safari qua tiện ích miễn phí Userscripts (App Store), không cài app nên không phải ký:
1. Cài Userscripts. Cài đặt → Ứng dụng → Safari → Phần mở rộng → Userscripts: bật, cho phép với muasamcong.mof.gov.vn.
2. Mở https://genset-pro-web.vercel.app/vnegp.user.js bằng Safari → nút tiện ích cạnh thanh địa chỉ → Userscripts → bấm dòng mời cài.
3. Mở gói thầu trên muasamcong: bấm nút tải của trang, hoặc nút vàng "Tệp của gói". Tệp nằm ở mục Tải về của Safari.

Cùng tệp đó chạy trên **Android** với Firefox + tiện ích Violentmonkey (Edge + Tampermonkey cũng nhận userscript, chưa thử):
cài Violentmonkey từ addons.mozilla.org trong Firefox, mở link trên bằng Firefox → Install, rồi mở gói thầu.
Trên Android script tự tải tệp và lưu vào thư mục Download, trang gói đứng yên. Firefox Android luôn mở PDF trong trình xem (thẻ mới,
Mozilla không cho tắt): bấm Download ở đầu thẻ đó rồi đóng thẻ. Job `firefox` của CI thử đúng cách này trên máy ảo với gói thật.

## Sửa mã
Node ≥ 20.19.4. `npm ci`, `npm run gen` (sau khi sửa `page/bridge.js` hoặc `bot/genbid-hsmt/files-extract.js`), `npm test`.
Mã chạy trong trang phải là chuỗi ở `src/generated.js`, đừng dùng `hàm.toString()` (Hermes bản phát hành trả `[bytecode]`).
