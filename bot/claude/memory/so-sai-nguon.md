---
name: so-sai-nguon
description: "Số sai / trùng mã của nguồn NCC: định nghĩa trùng / sai, dropspec / fixspec + ngưỡng NCC, vai trò tờ hãng, dải giá trị, tab nghi sai (gộp 16/12/2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-16T04:21:15.101Z
---

Gộp 16/12/2026 từ [[chuan-hoa-datasheet]] (mục Kiểm trùng / sai, bước 5) và [[supplier-db]] (mục Số sai của nguồn). Luật số đông: [[supplier-db]]. Ca lẻ mâu thuẫn: ngoại lệ tường minh theo `PHIEN-CON.md`.

## Định nghĩa, bộ kiểm giá trị
- Định nghĩa của Khoa (24/11): "trùng là trùng mã. sai là nằm ngoài dải hợp lý hoặc giá trị không đúng với thông số ví dụ ghi nhầm standby qua prime hay tỉ số nén mà ghi là kg hoặc L". Mâu thuẫn giữa NCC KHÔNG thuộc định nghĩa. Mỗi trường của `spec-fields.json` có luật kiểm giá trị riêng (`suppliers/spec-value-check.mjs`), chạy trên MỌI giá trị, báo trường chưa có luật.
- 12 dải "cần Khoa xem" (`nghiem-thu/spec-value-check.md` mục 7): Khoa 07/12 CHỐT ("chốt luôn, khi nào cần sửa sẽ sửa sau"; dải rộng hơn dữ liệu thật; ngoài dải chỉ báo, xử lý case by case). Bộ kiểm giá trị trong workflow đăng CHỈ CẢNH BÁO Khoa, không chặn đăng, không tự bỏ / sửa (24/11).
- Trùng mã: soát từng nhóm, chỉ gộp khi có nguồn; gộp tường minh, không đặt luật "bỏ dấu" chung (24/11, 30/11).

## dropspec / fixspec
- **Số sai của nguồn** (Khoa 19–20/11): trang NCC ghi sai MỘT số → bỏ RIÊNG số đó (`ROW_EXCEPTIONS` `dropspec`), giữ phần còn lại, không đổi luật chung. "đã biết lý do sai sao không sửa lại cho đúng rồi ghi vào?" → số đúng KIỂM ĐƯỢC thì `fixspec` kèm căn cứ. Cả CỘT của một NCC lệch NCC khác quá nửa → bỏ cột đó (`TABLE_DROPS`). Trước khi đề xuất mở trang sống xác nhận bản lưu khớp (lỗi đọc thì sửa mã). Đơn vị nguồn không ghi ("1600/1750") → để trống công suất. Lệch ô do mã đọc thì để thiếu.
- Nguồn ghi sai: `dropspec` / `fixspec` tường minh từng dòng. Ô lệch đã rõ nhờ tờ hãng hoặc ≥ 3 NCC khác (24/11 nhận cả căn cứ 2 NCC cho đợt đó) → BỎ ô lệch, không sửa số.
- `fixspec` thành số đúng khi ≥ 2 NCC khác ghi ĐÚNG mã; tờ hãng KHÔNG tính vào số NCC đó (Khoa 07/12 "ít nhất 2; không tính", chốt mâu thuẫn 01/12 "≥ 3" ↔ 02/12 depco "≥ 2"; thay mọi ngưỡng cũ). Vai trò tờ hãng (Khoa 07/12 "ok"): một tờ hãng đủ để `dropspec` BỎ ô sai của NCC (bản chuẩn lấy số từ chính tờ hãng); KHÔNG dùng tờ hãng để `fixspec` chép số vào dòng NCC (đếm trùng một nguồn).
- Khoa 14/12/2026: ô sai chỉ sửa khi có căn cứ ở chính nguồn (tên máy = link, đầu trang, PDF của máy); không căn cứ thì bỏ trống, ngoại lệ tường minh từng dòng.
- Dòng tự mâu thuẫn mà không biết ô nào sai → ĐỂ LẠI (01/12). Dòng chỉ khác số đông KHÔNG bỏ (muốn bỏ cần tờ hãng).
- Ca hình học (đường kính / hành trình / dung tích không khớp): luật số đông loại ô không tự khớp (`majorityOf` dùng `selfCheck`).
- Trước khi trình "không NCC khác ghi", tìm đúng mã trong cả ô GỘP ("6-126×130"), không chỉ ô đã đọc (bài học 01/12).
- Công suất sai cả loạt ở một NCC lộ ra khi xem tab Tổ máy (Welland đọc số pha 1 / 3 thành kVA): sau khi sửa bộ đọc, quét mọi NCC tìm số bất thường (dự phòng < liên tục, kVA quá nhỏ so tên máy), đừng chỉ so cũ ↔ mới.

## Hệ quả, đo, tab nghi sai
- Bỏ thông số chỉ một nguồn làm mất điểm là hệ quả, không chặn merge khi top 30 không đổi (01/12).
- Đọc thêm nhãn / bảng có thể làm lộ lỗi ở luật dùng số đó → PR thêm dữ liệu phải đo top 30 và soát dòng "hết bị loại"; chấp nhận đọc thêm làm đổi hạng top 30 (24/11). Đo top 30 GỘP một lần cho cả đợt.
- Tab "Giá trị nghi sai": HOÃN (Khoa 03/12 "chưa cần làm tab… Các ca sai xử lý case by case"); thiết kế `nghiem-thu/tab-gia-tri-nghi-sai.md`, bảng `spec_flag` Khoa đã tạo chưa dùng; không giao PR nào của tab tới khi Khoa nhắc lại. Ca sai: phân loại → fixspec / sửa bộ đọc có căn cứ → PR → soát → merge; lỗi bộ đọc sửa code không trình; ca cần quyết trình Khoa theo NHÓM.
