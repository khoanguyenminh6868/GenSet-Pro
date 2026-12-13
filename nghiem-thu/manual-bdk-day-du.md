# manual-bdk-day-du: phần trích manual bộ điều khiển (13/12/2026)

## Kết luận
- DSE7420 MKII: chức năng HSMT IB2600603983 tìm được dòng chứng minh 16/27 → 27/27, DSE7410 MKII 14/27 → 26/27. Cả 9 sổ tay DSE có trên máy đã trích xong, kiểm nguyên văn 0 dòng sai.
- Dữ liệu đã commit trên máy, CHƯA push, CHƯA mở PR: `data/manual-bdk` (`3f4808ed`, chỉ 7410 / 7420) và `data/manual-bdk-2` (chồng lên, 7 sổ tay còn lại). Điều phối push sau khi tự xác nhận với Khoa (phiên con không có lời Khoa trực tiếp, repo công khai không rút lại được).
- Manual ComAp trên trang hãng gần như đều đòi đăng nhập (71 / 72 tệp); chỉ lấy được InteliGen4 200 Global Guide. SmartGen đang có đủ manual, chỉ thiếu bản HGM6110 / 6120 không đuôi.
- Hai chỗ phải sửa bộ đọc thì Gợi ý mới dùng hết manual (mục "Bộ đọc chưa nhận").

@@KIEM@@

## Câu cần Khoa quyết
1. Push hai nhánh, mở PR nháp (đề xuất: có, PR 1 trước).
2. Khoa tải giúp manual ComAp bằng tài khoản Khoa (danh sách dưới), hay bỏ qua? Đề xuất: tải InteliLite 4 AMF25 / AMF20 / AMF8 / AMF9 trước.
3. HGM6110 / HGM6120 không đuôi: NCC ghi trơn, hãng chỉ còn đăng bản N / U. Đề xuất: giữ "cần xác nhận đời", không tìm bản cũ ở trang ngoài hãng.

## Model | trước | sau
"Chức năng" = 27 chức năng code dò trong HSMT IB2600603983 (`ctlLookupMd`). Đây là số chức năng CÓ DÒNG chứa từ khoá, không phải số chấm đạt; số đạt thật phải chạy lại Gợi ý (chưa chạy). "Bản chuẩn" = số giá trị `controllers-features` đọc ra.

| Model | Chức năng trước | sau | Bản chuẩn trước | sau | Còn thiếu dòng |
|---|---|---|---|---|---|
| DSE7420 MKII | 16 | 27 | 28 | 65 | – |
| DSE7410 MKII | 14 | 26 | 27 | 64 | hoà đồng bộ |
| DSE7420 (không rõ đời) | 20 | 27 | 17 | 17 | – (cần xác nhận đời) |
| DSE8610 MKII | 18 | 27 | 24 | 56 | – |
| DSE8610 (không rõ đời) | 22 | 27 | 19 | 19 | – (cần xác nhận đời) |
| DSE6120 MKIII | 11 | 23 | 19 | 53 | RS485, RS232, BMS, hoà đồng bộ |
| DSE6110 MKIII | 10 | 23 | 18 | 52 | như trên |
| DSE6120 (không rõ đời) | 11 | 23 | 0 | 0 | như trên (cần xác nhận đời) |
| DSE6010 / 6020 MKII | 18 | 21 | 6 | 9 | ngắn mạch, RS485, RS232, Ethernet, BMS, hoà |
| DSE4520 MKII | 17 | 21 | 7 | 10 | như trên |
| DSE4510 MKII | 0 | 20 | 0 | 8 | như trên, LCD |
| DSE3110 | 10 | 15 | 12 | 12 | quá tải, ngắn mạch, nhật ký, PF, kW, dòng, RS485, RS232, Ethernet, BMS, AMF, hoà |
| DSE8660 MKII | 15 | 20 | 26 | 36 | bảo vệ động cơ (module không có) |
| DSE8680 | 10 | 13 | 17 | 17 | bảo vệ động cơ (module không có) |
| DSE7320 MKII | 25 | 25 | 48 | 48 | Ethernet, hoà (phần trích cũ 1016, chưa đổi) |
| InteliGen4 200 | 15 | 24 | 42 | 45 | giờ chạy, tự khởi động, LCD |

Phần trích bỏ: lỗi của mô-đun mở rộng và bộ sạc DSENet, chữ trong hình màn hình mẫu (DSE8680 có hình ghi lỗi áp suất dầu dù không đọc động cơ). Dòng có dấu `*`, qua ECU, tuỳ cấu hình, tuỳ biến thể nằm ở bảng Options riêng, không chấm đạt. "Fail to Synchronise" của 73xx / 74xx / 61xx để ở Options vì chỉ bản AMF có bật check sync mới dùng.

## 73xx MKII: ISSUE 8 (đang có) và ISSUE 10
419 dòng ISSUE 8: 19 dòng không còn y nguyên ở ISSUE 10, đều do xuống dòng khác, trừ một chỗ đổi tên cổng USB. Không chức năng nào thêm / mất. Đề xuất giữ 1016, không cập nhật. Bản trích ISSUE 10 (rộng hơn: đo lường lưới, lỗi máy cắt, sa thải tải) có sẵn ở thư mục trích nếu cần.

## Bộ đọc chưa nhận (manual có, code chưa đọc)
1. `controllers-features` chỉ nhận tên bảo vệ ở dòng có mã ANSI. DSE6010 / 6020 / 4510 / 4520 MKII và 3110 ghi tên trơn trong bảng có đề mục "... ALARM ICONS": đọc ra 0 bảo vệ, 0 cảnh báo dù bảng có 13–40 mục mỗi loại. Cần đọc bảng theo đề mục.
2. Tên bảo vệ và mã ANSI nằm hai dòng: 74xx / 86xx mất "áp suất dầu thấp" (63), "dừng khẩn cấp" (5), "không khởi động được" (48), "đứt cảm biến" (không có mã).
3. Không có từ khoá tra cho: đứt cảm biến dầu / nhiệt độ, mức nước làm mát thấp, hỏng kích từ, sa thải tải, số lần đề. Manual 74xx / 86xx có mất kích từ (40), đứt cảm biến, sa thải tải; 4510 / 4520 có mức nước làm mát thấp.
4. `CTL_OPTION_FNS` so khớp đúng một dòng hiệu chỉnh tần số của 73xx; 74xx ghi `0%`, 61xx ghi `0.0 Hz` nên chưa ra "cần xác nhận".
5. Danh mục đọc "InteliGen4 200" thành "InteliGen 4" (mất số 200).

## SmartGen
14 tờ trong `cn/smartgen.json` (1.100–3.343 dòng) là user manual trọn bộ: có chương cảnh báo, dừng máy, đấu dây, bảng tham số. Bộ đọc nhận 23 bảo vệ + 15 cảnh báo mỗi model họ HGM6100N, 39 + 36 ở HGM9510. Chức năng HSMT còn thiếu (ngắn mạch, RS232) thì chính manual không ghi. HGM6110 / 6120 không đuôi: thử tìm trên smartgen.cn và smartgen.com.cn ngày 13/12, không có; bản cũ chỉ ở trang chia sẻ tài liệu, không lấy.

## Manual còn thiếu
**Deep Sea, chờ tệp** (điều phối đang tải; trang tải đòi đăng nhập): DSE8620 MKII (057-301), DSE8620, DSE4610 / 4620, DSE7410 / 7420 đời cũ, DSE7310 / 7320 đời cũ, DSE8610 đời cũ, DSE8660 đời cũ, DSE6110 / 6120 và bản MKII, DSE6010 / 6020 đời cũ, DSE4510 / 4520 đời cũ, DSE4310 / 4320, DSE4410 / 4420, DSE6610 / 6620, DSE7110 / 7120 và bản MKII, DSE7210 / 7220, DSE7450, DSE5510, DSE7510, DSE7570, DSE8710, DSE8760, DSE8810, DSE8860, DSE8920.

Trang tải đã thấy:
- https://www.deepseaelectronics.com/genset/load-sharing-synchronising-control-modules/dse8620-mkii/downloads
- https://www.deepseaelectronics.com/genset/load-sharing-synchronising-control-modules/dse8620/downloads
- https://www.deepseaelectronics.com/genset/auto-mains-utility-failure-control-modules/dse4620
- https://www.deepseaelectronics.com/genset/auto-mains-utility-failure-control-modules/dse6120-mkii/downloads
- Đời cũ khác: https://www.deepseaelectronics.com/genset/obsolete

**ComAp, trang hãng đòi đăng nhập** (401, đã dừng), tiền tố `https://www.comap-control.com/productfile/`:

| Model | Tài liệu | Mã tệp |
|---|---|---|
| InteliLite 4 AMF25 | Global Guide | 3d33925f-f3f3-400c-98e9-07f2adb44eed |
| InteliLite 4 AMF20 | Global Guide | 8ec04a0d-cdfc-439b-8ed3-b6ded51702d8 |
| InteliLite 4 AMF8 | Global Guide | 10bf63d1-19c7-4514-9a15-678f9c28fda0 |
| InteliLite 4 AMF9 | Global Guide | 49243af6-ac37-4c3e-b38f-70d674d1073c |
| InteliLite 4 MRS16 | Global Guide | 47c5c24c-8c18-4f1b-a340-1921b1ab056c |
| InteliLite AMF25 | Global Guide | 2128c248-7967-4e37-83ce-b69242e35c0c |
| InteliLite AMF20 | Global Guide 1.9.0 | 739939e0-be92-42b6-a284-8683d1ed5dec |
| InteliLite NT AMF | Reference Guide 2.2 | 38dad0e6-3913-4e0d-b4a7-474540ef147d |
| InteliGen NT / NTC | IG-NTC-GC Global Guide 5.1.0 | a64550a0-8425-4cab-a32f-e2b058cd184c |
| InteliGen NTC BaseBox | Global Guide 5.1.0 | 88973779-f8c3-4af5-9ffc-c453b4d16d1e |
| InteliGen 200 | Global Guide 1.5.0 | cc81fa43-f823-4656-821e-f045898ab89d |
| InteliGen 500 | Global Guide 1.6.0 | f6a6044f-8220-462e-9421-34cd93a17a41 |
| InteliGen 500 G2 | Global Guide | 387d7bc2-3086-422e-97bc-eea045477bd0 |
| InteliGen 1000 | Global Guide 4.1.0 | 39dff589-e9cc-4beb-a504-2b6ad1741153 |

Công khai, đã tải 13/12/2026: InteliGen4 200 Global Guide 2.2.0 (`4aa6341a-0ba7-4064-8404-3d048728c9bd`). Đã trích, chưa đưa vào nhánh nào.

## Tệp
- Phần trích + script: `C:\Projects\GenSet Pro\genbid-work\dse-datasheets\trich-manual\` (`<model>.md`, `<model>.bang.json`; `trich.cjs`, `cau-hinh.cjs`; `kiem.cjs` kiểm nguyên văn; `nap.mjs` nạp vào repo; `do-bdk.mjs`, `do-thap-nhat.mjs` đo).
- Worktree: `C:\Projects\GenSet Pro\wt-manual-bdk`, `C:\Projects\GenSet Pro\wt-manual-bdk-2`.
- ComAp: `C:\Projects\GenSet Pro\genbid-work\bdk-datasheets\comap\manual\`.
- Nguồn mới: 1066 (7410 / 7420), 1067 (8610), 1068 (6110 / 6120), 1069 (6010 / 6020), 1070 (4510 / 4520), 1071 (3110), 1072 (8660), 1073 (8680).
