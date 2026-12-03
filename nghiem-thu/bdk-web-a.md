# Khối "Bảo vệ, hiển thị" của mục Thông số BĐK: việc (A), web (03/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** đã làm xong việc (A) của `bdk-bao-ve-de-xuat.md` (Khoa duyệt cả 10 câu như đề xuất). PR **NHÁP #1319**, nhánh `bdk-web-a`, đầu `ce515e1169faf3c116c5dbe65fa91f59b86e297c`, gốc origin/main `5b5b185c`. Chưa merge.
- **Mã:** `web/spec-std.js` thêm khối thứ tư của `CTL_SECTIONS`, gồm 8 dòng: Bảo vệ, Cảnh báo, Màn hình, Ngôn ngữ, Nhật ký sự kiện, Ngõ vào / ra, Hoà tối đa, Chứng nhận UL. Bảng tên chuẩn `PROT_CANON` + `protCanonOf` có 31 tên theo mục 2 báo cáo, thêm 2 tên chỉ đến từ bool: "Dừng khẩn" và "Bảo vệ mất lưới khi hoà".
- **API và số trường:** nhóm `ctl` tăng 28 → 41 trường. `web/api/specstd.js` `MAX_FIELDS` 30 → 44. **Trang và API phải lên cùng lúc**: trang mới xin 41 trường, API cũ trả 400 thì cả mục mất.
- **Cỡ phản hồi API** (slim, 256 dòng, 79 có trường): **146.834 byte (143,4 KB)**, trước là 98.765 (96,5 KB), tăng 48.069 byte. Khớp ước tính +47.995 của báo cáo đề xuất.
- **Đo trên MỌI 256 model** bằng `suppliers/spec-std-compare-ctl.mjs` đã mở rộng, không lấy mẫu:
  - 79 model có mục Thông số, như trước; không model nào mới có mục. 74 model có khối mới, khớp đề xuất.
  - Giá trị bản chuẩn so được: 1.568. Giá trị **thiếu trên màn: 0**, **thừa: 0**.
  - Dòng "Không": 0. Tên hiện nguyên văn: 0. Lỗi tên chuẩn: 0.
- **Tên chuẩn so độc lập** với cột `ten_chuan_de_xuat` của `bdk-bao-ve-de-xuat.tsv`: **295 / 295** giá trị `protections` + `alarms` ra đúng id đề xuất, khác 0.
- **Ba khối cũ** (Giao tiếp, Điện / cơ, Chức năng): `ctlOf` của main và nhánh giống nhau từng byte trên **256 / 256** doc. Phép so bỏ khối mới và thuộc tính `kind` mới của dòng.
- **Khối mới trên màn: 533 dòng con.**
  - Theo dòng: Bảo vệ 385 (64 model), Cảnh báo 7, Màn hình 42, Ngôn ngữ 53, Nhật ký 13, Ngõ vào / ra 13, Hoà tối đa 10, UL 10.
  - Bảo vệ theo nhóm con: Động cơ 79, Máy phát 257, Hoà lưới 25, Thanh cái / lưới 9, Nguồn phụ 22.
  - Model dài nhất là AGC4 với 21 dòng bảo vệ.
  - 45 / 64 model có dòng Bảo vệ CHỈ đến từ bool (quá dòng, công suất ngược, dừng khẩn…), không có tên nguồn.
- **Test:**
  - `spec-std-ctl.test.mjs` 15 / 15; node api + web 459 / 459; các test spec-std / ctl khác 347 / 347.
  - Playwright `spec-std-bdk` + `cot-thong-so-bdk` 10 / 10, ở 1280 và 375, không tràn ngang. Ảnh ở `nghiem-thu/bdk-web-a/`.
  - Cả bộ Playwright: 231 qua. Chỉ `file-transfer.spec.mjs` lỗi, **chập chờn cả trên main** (mỗi lượt lỗi các ca khác nhau, main lỗi 2–3 ca); tệp đó không đụng mã của PR.
- **Không đụng** `suppliers/controllers-features.mjs` (PR #1318), `config-bot`, `spec-fields.json`, bản chuẩn. Không cần đo top 30.
- **Sau merge:** đăng lại bản chuẩn, vì `web/spec-std.js` đổi nên dấu `readers` đổi. Trước khi đăng lại, trang báo khác dấu và đi đường cũ.
- **Câu cần Khoa quyết** (có đề xuất; KHÔNG tự đổi trong PR):
  1. Nhãn nhóm trên màn và trong ô chọn Thông số vẫn là "Chức năng, giao tiếp, điện / cơ", chưa nhắc bảo vệ / hiển thị. **Đề xuất:** đổi thành "Thông số bộ điều khiển" ở một PR nhỏ sau. Đổi nhãn kéo theo sửa test và câu trong ô chọn.
  2. "Dừng khẩn" (bool `emergency_stop`) đang xếp nhóm con **Động cơ**, vì báo cáo đề xuất không nêu nhóm. **Đề xuất:** giữ như vậy.
  3. Dòng nhỏ "tên nguồn: …" hiện chữ tên nguồn nguyên văn (giá trị trường, không phải câu trích dòng bảng), theo câu 1(b) "chữ nguồn ở dòng con". **Đề xuất:** giữ, vì không có nó thì không biết tên chuẩn gộp từ đâu.
- **Bị chặn:** không. Chưa làm theo brief: gom ~282 tên của bộ đọc #1318 (Khoa hoãn), bộ đọc mở rộng (B), LED.

## 1. Lệnh đo (từ worktree nhánh `bdk-web-a`)
```
node suppliers/spec-std-compare-ctl.mjs --out x.tsv     # = nghiem-thu/bdk-web-a.tsv (mỗi model một dòng)
node --test suppliers/spec-std-ctl.test.mjs web/api/test/specstd.test.mjs
cd web/test && npx playwright test spec-std-bdk.spec.mjs --trace off    # BDK_SHOT=<thư mục> thì chụp ảnh khối thứ tư
```
Script tạm (không commit) cho hai phép so thêm:
- `check2.mjs`: so tên chuẩn với tsv đề xuất (295 / 295), và so ba khối cũ main ↔ nhánh (256 / 256).
- `lines.mjs`: xuất `bdk-web-a-dong.tsv`, mỗi dòng con của khối mới một dòng: hãng, model, dòng, nhóm con, chữ hiện, id tên chuẩn, tên nguồn, trường nguồn, số NCC.

`spec-std-compare-ctl.mjs` so theo "mã" từng kiểu dòng, đọc độc lập từ `doc.fields`:
- chữ cho bool / chữ / số + đơn vị / số tổ máy + điều kiện;
- `loại=số` cho ngõ vào / ra;
- `trường=tên nguồn nguyên văn` cho bảo vệ / cảnh báo;
- `trường bool=Có` cho bool gộp vào dòng Bảo vệ.

Thêm phép đo 4: mọi tên nguồn gộp vào một tên chuẩn phải ra đúng id đó, và chữ hiện phải bắt đầu bằng tên Việt của id. Lệnh thoát mã 1 khi có thiếu / thừa / lỗi tên chuẩn.

## 2. Cách hiện
| dòng | trường | hiện |
|---|---|---|
| Bảo vệ | `protections` + 5 bool | tên chuẩn "Quá tần (ANSI 81H / 81O)", nhóm con; dòng nhỏ "tên nguồn: Overfrequency (ANSI 81H); Overfrequaency (ANSI 81O)"; bool chưa có trong danh sách → tên chuẩn không mã |
| Cảnh báo | `alarms` | như trên, dòng riêng |
| Màn hình / Ngôn ngữ | `display` / `languages` | nguyên văn, mỗi giá trị một dòng con |
| Nhật ký sự kiện | `event_log` | "150 sự kiện" |
| Ngõ vào / ra | `io` | MỘT dòng "Vào số 8 · Ra số 10 · Vào tương tự 6"; hai số khác nhau cho cùng loại → "Vào số 6 / 8" (hôm nay 0 ca) |
| Hoà tối đa | `max_sets` | mỗi số một dòng "32 tổ máy — Island power management", xếp theo số |
| Chứng nhận UL | `ul` | "Có" |

Luật chung:
- Mọi dòng con có số nhà cung cấp, như #1314.
- Trường trống không có dòng. Bool thiếu không thành "Không"; bool false chỉ hiện khi nguồn ghi false ("Chạm đất: nguồn ghi không có"), hôm nay 0 ca.
- Mục hỏng trả `null` cho cả model (không vẽ mục), như `ctlOf` cũ. Mục hỏng là: tên rỗng / không phải chuỗi, bool không phải boolean, io sai `kind` / số ≤ 0, `event_log` không phải số nguyên dương, điều kiện `max_sets` rỗng.
- Model không có trường nào của khối thì không vẽ khối.

Bool gộp vào danh sách, đo trên 256 model:
- Bool đứng riêng thành dòng chỉ khi danh sách chưa có cùng tên chuẩn.
- `prot_mains_decoupling` gộp vào ROCOF, hoặc vector shift nếu danh sách có. Nếu danh sách không có cả hai thì hiện tên chung "Bảo vệ mất lưới khi hoà (ROCOF / vector shift)", ví dụ AGC4.

## 3. Ảnh
- `bdk-web-a/bdk-bao-ve-1280-1.png`, `-1280-2.png`: máy tính, đầu khối và cuối khối.
- `bdk-web-a/bdk-bao-ve-375-1.png`, `-375-2.png`: điện thoại, đầu và cuối khối.

Ảnh dùng dữ liệu thử của Playwright (model DSE7420 giả trong fixture), không phải dữ liệu thật. Dữ liệu thật đo ở mục 1.

## 4. Tệp
- `bdk-web-a.tsv`: mỗi model một dòng. Các cột: số trường, số giá trị so được, số dòng con hiện, dòng bảo vệ + cảnh báo, các khối, thiếu / thừa, số dòng "Không", số tên nguyên văn, lỗi tên chuẩn.
- `bdk-web-a-dong.tsv`: 533 dòng con của khối mới.
