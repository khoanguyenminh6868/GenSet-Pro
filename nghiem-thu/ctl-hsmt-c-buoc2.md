# Việc C bước 2: nối nguồn bản chuẩn BĐK cho lượt bot (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN:** PR NHÁP **#1346** (nhánh `ctl-hsmt-c-buoc2`, đầu `02c56e1e`, từ main 67ef74bb) nối bản chuẩn BĐK vào `check` của lượt bot thật sau **cờ riêng `GENBID_STD_CTL`, MẶC ĐỊNH TẮT (chỉ "1" là bật)**. Cờ tắt: không tệp, không gọi mạng, `check` y main (test `check --dir` có / không tệp). Không merge.
- **Cách nối:** `answer` / `mergeFindIntoConfig` quyết MỘT lần cho gói (`ctlRunOf`) qua CÙNG cổng dấu của bản chuẩn động cơ (`stdOfRun` / stamp-gate: bot và bản chuẩn cùng phiên bản mã + cùng `updated_at` NCC, chờ "writing", đọc lại đầu dấu sau tải; nhớ riêng) → `prep` / `checkNewConfigs` ghi `ctl-std.json` vào thư mục lượt → lệnh `check --dir .` của agent, `checkDir` sau lượt, `keepFound` cùng lượt, `mergeChecked` đều đọc. Không dùng được → câu "Yêu cầu bộ điều khiển chấm như cũ (không theo bản chuẩn BĐK): <lý do>" trong ghi chú kết quả.
- **API:** `web/api/requests.js` `kind=specstd` cho `full=1` CHỈ `part=controller` (part khác 400); bot xin 15 trường `ctl-req` đọc, ~549 KB / lần (bộ đệm theo dấu). API trang không đổi.
- **Thử cổng như bot thật (CHỈ ĐỌC, allDocs + io thật qua /api/requests, 318 NCC, dấu meta:current done 20:26:30Z commit 67ef74bb):** nhánh → "máy bot và bản chuẩn khác phiên bản mã (suppliers/config-bot.mjs)" cho CẢ động cơ lẫn BĐK (đúng: PR sửa tệp trong `READERS`). Thay riêng băm mã đọc bằng băm của main (mô phỏng sau merge + đăng lại dấu): động cơ dùng được (6.296 doc); BĐK → "không tải được bản chuẩn từ web" vì API đang chạy chưa có `full` (0 / 2.477 giá trị có `raw`) → đường cũ, không chấm thiếu câu trích. Sau merge: Vercel deploy `web/` + workflow đăng lại dấu thì cổng mới mở.
- **Nội dung bot sẽ tải = bản dựng tại chỗ:** 256 / 256 doc BĐK, 2.477 / 2.477 giá trị giống hệt API đang chạy (so các khoá rút gọn); mọi giá trị có `raw`.
- **Chạy lại `check` trên MỌI kết quả Gợi ý đã lưu (configmatch tải 20:37Z, 21 gói / 24 lượt), cờ tắt ↔ bật:** **79 lá đổi ở 4 gói** (IB2600613475 45, IB2600601829 12, IB2600601812 12, IB2600612866 10): 28 chưa rõ → đạt, 2 cần xác nhận → đạt, 49 chưa rõ → cần xác nhận (đời); **0 lá hạ, 0 "không đạt" mới, 0 đổi thứ hạng**. **Giống TỪNG CỘT 79 dòng bước 1** (`ctl-hsmt-c.tsv` bảng A-la-doi: trạng thái, câu chào, câu trích, ghi chú). Tệp bot tải (15 trường) ↔ doc đủ trường: TSV giống từng byte. Lũy đẳng 23/24 (IB2600601812 không lũy đẳng ở cả main, có sẵn).
- **Top 30:** không đo — PR chỉ đổi `check` (sau agent); `candidates` / `modelFacts` / `catalogMd` không đọc bản chuẩn BĐK (cổng prep chỉ ghi tệp).
- **Test:** suppliers 2.405 qua / 0 lỗi / 2 bỏ qua; web/api 222 / 222; bot 184 / 184. Mới: `std-ctl.test.mjs` (6), ca cuối `cover-prep.test.mjs`, `requests.test.mjs` (full chỉ controller). CI trên 02c56e1e: xanh hết (web, api, server, suppliers).

## Câu cần Khoa
1. **Bật `GENBID_STD_CTL=1`?** Số: 79 lá đổi trên 24 lượt đã lưu, 0 hạ, 0 đổi hạng, y bước 1 Khoa đã xem. **Đề xuất: merge #1346 trước với cờ TẮT; bật sau khi** (a) Vercel đã deploy (API trả `raw`) và (b) workflow đăng lại dấu cho mã mới — kiểm bằng lệnh thử cổng ở mục 4 (BĐK ra "std 256" thì mở). Bật = đặt biến trên máy Windows (Install-GenBidBot / biến người dùng) và trong sandbox nếu cần.
2. Tìm NCC (mergeFind): câu "chấm như cũ" chỉ vào log, không vào ghi chú kết quả (giữ ghi chú gọn). **Đề xuất: giữ.**

## 1. Đã làm (PR #1346)
- `suppliers/std-ctl.mjs` (mới, không import config-bot): `stdCtlOn` (=== "1"), `FIELDS` = `ctl-req` `STD_FIELDS`, `QUERY` (`part=controller … full=1`), `remoteSource` (trang 1000, bộ đệm `doc-cache/specstd-ctl.json` theo `commit|at|ctl`, ném lỗi khi trả lời không có `raw`), `localSource` (spec-standard import ĐỘNG), `writeRunFile` / `readRunFile` (`ctl-std.json`, sắp theo khoá; null / rỗng → xoá tệp cũ), `noteOf`.
- `config-bot.mjs`: `stdOfRun` thêm tham số `src` (mặc định động cơ, hành vi động cơ không đổi); `ctlOfRun` / `ctlRunOf` / `writeCtlRun`; `prep` (io.ctlRun / io.ctl, `meta.ctlStd` / `meta.ctlNote`); `checkDir` đọc tệp; `keepFound` / `mergeChecked` / `checkNewConfigs` nhận `ctlStd`; `answer` ghi `ctlNote` vào ghi chú.
- `web/api/requests.js` + test; `spec-readers.test.mjs` (std-ctl.mjs ở SKIP); `cover-prep.test.mjs` (dò mã: một quyết định / gói); `suppliers/CLAUDE.md` (bẫy bước 2).
- Chưa làm: `restore-web` (lệnh tay) không truyền `ctlStd` cho `keepFound` — ghi ở CLAUDE.md.

## 2. Mọi lá đổi (`ctl-hsmt-c-buoc2.tsv`, bảng A-la-doi, 79 dòng; không có cột chữ HSMT)
Cùng 79 dòng, cùng giải thích như `ctl-hsmt-c.md` mục 2 (HGM4020T bản sao → đạt; DSE7320 / AMF25 / AMF9 không đời → cần xác nhận đời).

## 3. Bẫy
- `config-bot.mjs` thuộc `READERS`: PR nào sửa nó thì tới khi workflow đăng lại dấu, bản chuẩn động cơ lẫn BĐK đều đường cũ (bình thường, ghi chú đã nói rõ).
- API trước deploy trả mục không `raw` → `remoteSource` ném → đường cũ; vì vậy merge trước, bật cờ sau.

## 4. Lệnh tái lập (`nghiem-thu/ctl-hsmt-c-buoc2/`, script bước 1 ở `nghiem-thu/ctl-hsmt-c/`)
```
NODE_USE_ENV_PROXY=1 GENBID_INGEST_TOKEN_FILE=<tệp giả> GENBID_DOC_CACHE=<thư mục> MAIN_TREE=<worktree main> node thu-cong.mjs <repo> thu-cong.json
NODE_USE_ENV_PROXY=1 node fetchcm.mjs                                  # configmatch.json
node ctlstd.mjs <repo> thu-cong.json ctlstd.json ctlall.json            # bản bot tải (dựng tại chỗ) + so với API
node ../ctl-hsmt-c/check-all.mjs <repo> configmatch.json ctlstd.json c.tsv c.json
```
