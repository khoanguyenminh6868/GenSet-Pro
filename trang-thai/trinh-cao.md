# trinh-cao (phiên trình cào, PR #1478)
- 2026-12-12 UTC: xong 6 mục của brief. PR nháp #1478, nhánh `fix/crawl-chia-luot`, commit đầu nhánh 927723ef. CI xanh (suppliers, web, server, spec-diff). KHÔNG merge.
- Đã làm: ocr-sheets.mjs rời PR; test số tràn / chống lặp (bắt lỗi www. đọc hai lần, đã sửa); workflow không giới hạn trang; tờ PDF trước web (98 số / 79 bản ghi đổi, chưa commit dữ liệu).
- Thử Actions (run 48946209507, keypower, nhánh crawl/thu-trinh-cao-1478): workflow chạy đúng nhưng keypower.com trả 0 trang cho máy Actions; dữ liệu cũ giữ.
- Bị chặn: lượt thử thứ hai (powerpack trên Actions) bị từ chối quyền, chưa chạy; trình cào mới chưa thử trên site thật nào.
- Báo cáo: `nghiem-thu/trinh-cao.md`, `uu-tien-pdf-doi.tsv`, `cao-thieu-ncc.md` + `.tsv`.
- Chờ Khoa: (1) soát 31 số lệch thật tờ ↔ web; (2) Keypower dựng từ bản tải sẵn trên máy; (3) cho cào lại 15 NCC nhóm 2–10.
