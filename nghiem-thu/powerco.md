# powerco-systems — tờ "Data-Sheet-PCS…" đọc theo cột, thay bảng Tìm NCC n2001+ (PDF đợt 4d, 13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Kết luận: XONG. PR nháp **#1659** `pdf-dot-4d/powerco`, đầu nhánh **b94b3218** (đã gộp main 36491f64: #1648, #1650, #1644), CI xanh (suppliers, web, server, spec-diff) trên 1a2fb574; b94b3218 chỉ thêm phần gộp main (spec-diff lại: chỉ powerco đổi).
- 13 tờ (12 URL cũ + URL mới PCS1860P–PCS2500P) → bảng n1001–1013; xoá 12 bảng-cặp + 12 tệp nguồn n2001–2012 cùng URL; mỗi PDF còn đúng một bảng. Tờ TAL / ECP / S…L…D / LSA / UCI / mã Perkins / brochure / ISO: không nạp. Link hỏng "…pdf30P-PCS60P.pdf" (404) bỏ.
- Bộ đọc mới `powercoPCS` (`web/catalog.js`, `multi: true` + `records: "powerco"` → `powercoRecords`, không qua winco / partsRecords): 281 bản ghi = 71 động cơ (41 tổ máy × động cơ ở 50 Hz, 30 ở 60 Hz) + 210 đầu phát (3 hãng × mỗi tổ máy × tần số). Số động cơ: 921 giá trị.
- Mỗi bản ghi chỉ số của đúng cột + đúng khối tần số (tốc độ, kWm liên tục / dự phòng, tiêu hao 100 / 75 / 50 %); không suy ra, không quy đổi. Dòng cột chỉ đọc khi đúng một ô mỗi cột: 15 dòng không đọc (liệt kê `.tsv`, mục `khong-doc`).
- Ba đầu phát là lựa chọn: mỗi hãng một bản ghi của đúng cột tổ máy (`other` = động cơ); bản ghi động cơ `other: null` (như bảng cũ). Bảng cũ đọc 0 bản ghi đầu phát → không mất bản ghi nào.
- So ô cũ ↔ mới (606 ô: mọi ô bảng công suất + bảng đầu phát cũ + mọi ô của 12 bản ghi cũ): **9 ô cũ không còn**, đều có chữ tờ (`.tsv` mục `o-cu-mat`):
  - 3 đầu phát cột "PCS12P" (ECP3-2L / S0L1-P / TAL040D): bảng công suất của tờ ghi PCS13P, bảng động cơ / đầu phát ghi PCS12P → không gán (số động cơ PCS13P vẫn đọc theo mã 403A-15G1 của cột).
  - PCS30P 60 Hz prime "24 | 27" (kW > kVA): không là cặp. PCS910P 60 Hz prime 884/707 > standby 875/700: để trống cả hai.
- Ô mâu thuẫn mọi nguồn khác: chỉ 1 — 1103A-33TG2 "4 In line" (41 NCC khác ghi 3; 105 × 127 × 4 = 4,4 L ≠ 3,3 L chính tờ) → `POWERCO_DROP` bỏ riêng ô xi lanh. Nén / dung tích / nòng: 0 ô mâu thuẫn. Số một nguồn giữ: 2806A-E18TAG1 xi lanh "6 In line" + nén 14.5:1 (không NCC khác ghi).
- Không đọc vì tờ tự in sai: nén "18:2:1" / "15:8:1" / "16:1:1" (10 ô), PCS350P / 400P 60 Hz tiêu hao "110% 87 / 100% 88", Aspiration PCS30P–60P (ô xuống dòng). Khối lượng chỉ khi dòng ghi đúng tên tổ máy ("PCS12-15P", "PCS135P/140P", "PCS225/230P": không). Kích thước, điện áp, BĐK (6120; 7320 "Standard supply above 750kVA") không đọc vào bản ghi; `controllers[]` giữ, trỏ n1003.
- Kiểm: test mới `suppliers/pdf-dot-4d-powerco.test.mjs` (5); `node --test suppliers/*.test.mjs` 3.261 đạt / 0 lỗi; `web/test/*.test.mjs` 322 đạt; verify 0 lỗi; quality --check qua; tab-to-may-so 0 lệch; spec-diff 0 đổi, 12 mất / 281 thêm, CHỈ powerco (NCC khác 0 đổi), đảo vai 0; mọi giá trị bản ghi tờ có nguyên văn trong chữ tờ (3.329 giá trị, 0 thiếu).
- Top 30 (do-gop, cùng bidhist 1.630 doc; gốc main 1c5e22aa ↔ nhánh 1a2fb574): **65 / 1.129 lượt đổi**, 216 dòng, **0 dòng không giải thích** (`powerco-top30.tsv`):
  - dòng tờ powerco mới vào 77; dòng bảng cũ n2001+ ra 28 (23 lượt tổ máy vào lại bằng dòng tờ, 5 lượt không vào lại: số tờ mới vượt giới hạn HSMT — tiêu hao PCS910P 195 > 175 L/h, PCS350P 71 > 67 / 70 / 67,6 L/h (×3), PCS600P 123 > 94 L/h + nén 14.5 < 17,1 — `candidates` loại đúng luật);
  - dòng NCC khác cùng động cơ Perkins có thêm số tờ (điểm khoá động cơ / trần mỗi động cơ): vào 10, ra 62 (genmac 403A-15G2 16, fg-wilson 404A-22G1 7, elcos, agg, welland…);
  - ranh top 30 (lượt có dòng / động cơ powerco vào ra): vào 22, ra 17.
- PR #1655, #1657, #1658, #1656 chưa gộp vào main lúc xong: khi chúng vào, PR này có thể xung đột `web/catalog.js` / `sheet-datasheets.mjs` / `suppliers/CLAUDE.md` (giữ cả hai khối).

**Câu cần Khoa quyết (kèm đề xuất)**
1. PCS13P: bảng công suất ghi "PCS13P", bảng động cơ / đầu phát / khối lượng ghi "PCS12P" / "PCS12-15P". Đề xuất: giữ như hiện tại (số động cơ theo mã 403A-15G1, KHÔNG gán đầu phát / khối lượng của cột PCS12P cho PCS13P); nếu Khoa chốt PCS12P là PCS13P thì thêm ngoại lệ tường minh.
2. 1103A-33TG2 "4 In line": ô này không làm MỞ loại (số đông 3 vẫn thắng) nhưng tự mâu thuẫn hình học của chính tờ. Đề xuất: giữ bỏ riêng ô (POWERCO_DROP), giữ dung tích / nòng.

## Chi tiết
- `.tsv` cùng tên: `o-cu-mat` (9), `khong-doc` (111 note bộ đọc: 15 dòng cột không đủ ô, 10 ô nén sai dạng, 2 tiêu hao trái thứ tự, 1 cặp kW/kVA, 1 prime > standby, 1 tên cột khác, 1 POWERCO_DROP, 80 ghi chú `silentRows` "dòng máy có mã…" của dòng công suất / khối lượng — chỉ là ghi chú, như mpmc), `mot-nguon` (2), `drop` (1).
- `powerco-top30.tsv`: mọi dòng top 30 đổi + nguyên nhân.
- Cách thay bảng như #1658: `ins.mjs` (chèn bảng tờ), `rmold.mjs`, `remap.mjs` (productLines / controllers src n2001+ → n mới cùng URL), câu trích thêm mọi dòng PRIME của tờ, `controllers[].line` = dòng "|" của tệp nguồn mới. Script tạm ở scratchpad phiên, không commit.
- Bẫy mới ghi ở `suppliers/CLAUDE.md` (mục "PDF đợt 4d powerco-systems").
