---
name: chuan-hoa-datasheet
description: "Chuẩn hoá datasheet NCC (dòng máy, động cơ, đầu phát) thành bản chuẩn spec_std: luật chung Khoa chốt từ 24/11/2026; BĐK ở chuan-hoa-bdk, nguồn tờ hãng ở nguon-datasheet-hang"
metadata:
  node_type: memory
  type: project
  originSessionId: b49d0d88-7eb5-4bd3-b8c8-395854537175
  modified: 2026-12-16T04:21:35.072Z
---

Khoa 24/11/2026 giao: chuẩn hoá thông số dòng máy của các NCC và cả động cơ, đầu phát, bộ điều khiển. Ngoại lệ TỪNG CA (NCC, model, bảng) không ghi ở đây: tra nguyên văn ở `genbid-work\dieu-phoi\nghiem-thu\quyet-dinh-khoa-goc-2026-12-07.md` và `ROW_EXCEPTIONS` / `suppliers/CLAUDE.md` / `web/CLAUDE.md`. BĐK: [[chuan-hoa-bdk]]. Thứ tự nguồn, tờ hãng, Deep Sea, giá trị một nguồn: [[nguon-datasheet-hang]]. Giao việc: [[orchestrator-delegate-by-model]].

## Kiến trúc, thứ tự
- Bước: 1 bộ trường chuẩn → 2 lưu bản chuẩn → 3 bố cục / bảng chưa đọc → 4 nhãn chưa nhận → 5 nơi dùng đọc bản chuẩn. Khoa: "Sau khi chuẩn hoá, Web sẽ chỉ xuất hiện các thông tin đã được chuẩn hoá này."
- Bản chuẩn do workflow sinh, đăng BẢNG RIÊNG `spec_std` của Supabase (không realtime, không trigger nhật ký, không commit tệp sinh vào git); git giữ bảng gốc + code đọc (Khoa 24/11). Merge bộ đọc là `spec_std` tự đăng lại.
- Bộ trường bám bộ mã yêu cầu HSMT `suppliers/reqcodes.mjs`. Thêm TRƯỜNG mới phải trình Khoa; chỉ nối thêm khoá / nhãn cho trường ĐÃ duyệt thì không cần trình (Khoa 24/11 "Làm như đề xuất, không cần trình").
- Khoa 25/11: trường có trong bộ chuẩn mà chưa đọc thì thêm bộ đọc và lấy lại data ("Thêm các thông số chưa có vào, và lấy lại data").
- Khoa 01/12: màn Thông số theo bản chuẩn làm SONG SONG với việc bật cờ Gợi ý, mỗi nhóm số một PR. Thứ tự màn (02/12): 5 nhóm động cơ (xong) → định mức đầu phát → bộ điều khiển. Cờ `GENBID_STD_ENGINE`: Khoa 07/12 "sao ko bỏ trong config cho nhanh … ok" → MẶC ĐỊNH BẬT trong mã, `=0` để tắt khẩn (cách đặt: `bot/sandbox/README.md`).
- Em được chạy lệnh CHỈ ĐỌC từ máy bằng token bot để kiểm dữ liệu web thật (Khoa 02/12/2026).

## Trường
- Thêm trường "thương hiệu ở đâu" (nước của thương hiệu + nhóm Trung Quốc / G7 / G20 / EU), tách khỏi "nơi sản xuất", cho cả tổ máy, động cơ, đầu phát, BĐK (Khoa 24/11).
- Công suất động cơ: lưu kWm (prime / standby, tốc độ) + kVA và kW điện của tổ máy mà nguồn ghi cho động cơ đó; không ghi kVA thì để trống, không quy đổi. Nguồn ghi HP thì CHỈ giữ `power_hp` nguồn ghi, không thêm kWm quy đổi (24/11).
- Ô "kW/Hp": bản chuẩn ghi số HP nguồn có ghi (không quy đổi) và số thứ hai theo tốc độ ("11/1500 13/1800"); ô hai tốc độ trong một ô ("1500/1800") giữ đường cũ (Khoa 01/12). Không đặt luật chung "nhãn kW/Hp một số của NCC X = kW"; số thiếu đơn vị đánh dấu cần xác nhận.
- HSMT ghi kVA / kW điện ở mục động cơ: kVA và cặp kVA/kW là yêu cầu của TỔ MÁY (so kVA / kW điện tổ máy, không so kWm); chỉ khi kW = 0,8 × kVA mới coi là mức tối thiểu kWm. Không thêm câu hỏi làm rõ HSMT cho ca này (24/11).
- Đầu phát: bộ trường theo tờ Leroy-Somer TAL (bước quấn, số đầu dây, độ cao, tốc độ vượt, lưu lượng gió, ngắn mạch duy trì, hệ kích từ, AVR, ổn định điện áp, THD, TIF, THF, bảng công suất theo chế độ / nhiệt độ / cấp cách điện / pha / điện áp); lưu điện theo TỪNG mức điện áp (24/11). Thêm `phases`, `ambient`, trường quá tải (25/11).
- Kích từ (24/11): chỉ nguồn ghi self-excited mới là `self_excited`; "Brushless" là TRƯỜNG riêng (không chổi than), ô "Brushless, self-excited" ra hai giá trị, ô chỉ "Brushless" không suy ra tự kích.
- SCR (tỷ số ngắn mạch) KHÁC dòng ngắn mạch duy trì: không vào `short_circuit` (24/11). Nhãn "Altitude" là môi trường TỔ MÁY (`genset.ambient`). Độ cao / nhiệt độ trong khối đầu phát mà bảng không có tiêu đề phần → tính cho tổ máy (25/11).
- Cột "Open type / Silent type" / Open / Soundproof / Trailer → một trường kiểu tổ máy `genset_type` chứa các kiểu có, không tách hai dòng (24/11, 30/11).
- Động cơ thêm điện áp hệ thống điện (VDC), `ambient`. KHÔNG thêm trường khối lượng động cơ (Khoa 30/11).
- Đầu phát (Khoa 08/12, #1371): `poles` + cột `rpm` trong `ratings` theo tần số, chỉ khi tờ ghi; tờ chỉ ghi số cực thì kiểm ghép được tính n = 120 f / p nhưng không ghi số tính vào bản chuẩn; tờ tự lệch (Shangyan) để trống.
- `winding` (cuộn dây) trong `ratings` đầu phát, `winding_note` là khoá riêng; nhãn kiểu "Cuộn dây 13/14 (khuyến nghị 380 V 60 Hz)" (02/12).
- Ô "H /IP22 or F/IP21" ghi hai cấp cách điện + hai IP; "Aftercooled" vào làm mát khí nạp; số ổ đỡ bằng chữ (Single / 单, Two / 双) đổi sang số (30/11).

## Đọc giá trị
- Khoa 12/12 duyệt: himoinsa / himoinsa-china "Cooling Air Flow" → gió két nước CHỈ khi cùng bảng có dòng "Alternator fan air flow", và dòng đó → gió đầu phát (teksan không có dòng đó: giữ y cũ); westinpower "Engine air flow" dưới mục "Air intake" → khí nạp, ô ghi "L/min" để chưa đọc được (nghi nguồn sai đơn vị, KHÔNG tự đổi m³/min); longhong "电压调整范围", shanhua "电压整定范围" → dải chỉnh điện áp (theo chữ Hán).
- Khoa 15/12/2026 (nhãn): dòng tiêu đề "1,500 RPM (50Hz)" là tốc độ hãng; "12 volt starter motor" = điện áp hệ thống điện; "Direct injection" = hệ thống phun; "litres (US gal)" lấy đơn vị từ nhãn dòng. Ô lọc Động cơ theo tờ hãng cả làm mát, nạp khí, khởi động.
- Khoa 15/12/2026 (màn Động cơ): gộp nhãn / đơn vị cho cùng một số ("41 kW" / "41 kWm"); 50 Hz ↔ 1500 rpm, 60 Hz ↔ 1800 rpm coi là không trái nhau (máy 4 cực), ghi chú giữ cả hai. Tờ tự mâu thuẫn số xi lanh với hình học: bỏ số xi lanh.
- Khoa 15/12/2026 (ngoại lệ): tờ ghi "Stamford technology" + mã khung trơn: không tạo khoá đầu phát chung, giữ ô cho đúng tổ máy của tờ (uleengen). Số pha tờ không ghi chữ pha (fg-wilson 1 pha theo brochure): ngoại lệ tường minh ở bản chuẩn. Trang danh sách bỏ hãng cả lớp, nhưng sản phẩm tự ghi hãng thì khôi phục bằng ngoại lệ (tecgen n795 Ricardo).
- Khoa 15/12/2026: dao động điện áp (AVR) của tờ đầu phát khác cuộn dây / điện áp vẫn dùng được, chỉ để chuyển "cần xác nhận", không cộng điểm đạt (HCI634H).
- Các cách viết cùng nghĩa gộp thành MỘT giá trị sau chuẩn hoá ("150 × 185" = "150 X 185", "39.2 L" = "39,2 L", "15.0:1" = "15 : 1", "Electronic" = "Electronic Governor" = "Electrical", "&" = "and"); cộng dồn số NCC; số khác thật thì hiện riêng (Khoa 24/11).
- Bỏ MỌI trần số dòng mỗi tài liệu (Khoa 24/11: "giới hạn 700 đó cần bỏ cho toàn bộ các tài liệu"), giữ đủ trong `specTables`.
- Chữ bị cắt ô ("Turbocharged and", "Turbo,") → ghép dòng kế của tệp nguồn ("Aftercooled"… 1–3 dòng dưới) thành `turbo_aftercooled`; ghép không ra đúng một giá trị thì để chưa chuẩn, không ghi `turbo` từ ô cắt (30/11).
- Ô điều tốc ghi đủ chữ hai kiểu ("Mechanical/ Electrical") → ghi cả hai; "Electronic/M" để chưa chuẩn (nguồn không giải nghĩa "M"). Chữ hệ thống nhiên liệu dưới nhãn điều tốc → để TRỐNG, là luật theo chữ (30/11).
- Câu định nghĩa PRP ("10 % quá tải 1 giờ trong 12 giờ") không tính là quá tải của model (30/11).
- Lỗi bộ đọc thì sửa bộ đọc theo mẫu, không trình, không đưa từng ca vào danh sách; lệch cột → sửa bộ đọc gán theo VỊ TRÍ cột, không dùng ngoại lệ bỏ; ô gộp nhiều model / dòng lệch số ô thì không đọc (24/11, 01/12).
- Lượt đọc theo tiêu đề đọc ĐẦY ĐỦ các cột sau đường kính; inch có đơn vị → mm (×25,4); ô hai đơn vị đọc phần mm như nguồn ghi; ô "số xi lanh-đường kính×hành trình" đọc khi nhãn ghi đúng thứ tự (Khoa 01/12).
- Bảng nhãn nhiều model: ô gộp một giá trị KHÔNG gán cho mọi model; dòng 2 ô mỗi model (50 / 60 Hz) đọc theo cặp tần số; ngưỡng bảng strict 20 % giữ (01/12). Bảng hai cột riêng 缸径 | 行程 đọc cả hai (01/12).
- Lỗi nguồn ở cột dung tích (ghi số xi lanh ở cột "排量L"): không chỉ `dropspec`, phải điều tra bố cục và đọc đúng trường (30/11).
- Tờ một máy không ghi tên tổ máy → model lấy từ tên trang, chỉ tờ hãng một model, danh sách tường minh (30/11).
- Giá trị lẻ mâu thuẫn nguồn: Khoa chọn ngoại lệ TƯỜNG MINH từng ca, không nới luật chung (25/11; luật ở `PHIEN-CON.md`). Danh sách theo NCC (vd `DASH_FIX` gạch "－") thêm NCC khác phải hỏi.
- Hãng ghi ở ô của một NCC gán cho cả khoá động cơ kể cả dòng NCC khác: "follow the rule". Bí danh hãng tường minh (Rehlko → Kohler), không gộp hãng khác theo suy diễn (30/11).
- Không gộp mã theo suy luận (vd Stamford đuôi "1" / "41": không có bằng chứng hãng thì không gộp, đừng đề xuất lại). Mã trùng CHÍNH XÁC với mã đã có hãng thì nhập vào mục có hãng.

## Nhiên liệu
- Khoa 01/12 nới luật "diesel chỉ từ trang hãng": nhận nhãn Fuel / Fuel type của CHÍNH bảng NCC khi bảng không có dấu khí / xăng (bảng có mã động cơ đụng bảng khí thì để trống); tờ Volvo Penta ghi nhiên liệu theo cột; tên trang "Diesel Generator" CHƯA là nguồn diesel; HFO / dual fuel để trống, HVO tính diesel. Khoa 30/11 không nhận phương án chỉ ghi vào bản chuẩn: phải đọc nhiên liệu cho đúng.

## Kiểm trùng / sai (bước 5)
- Định nghĩa trùng / sai, bộ kiểm giá trị, `dropspec` / `fixspec`, tab "Giá trị nghi sai", đo top 30 khi đọc thêm: [[so-sai-nguon]].
- Khoa bảo BỎ QUA, đừng nhắc lại (30/11): thử Supabase thật, xoá nhánh `catalog-b2` / `noi-chuan-hoa`, đổi `.firecrawl-key-2`, chép `CLAUDE.md` ra ngoài; S12A2-PTA2 / S16R2-PTAW-E (01/12).

## Gợi ý cấu hình + web đọc bản chuẩn
- Khoa 30/11 (Q1): Gợi ý cấu hình ĐỌC `spec_std`, không tự sinh bản riêng; "dữ liệu chỉ là 1, không được lệch" → dấu phiên bản chung, khác dấu thì không trộn. Q1-A: NCC chưa vào bản chuẩn (hết hạn chờ) thì lượt chạy không có các NCC đó, ghi rõ "N NCC chưa vào bản chuẩn"; Q1-B: bot chạy đúng mã đã dựng bản chuẩn; Q1-C: hạn chờ 20 phút.
- Dấu phiên bản (30/11): cùng dấu mà model không có số trong bản chuẩn → riêng model đó giữ đường cũ; hết 20 phút dấu vẫn lệch / bản chuẩn ghi dở → chạy đường cũ và ghi rõ, không dừng lượt; `READERS` tính tự động theo import.
- Khoa 01/12: bot lấy SỐ + `ids` từ bản chuẩn nhưng GIỮ luật loại đã chốt (xi lanh / dung tích ≥ 3 NCC và gấp 3 lần; tỉ số nén chỉ loại khi mọi nguồn một số; nguồn mâu thuẫn giữ dòng); hàm chung ở `web/spec-std.js`; bản chuẩn ghi nhóm "NCC chép chung bảng = một phiếu" và cờ "dòng tự mâu thuẫn hình học"; chấp nhận khác biệt do bản chuẩn đọc đúng hơn (nhóm D1, D5, N1).
- Khoa 07/12 (cờ `GENBID_STD_ENGINE`): Q1 PR sửa cổng bot BỎ QUA NCC `incomplete` khi quyết dùng bản chuẩn (hichai-power, kubota, starlight-power, yingtai-group từng làm cả lượt về đường cũ, K4); Q2 CHẤP NHẬN N1 (tỉ số nén từ bảng cột của một NCC, như D1 / D5).
- Bản chuẩn mang danh sách NCC theo từng giá trị + cờ tờ hãng; giữ id NCC đầy đủ; cờ `maker` có khi nguồn là hãng của đúng loại bộ phận dù model chưa rõ hãng (30/11).
- Số xi lanh bằng phiếu: hiện CẢ các số kèm ghi chú. Tiêu hao / độ ồn / kích thước / khối lượng trên màn động cơ giữ như cũ. Số theo DÒNG NCC (công suất, tiêu hao, tần số, khối lượng) Gợi ý vẫn đọc dòng (30/11).
- Gộp làm tròn: số đại diện = số chính xác nhất dù một NCC ghi; gộp bắc cầu dung tích chỉ khác làm tròn: giữ; tỉ số nén màn Thông số gộp theo `sameCompr` / `roundCompat` của Gợi ý, số NCC nhóm gộp là HỢP danh sách NCC (`roundCompat` không bắc cầu, gộp bằng union-find) (30/11).
- Màn Thông số: dòng "còn N nguồn ghi số không rõ đơn vị, chưa tính"; tải bản chuẩn quá 30 giây coi là lỗi và hiện lý do (01/12).
- Việc nhỏ sửa được trong cùng PR thì sửa luôn, đừng đề xuất để sau (Khoa 01/12: "Sao ko fix?").

Liên quan [[supplier-db]], [[config-suggest]], [[so-sai-nguon]].
