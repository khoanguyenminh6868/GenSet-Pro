# ncc-0-model-tiep — Việc 1 bộ đọc 11 NCC + Việc 2 cào lại 8 NCC (Khoa duyệt 13/12/2026)
- 2026-12-13 ~01:25 UTC: XONG, DỪNG. Không merge. Báo cáo nghiem-thu/ncc-0-model-tiep.md + .tsv (nhánh dieu-phoi).
- Việc 1: PR nháp #1562 (claude/ncc-0-model-tiep-bo-doc, đầu 4a495c2fda917b4e32951a80f4cf7c71018b4585), CI xanh: 287 dòng tổ máy /
  131 model ở 8 NCC; itc / generac / wagna không đọc (lý do .tsv). Top 30 1.126 / 1.126 y hệt; tab +131, 0 "@-", 0 đổi.
- Việc 2: PR nháp #1563 (claude/ncc-0-model-tiep-cao-1, đầu bd570bd9f6574b35a82225cc3d76e997271fb720), CI xanh: haitai +368, leton +8,
  owell +1, 0 mất; top 30 322 / 1.126 lượt đổi, cả 322 có dòng mới của PR. molong / kerui / calsion / bertoli: không thêm bảng; atlas: không lấy (máy nén).
- Chờ Khoa: Q1 nhiên liệu tổ máy khí / xăng Việc 1; Q2 owell / kerui / atlas QAS đọc bằng GENSET_SHEETS; Q3 tablesOf molong / kerui; Q4 calsion / bertoli trình duyệt máy Khoa.
- Cần xoá tay: nhánh thử thu-cao/ncc0-g1, -g2, -g3, -g4.
- Bị chặn: send_message về điều phối (brief) → báo qua tệp; calsionpower.com bị mạng môi trường chặn (không xin mở). Tiến trình nền: không còn.
