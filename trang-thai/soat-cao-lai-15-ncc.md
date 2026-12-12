# soat-cao-lai-15-ncc — soát độc lập 5 PR cào lại 15 NCC (phiên con, không sửa PR, không merge)
- 2026-12-12 ~17:40 UTC: XONG. #1511 ĐẠT (d56fdf7e) · #1500 / #1504 / #1503 / #1506 KHÔNG ĐẠT (e8984094 / 9c96468a / a3b0c83e / 65f45861, SHA không đổi so với lúc giao).
- Lỗi chặn: (1) quyết định Khoa 12/12 chưa áp (koten n106, elitech n162 D1105, powerzoo n169, acepow n112 APN-25); (2) #1500 + main cba3c857 (đã có #1524) → 2 test hỏng
  `bo-doc-4-ncc.test.mjs` (đọc koten n108, #1500 bỏ n108); (3) gộp: chỉ xung đột `quality-baseline.json` (#1503, #1506), sinh lại baseline sau mỗi merge.
- Mất / đổi: 0 model mất; số cũ chỉ đổi ở ettes n105 + acepow n127; nên sửa: elitech n1001 → n203, Hz lẫn 6 bản ghi, acepow n181 / n231 CA6 mang số 4 xi lanh, 147 dòng hình học zhengchi / aoke.
- Top 30 (main 3bcb7a25, 1.083 lượt): đổi tập 8 / 362 / 818 / 789, gộp 917; 11 lượt chưa giải thích (1 dòng mỗi lượt).
- Báo cáo: `nghiem-thu/soat-cao-lai-15-ncc.md` + `.tsv` (99 dòng) + `-top30.tsv`. Câu chờ Khoa: 5 câu cuối báo cáo (koten n108, 19 trang koten / camda sau #1524, Hz 6 trang, dropspec acepow CA6, elitech n1001).
- Bị chặn: không. Tiến trình nền: không còn.
