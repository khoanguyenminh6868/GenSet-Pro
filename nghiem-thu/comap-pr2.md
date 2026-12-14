# comap-pr2: nạp kết luận đọc manual ComAp vào bản chuẩn và phần chấm BĐK (14/12/2026)

## Kết luận
- PR #1695 (nháp) `feat/comap-manual-ket-luan`. #1684 đã vào main (29fe627b); nhánh đã gộp main e7ffb411, base `main`, không xung đột. Đầu nhánh ad7d3179. Chưa merge.
- Dữ liệu: `cn/comap.json` thêm `manualFindings` (16 model, 1.706 dòng, 15 quyển). Chỉ lời kết luận tiếng Việt + tên manual + trang. Không có câu nguyên văn ComAp; verify chặn khoá `quote` và cụm ≥ 5 từ Latinh.
- Khoá đúng model. Hai khoá riêng "InteliLite AMF25 (SW 1.9)" / "InteliLite AMF20 (SW 1.9)". Tên không đời (AMF25 / AMF20, InteliGen NTC, IG-NTC, InteliGen NT) không lấy kết luận của đời nào. SỬA 15/12/2026 (soat-1695 C2, Khoa giữ): mã đặt hàng "IG-NTC GC" / "IG-NTC-GC" / "IG-NTC-BB" được `ctlModelOf` chuẩn hoá thành InteliGen NTC GC / NTC BaseBox nên NHẬN kết luận của đời đó (trước đây ghi nhầm là không nhận).
- Bản chuẩn chỉ THÊM, không đè datasheet. Chấm theo quyết định Khoa 14/12 và 6 điểm điều phối chốt: có sẵn → đạt; cần mô-đun / dongle / tuỳ cấu hình / "Chưa chắc" → cần xác nhận (tính như chưa rõ); không có → không đạt; lá "đạt" mà manual trái → cần xác nhận.

## Số liệu chính (main e7ffb411 ↔ nhánh ad7d3179; lượt đầu trên gốc 1d310669 ↔ 1c2b00f5 cho cùng kết quả)
| Phép | Kết quả |
|---|---|
| verify (tự chạy) | 438 bản ghi, 0 lỗi; one-source 236 bản ghi, 0 lỗi |
| Test | CI ad7d3179 xanh: test-suppliers (trọn bộ), test-web, CI; tự chạy trước đó 31 tệp liên quan 275 / 275 |
| Bản chuẩn, mọi giá trị, so theo nội dung | 11.131 doc; 0 giá trị mất / đổi; 373 giá trị thêm, chỉ ở 12 doc ComAp (alarms 162, protections 145, bool 65, event_log 1) |
| spec-standard-check (1c2b00f5) | ctlManual 373 kiểm, 0 lỗi; ctlSheet 4.101, 0 lỗi; 1 "unexplained" có sẵn ở gốc (SC314G300D7 cách điện "H 级"), không liên quan |
| Bộ thấp nhất đủ (1.426 gói có chữ HSMT, 264 gói nêu truyền thông) | Deep Sea, SmartGen, Rehlko, Datakom, Woodward: 0 gói đổi. ComAp: 33 đổi bộ, 6 đổi mô-đun, 140 đổi chức năng của dòng, 78 chỉ thêm nhãn manual; 0 chỗ đổi không giải thích được |
| Top 30 do-gop (990 gói, 1.129 lượt, cùng bidhist tải 14/12 14:22Z) | main e7ffb411 = nhánh ad7d3179 từng byte, 0 lượt lỗi (lượt đầu 1d310669 = 1c2b00f5 cũng vậy) |

## Câu cần Khoa quyết (cau-hoi/comap-pr2.md)
- C1 (chặn #1695): manual ghi RS232 / SNMP / Modbus TCP / BMS của InteliLite 4, InteliGen4 200, InteliGen 500 / 500 G2 chỉ có qua mô-đun cắm (CM-RS232-485, CM3-Ethernet). Luật Q2 không cho mô-đun làm đạt các cổng này, nên 33 gói đổi bộ thấp nhất đủ sang InteliSys Gas / InteliNano AMF5 (chưa có manual). Đề xuất: cho đạt qua mô-đun khi manual của chính bộ nêu tên mô-đun, kèm ghi chú như Ethernet.

## Chưa làm / giới hạn
- Chưa chạy lại lượt bot thật (agent, tốn tiền) nên chưa đo kết quả chấm `check` trên Gợi ý đã lưu. Phần chấm chỉ kiểm bằng test.
- `ctlAlternatives` ("Phương án khác") chưa đọc kết luận manual.
- Chưa chạy Playwright màn Danh mục BĐK / Tổ máy. Mục manual là chữ tiếng Việt, nằm chung danh sách bảo vệ / cảnh báo tiếng Anh của datasheet.
- 4 model có kết luận mà chưa có doc bản chuẩn (chưa NCC nào chào): InteliGen 200, InteliLite NT AMF25, hai bản SW 1.9. Kết luận đã lưu, chưa hiện ở đâu.

---

## Chi tiết

### Mã đổi
| Tệp | Đổi |
|---|---|
| `suppliers/ctl-manual.mjs` (mới) | `MANUAL_KEYS`, `checkManualFindings` (verify), `manualIndex`, `rowVerdict` / `tokenVerdict`, `manualFields` (bản chuẩn), `checkManualValues` (kiểm chéo), `tokenGroupsOf` / `partVerdict` / `manualChecks` (chấm), `manualPairOf` (bộ thấp nhất đủ) |
| `suppliers/cn/comap.json`, `schema.json` | `manualFindings` + khai schema |
| `suppliers/verify.mjs` | gọi `checkManualFindings`; luật trích nguyên văn của nguồn khác giữ nguyên |
| `suppliers/spec-standard.mjs` | `manualFields` sau `ctlFeatureFields` |
| `suppliers/spec-standard-check.mjs` | thêm `checkManualValues` (raw = câu kết luận của đúng dòng "có sẵn", dòng nêu đúng trường / id) |
| `suppliers/ctl-req.mjs` | `stdIds` đọc id mục manual ở `canon`; `factSrc` mang manual + trang |
| `suppliers/config-bot.mjs` | `manualChecks` sau `ctlOptions`; `scoreOf` / `openItemsOf` tính `ctlManual.open` như chưa rõ; `lowestCtlRows` truyền kết luận của đúng tờ |
| `suppliers/ctl-module.mjs` | `pairScore` / `bestPair` nhận kết luận manual (cần mô-đun → chỉ mô-đun của cặp được tính); `commRestore` gỡ `ctlManual` |
| `web/spec-std.js` READERS, `supplier-publish.yml` paths, `spec-readers.test.mjs` | thêm `ctl-manual.mjs`, `ctl-req.mjs`: dựng bản chuẩn nay gọi chúng (sửa hai tệp là đổi dấu) |

### Luật trạng thái (từ bàn giao + Khoa 14/12)
- Một dòng: có sẵn → yes; cần mô-đun → module; tuỳ cấu hình / cần dongle → confirm; không có → no; không thấy trong manual → không có tin. Ghi chú "Chưa chắc" (5 dòng) → confirm.
- Một chức năng nhiều dòng gộp theo `tu_khoa`. Có một dòng "có sẵn" là có: dòng "cần mô-đun" của cổng thứ hai (vd. RS485 thứ hai của InteliLite 4 AMF25) chỉ đi kèm, không che.
- Quyết định Khoa 14/12 trong dữ liệu + test:
  - NTC GC / BaseBox chia tải, tự quyết số tổ chạy: cần dongle → cần xác nhận.
  - Chạm đất InteliGen4 200, 500 G2, 1000, NTC GC / BaseBox: có sẵn → đạt, câu kết luận mang ghi chú đấu dây.
  - Áp dầu / nhiệt nước / nhiên liệu: có sẵn, ghi chú phải gắn cảm biến.
  - InteliLite 4 AMF20 RS485: cần mô-đun.
- Lá check: "chưa rõ" → đạt / không đạt / cần xác nhận. Lá "đạt" (của datasheet hay agent) mà manual ghi cần mô-đun / dongle / không có / Chưa chắc → cần xác nhận, ghi "hai tài liệu hãng trái nhau". Riêng lá đạt qua mô-đun code chọn khi manual ghi cần mô-đun thì giữ đạt. Lá "không đạt" giữ nguyên.
- Đọc tên lá: cổng truyền thông (SUBS), bảo vệ / cảnh báo đọc trọn được (`protClause`), và vài chức năng không có số (AMF, hoà, chia tải, khởi động từ xa, hẹn giờ, nhật ký, giờ chạy, hệ số công suất). Lá có ngưỡng số để ctl-req chấm theo bản chuẩn.

### Bản chuẩn: 373 giá trị thêm (danh sách: phần `ban-chuan` của comap-pr2.tsv)
| Doc | Thêm | Trường bool thêm |
|---|---|---|
| InteliGen 500 G2 | 40 | auto_start_stop, dead_bus, emergency_stop, load_demand, load_sharing, mains_failure, remote_start, scheduler |
| InteliGen4 200 | 40 | như 500 G2 |
| InteliLite 4 AMF25 | 35 | auto_start_stop, emergency_stop, modbus_rtu, remote_start |
| InteliLite 4 AMF20 | 34 | auto_start_stop, emergency_stop, remote_start |
| InteliGen 500 | 34 | auto_start_stop, dead_bus, emergency_stop, load_demand, mains_failure, remote_start, scheduler |
| InteliLite 4 AMF9 / AMF8 | 33 / 31 | auto_start_stop, emergency_stop, remote_start |
| InteliLite NT AMF20 | 30 | auto_start_stop, emergency_stop, mains_failure, remote_start |
| InteliLite 4 MRS16 | 28 | emergency_stop, modbus_rtu, remote_start |
| InteliGen 1000 | 28 | auto_start_stop, dead_bus, load_demand, mains_failure, modbus_rtu, modbus_tcp, remote_start, scheduler; event_log 1.000 |
| InteliGen NTC GC | 21 | auto_start_stop, emergency_stop, mains_failure, modbus_rtu, remote_start, scheduler, synchronising |
| InteliGen NTC BaseBox | 19 | auto_start_stop, emergency_stop, mains_failure, modbus_rtu, remote_start, rs232, scheduler |
- Protections / alarms: mỗi ý (id PROT_CANON) chưa có ở trường đó một mục. Mức lấy từ "Mức: …" của ghi chú: dừng máy / mở máy cắt / mức 2 / bảo vệ phía lưới → protections, chỉ cảnh báo → alarms.
- Không ghi: display, max_sets ("32 bộ" là số bộ điều khiển làm việc chung, không chắc là số tổ máy hoà), measure_*, io. Không ghi event_log có điều kiện ("500 dòng, 750 khi có khoá phần mềm").
- Không một giá trị datasheet nào mất hay đổi (so theo nội dung mọi doc, mọi mục).

### Bộ thấp nhất đủ (lowestCtlRows, 139 model BĐK × 1.426 gói)
- Đổi bộ chọn ComAp, 33 gói:

  | Trước → sau | Gói |
  |---|---|
  | InteliLite 4 MRS16 → InteliSys Gas | 10 |
  | InteliLite 4 AMF25 → InteliSys Gas | 15 |
  | InteliLite 4 AMF25 + CM2-4G-GPS → InteliNano AMF5 + CM2-4G-GPS (+ CM3-Ethernet) | 5 |
  | InteliLite 4 AMF25 → InteliNano AMF5 | 2 |
  | InteliLite 4 MRS16 + CM2-4G-GPS → InteliGen 500 G2 + CM2-4G-GPS | 1 |
- Gốc mọi ca: chức năng mà manual ghi "cần mô-đun", ở cổng luật Q2 không cho mô-đun làm đạt:
  - RS232 trên InteliLite 4 AMF25 / MRS16 / AMF9, InteliGen4 200, 500, 500 G2.
  - SNMP trên InteliLite 4, InteliGen4 200; InteliGen 500 là "Chưa chắc".
  - RS485 / BMS / Modbus trên InteliLite 4 AMF20 / AMF8 / AMF9.
  Các bộ này mất phần đó, nên bộ thấp nhất đủ chuyển sang bộ chưa có manual (dòng datasheet vẫn tính như cũ). Xem C1.
- Đổi mô-đun, 6 gói: GSM/SMS hoặc Ethernet trước đạt bằng dòng của bộ. Manual ghi cần CM2-4G-GPS / CM3-Ethernet nên nay đạt qua mô-đun, bộ chọn thêm mô-đun.
- 140 gói đổi chức năng của dòng mà không đổi bộ chọn (cùng các lý do trên ở model không được chọn). 78 gói chỉ thêm nhãn `manual` vào phần đã đạt (có sẵn theo manual: USB, RS485, CAN, BMS…).
- Script giải thích từng gói: mọi chức năng đổi trạng thái đều có kết luận manual của đúng model (0 ca "manual ∅"). Danh sách: phần `bo-thap-nhat` của comap-pr2.tsv.

### Manual trái datasheet (bảng của manual-comap.md) và cách xử lý
| Sản phẩm | Chỗ trái | Trong PR |
|---|---|---|
| InteliLite 4 AMF20, AMF8, AMF9 | màn hình từ xa qua RS485 ↔ không có RS485 trên bo | kết luận "cần mô-đun": lá đạt → cần xác nhận; bộ thấp nhất đủ không tính RS485 |
| InteliLite 4 (5 model), InteliGen4 200 | Modbus TCP, SNMP ↔ cần mô-đun Ethernet | như trên (SNMP; lá "Modbus TCP" đọc thành Modbus + Ethernet: Ethernet qua mô-đun) |
| InteliGen 500 | Modbus TCP / SNMP | "Chưa chắc" → cần xác nhận |
| InteliGen NTC GC, BaseBox | chia tải, quản lý công suất không nói dongle | cần dongle → cần xác nhận |
| InteliGen NTC GC, BaseBox | ngõ dòng 1 A / 5 A ↔ chỉ 5 A | chỉ liệt kê: measure_current không được code chấm; giữ số datasheet |
| InteliGen NTC GC | USB không cách ly ↔ cách ly | chỉ liệt kê (không chấm) |
| InteliGen NTC BaseBox | đầu đọc tốc độ 15 ↔ 10 kHz; ngõ ra 16 ↔ 12 | chỉ liệt kê: doc không có `io`, không chấm |
| InteliGen4 200 | mã ANSI 16, 37, 49T, 52, 55, 90 chỉ ở datasheet | chỉ liệt kê: 37 / 49T có ở protections của datasheet (giữ), nhưng `protClause` không đọc "thấp dòng" / "quá nhiệt" nên không lá nào chấm đạt bằng hai mã này; 16 / 52 / 55 / 90 không là bảo vệ ở bản chuẩn |
| InteliGen 500 | datasheet có 52; manual bỏ 52, thêm 50BF, 15, 27X, 59X | 52 không là bảo vệ; ý manual thêm (hỏng máy cắt, điện áp phụ) vào bản chuẩn như mục manual |

### Top 30
- `do-gop.mjs` của chính từng cây, cùng một bidhist (tải 14/12/2026 14:22Z, 1.630 doc, 990 gói): main e7ffb411 = ad7d3179 từng byte (148.187.247 byte), 1.129 lượt, 0 lỗi; lượt đầu 1d310669 = 1c2b00f5 (148.071.626 byte).
- Vì sao không đổi: `candidates` không đọc bản chuẩn BĐK, kết luận manual, hay phần chấm BĐK. PR có đổi `config-bot.mjs` (check, scoreOf, lowestCtlRows), nhưng không đụng chỗ chọn máy.


### Đã kiểm gì, lấy từ đâu
- SHA đo: main e7ffb411 ↔ ad7d3179 (bản chuẩn, bộ thấp nhất đủ, top 30, verify, test); spec-standard-check chạy trên 1c2b00f5 (436e5109 chỉ dời hàm kiểm sang verify.mjs); lượt đầu 1d310669 ↔ 1c2b00f5 cùng kết quả. Mọi phép đều tự chạy trong phiên cloud.
- CI ad7d3179: test-suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49328392605, test-web https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49328392600, CI https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49328392833 (đều xanh). Lượt 1c2b00f5 đỏ 11 test (config / cover-prep: `verify.mjs` bị bot chép riêng vào `_check` nên không được import tệp khác) → sửa ở 436e5109. spec-diff không chạy (PR không đổi catalog.js / spec-norm.js / conversions.js).
- Script đo ở scratchpad phiên cloud, không commit: `std-dump.mjs`, `cmp-std.mjs`, `low-all.mjs`, `cmp-low.mjs`, `explain-low.mjs`, `put-mf.mjs`.
- Vi phạm nhỏ của phiên: vài chỗ sửa mã bằng script Python thay Edit (sau mỗi lần đã kiểm `git diff`), một lần `node -e` chỉ để so định dạng JSON (không sửa tệp).
