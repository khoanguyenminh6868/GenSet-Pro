# Đổi nhãn nhóm màn Thông số BĐK (07/12/2026)

## Tóm tắt
- **Kết luận:** nhãn nhóm đổi "Chức năng, giao tiếp, điện / cơ" → **"Thông số bộ điều khiển"** ở màn và ô chọn. PR NHÁP **#1335**, nhánh `claude/nhan-nhom-bdk`, đầu `e0c7f941`, gốc origin/main `9210f6b1` (#1319). Chưa merge.
- **Mã:** chỉ `web/spec-std.js` `GROUPS.ctl.vi`; màn và ô chọn cùng đọc giá trị này. Ô chọn tự ra "Có thông số bộ điều khiển (N)" (ghép `Có ${vi.toLowerCase()}`, `index.html` không đổi).
- **Test:** `spec-std-bdk.spec.mjs` sửa 6 chỗ nhãn + câu ô chọn. Node 477/477. Playwright cả bộ 233 qua; `file-transfer.spec.mjs` chập chờn (đã biết, không đụng mã). Spec spec-std-bdk + cot-thong-so-bdk xanh ở 1280 và 375.
- **Grep chuỗi cũ toàn repo** ("Chức năng, giao tiếp", "giao tiếp, điện"): trước: `web/spec-std.js:154`, `web/test/spec-std-bdk.spec.mjs` (6), `web/CLAUDE.md:32`. Sau: chỉ còn **cố ý giữ** một chỗ ở `web/CLAUDE.md:32` — ghi chú lịch sử "đổi 07/12/2026, trước là …". Không có trong `suppliers/`, `web/api`, `bot/`, fixtures.
- **Giữ nguyên cố ý:** tên ba khối con Giao tiếp / Điện / cơ / Chức năng (nhãn khối, không phải nhãn nhóm); khoá `ctlSpecs`.
- **Ảnh:** `nghiem-thu/nhan-nhom-bdk/{truoc,sau}-{1280,375}-{man,o-chon}.png`. Ô chọn là `<select>` đóng nên ảnh chỉ thấy "Thông số"; chữ lựa chọn được kiểm bằng test (`option` "Có thông số bộ điều khiển (2)").
- **Sau merge:** `web/spec-std.js` đổi nên dấu `readers` của bản chuẩn đổi → cần đăng lại bản chuẩn (như #1319), trước đó trang đi đường cũ.
- **Câu cần Khoa quyết:** không.
