# Keypower OCR: sửa C1 / C2 / N1–N3 sau soát #1483 + sửa theo soát #1494, chốt kiểm giai đoạn 2 (12/12/2026)

**Kết luận (lần 2, sau soát #1494):** đã sửa G1 (lỗi chặn) và 3 điểm điều phối nêu; phần C1 / C2 / N1–N3 giữ như lần 1 (soát đã đạt).
- PR nháp **#1494** (nhánh `ocr/keypower-c1-c2`, đầu nhánh **68f0e152**), CI xanh (suppliers, server). KHÔNG merge. Không chạy giai đoạn 2.
- G1: chốt kiểm theo MỌI `<mã>.json` chưa có trong `_gate-*.json` / `gate.sheets` (48 tờ mốc), không theo `_status.json` `done`.
  - Runner ghi `_status.json` trong `finally`, kèm `error`.
  - Test: lượt trước đã chốt p1, lượt này đọc p2, p3 rồi lỗi → p2, p3 vào danh sách soát.
  - Test: runner gặp máy chủ cắt kết nối giữa chừng vẫn ghi `_status.json` mới (không còn `gated`).
- Lỗ C1: model chưa đọc được mà mã động cơ ĐỌC ĐƯỢC và khác trang (không chỉ ở chữ dễ lẫn) → loại tờ, dù tiêu hao khớp.
  - "Mã của trang" = ô "Engine Model" HOẶC mã trong tiêu đề trang (`titleEngine`).
  - `--rejudge` 48 tờ: **0 tờ đổi nhận / loại**, 0 ô đổi so với lần 1 (493f66ac).
  - Tờ duy nhất luật này chạm là p310: ô "Engine Model" của trang gõ "JJE493DB-02", tiêu đề trang và tờ đều "JE493DB-02" (đã nhìn ảnh ở lần 1). Nếu chỉ so ô đó thì p310 bị loại oan; so cả tiêu đề thì vẫn nhận.
  - 47 / 48 tờ có tiêu đề dạng "… Engine <mã> Diesel …"; p861 không có, nên chỉ dùng ô "Engine Model".
- Danh sách soát mỗi lượt thêm:
  - MỌI ô nước làm mát và khối lượng bản trần.
  - Giá trị đủ phiếu của trường chưa có khoảng (`judge.pending`, lưu cùng `raw`): trên 48 tờ là p43 / p549 dòng sạc 35 / 55, p259 Coolant capacity 1L.
- Ngưỡng dừng tỉ lệ đọc (`fillCheck`):
  - Mẫu số = ô tờ CÓ in (bỏ "tờ ghi TBD / TBA / N/A / NA", hàng không có).
  - Mốc [đọc, có in] theo trường × nhóm ≤ 50 / 50–300 / > 300 kW, tính trên 47 tờ nhận của 48 tờ.
  - Dừng khi thiếu so với kỳ vọng > max(25 %, 3σ nhị thức) VÀ ≥ 15 ô có in; dưới 15 ô chỉ cảnh báo.
  - Thử trên 48 tờ, 15 tờ mẫu, nhóm ≤ 50 (23 tờ), 50–300 (11), > 300 (14): không nhóm nào dừng hay cảnh báo (mốc tính trên chính các tờ này nên đây chỉ là kiểm không dừng oan; độ nhạy kiểm bằng test).
  - Tỉ lệ dầu theo nhóm: 9 / 20, 10 / 11, 14 / 14 ô có in.
- Kiểm: `node --test suppliers/*.test.mjs` 2.735 test, 2.733 qua, 0 lỗi, 2 bỏ qua; `verify.mjs` 0 lỗi.
- `ocr/keypower-run` vẫn ở 493f66ac (mã lần 1): judge của 48 tờ theo mã lần 2 chỉ thêm khoá `pending` và câu `drop.model` của p310; phiên chạy giai đoạn 2 cần `--rejudge` bằng mã đã merge trước lượt đầu (không đẩy từ phiên này vì phiên khác làm giai đoạn 2).

Câu cần Khoa quyết (theo soát #1494):
1. (A) Nhận cách đặt ngưỡng dừng theo nhóm công suất ở trên (đề xuất: nhận).
2. (B) Luật loại tờ khi model chưa đọc được mà mã động cơ đọc được khác trang (kể cả tiêu đề trang) (đề xuất: nhận; 0 tờ đổi trên 48 tờ).
3. Trường < 5 tờ để trống, giá trị đưa vào danh sách soát để đủ điểm đặt khoảng (đề xuất: nhận).
4. Vẫn chờ xoá tay nhánh `tmp/keypower-crops-48957819122` (và các nhánh cũ còn lại; proxy cấm xoá ref).

## Lần 1 (6ed79576, soát #1494 đạt C1 / C2 / N1–N3)
- Kết quả: `ocr/keypower-run` **493f66ac** (lượt Actions 48965761495 xanh, 0 tờ). `--rejudge` 48 tờ: 11 ô thành trống, 0 ô đổi số, 0 tờ đổi nhận / loại, đã nhìn ảnh cả 11 ô.
- C1: p249 nhận nhờ tiêu hao 2.1; p268 nhờ mã 4TNV106-GGE; p310 nhờ tiêu hao 6.6 (lần 2: thêm mã trong tiêu đề trang).
- C2: khoảng hợp lý theo kW cho 16 trường (`keypower-ocr-sua-c1-c2-khoang.tsv`, 380 điểm); ×10 lọt ở nước làm mát 5 / 24, khối lượng trần 1 / 27; không nhận lượt đọc có dấu cách giữa hai chữ số.
- 11 ô đổi (`keypower-ocr-sua-c1-c2.tsv`): p106 khối lượng + bồn; p43 / p549 dòng sạc; p259 Coolant capacity; p307 / p756 công suất "NA" và kiểu xếp.
- N3: chỉ PNG cắt một hàng bảng cho ô trong danh sách soát.

## Chi tiết

### C1 (`judge`)
- Model chưa đọc được: không đủ phiếu, hoặc chỉ khác web ở I / 1.
- Khi đó tờ được nhận khi công suất PRP + ESP + Hz khớp trang VÀ thêm một trong hai:
  - `looseKey(mã động cơ đọc) = looseKey(mã trang)`, chỉ bỏ dấu cách và đồng nhất 6 / 8 / B, G / GB, I / 1. Gạch nối phải đúng, nên p106 "2206CE13TAG3" không khớp.
  - Tiêu hao 100 % đọc được bằng số trên trang.
- Không có thì không nhận tờ, lý do ghi ở `reject`. Lý do nhận ghi ở `drop.model`.
- Trên 48 tờ: chỉ 3 tờ đi đường này, cả 3 vẫn nhận (xem trên).

### C2
- **Dấu cách giữa hai chữ số.**
  - Khoá phiếu cũ bỏ mọi dấu cách nên "22 2" cùng phiếu với "222". Nay lượt đọc có dấu cách giữa hai chữ số là phiếu riêng: không bao giờ thắng, nhưng vẫn chặn giá trị kia như mọi phiếu lệch.
  - Riêng `engine` (`spaced` trong khung) không áp: mã Scania có dấu cách thật, và mã còn phải trùng web từng ký tự.
  - `judge` bỏ phiếu lại từ `raw`: `--rejudge` áp luật cho kết quả đã đọc. Chỉ bỏ hoặc giữ ô, không nhận thêm ô.
  - Trên 48 tờ: không ô đã nhận nào đổi. p307 / p829 dung tích có lượt "954 1L", "3.168 1L" nhưng vẫn đủ phiếu.
- **Khoảng hợp lý** (`ranges` trong `sheet-templates/keypower.json`).
  - Công thức: giá trị × hệ số đơn vị phải nằm trong [lo · kW^b, hi · kW^b]. kW = PRP điện của tờ; tờ không có PRP (NA) dùng ESP.
  - Cách đặt b, lo, hi: b = hồi quy log(giá trị) theo log(kW). lo / hi = nhỏ / lớn nhất của giá trị / kW^b, nới 1,25 lần mỗi phía.
  - Đổi đơn vị chỉ để so: 1 m³ = 1000 L, 60 s / phút, 1 mbar = 0,1 kPa. Giá trị lưu vẫn như tờ in.
  - Bỏ khỏi phần đặt khoảng: khối lượng + bồn của p106 (máy 320 kW, động cơ 13 L, tờ in 400 / 610 kg).
  - Bảng (n = số ô dùng đặt khoảng; "rộng" = hi / lo):

| trường | n | kW đã thấy | giá trị đã thấy | b | lo | hi | rộng |
|---|---|---|---|---|---|---|---|
| startKw (kW) | 42 | 5.5–2640 | 0.9–15 | 0.35 | 0.376 | 2.28 | ×6.1 |
| battAh (Ah) | 45 | 5.5–1825 | 45–180 | 0.11 | 26.9 | 126 | ×4.7 |
| exhTemp (°C) | 26 | 7–2640 | 368–750 | 0.04 | 240 | 736 | ×3.1 |
| exhFlow (m3/min) | 28 | 6.4–1520 | 1.66–378 | 0.91 | 0.188 | 0.897 | ×4.8 |
| backP (kPa) | 33 | 5.6–1600 | 1.5–12 | 0.04 | 1.04 | 11.9 | ×11.4 |
| intake (m3/min) | 27 | 5.6–1520 | 0.65–143 | 0.89 | 0.0974 | 0.384 | ×3.9 |
| coolAir (m3/min) | 7 | 10.4–500 | 78.7–700 | 0.49 | 14.5 | 45.6 | ×3.1 |
| oil (L) | 33 | 10.4–2640 | 3.2–390 | 0.74 | 0.274 | 1.89 | ×6.9 |
| coolant (L) | 23 | 12.8–2640 | 2.3–554 | 0.92 | 0.06 | 0.913 | ×15.2 |
| tank trần / vỏ (L) | 24 / 26 | 5.5–360 | 50–780 | 0.51 / 0.59 | 8.85 / 6.88 | 48.5 / 39.7 | ×5.5 / ×5.8 |
| weight trần / vỏ (kg) | 27 / 28 | 5.5–1825 | 130–14000 / 450–23900 | 0.57 | 18.9 / 65.3 | 392 / 618 | ×20.7 / ×9.5 |
| chargeA, coolantPlain, waterFlow, fanKw, coolSysAir | 2, 1, 0, 0, 0 | | | | | | không có khoảng → trống |

- backP rộng ×11.4 vẫn bắt mọi lỗi ×10 trên 34 ô: hai ô thấp nhất là 1.5 kPa ở máy nhỏ, và 15 kPa đã vượt khoảng.
- Ô ngoài khoảng: để trống, ghi lý do kèm khoảng, không sửa số. Hai cột (trần | vỏ) là một cặp: một cột ngoài khoảng thì bỏ cả dòng.
- Ca âm (đúng chuỗi mà phiên soát đã thấy):
  - "85" kW đề ở 1350 kW nằm ngoài [0.376, 2.28] × 1350^0.35 = 4.7–28.5 → trống.
  - "222 m3/min" khí nạp ở 300 kW nằm ngoài 15.6–61.4 → trống. "22 2" bị luật dấu cách chặn trước.
- Mức bắt ×10 / ÷10 trên ô đã nhận (`cover`):

| trường | ô | ×10 bắt | ÷10 bắt |
|---|---|---|---|
| startKw | 43 | 43 | 43 |
| battAh | 42 | 42 | 42 |
| exhTemp | 26 | 26 | 26 |
| exhFlow | 28 | 28 | 28 |
| backP | 34 | 34 | 34 |
| intake | 28 | 28 | 28 |
| coolAir | 7 | 7 | 7 |
| oil | 33 | 33 | 33 |
| coolant | 24 | 19 | 23 |
| tank trần / vỏ | 24 / 26 | 24 / 26 | 24 / 26 |
| weight trần / vỏ | 27 / 28 | 26 / 28 | 23 / 28 |

### N1, N2, N3
- N1: ô công suất in "NA" lưu trống (`drop.power`). Phép so định danh vẫn so NA ↔ NA. `rowsOf` không in dòng PRP trống.
- N2:
  - Tờ ghi thẳng hàng mà mã động cơ của trang có dạng "20V4000" / "12V 4000", hoặc tờ ghi ≥ 10 xi lanh → trống.
  - Tờ ghi chữ V mà số xi lanh lẻ → trống.
  - Trên 48 tờ: p307, p756.
- N3:
  - `readSheet(…, keep)` chỉ ghi `keepRows`: mỗi ô đã cắt một PNG cả hàng (nhãn + mọi cột, ô ± 12 điểm ảnh), tên `<khoá>-c<cột>-p<trang>-x<x0>-y<y0>.png`.
  - Bỏ cả ảnh khối bảng (b*), đoạn chữ (t*), ảnh xếp ô `cells-*.pgm` và page.html.
  - Bước chốt kiểm xoá ảnh của ô không trong danh sách soát.
  - Workflow chỉ đẩy tệp khớp `p<mã>/<khoá>-c<n>-p<n>-x<n>-y<n>.png`.

### Chốt kiểm giai đoạn 2 (`suppliers/ocr-sheets-gate.mjs`, bước "Checkpoint" của `sheets-ocr.yml`)
- Mỗi lượt (các tờ `done` của `_status.json`), tự động đếm:
  - số tờ loại, kèm model đọc được;
  - số ô nhận theo trường;
  - tờ "không thấy nhãn / lưới": thiếu một khoá có nhãn trên cả 48 tờ (`core`), hoặc không thấy lưới;
  - nhãn lạ: nhãn lưới không khớp nhãn nào của khối, trừ 3 nhãn đã biết "Engine water flow", "Generator specifications", "Governor type";
  - tờ có `eye`;
  - hãng / mẫu tờ mới, so với 17 hãng và 6 mẫu (tập hàng) của 48 tờ.
- Danh sách soát mắt. Ngẫu nhiên theo số lượt: chạy lại cho cùng danh sách.
  - 100 % ô `eye`.
  - Ô định danh (model, công suất, Hz, động cơ, tiêu hao) của tờ bị loại.
  - 3 tờ ngẫu nhiên đủ ô, khác hãng.
  - 30 ô ngẫu nhiên thuộc các trường có khoảng.
  - Tờ đầu tiên của mỗi hãng / mẫu tờ mới: đủ ô.
- Dừng: tờ loại > 10 %; một trường tụt > 25 điểm % so với 32 tờ gốc (mốc `gate.fill`, tính sau luật mới); ≥ 3 tờ không thấy nhãn / lưới; nhãn lạ trên ≥ 2 tờ; lượt dừng vì 401 / 403 / 429 / CAPTCHA.
  - Khi dừng, bước này ghi `_dung.json`. Không dừng thì ghi `_cho-soat.json`.
  - `ocr-sheets-run` không đọc tờ mới khi còn một trong hai tệp.
  - Soát xong và đúng hết: xoá `_cho-soat.json` rồi push (lượt kế chạy). Thấy 1 số sai: đổi tên thành `_dung.json`.
  - Số liệu lượt ghi ở `_gate-<lượt>.json` và Step Summary.
- Xong cả giai đoạn: đưa vào dữ liệu NCC sau khi điều phối đo lại. Bước này chưa có mã, đúng phạm vi.
- Thử trên 15 tờ mẫu như một lượt:
  - 199 ô soát: 3 tờ đủ ô + 25 ô C2. 5 ô C2 bốc được nằm sẵn trong 3 tờ đủ ô nên không tính lại.
  - DỪNG vì dầu (81 % → 47 %) và nước làm mát (63 % → 27 %). Các ô này bị bỏ vì `glyphMismatch` / không đủ phiếu, ví dụ p8 "109L" có 5 nét, p81 "49L" có 4 nét, p996 "1551L" / "16.5L".

### Ghi chú khi nhìn ảnh (11 ô đổi + ô định danh 3 tờ C1)
- p106: tờ in 400 / 610 kg, 100 / 50 L. Trong mọi tờ đã soát, máy ~300 kW nặng 1.900–3.850 kg.
- p259 Coolant capacity "1 L" (Yanmar 5 kW): tờ in như vậy.
- p310: ảnh tờ in model "KP-I25P", mã động cơ "JE493DB-02". Trang ghi "JJE493DB-02" (trang sai).
