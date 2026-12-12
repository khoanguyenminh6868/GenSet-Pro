# Keypower OCR: sửa C1 / C2 / N1–N3 sau soát #1483 và dựng chốt kiểm giai đoạn 2 (12/12/2026)

**Kết luận:** đã sửa C1 và C2 (hai lỗi chặn giai đoạn 2), N1, N2, N3, và dựng chốt kiểm giai đoạn 2 theo đúng mục "Đề xuất chốt kiểm". Đã `--rejudge` 48 tờ và so mọi ô: 11 ô đổi thành trống, 0 ô đổi số, 0 tờ đổi nhận / loại. Đã nhìn ảnh cả 11 ô và các ô định danh của p249, p268, p310. CHƯA chạy ~900 tờ: chờ soát PR.
- PR nháp **#1494** (nhánh `ocr/keypower-c1-c2`, đầu nhánh 6ed79576), CI xanh. KHÔNG merge.
- Kết quả: `ocr/keypower-run` **493f66ac** (mã PR + 9 JSON đổi; lượt Actions 48965761495 xanh, 0 tờ).
- Kiểm: `node --test suppliers/*.test.mjs` 2.730 qua, 0 lỗi; `verify.mjs` 0 lỗi. Test mới `ocr-sheets-c1c2.test.mjs` có hai ca âm: "8.5" → "85" kW đề bị bỏ (ngoài khoảng); "22,2" → "22 2" không bao giờ được nhận.
- C1, ba tờ đi đường "model chưa đọc được" (đã nhìn ảnh, đều đúng máy, đều vẫn nhận):
  - p249: tiêu hao 2.1 khớp trang; mã động cơ đọc chưa đủ phiếu.
  - p268: mã động cơ 4TNV106-GGE khớp trang, tiêu hao 12.69 cũng khớp.
  - p310: tiêu hao 6.6 khớp trang. Trang ghi mã "JJE493DB-02", tờ in "JE493DB-02": mã không khớp nên không dùng để nhận.
- C2:
  - Khoảng hợp lý theo kW cho 16 trường. Phân bố dùng để đặt: `keypower-ocr-sua-c1-c2-khoang.tsv`, 380 điểm, mỗi điểm một ô đã soát mắt.
  - Lỗi ×10 / ÷10 bị bắt ở MỌI ô đã nhận, trừ hai trường có khoảng rộng hơn ×10:
    - Coolant capacity: ×10 bắt 19 / 24 ô, ÷10 bắt 23 / 24.
    - Khối lượng bản trần: ×10 bắt 26 / 27 ô, ÷10 bắt 23 / 27.
  - Không nhận lượt đọc có dấu cách giữa hai chữ số.
- 11 ô đổi (`keypower-ocr-sua-c1-c2.tsv`):
  - p106 khối lượng 400 / 610 kg và bồn 100 / 50 L ở máy 320 kW: tờ in đúng như vậy, là khối kích thước của máy nhỏ; ngoài khoảng.
  - p43, p549 dòng sạc 35 / 55 A; p259 "Coolant capacity" 1 L: chưa đủ 5 tờ để đặt khoảng.
  - p307, p756: ô công suất "NA" (N1); kiểu xếp "Vertical in-line" cho 20V4000 / 12V 4000 (N2).
- N3: chỉ còn PNG cắt một hàng bảng cho mỗi ô trong danh sách soát; không còn ảnh khối, trang, đoạn chữ.
- Chốt kiểm (`ocr-sheets-gate.mjs`): thử với 15 tờ mẫu làm một lượt thì chạm điều kiện "trường tụt > 25 điểm %" ở dầu và nước làm mát. Lý do: tờ máy nhỏ hay mờ dấu thập phân, `glyphMismatch` bỏ ô. Lượt nhiều máy nhỏ sẽ dừng (đúng luật).

Câu cần Khoa quyết:
1. Trường có dưới 5 tờ đã soát (dòng sạc, Coolant capacity trơn, lưu lượng nước, quạt, gió hệ làm mát) chưa có khoảng nên để trống. Đề xuất: nhận; đặt khoảng sau khi giai đoạn 2 có thêm tờ đã soát.
2. Nước làm mát và khối lượng bản trần có khoảng rộng hơn ×10. Đề xuất: giữ khoảng như hiện tại, và luôn có hai trường này trong 30 ô C2 soát mắt mỗi lượt.
3. Điều kiện "tụt > 25 điểm %" so với 32 tờ (đa số máy lớn) sẽ dừng lượt nhiều máy nhỏ. Đề xuất: giữ (dừng để người xem), hoặc so theo nhóm công suất.
4. Vẫn chờ xoá tay 12 nhánh `tmp/keypower-crops-*` (proxy cấm xoá ref). Lượt 48965761495 không tạo nhánh mới (0 tờ).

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
