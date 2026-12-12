KHÔNG ĐẠT — PR #1494, đầu nhánh `ocr/keypower-c1-c2` 68f0e152cd08ad9490b34c979314bc143a35c69c (đúng SHA được giao); dữ liệu `ocr/keypower-run` 493f66ac
Sửa G1 lần trước đúng: lượt ném lỗi giữa chừng nay vẫn được chốt. Nhưng còn MỘT lỗi chặn (G1b, sửa nhỏ): chốt kiểm tự ném lỗi thì không chặn được gì.

Lỗi CHẶN:
- G1b. `ocr-sheets-gate.mjs` ném lỗi (JSON hỏng / thiếu khoá) → không ghi `_gate-*`, `_cho-soat.json` hay `_dung.json`. Bước Commit
  (`if: always()`) vẫn đẩy các tờ đã đọc, còn `ocr-sheets-run` chỉ chặn khi có hai tệp kia → lượt kế đọc tiếp 50 tờ. Tệp hỏng vẫn nằm đó
  nên MỌI lượt sau chốt kiểm cũng ném lỗi: từ đó không tờ nào vào danh sách soát. Đã thử bằng mã PR (bản sao 48 tờ + tờ giả p9001 / p9002):
  - p9002.json bị cắt cụt (tiến trình bị giết giữa lúc ghi) → gate thoát mã 1, không có tệp `_` nào mới; runner lượt kế không in "DỪNG".
  - `_gate-old.json` hỏng → như trên. Tờ có `sheet` mà không có `judge` → như trên.
  - Sửa đề xuất: (a) runner không đọc tờ mới khi còn `<mã>.json` chưa có trong `_gate-*.json` / `gate.sheets`, hoặc khi đọc `_gate-*.json`
    lỗi (thoát mã 3); (b) gate bắt lỗi từng tệp → ghi `_dung.json` nêu tệp hỏng thay vì ném lỗi; (c) runner ghi `<mã>.json` qua tệp tạm
    rồi `rename`. Chỉ cần (a) là đủ để đóng lỗ; thêm test "gate ném lỗi → lượt kế không đọc".

Đạt (kiểm tự mình):
- (1) G1 các đường khác: ném lỗi giữa tờ (test của PR + đọc mã: `finally` ghi status kèm `error`); `_status.json` cũ đã `gated` hay không
  có `_status.json` → vẫn chốt đúng p9001, p9002; tiến trình bị giết / Actions huỷ (không chạy `finally`) → gate không cần status, chốt theo
  tệp; Checkpoint không chạy thì Commit cũng không chạy → tờ không vào repo, lượt sau đọc lại (không lọt). Hai lượt nối nhau: lượt sau
  checkout SHA đẩy lên, không thấy kết quả / `_cho-soat.json` lượt trước → đọc lại đúng các tờ đó và chốt lại (không lọt tờ; nhưng xem N2).
- (2) Luật mã động cơ: 10 cặp máy thật cùng PRP + ESP + Hz, model coi chưa đọc, tiêu hao đặt = trang kia, mã động cơ của chính tờ: nhận 1 / 10
  (p349→p268, vì tờ p349 không đọc được mã động cơ). Tiêu đề trang: chỉ 2 / 48 trang có mã tiêu đề khác ô "Engine Model" (p310 trang gõ
  thừa chữ J; p861 "Engine4 DX21…" → `titleEngine` null, dùng ô); không tìm thấy ca nhận nhầm do so tiêu đề.
- (4) `judge.pending`: 3 ô (p43 / p549 chargeA 35 / 55, p259 coolantPlain 1L) chỉ nằm ở `pending`, không có trong `keep`; `rowsOf` chỉ đọc `keep`;
  chưa có mã nào khác đọc `ocr-data`. Không lọt.
- (5) `--rejudge` 48 tờ bằng mã 68f0e152 so 493f66ac: 0 / 1.907 ô `keep` đổi, 0 tờ đổi nhận / loại, `off` / `eye` / `facts` không đổi; chỉ đổi
  câu `drop.model` của p310 và thêm khoá `pending`. Khớp lời khai.
- Test: `node --test suppliers/*.test.mjs` 2.735 test, 2.733 qua, 0 lỗi, 2 bỏ qua (bidhist, không liên quan); `verify.mjs` 0 bản ghi có lỗi.

Nên sửa (không chặn):
- N1 (fillCheck độ nhạy, mục 3): ngưỡng 25 điểm tuyệt đối nên trường đọc thấp gần như không bao giờ dừng: nhóm 50–300 kW cao (18 %) và bồn (30 %),
  > 300 kW bồn (11 %) KHÔNG dừng kể cả mất 100 % ô; > 300 kW khối lượng (28 %) chỉ dừng ở 0 %; ≤ 50 kW dầu (45 %) phải mất 80 % ô. Lượt trộn
  (47 tờ / 94 tờ) thì dừng khi mất 35–55 % ô đọc ở mọi trường ≥ 15 ô (bảng đủ: `soat-1494-lan-2.tsv`). Điểm mù: ô "không thấy nhãn" rời
  mẫu số — mất nhãn của cả 23 trường ngoài `core` (nước làm mát, khí xả, khí nạp, dòng sạc…) trên cả 47 tờ: KHÔNG dừng, không cảnh báo (chỉ
  1 tờ "mẫu tờ mới" vào soát đủ ô). Hậu quả là THIẾU số, không sai số. Đề xuất: ngưỡng tương đối max(25 điểm, 50 % kỳ vọng, 3σ) và tính ô
  "không thấy nhãn" là ô có in khi mốc cho thấy trường đó in trên ≥ 80 % tờ cùng nhóm.
- N2: lượt nối nhau với hàng đợi đổi ở commit sau sẽ đọc tờ mới trong khi `_cho-soat.json` lượt trước còn (checkout `github.sha`). Tờ vẫn được
  chốt nên không chặn; muốn chặt: bước đầu `git pull` nhánh trước khi đọc.
- N3: tờ nhận nhờ "model chưa đọc + tiêu hao khớp" khi mã động cơ cũng không đọc được vẫn nhận (8 / 10 cặp dựng thử). Thật: 12 / 48 tờ không đọc
  được mã động cơ, 1 / 48 không đọc được cả model lẫn mã; tiêu hao trùng giữa hai máy cùng công suất có thật (p310 ↔ p829 cùng 20/25 kW, 6.6 L/h,
  chỉ khác Hz). Đề xuất rẻ: mọi tờ nhận theo đường C1 đưa ô định danh vào danh sách soát mắt.
- Ghi nhận: sitemap có cả KP-125P (100 kW) lẫn KP-I25P (20 kW) — luật I / 1 vẫn an toàn nhờ so công suất.
- Chưa kiểm được trên Actions thật: bước `always()` có chạy khi hết `timeout-minutes` không (dù không chạy thì không lọt, xem trên).

Câu cần Khoa quyết:
1. (A) Ngưỡng dừng theo nhóm công suất của PR: đề xuất NHẬN, kèm sửa N1 (ngưỡng tương đối + điểm mù mất nhãn) trước khi chạy giai đoạn 2.
2. (B) Luật loại tờ khi mã động cơ đọc được khác trang, kể cả tiêu đề: đề xuất NHẬN (0 tờ đổi trên 48; không thấy ca nhận nhầm).
3. Tờ nhận theo đường C1 có soát mắt ô định danh không (N3): đề xuất CÓ.

## Chi tiết

### Cách thử G1 (script tạm, không commit)
- Thư mục = bản sao `ocr-data/keypower` 493f66ac đã `--rejudge` bằng 68f0e152; thêm p9001 (chép p43), p9002 (chép p549) đổi `id` (ngoài `gate.sheets`).
- A: `_status.json` cũ `gated: old` → `_gate-A.json` ids [p9001, p9002], ghi `_cho-soat.json`.
- B: xoá `_status.json` → vẫn chốt, ghi `_cho-soat.json`.
- C: p9002.json giữ 5.000 byte đầu → `SyntaxError`, thoát 1, không ghi gì; `ocr-sheets-run --max 0` sau đó: "hàng đợi 48 tờ…", không "DỪNG".
- D: `_gate-old.json` = `{"run":"old","ids":[` → như C. E: p9001 bỏ `judge` → như C.
- F: lượt 2 không thấy kết quả lượt 1 → `_gate-F2.json` chốt cả p9001, p9002.
- Đường đi trên Actions khi gate ném lỗi: Checkpoint đỏ → Commit (`always()`) đẩy `<mã>.json` + `_status.json` → không có tệp chặn → push kế
  tiếp chạy đọc tờ mới → gate lại ném lỗi vì tệp hỏng vẫn còn.

### Độ nhạy fillCheck (mã 68f0e152, mốc `gate` trong khung)
- Cách: với mỗi trường, bỏ ngẫu nhiên d = 5 %, 10 %, … ô đã đọc (vẫn tính là "có in"), tìm d nhỏ nhất làm chốt "dừng". Tập: 47 tờ nhận, 94 tờ
  (47 × 2, cỡ một lượt 50+ tờ), từng nhóm ≤ 50 (22 tờ), 50–300 (11), > 300 (14), ≤ 50 × 2. Bảng đủ ở `soat-1494-lan-2.tsv`.
- Không dừng oan ở d = 0 trên mọi tập (khớp lời khai). Trường < 15 ô có in (combustion, ratedOut, contRating, fuelSys) chỉ cảnh báo.
- Trích (tập ≥ 15 ô): 94 tờ — dầu 73 % dừng khi còn 46 %, khí xả 60 % → 35 %, gió két 39 % → 14 %; ≤ 50 kW — dầu 45 % → 5 %, tiêu hao 50 % 56 % → 17 %;
  50–300 — dài / rộng 45 % → 5 %, khối lượng 36 % → 5 %, cao 18 % và bồn 30 % không dừng; > 300 — rộng 37 % → 4 %, khối lượng 28 % → 0 %, bồn 11 % không dừng.
- `core` = 40 / 63 khoá; 23 khoá ngoài `core` mất nhãn không bị `noLabel` bắt và rời mẫu số của `fillCheck`.

### Luật mã động cơ (C1) — cặp đã dựng
| biến thể (tờ A gắn vào trang B, model tờ = null) | nhận |
|---|---|
| giữ nguyên ô tờ A | 0 / 10 |
| tiêu hao tờ = trang B, mã động cơ tờ A giữ nguyên | 1 / 10 (p349→p268: tờ p349 mã không đủ phiếu "4HT4.3-G21" / "4HT4.3G21" / "4HT4.36G21") |
| tiêu hao = trang B, mã động cơ trống | 8 / 10 (mỗi tờ giữ 35–44 trường của máy khác) |
- Cặp: p133↔p43, p268↔p349, p310↔p8, p762↔p829, p707↔p803 (hai chiều). Không có cặp nào cùng công suất + Hz + mã động cơ.
