# Soát độc lập PR #1330 vòng 2 (`modelfacts-incomplete`, đầu 6c2f96dd), 07/12/2026

**KẾT LUẬN: ĐẠT. Không có lỗi chặn.** Không sửa nhánh, không merge.
- **S1 sửa đúng và đủ.** `candidates` (`config-bot.mjs:2366` trên nhánh): `!sx?.disp` → `!(sx?.disp && stdAll("disp").all.length)`. Rà mọi chỗ
  còn lại dùng phiếu bản chuẩn đã lọc theo `inRun`, ca "phiếu rỗng" (mọi `ids` ngoài lượt) đều ra như cờ tắt (khi X incomplete, facts của X
  cũng đã bị `modelFacts` bỏ, nên đường cũ cũng không có số):
  | Chỗ (dòng nhánh) | Phiếu rỗng ra | Cờ tắt (X bị bỏ khỏi facts) |
  |---|---|---|
  | `below` disp / cyl (2343) | `lowOf([])` = null → không loại | không có số → null |
  | `calcL` (2366, S1) | nay tính bore × stroke | tính bore × stroke |
  | `sdMax` (2380) | `{all: []}` → `dhF` rỗng → `overOf` null | `dhF` rỗng → null |
  | `sdCyl` / `cylExact` (2395) | `stdMaj` null, `cs` rỗng → `exactOff([])` false | `majOf` rỗng, `cs` rỗng → false |
  | `sdC` compr (2496) | `[]` (truthy) → bỏ `comprOff` facts; `comprOffOf([])` false | facts không có compr → `comprOff` null |
  Ngoài `candidates` không chỗ nào đọc `std` / `sx` (`grep \bsx\b`, `\bstd\b`: chỉ `prep` truyền, `checkNewConfigs` truyền qua `catalogMd`).
  `localSource` dựng qua `spec-standard.mjs` đã lọc incomplete; cổng `stdForRun` bỏ incomplete khi so dấu.
- **Diff vòng 2 so vòng 1 không lọt gì khác.** `acb685b1..6c2f96dd` = merge main fd86da63 (sạch: `git diff origin/main...nhánh` chỉ còn
  `config-bot.mjs` + `modelfacts-incomplete.test.mjs`) + commit 6c2f96dd: đúng 2 thay đổi mã (S1 1 dòng + `usableSuppliers` trả lại chính mảng
  khi không có incomplete) và 4 test mới.
- **Test:** `node --test suppliers/*.test.mjs` trên 6c2f96dd: **2.383 qua / 0 đỏ / 2 bỏ qua**.
- **Ca GIẢ trên `cn/` thật (436 NCC):** dựng bản chuẩn tại chỗ (`localSource`) khi mọi NCC đầy đủ, rồi đánh dấu `aosif` incomplete (NCC là nguồn
  dung tích DUY NHẤT trong bản chuẩn của 224 động cơ, nhiều nhất). Lấy 12 động cơ đúng dạng S1 (facts có bore + xi lanh, không có dung tích
  sau khi bỏ aosif), mỗi động cơ 1 công suất từ dòng của nó, 3 ngưỡng HSMT "Dung tích xi lanh ≥ D lít" (D = 0,9 / 1,05 / 1,3 × số của aosif);
  so trạng thái từng dòng của động cơ đó (giữ / loại `disp` / loại khác) giữa cờ 0 (`std` null) và cờ 1 (`std` = bản chuẩn có aosif):
  | Mã | dòng × ngưỡng | cờ 0 ≡ cờ 1 | cùng "loại disp" | khác |
  |---|---|---|---|---|
  | vòng 2 (6c2f96dd) | 282 | **282** | 148 | **0** |
  | vòng 1 (acb685b1, đối chứng) | 282 | 134 | 0 | **148** (cờ 0 loại `disp`, cờ 1 GIỮ: đúng lỗi S1) |
  Ví dụ khác ở vòng 1: QSL9G3, 250 kVA, ≥ 9,3 L: baifa-power#101, conductorjasa#108, cps-generators#2009, tecnogen#2002… cờ 0 loại, cờ 1 giữ.
- **Gộp với #1329:** XUNG ĐỘT 1 chỗ ở `config-bot.mjs` (đầu `candidates`), dễ gỡ; xem `soat-1329.md`. Sau gỡ + gộp main 0d94d1d6: test xanh.
- Nhắc (không chặn): `config-bot.mjs` thuộc `READERS` → sau merge `supplier-publish.yml` tự đăng lại dấu bản chuẩn.
- **Câu cần Khoa quyết: không.** Đề xuất: merge #1330 trước, rồi #1329 gỡ xung đột (giữ chú thích của #1329 + dòng `usableSuppliers`).

---

## Chi tiết

### Lệnh
- Worktree tạm 6c2f96dd: `node --test suppliers/*.test.mjs` → 2.385 test, 2.383 qua, 0 đỏ, 2 bỏ qua (415 s).
- Ca giả: script `fake.mjs` (scratchpad, không commit): nạp `suppliers/cn/*.json` của chính cây, `SE.localSource(all)`, tìm động cơ có mọi
  `ids` mục `disp` là một NCC, chọn NCC nhiều nhất (aosif: 224; kế tiếp tecnogen 82, zhengdian-zhengzhou 75, depco-power 62), đặt
  `status: "incomplete"`, `C.build` + `modelFacts` trên danh sách đó, rồi `candidates(..., { max: 2000 })` có / không `std`. Chạy cùng script
  trên cây vòng 2 và cây vòng 1.
- Merge sạch: `git diff origin/main...origin/modelfacts-incomplete --stat` = 2 tệp (config-bot.mjs 32 dòng, test 112 dòng).

### Rà phiếu rỗng (luật ở `web/spec-std.js`)
- `lowOf(all=[], min, mj=null)`: `v.length` 0 → null. `overOf([])`: null. `exactOff([])`: `cs.length > 0` sai → false. `comprOffOf([])`: false.
- `voteOf([])` → `majorityOf` / `majorityRound` rỗng → null.
- Mục có phiếu thuộc lượt nhưng giá trị không đọc được (`x` null): `stdAll("disp").all.length > 0` → không tính `calcL`; cờ tắt cũng vậy vì
  `given.some(disp)` → `calcL` null. Hai đường khớp.
- Khác biệt còn lại giữa hai đường (KHÔNG do incomplete, có từ trước, ngoài phạm vi): đường cũ mượn số của khoá X ↔ X^ (`twinFacts`) còn bản
  chuẩn thì không; bản chuẩn bỏ giá trị một nguồn internet.
