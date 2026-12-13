# bo-doc-edge (phiên con) — cập nhật 2026-12-13 UTC
- Xong: bộ đọc `web/catalog.js` cho traknus (công suất sau cột động cơ, `POWER_AFTER_PARTS`) và fg-wilson / stephill / kigerpower (thông số tờ một tổ máy, `LABEL_SPEC_SHEETS`).
- PR #1606 (NHÁP), nhánh `bo-doc-edge`, đầu nhánh 2e608792. Nhánh gộp sẵn #1579 / #1586 / #1597 (commit 16aa7fe2): khi ba PR merge thì rebase lên main.
- spec-diff: 233 bản ghi đổi, 0 mất, 0 thêm, 0 đảo vai. verify 0 lỗi, quality --check đạt, tab-to-may-so 0 lệch. Test suppliers 2.978 / 0 hỏng.
- Playwright: 7 test tải tệp / PDF hỏng; 5 test hỏng cả trên bản gốc. Không test nào dính catalog.
- Top 30: 128 / 1.132 lượt đổi, giải thích đủ: +8 / +16 điểm do fact bore / disp mới; 16 dòng traknus vào top; 17 dòng rời ứng viên vì dung tích dưới ngưỡng HSMT.
- Báo cáo: `nghiem-thu/bo-doc-edge.md` + `.tsv`.
- Chờ Khoa: 4 câu ở báo cáo (nhãn khác chưa đọc; fg-wilson n2001+ in ô hai lần; KG13000E; công suất 60 Hz fg-wilson). Bị chặn: không.
