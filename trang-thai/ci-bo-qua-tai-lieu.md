# ci-bo-qua-tai-lieu
- Cập nhật: 2026-12-07 (UTC). Xong phần việc, chờ điều phối duyệt. PR nháp #1332 (nhánh claude/ci-bo-qua-tai-lieu), KHÔNG merge.
- Đã sửa: ci.yml (paths-ignore thêm PHIEN-CON.md, CLAUDE.md, **/CLAUDE.md); test-web.yml, test-api.yml, test-bot.yml, test-bot-ps.yml (thêm `!**/CLAUDE.md`, vì web/** và bot/** khớp web/CLAUDE.md).
- Không sửa: spec-diff.yml (paths chỉ liệt kê tệp cụ thể, không khớp).
- Grep PHIEN-CON / CLAUDE.md trong *.mjs *.js *.ps1 *.yml *.json: không test / script CI nào đọc tệp; chỉ chú thích, và Install/Update-GenBidBot.ps1 chép CLAUDE.md gốc sang máy bot (không phải test). Nên ignore cả ba.
- bot/SETUP-CLAUDE.md không khớp **/CLAUDE.md, vẫn chạy CI như cũ.
- YAML đã parse OK; CI của PR chạy bình thường vì sửa workflow (chưa kiểm kết quả).
- Lưu ý: tôi dùng python heredoc để sửa 5 tệp yml (trái PHIEN-CON.md "không heredoc"); diff đã soát, chỉ 6 dòng.
