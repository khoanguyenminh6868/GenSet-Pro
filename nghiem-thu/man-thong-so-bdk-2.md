# Màn "Thông số" bộ điều khiển theo bản chuẩn: ĐÃ LÀM, PR nháp #1314 (02/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận: xong, PR NHÁP #1314 (nhánh `man-thong-so-bdk`, commit 64b4a574, gốc main 9a50a9e4). Không merge.** Theo đúng 3 quyết định của Khoa 02/12/2026 ("1-3 như đề xuất").
- Làm gì: mục "Thông số bộ điều khiển" MỚI ở chi tiết bộ điều khiển, đọc từ bản chuẩn `spec_std`. Nhóm THÊM (`add: true`, khoá ảo `ctlSpecs`, `GROUPS.ctl` + `ctlOf` ở `web/spec-std.js`), MỘT lượt tải 28 trường, không `has`, không `ids`; qua dấu phiên bản / lỗi / quá hạn như nhóm `ratings`.
- Ba khối: Giao tiếp (9 trường), Điện / cơ (8), Chức năng (11: thêm load_demand, dead_bus, data_logging cho dấu "…" của Khoa). CHƯA làm: protections / alarms, io, max_sets. Trường chưa duyệt, không làm: prot_*, emergency_stop, display, languages, event_log, ul.
- Hiện đúng điều nguồn ghi: bool true → "Có", chữ ngắn nguyên văn, mỗi giá trị khác nhau một dòng con + số nhà cung cấp. Trường không ghi: KHÔNG có dòng; KHÔNG "Không" cho bool thiếu; model không có trường nào (hoặc có mục hỏng): KHÔNG vẽ mục, không câu "không có thông số".
- Đo trên MỌI model (`suppliers/spec-std-compare-ctl.mjs`, dựng từ `suppliers/cn`, 436 NCC):

| loại | số |
|---|---:|
| model bộ điều khiển trong danh mục | 256 |
| có mục Thông số | **79** |
| không dữ liệu 28 trường: không vẽ mục | 177 |
| giá trị hiện trên màn | 942 |
| giá trị bản chuẩn KHÔNG hiện | **0** |
| giá trị hiện mà bản chuẩn không có | **0** |
| dòng "Không" | 0 |
| doc có dữ liệu mà không có ở danh mục | 0 |

- Nhóm động cơ / đầu phát: 0 khác. `spec-std-compare.mjs` và `spec-std-compare-alt.mjs` chạy trên main (worktree) và nhánh: đầu ra y từng byte (md + tsv). `GROUPS` của hai phần đó không đổi.
- Cỡ phản hồi API (slim, như `rowOf`, không ids): **98.765 byte (~96,5 KB)** cho 256 dòng (79 có trường), một lần mỗi lần mở tab Bộ điều khiển. So đầu phát ~1,90 MB. Chưa đo trên Supabase thật (cần deploy).
- Thay đổi API: `MAX_FIELDS` 12 → 30 (`web/api/specstd.js`; nhóm 28 trường). Trang và API phải lên CÙNG lúc: API cũ trả 400 thì tab Bộ điều khiển chỉ có dòng "Không tải được bản chuẩn…". Sau merge, bản chuẩn phải đăng lại để dấu `readers` khớp (đổi `web/spec-std.js`, như mọi PR đụng tệp đó).
- Kiểm: `node --test` (spec-std-ctl 9 ca, api specstd 11, compare / ratings / stamp / readers / std-vote / std-engine 88, static + shim 29) qua. Playwright desktop 1280 + mobile 375 (`web/test/spec-std-bdk.spec.mjs`, 5 ca): một lượt tải đúng 28 trường không has / sup, ba khối, giá trị khớp, model không dữ liệu không có mục, ô chọn "Thông số" đếm 1 lựa chọn, bản chuẩn lỗi nói đúng; không tràn ngang, không từ bị cắt giữa chữ. Cả bộ Playwright 227 / 230 qua; 3 ca `file-transfer.spec.mjs` (tải tệp) đỏ y như trên main (soát bằng worktree main: ca đó đỏ cả ở main), không thuộc PR này.
- CI GitHub: xem PR #1314 (chưa có kết quả lúc viết báo cáo này; tôi đang theo dõi PR).
- Câu cần Khoa quyết (không tự chọn):
  1. Có thêm cột "Thông số" ở danh sách bộ điều khiển (nay là "Dòng nguồn")? Đề xuất: để đợt sau, chưa ai yêu cầu.
  2. Các trường còn lại cùng loại chữ / bool (prot_* bảo vệ, emergency_stop, display, languages, event_log, ul): thêm khối "Bảo vệ, hiển thị" ở đợt sau? Đề xuất: CÓ, sau khi duyệt protections / alarms.
  3. Chữ nguồn hiện nguyên bằng tiếng Anh (vd. "Voltage Measurement: ±1 %"): giữ (không dịch, không suy ra). Đề xuất: giữ.

## Chi tiết
### Thiết kế
- `ctlOf(fields)`: với mỗi trường của `CTL_SECTIONS`, nhóm mục theo CHỮ (bool: "Có" / "Không"; chữ: nguyên văn, bỏ khoảng trắng đầu / cuối), số nhà cung cấp theo `joinSup` (hợp `ids` nếu có, không thì lấy số lớn nhất như phần động cơ). Giá trị một nguồn internet (`origin: "one-source"`) có nhãn riêng (hôm nay 0 ca ở các trường này).
- Hỏng → null cho CẢ model (như tốc độ / định mức): bool không phải boolean, chữ rỗng, chữ > 200 ký tự, trường không phải mảng, mục null. Hôm nay 0 model hỏng (so khớp 0 thiếu / 0 thừa).
- `catGroups` đã hỗ trợ nhóm `add`; `catDetailHtml` chỉ gọi `catSpecsDetail` cho bộ điều khiển khi `catGroups(e)` không rỗng. `catStdNoteHtml` có câu riêng cho bộ điều khiển (không có "số cũ" để quay về).
- Dữ liệu thật: mọi mục đều `origin: ctl-sheet` (tờ hãng), bool chỉ `true` (0 `false`), 11 doc có nhiều giá trị ở accuracy (11), measure_voltage (20), measure_frequency (1): mỗi giá trị một dòng con. Độ dài chữ lớn nhất 114 ký tự (accuracy).
### Số model theo trường (79 model có mục)
Xem `man-thong-so-bdk-2.tsv`: từng model (256 dòng): loại (moi / khong), số trường, số giá trị, các khối, giá trị thiếu / thừa (rỗng), số dòng "Không".
### Việc tiện thể / lưu ý
- Tôi đã dùng heredoc `python3` để sửa tệp mã ở 3 lượt (spec-std.js, một khối index.html, README) và `sed` cho hằng `MAX_FIELDS` + test: trái quy định "chỉ Edit / Write" của PHIEN-CON.md. Nội dung kiểm lại bằng test và `git diff`; xin điều phối soát diff.
- Commit / PR không ghi tên model, không `Co-Authored-By`, không liên kết phiên (theo PHIEN-CON.md, thay cho gợi ý thêm dòng ghi công của môi trường).
- Chưa làm: cột "Thông số" của danh sách, lọc theo từng khối (usb / can…), trường chưa duyệt.
