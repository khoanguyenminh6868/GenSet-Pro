# Tờ hãng ghi điều tốc cho 4 động cơ (to-hang-4-dong-co, 15/12/2026)
KẾT LUẬN (chỉ tính tờ / trang của chính hãng, mã đúng đuôi):
| Động cơ | Kết luận | Mức chắc | Nguồn |
|---|---|---|---|
| 4BTAA3.3-G14 | CƠ KHÍ (RSV) | chắc, câu trực tiếp; tờ bản EU Stage IIIA | mart.cummins.com 0064174.pdf tr.1 |
| 4BT3.9-G2 | KHÔNG TÌM THẤY | | DCEC, mart.cummins.com |
| Deutz BF4M1013EC-G1 / BF6M1013EC-G1 (bản tổ máy) | KHÔNG TÌM THẤY | tờ máy di động chỉ ghi "EMR có sẵn" cho mã không đuôi -G1 | deutz.com |
| 4Z3.0-G12 | CƠ KHÍ, theo cách xếp bảng | gián tiếp: không có câu nào ghi riêng cho G12 → C1 | sdeciepower.com Z-series |
Nguyên văn:
- 4BTAA3.3-G14: "Bosch Fuel Injection Pump--Best in class mechanical governing regulation with RSV governor."
- 4Z3.0-G12: hàng "Mechanical Frequency (Single Frequency)" có ô "4Z3.0-G11-G12"; bảng kVA: "4Z3.0-G12 … m-FIP … CN II" (G21: "e-gov.").
- Deutz (máy di động): "Also available with an electronic motor regulator (EMR)".
PR: không. Không nạp dữ liệu, không sửa repo. PDF + `_index.tsv`: `genbid-work\datasheet-hang\dong-co\dieu-toc-4\` (ngoài git).
CÂU CẦN KHOA (`cau-hoi/to-hang-4-dong-co.md`):
- C1: tính 4Z3.0-G12 là CƠ KHÍ theo trang SDEC không? Đề xuất: đồng ý, ghi rõ là suy từ cách xếp hàng của chính hãng.

---

## 1. 4BTAA3.3-G14 — cơ khí
- URL: https://mart.cummins.com/imagelibrary/data/assetfiles/0064174.pdf — 3 trang, "Specification Sheet 4BTAA3.3-G14 EU Stage IIIA", PD00000061 (12/20), © 2020 Cummins Inc. Câu ở trang 1.
- mart.cummins.com là host khác cummins.com (đã 403, không vào lại); robots.txt của mart không cấm /imagelibrary/; tải được HTTP 200.
- Giới hạn: tờ là bản EU Stage IIIA. Em không suy sang bản G14 khác (nếu có). Danh mục 0058429 có ghép 4BTAA3.3-G14 nhưng không ghi điều tốc.
- Dấu vết không tính: aam-equipment.nl đăng lại tờ G14 (chưa mở).

## 2. 4BT3.9-G2 — không tìm thấy
- dcec.com.cn (robots cho phép): mục "发电用发动机" chỉ còn QSB5.9 và QSB6.7. en.dcec.com.cn (cho phép): 6 trang máy phát trong sitemap không có chữ mã 4B / 6B.
- mart.cummins.com: dò chữ 5 tài liệu 0057734, 0058705, 0058677, 0071807, 0058429. Có 4BT3.9-G4 (không phải G2), không dòng nào ghi loại điều tốc cho G2.
- cummins.com: không vào (đã 403). Trang genset C40D2R mà WebSearch nhắc nằm ở host này.
- Dấu vết không tính (bên thứ ba, chỉ thấy qua tóm tắt WebSearch, không mở): vinagenset.com/wp-content/uploads/4BT3.9-G2.pdf (đăng lại tờ Cummins, "GAC governor"); dcec-engine.com / dcec-gdrive.com; các trang đại lý Trung Quốc ghi lẫn lộn điện tử và cơ khí.

## 3. Deutz 1013 — bản tổ máy không tìm thấy
- Tờ tải được: https://www.deutz.com/fileadmin/contents/global/produkte/datasheets/en/legacy/BFM_1013_Mobile_machinery_EN.pdf, trang 1, "BFM 1013 for mobile machinery", EU stage II, mã in số 0031 1981 / 11 / 2012.
- Tờ áp cho: BF4M1013EC, BF4M1013FC, BF6M1013EC, BF6M1013FC, MÁY DI ĐỘNG (2.300 v/ph). Câu: "Also available with an electronic motor regulator (EMR)". Tờ không gọi tên loại tiêu chuẩn (không có chữ "mechanical governor").
- Vì vậy không dùng cho BF4M1013EC-G1 / BF6M1013EC-G1 / BF4M1013ECG1 (mã khác đuôi, khác ứng dụng).
- Tờ đúng loại CÓ TỪNG tồn tại: "BFM 1013 for generator sets 81 - 225 kW" tại deutzusa.com/fileadmin/contents/usa/DEUTZ_Legacy_G-Drive_Engines/BFM_1013.pdf. Nay 301 về https://www.deutz.com/americas/en/. Ba đường dẫn đoán trên deutz.com đều 404.
- deutz.com/en/products/engines-archive/ chỉ liên kết tờ máy di động cho 1013. Trang sản phẩm có tham số `tx_deutzengines_pi1` / `cHash` bị robots.txt cấm nên không vào (kể cả trang BF 6 M 1013 EC mà WebSearch nêu).
- Dấu vết không tính (đăng lại, không tải): "1013 The genset engine" (pdf.directindustry.com/pdf/deutz/1013-genset-engine/5761-119215.html; senglong.com.sg/UploadedImg/files/1013%20Genset%20Engines.pdf); bản tờ tổ máy ở brizmotors.ru / tech-expo.ru (tóm tắt chỉ nói "Governing standard G2", là cấp chính xác, không phải loại điều tốc).

## 4. 4Z3.0-G12 — cơ khí theo cách xếp bảng
- URL: https://sdeciepower.com/2018/1-7-z-series-diesel-engine-for-genset.html (chân trang: Shanghai New Power Automotive Technology Company Limited, tức SDEC; www.sdecie.com chuyển về host này). robots.txt cho phép. Trang web, không có số trang.
- Bảng "4Z": hàng "Electronic Frequency (Dual Frequency)" có "4Z3.0-G21"; hàng "Mechanical Frequency (Single Frequency)" có "4Z3.0-G11-G12". Cùng cột ghi "Governing Type 1 | Electronic | 5" và "Governing Type 2 | Mechanical | 8".
- Cách đọc (suy luận của em): Type 1 đi với G21, Type 2 đi với G11 / G12. Hai cột chỉ có G21 (4ZTAA4.1, 4ZT3.5-4.1) để "/" ở tỉ lệ của Type 2, khớp cách đọc này.
- Bảng kVA cuối trang: "4Z3.0-G12 | … | m-FIP | CN II", "4Z3.0-G21 | … | e-gov. | CN II". "m-FIP" là bơm cao áp cơ, tự nó không phải điều tốc.
- Không thấy PDF riêng cho G12. sdec.com.cn / www.sdec.com.cn / en.sdec.com.cn: không phân giải được tên miền.

## Cách làm
- WebSearch, curl (User-Agent mặc định), trình duyệt trong app. Không dùng Chrome, Firecrawl. Không gặp 401 / 403 / 429 / CAPTCHA trong phiên này.
- Đọc robots.txt trước: mart.cummins.com, www.deutz.com, sdeciepower.com, www.dcec.com.cn, en.dcec.com.cn.
- 5 PDF danh mục Cummins cũng nằm trong thư mục dieu-toc-4 (đã dò chữ, không dùng làm bằng chứng).
