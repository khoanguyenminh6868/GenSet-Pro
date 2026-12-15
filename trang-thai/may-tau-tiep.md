# may-tau-tiep (phiên con) — 2026-12-15T21:02Z
- XONG C6: PR nháp **#1792** (claude/dong-co-loai-tau, đầu **5ab1524d**, CI xanh hết, mergeable clean) — màn Động cơ ô lọc "Loại: Máy phát điện / Tàu" + nhãn Tàu ở dòng / chi tiết; 3 dòng giữ (ô Loại đầu dòng 3); 547 chỉ tàu + 36 lẫn → Tàu (583). Cục bộ 27 / 27 + khong-cat-chu 12 / 12. Lượt CI đầu (999e0859) job web hết giờ 15 phút → test dữ liệu thật mới (@dc-that) chuyển sang job to-may-loc (web nay 13 phút — sát giới hạn, việc chung của job).
- 23:10Z: sửa #1792 theo soát (KHÔNG ĐẠT @5ab1524d: chọn "Máy phát điện" → 4 dòng): ô đang chọn hiện chữ ngắn không số; mọi lựa chọn 3 dòng 1280 / 1440 / 1920 sáng / tối + DejaVu; đầu mới **e3f0e15c**, CI xanh hết (web, khong-cat-chu, to-may-loc, server), mergeable clean. Chờ soát lại.
- **#1791 ĐÃ MERGE** (Khoa, 15/12 22:29Z, merge fd733488). #1792 vẫn nháp, gộp sạch với main mới.
- XONG C7: PR **#1791** (claude/weichai-hm-rating-hz, đầu **b11be7af**, CI xanh hết) — 222 dòng nhận tần số, 89 PRP → prime, 133 COP giữ rated; 0 bản ghi / giá trị bản chuẩn mất; top 30 1.129 / 1.129 lượt y hệt (19 dòng tàu 60 Hz rời ứng viên, hạng ≥ 573).
- Báo cáo: nghiem-thu/may-tau-tiep.md + .tsv + thư mục may-tau-tiep/ (ảnh trước / sau).
- Câu Khoa: cau-hoi/may-tau-tiep.md C1 (mức COP, không chặn). Bị chặn: không. Chưa merge (chờ soát / Khoa).
