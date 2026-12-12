# So mắt 75 tờ PDF với số đã nạp (kaihua, pauway, voltgent)

Giá trị nạp: đầu nhánh #1544 (pauway 9ca07c6c), #1546 (voltgent 0745cd5d), #1552 (kaihua 7066b565), chạy `fromSupplier` của `web/catalog.js`. Tờ tải bằng curl cách nhau ≥ 2 s: cả 75 tờ HTTP 200, không 401/403/429, không tờ nào lỗi. Chi tiết từng tờ: `so-mat-pdf-75.tsv`.

| NCC | Số tờ | Số ô đã nạp đem so | Ô SAI (số/đơn vị/cột) | Kết luận |
|---|---|---|---|---|
| kaihua-genset | 25 | 1091 | 0 | ĐẠT |
| voltgent | 25 | 942 | 0 | ĐẠT |
| pauway-tianjin | 25 | 942 | 0 | ĐẠT |

So từng ô: model, động cơ, hãng/model đầu phát, công suất prime/standby kW/kVA, tần số, điện áp, dòng, tiêu hao 100/75/50 %, kích thước/khối lượng, bồn dầu, xi lanh, dung tích, tốc độ... Đã kiểm đúng cột prime/standby, 50/60 Hz, trần/vỏ và đơn vị. Không ô nào nạp sai số.

## Hai tờ K4 không được nạp
- n1007 KH-200GF (NT855-GA): reader từ chối (dung tích không ghi đơn vị). Số nạp của KH-200GF đến từ n1006 (...095009974.pdf): đã so với tờ n1006 (0 sai).
- n1106 HC-250GF (-2.pdf, TAD1341GE, 282/352 standby): reader từ chối (thiếu fuelsys/gov). Số nạp của HC-250GF đến từ n1059 (hc-250gf-1.pdf): đã so với tờ n1059 (0 sai).
Cả hai tờ được tải thêm để so; hai tờ K4 gốc không có số nào trong catalog để so.

## Lỗi lặp theo mẫu (đều là THIẾU hoặc CẮT CHỮ, không phải sai số)
- kaihua: chữ bị cắt ở ô dài (HC-BD4000 coolant "350L (engine", KH-200GF asp "Turbocharged and Charge"); KH-80GF/200GF cranking tờ ghi "12 | 24" chỉ nạp 12; bản container/vỏ nhiều tờ chưa nạp; HC-BD2200-60 và HC-1280GF không nạp công suất ("1360/ 1700" có dấu cách); HC-110GF "2150 ×900×1550" không nạp kích thước (dấu cách trước ×); HC-836GF2 thiếu hãng đầu phát.
- voltgent: asp/coolant bị cắt chữ ("Turbocharged and", "...(engine"); thiếu dòng điện ở VC1250/VC1675/VC2000/VM3575/VSC1000/VC1875 (hàng "400/230V" viết liền); thiếu tiêu hao ở chế độ ESP; bản Container chưa nạp; không có bản ghi đầu phát (tờ chỉ có controller; controller kiểm bằng text layer: ComAp InteliNano AMF 5 cho VSC11-5-S4, VF27.5-5E, VB55-5, VF33-6, VB63-6, còn lại Deep Sea DSE6120, khớp giá trị nạp).
- pauway: công suất không nạp ở PWM1250 (tờ gõ "PRP 900kW / 1125kW", kVA ghi nhầm kW), PWY550-60, PWSC550; bố cục B (PWSC*) cột 基本功率 chưa được coi là prime nên chỉ nạp standby (đúng câu hỏi 1 trong pdf-dot-1.md): prime và bản vỏ của PWSC28G/69/138E/275E/413X/550/1100/3000 chưa nạp; nhãn tiếng Anh "Overall Dimensions" và "8500x3150x3600mm" không nạp.
- Tờ tự mâu thuẫn: PWY550-60 tiêu hao 100 % 214.9 L/h so 75 % 81.7 L/h; số nạp đúng như tờ.

## Kết luận
ĐẠT cho cả ba NCC: 0 ô sai trên 75 tờ (2975 ô so). Cần xử lý là phần thiếu (prime pauway bố cục B, bản vỏ/container, cắt chữ), không phải số sai.
