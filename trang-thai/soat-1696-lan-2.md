# soat-1696-lan-2 (phiên con soát độc lập lần 2 PR #1696 Perkins 87 tờ) — 2026-12-15T01:15Z
- Xong: KHÔNG ĐẠT tại `098dc9b875a03d93af7c1d6840f9e3146ab1183b` (đúng SHA brief). Gộp thử main `3a2aca37bccf705404ac09363e3b03da34e278d1` → `af61b0e8ad8a47d4577a72f303f4d531de81be71`: merge sạch.
- Luật + số đo ĐÚNG: 3.613 dòng loại mới phân loại lại toàn bộ bằng script riêng: 3.613 ĐÚNG, 0 SAI, 0 NGHI (327 dữ liệu tờ, 2.848 luật Perkins, 438 hãng khác); 11 mở đều IB2400562787#0 (HSMT 18,2:1); 0 gói xuống < 5 ứng viên; 100 yêu cầu nén + 89 dung tích / xi lanh đọc đúng; top 30: 117 lượt, 0 dòng chưa giải thích.
- Lỗi chặn B1 (không phải lỗi luật): sau gộp main, `suppliers/so-hang-con-thieu.test.mjs` (#1725) hỏng 2 ca + spec Playwright `so-hang-con-thieu` hỏng 2 (1103A-33TG1: tờ n1070 thêm "10.2 (2.7)" và "kW" cạnh "10.2 litres" / "kWm"); main qua hết. Sửa test-only, không đổi top 30.
- Kiểm cây gộp: verify 438 / 0 lỗi (cảnh báo y main); quality --check ổn; test 3.786 ca: 2 hỏng (B1); web/api 239 / 239; Playwright 440 / 448 (6 hỏng cả ở main, môi trường cloud).
- Báo cáo: `nghiem-thu/soat-1696-lan-2.md` + `soat-1696-lan-2-loai.tsv`, `-top30.tsv`, `-theo-dong-co.tsv`. PR #1696 chưa merge (không đụng).
- Câu chờ Khoa: `cau-hoi/soat-1696-lan-2.md` C1 (bản tin Volvo chung nhiều mã), C2 (nhãn kW / kWm) — đều không chặn.
- Việc tiếp: tác giả sửa B1 (test-only), soát nhanh lại; không cần đo lại top 30 nếu không đổi dữ liệu / mã đọc. Không bị chặn.
