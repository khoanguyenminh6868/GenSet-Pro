# quyet-13-12-ncc — phiên con
- Thời điểm: 2026-12-12 23:50Z (UTC). Xong cả hai phần việc; không merge.
- PR 1 số liệu: **#1573** nháp, `claude/quyet-13-12-so-lieu` đầu `0a6bea03465556686a1efeff6307ab546d4a1256` (gộp main 3d78af17 lúc 13/12 ~00:20Z để có #1576: ca web requests.spec:46 đỏ là của main #1564; số đo ở báo cáo trên cây b3612e34 / main 8d4f928b — main mới thêm xingguang, pauway PDF, nên điều phối đo lại top 30 nếu cần). Top 30: 1.125 / 1.126 y hệt, 1 đổi (IB2500001551 bỏ TM25 hạng 11).
- PR 2 xoá meikangsi-sichuan + panda-power: **#1574** nháp, `claude/xoa-2-ncc` đầu `4a59523d2442d99705ca95d0dea59ad9b832bb5a`. Top 30 1.126 / 1.126 y hệt.
- Đo đủ: spec-diff, build theo khoá, row-flags, tab-to-may-so (lệch 0), verify 0, quality không xấu, test suppliers 0 hỏng; Playwright 7 ca tải tệp hỏng y main (môi trường cloud).
- Báo cáo: `nghiem-thu/quyet-13-12-ncc.md` + `.tsv`.
- bruno (Khoa duyệt 13/12 ~08:55): **#1596** nháp `claude/vai-other-bruno` đầu `35a999a4684d113835a762f9cc10cba56fc405e3` (từ main cd0f559a): vai `other` ("Khác") ở schema / verify / discover / SUP_ROLE (bộ lọc màn NCC), `candidates` bỏ dòng NCC vai này. spec-diff 0, danh mục 0 khác, tab-to-may lệch 0, test 2.959 (0 hỏng), Playwright vai-other 1280 / 360 px qua. Top 30: 1.123 / 1.126 y hệt; 3 lượt đổi đều do dòng tháp đèn bruno ra (IB2300027073#2 hạng 1, IB2400365165#0 hạng 2, IB2400186078#0 hạng 16); ngoài top 30 bruno 7 → 0 lượt.
- Điều phối làm trên web: bấm Xoá hai NCC (`supdeleted`) trước / khi merge #1574; kiểm `specmatch/meikangsi-sichuan`. Chi tiết ở báo cáo.
- CI #1573: `spec-diff` xanh; `web` đỏ 1 ca `requests.spec.mjs:46` (bộ chọn Xuất xứ một dòng, theo phông) — ca của main: job web của #1564 và #1576 cũng đỏ ca này; cần sửa ở main (việc riêng). #1574: suppliers xanh.
- Bị chặn: send_message về điều phối (theo brief), chỉ báo qua tệp.
