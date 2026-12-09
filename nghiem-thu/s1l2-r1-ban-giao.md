# s1l2-r1 — tệp bàn giao (09/12/2026 ~08:20 UTC)

## Trạng thái
- PR #1387 NHÁP (khoanguyenminh6868/GenSet-Pro), nhánh `fix/s1l2-r1-pha`, đầu 13251ec4 (= mã 83ade7c9 + chú thích; gộp origin/main d7037514). Không merge.
- Đã theo dõi PR (subscribe_pr_activity). CI 83ade7c9: server xanh, suppliers đang chạy. 13251ec4 chỉ sửa chú thích.
- Báo điều phối (session_011tAj4PjqoKhorAt48WnvbA) bằng send_message BỊ CHẶN quyền (2 lần) → chỉ báo qua `trang-thai/s1l2-r1.md` nhánh dieu-phoi.

## Đã làm (theo thứ tự)
1. Nạp lại tờ stamford-avk-china 1085 (S1L2-R1 Wdg 05/705, cả tờ là bản MỘT pha).
2. config-bot: `sourcePhases` / `sheetPhaseOf` (số pha nguồn tự ghi, mọi cách viết; chữ tự do chỉ ở tờ hãng có định mức), `SOURCE_PHASE_SKIP`
   (gfe-power 1038), fact đầu phát (tờ hãng, dòng NCC `rowPhaseOf`, tờ tổ máy u.lines) + `altSheetAttrs` / `lsSheetAttrs` mang `phase`;
   `phaseFits` (1 pha chỉ cho tổ máy 1 pha; 3 pha không cho tổ máy 1 pha; chưa rõ: bỏ 1 pha, giữ 3 pha). Áp ở candidates / check / catalogMd.
3. Soát L1 (fdk "| Phase | Three"), L2 (himoinsa ô "Single/Three phase", "03/04", "• Number of phase power", ô ghi cả hai → null).
4. Khoa chốt 09/12 nguồn ghi cả hai số pha: đặc tính khung mọi tổ máy; công suất theo cột (`altColumns({phase})`, `comboChecks` nhận phase;
   `altNeedOf().phase` → `contKva` cột 1 ph. ở gói 1 pha — L1 soát lần 3); THD / vreg (`SECTION_PHASE_KEYS`, `configPhaseOf`,
   `sourceBothPhases`) → phase 3, kể cả đề mục không ghi pha (1004/1010/1018, kwise 1002); phần "Dedicated single-phase" (1015–1017) → "drop"
   (Khoa chốt L2b: không dùng cho cả tổ máy 1 pha).
5. Test `suppliers/to-dau-phat-so-pha.test.mjs` 9 ca xanh. Ghi luật / bẫy ở `suppliers/CLAUDE.md` (mục "Tờ đầu phát theo số pha").

## Đang chạy (scratchpad /tmp/claude-0/s/201317437056/scratchpad, có thể mất khi khởi động lại)
- do-gop main d7037514 → `do/main5.json`, nhánh → `do/br5.json` (bidhist `do/bidhist.json`, 08/12 22:47Z). verify + test đủ (task bk1lvhre1).
- Script: `so30.mjs` (so top 30 → tsv), `phbasis.mjs` (số pha HSMT từng lượt), `hang1.mjs` (bảng hạng 1; đã sửa N1: ghi điểm cũ→mới của cả
  dòng mới), `newtop.mjs`, `audit.mjs` (số pha 565 nguồn), `sec.mjs` (thd/vreg), worktree `wt-main`, `wt-dp` (nhánh dieu-phoi).

## Việc còn lại
1. Khi đo xong: `node so30.mjs do/main5.json do/br5.json do/main-br5.tsv`; `phbasis.mjs … do/main-br5.tsv > phbasis5.tsv`;
   `hang1.mjs do/main5.json do/br5.json phbasis5.tsv` (bỏ cột 7 chữ HSMT trước khi commit); `audit.mjs`, `sec.mjs`.
2. Cập nhật `nghiem-thu/s1l2-r1.md` (lần 4: L1 contKva, L2a/L2b, N1), các .tsv, `trang-thai/s1l2-r1.md`, mô tả PR (`gh api -X PATCH …/pulls/1387 -F body=@pr.md`).
3. Thử send_message về điều phối một lần (user nói "Try again"); bị chặn thì ghi tệp trạng thái.
4. Số đo lần 3 (để đối chiếu): main 88796014 ↔ 6aae4c87: 181 lượt, 1.848 dòng giảm, 91 hạng 1 (cả 91 gói 1 pha). Lần 2: 143/72. Lần 1: 115/38.

## Bẫy đã gặp
- Chữ tự do "1-phase"/"3-phase" là loại sự cố ngắn mạch / bảo vệ BĐK; "Sensing | single-phase"; câu mẫu gfe "All single-phase generator sets…";
  chữ thanh bên trang NCC (hosem 111); THD "between phases" có ở cả phần một pha Leroy-Somer.
- Chạy do-gop song song bằng `&` trong một lệnh nền từng làm lượt nhánh không chạy: chạy mỗi lượt một lệnh nền riêng.
- Sửa mã giữa lúc do-gop chạy không ảnh hưởng lượt đó (mã nạp lúc đầu) nhưng kết quả là của mã cũ.
- Hai lần lỡ dùng heredoc / sed để sửa tệp (trái PHIEN-CON): chỉ dùng Edit / Write.
