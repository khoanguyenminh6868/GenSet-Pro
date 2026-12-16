# catalogue-tiep-2 (C3 saonon S…CC / C4 saonon 2023 / C5 senci 50 | 60 Hz)
- 2026-12-16 04:45 UTC: XONG. 3 PR NHÁP, CI xanh, verify 0, không merge.
- #1799 C3 `catalogue-tiep-2/saonon-cc` f83159e2 (base #1793): `SAONON_CC` ở `isCode`, +46 bản ghi, 23 bản ghi n2013–2035 thêm tên tổ máy; quality-baseline sinh lại; top 30 0 lượt đổi.
- #1800 C4 `catalogue-tiep-2/saonon-2023` b588d4d3 (base #1799): catalogue 2023 → n5009 69 dòng (+138), 68 bảng cũ bỏ (0 mất), trùng 2019 theo số 0; top 30 5 lượt đổi, 0 chưa giải thích.
- #1801 C5 `catalogue-tiep-2/senci-50-60` b91a42d1 (base #1795): ảnh trang trên Actions, trái 50 / phải 60 Hz, +146 bản ghi; top 30 1 lượt đổi.
- Báo cáo `nghiem-thu/catalogue-tiep-2.md` + `.tsv` + `-top30-c3/c4/c5.tsv`; câu hỏi `cau-hoi/catalogue-tiep-2.md` C1–C6 (không chặn).
- Lưu ý merge: #1800 và #1801 cùng sửa `readCatalog` / `SHAPES` (catalog-text.mjs) + một dòng suppliers/CLAUDE.md: gộp tay giữ cả hai. Nhánh tạm `tmp/catalogue-tiep-2-senci-wf`, `tmp/catalogue-tiep-2-senci-anh` (C6).
- 08:30 UTC: sửa #1801 theo soát (Khoa C1 / C2): drop 6 dòng DCEC 50 Hz (3 cặp cùng model + động cơ khác số), gộp origin/main 7fd9c38e → đầu 32aaf4146e46aa4213404474b4a0e072d32e56a6 (base main). So main theo nội dung: 0 mất, +140 senci. 40 test xanh, verify 0, CI suppliers + server xanh. Top 30 main 7fd9c38e ↔ 32aaf414: 1 lượt đổi (SC63DCF vào, 1 ranh ra), 0 chưa giải thích (`nghiem-thu/catalogue-tiep-2-top30-c5-sua.tsv`). Không merge.
- 08:30 UTC: #1801 đã merge (919aedcf) → cả 3 PR xong. Đã xoá 2 nhánh tạm `tmp/catalogue-tiep-2-senci-wf`, `tmp/catalogue-tiep-2-senci-anh` (C6, Khoa duyệt). Việc sau (Khoa duyệt, chưa làm, chờ giao): C1 mở rộng ngoại lệ …CC (PR riêng), C4 đọc 7 dòng tách bảng 2023 bằng `joins`.
