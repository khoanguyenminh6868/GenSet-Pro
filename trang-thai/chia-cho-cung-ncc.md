# chia-cho-cung-ncc (dòng lặp cùng NCC + cùng động cơ chờ NCC khác)
- 14/12/2026 18:40 UTC: XONG lần 2 (điều kiện tỉ số nén, Khoa duyệt 15/12 qua điều phối). PR nháp #1703, đầu nhánh **9aaa192b** (gộp main 9e28380b), CI xanh (suppliers run 49345369072, server 49345369025). Chưa merge — chờ soát độc lập trên 9aaa192b.
- Báo cáo `nghiem-thu/chia-cho-cung-ncc.md` (mục "Lần 2" ở đầu) + `.tsv` (531 dòng vào / ra) + `-nen.tsv` (35 lượt điều kiện nén được xét).
- Số (main 9e28380b ↔ 9aaa192b): 177 / 1.129 lượt đổi; hạng 1–5 không đổi; đạt nén 729 → 730, 0 lượt giảm; dư cùng NCC + động cơ 918 → 723; trần hãng 1 → 1 (cùng lượt).
- Điều kiện nén: xét ở 35 / 219 lượt đòi nén, đổi kết quả ở 2 lượt (IB2300094137#0, IB2500533266#0 — đúng hai ca luật B 3 chỗ một hãng của C2; nay giống main).
- send_message về điều phối bị từ chối (elevated_session_untrusted_device), không lách. Câu hỏi: không có câu mới (`cau-hoi/chia-cho-cung-ncc.md`).
