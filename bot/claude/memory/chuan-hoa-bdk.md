---
name: chuan-hoa-bdk
description: "Chuẩn hoá bộ điều khiển (BĐK) + màn Thông số BĐK + mọi quyết định 02–07/12/2026 của chuẩn hoá datasheet (bảo vệ, cảnh báo, chấm yêu cầu BĐK của HSMT)"
metadata:
  node_type: memory
  type: project
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-15T07:52:50.661Z
---

Tách từ [[chuan-hoa-datasheet]] ngày 07/12/2026. Nguyên văn đầy đủ: `genbid-work\dieu-phoi\nghiem-thu\quyet-dinh-khoa-goc-2026-12-07.md`.

## Bộ đọc bảo vệ / cảnh báo BĐK
- Khoa 03/12 ~02:05Z (`nghiem-thu/bdk-bao-ve-de-xuat.md`, 10 câu như đề xuất): tên chuẩn tiếng Việt + mã ANSI cho bảo vệ / cảnh báo (31 tên); bool `prot_*` + `emergency_stop` gộp vào danh sách Bảo vệ; cảnh báo dòng riêng; giữ mục hiếm; ca mơ hồ theo mục 3 báo cáo; io / max_sets có; LED không làm trường. Làm LUÔN bộ đọc SmartGen "SHUTDOWN / WARNING ALARM" + DSE "IEEE C37.2" (mã 26 / 63 / 71 chỉ nhận khi chính dòng gắn tên bảo vệ động cơ).
- Khoa 03/12 ~03:00Z (B, #1318): SmartGen "BLOCK ALARMS" → alarms; "SAFETY TRIP (AND STOP) ALARMS" → protections; "GSM / SMS" không đọc; Woodward "Mains Protection" đọc, giá trị kèm chữ đề mục. 282 tên chung (Digital Input, Maintenance Due…) giữ trong bản chuẩn, web quyết hiện / gom "Khác". B4 (Khoa 07/12 "ok, làm như đề xuất"): rà tên còn trong "Tên khác" → quy về tên chuẩn / thêm tên chuẩn mới, làm SAU khi việc C (chấm BĐK HSMT) ra bản đầu, ưu tiên tên HSMT hay đòi. Khoa 08/12 (B4 câu 2 a–d, `nghiem-thu/b4-ten-khac.md`): THÊM tên chuẩn "Đến hạn bảo dưỡng", "Hở mạch cảm biến", "Máy cắt / chuyển nguồn đóng / mở không thành" (không gom vào 50BF), "Lỗi ECU / mất liên lạc ECU", "Mất tín hiệu tốc độ"; nhóm e giữ nguyên văn. B4 câu 1 (08/12 ok): 6 ý bảo vệ động cơ do BĐK thực hiện (áp dầu, nhiệt nước, nhiên liệu, sạc, nước làm mát; mất pha ở Máy phát) lên màn Thông số BĐK, id y ENGINE_SRC. Việc C câu A (08/12 ok): đọc `requirement` không đọc `hsmtQuote`; "Nhật ký lỗi" không số → agent; "sự cố cảm biến" ≠ hở mạch, kVAr ngược ≠ mất kích từ, "lệch pha" không đọc → chưa rõ. Việc C câu B (BĐK không ghi đời → mọi kết quả "cần xác nhận đúng đời") ok.
- Khoa 03/12 ~03:35Z: #1318 merge phần đã đúng; 131 mục đề mục TRIP / TRIP AND STOP chưa đọc (SmartGen 1005, 1011; nhảy số; "1#ATS") + model đọc thiếu so anh em (EASYGEN3200, HGM6110U / 6110UC / 6120U) làm PR RIÊNG sau. DSE "High / Low Fuel Level (IEEE C37.2 71)" TÍNH là bảo vệ động cơ.
- Model anh em HGM410 / HGM9610 / HGM7120N bị `controllerSheetFacts` gắn mục của HGM420 / HGM9620 / HGM7110N: sửa config-bot → đo top 30 (Khoa 03/12 "note lại làm ở phiên sau"; 07/12 B: EASYGEN3200 sửa `controllerSheetFacts` cùng HGM410 / 9610 / 7120N).
- Khoa 07/12 ~11:40Z (#1321): A áp luật "bảng có chú thích" cho BLOCK / SAFETY / WARNING (PR sau). Bốn model: sửa HGM9420LT (tiêu đề gạch dưới), sửa hẹp GC315 (16 giá trị datasheet riêng), loại cellular_sms của LT (mô-đun ngoài), tìm datasheet GC400 trên meccalte.com.
- Khoa 07/12 ~12:50Z: GC400 tải trên máy Windows (proxy cloud chặn meccalte.com); tờ DSE hai cột (6010/20, 4610/20, 7210/20) mở việc riêng (sau #1324 / #1326); bỏ ngoại lệ woodward 1003 của #1321 ở PR dọn sau khi #1324 (sửa gốc controllerSheetFacts) merge.
- Khoa 25/11 (ca BĐK, giữ nguyên ý): HGM9510 nhiệt độ làm việc lấy bản tài liệu MỚI (−40~+70 °C, ngoại lệ tường minh, không thành luật "bản mới thắng"); EASYGEN1800 reverse power / earth fault, HGM9310 / HGM9320 CAN để trống; AGC4 `max_sets` ghi cả ba (32 / 127 / 254) kèm điều kiện.

## Màn Thông số BĐK
- Khoa 02/12 (#1314): khối "Bảo vệ, hiển thị" (prot_*, emergency_stop, display, languages, event_log, ul) CÓ; cột "Thông số" ở danh sách BĐK thay "Dòng nguồn" bằng tóm tắt bản chuẩn (cổng giao tiếp, tự khởi động / mất lưới, ECU, hoà đồng bộ); model không có dữ liệu giữ "Dòng nguồn"; ô lọc theo từng trường CHƯA làm.
- Khoa 07/12 ~11:10Z (#1319): (1) nhãn nhóm đổi thành "Thông số bộ điều khiển" ở PR nhỏ SAU #1319; (2) "Dừng khẩn" (bool `emergency_stop`) TÁCH khỏi danh sách Bảo vệ thành dòng riêng "Dừng khẩn: Có" ngay dưới dòng Bảo vệ, không xếp nhóm con Động cơ (nút người vận hành bấm, HSMT đòi riêng); (3) GIỮ dòng nhỏ "tên nguồn: …" dưới mỗi tên chuẩn bảo vệ / cảnh báo.
- Khoa 07/12 ~11:40Z: #1319 sửa trong PR trước merge cả 4 lỗi soát (sai tên chuẩn easYgen 81O/U, "Phase rotation"; dòng lưới / thanh cái gộp máy phát; bool lặp nghĩa; nguyên văn cùng nghĩa tên chuẩn); GẬP sẵn "Tên khác" và "Cảnh báo"; "Emergency Stop" nguyên văn → dòng "Dừng khẩn".

## Chấm yêu cầu BĐK của HSMT (Khoa 03/12 ~03:00Z, C, `nghiem-thu/ctl-hsmt-de-xuat.md`, làm SAU #1318)
- Chỉ chấm theo bản chuẩn, dòng thô chỉ gợi ý; code nâng "chưa rõ", hạ "đạt" chỉ khi số trái; "tắt máy" phải ở protections; "đầy đủ bảo vệ" = đủ 5 ý cơ bản; thiếu tiếng Việt → cần xác nhận; biến thể → cần xác nhận; thêm ~12 tên chuẩn ý động cơ; chấm cả ctlTwin; chấm lại chỉ khi Gợi ý lại. (Trả lời câu Khoa hỏi 03/12: gói có yêu cầu đặc biệt về BĐK thì Gợi ý xử lý thế nào.)
- D: điều tra 4 model nghi đọc sót GC315 / GC315PLUS / GC400 / HGM9420LT sau #1318 (kết quả: mục 07/12 ở trên).

## Quyết định khác 02–07/12 (động cơ, đầu phát)
- Khoa 07/12 (#1320): changchai n2002 công suất + model tổ máy lệch cột → PR riêng; K2 chỉ lấy ô 50 Hz, không tạo bản ghi 60 Hz.
- Khoa 03/12 ~03:00Z (A, #1315): giữ 35 nhóm dòng trùng điều kiện (14 hoà + 21 làm tròn, vì hiệu suất) kèm ghi chú; KHÔNG cho Ratings Book thắng khi làm mất hiệu suất.
- Khoa 03/12 ~02:35Z: tecgen TG41YD / TG41YDS standby "33 kW / 34 kVA" là nguồn gõ sai → bỏ RIÊNG standby kVA hai dòng bằng ngoại lệ tường minh, giữ prime 30 / 38; PR sau #1316.
- Khoa 03/12 ~02:05Z (95 "chưa chuẩn", `nghiem-thu/chua-chuan-95.md`): xinhengxin n105 41 power_kwm → kW bằng NGOẠI LỆ TƯỜNG MINH một bảng; "Supercharged non-intercooled" → turbo (chỉ đúng chuỗi đó); "H 级" → H (chu-class nhận "<chữ> 级"); hanyang HY-2400 để lại; beidou 17 để lại, không tìm tờ Shangchai.
- Khoa 02/12 (#1315 cuộn dây): 14 nhóm hoà chữ số (kVA bằng, kW lệch 0,1) giữ số Ratings Book stamford n2001; KHÔNG gộp làm tròn khi dòng bị bỏ có hiệu suất mà dòng giữ không có (nhãn "cùng điều kiện, khác số").
- Khoa 02/12 (L3): bản chép NCC khác lệch tờ hãng thì tờ hãng thắng CHỈ cặp leroy-somer-fuzhou n1018 / n1020 ↔ gfe-power n1025 (TAL046 / 049), không luật chung; gộp dòng `ratings` khi kVA bằng và kW lệch ≤ 1 %, giữ số nhiều chữ số hơn; nhóm dòng trùng điều kiện khác kVA / kW có ghi chú, màn không gộp / không chọn số.
- Khoa 02/12 (67 ca sai): trang chị em cùng NCC (depco) được làm căn cứ thứ hai khi có thêm 1 NCC khác cùng số và hình học 0 %: ngoại lệ tường minh từng ca, KHÔNG đổi luật chung "≥ 2 NCC khác".
- Khoa 09/12 (#1445 Q1): datasheet hãng hiện hành mâu thuẫn manual cũ về chức năng BĐK → theo datasheet; câu manual ghi ngoại lệ tường minh (GC315 gốc CÓ CAN theo smartgen 1002, bỏ "GC315 does not have CANBUS" của 1003). Biến thể Plus / Link không thừa hưởng phủ định của bản gốc.
- Khoa 13/12/2026: PHẦN TRÍCH operator manual DSE được đưa vào repo (không PDF, không cả quyển, cắt văn xuôi dài). Số manual → model: 057-112 = DSE6010 / 6020 trơn, 057-111 = DSE4410 / 4420 trơn; "Mk2" in trong quyển không phải MKII.
- Khoa 10/12 (#1457): Modbus chỉ có qua cổng USB cấu hình cục bộ (GC315 / Link: "USB … Modbus RTU Slave") KHÔNG tính là "có Modbus" cho yêu cầu giám sát / truyền thông; biến thể chỉ bị coi thiếu cổng khi câu nguồn nêu tên nó là "without" (HGM6110CAN / 6120CAN giữ RS485); HGM6110 / 6120 viết trơn theo bản N (luật 03/11).
- Manual ComAp (14/12/2026): robots.txt comap-control.com cấm mọi robot với đúng 14 mã tệp manual → Claude không tải / không mở bằng công cụ nào, kể cả trình duyệt của Khoa; Khoa tự bấm link, chép vào `genbid-work\bdk-datasheets\comap\manual\`. Khoa 14/12: repo công khai chỉ nhận KẾT LUẬN ComAp bằng lời mình + tên manual + trang, câu nguyên văn giữ ở máy (`trich-manual\`); cần dongle = cần xác nhận; cần mô-đun không tự đạt; chạm đất tuỳ đấu dây = đạt kèm ghi chú; HSMT ghi "InteliLite AMF25 / AMF20" không rõ đời = cần xác nhận đời.

- Khe cắm mô-đun ComAp (Khoa 15/12/2026): phần cần thêm mô-đun mà bộ đã hết khe theo manual → "không đạt" (ghi số khe + trang manual). Chưa có manual mà datasheet ghi số khe thì áp theo datasheet (InteliNano AMF5 n1021: 1 khe); tên mô-đun khác nhau (CM-4G-GPS / CM2-4G-GPS) không gộp, giữ "cần xác nhận".
- Bộ "thấp nhất đủ" hoà hẳn (cùng hãng, cùng số đạt, cùng bậc; vd. AMF25 ↔ MRS16, APM303 ↔ APM403) — Khoa 15/12/2026: KHÔNG thêm luật phá hoà (kể cả ưu tiên AMF), giữ bộ chọn như cũ; bộ hoà còn lại đã hiện ở dòng "Phương án khác đạt tương đương" có sẵn (`ctlAlternatives`), không làm thêm chữ mới. Thiết bị không phải BĐK tổ máy (InteliDrive, InteliMains, DSE8003, DSE8660…, `ctlDeviceOf`) không bao giờ được chọn.
