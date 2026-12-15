XONG — dien-ap-ngu-canh, 15/12/2026 (Khoa duyệt cau-hoi/tau-va-dien-ap-cap.md C2 + soat-sua-nho-1512-3 C1). 1 PR nháp, không merge. **Tóm tắt (30 dòng đầu)**
- **PR #1772** `claude/dien-ap-ngu-canh`, base main, **SHA chốt `ee049dce`** (= gộp main 3bb17ccb sau squash #1765; diff ↔ main đúng 3 tệp, trùng
  từng dòng bản đã đo). Số đo trên 4d67eddd (mã 13c07bd1 + gộp #1765 @ 17dcb580 có `sameVolt` của #1736 / #1745) ↔ #1765 17dcb580.
- `voltNeedOf` thêm KHỐI NGỮ CẢNH (`voltBlockOf`): dòng điện áp thuộc khối của nhãn chính dòng ("Tủ ATS 750kVA: …", "MPĐ …:") hay đề mục
  gần nhất trong 30 dòng trên (dòng ngắn ≤ 90 ký tự mở bằng tên tổ máy / thiết bị khác; dòng đặc trưng cáp XLPE / PVC / "3x16mm2"). Dòng ở
  khối thiết bị khác (cáp, tủ, ATS, MCCB, cầu dao, MBA, tụ bù, bộ sạc, chống sét, PT, quạt…) và dòng Ue / Uimp / "hiển thị / đo đếm" bị bỏ.
  **Gỡ xung đột chỉ khi có dòng ở khối tổ máy MẠNH**; không có thì chỉ được BỚT mức (chữ đang không chấm vẫn không chấm). Dòng chỉ NHẮC
  "máy phát" ("Kèm theo máy phát điện 100kVA" của bảng ATS) là khối yếu: vẫn tính, không làm căn cứ. Cáp không rõ khối vẫn tính xung đột.
- **Quét MỌI chữ** (script tự viết): 1.990 khúc hsmttext, 1.563 gói ghép (`hsmtTextOf` → `hintsOf().volt`, đường bot), 1.630 bidhist.
  Đổi: **117 khúc** (45 không chấm → có mức, 48 có mức → không chấm, 24 đổi mức), **110 gói** (108 trùng khúc, 2 riêng), **3 bidhist**
  (1000 V dây điện từ, 18 kV chống sét, 230 V MCB → không chấm). Soát TỪNG chữ (câu căn cứ + đề mục, `.tsv`): **115 đúng, 2 trung tính,
  1 mất đúng luật, 2 đúng cần biết, 0 sai**.
- **27 chữ đang không chấm vì xung đột cáp** (26 của C2 + IB2600591659_0): **20 nay chấm** — 19 điện áp tổ máy (380 ×3, 400 ×9, 380 / 400 ×4,
  400 / 415 ×2, 380 / 400 / 415 ×1; vd IB2300243166_0 → 400, IB2200070865_0 → 400 bỏ tụ bù 440 V) + IB2600591659_0 → 15.750 V (máy phát
  tua-bin, C1). **7 vẫn không chấm**: IB2600341462_4, IB2600511162_0, IB2600173566_0 (ATS / tủ, như C2 nghi), IB2400224179_4,
  IB2500360434_1 (chỉ cáp / lưới), IB2300228168_5 (không phải tổ máy), **IB2500061368_0 (điện áp tổ máy 380/400 thật, còn sót**: cáp nằm
  dưới dòng "8 khởi động máy phát và đóng điện Có" → khối yếu, C2).
- **22 gói mức bất thường** (soat-sua-nho-1512-3 .tsv phần 3): 8 đã không chấm (giữ); **8 nay không chấm** (1000 V ×3, 450 V, 500 V, 18 kV
  chống sét, 3 kV "PT đo lường tổ máy", 1,5 kV "Thiết bị bảo vệ máy phát"); **6 còn** (20 kV ×3, 600 V ×2, 500 V) — dòng không có đề mục
  thiết bị nên khối không xét được, không đoán (C3).
- **Top 30** (`do-gop`, cùng bidhist 10:36Z, cùng `cn`, 990 gói, 1.129 lượt, 0 lỗi): **0 lượt đổi, tệp kết quả giống từng byte** — như dự
  kiến: 3 bidhist đổi đều không phải gói mua tổ máy (phụ tùng, thuê máy phát) nên ngoài tập đo; phần đổi chỉ ở đường bot đọc hsmttext.
- Test: 3 test "khối ngữ cảnh" (`dien-ap-hsmt.test.mjs`) ĐỎ trên #1765, xanh ở PR; `node --test suppliers/*.test.mjs` 3.628: 3.626 pass,
  2 skipped, 0 fail (tự chạy, 13c07bd1). CI xanh: 4d67eddd suppliers …/actions/runs/49528191990, server …/49528191807; 13c07bd1
  49520556596 / 49520556597 (gốc https://github.com/khoanguyenminh6868/GenSet-Pro); ee049dce suppliers 49534799861, server 49534800048. Bẫy ở `suppliers/CLAUDE.md` (D5).
- **Câu cho Khoa** (`cau-hoi/dien-ap-ngu-canh.md`, đều không chặn): C1 giữ điện áp máy phát nhà máy điện (15,75 / 10,5 kV)? (đề xuất: giữ).
  C2 thêm luật riêng cho IB2500061368_0? (đề xuất: không). C3 6 gói mức bất thường không đề mục: làm tiếp? (đề xuất: để).

---
## Chi tiết

### Cách làm, theo thứ tự thử (mỗi lần quét lại mọi chữ, so với #1765)
1. Đề mục gần nhất (tổ máy / thiết bị / dòng đặc trưng cáp), dòng khối thiết bị bỏ hẳn: 372 mục đổi, 39 bidhist mất điện áp tổ máy — dòng
   phụ kiện trong bảng tổ máy ("Cáp nguồn đầu ra: …2x6mm²", "Dây cáp nguồn: 4x50mm", "Bồn chứa dầu …", "Tủ cơm 6kw") mở khối sai.
2. Nhãn của chính dòng (bidhist "MPĐ 750kVA: …", "Hạng mục 1 - Tổ máy phát: …"); dòng "nhãn: giá trị" có nhãn thiết bị không là đề mục;
   bỏ bồn / bơm khỏi danh sách; dòng nhắc tên máy phát là khối tổ máy: còn 3 bidhist đổi (đều đúng).
3. Bỏ dòng thiết bị làm LỘ dòng không rõ khối (IB2300088957_0: "1000V; IEC 60265 Tủ cao thế…"; IB2300029269_0: "Front Fuse Holder; Voltage:
   400 V") → luật: chỉ gỡ xung đột khi có dòng khối tổ máy; không thì chỉ bớt mức.
4. "96 x 100 mm" (pít-tông) bắt thành tiết diện cáp (IB2300371415_0) → chỉ "mm2 / mm²".
5. Dòng nhắc máy phát trong bảng ATS ("≥ 200A (Kèm theo máy phát điện 100kVA)", "…dùng hộp đen ECU và máy phát điện", "Thử nghiệm vận hành
   máy phát điện…") làm ATS 400 V của IB2600341462_4 / IB2600309163_0 / IB2600511162_0 thành điện áp cần → khối yếu `genset?` (không làm
   căn cứ); dòng ngắn nhắc tên máy không sau từ nối / động từ ("1 Chủng loại máy nổ Máy phát điện…", "Tên loại đầu phát") vẫn mạnh.
6. Ue / Uimp (IEC 60947 của thiết bị đóng cắt) và "hiển thị / đo đếm" (đồng hồ, bộ điều khiển "(0-600V)"): xử như khối thiết bị khác
   (`VOLT_AUX`), không bỏ hẳn (bỏ hẳn lộ 400 V của IB2300194791_0 / IB2600573539_1 từ dòng không rõ khối). 12 khúc 690 V (Ue của ATS, phần lớn ở
   gói tổ máy một pha 220–230 V) → không chấm.
7. Thêm "PT", "biến điện áp", "thiết bị bảo vệ" vào danh sách thiết bị (2 gói bất thường 3 kV / 1,5 kV); 0 đổi khác.

### Các chữ không phải "đúng" (.tsv phần 1)
- Trung tính: IB2300205363_0, IB2300319233_0 380 / 415 → 415 (bỏ 380 V của quạt; 415 là cách đọc "380-415V" sẵn có; cùng nhóm 400 ±10 %).
- Mất, đúng luật: IB2400079896_0 380 / 400 → không chấm — dòng duy nhất là "Tủ đóng cắt đầu cực theo máy Điện áp : 380/220V hoặc
  400/230V" (tủ đóng cắt).
- Đúng, cần biết: IB2400168837_0 → 10.500 V ("Điện áp đầu cực: U = 10,5 kV" của máy phát nhà máy điện); IB2600591659_0 → 15.750 V (máy phát
  220 MW Shanghai Electric) — câu C1.

### Phép kiểm
- Tự chạy (script ở scratchpad, không commit): quét `voltNeedOf` / `hintsOf` mọi chữ hsmttext + gói ghép + bidhist (tải 10:05Z) ở #1765 và
  mỗi bản sửa; soát tay từng chữ đổi (dòng điện áp, khối, đề mục); test mới chạy trên #1765 (đỏ 3/3); bộ test suppliers; do-gop ×2
  (#1765 17dcb580, PR 4d67eddd) cùng bidhist tải 10:36Z. Lần quét đầu trên nền cũ e2e0af48 ↔ 13c07bd1 khác lần này đúng 6 mục, đều do
  `sameVolt` của nền (IB2300030459_0, IB2300042764_0 / _1 "6.600 ↔ 7,2 kV", IB2400065926_0 "400 ↔ 440 V" vốn đã không chấm ở nền mới).
- Từ CI: link ở trên. Từ tác giả khác: không.
