# trang-thai dung-tich-in3

- 2026-12-15 04:50 UTC: XONG. PR nháp #1755 (feat/dung-tich-in3), SHA chốt 39da50a2965678afcbc2b1d1813d05405d6ff1bb, CI xanh (suppliers, web, server, spec-diff). Không merge.
- Đổi: cổng SPEC.disp (catalog.js) + litreIn3 (spec-norm.js): "50.3 litre (3067 in.3)" → 50,3 L khi in³ khớp ≤ 2 %.
- Trên main: 8 bản ghi genlitec thêm dung tích; 21.601 đầu vào spec-norm giống; bản chuẩn đổi 1 doc; top 30 giống từng byte (990 gói, 1.129 lượt).
- 6 tờ Cummins chỉ đọc được khi #1738 sửa regex SOURCE_ROW_OK.disp (C2).
- Báo cáo: nghiem-thu/dung-tich-in3.md + .tsv. Câu hỏi: cau-hoi/dung-tich-in3.md (C1, C2, đều không chặn).
- Bị chặn: không. Brief không có id phiên điều phối nên không gửi tin báo.
