# Giao việc: cào datasheet HÃNG cho động cơ còn thiếu (Codex + Gemini phụ, Claude kiểm)

Khoa 07/12/2026: "giao codex và gemini cùng phụ cào các datasheet động cơ hiện hệ thống đang thiếu" (sau điều tra IB2600601829:
66 / 134 mục "chưa rõ" do không có tờ hãng của động cơ). Phiên cloud KHÔNG chạy được Codex / Gemini (chỉ có trên KhoaMiniPC:
bộ nhớ `codex-cli`, `argon-gemini-web`, `argon-delegate`), nên phiên điều phối trên máy Khoa khởi động hai bên theo tệp này.

## Danh sách
`danh-sach.tsv` cùng thư mục: động cơ xuất hiện trong top 30 Gợi ý (đo do-gop 07/12 trên main, 875 gói) mà bản chuẩn KHÔNG có giá
trị nào từ tờ của chính hãng (`maker`), xếp theo số lượt Gợi ý có động cơ đó. Làm từ trên xuống; 6 động cơ của IB2600601829 đứng
đầu (cờ `goi1829`).

## Phân vai
1. **Gemini (Hydrogen + Google Search, Gemini web trên Edge)** — CHỈ tìm URL. Prompt mở đầu "Hay dung Google Search (khong tra loi tu
   tri nho)", truy vấn `site:<miền hãng> <model>` (miền hãng: cột `mien_hang`), đòi tối đa 8 URL THẬT kèm câu nguyên văn chứa model;
   không có thì "khong co". Ghi vào `ket-qua-gemini.tsv`: model | URL | câu nguyên văn | loại (datasheet / brochure / trang sản phẩm).
2. **Codex (Invoke-CodexRetry.ps1, worktree sạch từ origin/main, KHÔNG commit / push / PR)** — với từng URL của Gemini và miền hãng:
   tải PDF / trang về `genbid-work\datasheet-dong-co\<model>\`, mở xem model có đúng trong tờ không, chạy
   `node suppliers/maker-datasheets.mjs <id NCC hãng> <pdf>` rồi xem `datasheets/<id>.json` (bẫy tiêu đề sai: suppliers/CLAUDE.md
   mục Datasheet hãng). Ghi `PROGRESS.txt` dạng `[ ] model` / `[x] model — tệp, số trang, tiêu đề tờ` và `ket-qua-codex.tsv`.
   Mạng của sandbox Codex: cần `-c windows.sandbox=unelevated` (đã có trong script); nếu Codex không ra mạng được thì chỉ làm bước
   đọc PDF Claude / Khoa tải về.
3. **Claude (phiên điều phối / phiên con)** — kiểm TỪNG tờ trước khi đưa vào `cn/`: tờ của chính hãng (hoặc đơn vị cấp phép, tier A/B),
   đúng mã (không gộp mã gần giống: N45SM3 ≠ NEF45SM3, 4M10G4D0/S ≠ 4M10G4D0 khi tờ không nói), câu trích nguyên văn, rồi
   `merge-specs` → `verify.mjs` 0 lỗi → `spec-diff` + đo top 30 → PR nháp.

## Luật (PHIEN-CON.md, suppliers/CLAUDE.md; nhắc lại cho Codex / Gemini)
- Chỉ nguồn của HÃNG động cơ hoặc đơn vị được cấp phép. Trang bên bán: không dùng (trừ khi Khoa duyệt riêng, ghi tier C).
- Không đăng nhập, không CAPTCHA, không điền form, không đổi User-Agent. 401 / 403 / 429 → dừng nguồn đó, ghi lại (đã biết:
  cummins.com, perkins.com trả 403 → không lách; mart.cummins.com đọc được). Deep Sea manual 403 → Khoa tải tay.
- Không bịa, không suy ra, không quy đổi. Model không có trong tờ → "không có", không lấy tờ model gần giống.
- Không có hồ sơ hãng trong `cn/` (vd. Cummins không có NCC `engine_maker`): Khoa 08/12 CHO tạo hồ sơ hãng (`engine_maker` / `controller_maker` / `alternator_maker`) để nạp tờ hãng — PR RIÊNG, sau PR nạp hãng đã có hồ sơ.
- Tệp tải về để ngoài git (`genbid-work\`); không commit token, không commit chữ HSMT.

## Cập nhật 07/12 (điều phối đổi phạm vi): TOÀN BỘ danh mục, xếp theo số NCC
Ba danh sách cùng thư mục, mỗi tệp = mọi model trong `suppliers/cn/` (bản chuẩn `standardOf`) mà KHÔNG giá trị nào có cờ `maker`
(tờ của chính hãng): `danh-sach.tsv` (động cơ), `danh-sach-bdk.tsv`, `danh-sach-dau-phat.tsv`. Cột: thu_tu | model | khoa | hang |
mien_hang (`id website` của hồ sơ hãng cùng vai trò trong cn/, khớp CHÍNH XÁC tên / id; không có = "cần tạo hồ sơ hãng"; hãng trống =
"(chưa rõ hãng)") | so_ncc | so_dong_bang | id_ncc_ghi_model. Xếp theo so_ncc giảm dần, rồi so_dong_bang. Không còn cột top 30 / gói
1829 (không chạy do-gop). Khoá đã gộp hoa thường / khoảng trắng / gạch (`CAT.keyOf`), KHÔNG gộp mã gần giống. Bỏ các dòng
"BRAND:" (NCC chỉ ghi hãng, không ghi model). Tái lập: `node dau-vao/datasheet-dong-co/ds-thieu-toan-bo.mjs <repo> <dong-co.tsv> <bdk.tsv> <dau-phat.tsv>` (chạy trong cây origin/main).
Tổng: động cơ 6296 model / 514 có tờ hãng / 5782 thiếu / 1305 thiếu mà hãng chưa có hồ sơ; BĐK 246 / 82 / 164 / 20; đầu phát 3049 / 241 / 2808 / 16.
Lưu ý: "chưa rõ hãng" còn nhiều (động cơ 1404, đầu phát 2378 dòng): hãng chưa gán nên chưa biết miền tìm; xử lý sau, đừng đoán.

### BĐK và đầu phát: cách đọc tờ cho Codex
- BĐK: tờ hãng = NCC `controller_maker` (smartgen, deep-sea-electronics, comap, deif, datakom, sices, woodward…). Tải tờ, rồi
  `node suppliers/maker-datasheets.mjs <id NCC hãng> <pdf>` → `datasheets/<id>.json` (bộ đọc: `controllerSheet` của maker-datasheets.mjs; bẫy tiêu đề sai DEIF / Woodward: suppliers/CLAUDE.md mục Datasheet hãng); đọc dòng nguồn sang bản chuẩn bằng `controllerSheetFacts` (config-bot.mjs). Test: `node --test suppliers/ctl-sheet-facts.test.mjs suppliers/controllers-features.test.mjs suppliers/bdk-bo-doc-*.test.mjs`.
- Đầu phát: tờ hãng = NCC `alternator_maker` (stamford-avk-china, leroy-somer-fuzhou, mecc-alte, marathon-generators…); cùng lệnh `maker-datasheets.mjs <id> <pdf>`; `makerAltsOf` chỉ đọc tờ 1001–1999 của hãng trong `MAKER_ALT_MAKE` (leroy-somer-fuzhou, stamford-avk-china, mecc-alte). Test: `node --test suppliers/dau-phat-hang.test.mjs suppliers/to-hang-ecd.test.mjs`.
- Sau khi thêm tờ: `merge-specs.mjs <id>` → `node suppliers/verify.mjs` 0 lỗi → test trên. Luật nguồn / không bịa như phần trên.
