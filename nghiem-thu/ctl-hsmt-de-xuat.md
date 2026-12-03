# Yêu cầu đặc biệt về bộ điều khiển trong HSMT: KHẢO SÁT + ĐỀ XUẤT luật chấm (03/12/2026, không sửa mã, không PR)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** HSMT đòi BĐK nhiều nhất ở BẢO VỆ (568 / 801 gói mua mới có dòng BĐK), màn hình (524), cảnh báo (502), hãng / xuất xứ (471), loại AMF / kỹ thuật số (428), truyền thông (381). Năm ý bảo vệ HSMT đòi nhiều nhất đều là ý ĐỘNG CƠ: áp dầu thấp 419 gói, nhiệt độ nước cao 397, quá tốc 320, quá tải 319, mức nhiên liệu 289 (ANSI chỉ 2 gói). Bản chuẩn BĐK hôm nay KHÔNG có ý động cơ nào → luật có cấu trúc chỉ đáng làm SAU bộ đọc mới SmartGen / DSE.
- **Agent chấm "đạt" khá đúng:** 759 lá đạt (293 ca khác nhau) của nhóm "chỉ agent đọc": đúng 689 (91 %); sai rõ 22 lá / 12 ca (gộp nhiều ý mà trích 1 ý 16; dòng "Optional" chấm đạt 4; trích sai dòng 2); yếu / một phần 20 lá; mơ hồ (HSMT ghi "đầy đủ chức năng") 28 lá. Không có ca "đạt" mà datasheet nói ngược.
- **Chỗ hỏng thật là "chưa rõ" và không nhất quán:** 542 lá chưa rõ / cần xác nhận: 94 là bản sao BĐK NCC chào (code không chấm ngoài truyền thông, đúng thiết kế); ~120 là DSE7320 MKII ở 3 lượt 12–18/11 (trước khi lưu manual [deep-sea-electronics 1016] 21/11): nay datasheet có dòng, lượt IB2600603983 (21/11) chấm đạt đúng các ý đó, kết quả cũ không tự cập nhật. 44 nhóm (BĐK × ý) có lượt đạt lượt chưa rõ.
- **Ca agent để "chưa rõ" mà luật số sẽ quyết được:** DSE7320 MKII nguồn "8 V to 35 V DC" ↔ HSMT 8–36 VDC; InteliLite 4 AMF25 / MRS16 "-20˚C to +70˚C" (bản thường) ↔ HSMT −25 °C; HGM9510 chỉ "Reverse Power" (kW) ↔ HSMT công suất phản kháng ngược (đúng là chưa rõ).
- **Bản chuẩn trả lời được bao nhiêu:** 484 lá bảo vệ / cảnh báo (agent, có tên ý rõ) → bản chuẩn hôm nay trả lời 81–94 (17–19 %): quá dòng, công suất ngược, dừng khẩn (bool), điện áp / tần số / quá tốc chỉ ở ComAp (bảng ANSI). Áp dầu, nhiệt nước, mức nhiên liệu, mức nước, khởi động không thành, lỗi cảm biến: 0.
- **Dữ liệu dùng (đọc được từ cloud, KHÔNG cần token):** web `/api/requests` qua proxy: `configmatch` 20 gói / 23 lượt / 86 cấu hình (mới nhất 01/12), `analysis` 1.308 gói (1.304 có chữ kỹ thuật, bản 02/12); repo main e0ba3716 (`cn/` 7 hãng BĐK, bản chuẩn dựng tại chỗ). KHÔNG dùng: chữ HSMT gốc (chỉ 12 gói `kiem-rong/data`, bidhist cắt 6.000 ký tự) — đếm yêu cầu theo Phân tích (agent đã đọc HSMT, trích nguyên văn ở `quote`), có thể sót dòng. Đếm bằng regex: TRẦN TRÊN, có rác (mục 1.3).
- **Đề xuất (mục 3):** hàm thuần `ctlFeatureEval` cùng kiểu `commEval`: đọc `parts[]` → id tên chuẩn (từ điển tiếng Việt, ~45 id = 31 tên ANSI của `bdk-bao-ve-de-xuat` + ~12 ý động cơ) + ngưỡng số → đối chiếu bản chuẩn BĐK → nhãn đạt / không đạt / cần xác nhận / chưa rõ + `sourceQuote` = `raw` của giá trị bản chuẩn. Dòng datasheet thô chỉ làm GỢI Ý cho agent, không chấm.
- **Ước công:** từ điển + đọc yêu cầu 1 phiên; nối `check` (đường lấy doc BĐK, nhãn, lũy đẳng, hồi quy) 1–2 phiên; tổng 2–3 phiên SAU bộ đọc B (SmartGen SHUTDOWN / WARNING + DSE IEEE, 1–2 phiên, đã đề xuất ở `bdk-bao-ve-de-xuat.md`). Làm trước B: chỉ ~18 % lá bảo vệ có dữ liệu. **Không cần đo top 30** khi chỉ đổi chấm (`check` / `rankConfigs`, không đổi `candidates` / `modelFacts`); cần cập nhật `fixtures/runs` + chạy lại `check` trên 20 configmatch đã lưu, liệt kê mọi lá đổi.

## Câu cần Khoa duyệt (mỗi câu có đề xuất)
1. **Phạm vi đợt 1**: **Đề xuất:** bảo vệ + cảnh báo + các mục có SỐ (nhật ký ≥ N sự kiện, hoà tối đa N tổ, số ngõ vào / ra, nhiệt độ làm việc, dải nguồn DC, IP, màn hình inch / px, ngôn ngữ). Đo lường / hiển thị thông số (689 gói; 115 ca đạt soát ở mục 2.2 gần như đều đúng) để agent.
2. **Dòng datasheet thô có được chấm "đạt"?** **Đề xuất: KHÔNG.** Chỉ giá trị bản chuẩn được chấm; dòng thô chỉ in gợi ý (như `CTL_WORDS`). Lý do: dòng thô gắn nhầm sản phẩm khác (DSE8610 MKII nhận "G8900 7” Colour Parallel Genset Controller" [1034]), inch của kích thước vỏ, dòng "Optional", câu chung "with protection".
3. **Code có đè check của agent?** **Đề xuất:** code nâng "chưa rõ" → đạt / không đạt / cần xác nhận theo bản chuẩn; hạ "đạt" của agent chỉ khi bản chuẩn ghi SỐ trái HSMT; bản chuẩn không có dữ liệu thì giữ check agent (như `commWords`, giữ bản agent ở `codeWas`).
4. **"Cảnh báo & tắt máy" có phân biệt mức?** **Đề xuất:** HSMT ghi tắt / dừng máy → ý đó phải ở `protections` (bool); chỉ ghi "cảnh báo" → `protections` hoặc `alarms` đều đạt.
5. **Ca mơ hồ "đầy đủ chức năng bảo vệ / các bảo vệ cần thiết / … / v.v."** (79–107 gói): **Đề xuất:** không chấm theo danh sách; đạt "(yêu cầu chung)" khi bản chuẩn có đủ bộ cơ bản 5 ý HSMT đòi nhiều nhất (áp dầu thấp, nhiệt nước cao, quá tốc, quá / thấp áp, quá / thấp tần), không thì chưa rõ; phần liệt kê trước "…" vẫn chấm từng ý.
6. **Ngôn ngữ**: danh sách hãng ghi ĐÓNG ("Chinese, English, Spanish… French") thiếu tiếng Việt, HSMT đòi tiếng Việt? **Đề xuất: cần xác nhận** (firmware có thể thêm), không "không đạt". "Multiple language support" → chưa rõ. HSMT "Việt hoặc Anh" + danh sách có English → đạt.
7. **Số kém HSMT nhưng có biến thể** (AMF25 −20 °C bản thường, dòng "-40˚C to +70˚C" của bản khác) → **Đề xuất: cần xác nhận (ghi tên biến thể)**; không có biến thể (DSE7320 MKII 35 V < 36 V) → **không đạt** kèm hai số. Không dung sai (như luật số khác).
8. **Thêm ~12 tên chuẩn ý ĐỘNG CƠ** vào bảng 31 tên (áp dầu thấp, nhiệt nước cao / thấp, nhiệt dầu cao, mức nước thấp, mức nhiên liệu thấp, khởi động / dừng không thành, lỗi cảm biến, lỗi sạc, thấp / quá áp ắc quy đã có = 27X / 59X), vẫn trong trường `protections` / `alarms` (không trường mới)? **Đề xuất: CÓ, làm cùng bộ đọc B**; mã DSE IEEE 26 / 63 / 71 theo câu 9 của `bdk-bao-ve-de-xuat.md`.
9. **Bản sao BĐK NCC chào (`ctlTwin`, 94 lá chưa rõ)**: luật mới chấm luôn các nhóm ngoài truyền thông? **Đề xuất: CÓ** (không đổi cách sinh bản sao).
10. **Kết quả đã lưu**: chấm lại khi bản chuẩn đổi (~120 lá DSE7320 MKII cũ)? **Đề xuất:** chỉ khi Gợi ý lại / `keepFound` (check lũy đẳng), không tự đăng lại hàng loạt.

## 1. Yêu cầu BĐK trong HSMT (Phân tích, mọi gói đọc được)

Nguồn: `kind=docs&coll=analysis` (web, 1.308 gói, `updated_at` mới nhất 2026-12-02T03:15Z), mục `technicalSpecs` (49.350 dòng). Dòng BĐK = tên mục (hoặc chữ yêu cầu / trích dẫn) có "bộ / bảng / mô-đun / hệ thống điều khiển", "controller", "BĐK" và KHÔNG nói ATS, AVR / điều áp, điều tốc, tủ điện, máy cắt, UPS. Ra **3.885 dòng / 850 gói**; gói mua mới (tên gói không mở bằng sửa chữa / bảo dưỡng / bảo trì / dịch vụ / thay vật tư / đại tu / nâng cấp) **801 gói**. Một dòng có thể vào nhiều loại. Script: `nghiem-thu/ctl-hsmt-de-xuat/scan.mjs`, `sub.mjs`, `protcount.mjs`; danh sách dòng: bảng `A-hsmt` của `.tsv` (chỉ TBMT + nhãn mục của Phân tích + loại, không chép chữ HSMT).

### 1.1 Theo loại (số gói)
| loại | gói (mọi) | gói mua mới | chi tiết (gói, mua mới) |
|---|---:|---:|---|
| Loại BĐK (AMF / kỹ thuật số / vi xử lý / tự khởi động) | 434 | 428 | kỹ thuật số / vi xử lý 372; AMF / mất lưới nêu thẳng 100; "loại cơ" 1 |
| Hoà đồng bộ / chia tải | 82 | 73 | có SỐ tổ hoà ("tối thiểu 4 máy", "từ 2 tổ trở lên") 15–21 |
| Truyền thông | 388 | 381 | RS485 / Modbus 218; USB 188; web / app / IoT / Internet 99; 3G-5G / GSM / SMS 68; CAN / J1939 53; BMS / SCADA / SNMP 53; Ethernet / TCP 44 |
| **Bảo vệ** (có chữ bảo vệ / dừng / tắt máy / shutdown / trip) | 582 | 568 | xem 1.2 |
| Cảnh báo | 520 | 502 | |
| Màn hình | 536 | 524 | LCD 450; đèn LED 184; độ phân giải (128×64…) 70; kích thước inch 11; cảm ứng 5; màu / TFT 3 |
| Ngôn ngữ | 138 | 137 | tiếng Việt 106; tiếng Anh 102 (thường "Việt hoặc Anh"); đa ngôn ngữ / số ngôn ngữ 14 |
| Ngõ vào / ra | 93 | 86 | có SỐ ngõ ("9DI/8DO và 4AI", "06 ngõ vào") 11; còn lại là tiếp điểm khô khởi động từ xa |
| Nhật ký sự kiện | 197 | 191 | có SỐ sự kiện / lỗi ("≥ 50 lỗi", "250 sự kiện") 84 |
| Chứng nhận / tiêu chuẩn của BĐK | 66 | 66 | IEC / EN / BS EN 57; CE 13; NFPA 10; UL 8 |
| Cấp bảo vệ IP của BĐK | 130 | 128 | IP65 trở lên 113; IP54 / 55 8 |
| Hãng / xuất xứ | 485 | 471 | G7 / G20 / xuất xứ 232; nêu hãng / model cụ thể (Deep Sea, SmartGen, ComAp, PowerCommand, Power Wizard…) 117; "cùng hãng tổ máy" 68 |
| Đo lường / hiển thị thông số | 725 | 689 | |
| Vận hành (chế độ, phím, khoá đề) | 605 | 583 | |
| Khác (nhiệt độ làm việc, nguồn DC, bảo trì, lập trình / PLC, mật khẩu, hẹn giờ) | 302 | 281 | |
| có "tương đương" | 127 | 122 | |
| mơ hồ ("đầy đủ", "cần thiết", "cơ bản", "…", "v.v.") | 79 | 79 | dạng rộng hơn: 107 |
| không vào loại nào | 216 dòng | | phụ kiện, năm sản xuất, "thay bộ điều khiển GC310"… |

### 1.2 Ý bảo vệ HSMT nêu (568 gói mua mới có dòng bảo vệ)
| ý | gói | | ý | gói |
|---|---:|---|---|---:|
| áp suất dầu thấp | 419 | | quá dòng | 222 |
| nhiệt độ nước / động cơ cao | 397 | | ngắn mạch | 203 |
| điện áp cao / thấp | 327 | | khởi động / dừng không thành | 99 |
| quá tốc / thấp tốc | 320 | | mất / lệch / thứ tự pha | 58 |
| quá tải | 319 | | công suất ngược | 46 |
| tần số cao / thấp | 311 | | mức nước làm mát | 42 |
| dừng khẩn cấp | 300 | | kích từ | 32 |
| ắc quy (thấp / cao áp, sạc) | 291 | | lỗi cảm biến | 26 |
| mức nhiên liệu thấp | 289 | | chạm đất | 16 |
| | | | ghi mã ANSI / IEEE | 2 |

HSMT viết bằng TÊN tiếng Việt, gần như không bao giờ bằng mã ANSI → luật phải có từ điển tiếng Việt → tên chuẩn.

### 1.3 Độ tin của đếm
- Regex trên Phân tích, không soát từng dòng: trần trên. Mẫu soát (8 dòng ngẫu nhiên mỗi loại): bảo vệ bản đầu lấy cả dòng HIỂN THỊ "nhiệt độ nước, áp suất dầu" (đã sửa: bắt buộc chữ bảo vệ / dừng / tắt máy, 628 → 568 gói); "chứng nhận" bản đầu lấy CO/CQ (đã bỏ); "nhật ký" lấy "sự kiện" trong câu hiển thị; "io" lấy "tiếp điểm khô" khởi động từ xa.
- Lọc gói sửa chữa theo tên gói chỉ bắt 49 gói; còn gói bảo trì tên khác ("Mua sắm vật tư…") nằm trong "mua mới".
- Phân tích là bản agent đọc HSMT: dòng Phân tích bỏ thì ở đây thiếu.

## 2. Kết quả Gợi ý cấu hình đã lưu: agent chấm BĐK đúng / sai thế nào

Nguồn: `kind=docs&coll=configmatch` (20 gói, 23 lượt kể cả gói nhiều cỡ, 86 cấu hình; lượt mới nhất IB2600601829 / IB2600617747 01/12). 17 lượt có check BĐK, 70 cấu hình. Mỗi check tách tới phần lá (`parts[]`): **1.704 lá**. Đối chiếu với dòng datasheet hôm nay: `controllerSheetFacts` trên `cn/` 7 hãng BĐK (main e0ba3716) + bản chuẩn BĐK (`bdk-bao-ve-de-xuat/dump.mjs`). Script: `leaves.mjs`, `sheet.mjs`, `eval.mjs`, `verdict.mjs`, `consist.mjs`, `unc.mjs`, `cover.mjs`; danh sách: bảng `B-dat` (mọi ca đạt, khác nhau) và `C-chua-ro` (mọi lá chưa rõ / cần xác nhận) của `.tsv`.

### 2.1 Theo mã
| mã | luật code | đạt | chưa rõ | cần xác nhận | không đạt |
|---|---|---:|---:|---:|---:|
| ctl_comm | có (`commEval`, mô-đun) | 106 | 23 | | 2 |
| ctl_origin | có (nơi SX) | 10 | 9 | 5 | |
| ctl_start_amf | một phần (loại AMF) | 131 | 71 | 2 | |
| ctl_parallel / ctl_make / ctl_model | có (loại sync / hãng nêu) | 32 | 11 | | |
| **ctl_protection** | **chỉ agent** | 240 | 203 | | |
| **ctl_alarm_log** | **chỉ agent** | 140 | 62 | | |
| **ctl_measure** | **chỉ agent** | 313 | 224 | 2 | |
| **ctl_display_lang** | **chỉ agent** | 2 | 15 | 5 | |
| **ctl_type** | **chỉ agent** | 20 | 6 | | |
| **other** (nhiệt độ, nguồn, IP, bảo trì…) | **chỉ agent** | 25 | 12 | | |
| lượt cũ chưa có mã (29/10–04/11) | chỉ agent | 19 | 13 | | 1 |

Nhóm chỉ agent: **1.302 lá** (759 đạt, 535 chưa rõ, 7 cần xác nhận, 1 không đạt do code: cấu hình không có BĐK).

### 2.2 Lá ĐẠT: soát từng ca (293 ca khác nhau = BĐK × mục × câu trích)
| kết luận | ca | lá |
|---|---:|---:|
| Đúng (câu trích chứng minh đúng ý) | 255 | 689 |
| SAI: mục gộp nhiều ý ("Đo lường thông số đầu phát: V, A, Hz, PF, kW, ắc quy"), trích MỘT ý, chấm đạt cả mục | 8 | 16 |
| SAI: dòng "Optional (standard at 24V): Oil pressure, water temperature" (Kohler APM403, dòng NCC) chấm đạt | 3 | 4 |
| SAI trích: "tần số định mức 50/60 Hz" ← "40-70 Hz … Speed governor" (dải ngõ ra điều tốc, InteliGen NTC) | 1 | 2 |
| Yếu: kết luận có thể đúng, dòng trích không chứng minh (loại BĐK ← dòng LCD / "132 × 64 px"; đo điện áp ắc quy ← bảo vệ 27X; lịch sử lỗi ← câu cảnh báo LCD; đèn LED từng trạng thái ← "illuminated LEDs") | 7 | 10 |
| Một phần: mục hai ý (quá tải / quá dòng; quá dòng / cắt tải) trích một ý | 3 | 10 |
| Mơ hồ: HSMT "đầy đủ chức năng bảo vệ / cảnh báo", "dừng máy khi vượt ngưỡng" → câu chung "with protection", "display warnings, shutdown"; "điều chỉnh điện áp kỹ thuật số" ← "governor & AVR control" | 15 | 28 |

Ca sai cụ thể (TBMT → BĐK → mục):
- Gộp ý: IB2600581977 cấu hình 1, 2, 5 (HGM6120N) và 3 (HGM6120U): "Đo lường, hiển thị thông số đầu phát" ← "| Power factor | PF"; "Đo lường, hiển thị thông số cơ bản" (giờ chạy + nhiệt nước + áp nhớt) ← "Accumulated running hours"; "Chức năng bảo vệ" ← "| 10 | Fail to Start"; "Chức năng vận hành" (phím, dừng khẩn, báo lỗi) ← "| Auto | Pressing this key…". Lượt 04/11, trước bộ mã yêu cầu tách `parts` (06/11): lượt sau không còn dạng này.
- Optional: IB2600594596 cỡ 400 cấu hình 1–2 (Kohler APM403): "Nhiệt độ nước làm mát", "Áp lực nhớt" ← "Optional (standard at 24V): …" (đúng ra: cần xác nhận / bản 24 V).
- Trích sai: IB2600604739 cỡ 250 (InteliGen NTC): "Tần số định mức bộ điều khiển 50 Hz / 60 Hz" ← "| 40-70 Hz (accuracy 0.1 Hz) | Speed governor" (bẫy (9) của `suppliers/CLAUDE.md`).

Không có ca "đạt" nào mà datasheet ghi NGƯỢC (số thấp hơn, không có). Lỗi của agent ở nhóm này là trích thiếu / trích nhầm dòng, không phải kết luận ngược.

### 2.3 Lá CHƯA RÕ / CẦN XÁC NHẬN (542 lá)
- **94 lá: bản sao BĐK NCC chào** (`ctlTwin`, IB2600601829 cấu hình 2 / 4 / 6, DSE7320 NCC aksa-power): code ghi "chưa chấm hết trên datasheet DSE7320", chỉ chấm truyền thông. Đúng thiết kế (Khoa 21/11/2026); luật mới sẽ chấm được các nhóm còn lại (câu 9).
- **~120 lá: DSE7320 MKII ở IB2600601812 (12/11, 38 lá), IB2600612866 (17/11, 34), IB2600613475 (18/11, 57)**: datasheet [1001] khi đó không có dòng cho áp dầu, nhiệt nước, quá / thấp áp, quá / thấp tần, quá tốc, quá tải, công suất ngược, ngắn mạch, mức nhiên liệu, số lần khởi động, hệ số công suất… Manual [deep-sea-electronics 1016] (Khoa tải tay, Accessed 21/11) có đủ ("Oil Pressure Low", "Coolant Temp High", "IEEE C37.2 – 59 AC Overvoltage", "Gen Reverse Power", "kW Overload", "Gen Short Circuit", "Fuel Level Low", "Number of Starts"…), lượt IB2600603983 21/11 chấm đạt đúng từng ý. Ba lượt cũ vẫn "chưa rõ": chấm của agent là ảnh chụp lúc chạy, không đổi khi dữ liệu đổi. (Đếm theo khoá ý thô của script: 129 lá, ~9 là khớp nhầm như "hiển thị đồ thị".)
- **44 nhóm BĐK × ý có cả lượt đạt lẫn lượt chưa rõ** (`consist.mjs`), phần lớn là DSE7320 MKII ở trên; còn lại: HGM6120N / CAN "Công suất sử dụng, dữ liệu tải" (IB2600594596 cỡ 300) chưa rõ trong khi IB2600586587 cùng ngày đạt bằng "Each and total active power kW"; AMF25 "Tần số máy phát", "Điện áp ắc quy" ở IB2600612866 chưa rõ trong khi IB2600601812 đạt; Kohler APM403 cấu hình 1 đạt / cấu hình 2 "Chưa kiểm chức năng này" (cùng lượt).
- **Đúng là chưa rõ (datasheet không ghi đủ):** DSE6120 MKIII / DSE7320 MKII "Multiple language support" ↔ HSMT tiếng Việt / Anh (không nêu ngôn ngữ); DSE6120 MKIII "LCD 3,1 inch" (tờ chỉ có "( 6.43 " )" kích thước VỎ); HGM9510 "Công suất phản kháng ngược (kVAr)" (tờ chỉ "Reverse Power"); InteliGen NTC "Công suất tiêu thụ ≤ 9 W"; HGM6120 "Mất pha" (agent ghi: chỉ thấy phía lưới).
- **Agent để chưa rõ mà luật số quyết được:** IB2600612866 cấu hình 1 DSE7320 MKII "nguồn 8–36 VDC" ↔ "| Continuous Voltage | Rating | 8 V to 35 V DC continuous" (agent: "thấp hơn 36 V của HSMT" mà vẫn chưa rõ); cấu hình 2–3 AMF25 / MRS16 "−25…65 °C" ↔ "| Operating temperature | -20˚C to +70˚C" (cùng tờ có dòng "-40˚C to +70˚C" của bản khác).

### 2.4 Bản chuẩn BĐK hôm nay trả lời được bao nhiêu (`cover.mjs`)
484 lá bảo vệ / cảnh báo của agent có tên ý rõ (bỏ bản sao): BĐK không có doc bản chuẩn (Kohler APM403, PowerCommand 1.2) 26; bản chuẩn trả lời **81–94** (17–19 %; 13 lá "ngắn mạch" chỉ khớp qua bool quá dòng, chưa chắc là 50 tức thời).

| ý | lá | bản chuẩn có | | ý | lá | bản chuẩn có |
|---|---:|---:|---|---|---:|---:|
| nhiệt độ nước | 51 | 0 | | dừng khẩn | 23 | 20 |
| điện áp cao / thấp | 50 | 5 | | công suất ngược | 21 | 17 |
| áp dầu thấp | 47 | 0 | | quá dòng | 17 | 16 |
| tần số cao / thấp | 43 | 5 | | ngắn mạch | 13 | 13* |
| quá tải | 32 | 2 | | quá tải + quá dòng | 12 | 3 |
| mức nhiên liệu | 31 | 0 | | mức nước | 11 | 0 |
| quá tốc | 27 | 5 | | lỗi cảm biến | 14 | 0 |
| mất / lệch pha | 26 | 2 | | khởi động không thành | 5 | 0 |
| ắc quy cao / thấp | 31 | 6 | | nhiệt độ dầu | 4 | 0 |

BĐK dùng nhiều nhất trong kết quả: DSE7320 MKII (~510 lá), SmartGen HGM6120N / CAN (~300), HGM9510 (87), InteliLite 4 AMF25 / AMF9 / MRS16 (140), DSE4520 MKII (95). Bản chuẩn của DSE / SmartGen không có danh sách bảo vệ (`protections` = 0 model), chỉ bool; ComAp có bảng ANSI (điện) nhưng không có ý động cơ. Các trường số đã có cho đúng các BĐK này: `event_log` (AMF25 350, AMF9 150, DSE4520 MKII 50), `display` (AMF25 "132 × 64 px", "Build-in monochromatic 3.2\""; HGM9510 "480x272 LCD"; DSE "Enhanced 4-line text display"), `languages`, `io` (DSE7320 MKII vào tương tự 6 / vào số 8 / ra số 10), `max_sets` (InteliGen NTC 32), `front_ip`.

## 3. Đề xuất luật chấm có cấu trúc (giống `ctl_comm`)

### 3.1 Đọc yêu cầu từ HSMT
- Đầu vào: `parts[]` agent đã tách của các mã `ctl_protection`, `ctl_alarm_log`, `ctl_display_lang`, `other` (part controller); không có `parts` thì `clausesOf(hsmtQuote)` (cắt ở "," ";" như `PH_AUX` của số pha). KHÔNG đọc lại cả HSMT (Phân tích / agent đã khoanh đúng mục BĐK; đọc cả HSMT sẽ lẫn ATS, AVR, tủ điện).
- Từ điển `CTL_REQ_WORDS` (hàm thuần, tệp riêng không import config-bot): mỗi mục `{ id, vi: regex tiếng Việt, side: "gen"|"engine"|"mains"|"aux", dir }`. "cao / thấp", "quá / thấp" → HAI id (cả hai phải có). Id = 31 tên chuẩn của `bdk-bao-ve-de-xuat.md` mục 2 + ý động cơ (câu 8): `low_oil_pressure`, `high_coolant_temp`, `low_coolant_temp`, `high_oil_temp`, `low_coolant_level`, `low_fuel_level`, `fail_to_start`, `fail_to_stop`, `sensor_fail`, `charge_fail`, `emergency_stop`. Mẫu tiếng Việt lấy từ 3.885 dòng mục 1 (bảng `prot.mjs` là bản nháp; soát tay ≥ 200 dòng trước khi dùng). "Mất pha" ≠ "lệch áp" (ANSI 47 theo chữ, như bảng đồng nghĩa); "ngắn mạch" → overcurrent tức thời (50 / 50P / "short circuit"), không lấy bool quá dòng chung.
- Ngưỡng số (dạng như `powerRead`): màn hình "N inch" / "W×H" (chỉ khi cùng vế có màn hình / LCD), ngôn ngữ (tiếng Việt / Anh, "N ngôn ngữ", "hoặc"), nhật ký "≥ N sự kiện / lỗi", hoà "tối thiểu / tối đa N tổ", io "N ngõ vào số / ra", nhiệt độ làm việc "a … b °C", nguồn "a–b VDC", "≥ IP65", chuẩn UL / CE / IEC (so TỪNG MÃ như `stdCodes`).
- Mức: "tắt / dừng máy" → cần ở `protections` (hoặc bool); "cảnh báo" trơ → `protections` hoặc `alarms` (câu 4).

### 3.2 Đối chiếu
1. **Bậc 1 – bản chuẩn BĐK** (doc `controller:<key>` của bộ chính, mô-đun không tính): id ∈ tên chuẩn của `protections` / `alarms` (sau bảng đồng nghĩa) hoặc bool (`prot_overcurrent`, `prot_reverse_power`, `prot_earth_fault`, `prot_mains_decoupling`, `emergency_stop`); số so với `event_log`, `max_sets` (kèm `cond.application`), `io` (theo `kind`), `operating_temp`, `dc_supply`, `front_ip`, `display` (chỉ giá trị có inch / px), `languages`, `ul`.
2. **Bậc 2 – dòng datasheet thô** (`controllerSheetFacts` của chính model, cả dòng manual): KHÔNG chấm (câu 2); in tối đa 3 dòng gợi ý vào `catalogMd` cho agent, như `CTL_WORDS`.
3. Đường lấy doc BĐK: `config-bot.mjs` KHÔNG import `controllers-features.mjs` / `spec-standard.mjs` (chúng import config-bot: vòng, node thoát 13). Dùng cùng cách `std-engine.mjs`: `remoteSource` (`/api/requests?kind=specstd…`, mở cho part controller) hoặc `localSource` import ĐỘNG trong `prep`; truyền Map vào `check` qua `meta` / `io`, cùng cổng dấu phiên bản (`stamp-gate`). Cờ mới, mặc định TẮT tới khi đo.

### 3.3 Nhãn kết quả + trích dẫn
| trường hợp | nhãn | `sourceQuote` / ghi chú |
|---|---|---|
| id có trong bản chuẩn | đạt | `raw` của giá trị (dòng nguồn nguyên văn), `factSrc` = `src {supplierId, n, row}`; ghi "Code chấm theo bản chuẩn BĐK" |
| số bản chuẩn đủ ngưỡng | đạt | như trên + số so ("350 ≥ 250 sự kiện") |
| số kém ngưỡng, không biến thể | không đạt | hai số ("8–35 V DC < 8–36 VDC") (câu 7) |
| số kém, có giá trị khác của biến thể / option / dấu sao / SW key / "Optional" | cần xác nhận | tên biến thể, dòng nguyên văn (cùng `ctlOptions`) |
| danh sách ngôn ngữ đóng thiếu ngôn ngữ HSMT | cần xác nhận | danh sách hãng ghi (câu 6) |
| bản chuẩn không có trường / id | giữ check agent (chưa rõ / đạt của agent) | + dòng gợi ý bậc 2 nếu có |

Lũy đẳng: phần code đổi giữ bản agent ở `codeWas`, gỡ rồi chấm lại mỗi lượt (như `commRestore`); `scoreOf` đếm như cũ (đạt / chưa rõ), nên thứ hạng `rankConfigs` đổi theo điểm phần BĐK.

### 3.4 Ca mơ hồ
- "Đầy đủ chức năng bảo vệ / cảnh báo", "các bảo vệ cần thiết / cơ bản", "theo tiêu chuẩn nhà sản xuất": không chấm theo danh sách; đạt "(yêu cầu chung)" khi bản chuẩn có đủ bộ cơ bản 5 ý (câu 5), không thì chưa rõ — hôm nay chỉ ComAp có danh sách nhưng thiếu ý động cơ → sau bộ đọc B mới có tác dụng.
- Danh sách kết thúc "…", "v.v.", "và các bảo vệ khác": chấm phần liệt kê, ghi "HSMT ghi thêm '…', không chấm".
- "Hoặc tương đương" sau hãng / model BĐK (122 gói): không đổi luật hãng hiện có; chức năng vẫn chấm như trên.
- "Cảnh báo & tắt máy" của MỘT ý: cần ở `protections` (câu 4); `alarms` chỉ Datakom có nhãn tách được.
- Ý không có trong từ điển: giữ check agent, ghi id "không đọc được" để bổ sung từ điển (đếm mỗi lượt).

### 3.5 Ước công, phụ thuộc, đo
| bước | công | phụ thuộc |
|---|---|---|
| B. Bộ đọc mới SmartGen "SHUTDOWN / WARNING ALARM" + DSE "IEEE C37.2" + tên chuẩn động cơ | 1–2 phiên + soát tay mọi cặp | Khoa duyệt câu 8 ở đây + câu 8–9 `bdk-bao-ve-de-xuat.md` |
| P1. `CTL_REQ_WORDS` + đọc ngưỡng số (hàm thuần, test trên dòng thật mục 1) | 1 phiên | không |
| P2. Nối `check`: lấy doc BĐK (remote / local), nhãn, lũy đẳng, bản sao `ctlTwin`, test | 1–2 phiên | P1; đường specstd cho part controller |
| Đo | trong P2 | `GENBID_REGRESS_UPDATE=1` trên `fixtures/runs` (5 gói) + chạy lại `check` trên 20 configmatch đã lưu (đọc từ web, gỡ `byCode` cũ), liệt kê MỌI lá đổi trạng thái |

- **Top 30: không cần** nếu chỉ đổi chấm (`check`, `rankConfigs`); `candidates` / `modelFacts` không đổi. Nếu sau này cộng điểm ứng viên theo bảo vệ BĐK → đo `do-gop.mjs`.
- Làm P1 + P2 TRƯỚC B: chạy được, nhưng chỉ trả lời ~18 % lá bảo vệ hôm nay (ComAp + bool); mục số (nhật ký, io, max_sets, nhiệt độ, nguồn, IP, màn hình ComAp / HGM9510) thì dùng được ngay.

## 4. Lệnh tái lập
Thư mục `nghiem-thu/ctl-hsmt-de-xuat/` (script tạm, chạy trong một thư mục làm việc; `NODE_USE_ENV_PROXY=1` ở cloud, KHÔNG gửi header Authorization):
```
# tải: kind=stamps&coll=analysis|configmatch rồi kind=docs&coll=…&ids=… → analysis.json, configmatch.json
node scan.mjs analysis.json ctlrows.json        # mục 1.1 (+ cột mua mới)
node protcount.mjs ctlrows.json                 # mục 1.2
node sub.mjs                                    # chi tiết mục 1.1 (đọc ctlrows.json)
node leaves.mjs configmatch.json leaves.json    # mục 2.1
node sheet.mjs sheet.json <repo>                # dòng datasheet theo model (controllerSheetFacts)
node <repo>/../dieu-phoi/nghiem-thu/bdk-bao-ve-de-xuat/dump.mjs <repo> ctl.json   # bản chuẩn BĐK
node eval.mjs && node verdict.mjs               # mục 2.2 (kết luận soát tay ghi trong verdict.mjs)
node consist.mjs; node unc.mjs; node cover.mjs  # mục 2.3, 2.4
node tsv.mjs ctl-hsmt-de-xuat.tsv
```
`.tsv`: cột `bang` = `A-hsmt` (3.885 dòng BĐK của Phân tích: TBMT, mua mới / sửa chữa, nhãn mục, loại, ý bảo vệ), `B-dat` (293 ca đạt khác nhau + kết luận soát), `C-chua-ro` (542 lá chưa rõ / cần xác nhận: lượt, cấu hình, BĐK, agent hay bản sao, dòng trích, ghi chú).
