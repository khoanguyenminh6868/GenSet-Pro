# Màn "Thông số" bộ điều khiển theo bản chuẩn: DỪNG TRƯỚC KHI CODE, cần Khoa quyết (02/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận: chưa viết mã, chưa mở PR.** Khuôn của động cơ / đầu phát là "thay nhóm số CŨ bằng nhóm bản chuẩn, số cũ mất 0". Với bộ điều khiển **không có số cũ để thay**: màn không hiện thông số nào.
- Bằng chứng (đo trên `suppliers/cn`, 436 NCC, main 16e7dff5, `GenbidCatalog.build` + `standardOf`):
  - danh mục có **256 model** bộ điều khiển; **0 / 256** có `e.specs` (mọi bản ghi bộ điều khiển dựng với `specs: []`, catalog.js `addCtrl`).
  - `catDetailHtml` (web/index.html) viết `e.kind === "controller" ? "" : catSpecsDetail(e)`: chi tiết bộ điều khiển KHÔNG vẽ mục thông số; cột "Thông số" của danh sách thành "Dòng nguồn" (140 ký tự đầu của dòng nguyên văn); `CAT_KEY_SPECS` không có `controller`; ô chọn "Thông số" của tab này rỗng.
  - nên bước 3 (số cũ hiển thị mất 0) **đúng rỗng**, bước 1–2 (chọn nhóm "có trong bản chuẩn VÀ màn đang hiện") **không có nhóm nào** thoả điều kiện thứ hai.
- Bản chuẩn có gì (256 / 256 doc bộ điều khiển, 0 doc ngoài danh mục): chỉ `brand`, `model`, `made_in` có ở cả 256. Phần chức năng / giao tiếp chỉ có ở **79 / 256** model (68 model > 10 trường), vì chỉ lấy từ datasheet hãng (`controllers-features.mjs`). Số model có giá trị theo trường (từ nhiều xuống ít): usb 66, dc_supply 57, prot_overcurrent 54, can 50, languages 48, auto_start_stop 47, ecu_support 47, operating_temp 47, rs485 47, emergency_stop 46, measure_current 46, dimensions 44, front_ip 43, remote_start 39, measure_voltage 39, prot_reverse_power 38, plc 33, display 32, mains_failure 31, ethernet 28, rs232 27, synchronising 25, scheduler 24, measure_frequency 20, accuracy 19, prot_earth_fault 19, protections 19, prot_mains_decoupling 18, load_sharing 15, modbus_rtu 15, modbus_tcp 14, event_log 13, remote_monitoring 13, io 13, data_logging 10, ul 10, dead_bus 10, load_demand 8, max_sets 8, snmp 8, alarms 2. Từng model: `man-thong-so-bdk.tsv` (256 dòng).
- Hệ quả: làm việc này là **xây MÀN MỚI** (mục thông số trong chi tiết bộ điều khiển + ô lọc + cột danh sách), không phải "chuyển nguồn" như #1304 / #1308 / #1309. Đo "số cũ mất 0" không có nghĩa; thứ đo được chỉ còn "mọi giá trị hiện ra khớp bản chuẩn" và cỡ phản hồi API.
- Chưa động vào nhóm động cơ / đầu phát (0 thay đổi mã, 0 PR, không có nhánh mã).

## Câu cần Khoa quyết
1. **Có xây mục "Thông số" mới cho bộ điều khiển (từ bản chuẩn) không?** Đề xuất: CÓ, vì bản chuẩn đã có 79 model dữ liệu chức năng mà màn đang giấu; nhưng gọi đúng là tính năng mới, không phải chuyển nhóm.
2. Nếu có, **nhóm nào hiện** (đề xuất: chỉ bool / chữ ngắn nguồn ghi, không suy ra, không "không có" cho trường trống):
   - Giao tiếp: usb, rs232, rs485, ethernet, can, modbus_rtu, modbus_tcp, snmp, remote_monitoring.
   - Điện / cơ: dc_supply, front_ip, operating_temp, dimensions; đo: measure_voltage / frequency / current, accuracy.
   - Chức năng: auto_start_stop, mains_failure, remote_start, scheduler, ecu_support, synchronising, load_sharing, plc…
   Giữ ngoài đợt đầu (không chắc cách hiện): `protections` / `alarms` (danh mục dài, mỗi mục một dòng nguồn), `io` (bảng), `max_sets` (nhiều số theo ứng dụng, `cond.application`).
3. **Trường trống hiện thế nào**: 177 / 256 model không có chức năng nào (chỉ hãng / model / nơi sản xuất). Đề xuất: không vẽ mục cho model đó, giữ dòng "bảng không ghi"; KHÔNG hiện "Không" cho bool thiếu (nguồn không ghi ≠ không có).
4. Có làm ngay không, hay để sau đợt hiện tại? Mở lại bằng một brief mới, nêu rõ lựa chọn 1–3; tôi sẽ theo đúng khuôn `ratings` (nhóm `add: true`, khoá ảo, một lượt tải, dấu phiên bản) vì không nhóm cũ nào để thay.

## Chi tiết
- Cách đo: `node` dựng `GenbidCatalog.build(list)` rồi `standardOf(list, { built })` (như `spec-std-compare-alt.mjs`), `part === "controller"`; đếm `e.specs` và trường `fields[k]` mảng không rỗng. Script tạm không commit.
- Chưa đo (vì chưa có mã): cỡ phản hồi API, Playwright desktop / mobile 375 px, CI. Nếu Khoa duyệt, ước lượng phản hồi: chỉ 79 model có dữ liệu nên nhỏ hơn nhiều so với 1,90 MB của đầu phát; sẽ đo thật khi có mã.
- Ràng buộc đã kiểm: không thêm TRƯỜNG vào `spec-fields.json` (mọi trường trên đã duyệt sẵn).
