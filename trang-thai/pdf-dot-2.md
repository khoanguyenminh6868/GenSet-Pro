# pdf-dot-2 (penlucky + long-gen + uleengen + mecca)
- 2026-12-13T11:50Z (phiên pdf-cgm-italia, theo điều phối): SỬA XONG theo soát #1626. PR nháp #1626 `pdf-dot-2/bang`, SHA cuối **c7839e7947f01c622733ad0dac2b0cf3ac76de81** (đã gộp origin/main f2d0f8cf), CI xanh (web, spec-diff, server, suppliers), gộp được. Không merge.
- Sửa (bb76ed7f): (1) `uleenGF` "| STAMFORD" + "| TECHNOLOGY ALTERNATOR/ | 274C" (UC100GFS) → hãng TRỐNG, test đổi; (2) `drop` tường minh của `uleenGF`: n1007 UY200GFS YC6MK350L-D20 bỏ ô nén "| Compression Ratio | 17.5:1" (5 NCC ghi 16.8:1); JE493DB-03 18.2:1 GIỮ. Gộp main: hai bên cùng chèn khối tờ một chỗ → giữ cả hai.
- Kiểm (c7839e79): verify 0 lỗi · test 3.132 đạt / 0 lỗi · spec-norm 251 · quality qua · tab-to-may-so 0 lệch · spec-diff CI 0 đổi / 1 mất / 46 thêm, đảo vai 0.
- Top 30 phần sửa (6e1688ec ↔ bb76ed7f, 1.129 lượt): 10 lượt đổi, 47 vào / 33 ra, 0 chưa giải thích. YC6MK350L-D20 ra 12 dòng (các lượt soát nêu) — lại bị loại theo nén. 274C vào 19 dòng / 4 lượt (IB2300030889, IB2300165112, IB2400299108#2, IB2500327119#1): điểm không đổi (284), trước bị trần nhóm theo hãng (Stamford) đẩy ra; chưa dò tới hàm trần. Còn lại ranh top 30. `nghiem-thu/pdf-dot-2-sua-top30.tsv`.
- Câu chờ Khoa: (a) nén YC6MK350L-D20 đang bỏ theo đề xuất soát; (b) JE493DB-03 giữ; câu 1–4 cũ của báo cáo pdf-dot-2. Bị chặn: không.
- Báo cáo: `nghiem-thu/pdf-dot-2.md`, soát `nghiem-thu/soat-1626.md`.
- 12:48Z: đầu nhánh nay 857645c3 ("Merge branch 'main' into pdf-dot-2/bang", gộp d30303d0 #1633) — KHÔNG do phiên này đẩy; nội dung sửa của phiên = c7839e79.
