# ncc-0-model-tiep — Việc 1 bộ đọc 11 NCC + Việc 2 cào lại 8 NCC (Khoa duyệt 13/12/2026)
- 2026-12-12 ~23:40 UTC: ĐANG ĐO top 30 Gợi ý (do-gop gốc / Việc 1 / Việc 2), atlas-copco còn cào trên Actions (run 49036291130).
- Việc 1: PR nháp #1562 (nhánh claude/ncc-0-model-tiep-bo-doc, đầu 4a495c2f): 287 dòng tổ máy / 131 model ở 8 NCC; itc / generac / wagna không đọc (lý do .tsv).
  spec-diff 0 bản ghi đổi + 287 tổ máy thêm, đảo vai 0 → 0, tab-to-may-so 0 lệch, verify 0, quality đạt, test 2.929 / 0 hỏng.
- Việc 2: PR nháp #1563 (claude/ncc-0-model-tiep-cao-1, đầu 16d41121): haitai +368, leton +8, owell +1; 0 mất. molong / kerui / calsion / bertoli: cào lại không thêm bảng.
- Báo cáo: nghiem-thu/ncc-0-model-tiep.md + .tsv (đang viết). Không merge.
- Bị chặn: send_message về điều phối (brief) → báo qua tệp. calsionpower.com bị mạng môi trường chặn (không xin mở).
