# Đặc tả: Gợi ý cấu hình = 8 cấu hình đúng HSMT nhất, NCC sẵn có HOẶC ghép từ datasheet (08/12/2026, CHƯA viết code)

**KẾT LUẬN**
- Yêu cầu: Khoa 08/12, thay bản "3 ghép + 5 NCC" (`goi-y-3-ghep-5-ncc.md`).
  - Một danh sách 8 cấu hình, xếp theo mức đúng HSMT.
  - Mỗi cấu hình là model NCC sẵn có, hoặc ghép từ datasheet động cơ + đầu phát + BĐK.
- Hiện trạng:
  - Code tự sinh sau khi agent chấm: bản sao "BĐK NCC chào" (`ctlTwinOf`), bản "BĐK thấp nhất đủ" (`ctlLowTwinOf`).
  - Code còn thay / thêm đầu phát hãng (`makerAltFix`). Không phần nào được agent chấm lại.
  - Mục code không chấm được → "chưa rõ" mãi, `scoreOf` vẫn phạt.
  - Chưa có đường nào ghép động cơ từ datasheet; ghép hiện chỉ ở mức thay đầu phát / BĐK trên cấu hình agent chọn.
- Đo (chạy lại `check` main 29451e8f trên 24 lượt Gợi ý đã lưu, 21 gói):
  - bản sao BĐK TB 44 mục "chưa rõ", cấu hình NCC thường 20;
  - 10 / 24 lượt không có cấu hình nào mà cả 3 bộ phận NCC chào và 0 "không đạt" → các gói này chỉ cấu hình ghép mới có thể đúng HSMT.
  - Top 30 (995 lượt): chỉ 8 lượt dưới 5 dòng sạch; thiếu cấu hình đúng là do lệch khi CHẤM, không do thiếu ứng viên.
- Thiết kế (mục 3):
  - Code dựng ≤ 5 cấu hình ghép trong `prep` từ bản chuẩn (tương thích chỉ từ số có nguồn).
  - Agent chính chấm chung với cấu hình NCC → một thước. Bản sao / đổi bộ phận sau `check` → agent nhỏ chấm mục mở.
  - `rankConfigs` xếp MỘT danh sách 8 theo `scoreOf`. Web: một danh sách, chip "NCC chào trọn bộ" / "Cấu hình ghép".
  - Không thêm agent cho phần ghép; top 30 không đổi.

**CÂU CẦN KHOA CHỐT** (đề xuất in đậm; chi tiết mục 4)
1. Ưu tiên model NCC sẵn có ("nếu có thì tốt") → **(a) hoà điểm thì NCC trọn bộ trước + chip**; (b) cộng điểm; (c) chỉ chip.
2. Bằng chứng động cơ đủ công suất khi ghép → **có ≥ 1 dòng NCC dùng động cơ đó ở cỡ máy của gói** (không tính kWm × hiệu suất).
3. Cấu hình ghép "thuộc ai" → **"chưa NCC nào chào trọn bộ" + tối đa 3 NCC có dòng cùng động cơ làm bên hỏi chào**.
4. Chấm thống nhất → **ghép dựng ở prep cho agent chính; bản sao / đổi bộ phận → agent nhỏ; `scoreOf` bỏ mục "chưa chấm"**.
5. Khối lượng / kích thước / độ ồn tổ máy ghép → **"cần NCC xác nhận", không cộng từ bộ phận**.
6. Trần hãng (2 / hãng; Perkins… 1; Baudouin 3) → **áp chung cho cả 8, ghép và NCC tính như nhau**.
7. Số cấu hình ghép dựng mỗi lượt → **5** (dư để agent chấm ra "không đạt" vẫn còn).

Số liệu đo: `goi-y-8-cau-hinh.tsv` (mỗi cấu hình một dòng). Script đo ngoài git, mô tả ở mục 2.

---

## 1. Hiện trạng (main 29451e8f, `suppliers/config-bot.mjs`)

### 1.1 Luồng
`prep` dựng catalog.md (30 dòng ứng viên `candidates` + mục "Đầu phát theo datasheet hãng" `makerAltsOf` dòng 3449
+ "Bộ điều khiển thấp nhất đủ yêu cầu theo code" `lowestCtlMd`).

Sau đó agent Opus (`config-prompt.md`) viết tối đa 8 cấu hình kèm `checks`. Tiếp theo `check()` (dòng 3763) kiểm bằng code, rồi
`rankConfigs` (dòng 7004) xếp hạng.

### 1.2 Mọi loại cấu hình / bộ phận "tạo thêm" (không do agent chọn)

| Loại | Sinh ở đâu, lúc nào | Chấm thế nào | Mục còn "chưa rõ" |
|---|---|---|---|
| **Bản sao "BĐK NCC chào"** `c.ctlTwin` | `ctlTwinOf` dòng 3973, gọi trong `check` dòng 4270–4288, SAU agent. Điều kiện: bộ chính là `src.kind: "maker"`, một NCC có dòng cùng động cơ chào bộ khác cùng hãng, đúng loại, ≥ nửa mục truyền thông. | `twinCopy` dòng 3925: mọi check BĐK → "chưa rõ". Nếu dòng tổ máy của NCC khác NCC chào thì đổi `genset` sang dòng NCC chào và mọi check tổ máy → "chưa rõ" (note "chưa chấm trên dòng tổ máy của NCC này", dòng 3938). Code chỉ chấm lại phần truyền thông (`commModules` dòng 4479–4486) và, khi cờ `GENBID_STD_CTL=1` (mặc định TẮT), các nhóm BĐK theo bản chuẩn (`ctl-req.mjs`). | Mọi mục tổ máy (công suất, PF, nhiên liệu, tiêu hao…) khi đổi dòng; mọi chức năng BĐK ngoài truyền thông. |
| **Bản "BĐK thấp nhất đủ"** (chiều ngược) | `ctlLowTwinOf` dòng 4014, cùng chỗ gọi. Bộ chính do NCC chào, bộ thấp nhất đạt đủ truyền thông là bộ khác. | `twinCopy` như trên (không đổi dòng tổ máy). | Mọi chức năng BĐK ngoài truyền thông. |
| **Đầu phát theo datasheet hãng** (`alternator.fromMaker`, sửa trên cấu hình của agent, không thêm cấu hình) | `makerAltFix` dòng 5656, trong `check` dòng 4296. Thay đầu phát NCC chào khi tờ hãng chứng minh dưới mức kVA, hoặc thêm khi dòng không ghi đầu phát. | Bỏ mọi check đầu phát của agent (`fill`, dòng 5678). `makerAltChecks` dòng 5715 chỉ ghi công suất, hãng, model, xuất xứ, vài thuộc tính tờ ghi. | Mục đầu phát khác (cấp cách điện, IP, THD…) không có check → `scoreOf` dòng 4781 tính "chưa rõ" cho yêu cầu không có check. |
| BĐK theo datasheet hãng (`controller.src.kind: "maker"`) | AGENT chọn (bộ thấp nhất đủ). | Agent chấm trên datasheet. | Bình thường. |
| Mô-đun (`commModules`), "Phương án khác" (`ctlAlternatives` dòng 3899) | Trong một cấu hình, không là cấu hình riêng. | Code. | Không. |
| Cấu hình Tìm NCC (`keptFind`, dòng 7813 / 7865) | Tìm NCC (agent tìm NCC mới). | Agent nhỏ `checkNewConfigs` dòng 7690 + `check-prompt.md`, rồi `mergeChecked`. | Bình thường. |
| Cấu hình internet (`genset.src.kind: "internet"`) | Agent chính. | Agent; `keepFound` giữ khi Gợi ý lại. | Bình thường. |

### 1.3 Xếp hạng
- `check` cắt còn `MAX_CONFIGS` = 8 (dòng 2731) TRƯỚC `rankConfigs`. Bản sao chỉ lấy chỗ trống của 8 (dòng 4282); hết chỗ thì
  ghi `controller.offerNote` ở cấu hình gốc.
- `scoreOf` (dòng 4769) cho bộ số so theo thứ tự:
  1. "không đạt" động cơ + BĐK (đếm từng chức năng);
  2. "không đạt" đầu phát + tổ máy;
  3. có NCC phù hợp không;
  4. "chưa rõ" động cơ + BĐK;
  5. "chưa rõ" còn lại;
  6. yêu cầu tuỳ chọn.

  Yêu cầu không có check nào được tính "chưa rõ".
- `rankConfigs` (dòng 7011) xếp theo thứ tự: HSMT nêu đích danh → `scoreOf` → không mô-đun trước → động cơ hãng TQ → hàng trúng →
  thứ tự agent.
- Sau đó áp trần: mỗi hãng 2 cấu hình (Perkins / Volvo / Cummins / Mitsubishi 1, Baudouin 3), mỗi động cơ 3.
- Cặp (bản sao ↔ gốc, đầu phát hãng ↔ đầu phát NCC chào) tính MỘT chỗ của trần và đứng liền nhau (dòng 7055–7072).
- Hệ quả: bản sao có hàng chục "chưa rõ" giả → luôn đứng sau gốc; còn so với cấu hình khác thì bị phạt oan.

### 1.4 Web (`web/index.html` `cfgResultHtml` dòng 4760)
- Mọi cấu hình là một thẻ giống nhau (hạng, chip "Không đạt đủ / Còn điểm chưa rõ / Đạt…", 3 bộ phận, bảng check, NCC,
  "Cần làm rõ", RFQ).
- Bộ phận `fromMaker` có chip "NCC chưa chào" (`cfgOfferHtml` dòng 4546). `offerNote` hiện dưới BĐK (dòng 4563).
- KHÔNG có nhãn riêng cho bản sao hay cấu hình ghép. KHÔNG có khối "không có NCC phù hợp".

### 1.5 Vì sao mục bị "chưa rõ" (ca IB2600601829)
- Bản sao #2 / #4 / #6 sinh trong `check` sau agent, đổi sang dòng tổ máy của NCC chào BĐK (aksa-power AC 110, genmac BETA G80PO-E3 /
  EDIT G61BO). Check tổ máy agent chấm là của dòng GP88 (green-power), không được chép sang dòng khác.
- `twinCopy` đặt "chưa rõ", không bước nào chấm lại. Đo lại hôm nay: 7 / 7 / 6 mục tổ máy, cộng 40–43 lá "chưa rõ" mỗi bản (gồm ý con BĐK).
- Giải thích gốc: `nghiem-thu/dieu-tra-IB2600601829-tra-loi-agent-nho.md`.

## 2. Đo trên dữ liệu thật

### 2.1 Kết quả Gợi ý đã lưu (configmatch, 21 gói, 24 lượt theo cỡ)
Cách đo:
- Như `nghiem-thu/ctl-hsmt-c/check-all.mjs`: đọc configmatch qua proxy, chạy `check` + `rankConfigs` của main 29451e8f.
- `hsmtText` = nối câu trích HSMT, `readWeb` null, không `ctlStd`, `GENBID_STD_ENGINE=0`.
- Đếm lá check (tách ý con BĐK), bỏ mục tuỳ chọn.
- Mỗi cấu hình gắn một loại:
  - "NCC chào": cả 3 bộ phận NCC chào;
  - "có bộ phận hãng": đầu phát / BĐK theo tài liệu hãng;
  - "bản sao BĐK";
  - "internet".

| Loại | Số cấu hình | "chưa rõ" (lá) | TB / cấu hình | "không đạt" |
|---|---|---|---|---|
| NCC chào | 57 | 1.166 | 20 | 35 |
| có bộ phận hãng | 22 | 423 | 19 | 11 |
| bản sao BĐK | 7 | 309 | **44** | 6 |
| internet | 4 | 148 | 37 (readWeb null) | 3 |

Gói "không có model NCC nào đạt" theo từng định nghĩa (24 lượt) — tức là ở những gói này chỉ cấu hình ghép mới có thể đúng HSMT:

| Định nghĩa | Lượt |
|---|---|
| A. Không có cấu hình nào | 3 (IB2600599817, IB2600607539, IB2600617248) |
| B. Mọi cấu hình (kể cả có bộ phận hãng) có ≥ 1 "không đạt" | 6 (gồm 3 của A) |
| C. Mọi cấu hình có "không đạt" ở động cơ / BĐK | 6 (trùng B) |
| D. Không cấu hình nào 0 "không đạt" VÀ 0 "chưa rõ" | **23** (chỉ IB2600604739 cỡ 1000 đạt trọn) |
| **E. Không cấu hình "NCC chào" nào 0 "không đạt"** | **10**: IB2600581294, 595853, 599817, 601829, 602880, 607539, 609805, 613475, 617248, 617747 |
| F. Không cấu hình "NCC chào" nào 0 "không đạt" và 0 "chưa rõ" | 23 |

- E khác B ở 4 gói (601829, 602880, 609805, 617747): cấu hình không "không đạt" chỉ có nhờ bộ phận theo tài liệu hãng (NCC chưa chào).
  Đây đúng là ca Khoa nói "không có model NCC nào phù hợp".
- Cấu hình ít "chưa rõ" nhất mỗi lượt: TB 16, nhỏ nhất 0, lớn nhất 59. "Chưa rõ" không dùng làm ngưỡng được.
- Hạn chế: chỉ 21 gói có Gợi ý lưu, nhiều lượt chạy trước các luật mới (agent chưa chấm theo luật hôm nay); chữ HSMT ở cloud chỉ là
  câu trích. Số là hiện trạng theo dữ liệu đã lưu, không phải kết quả lượt bot mới.

### 2.2 Top 30 ứng viên (`do-gop.mjs`, 875 gói bidhist tải 08/12 00:50Z, main 29451e8f, bản chuẩn động cơ bật)
- `candidates` không chấm từng yêu cầu; dòng phạm luật loại bị trừ −600 hoặc bỏ hẳn (`dropped`). Từ top 30 chỉ đo được "còn bao nhiêu
  dòng sạch", không đo được "phù hợp".
- 995 lượt (837 gói có lượt; meta: 875 gói, 563 s, RAM 2,9 GB):
  - 2 lượt không có dòng nào;
  - 0 lượt mà mọi dòng đều âm điểm;
  - 3 lượt dưới 3 dòng không âm, 8 lượt dưới 5;
  - 23 lượt có ít nhất một dòng âm trong top 30.
- Kết luận: nguồn ứng viên gần như luôn đủ cho 5 cấu hình NCC. Việc "không có NCC phù hợp" (10 / 24 ở 2.1) là do bộ phận NCC chào lệch
  HSMT khi CHẤM, không do thiếu ứng viên. Cấu hình ghép phải được dựng và chấm ở mọi lượt; nó vượt cấu hình NCC hay không do điểm quyết.


## 3. Đề xuất thiết kế

### (a) "Đúng HSMT" — một thước cho mọi cấu hình
- Mức đúng HSMT = bộ số `scoreOf` hiện hành, so theo thứ tự:
  1. "không đạt" động cơ + BĐK;
  2. "không đạt" đầu phát + tổ máy;
  3. có NCC;
  4. "chưa rõ" động cơ + BĐK;
  5. "chưa rõ" còn lại;
  6. mục tuỳ chọn.

  Không đặt trọng số mới.
- Điều kiện để thước này công bằng: mọi cấu hình có check cho MỌI yêu cầu, do agent chấm trên đúng bộ phận và đúng dòng / tờ của nó (c).
  Mục còn dấu "chưa chấm" không vào bộ số.
- Phân loại để hiển thị và phá hoà:
  - **NCC trọn bộ**: động cơ, đầu phát, BĐK đều do NCC của cấu hình chào (không bộ phận `fromMaker` / `src.kind: "maker"`). Bản sao
    "BĐK NCC chào" thuộc loại này.
  - **Ghép**: mọi cấu hình còn lại — ghép mới (b), và cấu hình của agent có đầu phát / BĐK theo tài liệu hãng.

### (b) Dựng cấu hình ghép (code, trong `prep`, chỉ số có nguồn)
Nguồn: bản chuẩn `spec_std` (động cơ: kWm theo mức + tốc độ, xi lanh, dung tích, tỉ số nén, nạp khí, nhiên liệu…), định mức đầu phát
`ratings` / `makerAlts`, chức năng BĐK (bản chuẩn BĐK + `lowestCtlMd`).

1. **Động cơ** (danh sách riêng, không đổi 30 dòng `candidates` → top 30 không đổi):
   - Phải qua MỌI luật loại đã chốt của `candidates`: xi lanh / dung tích / tỉ số nén theo số đông, tần số, nhiên liệu, xuất xứ / nơi
     sản xuất, đặc thù hãng, ESP "^".
   - Dùng lại hàm của `candidates` / `web/spec-std.js`, không viết luật thứ hai.
   - Công suất (câu 2): có ≥ 1 dòng NCC dùng động cơ đó ở dải 100–140 % kVA của gói, đúng tần số (`rowPower`). Không tính kWm × hiệu
     suất đầu phát: tổn hao quạt / phụ tải không có nguồn, và quy đổi đó chưa có trong `conversions.js`.
   - Xếp động cơ theo thứ tự:
     1. số yêu cầu động cơ của HSMT mà bản chuẩn ghi số đạt (nhiều trước);
     2. số "chưa rõ" (ít trước);
     3. băm như `rowOrder`.
2. **Đầu phát** cho từng động cơ, theo thứ tự ưu tiên:
   - (i) đầu phát NCC chào trên dòng của động cơ đó, nếu tờ hãng cho thấy đạt kVA continuous cấp H / 40 °C ở điện áp + tần số HSMT;
   - (ii) không có thì `makerAlts` (đã lọc kVA, Hz, điện áp, cấp H, kích từ, ngắn mạch, suy giảm, xuất xứ).

   Điều kiện ghép:
   - tần số đầu phát = tần số HSMT;
   - tốc độ tờ đầu phát ghi = tốc độ động cơ ở tần số đó;
   - số pha theo HSMT;
   - tờ không ghi thì không ghép (không giả định 4 cực).

   Lắp ghép cơ khí (SAE, khớp nối) không có dữ liệu → luôn "cần NCC xác nhận lắp ghép" (câu của `makerAltFix` đã có).
3. **BĐK**: bộ thấp nhất đủ (`lowestCtlMd`: đủ chức năng truyền thông, đúng loại AMF / sync, mô-đun tốt nhất).
   - Ưu tiên bộ do một NCC có dòng cùng động cơ chào, rồi theo tài liệu hãng.
   - HSMT nêu đích danh / đặc thù → luật hiện hành.
4. **Số lượng** (câu 7): mỗi động cơ một cấu hình, 5 cấu hình ghép, ≤ 2 cùng hãng. `prep` đưa chúng vào `result.json` dạng `configs`
   có sẵn bộ phận, `checks` rỗng, cờ `composed: true`.
5. **Thuộc ai** (câu 3): "Cấu hình ghép — chưa NCC nào chào trọn bộ".
   - `suppliers` = tối đa 3 NCC có dòng cùng động cơ trong nhóm xuất xứ của lượt (NCC chào cả đầu phát / BĐK đó đứng trước).
   - `why` ghi từng bộ phận ai chào / theo tài liệu hãng.
   - RFQ hỏi: chào trọn bộ, lắp ghép, CO, khối lượng / kích thước.
6. Khối lượng, kích thước, độ ồn, bồn dầu tổ máy ghép (câu 5): không có nguồn cho cả tổ máy → check "cần NCC xác nhận" (confirm, không
   phạt), không cộng khối lượng bộ phận (Khoa 30/11: không có trường khối lượng động cơ).

### (c) Chấm thống nhất
- Agent chính (`config-prompt.md`) chấm cả cấu hình NCC nó chọn LẪN 5 cấu hình ghép có sẵn, cùng một lượt, cùng luật trích dẫn.
- Sửa prompt: chọn cấu hình theo mức đúng HSMT, không bắt buộc model NCC sẵn có; KHÔNG được sửa bộ phận của cấu hình `composed`
  (chỉ chấm).
- Bản sao BĐK / BĐK thấp nhất / đầu phát hãng thay trong `check` (phụ thuộc lựa chọn của agent nên không dựng trước được):
  - `twinCopy` / `makerAltFix` đánh dấu mục chúng mở (`openedByCode`);
  - sau `check` của lượt Gợi ý gọi `checkNewConfigs` (agent nhỏ, `check-prompt.md`), chỉ giao các mục đó, `mergeChecked` ghép lại;
  - agent nhỏ lỗi → giữ "chưa rõ" + nhãn "chưa chấm" như nay, không xấu hơn.
- Lũy đẳng: `check` lần sau giữ check đã chấm khi bộ phận + dòng / tờ không đổi (khoá model + `src.line` / `src.n`).
- `scoreOf`: mục còn `openedByCode` (chưa chấm) không vào bộ số; thẻ ghi "N mục chưa chấm".

### (d) Xếp hạng 8 cấu hình và ưu tiên model NCC sẵn có (câu 1)
- `check` không còn cắt 8 trước `rankConfigs`: gộp cấu hình agent + ghép + bản sao, rồi `rankConfigs` xếp theo `scoreOf`, áp trần
  hãng / động cơ (câu 6), giữ 8.
- Cặp (bản sao ↔ gốc) vẫn đứng liền và tính một chỗ trần.
- Ưu tiên "nếu có thì tốt", ba cách:
  - (a) phá hoà: cùng `scoreOf` thì NCC trọn bộ trước. Thêm khoá ngay sau `scoreOf`, trước luật mô-đun / hãng TQ / hàng trúng;
  - (b) cộng điểm: tính "NCC trọn bộ" như bớt một "chưa rõ" — cấu hình ghép kém hơn đúng một mục chưa rõ sẽ đứng sau;
  - (c) chỉ chip "NCC chào trọn bộ", không đổi thứ tự.

  Đề xuất (a): đúng ý "đúng HSMT nhất" trước, NCC sẵn có chỉ thắng khi ngang.
- Tóm tắt kết quả ghi số cấu hình NCC trọn bộ / ghép, và câu "Không có model NCC nào đạt mọi yêu cầu bắt buộc" khi đúng như vậy.

### (e) Web
- Một danh sách 8 thẻ như hiện nay.
- Chip "NCC chào trọn bộ" (xanh) hoặc "Cấu hình ghép" (vàng) ở tiêu đề thẻ.
- Thẻ ghép: mỗi bộ phận ghi nguồn (NCC X chào / Tài liệu hãng, chip "NCC chưa chào" đã có), dòng "cần NCC xác nhận lắp ghép", RFQ.
- Dòng "Lệch HSMT: <mục không đạt>" trên mọi thẻ có không đạt; "N mục chưa chấm" khi còn.
- Kết quả cũ không có trường mới thì hiện như cũ.
- Phải làm mới (chưa có trên web): chip loại, dòng "Lệch HSMT", câu "không có model NCC nào đạt".

### (f) Chi phí
- Dựng ghép bằng code trong `prep`: vài giây (đã có `makerAltsOf`, `lowestCtlMd`; thêm một lượt duyệt động cơ bản chuẩn).
- Agent chính chấm thêm 5 cấu hình: lượt dài thêm tương ứng.
  - Chưa đo thời gian agent: cloud không chạy agent bot.
  - Cần đo trên máy Khoa 2–3 gói (`GENBID_LOCAL_SUPPLIERS=1`).
- Agent nhỏ sau `check`: chỉ khi có bản sao / đầu phát hãng thay (9 / 24 lượt ở 2.1), một lượt `checkNewConfigs`, chỉ mục mở.
- Top 30 (`candidates`) KHÔNG đổi. catalog.md thêm mục "Cấu hình ghép" (5 × 3 bộ phận).

## 4. Câu cần Khoa chốt (lựa chọn + đề xuất)
1. **Ưu tiên model NCC sẵn có**:
   - (a) cùng mức đúng HSMT thì NCC trọn bộ đứng trước + chip;
   - (b) cộng điểm, NCC trọn bộ được coi như bớt 1 "chưa rõ";
   - (c) chỉ chip.

   **Đề xuất (a).**
2. **Bằng chứng động cơ đủ công suất cho cấu hình ghép**:
   - (i) có dòng NCC dùng động cơ ở dải kVA của gói;
   - (ii) kWm prime tờ hãng × hiệu suất đầu phát (tờ ghi) ≥ kWe cần, "cần xác nhận tổn hao quạt".

   **Đề xuất (i)**; (ii) là quy đổi chưa có trong `conversions.js`.
3. **Cấu hình ghép thuộc ai**: **"chưa NCC nào chào trọn bộ" + tối đa 3 NCC có dòng cùng động cơ làm bên hỏi chào** (không gán NCC nào
   là "chào").
4. **Chấm thống nhất**:
   - ghép dựng ở prep cho agent chính chấm;
   - bản sao / đổi bộ phận → agent nhỏ chấm mục mở;
   - `scoreOf` bỏ mục "chưa chấm".

   **Đề xuất làm cả ba.** Phương án code tự chấm từ bản chuẩn: điều tra trước không đề xuất (luật mới, khó chấm đúng nhiên liệu / PF).
5. **Khối lượng / kích thước / độ ồn tổ máy ghép**: **"cần NCC xác nhận", không cộng từ bộ phận.**
6. **Trần hãng / động cơ**: **áp chung cho 8, ghép và NCC như nhau.** Hoặc: ghép không tính trần.
7. **Số cấu hình ghép dựng mỗi lượt**: **5.** Hoặc: 3 (rẻ hơn), 8 (đủ thay cả danh sách).

## 5. Thứ tự làm nếu Khoa duyệt (mỗi bước một PR nháp, đo top 30 + check-all trước / sau)
1. `scoreOf` bỏ mục "chưa chấm" + agent nhỏ chấm mục mở của bản sao / đầu phát hãng (sửa ngay ca IB2600601829).
2. Danh sách động cơ ghép + `prep` dựng 5 cấu hình ghép + `config-prompt.md` (chấm cấu hình `composed`, chọn theo mức đúng HSMT).
3. `check` / `rankConfigs` gộp một danh sách 8 + phá hoà NCC trọn bộ.
4. Web: chip loại, "Lệch HSMT", "chưa chấm", câu "không có model NCC nào đạt".
