# buoc-5-truoc-khi-bat — trạng thái
- 2026-12-01 12:50Z: XONG mục 1–6. PR NHÁP #1299 (nhánh `buoc-5-truoc-khi-bat`, đầu b3466723), CI xanh, không merge, cờ không bật ở đâu.
- Báo cáo: `nghiem-thu/buoc-5-truoc-khi-bat.md` + 5 TSV (`.tsv`, `-dong`, `-top`, `-d1`, `-lech-cot`).
- Đo: cờ tắt = main 18fce841 từng byte (sha256 aa615112…); cờ bật all 1.115 dòng, top 30 139 ra / 136 vào, chưa giải thích 0.
- Bản chuẩn sai: mhiet S6R-PTA (và S6A3-PTA, S12A2-PTA cùng bảng n105, lệch một cột); không chắc: changchai 4G33, bison B5186F(E).
- Chờ Khoa: Q1 sửa catalog.js gán theo vị trí cột trước khi bật cờ; Q2 C6 giữ K3; Q3 ô gộp / khối khác (xem 30 dòng đầu báo cáo).
- Chưa thử với Supabase / web thật (cloud không có key).
- 12:55Z (theo tin điều phối): đã gộp origin/main 155604fa (#1294, #1296) vào #1299 → đầu 0eace628, test liên quan 460/460; ĐANG đo lại 4 lượt
  do-gop trên mã mới (cùng bidhist 09:34Z), xong cập nhật báo cáo. Số ở trên là của main 18fce841.
