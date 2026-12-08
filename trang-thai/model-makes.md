# model-makes (phiên con cloud: sửa #1369 theo soat-1369.md + PR riêng xuất xứ tên hãng mới)
- 2026-12-08 UTC, phần 1 XONG: PR NHÁP #1369 (nhánh model-makes), đầu **761bb94c** (sửa e82c9e4d + gộp main bb6c3265 / #1371). Không merge.
- Sửa 4 lỗi soát: bỏ R-50-4 ← Leroy-Somer, C13 ← FPT, YC6C935N-D30 ← SDEC (616 mục); madeChecks G7 / G20 bỏ hãng origin:false → "cần xác nhận", không "không đạt" (+ test, đỏ trên mã cũ).
- verify 0 lỗi; test suppliers 2.484 (0 lỗi, 2 bỏ qua), spec-norm 207 / 207; quality --check không xấu đi.
- check-all (21 configmatch, mọi check mọi cấu hình): main ↔ PR cũ ↔ PR mới giống từng byte.
- Top 30 (995 lượt, cùng bidhist 08/12): PR cũ → PR mới đổi đúng 1 lượt (IB2400562787#0: rcg R58GE/R504 230 → 150 ra hạng 23, bobig vào hạng 30); C13 cat-tianjin −60 ở 33 lượt ngoài top 30. main → PR: 250 lượt, 276 vào / 274 ra, hạng 1 đổi 7 (như soát).
- Phần 2 XONG: PR NHÁP #1377 (nhánh xuat-xu-hang-moi, đầu d3efa57d, base model-makes). MAKE_ORIGIN 22 tên có nguồn trang chính hãng; Kaipu (403) và 3 nhãn riêng trống. verify / test / quality sạch, check-all giống byte; top 30: 17 lượt đổi, đều giải thích. Báo cáo nghiem-thu/xuat-xu-hang-moi.md (+ .tsv).
- Chờ Khoa: Q1 soát #1369 (19 mã kiểu Perkins của changsong: đề xuất khoá theo NCC) — chưa làm; Q1 #1377 (6 hãng trang chỉ ghi tỉnh / bang, không tên nước: đề xuất giữ).
