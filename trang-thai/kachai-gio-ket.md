# kachai-gio-ket — trạng thái
- 2026-12-12 14:05Z: XONG. PR NHÁP #1513, nhánh `claude/kachai-gio-ket-sach`, đầu PR 967d357c (gộp main; code của phiên = 10c387ae), base nay là main (#1498 đã merge). CI lượt 10c387ae xanh, lượt 967d357c đang chạy, spec-diff vẫn 7 đổi. Không merge.
- Việc 1: kachai n2005 SPI/U24M bản vỏ 10000 → 1000 kg (ngoại lệ tường minh fixspec, why = quyết định Khoa 12/12/2026; bản trần 750 giữ). Việc 2: himoinsa-china n132 / n142 / n143 "Cooling Air Flow" → coolAir (3 bảng, danh sách tường minh).
- spec-diff: đúng 7 bản ghi đổi (5 himoinsa-china + 2 kachai), 0 đảo vai. Top 30 do-gop 995 lượt: 995 / 995 giống từng byte. quality đạt, verify 0 lỗi, tab-to-may-so 0 lệch, test riêng 9/9.
- Khảo sát: hipower 0 số vì catalog `FLOW_U` thiếu scfm + `airflow` bị `isCode` loại; teksan 0 số vì 72 / 73 bảng không ra bản ghi (bảng dọc không nhận mã động cơ).
- Báo cáo: `nghiem-thu/kachai-gio-ket.md`.
- Câu chờ Khoa: (1) đọc scfm của hipower (đề xuất làm, việc riêng, đo top 30); (2) teksan bộ đọc bảng dọc (đề xuất việc riêng); (3) merge #1498 trước rồi đổi base #1513 sang main; (4) xoá nhánh thừa `claude/kachai-gio-ket` (phiên không force-push được).
- Bị chặn: `git push -f` bị từ chối quyền → không lách, dùng nhánh mới. Sync-DieuPhoi.ps1 không chạy trong container Linux: commit + push thẳng `dieu-phoi`.
