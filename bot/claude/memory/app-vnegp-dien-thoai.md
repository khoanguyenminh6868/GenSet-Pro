---
name: app-vnegp-dien-thoai
description: "App VNeGP trên điện thoại (mobile/): quyết định của Khoa, cách giao bản cài, chỗ chưa thử trên máy thật"
metadata:
  type: project
---

Khoa (12/2026) cần dùng VNeGP trên điện thoại: app phải chạy hoàn toàn trên điện thoại, KHÔNG gọi Agent hay sandbox.
iPhone 17 Pro Max: dùng bản Safari + Userscripts (không phải ký), link cố định https://genset-pro-web.vercel.app/vnegp.user.js. App Store / TestFlight: Khoa chưa quyết.

**Why:** Khoa không muốn ký lại app mỗi 7 ngày, không muốn phụ thuộc máy chủ.
**How to apply:** cách build, cài, sửa mã ở `mobile/README.md`. Giao APK thì gửi thẳng tệp .apk bằng SendUserFile (giới hạn 30 MB), đừng đưa link artifact GitHub: ngày 15/12 Khoa tải zip đó về không giải nén được dù tệp trên GitHub nguyên vẹn. Ô tìm kiếm (reCAPTCHA) và mọi thứ trên điện thoại thật chưa kiểm tính tới 15/12/2026. Bản bot liên quan: [[bot-ops]].
