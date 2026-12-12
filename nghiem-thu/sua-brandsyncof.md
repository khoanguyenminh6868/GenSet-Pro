# Sửa brandSyncOf theo luật 18/11 (12/12/2026)

**Kết luận.** PR #1529 (NHÁP; nhánh `claude/sua-brandsyncof`, commit `4ac4916e0d2f6579cdc8f779860f86f1c1e20388`; gốc main `6db52814d799aaa0418b8847b5dcece2f6bf4587`) sửa `web/bidprice.js brandSyncOf` theo đúng luật Khoa chốt 18/11: chỉ đòi bộ phận mà chính vế câu "cùng một hãng / nhãn hiệu" nêu, dưới 2 bộ phận thì không đòi. Không đổi luật. PR này cần merge TRƯỚC #1525.
- **Đã sửa 27 / 27 gói mà báo cáo #1525 ghi đọc sai, dư hoặc nghi:**
  - 15 gói nay ra 0 hoặc 2 bộ phận đúng câu.
  - 3 gói nay đọc câu thật 3/3 của chính gói (trước đó ghép dòng kề).
  - 9 gói "mỗi bộ phận một dòng riêng" nay theo luật 18/11 là không đòi (chờ Khoa, câu 1).
- **Gói sót trước đây:** đọc được 12 / 18. 5 gói mỗi bộ phận một dòng vẫn không đòi. IB2400446772 giữ như cũ (câu 3).
- **Dữ liệu đo:** toàn bộ, không lấy mẫu, tải qua API web.
  - 1.556 HSMT có chữ (hsmttext + thông báo, như `hsmtTextOf`; 10 gói không có chữ).
  - 1.703 lô lịch sử (bidhist, chữ như `sync-hist.mjs`).
  - 12 gói chỉ có Phân tích.
- **Kết quả đo:**
  - HSMT: 81 giống, 22 đổi (19 thêm yêu cầu, 2 bỏ, 1 chỉ đổi dòng trích).
  - Lịch sử: 90 giống, 59 đổi.
  - Phân tích: 0 đổi.
  - Đánh giá tay 81 mục đổi: 69 đúng, 10 chờ Khoa (mỗi bộ phận một dòng), 1 nghi (IB2400120387), 1 thiếu bộ điều khiển vì OCR (IB2400496799 HSMT; lô lịch sử của gói này đọc 3/3).
  - Gói đọc đúng ở main: 0 gói bị đổi số bộ phận. 4 gói chỉ đổi câu trích (sang câu thật của gói).
- **Top 30** (`do-gop.mjs`, cùng bidhist 15:50:42Z, 1.057 lượt, 0 lỗi mỗi bên):
  - 1.014 lượt y hệt, 43 lượt đổi (36 gói).
  - 100 % lượt đổi ở gói có câu đồng bộ đổi; gói có câu đồng bộ giữ nguyên: 0 lượt đổi.
  - Điểm của mọi dòng có ở cả hai bên: y hệt. Tập dòng đổi do `groupSuppliers(…, !!sync)`.
  - Hạng 1 đổi ở 3 lượt: IB2400043707#0, IB2500287209#0, IB2500287209#1.
- **Check:** trên 22 Gợi ý cấu hình đã lưu (configmatch), câu đồng bộ y hệt (số bộ phận, bộ phận, câu trích) → `check` không đổi kết quả nào.
- **Test:** `node --test suppliers/*.test.mjs`: 2.796 test, 0 lỗi. Hai test mới (`sua-brandsyncof`, câu thật cho từng kiểu câu) đỏ trên main.

**Câu cần Khoa quyết**
1. **Mỗi bộ phận một dòng riêng** (bảng C, 16 gói). Ví dụ IB2500372309: "Động cơ: Nhãn hiệu, kiểu, dung tích: Nhãn hiệu đồng bộ cùng hãng sản xuất máy phát điện" ‖ "Đầu phát: Nhãn hiệu, loại: Nhãn hiệu đồng bộ cùng hãng sản xuất máy phát điện".
   - PR giữ luật 18/11: tính từng vế, nên không đòi. Trước đây main ghép dòng kề ở 10 lô, nay 10 lô đó không còn yêu cầu.
   - Đề xuất: GHÉP các dòng của cùng một tổ máy thành một yêu cầu (đúng ý HSMT). Làm ở PR riêng, đo lại top 30.
2. **IB2400120387**: "Máy phát điện và động cơ được sản xuất đồng bộ cùng một hãng sản xuất/thương hiệu". Code không coi "máy phát điện" là đầu phát, nên câu chỉ còn 1 bộ phận → không đòi. Đề xuất: giữ như vậy (không đoán).
3. **Ba câu PR giữ như main (không đòi), không đoán:**
   - IB2400446772: "…được thiết kế và bảo hành bởi 1 nhà sản xuất" (danh sách có "phụ tùng").
   - IB2400030643: "…do hãng sản xuất máy phát điện thiết kế và lắp đặt đồng bộ".
   - IB2600573539: "Tổ máy được nhà sản xuất tổ máy thiết kế, lắp ráp đồng bộ … (động cơ, đầu phát, bộ điều khiển, …)".
   - Đề xuất: không đòi cả ba (chủ ngữ là tổ máy, hoặc động từ "bảo hành / lắp đặt" không nói ai làm bộ phận).

## 1. Luật trước khi sửa (main 6db52814)
- Mỗi chữ "cùng / bởi một / đồng bộ thương hiệu" lấy cửa sổ ghép dòng i-1 đến i+3. Câu được cắt từ ". " / " - " / ": " phía trước tới ". " phía sau.
- Chữ chặn `SYNC_NOT` (ATS, đấu nối, bồn, phụ tùng, hiện hữu…) xét trong ±60 ký tự trên chữ đã ghép. Bộ phận đọc theo `syncListParts` (cắt mảnh ở "," ";").
- Mỗi dòng chỉ thử chữ "cùng" đầu tiên.

## 2. Sửa (web/bidprice.js, một hàm)
- (a) **Dòng "Nhãn: giá trị" (`SYNC_ROW`) là một vế.** Cửa sổ không đi qua đầu dòng của mục khác. Không lùi về dòng trước khi cả dòng này và dòng trước đều là đầu mục. Trong dòng đầu mục, " - " là một phần của nhãn ("Động cơ - xuất xứ, thương hiệu:"), không phải gạch đầu dòng.
- (b) **Chữ chặn chỉ xét trong câu** (`seg`) của chữ "cùng". "ATS" đứng sau "," hoặc "và" là một mục của danh sách thì không chặn.
- (c) **Ranh giới vế câu:**
  - mảnh sau ";" đứng sau chữ "cùng" là vế khác;
  - "..." không là hết câu;
  - " - " đứng sau là mục kế tiếp;
  - mọi chữ "cùng" của dòng đều được thử.
- (d) **Không đòi:**
  - `SYNC_CHOICE` "một trong N tổ hợp / yêu cầu / phương án…" (xét cả 3 dòng trên);
  - `SYNC_OR` "… hoặc (là) cấu hình / tổ hợp";
  - `SYNC_IF` / `SYNC_THEN` "Đối với máy phát điện có … / trong trường hợp / nếu …" và "…: (cần cung cấp) CO".
- (e) **Đọc thêm:**
  - "cùng 01 / 1 / 01 (một)", "cùng với (nhãn hiệu…)";
  - "(từ|bởi|do) (cùng) một / 01 hãng / nhà sản xuất";
  - "(do|bởi|được) hãng / nhà sản xuất tổ máy / máy phát (điện) sản xuất / chế tạo";
  - BĐK nhận "bộ phận giám sát (,) điều khiển".
- Ghi bẫy vào `suppliers/CLAUDE.md` (mục Đồng bộ thương hiệu).

## 3. Kết quả theo nhóm lỗi đã biết (báo cáo #1525)
- **SAI 13:**
  - 236144, 278731, 335255 (vỏ cách âm / BĐK một dòng), 416364 (Khoa 18/11), 287209 + 511196 (câu lựa chọn), 450087 + 450900 (vế sau ";") → không đòi.
  - 489270, 177769 → 3/3, câu thật của gói.
  - 364714, 372309, 473200 → không đòi. Báo cáo #1525 ghi "chỉ một bộ phận", nhưng thật ra mỗi bộ phận có dòng riêng (câu 1).
- **DƯ 5:**
  - 484488, 606080 → 2/2 động cơ + đầu phát.
  - 440257, 459891 → 3/3, câu thật.
  - 120387 → không đòi (câu 2).
- **NGHI 9:**
  - 164837, 186078, 355977, 280002, 405459, 570880, 184587 → không đòi (mỗi bộ phận một dòng, câu 1).
  - 494037, 189560 → không đòi (chỉ dòng đầu phát có câu, BĐK trước đây lấy từ dòng kề).
- **SÓT 18:**
  - Chữ chặn ở dòng kề: 6 / 6 đọc được.
  - Chữ chặn trong câu: 3 / 4 đọc được (446772 giữ, câu 3).
  - "cùng 01": 2 / 2 đọc được.
  - Mỗi bộ phận một dòng: 5 / 6 vẫn không đòi; 194231 → 3/3 nhờ câu thật "phải do một hãng duy nhất sản xuất".
- **Nhóm tìm thêm khi đo trên mọi chữ:**
  - "..." (7 lô, 3 HSMT);
  - "do một hãng" (6 lô, 4 HSMT);
  - "cùng với nhãn hiệu đầu phát" (6 lô, 3 HSMT);
  - mục kế "- Hoà đồng bộ … hiện hữu" / "2 Tủ ats" (HSMT);
  - câu điều kiện CO (IB2300020482, 349583, 386535, 2400588970: main không đòi, nhánh không đòi; chỉ bản nháp giữa chừng mới đòi, đã chặn).

## 4. Còn sót (bảng D)
- **PDF hai cột:** nhãn chen giữa câu, hoặc " - " cắt danh sách.
  - IB2400367420 (gói cấm OEM), IB2400339967, IB2500039578, IB2500056085, IB2400313213. Lô lịch sử của các gói này đều đọc đủ.
  - Gợi ý cấu hình đọc chữ HSMT, nên ở các gói này `check` vẫn không có yêu cầu. Chưa sửa: muốn đọc thì phải ghép cột theo vị trí ký tự, là việc riêng.
- **OCR / chữ rỗng:** IB2400155713 ("Đông cơ"), IB2300188511 (bản scan), IB2400043707 (bảng dàn một dòng dài).
- **"bộ phận điều khiển"** (không có "giám sát"): IB2300194512, 230061 vẫn ra 2/2. Test cũ khoá 2/2; đổi thì đổi gói đang đọc.

## 5. Tệp
- `sua-brandsyncof.tsv`:
  - A = 81 mục đổi (nguồn, trước / sau, nhóm, lý do, đánh giá, câu nguyên văn trước / sau);
  - B = 43 lượt top 30 đổi (sync trước / sau, hạng 1, số dòng vào / ra / đổi hạng);
  - C = mỗi bộ phận một dòng (câu từng dòng);
  - D = còn sót / giữ như main.
- Script ở scratchpad phiên (không commit): `dl.mjs` (tải qua API, proxy gắn token), `corpus.mjs`, `ab.mjs`, `miss.mjs`, `perpart.mjs`, `cmp.mjs`, `gen.mjs`.
