# PDF đợt 1 — pauway-tianjin, voltgent, kaihua-genset (12/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Việc: đọc tờ PDF một tổ máy (có lớp chữ, không OCR) của 3 NCC vào bảng `cn/`, đủ phần tổ máy / động cơ / đầu phát / BĐK.
- 3 PR nháp từ `origin/main`, đã gộp main (pauway / kaihua: baf08c94, voltgent: ee8285e3 — GitHub báo không xung đột với baf08c94), KHÔNG merge:
  - #1544 pauway — `pdf-dot-1/pauway` 1bbe2508b9e5fcaea6b2160e9ce6069bd3ad8805 — CI xanh.
  - #1546 voltgent — `pdf-dot-1/voltgent` 7b3c04146b9a93af3c58d17224600373e47f3d46.
  - #1552 kaihua — `pdf-dot-1/kaihua` 9c68ed508e3b239cb4c44d48817476d6acb5fe38.
- Nhánh thử tải / tách chữ: `pdf-dot-1/tai` f2984f1652ea5de9ac93561c9d73da9bc901d006 (Actions, max-parallel 3, 2 s / tệp, robots.txt; không 401/403/429).
- Tờ có chữ / nạp: pauway 500/508 → 460 · voltgent 2.407/2.407 → 535 (EN; 1.797 bản dịch) · kaihua 277/277 → 153.
- Soát mắt trước khi chạy hết (toạ độ chữ poppler / soát tay): pauway 20 tờ 0 sai · voltgent 25 tờ 0 sai · kaihua 20 tờ 0 sai.
- Độ phủ 26 trường: pauway 2 → 12 · voltgent 2 → 14 · kaihua 6 → 16 (số model không đổi ở cả 3 NCC).
- spec-diff (0 đổi ở cả 3): pauway 0 mất / 919 thêm · voltgent 50 mất (bảng "[EN]" cũ cùng URL được thay, soát từng bảng) / 535 thêm · kaihua 0 mất / 306 thêm. Đảo vai 0, chuẩn hoá 0.
- tab-to-may-so 0 lệch · verify 0 lỗi · test suppliers 0 lỗi (pauway 2.881, voltgent 2.881 sau gộp main; kaihua 2.883 sau gộp main ee8285e3).
- quality: pauway và kaihua viết lại mốc (lý do trong PR); hai PR cùng sửa `quality-baseline.json` → PR gộp sau chạy lại `--write-baseline`.
- Bản chuẩn NCC khác: doc tổ máy không đổi; doc động cơ / đầu phát chỉ đổi ở phần NCC của PR (geoOk, mục đại diện, hãng Stamford đọc từ tờ kaihua). generatordieselchina: 2 model hai đầu phát một dòng đổi thứ tự (phụ thuộc thứ tự có từ trước).
- Top 30 Gợi ý (cùng bidhist, gốc main): pauway 744 / voltgent 763 / kaihua 636 trên 1.112 lượt đổi — MỌI dòng đổi xếp được nguyên nhân (dòng mới của tờ, động cơ / đầu phát nhận fact từ tờ, chỉ đổi chỗ), 0 dòng phải soát.
- Kiểm chéo luật sau khi chạy hết: số trái luật của CHÍNH tờ bị bỏ (pauway 33, voltgent 87, kaihua 7); còn lại chỉ liệt kê (khác web, kW/kVA ≠ 0,8, tiêu hao, dòng điện) — `pdf-dot-1.tsv`.
- Công suất web KHÔNG thay; khác web liệt kê: pauway 81, voltgent 119, kaihua 70 model.
- Phần còn lại (chưa làm): voltgent 42 tờ mẫu "Industrial Range" (S5) chưa có bộ đọc; ô nạp khí cắt kiểu khác (~90 tờ voltgent) để chưa chuẩn.
- Câu hỏi cho Khoa: cuối tệp (6 câu).
- Thứ tự gộp gợi ý: #1544 → #1546 → #1552 (cùng khối hạ tầng trong `web/catalog.js`, `sheet-datasheets.mjs`; gộp xong một PR thì gộp main vào hai PR kia).
- Bảng chi tiết: `nghiem-thu/pdf-dot-1.tsv` (ncc, loại, n, tổ máy, chi tiết, nguồn), 1.164 dòng.

## 1. Hạ tầng chung (cả 3 PR)
- `web/catalog.js`: `SHEET_FORMATS` mục `parts: true` → `partsRecords` (bản ghi động cơ mang thông số tổ máy + động cơ, encSpecs; bản ghi đầu phát CHỈ khi tờ ghi mã; BĐK chỉ khi `controllersIn` ra model), `sheetLabels` / `sheetKeeper` (đọc nhãn, giữ mọi dòng đã nhìn theo thứ tự trang), `sheetGates` (luật kiểm chéo của chính tờ: tiêu hao 0,15–0,6 L/kWh và 100 > 75 > 50 %, dòng điện ↔ kVA/(√3V) 4 %, kWm ∈ [kWe; 1,6 kWe], v/p ↔ Hz, 2–60 kg/kVA, kích thước 300–16000, "NNV" của mã, xi lanh × lỗ × hành trình ↔ dung tích 5 %). Số trái luật thì BỎ (ghi chú), không sửa.
- `suppliers/sheet-datasheets.mjs`: tờ chỉ nhận khi web có cùng model + cùng động cơ (+ cùng tần số nếu web ghi), đúng một tờ cho cặp; dòng web ghi thêm động cơ khác cùng dòng: chưa nạp; kiểm đọc lại từ rows đã giữ ra y kết quả (`reread` 0 ở cả 3).
- Bảng tờ chèn thẳng vào `cn/` + `sources/` (nguyên văn chữ PDF), không lưu PDF / ảnh.

## 2. pauway-tianjin (#1544)
- Hai bố cục (发动机规格 / 发动机参数). 8 tờ 404; 15 không phải mẫu tờ tổ máy; 2 tên in khác tệp; 21 khác động cơ web; 2 model chưa có trên web.
- Soát 20 tờ: 754 ô ✓, 5 ô ✗ là standby kW PWSC chồng dòng ở bản `-layout`, soát tay đúng.
- Độ phủ: tần số 459, điện áp / pha / PF 440, dòng điện 434, tiêu hao 441 / 416 / 415, kích thước 426, khối lượng 441.
- quality: `engPower` thiếu tốc độ 58,8 → 62,9 % (tờ ghi tốc độ ở dòng đầu, không lặp trong mục động cơ).
- Top 30 (gốc cba3c857): 33 dòng mới; 1.285 động cơ có tờ; 361 đầu phát có tờ; 284 cả hai; 1.315 chỉ đổi chỗ.

## 3. voltgent (#1546)
- Mẫu "DIESEL GENERATOR SET /": tên tổ máy ở chân mọi trang; không có model đầu phát (không gán). Đơn vị PDF đẩy xuống dòng sau ("| L/s | …", "| L | …") được nối (lúc đầu sót ~680 ô, sửa trước khi chạy hết). Ô "Diesel Engine" cắt ở 11 ký tự → dòng "Engine model" (+16 tờ); dòng Engine model cũng cắt → khác web, không nạp (15).
- 50 bảng "[EN]" cũ: 44 có bản mới; 4 đổi cách viết mã (KTA19-G8 A → KTA19-G8A …); 2 không nạp (tờ tự mâu thuẫn QSM11-G3 / QSL8.9-G30; VC68-5-S3 khác web). Thông số cũ không còn: ô cắt "Liquid (water +" (18), phần đầu phát không mã (44 — bản chuẩn không có chỗ gắn).
- `CUT_JOIN_LINES` (K1): danh sách voltgent cập nhật theo số tờ mới (14 → 138 ô, 4 mẫu chữ đã có tiền lệ).
- Top 30 (gốc 58c24056): 278 dòng mới; 2.052 động cơ có tờ; 1.516 chỉ đổi chỗ; 1 dòng yunding QSM11G3 rơi khỏi danh sách vì QSM11-G3 mất bảng tờ cũ (tờ tự mâu thuẫn).

## 4. kaihua-genset (#1552)
- Hai mẫu: HC (hàng định mức theo điện áp đầu trang, kiểm khớp ESP / PRP; 4 cách tách tiêu đề cột) và KH (ô model + điện áp gộp, Open / Silent).
- Không nạp: 36 model chưa có trên web, 70 khác động cơ web, 14 dòng web ghi hai động cơ (Weichai + Baudouin; nạp thì bản chuẩn tách 2 doc), 2 tên in khác tệp (hc-220gf.pdf in BF-P220), 2 không đúng mẫu.
- Tờ tự mâu thuẫn: KH 127/220 V ở hàng định mức mà mục đầu phát 400 V; HC-1000GF "18 in V" cho 12V4000 (bỏ số xi lanh).
- quality: `voltage` thiếu đơn vị 9,6 → 15,1 % (HC ghi "400/230" dưới "Voltage" không đơn vị: để thiếu).
- Top 30 (gốc 58c24056): 999 dòng của kaihua; 466 động cơ có tờ; 583 đầu phát có tờ; 228 cả hai; 1.466 chỉ đổi chỗ.

## Câu hỏi cho Khoa
1. pauway PWSC ghi "基本功率" (công suất cơ bản): có coi là prime không? (đang chỉ đọc standby)
2. Tờ của model chưa có trên web (pauway 2, voltgent 1, kaihua 36): có nạp không?
3. kaihua 14 model web ghi hai động cơ trong một dòng: nạp tờ và gộp doc ở bản chuẩn không?
4. Tờ khác động cơ với web (pauway 21, voltgent 29, kaihua 70): giữ không nạp, hay cần soát NCC nào đúng?
5. Trường không có khoá đọc (brand, made_in, genset_type, load_step, iso8528_class) — tờ có ghi một số; có thêm khoá không? (không thêm trường khi chưa duyệt)
6. voltgent: làm bộ đọc mẫu thứ hai "Industrial Range" (42 tờ) và thêm các ô nạp khí cắt kiểu "Turbocharger and" + "intercooled" vào `CUT_JOIN_LINES` không?
