# loc-dong-co-cs — 2026-12-15 ~02:40 UTC
- XONG: PR nháp **#1741** `feat/loc-dong-co-cs`, đầu **786b61e8165fe9deb1a034e32830acbc9e81ebac** (nền main 646093a0). CI XANH: web, khong-cat-chu, suppliers, api, server. Mergeable clean. Ngừng đẩy.
- Khoa duyệt 15/12 C1–C3 theo đề xuất. C1 đã có trong #1741 (bỏ luật 3 dòng, test 1280 kiểm ≤ 4 dòng) — không cần sửa thêm.
- VIỆC CÒN LẠI (giao phiên mới, phiên này dừng vì context dài):
  - C2: bản chuẩn giữ chữ "Tier" / "Stage" khi không có thang (`levelsOf` của suppliers/spec-standard.mjs bỏ `text`; thêm cờ chữ, không gán thang) + bảng `emisStdIds` (web/loc-dong-co.js) ra "?tier" / "?stage" như đường NCC. Đo lại 4 động cơ Lister Petter (LP612G3, TR2, LP625EG3, LP665EG4) + loc-dong-co-so.mjs; xét bot có đọc khí thải bản chuẩn không (std-engine.mjs) trước khi đổi.
  - C3: ô lọc làm mát (15 động cơ) / nạp khí (13) / khởi động (4) theo tờ hãng khi KHÔNG NCC nào ghi nhóm đó — như `sheetEmis` của withMakers (nhánh "không có nhóm"); sheet đã có 4 trường trong MAKER_SHEET. Thêm vào loc-dong-co-so.mjs (`withMk`) và chạy `loc-dong-co-cs.spec.mjs` (không mất chữ).
- Báo cáo `nghiem-thu/loc-dong-co-cs.md`. Câu hỏi `cau-hoi/loc-dong-co-cs.md` (Khoa đã đáp, điều phối đổi dấu).
