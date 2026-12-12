# them-truong-chuan (phiên con cloud: thêm trường chuẩn Khoa duyệt 12/12/2026)
- 2026-12-12 10:03Z: PR #1484 ĐÃ MERGE (Khoa) → main 5b6b4578. Workflow supplier-publish đăng lại bản chuẩn (dấu `readers` đổi). 5 câu chờ Khoa vẫn mở.
- 2026-12-12 ~10:00Z: XONG. PR NHÁP #1484 (nhánh `claude/them-truong-chuan`, đầu nhánh 6036efec, từ main c91343e8). Không merge.
- 9 trường + bồn trần / vỏ vào spec-fields, bộ đọc (catalog.js NEW_SPECS, spec-norm figure), bản chuẩn, màn Thông số (8 nhóm FIG_GROUPS).
- Số model sau (trước 0): khí xả nhiệt độ 50, lưu lượng 12, áp suất ngược 9; khí nạp 75; gió két 5; đề 17; sạc 16; dải chỉnh điện áp 1; tốc độ tổ máy 1.874.
- Không đổi Gợi ý: do-gop top 30 995 / 995 lượt giống từng byte (cùng bidhist); spec-diff 505 thêm / 0 đổi / 0 mất; bản chuẩn 9.870 doc y gốc ngoài trường mới.
- Test suppliers 2.660 / 0; Playwright 269 / 274 trong container (5 ca tải tệp hỏng y như gốc). CI của PR XANH: spec-diff, suppliers, web, server.
- Báo cáo: nghiem-thu/them-truong-chuan.md + .tsv (505 giá trị mới, 477 ô chưa vào, 2.065 giá trị tổ máy).
- Chờ Khoa (5 câu, đề xuất trong báo cáo): "Cooling Air Flow" himoinsa là gió két?; "Engine air flow" westinpower; longhong 电压调整范围; màn tổ máy; genset.voltage_adjust_range.
- 2026-12-12 ~09:55Z: main mới (bca5fcea) làm PR xung đột → gộp main vào nhánh, đầu nhánh 09e6c781 (chỉ xung đột dòng `api` catalog.js). Đo lại với
  main mới: do-gop top 30 995 / 995 giống từng byte; spec-diff y lượt trước (505 thêm / 0 đổi / 0 mất); suppliers 2.692 / 0; CI xanh, PR mergeable.
- Không việc bị chặn.
