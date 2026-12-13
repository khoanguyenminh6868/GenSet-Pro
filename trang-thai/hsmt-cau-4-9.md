# hsmt-cau-4-9 (câu 4 + 9 Khoa 13/12/2026, + việc thêm của điều phối)
- 2026-12-13 ~02:10 UTC: XONG, chờ soát. Không merge.
- #1569 NHÁP mục 1–4 + L1/L2/L4 soát #1525, nhánh `claude/hsmt-cau-4-9`, đầu `9a4c94cc07a2aefaeb78ba52c40eaeedc72cd2c5` (gộp main 3d78af17, base main).
- #1580 NHÁP mục 5 PDF hai cột, nhánh `claude/hsmt-hai-cot`, đầu `45314340906c53e64b19c8b4e7feb388ed65dc6d` (base main). CI xanh.
- #1591 NHÁP câu không nêu hãng tổ máy (Khoa 13/12 ~06:05), nhánh `claude/dong-bo-khong-to-may`, đầu `35765854ace682f3f937a8b309545586d216202b`, base = nhánh #1569 (merge #1569 trước).
- Top 30: #1569 so main 7 + 2 (L) lượt đổi; #1580 3 lượt; #1591 83 lượt (đều gói câu "chỉ bộ phận"), hạng 1 mới 0 trái câu / 11 đạt / 72 cần xác nhận.
- Báo cáo: `nghiem-thu/hsmt-cau-4-9.md` + `.tsv`, `nghiem-thu/dong-bo-khong-to-may.md` + `.tsv`.
- Câu chờ Khoa: hsmt-cau-4-9 câu 1–3; dong-bo-khong-to-may câu 1–3 (câu "lắp ráp bởi một nhà sản xuất", "website nhà sản xuất tổ máy", "thiết bị máy phát … từ một nhà sản xuất").
- #1591 CI `web` đỏ (chạy lại 1 lần vẫn đỏ): test `requests.spec.mjs:46` bộ chọn Xuất xứ (của #1576, đo sát mép 0,5px); đo tại chỗ #1591 ↔ #1569 khung y hệt, PR không đụng index.html. Đã ghi bình luận trên #1591; đề xuất người giữ #1576 nới test.
- Bị chặn: không. send_message về điều phối bị chặn theo brief, chỉ báo qua tệp.
