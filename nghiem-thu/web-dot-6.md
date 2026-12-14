# Đợt 6 khảo sát — NCC nhỏ chỉ có trang web (phiên con web-dot-6, 13–14/12/2026 UTC)

**Kết luận.** Cào lại 58 NCC (62 của đợt 6 trừ 4 đã cào lại 12/12: zhengchi-power, aoke-yangzhou, jiuan-power, powerpack) trên
GitHub Actions; **28 NCC có dữ liệu mới**, 30 NCC không có gì mới. Kết quả là **thêm model mới** nhiều hơn là bù ô của model đã có:
+5.049 bản ghi, +3.028 model tổ máy ở bản chuẩn, **+11.329 ô bắt buộc** (chỉ **154** ô bù cho model ĐÃ CÓ: kích thước 47, tiêu hao
47, khối lượng 27, tần số 15…; 10.875 ô thuộc model mới). **0 bản ghi, 0 trường, 0 ô bản chuẩn mất hay đổi** (so theo nội dung).
Ước của khảo sát (18.845 ô, 16.389 cho 58 NCC) phần lớn là nhãn chung trang / model không có trên web — như đợt 5.

| PR (nháp) | NCC | Bản ghi | Ô bắt buộc | Top 30 (1.129 lượt) | CI |
|---|---|---|---|---|---|
| #1666 `web-dot-6/p1` | 14 nhiều ô thiếu nhất | +3.674 | +7.880 | 731 lượt đổi tập, mọi dòng có lý do | xanh |
| #1667 `web-dot-6/p2` (base = p1) | 14 còn lại | +1.375, +45 trường | +3.449 | 185 lượt (so p1), mọi dòng có lý do | xanh |
| Cả hai ↔ main a9ad4fde (số cuối) | 28 | +5.049 | +11.329 | 806 lượt, không ca loại mới | — |

- Mỗi PR: spec-diff 0 mất, đảo vai 0 → 0; verify 0 lỗi; tab-to-may-so 0 lệch; quality --check đạt (p1 sinh lại baseline: engPower thiếu đơn vị
  2,2 → 9,1 % vì ô nguồn "Engine MAX Power | 11" không ghi kW, không đoán); test suppliers 0 lỗi; kiểm chữ 43.104 giá trị, 0 lỗi thật.
- Cào lịch sự (chỉ ở nhánh thử, không merge): robots.txt, ≥ 1,5 s / host, Crawl-delay; DỪNG site khi 401 / 403 / 429 / TLS / CAPTCHA /
  đăng nhập: hanyang (403), dingbo (403 trang email Cloudflare), fukangsi (403), yanfa (403 trang liên hệ), xinshengan (CAPTCHA), yihua (trang
  đăng nhập). Không vào wincogen.com. cps-generators: robots trả 202 và 1 trang trống (có thể là thử thách chống bot) — không lách, 0 dữ liệu.
- Bỏ (không thêm) 30 nhóm trang mà bộ đọc chung đọc lệch cột / ra bản ghi rác / không phải tổ máy / phá bất biến (lý do từng trang ở `.tsv`).
- 14 ô nén / dung tích / xi lanh **mâu thuẫn mọi nguồn khác và làm đổi loại ứng viên** ở top 30: bỏ riêng (`WEB_DOT6_DROPSPEC`,
  catalog.js: 13 ô ở #1666 — tecgen 12, jinlongteng 1 — và 1 ô chenxing ở #1667; test `web-dot-6.test.mjs`). 22 ô mâu thuẫn khác không đổi top 30 và 207 ô một nguồn: giữ, liệt kê ở `.tsv` (phần `o-nen-dung-tich`).

**Câu cần Khoa quyết (kèm đề xuất):**
1. Dữ liệu đợt 6 chủ yếu là MODEL MỚI (tecgen +2.021 bản ghi, wiseke +409, fengfa +439…), làm top 30 đổi tập ở nhiều lượt (dòng mới điểm
   cao vào, dòng cũ bị đẩy ra; điểm không đổi). Nhận cả hai PR? — Đề xuất: có, merge #1666 trước rồi #1667 (p2 đặt base lên p1).
2. Ô một nguồn đổi loại ứng viên: chenxing ghi tỉ số nén K4100D 19:1, K4100ZD 17:1, R4105ZD 16:1 (không NCC nào khác ghi) làm 24 dòng
   NCC khác rời top 30 ở p2; tecgen ghi "4L" / dung tích cho K4102ZD, 4DW81-23D, 4DX23-65D, N4100ZDS42… (một nguồn) cùng các ô khớp nguồn
   khác làm 85 dòng rời + 36 dòng bị luật loại ở p1 (đủ ở `-top30.tsv`).
   Theo brief: giữ + liệt kê. — Đề xuất: giữ (số nguyên văn của trang), Khoa xem danh sách trong `.tsv` nếu muốn bỏ thêm.
3. Trang NCC đổi bố cục làm bộ đọc mất dữ liệu (weichai-power n102 / n107–n119, supermaly n101–n107, astra n145, weichai-hm n120 / n121,
   welland n101 / n102 / n104, jlmech n104): đang GIỮ bản cũ. — Đề xuất: giữ tới khi có bộ đọc cho bố cục mới (việc riêng).

Báo cáo đủ ở phần dưới; bảng mỗi NCC một dòng: `web-dot-6.tsv`; top 30 từng dòng: `web-dot-6-top30.tsv`.

## Cách làm

1. Danh sách: 62 NCC `dot = 6` của `khao-sat-pdf-ncc.tsv`; bỏ 4 NCC đã cào lại 12/12 (Accessed 2026-12-12 ở `sources/`, báo cáo
   `cao-lai-15-ncc`); không NCC nào bị loại / đang có PR khác. Xếp theo ô thiếu giảm dần, chia 11 lượt Actions ≤ ~135 phút ước.
2. Cào: `supplier-crawl.yml` (chỉ lượt đọc thường, không Chromium: Chromium tải cả tài nguyên trang, không giữ được 1,5 s / yêu cầu) trên
   nhánh thử `thu-cao/dot6-g1..g11` (base f8652c0f = main 2defa971 + vá `crawl-specs.mjs` chỉ ở nhánh thử: robots.txt nhóm Chrome / `*`,
   ≥ 1,5 s / host, Crawl-delay ≤ 10 s, dừng cả host ở 401 / 403 / 429 / TLS / CAPTCHA / trang đăng nhập, chặn wincogen.com).
   Run 49168995696 … 49169015033, cả 11 xanh.
3. Ghép (cách #1504, script tạm ở scratchpad): trang cùng `urlKey` giữ số n cũ, trang mới đánh số sau số lớn nhất và nối CUỐI
   `specTables` (spec-diff khoá theo vị trí bảng); trang cũ không còn trong bản cào → giữ bản cũ; trang cũ mà bản mới làm mất / đổi bất kỳ
   bản ghi / trường nào → giữ bản cũ (tự động, lặp tới hết); dòng của trang mới trùng NGUYÊN VĂN dòng trang cũ bị bỏ (bản ghi trùng gộp vào
   bản ghi cũ qua `mergeRepeats` và làm sống lại ô mà ngoại lệ tường minh đã bỏ theo n — gặp ở jlmech n104, fukangsi n2001 / n2002 / n2009);
   rồi `merge-specs <id>`, giữ nguyên mọi phần ngoài trang cào của main (merge-specs trên weichai-power bỏ n1005, đảo nguồn kaichen /
   kubota-japan: lệch sẵn).
4. Soát: so `fromSupplier` theo nội dung (n + vai + model + tổ máy, mọi trường) ↔ main; bản chuẩn trước ↔ sau (mọi model, mọi trường;
   khoá model tách theo động cơ "K@động cơ" được ghép lại); kiểm chữ mọi giá trị thêm có nguyên văn trong bảng, mọi dòng bảng có trong tệp
   nguồn; cờ nghi lệch cột (bản ghi động cơ mà model không phải mã động cơ ai đọc, dòng có mã động cơ khác) và model rác (có "=", "@", "dB",
   "φ"); so mẫu mắt 3 trang / NCC (đầu, giữa, cuối) với tệp nguồn đã lưu; ô nén / dung tích / xi lanh so mọi NCC khác; test suppliers đầy đủ.
5. Top 30: `do-gop.mjs`, bidhist tải 13/12 22:00:21Z (990 gói, 1.129 lượt), gốc main e451e866 (hai bên cùng gốc); p1 ↔ main, p1+p2 ↔ p1;
   lượt cuối p1+p2 (1d9b29ce) ↔ main a9ad4fde; ≤ 2 lượt song song.

## Top 30

Đo bằng `do-gop.mjs` (bidhist 13/12 22:00:21Z, 990 gói, 1.129 lượt). Giải thích từng dòng vào / ra: `web-dot-6-top30.tsv`
(cột `ly_do`, `khoa` = NCC | động cơ | đầu phát | dòng nguồn). Mọi dòng đều có lý do; 0 dòng "không có bản ghi mới của PR" chưa giải thích.

| So | Lượt đổi tập | Ra: bị đẩy / rời DS / điểm đổi | Vào: dòng mới của PR / lấp chỗ / điểm đổi |
|---|---|---|---|
| #1666 ↔ main e451e866 | 731 (+19 chỉ đổi thứ tự) | 2.015 / 85 / 63 | 1.689 (tecgen 1.535, sunkings 121) / 273 / 244 |
| #1667 (p1+p2) ↔ p1 | 185 (+5 chỉ đổi thứ tự) | 246 / 24 / 3 | 190 (weichai-hm 81, fengfa 38, supermaly 26) / 44 / 61 |

- Phần lớn là **dòng MỚI** của NCC trong PR điểm cao hơn đẩy dòng cũ ra (điểm dòng cũ không đổi).
- "Rời danh sách" và "điểm đổi → âm" (36 dòng ở p1): bản ghi động cơ mới cho thêm ô làm dòng bị luật HSMT loại (−600: dung tích,
  xi lanh, nén, tần số…). Ô gây loại nằm ở: K4102ZD / K4102D (tecgen dung tích 3.759 / 3.76 L, một nguồn), dòng 4DW81-23D / 4DX23-65D /
  4110 Yuchai-FD (tecgen "4L"), N4100ZDS42 (tecgen xi lanh "4L", một nguồn), YND490D (2.417 / 2.54 L — khớp NCC khác), K4100D / K4100ZD /
  R4105ZD (p2: chenxing tỉ số nén 19:1 / 17:1 / 16:1, một nguồn). Đều giữ + liệt kê (câu 2). Ô mâu thuẫn MỌI nguồn mà gây loại / mở
  loại thì đã bỏ riêng (14 ô).
- Đã sửa trước khi khoá: 1 lượt "trước bị lọc, nay qua lọc" (landtop MN4100ZDS42 nhờ dung tích tecgen n721 "4.15L" ↔ waeta 3.61)
  → bỏ riêng ô n721; đo lại p1: hết.
- p2: 3 dòng mecca BF6M1013FC "ra" dù điểm TĂNG (dòng khác tăng hơn); 1 dòng ronsun SERIES300 đổi khoá vì bộ đọc giải mã `&ge;` → `≥`
  (cùng dòng, vào lại ở khoá mới).
- p2 đo trên đầu 0bd037bf (chưa có ô n721), so với p1 cũng chưa có ô đó — hai bên cùng điều kiện.
- Main sau e451e866 thêm #1664 (deman), #1689 (bộ nhớ), #1663 (PDF đợt 3 a1), #1679 (fixpower): đã gộp vào cả hai PR (không xung đột dữ liệu;
  catalog.js gộp tay, giữ cả hai). 
- **Số cuối (main mới nhất, hai bên cùng main)**: p1+p2 (1d9b29ce) ↔ main a9ad4fde: **806 lượt đổi tập** / 1.129 (+8 chỉ đổi thứ tự).
  Vào: 1.874 dòng mới của PR, 284 lấp chỗ, 293 điểm đổi. Ra: 2.209 bị đẩy, 111 rời danh sách + 36 điểm âm (bị luật loại), 30 điểm đổi khác.
  0 dòng "nay qua lọc"; 1 dòng "không có bản ghi mới" = ronsun SERIES300 đổi khoá (`&ge;` → `≥`, cùng dòng). Mọi động cơ gây loại đều đã có
  trong hai lượt trên (không ca mới). Từng dòng: phần `#1666+#1667` của `web-dot-6-top30.tsv`.

## Trang bỏ (không thêm) — tóm tắt, đủ ở `.tsv`

- Lệch cột / mã tổ máy thành mã động cơ: cameo n129–132, n136, n137; googol n125–128; tecgen n141; weichai-hm n271, n283; huipu n109
  ("Master | Standby" đọc thành kVA / kW, kèm dung tích mâu thuẫn).
- Cột "Valves per cylinder" đọc thành số xi lanh: weichai-hm n313, n336, n338, n340, n343; weichai-power n151, n156, n249, n251, n253.
- Bản ghi rác: chenxing 8 trang ("COS&Phi;=0.8"), jlmech n308 ("C0Sϕ=0.8"), tecgen n339 ("@ 60Hz"), 6 trang ("68dB(A) @7m"),
  sunkings 6 trang (đầu phát "DC24V"), astra 14 trang máy xăng (đầu phát "φ190*158mm Copper"), googol n130.
- Đảo vai (mã đầu phát làm động cơ, spec-diff chặn): tecgen n498, n500, n519, n551.
- Không phải tổ máy: power-hf 7 trang động cơ máy nông nghiệp / công trình / tàu, weichai-power 36 trang xe / máy công trình,
  weichai-hm trang động cơ đẩy tàu + bản tiếng Trung trùng, cameo n135 máy hàn.
- Bất biến diesel ↔ khí (fuel-p1-p2): supermaly 18 trang (YC6C750N-D30, KTAA19-G6), tecgen n621, sunkings n239.

## So mẫu mắt (3 trang / NCC, 28 NCC; công cụ eye ở scratchpad)

Mỗi trang 2 bản ghi: dòng nguồn + tiêu đề cột gần nhất ↔ trường bộ đọc ra. Khớp ở mọi trang xem sau khi đã bỏ các trang trên; điều ghi nhận
(đúng nguyên văn trang, không sửa): huayuan n117 tiêu hao "258" dưới tiêu đề "(L/H)" (trang ghi sai đơn vị); supermaly tờ ghi
"Displacement: 18.273L | Bore*Stroke: 114mm*135mm" cho DP180LB (trang chép nhầm, một nguồn: giữ + liệt kê); superwatt n242 kích thước
"520x1630x2270"; tần số tecgen n206 / n257 / n501, sunkings n182 theo "1800rpm" ở tên trang (luật freqIn đã duyệt); jinlongteng
"6*103*135" → "103 × 135" và wiseke "1206J-E70TTAG3/4" tách hai mã (quy ước sẵn của bộ đọc).

## Việc còn lại / không làm

- 30 NCC không có gì mới: bảng mỗi NCC trong `.tsv` (trang đọc, trang có bảng, lý do: site chỉ có đúng bảng cũ, dừng theo luật, 0 bảng…).
- Không cào lượt Chromium (giữ luật 1,5 s); NCC dựng trang bằng JS có thể còn trang chưa đọc.
- eastpower-genset, ronsun-power, chenxing-weifang, huatai-yangzhou, weichai-power: CÒN link chưa đọc (hết giờ 90 phút / > 300 bộ lọc).
- excel-power-ningde gặp 1 × HTTP 430 (Shopify từ chối), không hỏi lại.
