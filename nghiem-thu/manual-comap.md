# manual-comap: phần trích 15 manual ComAp (14/12/2026)

## Kết luận
- 15 quyển, 16 sản phẩm (quyển InteliLite NT dùng chung cho AMF25 và AMF20). Đã trích đủ 16, kiểm nguyên văn theo đúng trang: 2.640 dòng, 0 sai.
- 27 chức năng của HSMT IB2600603983: 14 sản phẩm còn 0–6 chức năng không có dòng nào (kể cả qua mô-đun), InteliLite NT AMF25 / AMF20 còn 8 / 9. Phần lớn chỗ thiếu là bộ đọc chưa nhận chữ của ComAp; thiếu thật là hoà đồng bộ (loại một máy), AMF (MRS16), CAN (NT AMF20).
- Ba sản phẩm mới có hồ sơ riêng lần đầu: InteliGen 200, InteliLite NT AMF25, InteliLite NT AMF20. InteliLite AMF25 / AMF20 (SW 1.9.0, không có số 4) trước phải mượn dòng InteliLite 4, nay có quyển riêng.
- 21 chỗ manual trái datasheet đang có trong repo, chủ yếu là mô-đun hoặc dongle mà datasheet không nói.
- Chưa có gì vào git. Phần trích, câu nguyên văn và script ở `genbid-work\bdk-datasheets\comap\trich-manual\` (chỉ trên máy Windows này).

## Câu cần Khoa quyết
1. Có đưa phần trích ComAp vào repo công khai không? Đề xuất: chưa. Hai cách khác: repo riêng tư, hoặc để Khoa xin phép hãng.
2. InteliGen NTC GC / BaseBox: chia tải và quản lý công suất đòi dongle. Đề xuất: chấm "cần xác nhận", không chấm đạt.
3. Chạm đất ở InteliGen4 200, 500 G2, 1000 và NTC: có sẵn nhưng phụ thuộc đấu dây hoặc cài đặt (hai loại đầu dùng chung một ngõ với đo dòng lưới). Đề xuất: tính đạt, kèm ghi chú.
4. Áp dầu, nhiệt nước, mức nhiên liệu: theo cấu hình mặc định của ngõ analog, còn phải gắn cảm biến. Đề xuất: tính đạt.
5. InteliLite 4 AMF20 không có RS485 trên bo (sơ đồ cực và bảng số liệu), dù manual có câu chép chung nói có. Đề xuất: ghi là cần mô-đun.
6. Gói ghi "InteliLite AMF25 / AMF20" không rõ đời: bộ tra đang trộn dòng của InteliLite, InteliLite 4 và InteliLite NT. Đề xuất: khi gói không ghi đời thì "cần xác nhận đời", không trộn.
7. Trước khi nạp cần một PR sửa bộ đọc (mục "Bộ đọc chưa nhận"). Đề xuất: làm PR này trước, vì 500 và 500 G2, NTC GC và BaseBox đang chung khoá.

## Cách đo
- Số trong bảng là số chức năng CÓ DÒNG chứa từ khoá (`ctlLookupMd`), không phải số chấm đạt. Chưa chạy lại Gợi ý hay top 30.
- "Trước" = chỉ datasheet của đúng sản phẩm đó trong `cn/comap.json` (main 4d03813fb). "Sau" = thêm bảng chính của manual, không tính bảng Options.
- Cột "Chỉ có qua mô-đun" theo manual. Các mục này vẫn nằm trong số "sau" nếu datasheet có nhắc tên mô-đun.

| Sản phẩm (SW manual) | Trước → sau / 27 | Riêng manual, có sẵn | Chỉ có qua mô-đun theo manual | Còn thiếu dòng |
|---|---|---|---|---|
| InteliLite 4 AMF25 (2.0.0) | 14 → 25 | 23 | RS232, Ethernet | hoà đồng bộ (chỉ có kiểu thụ động lúc chuyển nguồn), LCD* |
| InteliLite 4 AMF20 (2.0.0) | 14 → 25 | 21 | RS485, RS232, Ethernet, BMS | hoà đồng bộ, LCD* |
| InteliLite 4 AMF8 (2.0.0) | 14 → 25 | 21 | RS485, RS232, Ethernet, BMS | hoà đồng bộ, LCD* |
| InteliLite 4 AMF9 (2.0.0) | 14 → 25 | 21 | RS485, RS232, Ethernet, BMS | hoà đồng bộ, LCD* |
| InteliLite 4 MRS16 (2.0.0) | 13 → 24 | 22 | RS232, Ethernet | AMF, hoà đồng bộ, LCD* |
| InteliLite AMF25 (1.9.0) | 0 → 21 (trước mượn InteliLite 4: 14) | 21 | RS485, RS232, Ethernet, BMS | hoà đồng bộ, dòng điện* |
| InteliLite AMF20 (1.9.0) | 0 → 21 (trước mượn InteliLite 4: 14) | 21 | RS485, RS232, Ethernet, BMS | hoà đồng bộ, dòng điện* |
| InteliGen 200 (1.5.0) | 0 → 24 | 24 | RS232, Ethernet | – |
| InteliGen4 200 (2.2.0) | 15 → 26 | 24 | RS232, Ethernet | LCD* |
| InteliGen 500 (1.6.0) | 14 → 27 | 26 | RS232 | – |
| InteliGen 500 G2 (2.5.0) | 15 → 26 | 25 | RS232 | LCD* |
| InteliGen 1000 (4.1.0) | 15 → 26 | 25 | – (RS232 không hỗ trợ) | LCD (không có màn hình tích hợp) |
| InteliGen NTC GC (5.1.0) | 11 → 20 | 19 | Ethernet | ngắn mạch*, nhiệt nước*, sạc*, nhật ký*, giờ chạy*, LCD (manual chỉ tả màn hình ngoài, chưa rõ bản GC có màn hình sẵn không) |
| InteliGen NTC BaseBox (5.1.0) | 12 → 21 | 20 | – | ngắn mạch*, nhiệt nước*, sạc*, nhật ký*, giờ chạy*, LCD (màn hình ngoài) |
| InteliLite NT AMF25 (2.2) | 0 → 14 | 14 | RS485, RS232, USB, Ethernet, BMS | ngắn mạch*, nhiệt nước*, sạc*, nhật ký*, giờ chạy*, từ xa khởi động*, chế độ*, hoà đồng bộ |
| InteliLite NT AMF20 (2.2) | 0 → 13 | 13 | RS485, RS232, USB, Ethernet, BMS | như AMF25 và thêm CAN |

\* Manual có chức năng này, dòng đã trích hoặc có trong quyển, nhưng từ khoá của bộ đọc không khớp chữ ComAp dùng.

Ghi chú:
- InteliGen 200: cột "sau" không đếm RS485 vì manual viết "RS" và "485" cách nhau, nhưng máy có RS485 trên bo: số đúng là 25.
- InteliGen 1000: số "sau" có tính RS232 vì datasheet nhắc tên mô-đun RS232-485; thực tế RS232 không hỗ trợ, nên số đúng là 25.

## Bảo vệ dễ nhầm
| | Công suất ngược | Chạm đất |
|---|---|---|
| InteliLite 4 AMF25, MRS16 | có | cần mô-đun |
| InteliLite 4 AMF9 | bảng ANSI và thông số cài có, chương cảnh báo không có | cần mô-đun |
| InteliLite 4 AMF8 | chỉ còn thông số cài, bảng ANSI và cảnh báo không có: không tính | không |
| InteliLite 4 AMF20 | không | không |
| InteliLite AMF25 / AMF20 | không | cần mô-đun / không |
| InteliGen 200, 500 | có | cần mô-đun |
| InteliGen4 200, 500 G2, 1000 | có | có sẵn (xem câu 3) |
| InteliGen NTC GC, BaseBox | có | có, tuỳ cài đặt |
| InteliLite NT AMF25 / AMF20 | không | cần mô-đun / không |

Ngắn mạch có ở cả 16 sản phẩm. InteliLite NT AMF20 chỉ có ngắn mạch, không có quá dòng theo thời gian.

## Manual trái datasheet trong repo
Hai câu nguyên văn của từng mục ở `trich-manual\mau-thuan.md`, đã kiểm máy cả hai phía.

| Sản phẩm | Chỗ trái |
|---|---|
| InteliLite 4 AMF20, AMF8, AMF9 | Datasheet nêu màn hình từ xa qua RS485; manual: không có RS485 trên bo |
| InteliLite 4 (cả 5 model), InteliGen4 200 | Datasheet nêu Modbus TCP và SNMP; manual: cần mô-đun Ethernet |
| InteliGen 500 | Datasheet và bảng số liệu manual có cổng Ethernet; một trang manual lại đòi mô-đun Ethernet cho Modbus TCP. Nhiều khả năng manual chép sót từ quyển khác |
| InteliGen NTC GC, BaseBox | Chia tải, quản lý công suất: datasheet không nói dongle (4 mục) |
| InteliGen NTC GC, BaseBox | Ngõ dòng: datasheet 1 A / 5 A, manual chỉ 5 A |
| InteliGen NTC GC | USB: datasheet không cách ly, manual có cách ly |
| InteliGen NTC BaseBox | Đầu đọc tốc độ 15 kHz ↔ 10 kHz; ngõ ra nhị phân 16 ↔ 12 |
| InteliGen4 200 | Datasheet có sáu mã ANSI (16, 37, 49T, 52, 55, 90) mà manual cùng SW không có |
| InteliGen 500 | Datasheet có mã 52; manual mới hơn bỏ 52, thêm 50BF, 15, 27X, 59X |

Bảng ANSI của 5 InteliLite 4, InteliGen 500 G2 và 1000 khớp datasheet. Datasheet InteliLite 4 là SW 1.9.0, manual là 2.0.0.

## Thử nạp trên bản sao
Bản sao repo ngoài git, nạp 16 nguồn (n 1101–1116), chạy `merge-specs` và `controllerFeatures`. Không mất giá trị nào đang có.

| Khoá | Trường / giá trị, trước → sau |
|---|---|
| InteliLite 4 AMF25 / AMF20 / AMF8 / AMF9 / MRS16 | 18/32 → 22/36; 16/29 → 19/32; 16/28 → 19/31; 17/32 → 20/35; 17/31 → 20/34 |
| InteliLite AMF25 / AMF20 | 0 → 6/6; 0 → 5/5 |
| InteliLite NT AMF25 / AMF20 | 0 → 3/3; 0 → 2/2 |
| InteliGen 200; InteliGen4 (200) | 0 → 11/11; 21/42 → 27/48 |
| InteliGen 500 (chung với 500 G2) | 26/51 → 31/56 |
| InteliGen 1000; NTC (GC chung BaseBox) | 18/34 → 24/40; 21/45 → 24/48 |

## Bộ đọc chưa nhận (PR riêng, chưa làm)
1. Trùng khoá: 500 = 500 G2, NTC GC = NTC BaseBox; "InteliGen4 200" thành khoá InteliGen4. Tra `factsFor` bằng tên đầy đủ "InteliGen 500 G2", "InteliGen4 200", "IG-NTC GC", "InteliGen NTC BaseBox" ra 0 dòng.
2. `factsFor` của InteliLite AMF25 / AMF20 vẫn trộn ba đời sau khi đã có quyển riêng.
3. Từ khoá thiếu: màn hình đơn sắc / TFT, nhật ký kiểu "history", chữ viết tắt ngắn mạch, nhiệt độ nước, giờ chạy kiểu "run hours", chế độ MAN / AUT, lỗi sạc viết tắt, dòng điện ba pha viết tắt, RS485 có khoảng trắng.
4. Câu phủ định (InteliGen 1000 không hỗ trợ RS232) vẫn bị đếm là có dòng RS232. Dòng này đang ở bảng Options.
5. Bản chuẩn chưa lấy số bản ghi nhật ký (InteliGen 1000: 1.000; 500 G2: 500, có khoá phần mềm thì 750) và số bộ hẹn giờ.
6. Tiêu đề bảng Options không được ghi tên model. Lượt thử đầu có ghi, bộ đọc biến 51 giá trị Options thành "có"; đã sửa như cách của Deep Sea, nay 0.
7. `comap-keys.test.mjs` đang chốt InteliLite NT AMF20 có 0 dòng, nên sẽ đỏ khi nạp; sửa kỳ vọng cùng PR nạp.

## Đã kiểm gì, chưa kiểm gì
- Máy: mỗi dòng so đúng số trang theo một trong ba lối xuất chữ; thử cố ý sửa sai 2 dòng thì script bắt được cả hai.
- Tay: đọc 14–25 dòng dễ sai mỗi sản phẩm cùng chữ quanh nó (`kiem-tay.md`). Đã bắt và sửa: tốc độ Ethernet của mô-đun bị xếp vào cổng có sẵn ở 10 sản phẩm, và nhật ký kiểm toán của InteliLite 4 cần phần cứng đời mới.
- Phần đọc tay dựa trên chữ xuất từ PDF. Chỉ nhìn ảnh trang sơ đồ cực của AMF20.
- Chưa so InteliGen NT GC / BaseBox đời cũ (không có manual). Chưa đo ảnh hưởng lên Gợi ý.
- Vi phạm nhỏ: vài script được viết bằng heredoc Bash thay vì công cụ Write; đã chạy và kiểm kết quả.
