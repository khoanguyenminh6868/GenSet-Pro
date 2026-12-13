# manual-bdk-day-du: phần trích manual bộ điều khiển (13/12/2026, sửa theo soát)

## Kết luận
- Đã sửa ba PR theo `soat-1598-1599-1602.md`, vẫn nháp, chồng nhau, chưa merge: #1598 → #1599 → #1602. Cần soát lại.
- So với bản bị soát: không mất chức năng nào trong 27 chức năng HSMT IB2600603983; DSE8810 thêm ngắn mạch (26 → 27).
- Văn xuôi đã cắt: mỗi quyển còn 17–49 % số từ bản cũ, câu dài nhất 38 từ (DSEG7300 / G7400 để ngoài git còn câu 51 từ, sửa trước khi nạp). Kiểm nguyên văn 34 quyển: 0 dòng sai.
- 12 sổ tay để ngoài git: 11 quyển chờ #1584 (gồm 057-112 = DSE6010 / 6020 trơn và 057-111 = DSE4410 / 4420 trơn, Khoa đã chốt đời), 1 quyển chưa rõ đời (DSE7510 MK1).

## SHA và kiểm
| | #1598 | #1599 | #1602 |
|---|---|---|---|
| SHA | 990467d2 | e49d6bd1 | 1fc513b5 |
| CI suppliers (verify, trọn bộ test, quality) | đạt | đạt | đạt |
| Bộ thấp nhất đủ, main ↔ #1602 (chỉ so model Deep Sea) | | | 0 gói đổi (1.428 gói có chữ HSMT, 264 gói nêu truyền thông); 174 dòng chỉ đổi tên DSE4510 → DSE4510 MKII (đến từ #1599), điểm giữ nguyên |
| Top 30 | chưa đo lại sau khi cắt; lượt soát trước 0 / 1.132 lượt đổi | như trái | như trái |

## Đã sửa gì
| Điểm soát | Cách sửa |
|---|---|
| `event_log` đọc số mục thành số sự kiện (11 / 10) | Đề mục thường bỏ số mục (bảng cảnh báo giữ vì bộ đọc cần). Nay 4510 / 4520 và 4520 MKII ra 50, 4310 / 4320 ra 15; 4510 MKII để trống vì bộ đọc chưa nhận câu "last 50" |
| Văn xuôi 51–57 % | Chỉ giữ ô tên + mã IEEE, dòng liệt kê, câu ngắn. 1066: 9.390 → 2.705 từ; 1067: 10.085 → 2.310; 1084: 8.933 → 2.072 |
| `ecu_support` từ câu điều kiện | Câu điều kiện chuyển sang Options. 7410 / 7420 / 8610 MKII và 61xx MKIII dựa datasheet; 8620 MKII, 8920 dựa dòng "ECU Port". Để trống ở 6010 / 6020 MKII, 4510 MKII, 7410, 7420, 8620 |
| Dòng chứng minh sai chức năng | Mục quá dòng đưa lên đầu bảng: quá dòng (50), chạm đất (51G), công suất ngược (32) mỗi mục một dòng riêng |
| Ô tên dính nhau, mất chữ | Tách theo ô trong PDF. "Undercurrent ot Underpower relay" là lỗi gõ của chính manual 61xx MKIII, giữ nguyên văn |
| Câu giữ thêm vì bộ đọc cần | Một câu của "Charge Alt Failure" và câu "The emergency stop button has been depressed." (chỉ có ô tên thì bộ đọc không nhận) |

**Không sửa, việc của bộ đọc (PR riêng):** dòng thật "CAN Port | Engine CAN Port" của 6010 / 6020 MKII chưa được nhận là `ecu_support`; câu "last 50"; mục 7 và 8 của bản soát (dòng có "only", `CTL_OPTION_FNS`).

**Giá trị bản chuẩn mất so với bản bị soát, ngoài `ecu_support`:** `prot_reverse_power` của 8660 MKII ("Mains Reverse Power" là chiều lưới, chuyển sang Options); `mains_failure` của 8860 (trước chỉ dựa đầu vào phụ).

## Câu cần quyết
1. "Mains Reverse Power" (8660 MKII, 8860) có tính là bảo vệ công suất ngược không? Đề xuất: không, vì HSMT hỏi công suất ngược của máy phát.
2. DSE4510 / 4520 đời cũ: sổ tay ghi nhật ký 15 sự kiện, datasheet 1043 ghi 50. Đang theo datasheet. Đề xuất: giữ 50 nhưng đánh dấu cần xác nhận.
3. Bản trích dài cũ vẫn nằm trong lịch sử commit của ba nhánh công khai. Squash merge thì main sạch; xoá nhánh sau khi merge.
4. Khoa tải giúp manual ComAp (danh sách dưới), hay bỏ qua? Đề xuất: InteliLite 4 AMF25 / AMF20 / AMF8 / AMF9 trước.
5. HGM6110 / HGM6120 không đuôi: hãng chỉ còn đăng bản N / U. Đề xuất: giữ "cần xác nhận đời".

## Model | trước | sau
"Chức năng" = số mục trong 27 mục CÓ DÒNG chứa từ khoá (`ctlLookupMd`), không phải số chấm đạt; chưa chạy lại Gợi ý. "Bản chuẩn" = số giá trị `controllers-features` đọc ra. Ba số: main → bản bị soát → nay.

| Model | Chức năng | Bản chuẩn | Còn thiếu dòng |
|---|---|---|---|
| DSE7410 MKII | 14 → 26 → 26 | 27 → 64 → 69 | hoà đồng bộ |
| DSE7420 MKII | 16 → 27 → 27 | 28 → 65 → 70 | – |
| DSE8610 MKII | 18 → 27 → 27 | 24 → 56 → 61 | – |
| DSE6110 MKIII | 10 → 23 → 23 | 18 → 52 → 55 | RS485, RS232, BMS, hoà |
| DSE6120 MKIII | 11 → 23 → 23 | 19 → 53 → 56 | như trên |
| DSE6010 / 6020 MKII | 18 → 21 → 21 | 6 → 9 → 8 | ngắn mạch, RS485, RS232, Ethernet, BMS, hoà |
| DSE4510 MKII | 0 → 20 → 20 | 0 → 8 → 7 | như trên, LCD |
| DSE4520 MKII | 17 → 21 → 21 | 7 → 10 → 10 | ngắn mạch, RS485, RS232, Ethernet, BMS, hoà |
| DSE3110 | 10 → 15 → 15 | 12 → 12 → 12 | quá tải, ngắn mạch, nhật ký, PF, kW, dòng, RS485, RS232, Ethernet, BMS, AMF, hoà |
| DSE8660 MKII | 15 → 20 → 20 | 26 → 36 → 34 | bảo vệ động cơ (module không có) |
| DSE8680 | 10 → 13 → 13 | 17 → 17 → 17 | bảo vệ động cơ (module không có) |
| DSE8610 | 22 → 27 → 27 | 19 → 22 → 22 | – |
| DSE7410 | 19 → 26 → 26 | 16 → 20 → 19 | hoà đồng bộ |
| DSE7420 | 20 → 27 → 27 | 17 → 21 → 20 | – |
| DSE4510 | 17 → 21 → 21 | 6 → 9 → 8 | ngắn mạch, RS485, RS232, Ethernet, BMS, hoà |
| DSE4520 | 17 → 21 → 21 | 7 → 10 → 9 | như trên |
| DSE4610 | 15 → 21 → 21 | 5 → 7 → 7 | như trên |
| DSE4620 | 16 → 21 → 21 | 5 → 7 → 7 | như trên |
| DSE4310 | 17 → 21 → 21 | 6 → 9 → 8 | như trên |
| DSE4320 | 17 → 21 → 21 | 7 → 10 → 9 | như trên |
| DSE8620 | 19 → 27 → 27 | 20 → 25 → 24 | – |
| DSE8620 MKII | 19 → 27 → 27 | 16 → 47 → 53 | – |
| DSE8660 | 18 → 21 → 21 | 18 → 19 → 19 | bảo vệ động cơ (module không có), ngắn mạch |
| DSE8810 | 18 → 26 → 27 | 20 → 24 → 24 | – |
| DSE8860 | 15 → 20 → 20 | 16 → 18 → 17 | bảo vệ động cơ (module không có), ngắn mạch |
| DSE8920 | 18 → 26 → 26 | 16 → 45 → 51 | RS232 |
| DSE8760 | 16 → 18 → 18 | 16 → 16 → 16 | bảo vệ động cơ, ngắn mạch, đo dòng, tự khởi động |
| DSE5510 | 21 → 25 → 25 | 17 → 18 → 18 | Ethernet, AMF |

Phần trích bỏ: lỗi của mô-đun mở rộng và bộ sạc DSENet, chữ trong hình màn hình mẫu. Dòng có dấu `*`, qua ECU, tuỳ cấu hình, tuỳ biến thể nằm ở bảng Options riêng, không chấm đạt.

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
**Deep Sea, đã trích, chưa nạp repo** (bản trích trong `trich-manual\`):

| Bản trích | Sổ tay | Vì sao chưa nạp |
|---|---|---|
| DSE6110-6120 | 057-095 ISSUE 3.5 | model chưa có tờ trong repo, chờ #1584 (suppliers/CLAUDE.md dòng 97); 25 NCC, 10 gói HSMT nhắc DSE6120 |
| DSE6110-6120-MKII | 057-236 ISSUE 2 (tiếng Anh) | như trên; khi nạp: DSE6120 MKII 0 → 21/27, DSE6110 MKII 0 → 20/27; 5 NCC, 1 gói HSMT nhắc DSE6120 MKII |
| DSE72xx-73xx | 057-074 ISSUE 15 | như trên (7310 / 7320 đời cũ: 43 NCC nhắc DSE7320); quyển chung nên 7210 / 7220 cũng để lại |
| DSE7110-7120 | 057-113 ISSUE 3 | như trên |
| DSEG8600, DSEG8900, DSEG8660, DSEG7300, DSEG7400 | 057-323, 343, 325, 389, 394 | model chưa có tờ; 0 NCC, 0 gói HSMT nhắc |
| DSE6010-6020-057-112 | 057-112 ISSUE 6 | thuộc DSE6010 / DSE6020 trơn (Khoa chốt; chữ "Mk2" trong quyển không phải MKII), chờ #1584 |
| DSE44xx-057-111 | 057-111 ISSUE 4 | thuộc DSE4410 / DSE4420 trơn (Khoa chốt), chờ #1584 |
| DSE7510-MK1 | 057-088 ISSUE 11 | quyển ghi "MK1", tờ trong repo ghi DSE7510 trơn |

**Deep Sea, còn thiếu tệp:** DSE44xx MKII (tệp trong lô là tiếng Tây Ban Nha, cần bản tiếng Anh); DSE7120 MKII (1 NCC nhắc); DSE6610 / 6620; DSE7450; DSE7570. DSE8710: có quyển 057-124 nhưng không có chương cảnh báo / đo lường đánh số nên không trích.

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
- Bản trích và script trước khi cắt: `trich-manual\ban-cu-day-du\`.
- Phần trích + script: `C:\Projects\GenSet Pro\genbid-work\dse-datasheets\trich-manual\` (`<model>.md`, `<model>.bang.json`; `trich.cjs`, `cau-hinh.cjs`; `kiem.cjs` kiểm nguyên văn; `nap.mjs` nạp vào repo; `do-bdk.mjs`, `do-thap-nhat.mjs` đo).
- Worktree: `C:\Projects\GenSet Pro\wt-manual-bdk`, `wt-manual-bdk-2`, `wt-manual-bdk-3` (cùng thư mục cha).
- Cấu hình lô 13/12: `cau-hinh-cu.cjs`. Phải dùng pdftotext của poppler; bản của Git (xpdf) làm lệch cột tên và mô tả.
- ComAp: `C:\Projects\GenSet Pro\genbid-work\bdk-datasheets\comap\manual\`.
- Nguồn mới: 1066 (7410 / 7420), 1067 (8610), 1068 (6110 / 6120), 1069 (6010 / 6020), 1070 (4510 / 4520), 1071 (3110), 1072 (8660), 1073 (8680), 1074 (8610), 1075 (7410 / 7420), 1076 (4510 / 4520), 1077 (4610 / 4620), 1078 (8620), 1079 (8620 MKII), 1080 (8660), 1081 (4310 / 4320), 1082 (8810), 1083 (8860), 1084 (8920), 1085 (8760), 1086 (5510).
