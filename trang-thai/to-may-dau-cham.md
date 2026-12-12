# to-may-dau-cham — trạng thái
- Cập nhật: 2026-12-12 ~16:00 UTC. Cả hai PR xong, phiên DỪNG.
- PR 1: #1521 ĐÃ MERGE (6db52814) `claude/to-may-dau-cham`, đầu 6072276da1c58b061c1db4cee438305d29348270; CI xanh (web, server, suppliers, spec-diff). 60 khoá / 15 NCC tách (cả 60 là máy khác, 0 lỗi gõ); 33.651 → 33.712 model; tab-to-may-so lệch 0; top 30 1.039 lượt giống từng byte.
- PR 2: NHÁP #1523 `claude/gio-scfm-teksan`, đầu 526747c97b01bf77c61ab117dbdf09eceacaa56a (đã gộp main 47d770ff, có #1521); CI fd4db677 xanh (web, server, suppliers, spec-diff), CI đầu mới đang chạy. hipower scfm (coolAir 12 bảng, airflow 19 bảng), teksan +11 bản ghi động cơ; top 30 đổi 180 / 1.039 lượt (đều giải thích được); sau gộp: test liên quan 295 đạt, tab-to-may-so lệch 0.
- Báo cáo: nghiem-thu/to-may-dau-cham.md (+ .tsv), nghiem-thu/gio-scfm-teksan.md (+ -top30.tsv).
- Câu chờ Khoa: PR 2 câu 1–3 (chấp nhận top 30 đổi; luật spec-value cho scfm; airflow đơn vị khác). Bị chặn: không.
