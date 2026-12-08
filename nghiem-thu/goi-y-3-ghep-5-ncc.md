> THAY BẰNG `goi-y-8-cau-hinh.md` (Khoa 08/12 sửa yêu cầu: 8 cấu hình đúng nhất, NCC sẵn có hoặc ghép). Tệp này chỉ để tham khảo.

# Đặc tả: Gợi ý cấu hình = 3 cấu hình ghép đúng nhất + 5 cấu hình NCC gần đúng nhất (08/12/2026, CHƯA viết code)

**KẾT LUẬN**
- Hiện có 2 loại cấu hình do CODE sinh sau khi agent chấm: bản sao "BĐK NCC chào" (`ctlTwinOf`) và "BĐK thấp nhất đủ" (`ctlLowTwinOf`).
  Ngoài ra code còn thay / thêm ĐẦU PHÁT theo datasheet hãng vào cấu hình của agent (`makerAltFix`). Không loại nào được agent chấm lại.
  Mục code không tự chấm được thì để "chưa rõ" mãi, và `scoreOf` tính "chưa rõ" → hạng bị kéo xuống vì chưa chấm, không vì lệch HSMT.
- Đo (chạy lại `check` + `rankConfigs` của main 29451e8f trên 24 lượt Gợi ý đã lưu, 21 gói):
  - 7 bản sao BĐK có TB 44 mục "chưa rõ" (NCC chào 20). 20 mục tổ máy của 3 bản sao IB2600601829 là "chưa chấm trên dòng tổ máy".
  - **"Không có NCC phù hợp" theo định nghĩa đề xuất E** (không cấu hình nào mà cả 3 bộ phận do NCC chào và 0 "không đạt"): **10 / 24 lượt**.
  - Định nghĩa "0 không đạt VÀ 0 chưa rõ": 23 / 24 lượt (gần như luôn), dùng không được.
  - Top 30 (995 lượt / 837 gói bidhist): chỉ 2 lượt không có dòng, 8 lượt dưới 5 dòng không bị trừ điểm luật loại. Ứng viên gần như
    luôn đủ cho 5 cấu hình NCC; "không phù hợp" chỉ lộ ra ở bước chấm.
- Đề xuất thiết kế (chi tiết ở mục 3):
  - Ghép 3 cấu hình bằng CODE, trong `prep` (trước agent), từ bản chuẩn động cơ + định mức đầu phát + bộ BĐK thấp nhất đủ.
  - Đưa cả 3 cấu hình ghép vào `result.json` cho agent chính chấm cùng lượt (một thước, không mục nào "chưa rõ vì tạo sau").
  - Bản sao / đổi bộ phận sinh SAU agent thì qua agent nhỏ (`checkNewConfigs`) chấm mọi mục còn mở.
  - 5 cấu hình NCC xếp theo `scoreOf` như hiện nay: ít "không đạt" trước, rồi ít "chưa rõ".
  - Web chia 2 khối, mỗi thẻ NCC có dòng "Lệch HSMT: …".
  - Chi phí: không thêm agent cho phần ghép. Agent nhỏ chỉ chạy khi có bản sao (~1 / 3 lượt mới). Top 30 không đổi (không đụng `candidates`).

**CÂU CẦN KHOA CHỐT** (đề xuất in đậm; chi tiết mục 4)
1. Định nghĩa "không có NCC phù hợp" → **E: không cấu hình nào cả 3 bộ phận do NCC chào mà 0 "không đạt" (chưa rõ cho qua)**.
2. Khi CÓ NCC phù hợp → **giữ như hiện nay (tối đa 8, xếp chung), thêm 1 cấu hình ghép tốt nhất nếu còn chỗ**.
3. Công suất động cơ ↔ đầu phát → **chỉ nhận động cơ có ≥ 1 dòng NCC dùng nó ở dải kVA của gói; không thì không ghép (không tính từ kWm × hiệu suất)**.
4. Cấu hình ghép "thuộc ai" → **"Cấu hình ghép, chưa NCC nào chào trọn bộ"; ghi tối đa 3 NCC có dòng cùng động cơ làm bên hỏi chào, RFQ hỏi đủ 3 bộ phận + lắp ghép**.
5. Cách chấm thống nhất → **ghép dựng ở prep cho agent chính chấm; bản sao / đổi bộ phận sau check → agent nhỏ chấm mục mở**.
6. Cấu hình NCC có bộ phận "theo datasheet hãng" (đầu phát / BĐK NCC chưa chào) xếp nhóm nào → **nhóm ghép**.
7. Khối lượng / kích thước / độ ồn tổ máy của cấu hình ghép → **không tính, ghi "cần NCC xác nhận"** (không có trường khối lượng động cơ, Khoa 30/11).
8. Trần hãng cho 3 ghép → **3 động cơ khác nhau, tối đa 2 cùng hãng; trần hãng hiện hành chỉ áp cho 5 NCC**.

Số liệu đo: `goi-y-8-cau-hinh.tsv` (mỗi cấu hình một dòng). Script đo ngoài git (scratchpad phiên), mô tả ở mục 2.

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

Gói "không có NCC phù hợp" theo từng định nghĩa ứng viên (24 lượt):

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
  HSMT khi CHẤM, không do thiếu ứng viên. Định nghĩa phải đặt ở bước chấm (E), không ở `candidates`.

## 3. Đề xuất thiết kế

### (a) "Phù hợp" và "không có NCC nào phù hợp"
- **Cấu hình NCC**: động cơ, đầu phát, BĐK đều do NCC của cấu hình chào. Cụ thể:
  - không bộ phận nào `fromMaker` / `src.kind: "maker"` / `byCode` thay;
  - bản sao "BĐK NCC chào" tính là cấu hình NCC, vì BĐK do NCC chào.
- **Phù hợp**: sau khi chấm thống nhất (c), 0 "không đạt" ở mọi mục mức bắt buộc (động cơ, đầu phát, tổ máy, BĐK). "Chưa rõ" / "cần
  xác nhận" cho qua: đo 2.1 cho thấy gần như mọi cấu hình còn "chưa rõ", lấy ngưỡng "chưa rõ" thì luôn rơi vào chế độ ghép.
- **Không có NCC phù hợp** (định nghĩa E): không cấu hình NCC nào phù hợp (kể cả không có cấu hình nào). Đo: 10 / 24 lượt.
- Điều kiện chỉ quyết được SAU khi agent chấm. Vì vậy 3 cấu hình ghép phải được dựng và chấm ở MỌI lượt (b, c). `rankConfigs` mới quyết
  hiện 3 + 5 hay hiện như cũ (câu 2).

### (b) Ghép 3 cấu hình đúng nhất (code, trong `prep`, chỉ số có nguồn)
Nguồn: bản chuẩn `spec_std` (động cơ: kWm theo mức + tốc độ, xi lanh, dung tích, tỉ số nén, nạp khí, nhiên liệu…), định mức đầu phát
`ratings` / `makerAlts`, chức năng BĐK (bản chuẩn BĐK + `lowestCtlMd`).

1. **Động cơ** (danh sách ghép, tách khỏi 30 dòng `candidates` để top 30 không đổi):
   - Động cơ có trong bản chuẩn và qua MỌI luật loại đã chốt của `candidates`: xi lanh / dung tích / tỉ số nén theo số đông,
     tần số, nhiên liệu, xuất xứ / nơi sản xuất, đặc thù hãng, ESP "^".
   - Dùng lại hàm của `candidates` / `web/spec-std.js`, không viết luật thứ hai.
   - **Ràng buộc công suất** (câu 3): có ≥ 1 dòng NCC dùng động cơ đó ở dải 100–140 % kVA của gói, đúng tần số (`rowPower`). Đây là
     bằng chứng động cơ đủ sức cho cỡ máy này.
   - Không tính kWm × hiệu suất: tổn hao quạt / phụ tải không có nguồn.
   - Xếp động cơ theo số mục động cơ HSMT mà bản chuẩn ghi số đạt (nhiều trước), rồi số "chưa rõ" ít trước, rồi băm (như `rowOrder`).
2. **Đầu phát** cho từng động cơ, theo thứ tự ưu tiên:
   - (i) đầu phát dòng NCC của động cơ đó chào, nếu tờ hãng cho thấy đạt kVA continuous cấp H / 40 °C ở điện áp + tần số HSMT;
   - (ii) không có thì `makerAlts` (đã có: kVA, Hz, điện áp, cấp H, kích từ, ngắn mạch, suy giảm, xuất xứ).

   Điều kiện ghép:
   - tần số đầu phát = tần số HSMT;
   - tốc độ định mức của tờ đầu phát = tốc độ động cơ ở tần số đó (1500 / 1800 v/p, tờ ghi);
   - 3 pha / 1 pha theo HSMT;
   - không có số → không ghép (không giả định 4 cực).

   Lắp ghép cơ khí (SAE, khớp nối) không có dữ liệu → luôn "cần NCC xác nhận lắp ghép" (câu `makerAltFix` đã có).
3. **BĐK**: bộ thấp nhất đủ (`lowestCtlMd`: đủ chức năng truyền thông + đúng loại AMF / sync + mô-đun tốt nhất). Ưu tiên bộ do một NCC
   có dòng cùng động cơ chào, rồi theo tài liệu hãng. Hãng BĐK nêu đích danh / đặc thù → theo luật hiện hành.
4. **Chọn 3**: ghép mỗi động cơ một cấu hình, lấy 3 cấu hình tốt nhất theo `scoreOf` SAU khi agent chấm. Giới hạn 3 động cơ khác nhau,
   ≤ 2 cùng hãng (câu 8).
   - `prep` đưa 5 ứng viên ghép (dư 2 phòng agent chấm ra "không đạt") vào `result.json` dạng `configs` có sẵn bộ phận, `checks` rỗng,
     cờ `composed: true`.
   - Agent chấm 5 cấu hình này như cấu hình của mình; code giữ 3.
5. **Thuộc ai** (câu 4): "Cấu hình ghép — chưa NCC nào chào trọn bộ".
   - `suppliers` = tối đa 3 NCC có dòng cùng động cơ trong nhóm xuất xứ của lượt (NCC chào cả đầu phát / BĐK đó đứng trước), `why` ghi
     từng bộ phận ai chào / theo tài liệu hãng.
   - RFQ hỏi: chào được trọn bộ, lắp ghép, CO, khối lượng / kích thước.
6. Khối lượng, kích thước, độ ồn, bồn dầu của tổ máy ghép: không có nguồn của cả tổ máy → check "cần NCC xác nhận" (mức confirm, không
   phạt), không cộng khối lượng bộ phận (câu 7).

### (c) Chấm điểm thống nhất
- **Nguyên tắc**: mọi cấu hình hiện trên web phải có check cho MỌI yêu cầu, do agent (chính hoặc nhỏ) chấm trên đúng bộ phận và đúng
  dòng / tờ của nó, rồi `check` kiểm như nhau. Không còn "chưa rõ" vì tạo sau.
- Ghép: dựng ở `prep` → agent chính chấm cùng lượt (b4).
- Bản sao BĐK / BĐK thấp nhất / đầu phát hãng thay trong `check` (phụ thuộc lựa chọn của agent nên không dựng trước được):
  - sau `check` của lượt Gợi ý, gọi `checkNewConfigs` (agent nhỏ, `check-prompt.md`), chỉ giao các mục đang "chưa rõ" do code mở
    (đánh dấu `openedByCode` trong `twinCopy` / `makerAltFix`);
  - `mergeChecked` ghép lại; lũy đẳng: `check` lần sau giữ check đã chấm khi bộ phận + dòng không đổi (khoá: model + `src.line`).
  - Agent nhỏ lỗi → giữ "chưa rõ" như nay, không xấu hơn.
- Sửa `scoreOf`: mục "chưa rõ" còn dấu `openedByCode` (chưa chấm) không vào bộ số. Hoặc đơn giản hơn: không hiện cấu hình đó tới khi
  chấm xong. Đề xuất: không tính, và ghi "chưa chấm" trên thẻ.
- `rankConfigs` xếp HAI danh sách riêng:
  - ghép (≤ 3) theo `scoreOf`;
  - NCC (≤ 5) theo `scoreOf` + trần hãng hiện hành.

  Khi có NCC phù hợp (câu 2): như hiện nay, cộng 1 ghép tốt nhất nếu còn chỗ của 8.

### (d) 5 cấu hình NCC gần đúng nhất
- Từ cấu hình NCC (a): agent chính phải viết ≥ 5 cấu hình NCC khi có đủ ứng viên. Sửa `config-prompt.md`: "5 cấu hình mà cả 3 bộ phận
  NCC chào", tách khỏi 3 ghép.
- "Gần đúng" = thứ tự `scoreOf` hiện hành:
  1. ít "không đạt" ở động cơ + BĐK;
  2. ít "không đạt" ở đầu phát + tổ máy;
  3. có NCC;
  4. ít "chưa rõ".

  Không đặt trọng số mới. Trần hãng / động cơ như hiện nay.
- Mỗi thẻ có dòng "Lệch HSMT: <các mục không đạt>" (tên mục + chào gì), để Khoa thấy gần đúng ở chỗ nào.

### (e) Web
- Đầu kết quả khi không có NCC phù hợp: khung cảnh báo "Không có cấu hình nào do NCC chào trọn bộ mà đạt mọi yêu cầu bắt buộc".
- Khối 1 "3 cấu hình ghép đúng nhất (theo datasheet, chưa NCC nào chào trọn bộ)":
  - chip "Cấu hình ghép";
  - mỗi bộ phận ghi nguồn (NCC X chào / Tài liệu hãng);
  - dòng "cần NCC xác nhận lắp ghép".
- Khối 2 "5 cấu hình NCC chào gần đúng nhất": thẻ như hiện nay + dòng "Lệch HSMT".
- Khi có NCC phù hợp: một danh sách như hiện nay; cấu hình ghép (nếu có) mang chip "Cấu hình ghép".
- Kết quả cũ không có trường mới thì hiện như cũ. Phải làm mới: trường `composed` / `group`, khung cảnh báo, chip, dòng "Lệch HSMT"
  (chưa có trên web).

### (f) Chi phí
- Ghép (b) chạy bằng code trong `prep`: vài giây (đã có `makerAltsOf`, `lowestCtlMd`; thêm lượt duyệt động cơ bản chuẩn).
- Agent chính chấm thêm tối đa 5 cấu hình ghép: lượt dài thêm tương ứng (chưa đo thời gian agent, cloud không chạy được agent bot).
  Cần đo trên máy Khoa bằng 2–3 gói (`GENBID_LOCAL_SUPPLIERS=1`).
- Agent nhỏ sau `check`: chỉ khi có bản sao / đầu phát hãng thay; đo 2.1 là 9 / 24 lượt có bản sao hoặc bộ phận hãng. Một lượt
  `checkNewConfigs` mỗi lần, chỉ mục mở.
- Top 30 (`candidates`) KHÔNG đổi: danh sách động cơ ghép là đường riêng, đọc lại luật loại. catalog.md thêm mục "Cấu hình ghép"
  (~5 dòng × 3 bộ phận).

## 4. Câu cần Khoa chốt (lựa chọn + đề xuất)
1. **Định nghĩa "không có NCC phù hợp"**:
   - (E) 0 "không đạt" ở cấu hình NCC trọn bộ, chưa rõ cho qua → 10 / 24 lượt;
   - (B) tính cả cấu hình có bộ phận hãng → 6 / 24;
   - (F) thêm 0 "chưa rõ" → 23 / 24.

   **Đề xuất E.**
2. **Khi có NCC phù hợp**:
   - (i) như hiện nay;
   - (ii) như hiện nay + 1 ghép tốt nhất nếu còn chỗ;
   - (iii) luôn 3 + 5.

   **Đề xuất (ii).**
3. **Bằng chứng động cơ đủ công suất cho cấu hình ghép**:
   - (i) có dòng NCC dùng động cơ ở dải kVA của gói;
   - (ii) kWm prime tờ hãng × hiệu suất đầu phát (tờ ghi) ≥ kWe cần, ghi "cần xác nhận tổn hao quạt".

   **Đề xuất (i)**; (ii) là quy đổi chưa có trong `conversions.js`.
4. **Cấu hình ghép thuộc ai**: **"chưa NCC nào chào trọn bộ" + tối đa 3 NCC có dòng cùng động cơ làm bên hỏi chào** (không gán NCC nào
   là "chào").
5. **Chấm thống nhất**:
   - ghép dựng ở prep cho agent chính;
   - bản sao / đổi bộ phận sau check → agent nhỏ chấm mục mở;
   - `scoreOf` không tính mục "chưa chấm".

   **Đề xuất làm cả ba.** Phương án khác: code tự chấm từ bản chuẩn — điều tra trước đã không đề xuất (luật mới, khó chấm đúng nhiên
   liệu / PF).
6. **Cấu hình NCC có bộ phận "theo datasheet hãng"** (đầu phát / BĐK NCC chưa chào): tính là **cấu hình ghép** (đề xuất) hay cấu hình NCC?
7. **Khối lượng / kích thước / độ ồn tổ máy ghép**: **"cần NCC xác nhận", không cộng từ bộ phận** (không có trường khối lượng động cơ).
8. **Trần cho 3 ghép**: **3 động cơ khác nhau, ≤ 2 cùng hãng**; trần hãng hiện hành (Perkins / Cummins… 1, Baudouin 3) chỉ áp 5 NCC.

## 5. Thứ tự làm nếu Khoa duyệt (mỗi bước một PR nháp, đo top 30 + check-all trước / sau)
1. `scoreOf` không tính mục "chưa chấm" + agent nhỏ chấm mục mở của bản sao / đầu phát hãng (sửa được ngay ca IB2600601829).
2. Danh sách động cơ ghép + `prep` dựng ≤ 5 cấu hình ghép vào `result.json` + `config-prompt.md` (5 NCC + chấm cấu hình ghép).
3. `rankConfigs` hai danh sách + định nghĩa E + `result.noFit`.
4. Web: khung cảnh báo, hai khối, chip, dòng "Lệch HSMT".
