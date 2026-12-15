# web-dot-6-bo-cuc (phiên con) — cập nhật 2026-12-15 UTC
- Phần mã XONG, dừng chờ #1666 / #1667 vào main để đo top 30 (một lần cho cả chuỗi). Không merge PR nào. CI xanh: #1701 604adaa2, #1720 6e694176 (đầu mới d54c0b53 đang chạy CI).
- #1701 `feat/web-dot-6-bo-cuc-moi` 604adaa2 (base `web-dot-6/p2`): bộ đọc supermaly n200–n205, weichai-hm n334/n335, welland n104; C1 bỏ weichai-hm n120/n121 (12 bản ghi lệch cột).
- #1720 `feat/web-dot-6-supermaly-61` d54c0b53 (base #1701): C3 61/61 trang supermaly (C5: bất biến nhiên liệu chỉ áp động cơ, n181/n182 mở); C4 tổ máy liên quan không nhận hãng tên trang (64 bản ghi đổi hãng). So #1701: +32 bản ghi, 0 mất, 0 ô số mất, mọi giá trị mới nguyên văn.
- #1732 `feat/web-dot-6-supermaly-cong-suat` 1dfb3bc4 (base #1720): C6 "Power:" sau "Model:" là công suất bộ phận: 19 bản ghi bỏ công suất tổ máy sai (SP880GFS 881.25, SP85GF 79.1, SN700GFS 636.25); 0 khác đổi.
- Trên 1dfb3bc4: verify 0 lỗi; test suppliers 3.410 / 0 lỗi; quality --check đạt; tab-to-may-so 0 lệch.
- Danh sách: nghiem-thu/web-dot-6-supermaly-61.tsv (C1/C3/C4), nghiem-thu/web-dot-6-supermaly-cong-suat.tsv (C6). Báo cáo: nghiem-thu/web-dot-6-bo-cuc.md.
- Câu chờ Khoa: không còn (C5, C6 đã đáp 15/12). Bị chặn: không. Việc còn: đo top 30 sau #1666 / #1667 merge.
