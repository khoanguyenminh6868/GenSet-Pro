# PDF đợt 1b — sanq-power, hosem-power, superwatt-swt, agg-power (+ chữ đã tách của powerzoo và 8 NCC đợt 2) (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Việc (Khoa duyệt 13/12/2026): đọc tờ PDF có lớp chữ. Phần 1 xong 4 / 5 NCC (4 PR nháp); powerzoo và phần 2 (8 NCC catalogue) CHƯA làm — bàn giao ở cuối tệp (bộ nhớ phiên tới ngưỡng).
- Tải + tách chữ: CẢ 13 NCC trên GitHub Actions, nhánh `pdf-dot-1b/tai` (b1dd6bb4; max-parallel 4, 2 s / yêu cầu, robots.txt, chỉ chữ): 0 lần 401 / 403 / 429 / CAPTCHA. sanq 185, hosem 66, agg 632, superwatt 82 (+1 lỗi tách), powerzoo 801 (đã bỏ trùng CDN), long-gen 4, mecca 1, cgm 7, penlucky 2, uleengen 8, tecnogen 4, generatordieselchina 3 (+1 404, 3 không phải PDF), taihai 50 (+1 404, 2 lỗi tách).
- 4 PR nháp, base `pdf-dot-1/kaihua` (#1552), KHÔNG merge:
  - #1571 sanq — `pdf-dot-1b/sanq` c31dda510b70cf135a01df1ebf9e1d00273824e9 — **180 tờ nạp**.
  - #1572 hosem — `pdf-dot-1b/hosem` 77915233b647e3e9414d84a5d2057b420acc07ef — 9 nạp, 38 chờ.
  - #1577 superwatt — `pdf-dot-1b/superwatt` 680d954709cadd6d87525a76d1a18240c1357b9c — 29 nạp, 35 chờ.
  - #1578 agg — `pdf-dot-1b/agg` edbb3c8d1435cc62067a0257376a11a4dcfffe20 — 32 nạp, 549 chờ.
- "Chờ" = tờ của model chưa có trên web hoặc khác động cơ web: luật nạp (Khoa đã quyết) do phiên "PDF đợt 1: bổ sung theo câu 8" làm ở hạ tầng chung, CHƯA vào main → chưa nạp, liệt kê đủ ở `pdf-dot-1b.tsv` (loại "cho: …"). Tổng chờ: 622 tờ (sanq 2, hosem 38, superwatt 35, agg 549).
- Mã kiểm riêng (không dùng bộ đọc; mọi dòng rows có trong chữ tờ, mọi giá trị có nguyên văn trong chữ của ĐÚNG tờ): sanq 8.007 giá trị · hosem 383 · superwatt 554 · agg 875 → **0 thiếu** cả 4.
- spec-diff (gốc `pdf-dot-1/kaihua`): **0 đổi** cả 4. Mất: sanq 147 (MỌI bản ghi đầu phát rác "CSAC22.2-100, AS1359" của bộ đọc cũ), hosem 2 (bản đọc cũ của tờ A-P2000), superwatt 0, agg 0. Thêm: 357 / 17 / 29 / 32. Đảo vai 0; chuẩn hoá 0; NCC khác 0 bản ghi đổi.
- verify 0 lỗi cả 4 · tab-to-may-so 0 lệch (sanq) · test toàn bộ suppliers + spec-norm 0 lỗi (sanq; 3 nhánh kia chạy test mới riêng 3 / 3) · quality: sanq viết lại mốc (voltage thiếu đơn vị 12,8 → 17,7 %), 3 nhánh kia --check qua.
- Độ phủ 26 trường (doc tổ máy): sanq 7 → 10 · hosem 11 → 11 · superwatt 9 → 12 · agg 2 → 10. Model: sanq 425 → 424 (mất "SQC315(S)" rác của bộ đọc cũ), còn lại không đổi.
- Top 30 Gợi ý (cùng bidhist 988 gói / 1.126 lượt, gốc `pdf-dot-1/kaihua`): sanq 523 · hosem 83 · superwatt 69 · agg 34 lượt đổi — MỌI dòng đổi xếp được nguyên nhân (dòng mới của tờ, động cơ / đầu phát có tờ, ranh top 30 bị đẩy / kéo trong lượt có dòng có tờ đổi, chỉ đổi chỗ): **0 dòng chưa giải thích**.
- Sửa hạ tầng chung (có ở cả 4 PR, giống hệt): `mergeRepeats` không gộp bản ghi của hai tờ `parts` khác nhau (`partsSheet` + NCC#n trong khoá). Lỗi bắt được ở sanq: hai tờ cùng in "SQP10（S）" khác động cơ, cùng đầu phát → số tờ này sang tờ kia (45 giá trị). pauway / voltgent / kaihua: 0 bản ghi đổi. sanq thêm: luật tiêu hao nhận "Liter/H".
- Thứ tự gộp gợi ý: sau #1544 → #1546 → #1552; bốn PR này cùng sửa `mergeRepeats` / `partsRecords` (một dòng giống hệt) và cùng chèn khối `SHEET_FORMATS.push` sau kaihuaKH → gộp tay "giữ cả hai khối"; `quality-baseline.json` chạy lại `--write-baseline` sau khi gộp xong.
- Câu cần Khoa quyết (đề xuất kèm theo): xem "Câu hỏi cho Khoa" cuối tệp (4 câu).
- Bảng chi tiết: `nghiem-thu/pdf-dot-1b.tsv` (ncc, loai, url_hoac_n, to_may, dong_co, chi_tiet), 881 dòng.

## 1. sanq-power (#1571)
- Một mẫu `sanqSQ`. Tên tổ máy = phần trước "（S）" (175 / 176 tờ in "（S）", web không; dòng web có link tới tờ ghi tên không "（S）"). Công suất chỉ nhận khi đầu trang = dòng định mức (4 số + Hz).
- Không nạp: SQP15 403D-11G (khác động cơ web), SQC715 (đọc ra "NR2" từ "QSKTAA19-G4 NR2": ô hai mã, web cũng ghi thêm), 2 tờ SQC95 / 6BT5.9-G2 cùng khớp web, 1 không đúng mẫu.
- Bỏ (luật): 7 tờ đầu trang ≠ dòng định mức; 4 tờ kW / kVA đảo ("176KVA/220KW"); 3 khối lượng > 60 kg/kVA (bản vỏ tổ máy 10–12 kVA); 2 tờ hình học xi lanh lệch; 4 kW động cơ < kW tổ máy; 2 tiêu hao 0,13 L/kWh; 10 ô không đúng dạng.
- Top 30: 1.100 dòng động cơ + đầu phát có tờ, 736 động cơ, 484 đầu phát, 11 dòng sanq, 789 ranh, 99 lượt chỉ đổi chỗ.

## 2. hosem-power (#1572)
- Mẫu `hosemA` (47 / 66; 19 là tờ động cơ Cummins FR…). Đơn vị ở ô riêng → số nguyên văn + `unitCell`. Bảng điện áp phải khớp ESP / PRP đầu trang (60 Hz không có dòng điện áp đầu trang: mọi dòng phải khớp) → 6 tờ không công suất.
- Mất 2 bản đọc cũ của A-P2000: "Min. Fuel Consumption 207.0" (g/kW.Hr) bị đọc là tiêu hao, "Bore 160.00" là lỗ × hành trình, đầu phát "LSA51.2S6)" — nay không đọc; số đúng của tờ (389 L/H prime, 16 Cylinder V, 223 L nước làm mát…) có ở bản ghi mới.

## 3. superwatt-swt (#1577)
- Mẫu `superwattSWT` (77 / 82). 5 cặp tờ tải lên hai lần (cùng model + động cơ): không nạp cả cặp theo luật "đúng một tờ". 3 tệp tên khác tờ in. SK32.5 / SK40.4X (tên có dấu chấm) và 1 tờ tiếng Trung: chưa đọc.

## 4. agg-power (#1578)
- Mẫu `aggDG` (626 / 632). Web agg chỉ có 77 model → 543 tờ model chưa có trên web (lớn nhất trong đợt). 29 tờ in tên tổ máy khác tên tệp (tờ chép mẫu của model khác) → không nạp.

## 5. Chưa làm — bàn giao (chữ đã có trên `pdf-dot-1b/tai`, `pdf-dot-1b/text/<id>/`)
- powerzoo (801 tờ, một mẫu "| GENERATOR MODEL | C1000P5" + "| Power | kW/kVA | 800/1000 | 880/1100" dưới "| Generator | PRP" + "ESP", "Engine Specifications" / "Alternator Specification" hai cột): chưa viết bộ đọc. Web powerzoo 87 model → phần lớn sẽ là "chờ".
- Đợt 2 (catalogue một bảng nhiều model): long-gen 4, mecca 1, cgm 7, penlucky 2, uleengen 8, tecnogen 4 (thông cáo báo chí, không phải catalogue), generatordieselchina 3 (tài liệu Cummins / Stamford, không phải của NCC), taihai 50 (tên tệp "68KW TAD530GE.pdf": thực ra một tờ một model). Cần bộ đọc bảng nhiều cột — chưa viết.
- Cách chạy lại cho NCC mới (đã dùng cho 4 NCC): bộ đọc `SHEET_PICK.<mẫu>` + `NAMING[<id>]` trong nhánh từ `pdf-dot-1/kaihua`; `sheet-datasheets.mjs <id> --urls <url \t from> --text-cache <chữ> --accessed <ngày> --log <log>`; chèn bảng tờ vào `cn/` giữ n cũ theo URL; đo như mục Tóm tắt. Script tạm của phiên (không commit) mô tả ở `trang-thai/pdf-dot-1b.md`.

## Câu hỏi cho Khoa
1. sanq: đọc tên tổ máy là phần trước "（S）" (tờ in "SQP10（S）", web và dòng có link tới tờ ghi "SQP10") — đồng ý không? Đề xuất: đồng ý (nếu không, 180 tờ thành 180 model mới).
2. Luật 2–60 kg/kVA bỏ khối lượng bản vỏ của tổ máy rất nhỏ (sanq 10 kVA / 896 kg là số tờ ghi): giữ hay nới cho ≤ 20 kVA? Đề xuất: giữ đến khi soát chung đợt 1.
3. Hai tờ giống nhau tải lên hai lần (superwatt 5 cặp, sanq SQC95): hiện không nạp cả hai. Cho nạp một khi chữ hai tờ giống hệt? Đề xuất: có (sửa ở `sheet-datasheets.mjs` hạ tầng chung).
4. agg "| PRP | EPS": đọc EPS là standby theo chú thích của chính tờ ("ESP : The standby power rating…") — đồng ý không? Đề xuất: đồng ý (551 tờ).
