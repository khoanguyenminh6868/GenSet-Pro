# Điều tốc 52 mã "cả hai" (dieu-toc-52, 14/12/2026) — PR #1698 NHÁP, đầu nhánh c1d64555
KẾT LUẬN PHẦN 1: G1 / G2 đã có từ 41ffdfe3 (phiên cũ). Phiên này: gộp main e7ffb411 (#1685), sửa G2 "dòng ghi ngược tờ hãng" theo CHÍNH dòng
  (trước: cả NCC), 2806C-E18TAG1A KHÔNG thêm (tờ không chữ governor). Test 3.400 qua / 0 hỏng, verify 0 lỗi, 0 dữ liệu đổi.
  Top 30 main ↔ c1d64555 (267 gói / 317 lượt, 0 lỗi): 128 lượt / 113 gói đổi, 184 vào / 184 ra / 149 đổi điểm, 0 dòng không giải thích.
KẾT LUẬN PHẦN 2 ("có cách nào đọc đúng loại không"): với nguồn hiện có, KHÔNG cho 37 / 38 mã. Chỉ WP4.1D66E200 đọc được từ trang hãng
  (weichai-power[115] "WP4.1D66E200 | 4 | 105×118 | Electronic Governor", đã ở repo nhưng bảng cột dọc chưa thành fact tờ hãng).
  Web: mạng môi trường cloud chặn mọi host hãng (perkins.com, scene7.com, cummins.com, mart.cummins.com, weichaipower.com, fawde.com,
  ytocorp.com, sdeciepower.com, deutz.com, dbg.co.th…: DNS, không phải 401/403) → chỉ có tóm tắt WebSearch, không trích nguyên văn được.
  Dấu vết cần mở tờ khi được phép: 4BTAA3.3-G14 (tờ G-Drive "mechanical governing … RSV governor"), BF4M/BF6M1013EC (catalogue Deutz 1013:
  cơ tiêu chuẩn, EMR tuỳ chọn, cả series), 4Z3.0-G12 (trang SDEC: G12 "m-FIP" = bơm, không phải điều tốc), 4BT3.9-G2 (bản DCEC đăng lại
  "GAC governor", không ghi loại). Không kết luận từ các dấu vết này.
(b) NCC ghi cả hai loại vì sao (48 cặp NCC × mã trên 38 mã): trang khác nhau mỗi trang một loại 26 (bán hai bản HOẶC tự mâu thuẫn — không
  phân biệt được nếu không có tờ hãng), một ô hai chữ 15, cùng trang hai dòng mỗi dòng một loại 7 (acepow-fuan n104, bán hai bản thật).
  Dòng chào: 2.450 dòng của 38 mã; 332 dòng tự ghi rõ MỘT loại (điện tử 193, cơ khí 139) ở 31 mã; 15 dòng ghi hai chữ; 2.103 dòng không ghi.
  7 mã Xinchai (depco-power) chỉ có ô "Mechanical/ Electrical": không dòng nào ghi một loại.
(c) Đo thử luật "dòng tự ghi rõ một loại → loại của chính dòng; dòng hai chữ / không ghi / ngược tờ → cần xác nhận" (KHÔNG đẩy mã;
  c1d64555 + công tắc tạm): 31 / 38 mã có dòng giải được (332 dòng). Top 30: 48 lượt / 46 gói đổi, 89 vào / 89 ra / 29 đổi điểm, 0 không giải thích;
  dòng của mã đổi: +40 (88), −300 (22: 6BT5.9-G1 12, 1104C-44TAG2 3, 1106A-70TAG2 3, 4B3.9-G11 2, WP2.3D25E200 1, X3.3-G1 1), 0 (97, vào / ra).
  Theo mã (số gói): 1104C-44TAG2 12, 6BT5.9-G1 11, 1106A-70TAG2 7, 4BT3.9-G2 7, 1106A-70TAG3 6, 1106A-70TG1 4, LR4M3L-D 4, 2806C-E18TAG1A 4, còn lại ≤ 3.
  RỦI RO: (1) tin ô của MỘT NCC ngay cả khi NCC đó ghi loại kia ở trang khác cùng mã (26 cặp "trang khác nhau": có thể là chép nhầm, không phải
  hai bản) — dòng sai thì −300 / +40 sai; (2) 22 dòng −300 là dòng NCC tự ghi loại trái HSMT (đúng nếu ô đúng); (3) ô "dòng" ở trang một động cơ là
  ô của cả trang, nên luật thật ra là "theo trang", không tách được hai bản nếu NCC ghi cả hai trên một tờ.
4 mã điều phối hỏi thêm (mất điểm +40 → 0 vì luật "cả hai"): 2806C-E18TAG1A (fdk-energy n1100 "Electric/Mechanical"), BF4M2012C-G2 (genlitec n453
  "Mechanical Governor Speed Droop: 4–5%; Electronic Governor Speed Droop: 0–3%"), 1104D-44TG2 (pauway-tianjin n1198 "机械/电子式"),
  4BT3.9-G2 (longkai-power n1052 "Mechanical/Electrical"): cả bốn là ô hai chữ của MỘT NCC, không có tờ hãng ghi loại → giữ "cần xác nhận";
  luật (c) trả +40 cho dòng của NCC khác tự ghi điện tử (4BT3.9-G2 33 dòng điện tử / 0 cơ khí).
CÂU CẦN KHOA (`cau-hoi/dieu-toc-52.md`):
  C1 (chặn #1698 phần 2806C): 2806C-E18TAG1A tờ perkins[1020] "Mechanically operated unit fuel injectors with electronic control" + "Engine ECM, engine
     mounted ü" — coi là tờ hãng ghi điện tử (như MEUI 2206A / 2506A Khoa duyệt) không? Đề xuất: đồng ý, khi #1696 đã merge.
  C2: thêm câu tường minh weichai-power[115] WP4.1D66E200 "Electronic Governor" vào GOV_MAKER_LINES (G2). Đề xuất: đồng ý.
  C3: áp luật (c) không? Đề xuất: CHỈ cho dòng của NCC KHÔNG tự mâu thuẫn (NCC đó ghi một loại ở mọi trang của mã) — loại 26 cặp "trang khác nhau".
  C4: mở mạng cho host hãng (danh sách trên) để đọc tờ nguyên văn? Đề xuất: mở một phiên có quyền host, đọc 4 dấu vết trước.
Chi tiết, bảng 52 mã, mọi dòng top 30: `nghiem-thu/dieu-toc-52.tsv`.

---

## SHA và phép kiểm
- Nhánh: 41ffdfe3 → 6e526258 (gộp main e7ffb411) → 8e3b89b8 (G2 theo chính dòng: NCC + số nguồn) → c1d64555 (bảng nhiều dòng: theo chữ dòng). Tệp: `suppliers/spec-wants.mjs` (`ownHas`), `suppliers/config-bot.mjs` (`own` của `scoreRow`, `ownRows` của `govChecks`), `suppliers/dieu-toc-doc-dung.test.mjs` (+1 test).
- Tự chạy trên c1d64555 (cloud): `node --test suppliers/*.test.mjs` 3.402 / 3.400 qua / 0 hỏng (2 bỏ qua sẵn); `verify.mjs` 438 bản ghi 0 lỗi. CI #1698: xem trang PR (chưa xong lúc ghi).
- Top 30: `do-gop.mjs` cây main e7ffb411 và cây c1d64555, CÙNG bidhist (tải 14/12 16:05 UTC, lọc 267 gói có `hintsOf(...).wants.governor` theo cây nào cũng được; hai cây cùng 267), cùng `cn` (nhánh không đụng `cn/`). Khoá động cơ đổi luật = 67 động cơ của `dieu-toc-doc-dung.tsv`. bidhist ở scratchpad, không commit.
- Đo thử (c): cây c1d64555 + sửa tạm `govStateOf` (công tắc `SIM_ROW=1`: trạng thái `both` mà ô của chính dòng chỉ một loại → loại đó), so với c1d64555. Không commit, không đẩy.

## Phần 1: G2 theo chính dòng
- Trước: `own` = mã NCC → NCC có MỘT trang ghi ngược tờ thì MỌI dòng của NCC đó "cần xác nhận". Nay `own` = [{ supplierId, n: [n, ...also], line }]; ô thuộc dòng khi cùng NCC + số nguồn, trừ ô nằm trên dòng bảng KHÁC có nhắc mã động cơ (acepow-fuan n104 hai dòng "… WP10D200E200 … | Mechanically" / "… | Electronic"). Bước chấm: dòng động cơ của cấu hình (`engine.src`) + `suppliers[]` có số nguồn; mục không số nguồn → cả NCC như cũ.
- 2806C-E18TAG1A: đọc bản tờ ở #1696 (perkins[1020], scene7 CM20200225-5a6fa-fae96, PN3232/02/20): không có "governor" / "governing" / "isochronous"; có "Mechanically operated unit fuel injectors with electronic control combined with carefully matched turbocharging…" và "| Engine ECM, engine mounted | ü | ü | ü | ü". Brief: chưa rõ thì hỏi, không suy → C1. #1696 chưa merge nên tờ chưa có ở main.

## Phần 2: (a) nguồn hãng theo mã (bảng đủ ở TSV phần 1)
- Repo: tìm mọi trang của NCC vai `engine_maker` nhắc đúng mã (khoá ký tự, cho phép - . / dấu cách). 23 / 38 mã không có trang hãng nào. Có trang nhưng không chữ điều tốc: perkins[1035] 1104C-44TAG2 (dbg.co.th, tờ Perkins 1714/10/06: "Fuel system | Rotary type pump", không dòng governor), perkins[1006] / [1007] (bản lưu chỉ dòng công suất), perkins[114] ("They can also be electronically controlled" — chung họ 1104), perkins[2001] ("option of mechanical and common rail fuel systems" — họ 1106A), yto[102] (ô "… electronic governor" chỉ ở dòng LR4B5-D; dòng LR4M3L-D không ô kiểu; cùng nhóm có LR6 6 xi lanh nên ô không là của cả series). Có chữ: weichai-power[115] WP4.1D66E200 "Electronic Governor".
- Web (WebSearch được, WebFetch bị chặn DNS mọi host hãng, nên không ghi gì là nguyên văn): Perkins 5 mã không thấy; Cummins: 4BTAA3.3-G14 tóm tắt "mechanical governing with RSV governor" (tờ G-Drive, không mở được), 6BT5.9-G1 bản DCEC "Governor Regulation: ≤8%" (không ghi loại; "A/RSV Mechanical" ở dòng hệ nhiên liệu), 4BT3.9-G2 "GAC governor" (bản DCEC trên host không chính thức), 4B3.9-G11 scribd "BYC PB/Electronic Governor" (có thể là 4BTA3.9-G11, mã khác); Deutz 1013 genset catalogue (cả series); Weichai WP2.3 / WP12 / WP4D100, FAWDE, Xinchai, LR4M3L-D: không thấy. Không vào wincogen / elitechpower, không dùng API tốn tiền, không gặp 401 / 403 / CAPTCHA.

## (b) Lý do theo NCC (TSV phần 1 cột cuối, phần 4 từng dòng)
- "trang khác nhau" 26 cặp: depco-power (BF4M2012, BF4M2012C-G1, BF6M1013EC-G1, BF4M1013EC-G1, LR4M3L-D, 4DX21-53D, 1106A-70TAG2), voltgent (4DW81-23D / -28D, 4DW91-29D / -38D, 4DX21-53D, 1104C-44TAG2), genlitec, gfe-power, kaihua-genset, sanq-power, pauway-tianjin, ade-power (X3.3-G1, 4BTAA3.3-G14). voltgent VFxx-6 / VFxx-6E là hai bản (điều tra trước); còn lại chưa phân biệt được bán hai bản hay chép nhầm.
- "ô hai chữ" 15: depco Xinchai 7 mã "Mechanical/ Electrical", longkai-power 4BT3.9-G1 / -G2 / 4B3.9-G11 / WP2.3D40E200 "Mechanical/Electrical", fdk-energy, pauway-tianjin "机械/电子式", genlitec n453.
- "cùng trang hai dòng" 7: acepow-fuan n104 (mỗi tổ máy hai dòng "Mechanically" / "Electronic") — bán hai bản thật; với luật theo chữ dòng mỗi dòng một loại.

## Thứ tự / phạm vi đã giữ
- Không đổi dữ liệu, không thêm trường, không gộp mã gần giống, không suy từ bơm cơ / ECM N/A / số đông NCC.
