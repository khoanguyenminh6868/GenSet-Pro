# Đo cờ GENBID_STD_ENGINE tắt ↔ bật trên main 077717e5 (Gợi ý cấu hình, top 30 + all)

- Phiên đo cloud, 03/12/2026 (báo cáo xong 07/12). Không sửa code, không PR. Cùng origin/main **077717e5**, cùng bidhist 03/12 03:46:09Z
  (877 gói, 996 lượt, 436 NCC), cùng `suppliers/cn`. Lệnh: `do-gop.mjs` (tắt: không đặt biến; bật: `GENBID_STD_ENGINE=1`). 0 lượt lỗi.
- **KẾT LUẬN: về SỐ ĐO không có gì chặn bật cờ** — chưa giải thích **0**, mọi dòng đổi quy về cơ chế đã biết hoặc luật đã chốt, mọi ô nguồn
  khớp đúng cột. **NHƯNG bật cờ hôm nay KHÔNG có tác dụng**: cổng của bot thật rơi về đường cũ ở MỌI lượt (mục C) — đó là việc chặn.
- Số chính: `all` đổi ở **140 / 996** lượt: **973 ra, 55 vào, 0 đổi điểm**. Top 30 đổi ở **61** lượt: **121 ra / 118 vào**.
  (Lượt đo 01/12 trên 155604fa: 1.053 ra / 62 vào, top 30 139 / 136.)
- Theo cơ chế (`all` ra | vào ‖ top 30 ra | vào), loại a = bản chuẩn đọc đúng chữ nguồn hơn, b = luật đã chốt:
  - C7 (a, K3) ô dung tích không đơn vị của MỘT NCC jlmech-wuhan, 8 model: 454 | 0 ‖ 34 | 0
  - D1 (a, K3) bảng nhãn / bảng cột nhiều model mà `modelFacts` không gắn: 351 | 0 ‖ 46 | 0
  - D5 (a, Khoa 01/12) tờ dọc một model powerpack: 50 | 0 ‖ 21 | 0
  - C6 (a, K3) F4L912 / F3L912 số nguồn ghi thắng số tính: 0 | 31 ‖ 0 | 2
  - **N1 MỚI** (a, cùng họ D1/D5) tỉ số nén chỉ có ở bảng cột của MỘT NCC: 118 | 0 ‖ 10 | 0 (7 model)
  - **N2 MỚI** (b, "nguồn mâu thuẫn giữ dòng") bản chuẩn thêm một nguồn tỉ số nén khác số: 0 | 24 ‖ 0 | 7 (2 model)
  - Hệ quả (lượt có dòng gốc đổi, dòng khác lấp / bị đẩy): top 30 10 ra / 109 vào.
  - (c) KHÁC BIỆT CHƯA GIẢI THÍCH / nghi lỗi: **0**. mhiet S6R-PTA nay ĐÚNG (24,51 L, sau #1313); số sai của lượt 01/12 hết.
- Nguồn bản chuẩn khi đo: **dựng tại chỗ** từ main 077717e5 (`localSource`, 6.296 động cơ). Đã so với **bản đăng Supabase** (dấu `done`
  03:46:27Z, commit 077717e5, đọc qua `/api/requests?kind=specstd…&sup=1&vote=1`): **0 khác** ở mọi khoá luật dùng (value, unit, missing,
  ids, copy, geoBad, geoOk) trên 6.296 động cơ; API chỉ bỏ raw / src / maker / rawJoined, luật không đọc. Đo tại chỗ = đo bản đăng.
- Lượt rơi về đường cũ trong lần ĐO: **0** (`localSource` không qua cổng, không chờ). Lượt rơi về đường cũ khi BOT THẬT chạy: **mọi lượt** (mục C).
- **Câu cần Khoa quyết** (đề xuất in đậm):
  - Q1 (chặn): 4 NCC `incomplete` chỉ có trên web (hichai-power, kubota, starlight-power, yingtai-group) làm cổng báo "ahead" → K4 đưa CẢ
    lượt về đường cũ, 03/12 và 07/12 (main a6a01959) đều thế. **Đề xuất: sửa mã cho cổng / `stdRunOf` bỏ NCC `incomplete` (bot vốn không
    dùng chúng ở `prep`), PR riêng**; hoặc xoá mềm 4 bản ghi đó trên web (`supdeleted`), hoặc đưa vào git. Thử: bỏ 4 NCC đó thì cổng `ok`.
  - Q2: chấp nhận **N1** (tỉ số nén từ bảng cột của một NCC, như D1 / D5): NTA855-GA 15:1 và KTA50-G9 13,9:1 (kanpor), 4DX23-65D /
    CA4DF1-09D 17,0:1 (acepow), 186FA(E) / 192F(E) 19:1 (zc-power), 186FA 19,5 (xinhengxin). **Đề xuất: chấp nhận** (đúng chữ, đúng cột;
    lưu ý NTA855-GA: MỘT NCC kanpor loại 69 dòng / 10 lượt của mọi NCC ở HSMT ghi 17:1).
- TSV: `do-co-std-engine-all.tsv` (1.028 dòng `all` đổi: hạng / điểm hai bên, luật, cơ chế, phân loại, ô nguồn), `do-co-std-engine-pr.tsv`
  (239 dòng top 30: trực tiếp hay hệ quả).

## A. Cách đo
- Hai lần `do-gop.mjs` trên cùng checkout 077717e5: tắt 3.275 s (out sha256 0f25d532…, 125.228.748 byte), bật 808 s (34cf3e97…,
  125.113.442 byte; "bản chuẩn dựng tại chỗ: 6296 động cơ"). bidhist lưu ngoài repo, dùng chung (`--save-bidhist` / `--bidhist`).
- Chẩn đoán (script ngoài repo): chạy lại `candidates` hai đường cho 140 lượt có `all` đổi (top khớp đúng tệp đo 140 / 140), mỗi dòng đổi
  lấy `ruled` / `why` của bên bị loại; mỗi động cơ ghi lá phiếu đường cũ (facts `engine:<khoá>` + ô của dòng) và mục bản chuẩn (value, ids,
  raw, src, copy, geoBad). Cơ chế = chỗ hai lá phiếu khác; ô nguồn đối chiếu tay trong `suppliers/sources/<NCC>/<n>.md`.

## B. Từng nhóm (mọi dòng top 30 ra / vào là một trong các nhóm này hoặc hệ quả; chi tiết từng dòng ở TSV)

### C7 (a, K3 đã chấp nhận) — 8 model, 454 dòng ra, top 30 34 ra
- jlmech-wuhan ghi dung tích không đơn vị (tiêu đề hai tầng): n102 SC9D340D2 «8.9»; n104 YC6A245L-D21 «7.26», YC6TD780L-D20 / YC6TD840L-D20
  «19.6», YC6B205L-D20 «6.87», YC4D90Z-D20 «4.21», YC6C1020-D31 «39.58», YC2115ZD «249». Đường cũ: ô đó là phiếu BLOCK → luật "mọi số dưới
  ngưỡng" / số đông không áp → giữ dòng. Bản chuẩn: mục không đơn vị không bỏ phiếu → luật áp. Ví dụ SC9D340D2: 16 NCC 8,82 (nhóm chép bảng)
  + 4 NCC 8,9 + 2 NCC 8,8 L ↔ HSMT ≥ 19 L. Top 30: SC9D340D2 12, YC6TD780L-D20 7, YC6B205L-D20 4, YC6TD840L-D20 4, YC6C1020-D31 3, …
  Cùng 8 model, cùng NCC như lượt 01/12.

### D1 (a, K3) — bảng nhãn / bảng cột nhiều model, 351 dòng ra, top 30 46 ra
| Model | Ô nguồn (đúng cột) | all ra (lượt) | top 30 ra |
|---|---|---:|---:|
| N485D / QC480D / QC385D | yongcai-elecmama n135 «2.156» / «1.809» / «1.532» | 90 (23) / 55 (15) / 48 (13) | 6 / 9 / 24 |
| F2L912 | kanpor-fuan n118 «\| 排量 \| L \| 1.88 \| 2.828 \| 3.77 \| 4.086» cột 1 | 48 (4) | 2 |
| F4L912T / F4L912 (trần) | kanpor-fuan n115 «\| 排量 \| L \| 4.086 \| 3.77 …» | 19 (3) / 1 (1) | 0 |
| BF6L913CADG / BF6L913ADG | kanpor-fuan n116 «\| 排量 \| L \| 6.128 \| 6.128 \| 6.128 \| 12.763» | 6 (3) / 2 (1) | 1 / 0 |
| QSKTAA19-G3 | kanpor-fuan n114 «… \| 18.9» cột 5 | 3 (2) | 1 |
| 404D-22G1 | koten-power n238 «\| Displacement \| 2.21 L \| 2.216 L» | 29 (22) | 2 |
| 2V92 (xi lanh + dung tích) | jet-power n109 «2-92×75», «\| Displacement (ml) \| 794 \| 996 …»; cameo-power n101 «997» CC | 29 (24; 7 dòng loại cả theo dung tích) | 0 |
| 2V88 | mingbang-mbkl n102 «\| Displacement (cc) \| … \| 870 \| 930» cột 2V88 | 16 (16) | 1 |
| S6R-PTA | mhiet n105 «\| Displacement \| Litre \| 14.60 \| 18.56 \| 24.51 \| 33.92» (gán đúng cột từ #1313) | 5 (1) | 0 |
- Đường cũ: số chỉ ở ô của CHÍNH dòng NCC đó (`modelFacts` không gắn) nên chỉ loại dòng đó; bản chuẩn có số → luật áp cho dòng mọi NCC cùng
  model. S6R-PTA: thêm phiếu mhiet thành số đông 24,5 × 4 (depco / jinjia / wintpower / mhiet) ↔ HSMT ≥ 25 L.

### D5 (a, Khoa 01/12 chấp nhận) — powerpack tờ dọc, 50 dòng ra, top 30 21 ra
- «\| Displacement \| lt \| 6,7» n139 NEF67TM7.S502 (12), «8,7» n142 CURSOR87TE4.S550 (10; top 30 10), «2,4» n144 / n141 / n138 R24MSFS01.40A01
  (10) / R24MSFS01.31A01 (9) / R24MAFS01.23A01 (3), «3,76» n149 / n147 R38MSNS01.66A02 (4) / .55A02 (2).

### C6 (a, K3) — 31 dòng VÀO, top 30 2 vào
- F4L912 (29) / F3L912 (2): đường cũ tính 100 × 120 × 4 = 3,77 < 3,8; bản chuẩn có số nguồn kanpor-fuan n115 / n118 «4.086» → giữ dòng.

### N1 MỚI (a, cùng họ D1 / D5) — tỉ số nén từ bảng cột của một NCC, 118 dòng ra, top 30 10 ra
| Model | Ô nguồn (đúng cột) | HSMT | all ra (lượt) | top 30 ra |
|---|---|---|---:|---:|
| NTA855-GA | kanpor-fuan n102 «\| 压缩比 \| \| 16:1 \| 16:1 \| 15:1 \| 14:1 \| 15:1», «动力型号» cột 3 = NTA855-GA | 17:1 | 69 (10) | 2 |
| KTA50-G9 | kanpor-fuan n101 «\| 压缩比 \| \| 13.9:1 \| 14.9:1 \| 14.9:1 \| 13.9:1» cột 4 | 13,5:1 | 32 (1) | 2 |
| 4DX23-65D / CA4DF1-09D | acepow-fuan n149 «\| Compression ratio \| 17.0:1 \| 17.0:1 \| 17.0:1 \| 17.0:1» | 18 / 16 | 9 (2) / 4 (4) | 2 / 0 |
| 192F(E) / 186FA(E) | zc-power n105 «\| Compression Ratio \| 19:1 \| 19:1 \| 19.5:1» | ≠ 19 | 2 / 1 | 2 / 1 |
| 186FA | xinhengxin-fujian n102 «\| Compression Ratio \| 20 \| 20 \| 19.5 \| 19.5 \| 19.5» cột 3 | ≠ 19,5 | 1 | 1 |
- Đường cũ: luật tỉ số nén chỉ đọc facts (`comprOff(ef)`), không đọc ô của dòng → các model này không có nguồn → giữ. Bản chuẩn có số (một
  NCC) → luật đã chốt "mọi nguồn một số, khác HSMT" áp. Chưa có ở lượt đo 01/12; không truy commit nào làm bản chuẩn có các mục này.

### N2 MỚI (b, luật đã chốt "nguồn mâu thuẫn giữ dòng") — 24 dòng VÀO, top 30 7 vào
- CA4DF2-12D (14 dòng / 2 lượt; top 30 3): đường cũ chỉ depco-power n2581 «17.5:1» ↔ HSMT 16,1 → loại; bản chuẩn thêm acepow-fuan n149
  «17.0:1» → hai số khác nhau → giữ.
- 6BTAA5.9-G12 (10 / 3; top 30 4): đường cũ 6 NCC «17.3:1» ↔ HSMT 17,5 → loại; bản chuẩn thêm kanpor-fuan n103 «\| 压缩比 \| \| 17:1 \| 16.5:1
  \| 17:1 …» cột 3 → giữ.

### Hệ quả — top 30 10 ra / 109 vào
- Dòng không tự đổi; lượt có dòng gốc đổi nên dòng khác lấp chỗ (109) hoặc bị đẩy khỏi top (10, vẫn ở `all`). TSV ghi cơ chế của lượt.

## C. Cổng của bot thật (vì sao bật cờ hôm nay không có tác dụng)
- Chạy `SE.stdForRun` y như bot (`stdOfRun`), io thật qua `/api/requests` (proxy cloud gắn token), danh sách NCC như `allDocs("supplier")`
  (318 NCC; 122 NCC `supexcl` bị web bỏ). 03/12 trên 077717e5 và 07/12 trên main a6a01959: sau 62 s (thử lại 1 phút) → đường cũ, câu
  "4 nhà cung cấp chưa vào bản chuẩn (hichai-power, kubota, starlight-power, yingtai-group: bản trên web khác bản trong git)…".
- Bốn bản ghi `status: incomplete` trên web, không có `cn/<id>.json` (dấu `meta.ahead` "chưa có ở git"). `answer` truyền cả bản ghi
  incomplete vào `stdRunOf` (`config-bot.mjs` dòng ~7792 → 6943) nên cổng thấy lệch; K4 → cả lượt đường cũ. Cùng io, bỏ 4 NCC incomplete
  → cổng `ok`, tải bản chuẩn dùng được. Ở checkout 077717e5 ngày 07/12 cổng báo thêm `readers` (main đã đi tiếp; bình thường).

## D. Chưa làm / ghi chú
- Không đo `check`, `comprChecks`, `makerSheetChecks` (chưa đọc bản chuẩn). Không thử bot thật trên máy Windows / sandbox Vercel.
- Không đánh giá số nguồn đúng / sai so với thực tế; chỉ đối chiếu số bản chuẩn với chữ nguồn và vị trí cột.
