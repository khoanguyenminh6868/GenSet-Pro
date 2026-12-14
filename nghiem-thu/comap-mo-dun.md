# comap-mo-dun: cổng RS232 / RS485 / USB / BMS / Modbus / SNMP / CAN của ComAp đạt qua mô-đun manual nêu tên (14/12/2026)

## Kết luận
- Làm theo Khoa duyệt 14/12/2026 (câu C1 của comap-pr2). PR #1695 (nháp) `feat/comap-manual-ket-luan`, đầu nhánh b184824a. Đã gộp main 55b90194 (có #1685, #1688, #1704, #1705, #1708, #1697, #1707, #1718, #1722, #1686; xung đột một chỗ ở `spec-standard.mjs`: giữ `manualFields` + `makers` của #1704). Chưa merge.
- Luật: manual của CHÍNH bộ (đúng đời) ghi cổng Q2 có nhờ mô-đun cùng hãng + nêu tên mô-đun có trong `COMM_MODULES` → đạt qua mô-đun như Ethernet: bộ chọn kèm mô-đun, ghi chú "RS232 nằm trên mô-đun CM-RS232-485, không có sẵn trên bộ điều khiển.", dòng hỏi NCC chào kèm mô-đun (`rfqOf`, có test).
- Giữ nguyên: bộ không có manual; manual không nêu tên / dongle / tuỳ cấu hình / "Chưa chắc"; mô-đun manual nêu mà chưa có trong danh sách (IL-NT RS232-485, IL-NT-S-USB, IB-Lite, CM-Ethernet) → cần xác nhận. Hãng khác không đổi. Ethernet / 4G một mình theo luật cũ.
- Số khe: manual (theo `manualFindings`) KHÔNG ghi số khe cắm của model nào → cấu hình cần ≥ 2 mô-đun mà một do luật mới thêm: cần xác nhận + nêu tên các mô-đun; bộ thấp nhất đủ không tính đạt cả hai.
- Bộ có sẵn cổng trước bộ cần mô-đun manual khi số đạt + bậc ngang nhau (pick của `lowestCtlRows`, thứ tự bộ của cấu hình ghép).

## Số liệu chính (main f7b34c49 / 4ba7e1f1 ↔ trước 968758ed = ad7d3179 + main ↔ sau 41394d7d / 04d57125; cùng bidhist tải 14/12 16:58Z)
Bộ thấp nhất đủ đo ba lần: main f7b34c49 = 4ba7e1f1 = 55b90194 từng byte, sau 41394d7d = 04d57125 = b184824a từng byte (sửa soát (c) và bản gộp không đổi kết quả).
| Phép | Kết quả |
|---|---|
| Bộ thấp nhất đủ, 1.426 gói có chữ HSMT, 139 bộ, 264 gói nêu truyền thông | Deep Sea / SmartGen / Woodward 264, Datakom / Rehlko 216: 0 gói đổi (cả trước ↔ sau lẫn main ↔ sau) |
| 33 gói từng đổi bộ (sang InteliSys Gas / InteliNano AMF5 / InteliGen 500 G2) | 23 về lại InteliLite 4 AMF25 + mô-đun (21 + CM-RS232-485 cho RS232, 2 + CM3-Ethernet cho SNMP); 10 giữ bộ của trước: cần RS232 + 4G / Ethernet = 2 mô-đun, manual không ghi số khe |
| 6 gói từng đổi mô-đun | 5 giữ (luật Ethernet / 4G cũ); 1 (IB2600027651) 3/4 → 4/4 nhờ SNMP qua CM3-Ethernet đã chọn |
| Mọi dòng của mọi bộ, mọi gói (15.993 dòng) | 444 dòng tăng số đạt, 0 giảm; phần đổi: 355 đạt qua CM-RS232-485, 197 qua CM3-Ethernet, 33 đạt đổi mô-đun, 6 "chưa biết số khe", 21 4G / Internet đạt → chưa rõ (AMF20 / AMF8 / AMF9: cặp đổi sang CM-RS232-485 đạt nhiều phần hơn, không ghép thêm mô-đun 4G vì số khe) |
| Top 30 do-gop (990 gói, 1.129 lượt) | giống từng byte, 0 lượt lỗi, ba lần: main f7b34c49 = 41394d7d (148.163.093 byte); main 4ba7e1f1 = 04d57125 (148.171.302 byte); main 55b90194 (có #1697) = b184824a (148.440.110 byte). Lý do: do-gop chỉ gọi `candidates` (không `compose`), luật mới ở `check` / `lowestCtlRows` / `composeConfigs` |
| Test | tự chạy: 72 test liên quan (comap-mo-dun 12, comap-manual, comap-keys, ctl-module, ctl-amf, ctl-rfq, ctl-twin, ctl-option, bdk-ghep-dieu-kien) trên 969a4bbb; 37 test sau gộp main. CI 04d57125 xanh: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49353736310, web https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49353736556, server https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49353736225 |
| Lũy đẳng | test: chạy lại check (commRestore + commModules xoá modules) ra y từng byte |

## Câu cần Khoa quyết (cau-hoi/comap-mo-dun.md, đều không chặn)
- C1: số khe cắm mô-đun (InteliLite 4, InteliGen4 200, InteliGen 500 G2) chưa có trong kết luận manual → 10 gói chọn bộ khác. Đề xuất: đọc lại manual phần khe cắm, nạp kết luận + trang, rồi cho đạt khi không vượt số khe.
- C2: mô-đun manual nêu chưa có trong danh sách (IL-NT RS232-485 / IL-NT-S-USB / IB-Lite cho InteliLite NT AMF20 / 25; CM-Ethernet / CM-4G-GPS cho bản SW 1.9, InteliGen 200). Đề xuất: giữ cần xác nhận tới khi có tờ mô-đun + mã đặt hàng.

## Soát #1695
- `nghiem-thu/soat-1695.md` soát ad7d3179: ĐẠT, 0 lỗi chặn; phần C1 (41394d7d trở đi) CHƯA soát → cần phiên soát riêng 04d57125.
- Đã sửa trong nhánh (969a4bbb) các lỗi soát nêu: (a) khoá SW 1.9: `manualIndex` tra bỏ ngoặc (`manualKeyOf`), `CAT.keyOf("InteliLite AMF25 (SW 1.9)")` nay nhận kết luận, tên không đời vẫn không; sửa chú thích verify.mjs. (b) `ctlAlternatives` và `mainPair` của `check` truyền `manualPairOf`. (c) `pairScore` không có kết luận manual ghi `modules` như main (test thêm). (d) thân PR kết bằng dòng `🤖 Generated with …`.
- Khoa duyệt 15/12 (qua điều phối) C1 / C2 của soát, đã làm ở 425bc1ca: C1 dòng IL-NT-AMF20-023 "quá dòng theo thời gian" bỏ từ khoá `overcurrent` / `prot_overcurrent`, gắn từ khoá riêng `time_overcurrent` (dòng + ghi chú giữ): lá "bảo vệ quá dòng" chung của NT AMF20 giữ chưa rõ (NCC xác nhận, không "không đạt"); HSMT hỏi đích danh quá dòng theo thời gian / IDMT / có trễ → không đạt. Quét mọi bộ: không bộ nào khác có dòng "không có" gắn từ khoá quá dòng (các dòng quá dòng khác đều "có sẵn"). C2 giữ mã IG-NTC GC / IG-NTC-GC / IG-NTC-BB nhận kết luận; sửa câu ở comap-pr2.md và suppliers/CLAUDE.md. Test thêm ở comap-mo-dun.test.mjs.
- Đo lại phần bị chạm: dòng 023 là "không có" nên bản chuẩn (`manualFields` chỉ đọc dòng "có sẵn") không đổi theo cấu tạo; bộ thấp nhất đủ chỉ đọc tên phần truyền thông nên không đổi; top 30 không đọc manual. Chỉ phần chấm `check` đổi (test).

---

## Chi tiết

### Mã đổi (41394d7d C1, 635ac14f test rfqOf, 969a4bbb sửa theo soát, 04d57125 gộp main)
| Tệp | Đổi |
|---|---|
| `suppliers/ctl-manual.mjs` | `MODULE_PORTS`, `namedModules`, `moduleRoute`, `pickModules`, `moduleChecks` (đầu `manualChecks`), `SLOT_NOTE`, `portNote`; `manualPairOf().route` / `.mods`; `tokenGroupsOf` mang `sub` |
| `suppliers/ctl-module.mjs` | `pairScore`: phần qua mô-đun manual (`byManual`, `slot`, `manualModules`); `bestPair`: mô-đun manual nêu là ứng viên |
| `suppliers/config-bot.mjs` | `manualChecks(..., { ctl, modFacts })`; `manualModsOf` ở pick `lowestCtlRows` + thứ tự bộ `composeConfigs` |
| test | `comap-mo-dun.test.mjs` (mới, 10 ca dương / âm), `comap-manual.test.mjs` (RS485 AMF20 nay đạt qua mô-đun) |
| `suppliers/CLAUDE.md` | mục mới sau "Kết luận đọc manual BĐK" |

### Luật chi tiết
- Một phần đi đường mới khi partVerdict = "cần mô-đun" và MỌI chức năng nó nêu: có sẵn, hoặc cổng Q2 cần mô-đun có tên trong danh sách, hoặc 4G / Ethernet… cần mô-đun mà tờ mô-đun manual nêu ghi chức năng đó; ít nhất một cổng Q2. Còn lại như PR 2 (cần xác nhận).
- "A hoặc B" (BMS: "CM-RS232-485 hoặc CM3-Ethernet"): một trong hai; chọn mô-đun cấu hình đã có, rồi mô-đun nhiều chức năng nêu nhất.
- Lá "đạt" của datasheet / agent mà manual ghi cần mô-đun: nay đạt qua mô-đun (thay "hai tài liệu trái nhau"). "Chưa chắc" vẫn cần xác nhận.
- Mô-đun vào `controller.modules` với `compat { by: "manual", manual, page, line = câu kết luận }`, `offeredBy: null`, nhãn "Mô-đun chọn theo tài liệu hãng, NCC chưa chào"; thẻ web vẽ như mô-đun cũ (không link nguồn vì `n` null).

### 10 gói giữ bộ khác (chưa biết số khe)
- InteliSys Gas (4): IB2400031785 (Internet + RS232), IB2400564384, IB2500056085, IB2600308125 (Ethernet + RS232).
- InteliNano AMF5 + mô-đun (5): IB2300299959, IB2400103308, IB2400481610, IB2500076938 (4G + RS232), IB2400063033 (4G + Ethernet + RS232).
- InteliGen 500 G2 + CM2-4G-GPS (1): IB2300296794 (10 chức năng, RS232 + SNMP + 4G).
- InteliSys Gas / InteliNano không có manual: luật cũ (dòng datasheet).

### Danh sách đủ
- `comap-mo-dun.tsv`: 39 gói ComAp đổi bộ / mô-đun ở main → trước hoặc trước → sau, mỗi gói: main, trước, sau, nhóm, phần của bộ chọn và của InteliLite 4 AMF25.

### Đã kiểm gì, lấy từ đâu
- Tự chạy trong phiên cloud: `low-all.mjs` (lowestCtlRows mọi bộ × mọi gói) trên ba cây, `cmp-low.mjs`, `check-rows.mjs`, `metcmp.mjs`, `mk-tsv.mjs`; do-gop main ↔ sau. Script ở scratchpad, không commit.
- Chưa chạy lượt bot thật (agent): phần chấm `check` kiểm bằng test.
