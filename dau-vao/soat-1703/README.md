# Công cụ soát #1703 (tự viết, 14/12/2026)
- `fuzz.mjs <cây mã> <số ca> <hạt> [dense]`: sinh dữ liệu ngẫu nhiên, in JSON mỗi ca (top, đạt nén, thứ tự đảo); `cmp.mjs <a.jsonl> <b.jsonl>` so hai cây.
- `rieng.test.mjs`: `WT=<cây mã> node --test rieng.test.mjs` (6 ca riêng).
- `dogop-sel.mjs`: bản `suppliers/do-gop.mjs` có thêm `met` / `req` / `flags` (comprMet) và biến `SEL=<tệp id>` chỉ chạy các lượt liệt kê.
- `gopcmp.mjs <goc.json> <nhanh.json> [tsv] [ra.json]`, `selcmp.mjs <sel-goc> <sel-nhanh> <ab.json>`: so kết quả đo top 30.
Bidhist (chữ HSMT) KHÔNG commit; tải bằng `do-gop.mjs --save-bidhist` (14/12/2026 19:11Z, hash d735ea70…).
