# Gợi ý cấu hình ghép — PR 1: prep dựng cấu hình ghép (08/12/2026, PR nháp #1362)

**KẾT LUẬN**
- PR nháp #1362 (nhánh `claude/goi-y-cau-hinh-ghep`, đầu 22671cb1, từ main 5c1d9f12). CHƯA merge.
- Đã làm bước 1 của thứ tự mới (điều phối 08/12): prep dựng cấu hình ghép, agent chính chấm chúng.
  - Cờ `GENBID_COMPOSED` mặc định TẮT: lượt bot y main tới khi có PR 2.
  - Lý do để tắt: chưa có PR 2 thì cấu hình ghép đứng ngoài 8 và chưa có trần / phá hoà.
- Cách dựng (mỗi cấu hình một động cơ):
  - động cơ: có dòng NCC qua MỌI luật của `candidates` (dải công suất, tần số, nhiên liệu…), trần mỗi hãng như rankConfigs;
  - đầu phát: NCC chào khi tờ hãng chứng minh đạt kVA, không thì `makerAlts`;
  - BĐK: thấp nhất đủ MỌI chức năng truyền thông HSMT nêu, NCC cùng động cơ chào trước rồi tờ hãng;
  - số ghép động theo câu 7.
- Đo:
  - test 2441 / 2441;
  - top 30 (995 lượt) gốc ↔ nhánh giống TỪNG BYTE;
  - check + xếp hạng 24 lượt đã lưu (cờ tắt): y main, thứ hạng giữ 24 / 24.
- prep thật, cờ bật, 25 lượt (21 gói, NCC cục bộ):
  - 51 cấu hình ghép ở 19 lượt; 16 lượt ước ≥ 8 cấu hình NCC trọn bộ → 2 ghép;
  - IB2600601829: 15 kVA → 7, 80 kVA → 8; IB2600592684 30 kVA → 4;
  - 6 lượt 0 ghép (không đầu phát tờ hãng hợp cỡ / không cỡ máy);
  - prep chậm thêm TB 8,4 s (17 lượt so được).
- Chưa đo được trên cloud: agent chấm cấu hình ghép (thời gian lượt, độ đúng). Điều phối chạy `chay-thu.mjs` (lệnh mục 3).

**CÂU CẦN QUYẾT** (đề xuất in đậm)
1. Thứ tự động cơ ghép: đặc tả 3b.1 xếp theo số yêu cầu bản chuẩn đạt; PR 1 xếp theo thứ tự dòng `candidates` (điểm). → **giữ thứ tự candidates ở PR 1**, làm xếp theo bản chuẩn ở PR 2 khi gộp danh sách.
2. Kiểm "tốc độ tờ đầu phát = tốc độ động cơ" (3b.2): định mức tờ hãng chưa mang tốc độ → **chưa làm, ghi lại**; hoặc thêm đọc tốc độ vào `ratings.mjs` (việc riêng, đo trên mọi tờ).
3. Nhiều lượt "không BĐK" (HSMT không nêu chức năng truyền thông, hoặc không bộ nào đủ): → **để agent chọn BĐK (chỉ trường controller)** như PR 1; hoặc dựng bằng bộ NCC chào trên dòng.

---

## 1. Thay đổi mã (#1362)
- `composeConfigs`, `composedCount`, `composedMd`, `altFit`, `restoreComposed`, `lowestCtlRows` (config-bot.mjs).
- prep: `compose` khi cờ bật và có mức đầu phát HSMT (`altMakers.need`); ghi `composed.json`; catalog.md có mục "Cấu hình ghép (code dựng, chưa NCC nào chào trọn bộ)" (JSON từng cấu hình + lý do từng bộ phận).
- `config-prompt.md` bước 2: đưa MỌI cấu hình ghép vào `configs`, chấm mọi yêu cầu, không sửa bộ phận; khối lượng / kích thước / độ ồn / bồn dầu "cần NCC xác nhận".
- `check({ composed })` từ `checkDir`: đặt lại bộ phận + NCC, bỏ cấu hình ghép agent tự tạo, không bản sao BĐK / makerAltFix / cắt 8 cho cấu hình ghép. Bước 1 cũ (agent nhỏ chấm mục mở) đã bỏ theo Khoa, không có PR / nhánh trên GitHub.

## 2. Số đo
- Top 30: `do-gop.mjs` gốc 5c1d9f12 ↔ nhánh aecf2d7e (chỉ khác commit xuất hàm sau đó), bidhist 875 gói tải 03:07Z, 995 lượt: `cmp` giống từng byte.
- check-all (`goi-y-cau-hinh-ghep/check-all.mjs`, hsmtText = câu trích, readWeb null): 24 lượt, hạng giữ 24; so từng check trực tiếp 0 khác (script đếm gộp mục trùng tên báo 9 "lá đổi" ở IB2600581294 là nhiễu của cách đếm). Lũy đẳng lệch IB2600601812 (lá "Hãng bộ điều khiển" bản sao #8) có sẵn trên main.
- Cấu hình ghép từng lượt: `goi-y-cau-hinh-ghep.tsv` (script `goi-y-cau-hinh-ghep/do-ghep.mjs`: prep thật, NCC `suppliers/cn`, analysis / HSMT qua proxy, cờ BẬT).
  - Đầu phát: 24 / 51 là đầu phát NCC chào mà tờ hãng chứng minh đạt, 27 / 51 theo tờ hãng (IB2600601829 15 / 15).
  - BĐK: 15 NCC chào, 8 theo tờ hãng, 28 cấu hình (13 lượt) không BĐK: HSMT không nêu chức năng truyền thông code chấm được, hoặc không bộ nào đủ.

## 3. Lệnh cho điều phối (máy Khoa, TỐN AGENT, không đăng web)
```
git worktree add ..\wt-ghep origin/claude/goi-y-cau-hinh-ghep
node "<dieu-phoi>\nghiem-thu\goi-y-cau-hinh-ghep\chay-thu.mjs" ..\wt-ghep %TEMP%\ghep IB2600601829:2 IB2600603983 IB2600613475
```
- Mỗi gói hai lượt: A cờ tắt (y main), B cờ bật. `tom-tat.json` ghi giây prep / agent / check, số cấu hình agent / ghép, điểm `scoreOf`, câu trích chưa khớp của cấu hình ghép. `--chi-bat` để chỉ chạy B.
- Xem: agent có đưa đủ cấu hình ghép vào và chấm đủ không (số check / cấu hình ghép ≈ cấu hình thường), thời gian agent B − A.
