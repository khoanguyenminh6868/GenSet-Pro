# Điều tốc 52 mã "cả hai" (dieu-toc-52, 14–15/12/2026) — PR #1698 NHÁP, đầu nhánh 959747bd
KẾT LUẬN: #1698 nay có G1 / G2 (phiên cũ) + G2 theo CHÍNH dòng + 3 tờ hãng tường minh (WP4.1D66E200 điện tử, 4BTAA3.3-G14 cơ khí,
  4Z3.0-G12 cơ khí) + C3 (dòng chào tự ghi rõ một loại, Khoa duyệt 15/12). Gộp main 4ba7e1f1. Test 3.418 qua / 0 hỏng, verify 0 lỗi.
  C1 2806C-E18TAG1A (Khoa đồng ý điện tử 15/12): CHƯA áp, bước riêng sau khi #1696 merge (tờ perkins[1020] ở #1696).
TOP 30 cuối (267 gói có yêu cầu điều tốc, 317 lượt, 0 lỗi hai bên, cùng bidhist tải 14/12 16:05 UTC, cùng `cn`):
  main 4ba7e1f1 ↔ 959747bd: 146 lượt / 128 gói đổi, 254 vào / 254 ra / 163 đổi điểm, 0 dòng không giải thích được.
  Dòng của động cơ đổi luật: +40 (249), −40 (42), −300 (89), 0 (291: vào / ra do dòng khác cùng lượt).
  #1704 (main 9e28380b → 4ba7e1f1) không đổi lượt nào (đo cả hai bên: 0 / 317).
RIÊNG C3 + 2 tờ mới (d588a461 ↔ b8e03f91): 46 lượt / 45 gói đổi, 76 vào / 76 ra / 29 đổi điểm, 0 không giải thích; +40 (76), −300 (20), 0 (85).
  Dòng −300 (20) — mọi dòng là ô của CHÍNH dòng (hay tờ hãng) ghi loại trái HSMT:
  - yongcai-elecmama 6BT5.9-G1 (8 dòng): n306 bảng "| YCM80DC | … | DCEC | 6BT5.9-G1 | … | Mechanical | UCI274C", HSMT điện tử.
  - gfe-power 1104C-44TAG2 (3) n1067 "Mechanical"; gfe-power 4B3.9-G11 (2) n1075 "Mechanical"; westinpower 1106A-70TAG2 n1114 "Mechanical";
    fg-wilson 1106A-70TAG2 n1035 "MECHANICAL" (tờ P165-5): HSMT điện tử.
  - hosem-power 1106A-70TAG2 n1007 "Electric", longkai-power WP2.3D25E200 n1123 "Electrical": HSMT cơ khí.
  - longkai-power 6BT5.9-G1 n1061 "mechanical speed governors": RỦI RO — câu mẫu lặp ở nhiều trang longkai (điều tra dieu-toc-hai-loai), 1 dòng.
  - ade-power 4BTAA3.3-G14 (2): theo tờ Cummins (cơ khí), dòng ghi "| Engine Governor | Mechanical", HSMT điện tử — tờ hãng, không phải C3.
C3 trên dữ liệu: 35 mã còn "cả hai"; 27 mã có dòng áp được: 259 dòng (điện tử 159, cơ khí 100); 2.095 dòng vẫn "cần xác nhận" (không ô / hai chữ /
  NCC mỗi trang một loại). 7 mã Xinchai (depco "Mechanical/ Electrical") + X3.3-G1 không dòng nào áp.
PHẦN 2 (điều tra 38 mã, 14/12): ngoài 3 tờ trên, không mã nào đọc được loại từ tờ hãng / NPP chính thức; mạng cloud chặn host hãng. Phiên máy Khoa
  (to-hang-4-dong-co) tìm thêm: 4BT3.9-G2 và Deutz BF4M / BF6M1013EC-G1 không có tờ → giữ "cần xác nhận".
  NCC ghi cả hai vì sao (48 cặp NCC × mã): mỗi trang một loại 26 (không áp C3), một ô hai chữ 15, cùng trang hai dòng mỗi dòng một loại 7 (acepow-fuan n104, áp C3).
  Bốn mã điều phối hỏi: 2806C (chờ #1696), BF4M2012C-G2 / 1104D-44TG2 / 4BT3.9-G2 (ô hai chữ một NCC) → C3 trả +40 cho dòng NCC khác tự ghi rõ.
CÂU HỎI: C1 / C3 / C4 Khoa đã đáp 15/12; C2 điều phối giao làm. Không còn câu mới (`cau-hoi/dieu-toc-52.md`).
Chi tiết: `nghiem-thu/dieu-toc-52.tsv` (bảng 52 mã; mọi dòng top 30 cuối; riêng C3; C3 theo mã và từng dòng áp).

---

## SHA và phép kiểm
- Nhánh: 41ffdfe3 (phiên cũ) → 6e526258 gộp main e7ffb411 → 8e3b89b8 / c1d64555 G2 theo chính dòng → 1929f154 WP4.1D66E200 → d588a461 gộp main 9e28380b → 7921f45e C3 → 8aa95e56 4BTAA3.3-G14 → b8e03f91 4Z3.0-G12 → 959747bd gộp main 4ba7e1f1.
- Tệp: `suppliers/spec-wants.mjs` (`ownHas`, `govOneKindSup`, trạng thái `row`, 3 mục `GOV_MAKER_LINES`), `suppliers/config-bot.mjs` (`own` của `scoreRow`, `ownRows` + nhánh `row` của `govChecks`, `rule: "gov-dong-chao"`), `suppliers/dieu-toc-doc-dung.test.mjs` (16 test), `suppliers/CLAUDE.md`, nguồn chép mới `sources/cummins-engines/1009.md`, `sources/sdec/2013.md` (chỉ tiêu đề + ô điều tốc, ghi rõ phiên máy Khoa đọc; tờ gốc ngoài git). Không đụng `cn/`, `spec-fields.json`, web.
- Tự chạy (cloud): `node --test suppliers/*.test.mjs` trên 959747bd: 3.420 / 3.418 qua / 0 hỏng (2 bỏ qua sẵn). `verify.mjs` (7921f45e; sau đó chỉ thêm 2 tệp sources) 438 bản ghi 0 lỗi. CI #1698 959747bd: server xanh, suppliers xem trang PR.
- Top 30: `do-gop.mjs`, cùng bidhist (lọc 267 gói `hintsOf(...).wants.governor` theo cây main hoặc nhánh; cây mới cho cùng 267), cùng `cn` (nhánh không đụng `cn/`). Khoá động cơ đổi luật = 67 động cơ của `dieu-toc-doc-dung.tsv` + WP4.1D66E200 + 38 mã "cả hai". bidhist ở scratchpad, không commit.
- Không tải được tờ Cummins ở cloud (lệnh tải bị từ chối quyền; không thử đường khác): câu 4BTAA3.3-G14 / 4Z3.0-G12 lấy nguyên văn từ báo cáo `nghiem-thu/to-hang-4-dong-co.md` của phiên máy Khoa.

## C3 cách làm (Khoa 15/12/2026)
- Chỉ trong trạng thái "cả hai" (sau tờ hãng G1 / G2 / 3 tờ mới). Ô thuộc dòng = cùng NCC + số nguồn (dòng / `also`), trừ ô trên dòng bảng KHÁC có nhắc mã.
- Áp khi: mọi ô của chính dòng ghi MỘT loại, và NCC của dòng ghi một loại ở mọi trang của mã (`govOneKindSup`: không ô hai chữ; hoặc mọi ô cùng một trang, mỗi ô trên dòng bảng có nhắc mã — acepow-fuan n104). NCC mỗi trang một loại (26 cặp) KHÔNG áp.
- Bước chọn: đúng HSMT +40, trái −300, lý do "điều tốc … (dòng chào <NCC> [n])", căn cứ `basis.governor.row`. Bước chấm: cấu hình mà mọi dòng của nó (động cơ + `suppliers[]`) ghi một loại → met / not_met, `rule: "gov-dong-chao"`, `govRow`, ghi đè agent; hai dòng của cấu hình ghi hai loại → vẫn confirm.
- Test ca áp (NCC một loại hai trang, acepow hai dòng, bước chấm) và ca không áp (NCC mỗi trang một loại, ô hai chữ, dòng không ô, acepow không chữ dòng, NCC có ô hai chữ ở trang khác, tờ hãng thắng, cấu hình hai dòng trái nhau).

## Phần 2 (14/12): nguồn hãng theo mã
- Repo: 23 / 38 mã không có trang hãng nào. Có trang, không chữ điều tốc: perkins[1035] 1104C-44TAG2 ("Fuel system | Rotary type pump"), perkins[1006] / [1007] (chỉ dòng công suất), perkins[114] (chung họ "They can also be electronically controlled"), perkins[2001] (họ 1106A, hệ nhiên liệu), yto[102] (ô "electronic governor" chỉ ở LR4B5-D). Có chữ: weichai-power[115] WP4.1D66E200.
- Web (cloud, WebFetch bị chặn DNS mọi host hãng): chỉ tóm tắt WebSearch, không dùng làm căn cứ. Không vào wincogen / elitechpower, không API tốn tiền, không 401 / 403 / CAPTCHA.
- (b) lý do theo NCC: "trang khác nhau" depco-power, voltgent, genlitec, gfe-power, kaihua-genset, sanq-power, pauway-tianjin, ade-power; "ô hai chữ" depco Xinchai 7 mã, longkai-power, fdk-energy, pauway-tianjin "机械/电子式", genlitec n453; "cùng trang hai dòng" acepow-fuan n104.
