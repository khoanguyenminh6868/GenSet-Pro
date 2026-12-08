# Soát độc lập lần 2 PR #1356 (nạp tờ hãng 08/12) — đầu 91f84832 — 08/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: ĐẠT. 0 lỗi chặn.** L1, L2, L3 của lần soát trước đã sửa đúng; 4 tờ BĐK đời cũ đã rút hết; gộp thử origin/main a2d26988 sạch; CI suppliers / server xanh.
- **Sai số liệu trong báo cáo tác giả (không chặn, cần sửa mô tả PR):** tác giả báo check-all BĐK "0 đổi"; đo lại ra **1 lá BĐK đổi** (đúng hướng):
  IB2600617747, cấu hình hạng 3 20V4000G24F | LSA 52.3UL16 | DSE8610, "Bảo vệ, dừng máy / Công suất ngược (kW)": chưa rõ → **đạt**, trích
  "| • Reverse power (kW & kV Ar) | •" [deep-sea-electronics 1041, tờ DSE8610]. Điểm 35 → 34, hạng giữ. Đúng: tờ ghi bảo vệ công suất ngược.
- **L1** (tờ chung DSExx10/20): DSE7410, DSE6010 KHÔNG còn `mains_failure`; DSE7420, DSE6020 có (tiêu đề / câu "Auto Mains (Utility) Failure"). `SHEET_MODEL_DROP` 1 mục (DSE7410, n 1045). Đạt.
- **L2** (mô-đun tương thích): DSE8003 còn ethernet / front_ip / remote_monitoring / rs232 / rs485 / usb (cổng của chính màn hình: "| DC POWER | ETHERNET | RS232 | RS485");
  DSE8004 ethernet / front_ip / rs232 / rs485 / usb; DSE8005 ethernet / remote_monitoring / rs485. KHÔNG còn load_sharing / synchronising / auto_start_stop / load_demand. Đạt.
- **L3** DKG317: không còn `plc`; giữ `rs232` (cổng của chính bộ: "standard RS-232 serial port"). Đạt. Test "soát #1356" của `controllers-features.test.mjs` khoá cả ba.
- **(2) Rút tờ:** 1043 (DSE4510/20), 1050 (DSE4310/20), 1052 (DSE4410/20), 1054 (DSE5510) không còn ở `sources/`, `cn/`, `datasheets/`; doc DSE43xx / 44xx / 45xx / 55xx không đổi.
  Chạy check trên 24 lượt Gợi ý đã lưu, gốc ↔ nhánh, MỌI phần: **tập cấu hình (kể cả bản sao "bộ thấp nhất đủ") giống hệt ở 24 / 24 lượt, 0 đổi hạng** — không tờ nào còn lại gây đổi bản sao.
  IB2600612866, IB2600613475, IB2600601812 (3 gói của nghiem-thu/bdk-bac-theo-so-model.md): 0 lá đổi, bản sao như main.
- **(3) check-all BĐK** (configmatch tải 08/12 08:27Z, 21 gói / 24 lượt): main 79 dòng (tắt ↔ bật bản chuẩn, như các lần trước), nhánh 80 dòng; khác đúng 1 dòng (IB2600617747 trên). Lũy đẳng như main (IB2600601812 không lũy đẳng ở CẢ main, có sẵn).
  So thêm mọi phần (không chỉ BĐK): +1 lá đầu phát IB2600592684 cỡ 30, 4B3.9-G12 | S0L2-P1 | DSE7320 "Số cực đầu phát": chưa rõ → đạt "4 cực", trích "| Number of Poles | 4" [stamford-avk-china 1077, tờ S0L2-P1]. Đúng.
- **(4) Bản chuẩn main → nhánh: 38 doc đổi (14 BĐK, 11 đầu phát, 13 động cơ), 355 giá trị mới, 0 doc thêm / mất.** MỌI ô của MỌI dòng `raw` mới có nguyên văn trong `sources/<id>/<n>.md` (404 / 404 mục).
  Khác lần soát trước (24 doc): main hiện đã đọc bảng "Datasheet:" động cơ và tờ Stamford mẫu 2024 / một pha, nên 13 tờ Perkins và 7 tờ Stamford nay VÀO bản chuẩn.
  Động cơ: 30 giá trị mới (cooling "Water-cooled", engine_type "4 stroke", oil_capacity "7.9 / 8.0 / 62 / 165.6 / 177.6 litres", aspiration, compression) + 35 giá trị cũ được thêm `perkins` vào nguồn (cờ `maker`): soát tay đủ 65 với tờ, khớp.
  3 "mất" chỉ là đổi bản đại diện powerpack → tờ hãng Perkins, cùng giá trị, powerpack vẫn trong `ids`. Dòng rác Perkins (lần trước) KHÔNG vào bản chuẩn.
  Đầu phát: 176 định mức mới; soát tay từng ô S1L2-Y1 (1075), S0L2-M1 (1080), S1L2-R1, S0L2-G1 (1082): điện áp / Hz / cấp / kVA / kW / hiệu suất khớp. Kiểm máy: kVA có trong dòng trích ở 172 / 176.
- **N1 (lỗi CÓ SẴN trên main, không do PR, không chặn):** 4 định mức S0L2-G1 (400 / 415 V 50 Hz 125/40 kVA 20; 440 / 480 V 60 Hz kVA 24) giá trị ĐÚNG nhưng câu trích là dòng khác
  ("| kVA | 20.1 | 22.0 | 22.0" thay vì "| N/A | 18.3 | 20.0 | 20.0"): `suppliers/spec-standard.mjs:650` tìm dòng trích bằng `includes(String(x.kVA))` → "20" khớp "20.1". Đề xuất PR nhỏ riêng: so số trọn ô.
- **verify.mjs:** 436 bản ghi, 0 lỗi; one-source 0 lỗi. **Test:** suppliers 2.455 (2.453 qua, 0 lỗi, 2 bỏ qua); web spec-norm 207 / 0 lỗi. GitHub: mergeable clean, CI `suppliers` / `server` success.
- **(5) Top 30: ĐO ĐƯỢC** (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng bidhist tải 08:56Z — 1.623 doc, 875 gói / 995 lượt, 0 lượt thiếu; main a2d26988 ↔ main+#1356 e0df86f1):
  **122 lượt đổi; 290 dòng đổi điểm, TẤT CẢ tăng, TẤT CẢ là tổ máy có đầu phát S0L2G1 (+3 ×200), S1L2J1 (+15 ×52), S1L2R1 (+6 ×38)** — trùng từng con số lần soát trước.
  0 dòng đổi điểm có động cơ Perkins hay BĐK DSE / Datakom; 890 dòng chỉ bị đẩy / đổi hạng; `dropped` / `rowflag` 0 đổi. Bảng từng dòng: `soat-1356-lan2-top30.tsv`.
- **Câu cần Khoa quyết:** không có câu chặn PR này. Còn mở (đã ghi ở bdk-bac-theo-so-model.md): sửa code xếp bậc BĐK theo số model trước khi nạp lại 4 tờ đã rút — đề xuất giao việc riêng.
  Đề xuất: tác giả sửa mô tả PR (check-all 1 lá đổi, không phải 0) rồi điều phối cho merge.

## 1. L1–L3 (doc bản chuẩn BĐK dựng tại chỗ, `dumpall.mjs`, main ↔ nhánh)
- 14 doc BĐK đổi (chỉ thêm trường, 0 trường mất): DKG317 (10), DSE6010 (5), DSE6020 (6), DSE7410 (16), DSE7420 (17), DSE7450 (10), DSE7510 (16), DSE8003 (6), DSE8004 (5), DSE8005 (3), DSE8610 (19), DSE8620 (19), DSE8660 (17).
- L1: `mains_failure` chỉ ở DSE6020 ("| is an Auto Mains (Utility) Failure |"), DSE7420 (tiêu đề tờ chung, model AMF), DSE7450 ("• Mains (utility) failure detection"), DSE8620, DSE8660. DSE6010 / DSE7410: không.
  Các trường khác của tờ chung (CAN, USB, event log, ethernet…) gán cả hai model — như lần trước, chấp nhận (chung cả họ).
- L2: như tóm tắt. Ghi chú nhỏ (không chặn): DSE8005 là phần mềm; `ethernet` / `rs485` lấy từ câu "The DSE modules are connected to the laptop or PC by high speed RS485 or existing company network using Ethernet." = cách nối, đúng nghĩa đen.
- L3: DKG317 `rs232` raw "| standard RS-232 serial port, connecting either to a PC, PLC or | UL 2200, 1st Edition." — ô đầu là câu về cổng RS-232 của chính bộ. `ul` từ "UL 508, Edition 17" (mục UL / CSA Conformity). Đạt.
- DSE8610: tờ 1041 dẫn "DSE8610 Operator Manual | 057-115", không có chữ MKII → doc DSE8610 (không MKII) đúng đời.

## 2. Tờ đã rút
- Lịch sử nhánh: 86c7a9eb / 69e5058e có 1043, 1050, 1052, 1054; 8595c8e6 bỏ 1054 (DSE5510); 91f84832 bỏ 1043, 1050, 1052. Đầu nhánh còn 10 tờ DSE: 1041 (8610), 1042 (6010/20), 1045 (7410/20), 1046 (8620), 1047 (8660), 1056 (7450), 1057 (7510), 1058 (8003), 1059 (8004), 1060 (8005).
- `controllers-features-loai.json` / `.mjs`: mục của tờ đã rút đã gỡ (−16 / −3 dòng ở 91f84832); `SHEET_MODEL_DROP` còn đúng mục DSE7410.
- `suppliers/CLAUDE.md` có ghi bẫy (5) "Cả bốn tờ + DSE7310/20 đời cũ ĐỂ NGOÀI tới khi sửa code".
- Bằng chứng không còn tờ nào gây đổi bản sao: `dump-res` (check + rankConfigs, có / không bản chuẩn BĐK) liệt kê khoá cấu hình `động cơ|đầu phát|BĐK[*bản sao]` từng lượt: giống hệt 24 / 24 lượt ở cả hai chế độ.

## 3. Mọi lá check đổi gốc ↔ nhánh (24 lượt, mọi phần, có và không bản chuẩn BĐK)
| lượt | cấu hình | lá | main | nhánh | trích | chế độ |
|---|---|---|---|---|---|---|
| IB2600617747 | 20V4000G24F / LSA 52.3UL16 / DSE8610 (hạng 3) | BĐK: Bảo vệ, dừng máy / Công suất ngược (kW) | chưa rõ | đạt | "\| • Reverse power (kW & kV Ar) \| •" [dse 1041] | chỉ khi có bản chuẩn BĐK (cờ đang bật) |
| IB2600592684 cỡ 30 | 4B3.9-G12 / S0L2-P1 / DSE7320 | Đầu phát: Số cực | chưa rõ | đạt "4 cực" | "\| Number of Poles \| 4" [stamford 1077] | cả hai |
- Điểm: IB2600617747 DSE8610 1,0,0,35,14,0,1 → 1,0,0,34,14,0,1; IB2600592684 DSE7320 0,0,0,7,10,0,0 → 0,0,0,7,9,0,0. Thứ hạng giữ cả hai lượt. Không lá nào hạ.

## 4. Bản chuẩn (mọi phần)
- Cách đo: `standardOf` (web/spec-std.js + suppliers/spec-standard.mjs) trên `suppliers/cn` của từng cây; so từng doc / trường; mục mới = (giá trị, raw, nguồn) không có ở main.
  Kiểm nguyên văn: chuẩn hoá NFKC + khoảng trắng + dấu nháy, mọi ô của `raw` (tách theo "|") phải nằm trong tệp nguồn. Bảng từng mục: `soat-1356-lan2.tsv` (doc, trường, NCC, n, giá trị, dòng nguồn, kiểm).
- Động cơ đổi: 1103A33G, 1103A33TG1, 1103A33TG2, 1104A44TG1, 1104A44TG2, 1104C44TAG2, 2206AE13TAG2, 2206AE13TAG3, 2506AE15TAG1, 2506CE15TAG2, 2806AE18TAG1A, 2806AE18TAG2, 4008TAG1A, 401246TAG2A (tờ Perkins 1031–1045).
  Ví dụ đối chiếu: 2806AE18TAG2 [1038] "| Bore and stroke | 145 mm x 183 mm", "| Displacement | 18.1 litres", "| Compression ratio | 14.5:1"; 4008TAG1A [1041, tờ 4008TAG1A/2A] "30.561 litres", "13.6:1", "Total lubrication system | capacity | 165.6 litres".
- Đầu phát đổi: S0L1H1, S0L2G1, S0L2M1, S0L2P1, S1L2J1, S1L2K1, S1L2N1, S1L2R1, S1L2Y1, S4L1DG41, S4L1SD4. N1 ở tóm tắt.

## 5. Top 30
- Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist | --bidhist <chung>` (bidhist lưu ngoài repo, không commit). Thời gian 788 s / 869 s.
- So `top` + `topScore` từng lượt; điểm / hạng của mọi dòng (top cũ ∪ mới) lấy từ `all`. 1.180 dòng: 290 đổi điểm, 890 chỉ đẩy / đổi hạng.
- Giải thích: tăng điểm là fact đầu phát mới từ tờ Stamford (định mức bản chuẩn + `modelFacts`), đã giải thích ở soat-1356-1357.md; việc rút 4 tờ BĐK và việc động cơ Perkins vào bản chuẩn KHÔNG đổi dòng nào (Gợi ý đã đọc tờ động cơ qua `modelFacts` từ trước).

## Gộp thử
- main a2d26988 + pr1356 (91f84832): tự động, sạch (gộp `suppliers/CLAUDE.md`, `controllers-features-loai.json`). GitHub: mergeable_state clean.
