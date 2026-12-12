# Vỏ giảm thanh: chữ trên màn, đọc 4 bố cục, Gợi ý theo đúng bản (Khoa duyệt 12/12/2026) — nghiệm thu

**Kết luận (đang làm, cập nhật sau mỗi PR):**
- **PR 1 #1515 XONG** (nháp, không merge; nhánh `claude/vo-giam-thanh-chu`, SHA 0ecab98e; CI suppliers / web / server xanh): chữ trên màn
  "Bản trần" → **"Máy trần"**, "Bản vỏ (cách âm)" → **"Máy có vỏ giảm thanh"**, "Không ghi bản" → **"Không ghi máy trần hay máy có vỏ giảm thanh"**;
  ghi chú thiếu "nguồn không ghi máy trần hay máy có vỏ giảm thanh" (tab Tổ máy, hồ sơ NCC, `spec-std.js`); lý do "Code chưa so" của Gợi ý cấu hình
  ("là số của máy trần" / "là số của máy có vỏ giảm thanh" thay chữ khoá trơ "bản open" / "bản enclosed"). Khoá dữ liệu `open` / `enclosed` và chữ nguồn không đổi.
- **PR 2**: đang làm. **PR 3**: chưa làm.

**Câu cần Khoa quyết (kèm đề xuất):**
1. Nhãn trường `genset_type` "Loại máy (trần / vỏ cách âm, cố định / di động)" (tên trường trong `spec-fields.json`, tab Tổ máy hiện y chữ này) CHƯA đổi:
   nó là bản sao `spec-fields.json` (test so), tệp đó dùng chung cho bộ tìm giá trị một nguồn. Đề xuất: đổi thành "Loại máy (máy trần / máy có vỏ giảm thanh,
   cố định / di động)" ở cả hai nơi trong một PR nhỏ riêng nếu Khoa muốn; hiện trường này 0 giá trị trên màn.

---

## PR 1 — chữ trên màn (#1515)
- `web/to-may.js`: `ENCLOSURE` = { open: "Máy trần", enclosed: "Máy có vỏ giảm thanh" }, `ENC_NONE` = "Không ghi máy trần hay máy có vỏ giảm thanh", tiêu đề khối
  "Kích thước, khối lượng, độ ồn (theo máy trần / máy có vỏ giảm thanh)", `MISSING.enclosure`. Điều kiện trong ghi chú (`condText`) viết thường "máy có vỏ giảm thanh".
- `web/spec-std.js` `FIG_MISS.enclosure` (hôm nay màn Thông số chưa có trường mang điều kiện này; thêm để không bao giờ hiện chữ khoá trơ).
- `suppliers/config-bot.mjs` `NORM_VI` (lý do "Code chưa so: số của dòng tổ máy …"): chỉ chữ ghi chú; điểm, trạng thái không đổi. `normWhyVi` xuất ra để test.
- `index.html`: không có chữ trần / vỏ nào của hai bản (chỉ "vỏ cách âm" là HẠNG MỤC báo giá / chi phí: không phải tên bản, không đổi).
- Kiểm: `node --test suppliers/*.test.mjs` 2.752 (2.750 đạt, 0 lỗi, 2 bỏ qua); `web/test/*.test.mjs` 316 / 316; Playwright `tab-to-may` + `spec-std*` 64 / 64;
  `verify.mjs` 0; `quality --check` đạt; `spec-diff git:origin/main . --gate` 0 khác; `tab-to-may-so.mjs` mọi nhóm lệch 0; CI xanh.
- Ảnh (máy tính 1280 + điện thoại 390, hosem-power A-C633 có đủ ba đầu dòng, awt AWT-P379): `vo-giam-thanh-*.png` cạnh báo cáo. Chữ dài nhất
  "Không ghi máy trần hay máy có vỏ giảm thanh:" xuống dòng gọn trong ô; kiểm tự động: không ô `.tmval` / `dd` / `dt` nào tràn, trang không cuộn ngang.
