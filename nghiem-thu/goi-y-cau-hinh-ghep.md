# Gợi ý cấu hình ghép — PR 1: prep dựng cấu hình ghép (08/12/2026, PR nháp #1362, sửa sau soát)

**KẾT LUẬN**
- PR nháp #1362 (nhánh `claude/goi-y-cau-hinh-ghep`, đầu **61f2afd6** (L2b sau soát lần 2: xét cả tờ một tổ máy `u.lines`; 6 ca soát nêu nay 0 / 27 cấu hình của 6 lượt), từ main 5c1d9f12). CHƯA merge. Đã sửa theo `soat-1362.md`.
- Sửa:
  - L1 gói nhiều cỡ lấy mức đầu phát theo `cap` của cỡ (cả danh sách tờ hãng của prep);
  - L2 theo Q1(a): không dùng đầu phát có trên MỘT dòng bất kỳ của chính động cơ (cả danh mục: dòng bị loại, NCC ngoài nhóm);
    đầu phát NCC khác chào có tờ hãng chứng minh đạt, rồi tờ hãng, không có thì sang động cơ kế;
  - L3 lời dặn chỉ nối vào prompt.md khi lượt có cấu hình ghép;
  - L4 "đạt" chỉ ở điện áp HSMT nêu;
  - L6 agent bỏ sót cấu hình ghép → problem.
- Cờ `GENBID_COMPOSED` mặc định TẮT. Chưa bật khi chưa có kiểm số cực / tốc độ đầu phát (Q2, việc riêng); mô tả PR ghi rõ.
- Đo cờ tắt ↔ main:
  - check + xếp hạng 24 lượt: result + problems giống từng byte 24 / 24;
  - prep 25 lượt, mọi tệp: 23 giống từng byte (kể cả prompt.md);
  - 2 khác đúng mục "Đầu phát theo datasheet hãng" (L1, có chủ ý): IB2600592684 30 kVA, IB2600594596 300 kVA;
  - top 30 không đổi (`candidates` không sửa).
- Test 2445 / 2445 (`composed.test.mjs` 10, gồm ca hai cỡ kiểu IB2600592684).
- Đo cờ bật, prep thật 25 lượt (21 gói): 49 cấu hình ghép ở 19 lượt.
  - 0 / 49 có đầu phát trên một dòng của chính động cơ (`same-row.mjs`, cả danh mục). Bản f7f5cd95 (chỉ xét dòng của lượt) còn 7 / 49.
  - Đầu phát: 34 NCC khác chào (tờ hãng chứng minh đạt), 15 theo tờ hãng.
  - BĐK: 15 NCC chào, 8 theo tờ hãng, 26 để agent chọn.
  - IB2600592684 30 kVA: KAL184E3 / TAL-A42-C, ước 7 → 2 (trước LSA 47.2 M7 500 kVA, ước 4 → 4).
  - IB2600594596 300 kVA: HCI444D / TAL-A46-F (trước LSA 47.2 S4 410 kVA).
- Chưa đo trên cloud: agent chấm cấu hình ghép. Lệnh `chay-thu.mjs` ở mục 3 (cũng ở mục 6 `soat-1362.md`).

**CÂU CẦN QUYẾT** (đề xuất in đậm)
1. Đầu phát "NCC khác chào" (Q1a): `suppliers` của cấu hình vẫn chỉ là NCC có dòng động cơ, NCC chào đầu phát chỉ ghi ở lý do. → **giữ**; hoặc thêm NCC đầu phát vào `suppliers` (check sẽ báo dòng không ghi động cơ).
2. So khớp "có trên dòng của động cơ" bằng chữ dồn: model ngắn có thể khớp tiền tố model khác ("S5L1D-C" trong "S5L1D-C41"), loại thừa chứ không lọt. → **giữ (an toàn)**.
3. N1 / N2 của soát (ước NCC trọn bộ chưa áp trần hãng; so bậc BĐK giữa các hãng) → **làm ở PR 2**.

---

---

## 1. Thay đổi mã (#1362)
- `composeConfigs`, `composedCount`, `composedMd`, `altFit`, `restoreComposed`, `lowestCtlRows` (config-bot.mjs).
- prep: `compose` khi cờ bật và có mức đầu phát HSMT (`altMakers.need`); ghi `composed.json`; catalog.md có mục "Cấu hình ghép (code dựng, chưa NCC nào chào trọn bộ)" (JSON từng cấu hình + lý do từng bộ phận).
- Lời dặn agent `COMPOSED_PROMPT` (nối vào prompt.md CHỈ khi lượt có cấu hình ghép; `config-prompt.md` y main): đưa MỌI cấu hình ghép vào `configs`, chấm mọi yêu cầu, không sửa bộ phận; khối lượng / kích thước / độ ồn / bồn dầu "cần NCC xác nhận". Agent bỏ sót → problem (L6).
- Số đo trước sửa (bản 22671cb1: 51 cấu hình, đầu phát trên dòng của chính động cơ, mức đầu phát sai ở gói nhiều cỡ) bị thay bằng số ở đầu báo cáo; script so: `goi-y-cau-hinh-ghep/off-cmp.mjs` (prep cờ tắt), `chk-off.mjs` (check cờ tắt), `same-row.mjs` (L2), `do-ghep.mjs` (cờ bật).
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
