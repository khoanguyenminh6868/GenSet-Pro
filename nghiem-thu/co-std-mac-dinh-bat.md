# Cờ GENBID_STD_ENGINE mặc định BẬT (PR #1329) — đo top 30 tắt (=0) ↔ bật (không đặt)

- Phiên con, 07/12/2026. Khoa duyệt 07/12: cờ Gợi ý cấu hình đọc bản chuẩn động cơ mặc định BẬT trong mã; tắt khẩn cấp = `GENBID_STD_ENGINE=0`.
- **KẾT LUẬN: MERGE ĐƯỢC về số đo và cổng.** Top 30 đổi ở **61 / 995** lượt: **121 ra / 118 vào, 0 đổi điểm**; `all` 140 lượt, 974 ra / 55 vào.
  **Chưa giải thích: 0.** 239 / 239 dòng top 30 đổi trùng từng dòng với lần đo cờ 03/12 (`do-co-std-engine.md`, đã giải thích hết) và chạy lại
  `candidates` hai đường cho ra đúng cơ chế cũ: C7 34 ra, D1 46 ra, D5 21 ra, N1 10 ra, C6 2 vào, N2 7 vào (trực tiếp); hệ quả 10 ra / 109 vào.
- `all`: thêm đúng 1 dòng ra so với 03/12 (973 → 974): xinhengxin-fujian 192F ở IB2300371415#0, KHÔNG thuộc top 30 (mục B).
- **Cổng bản chuẩn KHÔNG còn rơi về đường cũ vì NCC incomplete** (PR #1323): thử y như bot (allDocs supplier → stdRunOf, io thật qua
  `/api/requests`), web có 318 NCC gồm 4 incomplete (hichai-power, kubota, starlight-power, yingtai-group) → main 0f4da3f5: cổng `ok`, bản
  chuẩn 6.296 động cơ, 10 s. Mã PR (thay riêng bước băm mã đọc bằng `readers` của dấu đang đăng): cổng `ok`, 6.296 động cơ (mục C).
- Lưu ý (không chặn): PR sửa chú thích `suppliers/config-bot.mjs` (nằm trong `READERS` của dấu). Sau merge, workflow Supplier publish tự
  đăng lại (2–5 phút); trong lúc đó cổng của bot thấy "khác phiên bản mã" / "writing" → đường cũ / chờ, như mọi PR sửa `config-bot.mjs`.
- **Sau merge**: bot máy Windows cần **`update-bot` + restart**; bot sandbox Vercel nhận ở **lần khởi động sau** (không cần đặt biến Vercel).
- PR NHÁP **#1329** (nhánh `co-std-mac-dinh-bat`, đầu 5c8262b9 = main 9210f6b1 + PR), CI xanh. KHÔNG merge.
- Câu cần Khoa quyết: **không có** (Q2 "chấp nhận N1" của báo cáo 03/12 — nếu Khoa chưa trả lời — vẫn là phần của top 30 đổi ở đây; đề xuất
  như cũ: chấp nhận).
- TSV: `co-std-mac-dinh-bat.tsv` (239 dòng top 30: lượt, loại, khoá dòng, hạng gốc, điểm gốc, hạng PR, điểm PR, cơ chế, phân loại, lý do).
  "Gốc" = cờ tắt (`GENBID_STD_ENGINE=0`), "PR" = cờ bật (biến không đặt).

## A. Thay đổi mã (PR #1329)
- `std-engine.mjs` `stdEngineOn`: `String(env.GENBID_STD_ENGINE ?? "").trim() !== "0"`. Không đặt / "" / "1" / "true" = bật; "0", " 0 " = tắt.
- `do-gop.mjs`: bật / tắt theo `stdEngineOn` của CHÍNH cây code đo (cây cũ giữ luật "chỉ 1 là bật" của nó); cây không có `std-engine.mjs`
  → đường cũ (test `do-gop-resume` dùng cây giả không có tệp này: trước sửa thì 7 test đỏ). Đo đường cũ: `GENBID_STD_ENGINE=0`.
- `bot/sandbox/start-bot.sh`: bỏ `export GENBID_STD_ENGINE="${GENBID_STD_ENGINE:-0}"`; chỉ `export` khi biến có giá trị (Vercel đặt).
  `web/api/_sandbox.js botEnv` không đổi logic (truyền biến khi Vercel có, kể cả "0").
- Chú thích / tài liệu: `std-engine.mjs`, `config-bot.mjs`, `stamp-gate.mjs`, `_sandbox.js`, `bot/sandbox/README.md`, `suppliers/CLAUDE.md`.
- Test: `std-engine.test.mjs`, `cover-prep.test.mjs` (ca đường cũ đặt "0" tường minh; ca BẬT dùng "không đặt"), `std-truoc-bat.test.mjs`
  (khoá đường cũ với "0"), `web/api/test/wake.test.mjs`. Toàn bộ `node --test suppliers/*.test.mjs` (2.348), `web/api/test` (221),
  `bot/test` (183) qua; CI #1329 xanh.
- Không sửa `bot/claude/memory` (bộ nhớ đồng bộ bằng Backup trên máy Windows): dòng "mặc định tắt" ở `chuan-hoa-datasheet.md` là lịch sử quyết định.

## B. Đo
- Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <repo> suppliers/cn <out> --bidhist <tệp>`; tắt: `GENBID_STD_ENGINE=0`, bật: biến
  không đặt ("bản chuẩn dựng tại chỗ: 6296 động cơ"). Chung một bidhist tải 07/12 12:54:29Z (1.623 doc), 436 NCC, 0 lượt lỗi.
- Lượt 1 trên 47105dc7 (main 0f4da3f5 + PR): 877 gói, 996 lượt; tắt 3.277 s, bật 893 s.
- Main đi thêm 7 PR trong lúc đo (#1319, #1322, #1326, #1327, #1328, #1331, #1334; đụng `catalog.js`, `spec-standard.mjs`) → gộp main,
  ĐO LẠI cả hai trên **5c8262b9**: 875 gói, 995 lượt (bớt IB2300356827#0 vì #1331 đổi luật tên gói máy phát; lượt đó không đổi giữa hai
  chế độ); tắt 3.254 s, bật 800 s. **Top 30 và `all` giống hệt lượt 1 từng dòng.** Số trong báo cáo là của 5c8262b9.
- So với lần đo 03/12 (077717e5): top 30 239 / 239 dòng trùng (lượt, loại, khoá). `all` 1.028 dòng trùng + 1 dòng mới:
  xinhengxin-fujian 192F (bảng n104) ở IB2300371415#0 (hạng 70 khi tắt). Bật: loại `compr` "tỉ số nén 19.5 (bản chuẩn), HSMT ghi 15.7:1".
  Ô nguồn n102 «| Engine Model | 170FE | 178FE | 186FA | 188FA | 192F» + «| Compression Ratio | 20 | 20 | 19.5 | 19.5 | 19.5», cột 5 =
  192F → cơ chế **N1** (tỉ số nén chỉ có ở bảng cột của MỘT NCC). Mới vì dòng 192F của bảng n104 («| Frequency (Hz) | 50 | 60 | 50 | 60»)
  chỉ có từ #1320 (K2 cặp tần số, merge sau 03/12) — dòng mới ở cả hai đường, bật thì N1 loại.
- `dropped` đổi ở 140 lượt (cùng lượt `all` đổi); `rowflag` 0.

## C. Từng cơ chế (top 30; chi tiết từng ô nguồn ở `do-co-std-engine.md` mục B, không lặp lại)
| Cơ chế | Phân loại | top 30 trực tiếp | ví dụ lý do (chạy lại candidates, bật) |
|---|---|---:|---|
| C7 jlmech-wuhan dung tích không đơn vị | a, K3 | 34 ra | "dung tích 8.82 L < 11.051 L HSMT yêu cầu (bản chuẩn)" |
| D1 bảng nhãn / cột nhiều model | a, K3 | 46 ra | "dung tích 1.532 L < 1.6 L HSMT yêu cầu (bản chuẩn)" |
| D5 powerpack tờ dọc | a, Khoa 01/12 | 21 ra | "dung tích 8.7 L < 11 L HSMT yêu cầu (bản chuẩn)" |
| N1 tỉ số nén bảng cột một NCC | a (Q2 03/12) | 10 ra | "tỉ số nén 13.9 (bản chuẩn), HSMT ghi 13.5:1" |
| C6 F4L912 / F3L912 số nguồn thắng số tính | a, K3 | 2 vào | tắt: "dung tích 3.77 L < 3.8 L HSMT yêu cầu" |
| N2 bản chuẩn thêm nguồn tỉ số nén khác số | b, luật "mâu thuẫn giữ" | 7 vào | tắt: "tỉ số nén 17.3:1, HSMT ghi 16:1" |
| Hệ quả (dòng khác lấp / bị đẩy) | — | 109 vào / 10 ra | dòng có ở `all` cả hai bên |

## D. Cổng của bot thật
- Script ngoài repo: `allDocs("supplier")` (318 NCC, 4 incomplete) → `stdRunOf` với io thật (proxy cloud gắn token, chỉ ĐỌC).
- main 0f4da3f5, `GENBID_STD_ENGINE=1` (luật cũ trên main): dùng bản chuẩn, 6.296 động cơ, không ghi chú (10 s). Lần đo 03/12 cùng cách:
  "4 nhà cung cấp chưa vào bản chuẩn …" → đường cũ mọi lượt. #1323 đã sửa.
- Mã PR, biến không đặt: `stdEngineOn` = true; cổng báo "máy bot và bản chuẩn khác phiên bản mã (suppliers/config-bot.mjs)" — đúng vì
  PR đổi chú thích tệp này và dấu đang đăng là của main. Cùng mã PR, chỉ thay bước băm mã đọc bằng `readers` của dấu (dấu `done`, commit
  9210f6b1): cổng `ok`, 6.296 động cơ → sau khi workflow đăng lại, cổng dùng bản chuẩn.

## E. Chưa làm / ghi chú
- Không chạy bot thật trên máy Windows / sandbox. Không đo `check`, `comprChecks`, `makerSheetChecks` (chưa đọc bản chuẩn).
- Phiên này sửa vài tệp bằng script Python ngay đầu phiên (trái `PHIEN-CON.md` "Edit / Write, không heredoc"); nội dung đã soát lại bằng
  diff, phần sau dùng Edit.
