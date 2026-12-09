# Bàn giao s1l2-r1 (09/12/2026 08:50 UTC) — phiên quá 45 % context, cần phiên mới

## Đầu commit
- PR #1387 NHÁP, nhánh `fix/s1l2-r1-pha`, đầu **13251ec4** (mã = 83ade7c9 + chú thích Khoa chốt L2b; đã gộp origin/main d7037514). CI suppliers / server xanh. Không merge.
- Mọi sửa đã commit + push; không còn tác vụ nền.

## Việc đã làm (xong hết, kể cả phần soát lần 3)
1. Nạp lại tờ stamford-avk-china 1085 (S1L2-R1 Wdg 05/705 — cả tờ là bản MỘT pha).
2. `suppliers/config-bot.mjs`: `sourcePhases` / `sheetPhaseOf` (số pha nguồn tự ghi mọi cách viết; chữ tự do chỉ ở tờ hãng có định mức), `SOURCE_PHASE_SKIP`
   (gfe-power 1038), fact đầu phát (tờ hãng, dòng NCC `rowPhaseOf`, tờ tổ máy u.lines) + `altSheetAttrs` / `lsSheetAttrs` mang `phase`; `phaseFits`
   (1 pha chỉ cho tổ máy 1 pha; 3 pha không cho tổ máy 1 pha; chưa rõ: bỏ 1 pha, giữ 3 pha); áp ở candidates / check / catalogMd.
3. Soát lần 1 L1 (fdk "| Phase | Three"), lần 2 L2 (himoinsa ô "Single/Three phase", "03/04", "• Number of phase power", ô ghi cả hai → null).
4. Khoa chốt 09/12 nguồn ghi cả hai số pha: đặc tính khung cho mọi tổ máy; công suất theo cột (`altColumns({phase})`, `comboChecks` nhận phase).
5. Soát lần 3 — **ĐÃ LÀM**: L1 `altNeedOf().phase` → `contKva` cột 1 ph. ở gói 1 pha; L2a THD / vreg nguồn ghi cả hai số pha (`sourceBothPhases`,
   `configPhaseOf`) → phase 3, cả đề mục không ghi pha (1004 / 1010 / 1018, kwise 1002) và lsSheetAttrs; L2b vreg phần "Dedicated single-phase"
   (1015–1017) BỎ (Khoa chốt: không dùng cho cả tổ máy 1 pha); N1 câu giải thích bảng hạng 1 ghi điểm cũ → mới cả dòng cũ lẫn mới.
6. Test `suppliers/to-dau-phat-so-pha.test.mjs` 9 ca. Luật / bẫy ở `suppliers/CLAUDE.md` mục "Tờ đầu phát theo số pha".

## Số đo cuối (đã ghi `nghiem-thu/s1l2-r1.md` lần 4 + .tsv)
- verify 0 lỗi; test suppliers 2.543 (2.541 qua, 0 lỗi), web 248/248.
- Top 30 main d7037514 ↔ 83ade7c9: 181 lượt, 1.848 dòng giảm / 0 tăng, 91 hạng 1 (cả 91 gói HSMT 1 pha) — y hệt lần 3 (L1 không ở candidates).
- spec-diff (lần 1, catalog.js không đổi): 0 bản ghi đổi. Bản chuẩn: 1 doc S1L2R1 chỉ thêm ids.

## Việc còn lại
- Chờ soát lại #1387 lần 4. Nếu soát ra lỗi, phiên mới sửa. Còn mở (không chặn, chưa giao): N3 lần 2 (tờ Stamford / Wintpower ra 3 nhờ chữ
  "rectifier" / "MX341 … rms"), kwise eff "50Hz400V", `check` lấy số pha HSMT cả bài (gói nhiều cỡ), "AVR Power" ô tiêu đề tờ Stamford 2024.

## Lệnh đo (cloud)
- `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out.json> --save-bidhist <bh>` (main) rồi `--bidhist <bh>` (nhánh);
  bidhist lưu NGOÀI repo. Mỗi lượt do-gop một lệnh nền riêng (chạy `&` chung từng làm lượt nhánh không chạy).
- So: top / topScore từng lượt, điểm mọi dòng từ `all`; số pha lượt = `hintsOf(text, "", sizing).phase` như do-gop. Bỏ chữ HSMT khỏi tsv trước commit.
- `node suppliers/verify.mjs`; `node --test suppliers/*.test.mjs`; `node --test web/test/*.test.mjs`; `node suppliers/spec-diff.mjs git:<main> . --out … --md … --gate`.

## Bẫy
- Chữ tự do "1-phase" / "3-phase" là loại sự cố ngắn mạch / bảo vệ BĐK; "| Sensing | single-phase"; câu mẫu gfe "All single-phase generator sets …";
  chữ thanh bên trang NCC (hosem 111); THD "between phases" có ở cả phần một pha Leroy-Somer; 1004 chỉ "ghi cả hai" ở định mức.
- send_message từ phiên cloud này về điều phối bị chặn quyền: báo qua `trang-thai/s1l2-r1.md`.
- Chỉ sửa tệp bằng Edit / Write (phiên này hai lần lỡ dùng heredoc / sed).
