# doc-nen-xuat-xu — đọc tỉ số nén đủ / đúng, số làm tròn vắt ngưỡng, nhóm xuất xứ G7/ASIA (13/12/2026)

**Kết luận:** xong PR nháp **#1639** (nhánh `claude/doc-nen-xuat-xu`, base `claude/ti-so-nen-goi-y` = #1627 `0a980e32` vì #1627 chưa vào main;
**SHA cuối `d282fffdb405e0cd48826e0e73ee92ed6b5453d5`**). Không đụng `rankConfigsOf` (#1634). Chưa gộp main (chờ #1627 vào main).
1. **Đọc sót:** 40 / 40 gói bảng B đọc đúng số và dấu (khớp từng gói với soát; IB2300147913 soát ghi thừa "6.2" = tốc độ piston 6,2 m/giây,
   mã đọc đúng 17,2). 12 gói không có số vẫn trống. Nguyên nhân sửa: dấu chấm hết câu sau số, dòng nhãn liệt kê (đọc mọi lần nhãn), thêm hai
   dạng soát không nêu: nhãn "tỷ lệ nén" (3 gói) và chữ "lớn hơn hoặc bằng" / "không nhỏ hơn" (2 gói, trước sẽ thành số trơ).
2. **Tham khảo oan:** 13 dòng / 11 gói hết "ref" (11 dòng soát nêu + IB2200062073, IB2300190927: "hoặc tương đương" của thương hiệu /
   xuất xứ cùng dòng). Còn "ref" đúng: IB2200070865 ("thông số tham khảo"), IB2500432527 ("Tương đương 14.6:1"), IB2400258097 / 258597.
   Trên 318 gói: 51 gói đổi, 267 y nguyên; không dòng nào ra hai số.
3. **Số nguyên vắt ngưỡng:** `comprFit` trả chưa rõ khi số NGUỒN VIẾT ít chữ số lẻ hơn ngưỡng và ngưỡng nằm trong khoảng làm tròn ("17" với
   ≥ 17,3; "19" với ≤ 18,5). "17.0:1" (nguồn viết một chữ số lẻ) vẫn không thoả. Theo fact: 78 số nguồn / 48 cặp (lượt, động cơ) / 9 lượt đổi
   từ không thoả sang chưa rõ; 39 động cơ đổi phán. Phần coi là đạt và số trơ giữ luật 20/11.
4. **Xuất xứ:** `reqGroupOf` (chung cho `madeChecks`, đầu phát / BĐK ghép theo tờ hãng): G7 / G20 (+ EU) + vùng / nước liệt kê cùng vế
   (ASIA, ASEAN, BRICS, Việt Nam, Hàn Quốc, Ấn Độ, Nga…), "hoặc tương đương" → nơi ngoài nhóm **cần xác nhận**, không còn không đạt.
   IB2600594596 cỡ 400 KOHLER SDMO D440 (P158LE làm tại TQ): Xuất xứ động cơ không đạt → **đạt**. Quét 1.121 gói có chữ xuất xứ:
   608 dòng G7/G20 + chữ xuất xứ, **229 dòng / 124 gói đổi**, đều theo chiều mở (không dòng nào đổi nhóm G7/G20/EU, không ca nào chặt
   hơn); phán từng dòng: 223 đúng, 6 đúng nhưng không tác dụng (câu "tham khảo"). `originOfHsmt` / `partOriginOfHsmt`: 0 lượt đổi.

**Số đo:** test suppliers 3.056 + test mới qua / 0 lỗi (2 bỏ qua có sẵn), `web/test` 322/322, `verify.mjs` 0 lỗi, CI xanh trên `8ecca00f`
(đang chạy trên `d282fffd`). Top 30 (do-gop tuần tự, 1.129 lượt, cùng bidhist 09:53Z, RAM đỉnh 2,6 / 4,0 GB): **44 lượt đổi** — 37 lượt
do yêu cầu mới đọc (404 dòng sang danh sách loại −600, 396 dòng lấp chỗ), 7 lượt do mục 3 (36 dòng hết bị loại). Mọi dòng có lý do
(Phần C); đối chiếu fact: 254 / 255 dòng bị loại có mọi số ngoài yêu cầu, 1 (NTA855GA, IB2400298819 "17,1:1") chỉ có số bản chuẩn
kanpor-fuan 15; 21 động cơ hết bị loại (19 chưa rõ theo fact; 2 theo bản chuẩn có "17:1" kanpor-fuan với ≤ 16,5). Configmatch 22 lượt /
93 cấu hình: **1 check đổi** (KOHLER D440 xuất xứ → đạt); số cấu hình có not_met bắt buộc 42 → 42 (KOHLER còn NO_CONTROLLER do lượt đo
không có trang internet đã lưu, như bo-khong-dat dòng 25).

**Câu cần Khoa quyết (đề xuất):**
1. 187 số nguồn / 19 lượt / 67 bộ (ngưỡng, động cơ, số) đang được coi ĐẠT dù số thấp hơn ngưỡng nhờ luật làm tròn 20/11 (≥ 14 với 13,9:
   80; ≥ 17,1 với 17 / 17.0: 61; ≥ 15 với 14,9: 16; ≥ 16,1 với 16: 19; ≥ 16 với 15,9: 6; ≥ 17 với 16,9: 4; ≤ 18 với 18,1: 1; Phần D).
   **Đề xuất: giữ** (brief: giữ luật 20/11), chỉ xem lại nếu Khoa muốn đọc nghĩa đen.
2. "G7 hoặc tương đương" với động cơ / đầu phát ngoài nhóm: nay "cần xác nhận" (CO). **Đề xuất: giữ**; nếu Khoa muốn coi là đạt thì đổi 1 dòng.
3. Bản chuẩn gộp "17" và "17.0" làm một mục nên bước ứng viên đọc theo số (nghiêng về giữ dòng); bước chấm đọc đúng chữ nguồn. **Đề xuất: giữ.**

Sau merge: đăng lại bản chuẩn (đổi `web/spec-std.js`). Tệp chi tiết: `nghiem-thu/doc-nen-xuat-xu.tsv` (A: 318 gói tỉ số nén, B: 229 dòng
xuất xứ, C: top 30, D: mục 3, E: configmatch). Chữ HSMT trong TSV cắt ≤ 200 ký tự.

---

## Chi tiết

### Mã đổi (PR #1639, 2 commit: `8ecca00f`, `d282fffd`)
- `suppliers/config-bot.mjs`
  - `comprLines`: mọi lần nhãn trong dòng, mỗi lần tới nhãn kế; dòng sau chỉ cho lần nhãn cuối; một mục / (số, dạng) / dòng. `COMPR_LABEL`
    thêm "tỷ lệ nén". `FIG_END` = không chữ số, không phần lẻ (`(?!\d|[.,]\d)`) thay `(?![\d.,])`. `COMPR_MIN` / `COMPR_MAX` thêm chữ; "lớn
    hơn" / "nhỏ hơn" trơn là chặt. "ref": `COMPR_SOFT` trong vế của số, "tham khảo" trước nhãn, `COMPR_SOFT_LINE` ("thông số … tham khảo"),
    dòng kề chỉ là ghi chú (`COMPR_SOFT_ONLY`, ≤ 40 ký tự).
  - `comprDecs` (số chữ số lẻ nguồn viết) → `comprChecks` và đường fact của `candidates` truyền `ds` cho `STD.comprVerdictOf`.
  - `reqGroupOf` / `reqGroupHas` (hằng `ASIA_C`, `ASEAN_C`, `REQ_ALSO`, `REQ_OPEN`, `REQ_NOT_BEFORE`); `madeChecks` (đạt / cần xác nhận /
    không đạt theo nhóm mở rộng), `rowPlacesOff`, `makerAltChecks`, `needOriginOf` (altNeedOf / ctlNeedOf), `ctlMakeOk`, `altFillMakeOk`,
    `makerAlts`, `needText`.
- `web/spec-std.js`: `comprFit(x, req, d)`, `comprVerdictOf(xs, req, ds)`.
- `suppliers/reqcodes.mjs`: "tỷ lệ nén" là mã `compression` (không để code thêm yêu cầu thứ hai).
- `suppliers/doc-nen-xuat-xu.test.mjs` (10 test, dòng HSMT thật kèm số gói), `suppliers/CLAUDE.md` (luật + bẫy).

### Mục 1–2: 52 gói bảng B (Phần A, cột "soát B")
40 gói "mã bỏ sót" nay ra đúng dạng + số của soát (min / min! / max / max! / exact / ref). 12 gói "đúng khi không chấm" vẫn 0 dòng.
Gói nhiều cỡ: yêu cầu gắn đúng cỡ như cách cũ (IB2500249901 hai cỡ cùng ≥ 14; IB2500531255 / 533266 / 2600477305: cỡ không có dòng
riêng thì không yêu cầu). Ngoài 52 gói, 11 gói đổi do mục 2 (IB2300046353 / 2300102941: lượt thứ hai nay cũng có ≥ 18,9 / ≥ 18; IB2400602840
160 / 800 kVA nay là số trơ 16,7 / 15 — chú thích "Chỉ mang tính tham khảo theo Ghi chú" ở dòng trên là của kích thước, trọng lượng).

### Mục 3 (Phần D)
- Mới chưa rõ (9 lượt): IB2200092179 / 2200104478 ≥ 17,3 ("17:1"); IB2300163844 > 17,2 ("17:1"); IB2300236743 ≤ 18,5 ("19:1");
  IB2300288169 > 16,3 và IB2400026437 ≥ 16,3 ("16:1"); IB2300364915 ≤ 14,6 ("15:1", gói mới đọc); IB2400238834 ≤ 16,5 ("17:1");
  IB2400448320 ≥ 18,2 ("18:1"). Số ghi "17.0" / "18.0" / "19.0" không vào đây (IB2500386455 ≥ 18,2 chỉ có "18.0:1" → vẫn không thoả ở
  bước chấm; bước ứng viên đọc bản chuẩn nên vẫn giữ dòng).
- So với soát (26 hàng / 6 lượt): tập lượt / động cơ của tôi là MỌI động cơ ứng viên (R.all) của 219 lượt có ≥ / ≤ / khoảng sau khi đọc
  đủ, không chỉ 1.669 cặp not_met của tác giả, nên số lớn hơn.

### Mục 4 (Phần B) — các dạng gặp
"G7 / EU (hoặc tương đương)" 71 dòng, "G7 / Việt Nam" 39, "G7 (hoặc tương đương)" 32, "G7 / EU / Việt Nam" 28, "G7 / ASIA" 13, "G7 / EU / ASIA
(hoặc tương đương)" 8, ASEAN 11, G20 (hoặc tương đương) 5, nước gọi tên (Hàn Quốc, Ấn Độ, Nga, Singapore, Úc…) 14. "G20 (trừ Trung Quốc)"
không mở. Ghi chú: IB2600581977 có ô "xuất xứ: G7/Châu Á/ hoặc tương" (OCR cắt "đương") → nhận Châu Á, không nhận "tương đương" (chặt hơn).
Dòng "khuyến nghị / khuyến cáo" (IB2400073761, 2400349473, 2500025236, 2500079613, 2600300483) và "tham khảo" (IB2300018261, 2600046158):
chỉ tác dụng nếu agent lấy làm yêu cầu.

### Top 30 (Phần C)
37 lượt có yêu cầu mới (∅ → có, hoặc ref → ≥ / số trơ) + 7 lượt yêu cầu không đổi (IB2200092179, IB2300236743, IB2300288169, IB2400026437,
IB2400238834, IB2400448320, IB2500386455: dòng có số nguyên / bản chuẩn vắt ngưỡng quay lại). Điểm mọi dòng còn trong danh sách KHÔNG đổi;
dòng "rời" là sang danh sách loại, dòng "vào" lấp chỗ; 6 dòng ở lượt có yêu cầu mới rời top 30 dù điểm không đổi (dòng khác vào chỗ theo
luật chia chỗ theo model). Lượt mất nhiều nhất xem Phần C (lọc cột lượt).

### Cách đo
Script tạm ở scratchpad (không commit): probe-compr / diff-compr (318 gói), scan-origin + judge (1.121 gói + 22 HSMT configmatch tải qua
`/api/requests`, chỉ đọc), do-gop gốc `0a980e32` rồi sửa `d282fffd` (tuần tự), top-diff2 + verify-left (đối chiếu fact / bản chuẩn từng dòng
bị loại), pairs (mục 3), recheck (check + rankConfigs của 22 lượt configmatch, `readWeb` rỗng, không AI). Không có Sync-DieuPhoi.ps1 ở
cloud: commit / push nhánh `dieu-phoi` bằng git.
