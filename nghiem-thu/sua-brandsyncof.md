# Sửa brandSyncOf theo luật 18/11 + ghép dòng từng bộ phận + nhóm nước theo bộ phận (12/12/2026)

**Kết luận.** Hai PR NHÁP, chưa merge. #1529 phải merge TRƯỚC #1525; #1534 độc lập, không đụng `brandSyncOf`.
- **#1529** (nhánh `claude/sua-brandsyncof`, đầu `1fc2887275d2c8591d50e6de6a849cd384d4db52`, gốc main `6db52814d799aaa0418b8847b5dcece2f6bf4587`): `web/bidprice.js brandSyncOf` theo luật 18/11, cộng quyết định Khoa 12/12 ghép các dòng "mỗi bộ phận một dòng" của cùng một tổ máy thành một yêu cầu.
- **#1534** (nhánh `claude/xuat-xu-tung-bo-phan`, đầu `2631b84c67c719ace35c50168d4843eeb06244a9`, gốc main `192732f5`): `originOfHsmt` (nhóm nước mà `candidates` lọc ĐỘNG CƠ) bỏ dòng G7 / G20 chỉ của đầu phát / bộ điều khiển. Nhóm của mỗi bộ phận vẫn chấm theo chính yêu cầu của bộ phận đó.
- **Đo brandSyncOf** (#1529, mọi dữ liệu tải qua API web, không lấy mẫu):
  - 1.556 HSMT có chữ: 81 giống, 32 đổi.
  - 1.703 lô lịch sử: 93 giống, 61 đổi.
  - 12 Phân tích: 0 đổi.
  - 93 mục đổi, đánh giá tay: 53 đúng, 22 đúng nhờ ghép dòng, 13 đúng vì không đòi, 3 đúng 2/2, 1 nghi (IB2400120387), 1 thiếu BĐK vì OCR (IB2400496799 HSMT).
  - 27/27 gói sai / dư / nghi của báo cáo #1525 đã xử lý; 6/6 gói "mỗi bộ phận một dòng" nay đòi đúng bộ phận được nêu.
  - Gói main đã đọc đúng: 0 gói bị đổi số bộ phận.
- **Top 30 #1529** (`do-gop`, cùng bidhist 15:50:42Z, 1.057 lượt, 0 lỗi mỗi bên):
  - 1.019 lượt y hệt, 38 lượt đổi (31 gói), 100 % ở gói có câu đồng bộ đổi.
  - Điểm của mọi dòng có ở cả hai bên: 0 khác. Hạng 1 đổi 3 lượt.
- **Đo originOfHsmt** (#1534):
  - HSMT: 207 giống, 2 đổi. Lô lịch sử: 161 giống, 14 đổi.
  - 14 mục bỏ hẳn nhóm lọc động cơ: dòng G7 chỉ của đầu phát / BĐK / ATS.
  - 2 mục chuyển sang nhóm của động cơ: IB2600309163 g7eu → g7; IB2500386455 g7eu → g7.
- **Top 30 #1534**: 1.043 lượt y hệt, 14 lượt đổi (12 gói), 100 % ở gói có nhóm đổi. Điểm chỉ khác ở các lượt đó (nhóm có cộng điểm). Hạng 1 đổi 6 lượt.
- **Check:** trên 22 Gợi ý cấu hình đã lưu, cả câu đồng bộ lẫn nhóm đều y hệt ở cả hai PR → `check` không đổi.
- **Test:** #1529 có 2.797 test, 0 lỗi; #1534 có 2.815 test, 0 lỗi. Test mới đỏ trên main. CI của #1529 xanh.
- **Quét nhóm nước khác nhau giữa động cơ và đầu phát** (bảng G): 5 gói. Main đọc sai 1 gói (IB2600309163, nay sửa ở #1534). 1 gói nhiều cỡ (IB2500280002) chưa sửa (câu 1). 3 gói đọc đúng: IB2300191244 và IB2600448676 không lọc, vì dòng ghi "tương đương" / ASIA không phải luật; IB2500573995 lọc G20 + EU, đúng theo dòng động cơ rộng nhất.
- **Web:** không tự đọc nhóm nước của HSMT, chỉ có ô chọn "Tất cả / Trung Quốc / G7 / G20 / Khác"; "Tất cả" thì bot theo HSMT (`originOfHsmt`).

**Câu cần Khoa quyết**
1. **Gói nhiều cỡ, mỗi cỡ một nhóm** (IB2500280002): "Máy 15 kVA: Động cơ … xuất xứ thương hiệu thuộc nhóm nước EU; G7" và "Máy 11 kVA: Động cơ … nhóm nước EU; G7, G20". Hiện cả hai cỡ lọc theo G20 + EU. Đề xuất: việc riêng, đọc nhóm theo từng cỡ (`minsForSize`).
2. **IB2400120387**: "Máy phát điện và động cơ được sản xuất đồng bộ cùng một hãng sản xuất/thương hiệu". Code không coi "máy phát điện" là đầu phát → không đòi. Đề xuất: giữ (không đoán).
3. **Giữ không đòi (như main) cho các câu nghi** IB2400446772 ("thiết kế và bảo hành bởi 1 nhà sản xuất"), IB2400030643 ("thiết kế và lắp đặt"), IB2600573539 (chủ ngữ là tổ máy), và tiêu chí chấm điểm IB2600126365 / IB2600304011 ("15 điểm: … cùng hãng với tổ máy"). Đề xuất: giữ.

## 1. Luật trước khi sửa (main 6db52814)
- **Cửa sổ:** mỗi chữ "cùng / bởi một / đồng bộ thương hiệu" lấy cửa sổ ghép dòng i-1 tới i+3.
- **Câu:** cắt từ ". " / " - " / ": " phía trước tới ". " phía sau.
- **Chữ chặn:** `SYNC_NOT` xét trong ±60 ký tự trên chữ đã ghép.
- **Bộ phận:** theo `syncListParts`.
- **Lỗi hệ quả:** mỗi dòng chỉ thử chữ "cùng" đầu tiên; dòng một bộ phận ăn bộ phận của dòng kề.

## 2. Sửa trong #1529 (một hàm, web/bidprice.js)
- **(a) Vế câu:** mỗi dòng "Nhãn: giá trị" (`SYNC_ROW`) là một vế. Cửa sổ không đi qua đầu mục khác. Trong dòng đầu mục, " - " là một phần của nhãn.
- **(b) Chữ chặn** chỉ xét trong câu (`seg`) của chữ "cùng". "ATS" là một mục của danh sách thì không chặn.
- **(c) Ranh giới:**
  - mảnh sau ";" (đứng sau chữ "cùng") là vế khác;
  - "..." không là hết câu;
  - " - " phía sau là mục kế;
  - mọi chữ "cùng" của dòng đều được thử.
- **(d) Không đòi:**
  - `SYNC_CHOICE` ("một trong N tổ hợp / yêu cầu / phương án", xét cả 3 dòng trên);
  - `SYNC_OR` ("… hoặc (là) cấu hình");
  - `SYNC_IF` / `SYNC_THEN` ("Đối với máy phát điện có … / trong trường hợp / nếu", "…: (cần cung cấp) CO").
- **(e) Đọc thêm:**
  - "cùng 01 / 1 / 01 (một)", "cùng với (nhãn hiệu…)";
  - "(từ|bởi|do) (cùng) một / 01 hãng / nhà sản xuất";
  - "(do|bởi|được) hãng / nhà sản xuất tổ máy / máy phát (điện) sản xuất / chế tạo";
  - BĐK nhận "bộ phận giám sát (,) điều khiển".
- **(f) Ghép dòng (Khoa 12/12)**, sau lượt quét, chỉ khi không vế nào nêu ≥ 2 bộ phận:
  - mỗi dòng chỉ một bộ phận, và đòi cùng hãng TỔ MÁY (`SYNC_GENSET` sau chữ "cùng");
  - cùng một tổ máy (`SYNC_UNIT`: tiêu đề đầu dòng gần nhất "Máy 15 kVA", "Tổ máy 650kVA", "Phần A", "Hạng mục 2"; hai cỡ không ghép);
  - không phải tiêu chí chấm điểm (`SYNC_SCORE`, "N điểm" trong ±3 dòng);
  - kết quả: `{ need = số bộ phận, parts, quote = dòng đầu, text = các vế nối " ‖ ", rows }`.
  - Nhóm nước của từng dòng KHÔNG ghép (xem #1534).
- **CLAUDE.md:** ghi bẫy ở `suppliers/CLAUDE.md` (mục Đồng bộ thương hiệu).

## 3. Kết quả theo nhóm lỗi đã biết (báo cáo #1525)
- **SAI 13:**
  - không đòi: 236144, 278731, 335255, 416364, 287209, 511196, 450087, 450900;
  - 3/3, câu thật: 489270, 177769;
  - ghép đúng bộ phận: 364714 2/2, 372309 3/3, 473200 2/2 đầu phát + BĐK.
- **DƯ 5:**
  - 2/2: 484488, 606080;
  - 3/3, câu thật: 440257, 459891;
  - không đòi: 120387 (câu 2).
- **NGHI 9:**
  - ghép: 164837 3/3, 186078 2/2, 355977 2/2, 280002 2/2 (dòng máy 11 kVA), 405459 2/2 đầu phát + BĐK, 570880 2/2, 184587 3/3;
  - không đòi (chỉ dòng đầu phát có câu): 494037, 189560.
- **SÓT 18:**
  - chữ chặn dòng kề: 6/6 đọc được;
  - chữ chặn trong câu: 3/4 đọc được (446772 giữ, câu 3);
  - "cùng 01": 2/2;
  - mỗi bộ phận một dòng: 6/6 ghép (194231 đọc câu thật 3/3).
- **Nhóm tìm thêm:** "..." (7 lô, 3 HSMT), "do một hãng" (6 lô, 4 HSMT), "cùng với nhãn hiệu đầu phát" (6 lô, 3 HSMT), mục kế "- Hoà đồng bộ … hiện hữu" / "2 Tủ ats".

## 4. Còn sót (bảng D)
- **PDF hai cột:** IB2400367420 (cấm OEM), IB2400339967, IB2500039578, IB2500056085, IB2400313213. Lô lịch sử của các gói này đọc đủ. Muốn đọc cần ghép cột theo vị trí ký tự: việc riêng.
- **OCR / chữ rỗng:** IB2400155713, IB2300188511, IB2400043707.
- **IB2200063776:** "Cùng được sản xuất bởi nhà sản xuất tổ máy" không khớp chữ nào.
- **"bộ phận điều khiển"** (không có "giám sát"): IB2300194512, 230061 vẫn ra 2/2.

## 5. Ghép dòng: kiểm cả hai phía (bảng C)
- **Phạm vi:** 25 mục (10 HSMT + 15 lô) đọc bằng cách ghép. Mỗi mục có các dòng đã ghép, và chỉ ghép bộ phận mà dòng của nó nêu.
- **Lô main đã ghép dòng kề** nay đúng bộ phận hơn:
  - 405459: 3/3 → 2/2, chỉ đầu phát + BĐK có dòng;
  - 473200: động cơ → BĐK;
  - 570880: BĐK → động cơ.
- **HSMT** không có tiêu đề cỡ máy đầu dòng thì mọi dòng tính một tổ máy. Gói nhiều cỡ trong HSMT chưa tách được, trong khi lô lịch sử có tiêu đề cỡ nên tách đúng (IB2500280002).

## 6. Nhóm nước theo bộ phận (#1534; bảng E, F, G)
- **Main:**
  - `originOfHsmt` lấy nhóm rộng nhất trong các dòng bộ phận.
  - Dòng chỉ của đầu phát / BĐK chỉ bị bỏ khi dòng KHÔNG có chữ "thương hiệu / tổ máy / máy phát điện". Vì vậy "4.2 Thương hiệu bộ điều khiển: EU/G7" và "Đầu phát: Thương hiệu G7" thành nhóm lọc động cơ.
  - `madeChecks` (chấm) đọc nhóm theo từng yêu cầu của bộ phận: đúng theo bộ phận.
  - `altNeedOf` (đầu phát theo tờ hãng): theo yêu cầu đầu phát.
- **Sửa:** `partOfGroupLine` chọn bộ phận được nêu gần nhất trước chữ G7 / G20. Nhãn có nêu động cơ thì là của động cơ. Đầu phát / BĐK thì không tính vào nhóm lọc động cơ.
- **Test** (`xuat-xu-tung-bo-phan.test.mjs`):
  - cùng điều kiện → một yêu cầu;
  - G7 / G20 → hai yêu cầu (động cơ g7, đầu phát giữ dòng G20 riêng ở `partOriginOfHsmt`);
  - gói có cả hai: câu cùng hãng ghép ở #1529, nhóm tách theo bộ phận.

## 7. Tệp
- **`sua-brandsyncof.tsv`:**
  - A = 93 mục brandSyncOf đổi (nguồn, trước / sau, nhóm, lý do, đánh giá, câu nguyên văn trước / sau);
  - B = 38 lượt top 30 đổi của #1529;
  - C = 25 mục ghép dòng;
  - D = còn sót / giữ như main;
  - E = 16 mục `originOfHsmt` đổi (#1534);
  - F = 14 lượt top 30 đổi của #1534;
  - G = quét gói động cơ ≠ đầu phát.
- **Script:** ở scratchpad phiên, không commit: `dl.mjs`, `corpus.mjs`, `ab.mjs`, `ab-origin.mjs`, `miss.mjs`, `xuatxu.mjs`, `cmp.mjs`, `cmp2.mjs`, `gen.mjs`.
