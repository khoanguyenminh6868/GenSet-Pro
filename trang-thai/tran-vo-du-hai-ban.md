# tran-vo-du-hai-ban — trạng thái
- 2026-12-12 11:50Z: XONG phần mã + đo. PR NHÁP #1498, nhánh `claude/tran-vo-du-hai-ban`, đầu nhánh 99864471. Không merge.
- Bản chuẩn giữ đủ bản trần + vỏ (`encSpecs`, chỉ spec-standard đọc): model tổ máy đủ hai bản 23 → 2.328; giá trị cũ mất / đổi số 0 (2.611 mục chỉ thêm `cond.enclosure`).
- Top 30 do-gop 995 lượt main ↔ nhánh: giống từng byte. spec-diff 0 đảo vai; quality --check đạt; verify 0 lỗi; suppliers 2.737 / 0.
- CI: web, spec-diff, server xanh; suppliers đang chạy (cập nhật dòng này khi xong).
- Danh sách nghi 1.011: 553 đủ, 134 nguồn chỉ một bản, 1 ô hỏng (AWT-P379), 323 bố cục chưa đọc.
- Báo cáo: `nghiem-thu/tran-vo-du-hai-ban.md` + `.tsv` (4 phần: giá trị bản chuẩn đổi / danh sách nghi / bảng còn thiếu / bản trần > bản vỏ).
- Câu chờ Khoa: (1) kachai SPI/U24M bản vỏ "10000" kg → đề xuất dropspec; (2) 4 bố cục chưa đọc → việc riêng; (3) Gợi ý dùng bản thứ hai → việc riêng, đo top 30.
- Bị chặn: không. Không chạy được Sync-DieuPhoi.ps1 (container Linux): commit + push thẳng nhánh `dieu-phoi`.
