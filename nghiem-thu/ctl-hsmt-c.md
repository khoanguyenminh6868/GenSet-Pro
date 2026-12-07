# Việc C bước 1: chấm yêu cầu BĐK trong HSMT theo bản chuẩn BĐK (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** PR nháp **#1338** (nhánh `ctl-hsmt-c`, đầu `224fe5a8` = đã gộp main `aede1955` gồm #1329 cờ GENBID_STD_ENGINE mặc định BẬT và #1330): hàm thuần `suppliers/ctl-req.mjs` + `check(…, { ctlStd })` chấm theo đặc tả `ctl-hsmt-de-xuat.md` (10 câu Khoa duyệt 03/12). **Không truyền `ctlStd` thì y main** (bước 1 chưa nối nguồn bản chuẩn cho lượt bot: đó là bước 2, đặc tả mục 3.2.3). Không merge.
- **Top 30 (do-gop, GENBID_STD_ENGINE không đặt = theo main), hai lần, cả hai 0 đổi:** (1) cờ BẬT (main mới): gốc aede1955 ↔ nhánh 224fe5a8, 995 lượt, 0 lỗi, giống từng byte; (2) trước khi main bật cờ: gốc afef0d1a ↔ nhánh a6fe2508, chung bidhist tải 07/12 14:25:45Z (875 gói, 995 lượt, 436 NCC, `cn` hai cây giống hệt): **0 lượt đổi, 0 lượt lỗi, tệp kết quả giống TỪNG BYTE**. Đúng kỳ vọng: PR chỉ đổi `check` (sau agent), `candidates` không đọc bản chuẩn BĐK; gói có yêu cầu BĐK chỉ đổi ở bước chấm (dòng dưới).
- **Chạy lại `check` trên MỌI kết quả Gợi ý đã lưu (21 gói / 24 lượt, configmatch web), tắt ↔ bật bản chuẩn:** **79 lá đổi, ở 4 gói, cả 4 đều có yêu cầu BĐK; 0 lá bị hạ, 0 "không đạt" mới, 0 đổi thứ hạng**; 20 lượt còn lại 0 lá đổi. 30 lá → đạt (HGM4020T, doc đúng model), 49 lá → cần xác nhận (BĐK ghi không đời: DSE7320 / AMF25 / AMF9 → doc đời hiện hành). Soát tay đủ 79 dòng: đúng ý (mục 2). Đo lại sau khi gộp main aede1955: 79 lá y hệt. Lũy đẳng: chạy check lần nữa ra y hệt ở 23/24 lượt; IB2600601812 KHÔNG lũy đẳng ở cả main (có sẵn, không do PR).
- **Kiểm chéo bộ đọc trên MỌI dòng BĐK của Phân tích** (1.310 gói, 3.897 dòng, 22.973 vế): đọc được 3.381 vế (2.986 bảo vệ / cảnh báo, 395 số) ở 555 gói; soát tay mọi cặp (kết quả × chữ vế) khác nhau (324 cặp lần đầu): đã sửa 9 cặp đọc sai (mục 3), còn lại đúng. Tên nguồn bản chuẩn → id ngoài bảng web: 44 cặp (227 giá trị), soát tay đủ, bỏ 3 loại tên mơ hồ (mục 4).
- **Test:** `suppliers/ctl-req.test.mjs` 12 khối (Q1–Q10 + lũy đẳng + đời khác); test suppliers liên quan 86/86; toàn bộ `suppliers/*.test.mjs` trước rebase: 2.375 qua / 1 lỗi (bao đóng `spec-readers`, đã sửa). **CI xanh** trên a6fe2508 và trên 224fe5a8 (sau gộp main). Phiên "làm 3" (session_011tAj4Q9CzD2smDQYiFUAJK) có thể sửa `config-bot.mjs`: PR này chỉ thêm tham số `ctlStd` của `check`, hàm `ctlStdApply` trong `check` và một điều kiện ở `confirmChecks`; xung đột lần gộp này chỉ ở dòng khai báo `check` (đã giữ cả `usableSuppliers` của #1330).
- **Vì sao ít lá đổi:** bản chuẩn chỉ có danh sách bảo vệ cho 50 model; trong 24 lượt đã lưu, BĐK hay gặp nhất ghi KHÔNG đời / tên tắt ("DSE7320" 17 cấu hình, "DSE6120" 8, "AMF25"): doc đúng khoá rỗng → dùng doc đời hiện hành nhưng chỉ "cần xác nhận". HGM6120N / CAN / HGM9510 có doc đầy đủ nhưng agent đã chấm "đạt" (code không đè đạt, Q3).

## Câu cần Khoa (gom nhóm, mỗi câu có đề xuất)
**A. Phạm vi đọc (chỗ đặc tả không nói, tôi đã chọn cách hẹp nhất):**
1. Check đơn (không `parts`) đọc `requirement` của agent, KHÔNG đọc `hsmtQuote` như đặc tả 3.1 ghi: `hsmtQuote` của các lượt đã lưu bị cắt ("LCD 128x64 Pixel" cho yêu cầu 4 vế; "Tiếng Việt hoặc Tiếng" cụt). **Đề xuất: giữ `requirement`**, câu trích HSMT vẫn được check kiểm như cũ.
2. Nhật ký sự kiện KHÔNG có số ("Nhật ký lỗi") → giữ agent (đặc tả chỉ nêu "≥ N"). **Đề xuất: giữ.**
3. "Sự cố cảm biến nhiệt độ / áp suất" ↔ "Temp. Sensor Open" (hở mạch) KHÔNG gom; "Công suất phản kháng ngược (kVAr)" không gom vào mất kích từ; "Lệch pha" (không rõ áp hay góc) không đọc. **Đề xuất: giữ chưa rõ.**
**B. BĐK ghi không đời (tin của phiên IB2600601829, Khoa duyệt câu 9 "làm 2"):** "DSE7320" → doc DSE7320MKII, "AMF25" → InteliLite 4 AMF25 (luật `GENERATION` sẵn có, chỉ khi đúng MỘT doc có dữ liệu); MỌI kết quả là "cần xác nhận đúng đời", kể cả số kém (8–35 V < 8–36 V thành cần xác nhận, không "không đạt"); không đụng "đạt" của agent. **Đề xuất: như vậy.**
**C. Bước 2 (nối nguồn cho lượt bot):** API `/api/requests?kind=specstd&part=controller` hiện KHÔNG trả `raw` / `src` (bỏ khi `full` không bật) → cần sửa `web/api/requests.js` (truyền `full`) + cổng dấu `stamp-gate` + tệp bản chuẩn trong thư mục lượt cho lệnh `check` của agent + cờ mặc định tắt. **Đề xuất: mở brief bước 2** (1 phiên).

## 1. Đã làm (PR #1338)
- `suppliers/ctl-req.mjs` (hàm thuần, không import config-bot):
  - Tên nguồn → id: `protCanonAll` của `web/spec-std.js` trước; tên không khớp → `ENGINE_SRC` (Q8: áp dầu thấp, nhiệt nước / động cơ cao, nhiệt dầu cao, mức nhiên liệu thấp, mức nước làm mát thấp, lỗi sạc, mất pha); `short_circuit` = mã 50 / 50P hoặc chữ "short circuit" (không lấy bool quá dòng chung). Không đổi bảng web / màn Thông số.
  - Yêu cầu tiếng Việt → id: đọc TRỌN vế (neo đầu–cuối), "cao/thấp" = hai id (cả hai phải có), tiền tố mức ("Dừng khi", "Cảnh báo"), đuôi mức sau ":" chỉ toàn chữ mức; ngoặc chỉ là đơn vị ("(kW)") thì bỏ, ngoặc khác ("ngưỡng cài đặt được") → không đọc.
  - Số: nhiệt độ làm việc, dải nguồn DC (vế phải là TRỌN nhãn trong danh sách + một dải), IP, màn hình inch / px, LCD, ngôn ngữ, nhật ký ≥ N (không "tối đa"), hoà N tổ, ngõ vào / ra số, UL.
  - Nhãn: Q3 (nâng chưa rõ; hạ đạt chỉ khi SỐ trái), Q4 (tắt / dừng / bảo vệ → `protections` hoặc bool; cảnh báo → cả `alarms`), Q5 (đủ 7 id cơ bản → đạt "yêu cầu chung"; "…" → ghi chú không chấm), Q6 (danh sách ngôn ngữ ĐÓNG thiếu tiếng Việt → cần xác nhận; danh sách mở → chưa rõ), Q7 (dòng datasheet CÙNG nhãn của chính model đạt → cần xác nhận + tên biến thể từ dòng sau "for Low Temp. version"; không → không đạt kèm hai số; không dung sai).
- `config-bot.mjs check`: `ctlStdApply` trong vòng kiểm (sau kiểm câu trích, trước gợi ý dòng), mọi cấu hình kể cả bản sao `ctlTwin` (Q9). Nhóm chỉ MỘT phần tên chung ("Bảo vệ" cho "Đầy đủ chức năng bảo vệ") đọc yêu cầu nhóm. `sourceQuote` = `raw` của giá trị bản chuẩn, `factSrc` = nguồn của nó, ý thứ hai trở đi ở `alsoQuotes`; `x.ctlStd = { key, version?, generic?, variant? }`; "cần xác nhận" là `confirm: "order"` và `confirmChecks` giữ nó.
- `ctl-module.mjs`: `stash` export; `commRestore` trả `confirm` / `unverified` của agent (Q10: chỉ chấm lại khi check chạy lại; chạy lại KHÔNG bản chuẩn ra đúng câu agent, có test).
- `spec-readers.test.mjs`: `ctl-req.mjs` vào danh sách bỏ qua (không ở đường dựng bản chuẩn). `suppliers/CLAUDE.md`: 6 bẫy.

## 2. Mọi lá đổi khi chạy lại check (bảng `A-la-doi` của `.tsv`, 79 dòng)
Đo: `nghiem-thu/ctl-hsmt-c/check-all.mjs` (configmatch tải 07/12 14:24Z, 21 gói / 24 lượt; bản chuẩn dựng tại chỗ `dumpall.mjs` từ `suppliers/cn` của nhánh = main afef0d1a; NCC = mọi bản ghi `cn`; chữ HSMT không có ở cloud → hsmtText = nối mọi câu trích HSMT của kết quả, trung tính cho hai lần; lượt `originScope: "parts"` truyền origin "all").

| gói | BĐK (cấu hình) | lá | đổi | giải thích |
|---|---|---:|---|---|
| IB2600613475 | SmartGen HGM4020T (bản sao #3, #5) | 30 | 28 chưa rõ → đạt, 2 cần xác nhận → đạt | doc HGM4020T có mục SHUTDOWN / WARNING (bộ đọc B): Low Oil Pressure / High Temp. / Gen Over-Under Voltage & Frequency / Over Power / Emergency Stop / Low Fuel Level (cảm biến mức nhiên liệu) / Battery Under Volt; màn hình "132x64 LCD … (Chinese and English)" ↔ "LCD, tiếng Việt hoặc tiếng Anh" |
| IB2600613475 | Deep Sea DSE7320 / "Deepsea 7320" (#1, #4, #5) | 15 | chưa rõ → cần xác nhận | doc DSE7320MKII: IEEE 26 nhiệt nước, 59 / 27 áp, 27DC ắc quy |
| IB2600601829 | DSE7320 bản sao NCC chào (#2, #4, #6) | 12 | chưa rõ → cần xác nhận | đúng 4 ý phiên IB2600601829 nêu: Low Fuel Level (alarms), AC Over / Undervoltage, High Coolant Temperature |
| IB2600601812 | DSE7320 (#5, #7) | 10 | chưa rõ → cần xác nhận | 59/27 áp, Gen Over Current, Gen Reverse Power, 26 nhiệt nước, 12 quá tốc |
| IB2600601812 | AMF9 (#1), AMF25 (#4) | 2 | chưa rõ → cần xác nhận | "Ngắn mạch" ← "Overcurrent (ANSI 50/50TD)" của InteliLite 4 |
| IB2600612866 | AMF25 (#1, #4) | 4 | chưa rõ → cần xác nhận | "LCD 128×64; −25…65 °C; 8–36 VDC; ≥ IP65" (−20…70 °C không bao −25 °C, đời khác nên cần xác nhận); ắc quy cao / thấp ← Aux 59X / 27X |
| IB2600612866 | DSE7320 (#2, #3) | 6 | chưa rõ → cần xác nhận | "8 V to 35 V DC" không bao 8–36 V (đời khác → cần xác nhận, đúng ca đặc tả 2.3); 59/27 áp; 26 nhiệt nước |

- Thứ hạng: 0 lượt đổi. Điểm (`scoreOf`): số "chưa rõ" phần BĐK giảm ở 16 cấu hình của 4 gói trên (vd. IB2600613475 #3 45 → 31).
- Lưu ý câu trích: "IEEE C37.2 – 27DC Undervoltage | alternator had risen above the Charge Alternator…" — mã + tên đúng, đuôi dòng là chữ của mục khác (PDF lệch dòng; là `raw` của bản chuẩn, bộ đọc B). Không sửa ở đây.
- Gói còn lại 0 lá đổi vì: agent đã chấm "đạt" (HGM6120N / CAN, HGM9510), BĐK không có doc dữ liệu (DSE6120, DSE4520 MKII chỉ có event_log, PowerCommand, APM403, InteliGen nhiều đời), hoặc vế không đọc được (giữ agent).

## 3. Bộ đọc trên Phân tích (bảng `C-doc-phan-tich`, 3.897 dòng; không chép chữ HSMT)
`an-read.mjs` trên `ctlrows.json` (`../ctl-hsmt-de-xuat/scan.mjs`, Phân tích tải 07/12, 1.310 doc). Vế đọc được: bảo vệ 2.986 (áp dầu 385, nhiệt nước 374, quá tải 313, dừng khẩn 301, quá tốc 265, tần số 264 / 253, áp 230 / 221, quá dòng 216, nhiên liệu 182, ngắn mạch 166…), số 395 (LCD 184, IP 103, nhiệt độ 31, ngôn ngữ 37, nhật ký 20, DC 16, px 9, hoà 4, inch 3, UL 1). "Yêu cầu chung" 0 trên Phân tích (Phân tích gộp "Đầy đủ chức năng điều khiển, bảo vệ, cảnh báo" → tách vế không còn câu chung). Soát tay 324 cặp khác nhau, sửa 9 cặp sai: vế hai giá trị đọc một ("… -27°C ~ 70°C. Điện áp … 35V", "8-30 VDC. mặt trước ≥ IP54"), ngõ vào analog "0-10 V DC", "điện áp ắc quy BTS 5-60 VDC", nhiệt độ "chế độ chờ", "bộ điều chỉnh nhiệt độ 82–94 °C", "tối đa 150 bản ghi", câu dài "chức năng AMF. LCD… nhiệt độ…".

## 4. Tên nguồn → id ngoài bảng web (bảng `B-ten-nguon`, 44 cặp)
Soát tay đủ. Bỏ (không gom): tên có số thứ tự ("High Temp. 1", "Low Fuel Level 2" = cảm biến LẬP TRÌNH ĐƯỢC của SmartGen, HGM4020T "programmable sensor 1 (sensor type is temp. sensor)"), "Low Level", "Low Pressure 2", "Temp. Sensor Open", tên có tiền tố Aux, "Low Coolant Warning" (DSE: nhiệt độ thấp).

## 5. Lệnh tái lập (`nghiem-thu/ctl-hsmt-c/`)
```
NODE_USE_ENV_PROXY=1 node fetchan.mjs            # Phân tích → analysis.json; configmatch: kind=stamps rồi kind=docs&ids=
node dumpall.mjs <repo nhánh> ctlall.json        # doc bản chuẩn BĐK dựng tại chỗ
node check-all.mjs <repo nhánh> configmatch.json ctlall.json c.tsv c.json
node ../ctl-hsmt-de-xuat/scan.mjs analysis.json ctlrows.json && node an-read.mjs <repo nhánh> ctlrows.json an.tsv
node srcmap.mjs                                   # (sửa đường dẫn repo trong tệp)
node tsv.mjs c.tsv srcmap.tsv an.tsv ctl-hsmt-c.tsv
NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn out.json --bidhist bidhist.json   # gốc afef0d1a và nhánh
```
