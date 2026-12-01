# sua-cot-chep-lech
- 2026-12-01 (UTC): XONG phần sửa; nhánh `cot-chep-lech` đã push, đầu nhánh 00bb0c6b (từ origin/main 155604fa). KHÔNG mở PR (đủ 3 PR sửa catalog.js; chờ điều phối bảo).
- Áp 119 ô-mục gói 2 (victory dung tích 3 + dầu 14; agestar dims/weight 64 + n110 33 + GW 5) + `dropalt` cho 6 dòng đầu phát mức A. Không mục nào dừng.
- spec-diff: 156 bản ghi đổi (150 đổi + 6 alternator mất), 0 thêm, 0 đảo vai; disp/cyl/bore không đổi ngoài 3 WP4D66. Mất hẳn: oil WP4D118E200; 3 cặp agestar mất hẳn: 6CTA8.3-G2→ASG274H, KTA19-G2→ASG444D, KTA19-G3→ASG444E.
- Đã chạy: verify 0 lỗi, quality --check, node --test (cand-*, dung-tich-285, geo-vote*, spec-readers, catalog-luu-ncc, fuel*, cot-chep-lech mới). Chưa chạy: CI, Playwright, do-gop top 30, dựng spec_std thật.
- Báo cáo: nghiem-thu/sua-cot-chep-lech.md. Chờ điều phối: đo top 30 (đầu phát −40/−80 ở dòng agestar 3 cặp) rồi bảo mở PR.
