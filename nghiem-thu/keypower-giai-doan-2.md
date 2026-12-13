# Keypower OCR giai đoạn 2 — XONG LƯỢT, CHỜ ĐIỀU PHỐI (13/12/2026 06:55Z)

**Kết luận:** 19 lượt xong, hàng đợi hết (968 trang; còn 4 trang link PDF trả 404: p1130 p461 p1076 p373, không đọc được).
**861 tờ đọc, 808 nhận.** Lượt 10–19: 440 đọc / 416 nhận, soát mắt 4439 ô (861 ô công suất) → **0 ô sai** (lượt 1–9 trước đó cũng 0 sai
sau #1533). Dữ liệu ở `ocr-data/keypower/` nhánh `ocr/keypower-run` (đầu `1ad67869`); KHÔNG mở PR dữ liệu (theo brief, chờ điều phối).
- PR: #1590 MERGE (nhãn `maxexhausttemperature`), #1603 MERGE (thử lại lỗi mạng), **#1610 chờ review** (`1a5d22aa`: numVote
  engPrime / engStandby + `--revote` + ô NA/1500 + nhãn `coolingsystemdesign`, `enginewaterflowtoengine`; CI xanh, đã gộp main).
- Câu chờ quyết:
  6. Mẫu tờ Cummins (p64 p546 p543 p552 p69 …) không in hàng tỉ số nén mà `compr` là khoá core → lượt có ≥ 3 tờ mẫu này dừng. Đề
     xuất: bỏ `compr` khỏi `gate.core` hoặc thêm mẫu vào `gate.shapes`.
  7. (MỚI) Bỏ phiếu ô model cũng phân biệt hoa / thường: p127 lượt 19 "KP-V200P" / "KP-v200P" → mất tờ. Đề xuất đo như câu 5 trước khi sửa.
  8. (MỚI) `coolAir` tờ in số KHÔNG đơn vị ("20", "17": p162 p994 p863 p151) không nhận (đúng luật, không đoán đơn vị); mất nhãn hàng vẫn
     tính là ô có in → lượt 17 dừng sát ngưỡng. Đề xuất: giữ luật; nếu muốn, xem đơn vị ở nhãn hàng / tiêu đề trước khi đổi.
  9. p99: tờ in PRP 236 > ESP 213 (kW/rpm động cơ) → bỏ cả hai (luật có sẵn); giữ hay không do điều phối quyết.
- NỢ khung (cuối đợt, một lần, đổi khung → đo lại cả tờ + sinh lại mốc): nước động cơ, nhiệt độ khí xả (hai cách viết), tốc độ piston,
  công suất đề nhiều máy đề, `Cooling system design` ở khối khác.
- Việc 3: 101 trang sitemap không ghi Hz = 0 tổ máy; p1146 p1147 máy phát gas (không trong hàng đợi diesel).
- Chờ xoá tay: nhánh `tmp/keypower-crops-*` (mọi lượt, gồm `-power-49068004559-1`), `ocr/keypower-powercrops` (proxy cấm xoá ref).
- Chi tiết từng lượt: `keypower-giai-doan-2.tsv`.

# (trước) câu 5 XONG (13/12/2026 04:58Z), lượt 14 đang chạy

**Câu 5 (điều phối duyệt a + b, 04:40Z):** PR nháp **#1610** (`08a92d22`, từ main): `engPrime` / `engStandby` bỏ phiếu theo phần số
(`numVote`, lưu "N/rpm (kW/rpm)"), `--revote`, ô "NA/1500" / "-/1500" không có số, `groups` 2 trường sinh lại từ 48 tờ mốc; 2998 test.
Gộp vào nhánh chạy (`7d2ffa67`, xung đột `suppliers/CLAUDE.md` với #1603: giữ cả hai), `--revote` (`956b14e7`): so MỌI ô 688 tờ →
0 đổi, +148 ô đọc, +140 ô nhận, 0 tờ đổi nhận / loại; **mất 1 ô: p99 engStandby 213** — engPrime mới 236 > 213, luật có sẵn
PRP ≤ ESP bỏ cả hai; ảnh xác nhận TỜ in 236/1500 và 213/1500 (tờ tự mâu thuẫn, không phải OCR sai) → không đổi luật, nêu để điều
phối biết. Soát mắt 142 ô (140 mới + p99 ×2): **0 sai** (tôi đủ 4 trang + agent con độc lập). Lượt 13 tính lại: engStandby 28 / 37,
không dừng. `_dung.json` đã xoá → lượt 14 (`617dde12`). #1603 và #1610 cùng sửa `suppliers/CLAUDE.md` + `ocr-sheets-run.mjs`:
merge cái sau sẽ cần gộp tay `suppliers/CLAUDE.md` (giữ cả hai đoạn).

# (trước) DỪNG ở lượt 13 (13/12/2026 04:25Z), chờ điều phối

**Kết luận:** lượt 10–13 đọc 179 tờ, nhận 170; soát mắt 1885 ô (358 ô công suất) → **0 ô sai**. Tổng 13 / ~19 lượt, 600 tờ đọc,
562 nhận. Lượt 13 (run 49060508499-3; lần 1, 2 hỏng ở Read sheets, lần 3 OK 04:10Z): 41 đọc / 39 nhận / 2 loại (4,9 %) / 7 không PDF;
441 ô (82 công suất), 0 sai. **DỪNG vì `engStandby` đọc 21 / 39 ô có in (thiếu 10,3 > ngưỡng 9,8)**; `_dung.json` GIỮ NGUYÊN.
- Nguyên nhân (đo trên MỌI tờ nhận lượt 1–13): bỏ phiếu so chữ PHÂN BIỆT hoa / thường, phần đơn vị OCR lúc "kW" lúc "KW" (p156: 6 / 6
  lượt "480/1500", 4 "kW /rpm" + 2 "KW /rpm" → hai giá trị ≥ 2 phiếu → "không đủ phiếu"). 282 ô `engPrime` / `engStandby` không đủ
  phiếu; bỏ phiếu không phân biệt hoa thường (`upper` đã có trong khung, hai hàng này không bật) thì nhận thêm **144** (84 engPrime,
  60 engStandby), 138 vẫn không đủ. Danh sách 144 ô ở `.tsv` mục "engPrime / engStandby hoa thường". Không sinh số sai (chỉ mất ô).
- Hai ô in không có số công suất: p290 "NA/1500", p391 "-/1500" (phép đếm vẫn tính là ô có in).
- Câu 5 (MỚI, cần quyết — đổi luật nhận số nên tôi không tự làm):
  (a) Đề xuất: `engPrime` / `engStandby` bỏ phiếu theo PHẦN SỐ "kW/rpm" (bỏ khoảng trắng, không phân biệt hoa thường phần đơn vị),
  lưu giá trị chuẩn "N/rpm (kW/rpm)"; KHÔNG dùng `upper` nguyên dạng vì lưu thành "(KW /RPM)". Phiếu nằm trong `readSheet` nên phải
  bỏ phiếu lại từ `sheet.raw` cho mọi tờ đã đọc (thêm đường `--revote`), so trước ↔ sau mọi ô, soát mắt 144 ô mới nhận.
  (b) `cellStats` coi "NA/1500", "-/1500" là ô không có số (như TBD). Chỉ (b) thì lượt 13 hết dừng (21 / 37) nhưng giữ nguyên lỗi
  (a) — không đề xuất làm (b) một mình.
  Lựa chọn khác: xoá `_dung.json` chạy tiếp, sửa (a) cuối đợt cùng NỢ khung (các lượt sau có thể dừng lại vì cùng lý do).
- Loại lượt 13: p270 OAN (ảnh KP-M650P, OCR "KP-ME50P"), p497 đúng (tờ in KP-H913P, trang KP-H900P). p546 c1 (ảnh 1275/1594), p799 c1
  (ảnh 600/750) không đủ phiếu. p730 dài OCR 1480 (ảnh 1460), p188 cao 1780 (ảnh 1760) tự bỏ.
- PR: #1590 (nhãn `maxexhausttemperature`) MERGE `cd0f559a`; #1603 nháp (thử lại khi lỗi mạng, 2974 test) đã gộp vào nhánh chạy, chờ review.
- Lỗi mạng: lượt 12 hỏng 2 lần, lượt 13 hỏng 2 lần (cả với mã #1603 — 5 lần thử mỗi địa chỉ vẫn hết giờ), chạy lại sau 12 phút đều qua.
- 101 trang sitemap không ghi Hz: 0 tổ máy (72 tải giả, 9 bồn dầu, 9 bơm, 5 đèn, 4 tích điện, 2 máy xúc); p1146 p1147 máy phát gas.

# (trước) DỪNG ở lượt 7 (12/12/2026; lượt 4–6 xem dưới)

**Kết luận:** soát lại MỌI ô công suất của 133 tờ nhận ở lượt 1–3 bằng ảnh mới cắt trên runner: **266 ô, 250 ô có số khớp ảnh, 0 sai**
(16 ô trống có lý do đúng); p274 3 ô mới khớp. Lượt 4 (run 49013171018-1): 43 tờ đọc, 42 nhận, 1 loại, 7 trang không PDF; soát 440 ô
(gồm 86 ô công suất, nhờ mã #1541) → **0 ô sai**. Lượt 4 **DỪNG** do chốt kiểm: nhãn lạ "Coolant capacity engine" và "Exhaust gas
temperature" trên 2 tờ p547, p68 (mẫu tờ mới). `_dung.json` GIỮ NGUYÊN; 4 / ~19 lượt, 187 tờ đọc, 175 nhận.
- Câu 3 (MỚI, cần quyết): hai nhãn lạ là hàng có thật của mẫu tờ mới (không phải OCR rác: tờ đọc đủ, ô khác khớp ảnh). Đề xuất: xoá
  `_dung.json` cho chạy tiếp (hai hàng này khung chưa đọc nên bị bỏ qua, không sinh số); thêm hàng vào khung là việc riêng (đổi khung
  phải đo lại cả tờ + sinh lại mốc). p1006 loại OAN (ảnh "KPX-H569P" = trang, OCR "KPX-HS69P"): mất tờ, không sinh số sai.
- `ocr/keypower-run`: gộp main `58c24056` (`e8cec0cf`, `[skip ci]`) → `--rejudge` (`2467c057`) → gộp #1541 (`[skip ci]`) → bỏ `_dung.json` (`4470a74f`) = lượt 4 (run 49013171018).
- `--rejudge` (mã #1533, 198 tờ): p274 bỏ prime "8900/1125" (+ dầu 130 L, nước 120 L, khí nạp 1.15 m3/s), p101 bỏ prime "220/250", p781 bỏ cả hai cột; 195 tờ y nguyên, 0 tờ đổi nhận / loại.
- Ảnh hàng công suất (kèm hàng tiêu đề PRP / ESP): workflow phụ `sheets-power-crops.yml` (PR #1541) run 49011034901: 180 / 180 tờ nhận
  trên nhánh cắt được, 0 PDF đổi băm, 0 lỗi, không 401 / 403 / 429. Ảnh ở `tmp/keypower-crops-power-49011034901-1` (360 PNG một hàng);
  p274 3 ô mới: run 49013064041 → `tmp/keypower-crops-power-49013064041-1`. Không PDF / ảnh trang lên git; main và nhánh chạy không nhận ảnh.
- Bảng từng tờ (tờ | lượt | c1 nhận | c2 nhận | ảnh | khớp?): `keypower-giai-doan-2.tsv` mục "Soát lại công suất".
- PR #1541 (nháp, từ main): workflow phụ + `cropRows`; `keepRows` cắt hàng công suất kèm hàng tiêu đề; chốt kiểm đưa MỌI ô công suất
  của tờ nhận vào danh sách soát (giữ ảnh); soát #1533 N1 (cột ESP của luật PRP > ESP vào danh sách soát), N2 (test vế kVA), N3 / N4 (ghi `suppliers/CLAUDE.md`).
  54 test qua; đột biến N1 / N2 đỏ. Mã #1541 ĐÃ gộp vào `ocr/keypower-run` để lượt 4 dùng (diff nhánh chạy ↔ #1541 ngoài `ocr-data/` rỗng).

**Lượt 5–6 (12/12/2026):** lượt 5 396 ô 0 sai; lượt 6 448 ô 0 sai nhưng DỪNG (`_dung.json` giữ). Tổng 6 / ~19 lượt, 282 tờ đọc, 261 nhận.
4. **(MỚI) Lượt 6 dừng, ba điều kiện — đề xuất cho chạy tiếp:**
   (a) loại 5 / 47: 4 tờ loại ĐÚNG luật (p178 KP-D70P ↔ KP-D73P, p440 KP-B40P ↔ KP-B45P, p50 P / S, p503 mã động cơ tờ 4BTA3.9G2 ↔ trang
   4BTA3.9-G2), 1 oan (p1008 OCR 6 → E) → không nới ngưỡng, xoá `_dung.json`.
   (b) compr 25 / 41: 10 / 16 ô trống là tờ tự in lỗi "17:01" (luật bỏ ĐÚNG, ảnh xác nhận) mà phép đếm tỉ lệ vẫn tính là "ô có in, đọc
   không được"; 5 ô OCR lẫn 6 / 8 / 5 nên không đủ phiếu (không sinh số sai). Đề xuất PR nhỏ: `fillCheck` coi ô "tờ in … (lỗi in tỉ số
   nén)" như TBD (không phải ô có in); không nới ngưỡng.
   (c) nhãn lạ "pistonspeed" (p521 p533 p551) là hàng thật của tờ → thêm vào `gate.knownLabels` như hai nhãn lượt 4 (NỢ: thêm hàng vào khung).
   Nợ nhỏ: mã động cơ chỉ khác hoa / thường được nhận theo chữ OCR (p749 "12v4000G24S", p752 "20v4000G14S"): nên lưu viết hoa.

5. **(MỚI) Lượt 7 (49025885745-1): 45 đọc, 43 nhận, 394 ô soát, 0 sai — DỪNG vì công suất đề (startKw) 28 / 43.** 6 / 15 ô trống là tờ
   in NHIỀU máy đề ("2x10", "2x8.5", "6/5.5", "4.2/5.0"): khung chỉ nhận một số nên bỏ theo thiết kế, OCR đọc đúng; 3 tờ không thấy
   nhãn; 4 ô OCR lẫn dấu thập phân / 6↔8 (không đủ phiếu, không sinh số sai); p287 TBD bị một phiếu "8D" nên tính là có in; p538 tờ tự
   lệch hàng. Đề xuất (như câu 4b): `cellStats` coi ô startKw dạng nhiều máy đề ("NxA", "A/B") là không có số đọc được (không nhận
   số, không nới ngưỡng) và ô mà mọi phiếu khác đều "TBD" là tờ ghi TBD; xoá `_dung.json`. Không nhận "2x10" làm số: phải quyết cách lưu.

Câu cần điều phối quyết:
1. **Gộp #1541 vào nhánh chạy trước khi review.** Đã làm để lượt 4 giữ ảnh công suất (theo brief "nếu tiện"). Nếu điều phối muốn
   nhánh chạy chỉ mang mã main: đề xuất giữ (đổi nhỏ, test xanh); merge #1541 rồi lần gộp main sau sẽ sạch.
2. Nhánh tạm cần xoá tay (proxy cấm xoá ref): `tmp/keypower-crops-48957819122`, `-48992381254-1`, `-48995392804-1`, `-48996885975-1`,
   `tmp/keypower-crops-power-49011034901-1`, `-49013064041-1`, nhánh kích hoạt `ocr/keypower-powercrops`. Đề xuất: xoá sau khi #1541 merge.

## Soát lại công suất lượt 1–3 (12/12/2026)
- Trang soát ghép bằng `sheetrev.py` (7 trang, 20 tờ / trang). Trang 0 và trang 5 tôi tự xem; trang 1–6 agent con xem đủ (113 tờ, 0 lệch).
  Ô bị đè nhãn (p781, p101, p274 c2) tôi tự kiểm theo dữ liệu: p101 c2 "220/275" khớp ảnh; p781, p274 c2 trống.
- 16 ô trống: NA / N/A in trên tờ (p282, p295, p298, p300, p754 c2; p284, p695 c1), không đủ phiếu (p115 c1 900/1125, p239 c2 1520/1900,
  p264 c2 17.6/22, p73 c1 1600/2000 — số ảnh để tham khảo, ô trống không sai), luật 0,8 (p274 c1 ảnh 900/1125 OCR "8900/1125"; p101 c1
  tờ in 220/250; p781 tờ in 105/100 · 116/110 → bỏ cả hai cột).

## Lượt 1–3 (trước)
- Lượt 3 (48996885975-1) DỪNG: tờ bị loại 5 / 48 > 10 %; 1 ô nhận sai p274 "8900/1125" (ảnh 900/1125) → #1533. Loại: p1107 tờ
  KP-YC2500P ↔ trang KP-YC2750P; p681 P / S; p269 / p729 động cơ ảnh 4TNV106-GGE ↔ trang 4TNV106T-GGE (đúng luật B); p112 model OCR không đủ phiếu.
- Lượt 1 (48992381254-1): 49 tờ, nhận 47; loại p228 (oan: OCR "KP-W675P" → "KP-WE75P" 6 / 6 lượt), p47 (tờ P / trang S, đúng).
- Lượt 2 (48995392804-1): 47 tờ, nhận 43; loại p340 (OCR mã động cơ "4Z3.0-G21" → "473.0621"), p990 (model KPX-SN650P không đủ phiếu), p51 / p531 (P / S, đúng).
- OCR đọc 6 → 8 ở kích thước / khối lượng (p733, p264 "1630 / 650" → "1830 / 850"; p76 "6006" → "8006"): đều tự bỏ ("chỉ đọc được một cột"), không lọt.
- Cách soát: lượt 1 tôi xem đủ 27 trang ảnh; lượt 2–3 agent con xem đủ trang (11 / 11), tôi xem lại trang đầu và tự kiểm mọi ô agent nêu.
- `--rejudge` 48 tờ mốc (22f8a3d6) bằng mã 47d770ff: 0 ô nhận đổi, 0 tờ đổi nhận / loại.
