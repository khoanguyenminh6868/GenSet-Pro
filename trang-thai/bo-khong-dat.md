# bo-khong-dat — 2026-12-13 (UTC)
- XONG PR C: PR nháp #1634, nhánh `claude/bo-khong-dat`, base đổi về `main` (10:4xZ, #1627 + #1584 đã vào main), SHA cuối `e7309faa` (10:5xZ sửa soát E1: cấu hình internet cũng bị bỏ thì lệnh check bảo DỪNG, không bảo bước 4 lần nữa, kể cả câu bước 4 của khối đồng bộ khi danh sách rỗng; + test, prompt, CLAUDE.md. Tệp hồi quy so main: chỉ xoá 7 cấu hình, 0 dòng thêm, không chênh tên BĐK. Trước đó `e019a2e6` gộp origin/main; xung đột giả ở config-prompt.md / CLAUDE.md giữ bản nhánh). Phần riêng không đổi so với e7b4cb10 (so từng dòng +/- của mọi tệp mã / test / prompt / web), trừ: 3 tệp hồi quy sinh lại trên nền mới (vẫn chỉ bỏ 7 cấu hình có not_met) và `thu-tu-bdk-ghep.test.mjs` (test của #1584 sửa theo luật bỏ). Suppliers 3.126 qua / 0 đỏ.
- Số đo configmatch (22 lượt / 102 cấu hình, chấm lại bằng code): nền 93 → còn 51, bỏ 42; 3 lượt về 0: IB2600581294, IB2600581977, IB2600595853.
- Soát tay 53 not_met: 47 đúng, 1 oan do luật xuất xứ "G7/ASIA", 2 do lượt đo thiếu trang internet, 3 nghi (không đổi kết quả).
- Test: suppliers 3.059 qua / 0 đỏ, verify 0 lỗi; web Playwright 379 qua (5 test tải tệp đỏ cả nhánh gốc, sandbox).
- Báo cáo: `nghiem-thu/bo-khong-dat.md` + `.tsv`.
- Điều phối đã trả lời 3 câu: (1) xuất xứ G7/ASIA làm ở PR riêng `claude/doc-nen-xuat-xu`; (2), (3) giữ như đề xuất. Không còn câu chờ.
- PR đụng xếp hạng gợi ý: chờ điều phối đo top 30. Không merge.
