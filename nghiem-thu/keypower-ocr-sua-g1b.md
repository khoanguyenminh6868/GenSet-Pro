# Keypower OCR: sửa theo soát lần 2 #1494 (G1b, N1, N2, N3) — 12/12/2026

**Kết luận:** đã sửa lỗi chặn G1b và ba điểm N1–N3. PR nháp **#1494** (nhánh `ocr/keypower-c1-c2`), đầu nhánh **40c62fb6**. Đẩy thẳng lên nhánh của PR, không mở PR mới, KHÔNG merge. Chưa chạy giai đoạn 2, không đọc tờ mới nào.
- **G1b:** gate gặp tệp hỏng không còn ném lỗi; lượt kế không đọc tờ mới. (a) runner thoát 3, không gọi web, khi còn `<mã>.json` chưa có trong `_gate-*.json` / `gate.sheets` hoặc `_gate-*.json` đọc lỗi; (b) gate bắt lỗi từng tệp, ghi `_dung.json` nêu tệp hỏng (tờ hỏng không vào `_gate-*` nên vẫn "chưa chốt"); (c) `<mã>.json`, `_status.json` ghi qua `.part` rồi đổi tên.
- Ca của người soát trên bản sao 48 tờ + p9001 / p9002: C (p9002 cắt cụt), D (`_gate-old.json` hỏng), E (p9001 có `sheet` không có `judge`) → gate thoát 3, ghi `_dung.json`; runner thoát 3 kể cả khi xoá `_dung.json` mà chưa sửa tệp. K (gate bị giết, không ghi gì) → runner thoát 3. Test từng ca, đỏ khi bỏ phần sửa: bỏ (a) đỏ 3 test, bỏ (b) đỏ 4, bỏ (c) đỏ 1; N1 / N2 / N3 mỗi phần đỏ 1.
- **N1:** chọn ngưỡng **max(min(25 % ô có in, 50 % kỳ vọng), 3σ)**, KHÔNG phải max(25 %, 50 % kỳ vọng, 3σ). Phép max chỉ làm ngưỡng lớn hơn, nên trường đọc thấp càng khó dừng.
  - Lượt trộn 47 / 94 tờ, 49 trường ≥ 15 ô có in (trừ gió két): công thức chọn dừng khi mất ≤ 45 % / ≤ 50 % ô đọc (0 / 49 trường cần quá 50 %); công thức người soát cần 55 % ở 12 / 49 (47 tờ) và 37 / 49 trường (94 tờ). Dừng oan trên 2.000 lượt 48 tờ rút có hoàn lại: công thức chọn 7 lượt (0,35 %: length 3, intake 3, fuel75 1), công thức người soát 0.
  - Ô "không thấy nhãn" tính là ô có in khi mốc cho thấy trường có hàng trên ≥ 80 % tờ cùng nhóm. Mất nhãn cả trường trên mọi tờ của lượt: nay DỪNG ở mọi trường ≥ 15 ô có in (trước đây không dừng, không cảnh báo). 14 / 164 ô của mốc `gate.groups` đổi mẫu số.
  - Không dừng được (giới hạn thống kê, không chỉnh được bằng công thức): gió két (7 ô đọc / 47 tờ, chỉ dừng khi mất 95 %) và lượt chỉ có một nhóm công suất ít tờ (50–300 kW cao / bồn, > 300 kW bồn).
- **N2:** workflow có bước "Pull latest branch" (`git fetch --depth=1` + `checkout -B` nhánh) ngay trước "Read sheets".
- **N3:** mọi tờ nhận theo đường C1 có 6 ô định danh trong danh sách soát (model, PRP, ESP, Hz, động cơ, tiêu hao). Trên 48 tờ là p249, p268, p310: 18 ô.
- Giữ như PR: ngưỡng dừng theo nhóm công suất; loại tờ khi mã động cơ đọc được khác trang (kể cả tiêu đề).
- `--rejudge` 48 tờ ở `ocr/keypower-run` 493f66ac bằng mã 40c62fb6: 0 / 1.907 trường keep đổi (2.135 ô), 0 tờ đổi nhận / loại (47 / 1); `off` / `eye` / `facts` / `fromWeb` không đổi; chỉ thêm khoá `pending` (p43 / p549 dòng sạc, p259 coolantPlain) và câu `drop.model` p310 — cả hai từ mã 68f0e152 (soát lần 2 đã ghi); lần này không đổi `judge`.
- Kiểm: `node --test suppliers/*.test.mjs` 2.743 test, 2.741 qua, 0 lỗi, 2 bỏ qua; `verify.mjs` 0 lỗi; CI ở 40c62fb6 XANH (CI 48978112138, test-suppliers 48978112144). Trước khi push đã kiểm `sheets-ocr.yml` chỉ chạy khi push vào `ocr/*-run`; sau push Actions chỉ có CI + test-suppliers, không có "Sheets PDF OCR".

Câu cần Khoa quyết:
1. (A) Ngưỡng dừng theo nhóm công suất kèm N1 (công thức max(min(25 %, 50 % kỳ vọng), 3σ), mất nhãn ≥ 80 %). Đề xuất: NHẬN. Lượt dừng oan cỡ 0,35 % / lượt, tức khoảng 6 % khả năng có ít nhất một lần dừng oan trong 18 lượt của 900 tờ; mỗi lần chỉ tốn một lần soát.
2. (B) Loại tờ khi mã động cơ đọc được khác trang, kể cả tiêu đề. Đề xuất: NHẬN (0 tờ đổi trên 48).
3. (N3) Soát mắt ô định danh của tờ nhận theo C1. Đề xuất: CÓ (đã làm, thêm 6 ô / tờ C1).
4. Trước lượt đầu giai đoạn 2: merge #1494, rồi `--rejudge` `ocr/keypower-run` bằng mã đã merge.

## Chi tiết

### G1b — luồng mới
- Runner, trước khi đọc:
  - xoá `*.part` sót;
  - có `_dung.json` → thoát 3; có `_cho-soat.json` → thoát 0 (như cũ);
  - có mốc `gate` mà `ungatedOf` thấy `_gate-*.json` hỏng hoặc còn tờ chưa chốt → in "DỪNG: …", thoát 3, không gọi sitemap.
  - Bước Checkpoint (`always()`) sau đó chốt các tờ đó, nên tự lành sau khi sửa tệp.
- Gate không ném lỗi, các ca:
  - `_gate-*.json` hỏng / thiếu `ids` → `_dung.json`, không chốt tờ nào (không biết tờ nào đã chốt);
  - `<mã>.json` JSON hỏng, `id` khác tên tệp, có `sheet` mà không có `judge`, `judge` thiếu `keep` → tờ đó không vào `_gate-<lượt>.json`, `_dung.json` nêu tệp; các tờ khác vẫn chốt;
  - `_status.json` hỏng → `_dung.json`;
  - chính `gateOf` ném lỗi → `_dung.json` "chốt kiểm lỗi", không chốt tờ nào.
  - Có tệp hỏng thì CLI thoát 3, bước Checkpoint đỏ.
- Mọi JSON của gate và runner ghi bằng `writeJsonAtomic` (`.part` rồi `rename`).
- Ca A (lượt bình thường p9001 + p9002): `_cho-soat.json`, 70 ô soát; runner kế "DỪNG: có _cho-soat.json".

### N1 — cách đo (script tạm, không commit; bảng đủ ở `keypower-ocr-sua-g1b.tsv`)
- Mốc mới từ 48 tờ. Mỗi trường: bỏ ngẫu nhiên d = 5 %, 10 %, … ô đã đọc (vẫn tính có in); d nhỏ nhất làm dừng ở ≥ 10 / 20 lần rút.
- Tập đo: 47 tờ nhận, 94 tờ, từng nhóm công suất.
- Bốn công thức:
  - F0 = max(25 %, 3σ) (PR cũ);
  - F1 = max(25 %, 50 % E, 3σ) (người soát đề xuất);
  - F2 = max(min(25 %, 50 % E), 3σ) (CHỌN);
  - F3 = max(50 % E, 3σ).
- Lượt trộn: F2 ≡ F0 ở mọi trường trừ gió két 94 tờ (F2 70 %, F0 90 %). F2 khác F0 chỉ khi tỉ lệ đọc < 50 % và 3σ < 50 % kỳ vọng.
- Nhóm đơn lẻ (11–22 tờ): 3σ trội, mọi công thức như nhau. ≤ 50 kW dầu 75 %; 50–300 kW dài / rộng 75 %, khối lượng 85 %, cao / bồn không dừng; > 300 kW khối lượng 95 %, bồn không dừng.
- Dừng oan:
  - ở d = 0 trên 47 / 94 tờ: không công thức nào;
  - bootstrap 2.000 lượt 48 tờ: F0 / F2 7 lượt, F1 / F3 0 lượt;
  - đo chéo (mốc 24 tờ, lượt rút từ 23 tờ còn lại; khắt khe vì mốc chỉ nửa số tờ), 500 lượt: F0 / F2 74 %, F1 / F3 30 %, nhiều nhất ở gió két.
  - Nghĩa là mốc từ ít tờ thì dừng oan nhiều. Mốc 47 tờ thật ổn hơn (bootstrap), nhưng giai đoạn 2 nên đếm các lần dừng oan: nếu nhiều thì gộp tờ đã soát vào mốc.
- Mất nhãn cả trường: F0–F3 đều dừng ở mọi trường ≥ 15 ô có in (nhờ luật ≥ 80 %). Mã 68f0e152 không dừng ở 23 trường ngoài `core` (soát lần 2).
- 14 ô mốc đổi (tờ thiếu nhãn ở nhóm ≥ 80 % nay vào mẫu số), ví dụ:
  - nước làm mát ≤ 50 kW 4 / 11 → 4 / 14 (19 / 22 tờ có hàng);
  - gió két ≤ 50 kW 2 / 6 → 2 / 10, > 300 kW 2 / 5 → 2 / 7;
  - khí xả / khí nạp / áp ngược > 300 kW +1 ô.
  - Đủ 14 ô ở bảng 3 của `.tsv`.

### N2, N3
- N2: lượt chờ trong `concurrency` nay đọc trên đầu nhánh, thấy `_cho-soat.json` / `_dung.json` / kết quả lượt trước. Test kiểm bước kéo nằm trước bước đọc, và trigger chỉ là `ocr/*-run`.
- N3: nhận diện tờ C1 bằng `drop.model` "… nhận tờ vì công suất + Hz …" (`viaC1`). Test dùng `judge` thật nên đổi câu chữ thì test đỏ.

### Tệp đổi (commit 40c62fb6)
- `ocr-sheets-gate.mjs`, `ocr-sheets-run.mjs`, `sheets-ocr.yml`, `sheet-templates/keypower.json` (`gate.groups` 4 số / ô);
- `ocr-sheets-g1b.test.mjs` (mới, 8 test), `ocr-sheets-c1c2.test.mjs` (mốc 4 số), `suppliers/CLAUDE.md` (bẫy G1b + công thức).
- Không PDF, không ảnh tờ hãng.
