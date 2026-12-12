# Keypower OCR: bàn giao giữa giai đoạn 1 (12/12/2026, ~08:05 UTC)

Phiên trước làm xong phần lõi giai đoạn 1 (báo cáo `nghiem-thu/keypower-ocr-33.md`); context gần 45 % nên dừng. Việc còn lại của
giai đoạn 1 theo ba tin điều phối 07:01 / 07:11 / 07:25 UTC CHƯA làm.

## Đã có
- PR nháp #1483 (nhánh `ocr/keypower-sheets`, 4d9f888a): `suppliers/ocr-sheets.mjs` (dò lưới, `inkTouches`, `glyphMismatch`, `judge`,
  `webOf`), `ocr-sheets.test.mjs` (13 test), `ocr-keypower.mjs`, `.github/workflows/keypower-ocr.yml`, bẫy ở `suppliers/CLAUDE.md`.
  CI suppliers đang chạy lúc bàn giao. KHÔNG merge.
- Nhánh chạy `ocr/keypower-run` = mã + `ocr-data/keypower/` (queue.txt, `_sitemap.tsv` 1.071 trang, JSON 35 tờ). Push nhánh này là
  chạy workflow (MAX 40 tờ / lượt, tờ đã có JSON bị bỏ qua: muốn đo lại thì `git rm` JSON). Sửa mã trên nhánh này rồi chép sang
  nhánh PR (`git show ocr/keypower-run:<tệp> > <tệp>` trong worktree từ origin/main).
- Ảnh để nhìn mắt: workflow đẩy ảnh cắt khối bảng lên nhánh `tmp/keypower-crops-<run>` (artifact bị proxy chặn). Dựng lại ảnh trang
  bằng cách dán các ảnh `b<j>-p<trang>-x<x0>-y<y0>.png` vào nền trắng 2480 × 3368 (300 dpi); JSON có `sheet.boxes` = toạ độ từng ô.
  Cách soát hiệu quả: mỗi tờ một ảnh [tên trường | ô cắt ½ cỡ | giá trị nhận], chỉ ô đã nhận (~5 k token / tờ).
- Xoá nhánh (git push --delete và API) bị proxy từ chối: 5 nhánh `tmp/keypower-crops-*` còn lại, nhờ xoá tay.

## Còn phải làm (giai đoạn 1 mở rộng)
1. Đo đúng 33 tờ GỐC (`nghiem-thu/keypower/trial.json`): 13 tờ chưa đo: p43, p106, p171, p257, p268, p349, p390, p492, p556, p587,
   p707, p861, p1000. Thêm vào `queue.txt`. 15 tờ phiên trước tự chọn (p8, p81, p149, p249, p259, p333, p385, p392, p482, p554, p582,
   p703, p802, p996, p1092) đã soát mắt, giữ làm mẫu thêm.
2. Đọc ĐỦ mọi ô của tờ theo tin 07:11 (ắc quy Ah / số bình / VDC, loại máy Open / Silent, tiêu chuẩn, quá tải, điều kiện chuẩn,
   hãng động cơ, Combustion system, két 40 / 50 °C, điện áp phụ, đầu phát: không chổi than, ổn định ±1 %, cosφ; các ô chưa có
   trường: khí xả, khí nạp, gió làm mát, lưu lượng nước, công suất đề, dòng sạc, dải chỉnh điện áp, Speed stability). Khung hiện tại
   (`TEMPLATES.keypower.blocks`) chỉ có ~35 nhãn; khối trang 1 có hàng ắc quy (đã thấy "Auxiliary voltage", "Recommended battery",
   "Number of batteries", "Battery charging system"), khối trang 2 trái có "Cooling system (open / silent type)", "Fuel system".
   Cần xem ảnh trang 2 phần dưới và trang 1 phần trên / chữ tiêu chuẩn: ảnh cắt hiện chỉ có các khối đã khai.
   Khoa đã duyệt trường mới (tin 07:25), phiên khác khai `spec-fields.json`: lưu kèm đơn vị gốc, giai đoạn 2 mới gán tên trường.
3. Trang 3–4 (bộ điều khiển): so 33 tờ có giống nhau không (gợi ý: so băm ảnh trang đã cắt nền), giống thì đọc một lần bằng mắt,
   lưu một bảng chung trong báo cáo; không gán model bộ điều khiển.
4. Tách khung tờ thành cấu hình dùng lại cho NCC khác (tin 07:25): `TEMPLATES` ra tệp riêng (vd. `suppliers/sheet-templates/<ncc>.json`,
   regex dạng chuỗi), workflow + bộ chạy nhận `--ncc` (sitemap / cách tìm link PDF là phần riêng của từng NCC).
5. Báo cáo thêm: bảng mỗi trường bao nhiêu / 33 tờ có giá trị; trường nào bản chuẩn động cơ đang trống mà tờ bù được (đối chiếu
   model động cơ Keypower với dữ liệu động cơ trong repo). Số động cơ ở tờ không đè datasheet hãng động cơ, chỉ bù ô trống, khác thì
   liệt kê. "18:01" / "16:01" tỉ số nén = lỗi in: trống + liệt kê. TBD / TBA / NA = trống.

## Bẫy đã gặp (đã ghi suppliers/CLAUDE.md)
- Bỏ phiếu nhiều lượt không bắt lỗi có hệ thống: "4.5 L" → "45L" (5 ô), "V" → "Vv", "DC09" → "DCOS". Giữ `glyphMismatch`; nó bỏ oan
  ~4 ô / 1.065 (chữ đậm mờ ở p996, p582 "kW/rpm").
- IP: mô hình best luôn đọc "P23" (đã thử giãn ngang, whitelist). Chưa đạt → trống.
- Tờ có 2 mức tông hàng (239 / 221) xen kẽ; hàng tiêu đề tối 125; vạch chia tờ MTU mờ (~196). Bảng kích thước không có vạch dọc.
- Tesseract best không cùng kết quả với bản eng thường của container: chỉ đo trên runner.
