---
name: app-vnegp-dien-thoai
description: "App VNeGP trên điện thoại (mobile/): quyết định của Khoa, cách giao bản cài, chỗ chưa thử trên máy thật"
metadata:
  node_type: memory
  type: project
  originSessionId: 88be9c2e-4ea7-4fd8-a5c8-8b76398effcd
  modified: 2026-12-15T01:57:15.103Z
---

Khoa (12/2026) cần dùng VNeGP trên điện thoại: app phải chạy hoàn toàn trên điện thoại, KHÔNG gọi Agent hay sandbox.
iPhone 17 Pro Max: dùng bản Safari + Userscripts (không phải ký), link cố định https://genset-pro-web.vercel.app/vnegp.user.js. App Store / TestFlight: Khoa chưa quyết.

**Why:** Khoa không muốn ký lại app mỗi 7 ngày, không muốn phụ thuộc máy chủ.
**How to apply:** cách build, cài, sửa mã ở `mobile/README.md`. Giao APK thì gửi thẳng tệp .apk bằng SendUserFile (giới hạn 30 MB), đừng đưa link artifact GitHub: ngày 15/12 Khoa tải zip đó về không giải nén được dù tệp trên GitHub nguyên vẹn. Ô tìm kiếm (reCAPTCHA) và mọi thứ trên điện thoại thật chưa kiểm tính tới 15/12/2026. Bản bot liên quan: [[bot-ops]].
Khoa bảo "tự thử luôn" (15/12): việc thử được trên máy ảo thì tự dựng bài thử trong CI (job `firefox`, `android` của `mobile.yml`) và lặp tới khi đạt, đừng đẩy việc thử sang Khoa. Script cũng chạy trên Android (Firefox + Violentmonkey), đã đạt trên máy ảo.
