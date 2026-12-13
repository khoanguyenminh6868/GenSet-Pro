# bo-khong-dat — 2026-12-13 (UTC)
- XONG PR C: PR nháp #1634, nhánh `claude/bo-khong-dat` (base `claude/ti-so-nen-goi-y` #1627), SHA cuối `f03998ae` (09:5xZ gộp nền #1627 đã có main + #1584; suppliers 3.126 qua / 0 đỏ sau gộp, hồi quy y như trước).
- Số đo configmatch (22 lượt / 102 cấu hình, chấm lại bằng code): nền 93 → còn 51, bỏ 42; 3 lượt về 0: IB2600581294, IB2600581977, IB2600595853.
- Soát tay 53 not_met: 47 đúng, 1 oan do luật xuất xứ "G7/ASIA", 2 do lượt đo thiếu trang internet, 3 nghi (không đổi kết quả).
- Test: suppliers 3.059 qua / 0 đỏ, verify 0 lỗi; web Playwright 379 qua (5 test tải tệp đỏ cả nhánh gốc, sandbox).
- Báo cáo: `nghiem-thu/bo-khong-dat.md` + `.tsv`.
- Câu chờ quyết (đề xuất trong báo cáo): (1) sửa bộ đọc xuất xứ "G7/ASIA hoặc tương đương" ở PR riêng; (2) NO_CONTROLLER khi có tên / hãng BĐK chưa nguồn: giữ bỏ; (3) bước ứng viên giữ nguyên.
- PR đụng xếp hạng gợi ý: chờ điều phối đo top 30. Không merge.
