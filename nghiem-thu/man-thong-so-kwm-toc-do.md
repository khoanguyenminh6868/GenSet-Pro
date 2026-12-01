# Bước 5 nhóm 4: màn Thông số đọc công suất động cơ và tốc độ quay từ bản chuẩn

## Tóm tắt (01/12/2026 UTC)
- PR NHÁP #1304, nhánh `man-thong-so-kwm-toc-do`, đầu 5ecb6922, gốc `origin/main` 6d17a4fa. Không merge. Không đụng `catalog.js`,
  `config-bot.mjs`, `std-engine.mjs`, `stamp-gate.mjs`, `spec-standard.mjs`.
- **Tốc độ quay: XONG, đã nối vào màn.** So MỌI model (1.583): khớp 1.224, gộp cách viết 169, bằng phiếu 137, số đầu khác 17,
  chỉ đường cũ 36, chỉ bản chuẩn 0, **mất 0, thêm 0**. Đường cũ giữ làm dự phòng như ba nhóm trước.
- **Công suất động cơ: DỪNG, KHÔNG nối vào màn** (brief: bản chuẩn thiếu dữ liệu thì dừng, không sửa bộ dựng). So 1.523 model:
  khớp 1.131, gộp cách viết 210, **mất số ở 114 model**, chỉ đường cũ 68, thêm 0. Số mất (179) do `spec-standard.mjs` không ghi:
  (a) HP của ô "kW/Hp" 163 số / 98 model (ô "1380/1849": bản chuẩn giữ 1380 kWm, không có 1849 HP; `power_hp` chỉ có 22 model);
  (b) 8 số thứ hai của "11/1500 13/1800" (8 model; cả ô bị bỏ ở nhiều model khác) và 8 HP của "kw/hp/rpm" "30.1/40/1500"
  (8 model). Số trong ô khoảng ("618-680", 68 model chỉ đường cũ) bản chuẩn lưu dạng chuỗi nên không hiện.
- Cần Khoa quyết: (1) cho sửa `spec-standard.mjs` ghi HP của ô kW/Hp và số thứ hai theo tốc độ vào `power_hp` / `power_kwm` (đề
  xuất: có; HP chỉ ghi số nguồn ghi, không quy đổi), rồi chuyển công suất ở PR sau; (2) hai tốc độ trong một ô ("3000,3600",
  36 model chỉ có chữ đó) hiện thế nào: hôm nay giữ đường cũ cho model đó (đề xuất giữ).
- Kiểm: `node --test` web + 5 tệp suppliers liên quan 314 / 314; Playwright `spec-std` + `spec-std-loi` (`--trace off`) 38 / 38;
  CI: xem tệp trạng thái. Chưa thử với Supabase thật (bản chuẩn đã so bằng dựng lại từ `suppliers/cn`, như ba nhóm trước).
- Quy tắc vi phạm cần nói thẳng: một lần sửa `web/spec-std.js` bằng heredoc Python (trái "sửa mã bằng Edit / Write"); đã đọc
  lại toàn bộ `git diff` của tệp, sạch, 0 ký tự lạ; mọi sửa sau đó dùng Edit.
- Danh sách đủ: `man-thong-so-kwm-toc-do-toc-do.tsv` (1.583 dòng), `man-thong-so-kwm-toc-do-cong-suat.tsv` (1.523 dòng).

## 1. Tốc độ quay (đã chuyển)
- `GROUPS.speed` = `{ part: engine, fields: [speed], has: speed, catKey: speed, ids: true }`; `speedOf` = `numsOf` trên số 300–6000.
  Mục thiếu đơn vị (`missing: unit`, 347 mục: "1500" trơ) vẫn tính vì trường chỉ có rpm; cùng số thì gộp, số NCC = hợp `ids`.
  Nhãn "1500 rpm". Bằng phiếu hiện cả ("1500 rpm / 1800 rpm"), không có giá trị một nguồn (bản chuẩn hiện tại 0).
- Bộ đọc đối chiếu `oldSpeedNum` (độc lập với bản chuẩn): ô chỉ một số 300–6000 (+ rpm / r/min / 转); ô hai tốc độ / khoảng → không đọc.
- 137 bằng phiếu: model mà hai tốc độ (1500 và 1800) cùng số NCC nhiều nhất (vd NTA855-G1 57 NCC): màn hiện cả hai thay vì một.
- 17 "số đầu khác" (đầu cũ = giá trị nhiều DÒNG nguồn nhất, đầu mới = nhiều NCC nhất): 1106A-70TAG3, 404D-22G, 1506A-E88TAG2/3,
  YND485D, YD385D, YD480D, YD380D, CA6DN1J-45D, CR13TE7W S550, CR16TE1W S550, NEF45TM3 S500, CR13TE6W S550, CURSOR13TE3A S551,
  NEF45TM2A S500, CURSOR13TE2A S551, 192F; đều là hai tốc độ (1500 / 1800) mà số dòng và số NCC xếp ngược nhau, 192F "3000 3600" ↔ 3000.
  Số vẫn hiện đủ cả hai; chỉ thứ tự "đầu" khác.
- 36 chỉ đường cũ: chữ "1500/1800", "3000 3600", "1500 RPM (50Hz) / 1800 RPM (60Hz)" (YC4D60-D21 40 NCC, WP4D66E200 18 NCC, 4Z2.3-G12 11 NCC…):
  bản chuẩn lưu chuỗi "3000,3600" (spec-norm không tách), màn giữ chữ cũ cho model đó. Khi một model có số + chuỗi, chuỗi không hiện (45 mục / 45 model).

## 2. Công suất động cơ (không chuyển)
- Đã làm sẵn, KHÔNG nối vào `GROUPS`: `powerOf` / `powerEntries` (`web/spec-std.js`), `GROUP_DEF.power` + `oldPowerNums` (so khớp).
  Thiết kế để hiện: mỗi số một giá trị (kWm / HP / "nguồn không ghi đơn vị") kèm điều kiện (liên tục / dự phòng, rpm) và NCC từng điều kiện; HP chỉ số nguồn ghi.
  Chạy đo: `node suppliers/spec-std-compare.mjs --group power`.
- Lý do dừng: xem tóm tắt; thêm: ô hai số không rõ loại ("185.8kW / 204.2kW", 51 mục) hiện được như "một giá trị hai số", ô quá hai số (3M78) bỏ.
- Đường tiếp: Khoa duyệt sửa `spec-standard.mjs` (`valueOf` / `moveEnginePower`: ghi HP của ô "kW/Hp" vào `power_hp`, cả hai cặp của "a/1500 b/1800"), dựng lại bản chuẩn, chạy lại so khớp (phải còn 0 mất), rồi thêm `power` vào `GROUPS` (`has: power_kwm`: 7 model chỉ có `power_hp` sẽ giữ đường cũ, hoặc mở rộng `has` ở API).
