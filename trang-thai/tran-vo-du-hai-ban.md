# tran-vo-du-hai-ban — trạng thái
- 2026-12-12 12:55Z: XONG. PR NHÁP #1498, nhánh `claude/tran-vo-du-hai-ban`, đầu nhánh 319a68b1 (gộp main 980c1e91: giữ cả mục sua-3-nhan-thong-so ở suppliers/CLAUDE.md), CI xanh, không xung đột. Không merge.
- Bản chuẩn giữ đủ bản trần + vỏ (`encSpecs`, chỉ spec-standard đọc): model tổ máy đủ hai bản 23 → 2.347; giá trị cũ mất / đổi số 0 (2.630 mục chỉ thêm `cond.enclosure`).
- Top 30 do-gop 995 lượt: main 264f8307 ↔ fe53b148 và main 980c1e91 ↔ 319a68b1 (cùng bidhist) đều giống từng byte. Bản gộp: 66.128 bản ghi, specs 0 khác main; suppliers 2.750 / 0. spec-diff 0 đảo vai; quality --check đạt; verify 0 lỗi.
- Danh sách nghi 1.011: 553 đủ, 134 nguồn chỉ một bản, 1 ô hỏng (AWT-P379), 323 bố cục chưa đọc. Ca điều phối gửi (weiman GF-240, keliang WT-C1400, penlucky container, shengfeng) đã có test.
- Báo cáo: `nghiem-thu/tran-vo-du-hai-ban.md` + `.tsv` (4 phần).
- Câu chờ Khoa: (1) kachai SPI/U24M bản vỏ "10000" kg → đề xuất dropspec; (2) 4 bố cục chưa đọc → việc riêng; (3) Gợi ý dùng bản thứ hai → việc riêng, đo top 30.
- Bị chặn: send_message về điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy của chủ); không lách, báo qua tệp này. Sync-DieuPhoi.ps1 không chạy được ở container Linux: commit + push thẳng nhánh `dieu-phoi`.
