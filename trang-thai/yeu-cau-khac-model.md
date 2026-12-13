# yeu-cau-khac-model — 2026-12-13 14:2x UTC
- XONG: PR nháp #1651, nhánh `claude/yeu-cau-khac-model-dau-phat` (từ `origin/main` `64d46135`, sau khi #1642 merge), SHA cuối `fb73be6e`, CI xanh (suppliers, server). Không merge.
- (1) `altModelChecks`: "Yêu cầu khác" (`from: "user"`) nêu model đầu phát → model khác KHÔNG ĐẠT; chỉ yêu cầu HSMT mới chưa rõ; cả hai cùng nêu thì theo "Yêu cầu khác". `config-prompt.md` (dòng 134–137 và đoạn model đầu phát) đã sửa cho khớp.
- (2) Soát #1642 L2: tên BĐK giữ chỗ ("Không có", "N/A", "-", "chưa rõ", toàn dấu cách…) không tính là có tên (`ctlName`), nên vẫn không đạt.
- Chấm lại 22 lượt: main ↔ PR giống từng byte (54 giữ / 39 bỏ), 0 đổi đúng kỳ vọng. Test suppliers 3.184 qua / 0 đỏ / 2 bỏ qua; verify 0 lỗi; test mới 5 ca. Top 30 không đụng.
- Báo cáo: `nghiem-thu/yeu-cau-khac-model.md`. Không có câu chờ Khoa. Không đăng lại lượt cũ.
