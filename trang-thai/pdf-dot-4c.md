# pdf-dot-4c (PDF đợt 4, phần cuối)
- 2026-12-13 16:35 UTC: PR nháp **#1655** `pdf-dot-4c/khi` SHA **ecb0ee12** (repower-gas 4 tờ + jichai-huanneng 3 tờ, máy khí, CI xanh); **#1657** `pdf-dot-4c/gfe` SHA **b31fc2fe** (base `pdf-dot-4/pr1` #1646: gfe 24 nhóm nhiều bản nạp một, 43 nhóm khác số không nạp; CI đang chạy).
- Mục 2 (kingway / aj / rehlko): 0 dòng mới → không PR. Mục 3 shanhua: 47/50 tờ đã nạp từ 03/11 (n1001–1050), 3 link mới chữ giống hệt → không PR.
- Đang làm: top 30 (gốc main + gốc #1646 chạy, rồi hai nhánh); sau đó maverick / powerco (Khoa duyệt 13/12, tin điều phối 16:01).
- CÂU CHỜ điều phối (không gửi được send_message: phiên điều phối chạy trên máy Khoa, phiên cloud này bị chặn):
  1. maverick / powerco "giữ cùng n": bộ đọc tờ chỉ nhận n 1001–1999 / 20001–29999 (isSheetNo), n2001+ không. Đề xuất: bảng tờ mới n1001+ cùng URL, xoá bảng + tệp nguồn n2001+ cùng URL, liệt kê từng ô cũ ↔ mới. Chưa có trả lời thì làm theo đề xuất này.
  2. deman-power cùng dạng: 3 PDF dải đã có 456 bảng "Tìm NCC" n2001+; 7 PDF theo hãng trùng phần lớn (Ricardo 11 dòng + ~70 dòng chỉ ở PDF hãng). Đề xuất thay bằng catalog-text đủ cột + thêm dòng chỉ ở PDF hãng: cần Khoa duyệt.
- Báo cáo: `nghiem-thu/pdf-dot-4c.md` + `.tsv` (viết khi xong top 30).
