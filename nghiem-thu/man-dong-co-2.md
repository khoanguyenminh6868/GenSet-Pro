# man-dong-co-2 — việc 2–5 màn Thông số động cơ (Khoa duyệt 14/12/2026) — BÀN GIAO, cần phiên mới cho việc 3–5

**Kết luận:** việc 2 xong (PR nháp **#1710** `feat/man-dong-co-don-vi`, đầu nhánh e0394e56, XẾP CHỒNG trên #1709 — merge #1709 trước).
Việc 3, 4, 5 CHƯA làm: cả ba cần dữ liệu "số của hãng" (`makers` / `makerKeys` của doc, `makerSplit`) mà #1704 thêm — #1704 chưa vào main,
tác giả còn sửa; context phiên này đã gần ngưỡng 45 % → bàn giao. Việc 1: `nghiem-thu/dong-co-chuan-hoa-43.md` (PR #1709).

**Việc 2 (C1, "nguồn sao ghi vậy"):**
- Cờ đơn vị nguồn = `unit` của mục `power_kwm` bản chuẩn: "kWm" khi ô hoặc nhãn nguồn ghi đúng chữ kWm ("kWm", "KWM", "kW m", "kW(m)"),
  còn lại "kW". Flywheel / mechanical / bkW không tính (nguồn không ghi chữ kWm) — khác cách đếm "A" của #1704 (590 mục, gồm flywheel /
  mechanical). HP → "HP", PS → "PS", không đơn vị → "(nguồn không ghi đơn vị)" như cũ, không thêm đơn vị. Không quy đổi.
- Cùng số khác đơn vị: hai dòng, mỗi dòng đúng số NCC của nó (khoá Bag + khoá gộp `powerOf` có đơn vị).
- Đo mọi động cơ (so với đầu #1709): 203 doc đổi, chỉ `power_kwm`; 369 mục kWm / 5.795 mục kW; 119 động cơ có cả hai đơn vị, 60 số có cả hai;
  1.893 động cơ đổi chữ đơn vị trên màn (đa số "kWm" → "kW"); 0 số mất; hợp id NCC theo số + điều kiện: 0 lệch. Kiểm độc lập 369/369 mục kWm
  có chữ kWm trong tệp nguồn. Danh sách: `man-dong-co-2-don-vi-truoc-sau.tsv`. Ảnh: `man-dong-co-2/don-vi-nguon-{may-tinh,dien-thoai}.png`.
- Gợi ý cấu hình: `candidates` không đọc `power_kwm`; `stdOtherCmp` bỏ qua công suất dạng bảng (giá trị object) → top 30 không đổi theo cấu tạo.
- Tab Tổ máy (`to-may.js partItem`) in `it.unit` của doc tổ máy: sau đăng lại bản chuẩn cũng in "kWm" chỉ khi nguồn ghi kWm (cùng luật).
- Test: Node liên quan 47/47 + 121/121 (việc 1), Playwright 66/66 (tự chạy); CI chờ.
- Sau merge: đăng lại bản chuẩn.

**Câu hỏi:** `cau-hoi/man-dong-co-2.md` (C1–C4 của việc 1; việc 2 không thêm câu).

---

## Bàn giao việc 3–5 (phiên mới)
- Điều kiện bắt đầu: #1704 vào main (hoặc điều phối cho xếp chồng lên `feat/man-dong-co-chinh-hang`). #1709 / #1710 sửa `powerOf`,
  `powerLabel`, `speedOf`, `GROUPS.power` (thêm `more`), `index.html` (lượt tải `more`) — #1704 cũng sửa `powerOf` (tham số `part`): khi gộp,
  `part` không còn cần (powerOf đã nhận model chỉ HP), giữ chữ ký hàm.
- Việc 3 (ô lọc theo số hãng): `web/loc-dong-co.js withStd` lấy `g.std.top`; cần lấy số các mục có cờ `maker` ∩ `makers` (dùng `makerSplit`)
  khi có, không thì top như cũ; tab danh sách và chi tiết dùng cùng `catGroups`. Đo bằng `suppliers/loc-dong-co-so.mjs` + script so
  khoá lọc trước ↔ sau (mẫu: `withStd` trong script đo của phiên này: snap.mjs ghi `keys` mỗi động cơ). Ca kiểm Perkins 2506D-E15TAG2 16 ↔ 17.
- Việc 4 (189 dòng tờ hãng chưa hiện: bore 67, làm mát 41, nạp khí 28, dầu 25, kiểu động cơ 19…): các trường này chưa có nhóm GROUPS;
  thêm nhóm bản chuẩn (như FIG_GROUPS / `catKey` của catalog) — đổi bản chuẩn KHÔNG cần (số đã có trong doc), chỉ màn; đo cũ ↔ mới.
  Lưu ý `bore_stroke` / `aspiration` / `cooling` là CHECK_FIELDS của stdOther (bot) nhưng không vào top 30.
- Việc 5 (tab Tổ máy): `web/to-may.js` (partItem / mục Thông số động cơ) tách số hãng / "Số liệu từ Nhà Cung Cấp" như `makerSplit`.
- Script đo của phiên (scratchpad, không commit): `snap.mjs <repo> <out.json>` dựng bản chuẩn + nhãn mọi nhóm + khoá lọc mỗi động cơ
  (~2 phút), `diff.mjs a b out.tsv` so nhãn / số mất / doc đổi / khoá lọc. Viết lại nếu phiên mới không có scratchpad.
- Bẫy: sửa test bằng heredoc là trái PHIEN-CON (phiên này lỡ một lần, đã hoàn lại); fake-shim Playwright không lọc theo `has`, số lượt tải
  bản chuẩn động cơ nay là 13 (`N_ENG`).
