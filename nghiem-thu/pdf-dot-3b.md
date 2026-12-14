# PDF đợt 3, phần B — OCR 80 tờ PDF ảnh bằng tesseract trên Actions (14/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- OCR XONG trên GitHub Actions (miễn phí, không gọi API): nhánh tạm `pdf-dot-3/ocr` (chỉ chữ OCR + hộp chữ TSV; PDF chỉ ở `actions/cache`, ảnh soát chỉ in ra log job, không commit). Hàng đợi 80 tệp: **77 tải + OCR** (369 trang, sha256 khớp hàng đợi, 0 lỗi 401 / 406 / 429 / TLS / CAPTCHA); **không tải 3**: baifapower.cn 1 (Khoa chốt bỏ), rcg-power 2 (robots.txt của images.yybcdn.com trả **403** → dừng NCC, không lách).
- 3 lượt độc lập: A 300 dpi `--psm 6`, B 450 dpi `--psm 4`, D 400 dpi `--psm 6` (D chỉ koten, vì B đọc "4" đầu mã thành "A"). Ô nhận khi ≥ 2 lượt giống, không lượt nào ra giá trị KHÁC cũng hợp lệ, và qua kiểm chéo (kW = 0,8 × kVA; số trong mã = kVA; mã động cơ có ở NCC khác; xi lanh / dung tích / điều tốc = giá trị nhiều NCC khác nhất của cùng động cơ, ≥ 2 NCC; tờ đơn: π/4·nòng²·hành trình·xi lanh = dung tích ±3 %).
- **Đọc được: koten-power** — 37 / 39 tệp (15 catalogue series × 1–4 trang + 22 tờ đơn KF/KI); không đọc 2 tệp "Air Cooled Series" (bảng theo cột). 404 dòng catalogue thấy, **301 dòng qua luật**; 22 tờ đơn: 21 qua công suất, 17 có mã động cơ qua luật.
- **Nạp (PR nháp #1686, nhánh `pdf-dot-3/b`, base `pdf-dot-3/a1` = chồng #1663)**: **35 dòng mới** (model + động cơ chưa có ở koten) ở 9 bảng n4016–4024; **91 dòng OCR cũ CÙNG URL** (n4003–4008, 4013) giữ nguyên mọi ô cũ, chỉ thêm 243 ô (xi lanh 90, điều tốc 89, dung tích 64). Không thêm bản ghi cho 192 dòng (catalogue + tờ đơn) đã có (168 trùng hệt, 20 khác công suất với nguồn khác, 3 trùng bảng cũ không có ô mới, 1 trùng mã OCR cũ đọc sai) — danh sách ở `.tsv`.
- **Bỏ vì lệch / trượt kiểm chéo**: 103 dòng catalogue — công suất: < 2 lượt giống 9, 2–3 lượt cùng số nhưng trượt kW ↔ kVA / mã ↔ kVA 20 (tờ tự làm tròn, mã đọc sai như "KWE00D6", "/" ở ô trống); mã động cơ: < 2 lượt giống 20, qua 2 lượt nhưng không NCC nào khác có 13 ("4839-G12", "KTASO-G3"…); dòng chỉ 1 lượt thấy 37; số dòng cùng mã khác giữa các lượt 4. Trong dòng nhận, ô xi lanh / dung tích / điều tốc lệch hoặc trượt cũng để trống (lý do từng ô ở `.tsv`). Tờ đơn: 4 tờ mã động cơ < 2 lượt (B đọc "ADW…"), KF28D6 tự in sai ("Standby 24 KVA / 30 KW").
- **Soát bằng mắt**: mọi dòng nhận của mọi trang catalogue (30 vùng ảnh) + tờ KF20D6 + mọi ô công suất lệch → **0 ô sai**. Tờ in lạ nhưng đúng ảnh (giữ như tờ): "V8"/"V12" ở cột xi lanh, "Electronicl", KDP-250…1700 (Perkins 60 Hz trang 2).
- NCC khác: không nạp — keliang / lister-petter / yto (vai hãng động cơ / đầu phát, luật); lees leaflet Mitsubishi (9 model đã có tờ chữ ở #1665); bobig / senci / slong (OCR vỡ cột hoặc mất mã model); saonon / tide / teksan / sunny / yingtai / genmac (không có bảng tổ máy diesel theo dòng).
- Kiểm (nhánh 6bb055a0): test suppliers 3.319 đạt / 0 lỗi (gồm `pdf-dot-3b-koten-ocr.test.mjs` 3 ca), bot 340 / 0, web spec-norm 251 / 0; CI #1686 xanh; verify 0 lỗi, spec-diff a1 ↔ nhánh **NCC khác 0 đổi**, koten 0 đổi theo vị trí ("496 mất / 531 thêm" = dịch số thứ tự bảng; theo nội dung 0 mất / 35 thêm / 91 chỉ thêm ô), đảo vai 0 → 0, quality --check không xấu đi (mâu thuẫn dung tích giữa NCC 168 → 167), tab-to-may-so 0 lệch, mọi ô mới có nguyên văn trong chữ OCR ≥ 2 lượt (547 ô, 1 ngoại lệ: mã KF20D6 theo tên tệp). Top 30 (do-gop tuần tự 2 lượt song song, cùng bidhist 990 gói / 1.129 lượt; gốc a1 5824b640 ↔ nhánh): **11 lượt đổi**, 12 dòng vào / 12 ra, **0 chưa giải thích** (mục 5).

**Câu cần Khoa quyết (kèm đề xuất)**
1. Bảng OCR cũ khác URL (n4001 / 4002 Cummins "(5)", 4009 / 4010 Kofo, 4011 / 4012 Yangdong, 4014 / 4015 Perkins "(5)") là bản khác của cùng catalogue mà lượt mới đọc ("(3)", "(7)", "(10)", không số): 132 dòng trùng chỉ thiếu xi lanh / dung tích / điều tốc. Thay bảng cũ bằng bảng mới (giữ dòng cũ lượt mới không đọc được)? Đề xuất: có, PR riêng, khi mọi ô cũ được lượt mới đọc lại giống hệt.
2. Mã đọc sai ở bảng OCR cũ: n4005 "KB30DS", "KB60DS", n4014 "KP180DS5" (ảnh in KB30D5 / KB60D5 / KP180D5). Sửa mã (ngoại lệ tường minh, kèm ảnh)? Đề xuất: có; KP180D5 của lượt mới hiện KHÔNG nạp để khỏi hai bản ghi cùng máy.
3. Tờ tự làm tròn kW ≠ 0,8 × kVA mà 3 lượt + ảnh cùng số (KB18D5 15/18, KY31D5 28/34, KC475D5 418/520, KP900D5 728/900 … 18 dòng): giữ luật bỏ (đề xuất) hay nạp như tờ in?
4. 16 tờ đơn KF/KI (có nòng / hành trình / tốc độ) trùng dòng catalogue n4013 / 5001 cùng model + động cơ: thay dòng catalogue bằng tờ đơn? Đề xuất: chưa — tờ đơn và catalogue 2025 lệch nhau ở 5 ca (KF40D5 35,2 ↔ 35 kW standby, KF20D6 ↔ "KF25D6" cùng 4DW81-28D 16/20 …), cần Khoa chọn nguồn ưu tiên.
5. lees leaflet Mitsubishi: 9 model LSSM…S3 có tờ chữ ở #1665 nhưng tờ chữ không có công suất; leaflet có (8 / 9 dòng 2 lượt khớp, kW = 0,8 × kVA). Bù công suất từ leaflet? Đề xuất: có, PR riêng sau khi #1665 vào main.

## 1. Tải + OCR
- Workflow `pdf-dot-3-ocr.yml` (nhánh tạm mồ côi `pdf-dot-3/ocr`, chỉ `ocr/`): `ocr.mjs` tải (robots.txt, 2,5 s / yêu cầu, 401 / 403 / 406 / 429 / TLS / không phải PDF → dừng NCC; robots.txt trả 401 / 403 → dừng NCC), so sha256 với hàng đợi, OCR song song 4 lõi; `extra.mjs` lượt D; `show.mjs` cắt vùng ảnh in base64 ra log (artifact bị proxy chặn ở cloud). Run: 49188111483 (lượt đầu, huỷ sau 5 giờ — tranh luồng OpenMP, xem bẫy), 49272873524 (A + B, 33 phút), 49280422007 (D + ảnh soát), 49281576949 (cắt lại 26 vùng).
- Đầu ra mỗi tệp: `ocr/out/<ncc>/<sha12>/meta.json` (URL, sha256, dpi từng trang, OSD xoay) + `p<k>.<A|B|C|D>.txt / .tsv`. C = chi_sim+eng cho NCC chữ Trung (chỉ để đọc nhãn).
- Nhánh tạm `pdf-dot-3/ocr` chỉ chứa chữ OCR; xoá sau khi xong (proxy cấm xoá ref → nhờ xoá tay), cùng các run có ảnh trong log (49280422007, 49281576949) nếu muốn.

## 2. koten — cách đọc
- Catalogue series: dòng "Model | PRP kW kVA | ESP kW kVA | Engine Model | Engine Prime Power | Cyl | Gov | Displacement (L) | Alternator | Dim | G.W.". Mã tổ máy chuẩn hoá chữ O/S/I trong phần số và "DS" → "D5" ở tờ 50 Hz, rồi số trong mã phải = kVA. Cùng mã in nhiều dòng (KC250D5 NT855-GA / NTA855-G1, KC375D5 ba cấu hình ở hai trang) → ghép theo (mã, thứ tự trong trang), mỗi dòng một cấu hình.
- Không nạp (không có kiểm chéo): công suất động cơ, đầu phát KA-… (đầu phát của chính koten) / Stamford, kích thước, khối lượng.
- Tờ đơn: nhãn "Prime Power", "Standby Power", "Frequency", "Model" (sau mục ENGINE), "No. of cylinders", "Bore", "Stroke", "Displacement", "Engine speed", "Governor".

## 3. Dòng mới (n4016–4024) và ô thêm vào bảng cũ
Danh sách đủ ở `.tsv` (loại `nap-moi`, `them-o-vao-dong-cu`). Bảng mới: 4016 Cummins 50 Hz (3) 2 dòng · 4017 SDEC 50 2 · 4018 Perkins 50 10 · 4019 SDEC 60 2 · 4020 Cummins 60 (3) 5 · 4021 Kofo 60 (10) 1 · 4022 Perkins 60 11 (9 dòng KDP-…) · 4023 Baudouin 50 2 · 4024 tờ đơn KF20D6 1 (loại KP180D5 trùng KP180DS5 cũ).

## 4. Chỗ trái nhau với nguồn đã có (không đè)
`.tsv` loại `da-co-khac-cong-suat` (20): phần lớn trang web ghi số lẻ (137,5 / 412,5 / 70,4) còn catalogue làm tròn (138 / 413 / 70); khác thật: KW440D5 web n350 384/480 ↔ catalogue 400/500; KW550D5 web n286 500/625 ↔ 484/605; KB375D5 web n346 320/400 ↔ 330/413; KB400D5 web n122 352/440 ↔ 360/450; KB800D5 web n114 720/900 ↔ 704/880; KC525D5 catalogue 2025 n5001 480/600 ↔ 460/575; KS313D5 / KW313D5 n5001 275/344 ↔ 280/350.

## 5. Kiểm
- Test: `node --test suppliers/*.test.mjs` 3.319 đạt / 0 lỗi; `bot/test` 340 / 0; `web/test/spec-norm` 251 / 0; `api/test` không có ca. CI #1686 (suppliers, server) xanh.
- Top 30 (`pdf-dot-3b-top30.tsv`, `topcmp3b.mjs`): 11 / 1.129 lượt đổi, 0 chỉ đổi chỗ.
  - 9 lượt (IB2200032133, IB2200083057, IB2300277166, IB2400303471, IB2400362458, IB2400495407, IB2500291421, IB2500342833, IB2600192365): CÙNG một dòng koten ra / vào vì chữ dòng dài thêm 3 ô mới (KB500D5, KS180D5, KB150D6, KS550D6, KB1500D5; KB60DS thêm 3 ô trống do đổi đầu bảng) — không đổi máy, không đổi thứ hạng.
  - IB2300288169: động cơ 6ETAA12.8-G21 có bản ghi koten được thêm ô (KS400D5 n4007: 6 / 12.8 / Electronic) → điểm các dòng cùng động cơ đổi: jet-power SD440 và bobig BSD45375S ra, voltgent P4503 và elitech EPS200SDA3 vào (ranh top 30).
  - IB2200082109: hai dòng koten cùng động cơ YM6S4L-D, cùng 200/250 · 220/275: KY250D5 (n5001) ra, KDY-250/S (tờ n1035) vào — đổi bản đại diện ở ranh, do thứ tự bảng koten dịch khi chèn n4016–4024 trước n5001.
- Lượt do-gop gốc đầu bị kernel giết (hết bộ nhớ khi chạy cùng trọn bộ test) → chạy lại từ đầu với `--bidhist` (cùng tệp bidhist với lượt nhánh).

## 6. Script (để lặp lại)
`nghiem-thu/pdf-dot-3b-script/`: `xref.mjs` (bảng tra động cơ ↔ xi lanh / dung tích / nòng / điều tốc của NCC khác), `kotrow.mjs` (đọc dòng + bỏ phiếu), `kotdecide.mjs`, `kotsheet.mjs`, `kotlist.mjs`, `kotover.mjs`, `kotload.mjs` (nạp), `onlyadd.mjs`, `cellcheck.mjs`, `mkshow.mjs` / `unlog.mjs` (ảnh soát qua log), `leescmp.mjs`, `mktsv3b.mjs`; workflow + `ocr.mjs` / `extra.mjs` / `show.mjs` ở nhánh `pdf-dot-3/ocr`.
