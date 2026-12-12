# tran-vo-du-hai-ban — trạng thái
- 2026-12-12 12:40Z: XONG. PR NHÁP #1498, nhánh `claude/tran-vo-du-hai-ban`, đầu nhánh fe53b148, CI xanh (suppliers, web, spec-diff, server). Không merge.
- Bản chuẩn giữ đủ bản trần + vỏ (`encSpecs`, chỉ spec-standard đọc): model tổ máy đủ hai bản 23 → 2.347; giá trị cũ mất / đổi số 0 (2.630 mục chỉ thêm `cond.enclosure`).
- Top 30 do-gop 995 lượt main ↔ fe53b148 cùng bidhist: giống từng byte. spec-diff 0 đảo vai; quality --check đạt; verify 0 lỗi; suppliers 2.739 / 0.
- Danh sách nghi 1.011: 553 đủ, 134 nguồn chỉ một bản, 1 ô hỏng (AWT-P379), 323 bố cục chưa đọc. Ca điều phối gửi (weiman GF-240, keliang WT-C1400, penlucky container, shengfeng) đã có test.
- Báo cáo: `nghiem-thu/tran-vo-du-hai-ban.md` + `.tsv` (4 phần).
- Câu chờ Khoa: (1) kachai SPI/U24M bản vỏ "10000" kg → đề xuất dropspec; (2) 4 bố cục chưa đọc → việc riêng; (3) Gợi ý dùng bản thứ hai → việc riêng, đo top 30.
- Bị chặn: send_message về điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy của chủ); không lách, báo qua tệp này. Sync-DieuPhoi.ps1 không chạy được ở container Linux: commit + push thẳng nhánh `dieu-phoi`.
