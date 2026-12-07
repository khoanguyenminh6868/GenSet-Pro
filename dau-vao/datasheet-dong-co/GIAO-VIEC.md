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
- Không có hồ sơ hãng trong `cn/` (vd. Cummins không có NCC `engine_maker`): ghi "cần tạo hồ sơ hãng", KHÔNG tự tạo.
- Tệp tải về để ngoài git (`genbid-work\`); không commit token, không commit chữ HSMT.
