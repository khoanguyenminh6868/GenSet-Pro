# stamford-mot-pha (phiên con) — cập nhật 2026-12-16T10:30Z: XONG
- Việc: C1 soát #1803 (Khoa duyệt 16/12) — gắn pha 1 cho tờ Stamford PI144G / F / D n1101–1103 ("Dedicated Single Phase").
- PR #1803 NHÁP, nhánh `agy-nap/lo5-stamford`, đầu nhánh 414ab588ac2b1284432aeee4b9bb7c698422d507 (mã sửa fa138d482f14ab4bfda5d1dc91c954084a2d48ba; đã gộp origin/main 7fd9c38e).
- Sửa: `stamfordDedicatedSingle` (ratings.mjs) + `sheetPhaseOf` (config-bot.mjs); test `suppliers/stamford-mot-pha.test.mjs`; bẫy ở suppliers/CLAUDE.md.
- Kiểm: 21.058 tệp nguồn chỉ 3 tờ đổi pha; modelFacts 21 / 220.248 fact đổi (chỉ phase); bản chuẩn 0 khác; spec-diff 0 đổi; CI xanh trên 414ab588.
- Top 30 (cùng bidhist 07:19Z): main ↔ sau sửa 21 lượt đổi tập top (đều HSMT 1 pha), trước sửa 43; 44 dòng −297 / −300 hết; 0 dòng chưa giải thích.
- Báo cáo: nghiem-thu/stamford-mot-pha.md (+ .tsv). Câu hỏi: cau-hoi/stamford-mot-pha.md (C1 không chặn).
- Không merge, PR vẫn nháp. Không bị chặn. Brief không có id phiên điều phối → báo qua tệp này.
