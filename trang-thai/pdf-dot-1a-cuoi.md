# pdf-dot-1a-cuoi (PDF đợt 1a cuối: westinpower → longkai-power)
- 2026-12-13 (UTC) DỪNG: westinpower XONG, chờ soát; longkai-power phân tích xong, chưa nạp (cần quyết).
- westinpower: PR nháp #1628 `pdf-dot-1a/westinpower-2` SHA cuối da78b22eaf9572a62bbad2f56851ed616ac41f65 (gộp main 66d2bfe6, xung đột chỉ suppliers/CLAUDE.md, giữ cả hai mục; đo ở 9f8277fc trên main 5bfa2b9f). 120 tờ (119 thay bảng cũ cùng n, 1 mới n1151); kiểm chữ 6.023 dòng / 4.069 giá trị 0 sai; mất 9 giá trị / 3 tờ (tờ tự trái luật 100 > 75 > 50 % L/h); spec-diff khác 0, NCC khác 0, đảo vai 0; bản chuẩn NCC khác 0 mất (1 doc saudi đổi thứ tự mã đầu phát); tab 0; verify 0; quality qua; test suppliers 3.046 / 0 lỗi, web/test 322.
- Top 30 (990 gói / 1.129 lượt, cùng bidhist): 374 lượt đổi, 0 chưa giải thích; 89 lượt có 2–3 dòng westinpower cùng động cơ khác đầu phát (T / L / Z) — câu 1.
- longkai-power: KHÔNG PR. 45 / 46 link mới trùng sha256 tệp đã có bảng, 1 tệp mới thật; 165 tờ cũ đọc bằng bộ đọc chung + 15 ngoại lệ theo n + 20 tệp test → câu 4 (đề xuất đọc lại cả 165 ở phiên mới).
- Báo cáo: `nghiem-thu/pdf-dot-1a-cuoi.md` + `.tsv`. Câu chờ Khoa: 5 (T/L/Z một bản; 25 tờ khác tần số / điện áp; saudi PG750W thứ tự mã; longkai A/B; dải HEADING_KEYS tới n1151).
- Bị chặn: không. Nhánh dở cũ `pdf-dot-1a/westinpower` (95b60525) không dùng nữa (đã gồm trong #1628).
