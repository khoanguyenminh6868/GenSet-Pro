# Keypower OCR giai đoạn 2 — DỪNG ở lượt 3 (12/12/2026)

**Kết luận:** 3 lượt đã chạy (144 tờ đọc, 133 nhận, 11 loại, 6 trang không có PDF). Lượt 1 và lượt 2 soát mắt 431 + 309 ô, 0 ô nhận sai.
Lượt 3 (run 48996885975-1) **DỪNG**: tờ bị loại 5 / 48 > 10 %. Soát 382 ô thì có **1 ô nhận sai**: p274 công suất prime "8900/1125",
ảnh in "900/1125" (ô `eye`). `_dung.json` GIỮ NGUYÊN, không chạy lượt 4. Ngưỡng không nới.
- Nhánh `ocr/keypower-run` đầu `471d93e905cbb8823e722680ebdf13458bb12d78` (commit kết quả lượt 3); gate lượt 3 `_gate-48996885975-1.json`; ảnh `tmp/keypower-crops-48996885975-1`.
- Danh sách soát từng lượt: `keypower-giai-doan-2.tsv`.

Câu cần điều phối / Khoa quyết:
1. **p274 (số sai lọt vào `keep`).** 6 lượt OCR: "9000/1125", "8900/1125" ×3, "9800/1125", "900/1125" → thắng "8900/1125" (thừa chữ số đầu). `judge`
   nhận vì công suất là ô `eye` (khác web thì nhận số tờ, chờ soát mắt). Đề xuất sửa mã (PR riêng, ngoài phạm vi phiên này): ô công suất
   "kW/kVA" phải có kW / kVA trong 0,8 ± 2 % (tờ ghi cosφ 0,8), không thì bỏ ô (∅, lý do "kW/kVA lệch hệ số 0,8"). Hệ quả đã biết: p781
   (lượt 1) tờ tự ghi "105/100 · 116/110" cũng bị bỏ (đúng ảnh nhưng số tờ sai). Sau khi sửa: `--rejudge` cả nhánh rồi chạy tiếp.
   Đề xuất: SỬA trước khi chạy tiếp; không sửa tay `p274.json`.
2. **Ngưỡng loại 10 %.** 4 / 5 tờ loại ở lượt 3 là loại ĐÚNG luật (tờ khác trang thật): p1107 tờ KP-YC2500P ↔ trang KP-YC2750P; p681 tờ
   KPX-W550P ↔ trang …S; p269 / p729 ảnh in động cơ "4TNV106-GGE" ↔ trang "4TNV106T-GGE" (luật B). Chỉ p112 là mất tờ do OCR (model
   KP-P800P không đủ phiếu). Keypower hay đăng trang "…S" với tờ "…P" (đã 4 tờ / 3 lượt) nên lượt có thể dừng vì loại đúng. Không nới
   ngưỡng; nếu điều phối thấy lý do loại đã soát đủ thì xoá `_dung.json` để chạy tiếp (sau khi xử lý câu 1).

## Chi tiết
- Lượt 1 (48992381254-1): 49 tờ, nhận 47; loại p228 (oan: OCR "KP-W675P" → "KP-WE75P" 6 / 6 lượt), p47 (tờ P / trang S, đúng).
- Lượt 2 (48995392804-1): 47 tờ, nhận 43; loại p340 (OCR mã động cơ "4Z3.0-G21" → "473.0621"), p990 (model KPX-SN650P không đủ phiếu), p51 / p531 (P / S, đúng).
- OCR đọc 6 → 8 ở kích thước / khối lượng (p733, p264 "1630 / 650" → "1830 / 850"; p76 "6006" → "8006"): đều tự bỏ ("chỉ đọc được một cột"),
  không lọt.
- Cách soát: lượt 1 tôi xem đủ 27 trang ảnh; lượt 2–3 agent con xem đủ trang (11 / 11), tôi xem lại trang đầu và tự kiểm mọi ô agent nêu
  (p274 đã nhìn ảnh gốc).
- `--rejudge` 48 tờ mốc (22f8a3d6) bằng mã 47d770ff: 0 ô nhận đổi, 0 tờ đổi nhận / loại.
