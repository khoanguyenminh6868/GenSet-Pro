# Soát lại PR #1445 (lần 2): BĐK không tính đạt theo câu phủ định hay biến thể khác (R137, nhóm E), 09/12/2026

**KẾT LUẬN: KHÔNG ĐẠT (lỗi nhẹ, không chặn an toàn dữ liệu).** PR #1445 nháp, đầu cc6ff3cb, nhánh `fix/e-ctl-module`. C1, N1, Q1 sửa đúng.
C2 sửa được phần "mất chức năng thật" nhưng sửa quá tay: Plus / Link được miễn hẳn luật tờ chung, nên **7 ô biến thể sai** mà bản trước đã gỡ
đúng nay đạt trở lại (giống main, tức R137 chưa khắc phục cho GC315 Plus / Link). N2 chưa sửa ở đúng ca đã nêu.
- **E1 (mới, chặn mục tiêu R137):** GC315PLUS lại đạt 4G, 5G, GSM/SMS (và Internet) nhờ dòng 1002 "GC315 LINK version with in-built wireless 2G/5G and GPS"
  / "GPRS communication over Ethernet or 2G". GC315LINK lại đạt RS232, RS485 (kéo theo Modbus, BMS) nhờ dòng "GC315 Plus version with RS232 and (insulated) RS485".
  Nguồn nói ngược: 1003 "Interface RS232 (Only GC315Plus)", "COM2 - RS485 Communication interface (JO) (Only GC315Plus and GC400x)", "GSM/LTE and GNSS antenna (Only Link LTE)".
  Lần soát 1 xếp 7 ô này là ĐÚNG khi bị gỡ. Nguyên nhân: `hasNot` chỉ lấy câu "not available on / does not have", không lấy câu "(Only …)".
  Test mới (`ctl-variant.test.mjs`) chỉ kiểm Plus / Link CÓ, không kiểm KHÔNG CÓ, nên không bắt được.
  Sửa đề xuất: lấy `hasNot` cả từ câu "(Only <model…>)" của manual 1003 và dòng datasheet "GC315 Plus version with …" / "GC315 LINK version with …"
  (dòng nêu tên một biến thể → các biến thể khác `lacks` chức năng của dòng đó); thêm assert Plus không 4G / 5G / GSM, Link không RS232 / RS485.
- **N2 chưa xong:** `overRs` chỉ gỡ Modbus / BMS ở dòng có chữ RS485. Ca đã nêu (HGM6110CAN / 6120CAN / 6110N / 6120N) vẫn đạt Modbus, BMS và
  "kiểm soát từ xa" nhờ dòng MỤC LỤC "13.5 CUMMINS GCS-MODBUS……38" (mục 13.5 = Modbus qua RS485). Gói IB2600601812 hạng 2, 3 vẫn trích dòng mục lục.
**Đã sửa đúng:**
- C1: nhánh gộp main mới nhất 6941a99e (có #1450 cờ GENBID_COMPOSED bật, #1452) KHÔNG xung đột; GitHub `mergeable clean`.
- C2 (phần mất): Plus có RS232 / RS485 / Ethernet / CAN / USB / Modbus / SNMP; Link có CAN / USB / GSM / 4G / 5G (đúng nguồn, giữ như main).
- N1: so mọi dòng fact BĐK, dòng main hiện mà nhánh bỏ chỉ vì `denies`: còn 4, đều đúng (InteliGen1000 "RS-232 terminal is not supported..",
  3 dòng manual 1003 "CAN-BUS … not available for GC315"). 6 dòng sai lần trước (DKG "0: no SMS", HGM9530 / 9610 "Default … (not J1939)",
  HGM7210 "controllers without RS485", GC400 "except for GC315 …") nay tính lại.
- Q1: GC315 gốc ĐẠT CAN (nguồn 1002 "Interface for traditional MPU, W and J1939 engines"); ngoại lệ `CAN_EXCEPT` tường minh theo tiêu đề tờ GC315-GC400, có ghi Khoa 09/12.
**Số liệu (main 6941a99e ↔ main + PR gộp tại chỗ 40bfb72b):**
- Test (bản gộp): suppliers 2.567 qua / 0 hỏng / 2 bỏ qua; spec-norm + spec-norm-a 211 / 0; `verify.mjs` 0 lỗi.
- CI cc6ff3cb: suppliers, web, server (github-actions) success; vercel success.
- Ma trận 106 model × 13 (12 chức năng + "kiểm soát từ xa") = 1.378 ô: **32 ô đạt → không, 0 ô không → đạt**, 15 ô giữ đạt nhưng đổi dòng nguồn.
  32 ô: easYgen 1400 / 1600 / 1700 ×7, HGM6100N / NC / U / CAN ×12, HGM7210 / 7220 CAN ×2, HGM9310 / 9320 CAN ×2, InteliGen1000 RS232 (đều như lần 1, đã phân loại đúng / đúng theo luật a, c);
  GC315 gốc ×7 (4G, 5G, GSM, Ethernet, RS485, RS232, SNMP: đúng); GC315LINK Ethernet, SNMP (đúng); GC400 Internet (chưa chắc, như lần 1). Không ô nào mất chức năng có thật.
- **Top 30: 0 đổi.** `do-gop.mjs` 995 lượt / 875 gói, bidhist tải 13:24Z (1.623 doc), giống từng byte.
- **Gợi ý đã lưu (22 doc / 25 lượt, tải 13:38Z, có bản chuẩn BĐK mỗi cây):** 0 đổi hạng, 0 đổi điểm, 0 lá đổi trạng thái; 2 lá đổi câu trích
  (IB2600601812, YC4D140-D31 và 4HTAA4.3-G34 + HGM6120CAN, "Cổng kết nối với hệ thống kiểm soát từ xa": vẫn đạt, trích dòng mục lục, xem N2). Không gói nào dùng GC315.
**Câu cho điều phối:** (a, đề xuất) trả PR sửa E1 + N2 (nhỏ, chỉ `withLacks` + test), soát lần 3 chỉ ma trận GC315 / HGM6100. (b) Merge ngay vì không
  làm xấu hơn main (7 ô E1 main cũng sai, top 30 / Gợi ý 0 đổi) rồi mở việc nối tiếp E1 / N2.

## Chi tiết
- Cách đo: `dump-ctl.mjs` (scratch) nạp mọi `suppliers/cn`, `modelFacts`, `commEval(k, factsFor(controller, m), [])` mọi model × chức năng, so main ↔ bản gộp. Bảng ở `soat-1445-lan2.tsv`
  (o_doi: 32 ô; doi_nguon: 15 ô; gc315_nhanh: 39 ô GC315 / Plus / Link trên nhánh kèm dòng nguồn).
- GC315 gốc vẫn đạt Internet ("cloud-based monitoring") và Modbus / BMS ("2 MODBUS RTU | Modbus RTU Slave, GC315 Remote Display") như main: chưa chắc, ngoài phạm vi thay đổi.
- Chấm lại Gợi ý: `rescore.mjs` (scratch) chạy `check` + `rankConfigs` với `ctlStd = std-ctl.localSource(cn)` của TỪNG cây, hsmtText = nối câu trích HSMT; so mọi lá, hạng, `scoreOf`.
