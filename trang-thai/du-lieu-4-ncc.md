# du-lieu-4-ncc — cập nhật 2026-12-13 ~00:55 UTC
- XONG: PR NHÁP **#1567** (`data/du-lieu-4-ncc`, đầu nhánh a52a5517b11a1a1134b77edfe614cc8d0041cb77, đã gộp main 4554e698 gồm #1506, #1564). Không merge.
- koten 18 trang + camda (46 + 17 trang mới, TABLE_CAPTIONS +18) lấy bản cào mới, giữ n theo URL; powerpack / pingchang không có chữ mới → 0 đổi; powerzoo 14 trang n cũ URL mới.
- Bỏ hẳn ettes EC-150N5 (n106–118) và elitech EPS125IZA-3S (n163); elitech n174 "Baudouin 12M26" bỏ khoá (drop dòng), 27 mã thật họ 12M26 y hệt.
- Đo đủ (trên main 4554e698): 73.417 → 73.529 bản ghi, 32 đổi (chỉ thêm ô koten), model mất chỉ EPS125IZA-3S + EPS1100WC-3S; 238/238 khớp chữ nguồn; verify 0, test 2.949/2.951 (2 bỏ qua) 0 hỏng, spec-diff đảo vai 0→0, tab-to-may-so 0, quality đạt.
- Top 30 (1.116 lượt): 7 đổi tập (camda 4, elitech 1, cgm 2 do bỏ khoá 12M26), 0 đổi thứ tự. CI tại a52a5517: suppliers / spec-diff / server xanh; web hỏng 1 test giao diện của #1564 (requests.spec.mjs bộ chọn Xuất xứ) — cùng lúc hỏng ở ≥ 6 nhánh khác, PR không đụng web/index.html.
- Báo cáo: nghiem-thu/du-lieu-4-ncc.md + .tsv. 3 câu chờ Khoa (EPS1100WC-3S mất theo dòng 12M26; camda n160 trống Hz; cgm IB2300080302#0).
- Nhánh thu-cao/* không xoá. send_message bị chặn theo brief: chỉ báo qua tệp.
