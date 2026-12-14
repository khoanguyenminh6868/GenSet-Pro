# ghep-dau-phat — ghép đầu phát khi agent để trống + nhãn "Cấu hình ghép" / "Thiếu đầu phát" (14/12/2026)

**Kết luận:** xong PR nháp #1690 (nhánh `fix/ghep-dau-phat-bo-trong`, đầu nhánh `8f62d5e0`). Vì sao IB2600626251 #6 / #7 "ghép mà thiếu
đầu phát": (a) agent để trống `alternator` dù catalog.md + `alt-fill.json` có 3 ứng viên và cả hai dòng nằm trong `targets`
(#6 = dòng #28, #7 = dòng #8 của 30 dòng) — không phải do prep bỏ sót; (b) web xếp "ghép" chỉ vì BĐK theo tài liệu hãng (#7) /
BĐK `used` (#6), còn ghi chú đếm `used` là "thiếu" → ghi chú 5 ghép / 3 thiếu, chip 7 "Cấu hình ghép".

**Sửa:** (1) `check` tự đặt ứng viên ĐẦU TIÊN của `alt-fill.json` đạt kVA của chính cấu hình + mọi yêu cầu đầu phát khi chấm thử;
không ai đạt → giữ trống + gap nêu lý do. (2) `cfgKindOf` (bot) = `cfgKind` (web): thẻ thiếu bộ phận chỉ "Thiếu …".

**Số đo** (chạy lại `check` + `rankConfigs` trên kết quả Gợi ý đã lưu, `alt-fill.json` dựng lại bằng prep của main; không AI, API chỉ đọc):
- Gói cờ bật (có ghi chú "Danh sách N cấu hình"): 2 / 22 configmatch — IB2600603983 (0 cấu hình thiếu đầu phát) và IB2600626251 (2).
- Trước thiếu đầu phát: **2**. Nay ghép: **1** (#7 4TNV98 + TAL 042 E). Vẫn trống: **1** (#6 DP024CAP: 3 ứng viên 40 kVA < 43 kVA prime).
- Thứ tự 8 cấu hình: **không đổi** ở cả hai gói (#7 bớt 3 "chưa rõ", vẫn sau #6). 603983: kết quả giống main từng byte (configs).
- Ghi chú 626251: "5 ghép, 3 thiếu" → "7 ghép, 1 thiếu"; chip: #6 "Thiếu đầu phát" (bỏ "Cấu hình ghép"), #7 "Cấu hình ghép".
- Lũy đẳng: chạy 3 lần liên tiếp y nhau; chạy lại kết quả đã ghép có / không có `alt-fill.json` y nguyên.
- Test: suppliers 3.341 qua / 0 đỏ / 2 skip; verify 0 lỗi; web/test xem mục Kiểm. CI: theo dõi PR #1690.

**Câu cần Khoa / điều phối quyết (kèm đề xuất):**
1. Dòng không ghi mức công suất (4TNV98 "Power (kVA) | 40", không prime / standby): code đòi đầu phát ≥ số kVA lớn nhất dòng ghi
   (40 kVA, cách đọc chặt nhất, không giả định mức) và chấp nhận TAL 042 E 39,5 kVA ở 380 V (dung sai 0,5 kVA của `altFit`, như luật ghép).
   Đề xuất: giữ. Nếu Khoa coi "40 kVA không ghi mức" là không đủ căn cứ → đổi `rowKvaNeed` chỉ nhận prime, #7 sẽ để trống.
2. Dòng chỉ ghi kW (không kVA): không ghép (phải giả định cosφ 0,8). Đề xuất: giữ.
3. Dòng ngoài 30 dòng: `alt-fill.json` chỉ có khi ÍT NHẤT một dòng top thiếu đầu phát; lượt mà top đủ đầu phát thì dòng ngoài top agent chọn
   không có danh sách → không ghép. Không phải lý do của 626251 nên chưa sửa (theo brief). Đề xuất: PR riêng nếu cần.
4. suppliers/CLAUDE.md từng ghi "đừng thêm lại đường code điền bộ phận sau check" (soát #1409 L1). PR này là ngoại lệ có giới hạn: chỉ ứng
   viên của `alt-fill.json` (đã vào đầu vào agent), chấm thử ngay trong lượt check. Đã ghi ngoại lệ vào CLAUDE.md.

---

## Chi tiết

### Thay đổi mã (PR #1690)
- `suppliers/config-bot.mjs`:
  - `rowKvaNeed(u)`: prime kVA của dòng; không prime → kVA lớn nhất dòng ghi; không kVA → null.
  - `altAuto(c, list, …)`: với từng ứng viên theo thứ tự `alt-fill.json`: `altFit` với mức = max(HSMT, `rowKvaNeed`); đồng bộ thương hiệu có
    đầu phát → cùng họ động cơ (`familyOf`, như `makerAlts`); bản sao cấu hình với check đầu phát agent thay bằng check "chưa rõ" (`altAuto: true`)
    rồi `altTry` (trong `check`: altDocChecks, vregChecks, altAttrChecks, makerSheetChecks, makerAltChecks, altModelChecks) — có "không đạt"
    ở đầu phát thì thử ứng viên kế. Đặt: nhãn, `altFill` + `byCode`, `kva`, `checksWas`, gap hỏi NCC (qua `altFillPut`); đầu phát NCC chào có
    thêm check công suất `rule: "dau-phat-ghep"` từ tờ hãng (đầu phát tờ hãng dùng `makerAltChecks` như cũ).
  - `altAutoUndo`: chạy lại có danh sách → trả check agent đúng chỗ, gỡ, chọn lại. Không danh sách → giữ (như `altFillPut`).
  - `makerAltFix`: gọi `altAuto` khi dòng không ghi đầu phát (cả tờ một model không `u.line`: `sheetUseOf` theo `u.lines.rows` — ca #7),
    `alternator` trống (cả khi agent đặt đầu phát tờ hãng ngoài danh sách, bị trả về). Agent chọn ứng viên trong danh sách trên tờ một model nay
    cũng được giữ (trước chỉ dòng có `u.line`).
  - `cfgKindOf` + `wholeNotes` đếm bằng nó.
- `web/index.html` `cfgKind`: bản sao `cfgKindOf` (thiếu bộ phận → "lack", trừ internet).
- Test: `suppliers/ghep-dau-phat-bo-trong.test.mjs` (mới, dòng DP024CAP / 4TNV98 thật của NCC, yêu cầu HSMT tổng hợp), `cfg-kind-web.test.mjs`
  (so cả bốn loại trên mọi tổ hợp), `goi-y-pr3d.test.mjs` (ca đầu phát ngoài danh sách bị trả về nay được ghép OWN1 — đổi có chủ ý),
  `web/test/cfg-composed.spec.mjs` (ca thiếu bộ phận: chỉ "Thiếu …", dòng BĐK tài liệu hãng / `used` vẫn hiện).
- `suppliers/CLAUDE.md`, `web/CLAUDE.md`: luật mới + ngoại lệ.

### IB2600626251 — #6 / #7
- #6 DP024CAP (aosif n104, "| AD46 | 43/34 | 46/37 | DP024CAP | …", prime 43 kVA): TAL 042 E, LSA 42.3 S5, PI144J đều 40 kVA ở cột liên tục
  tại 380 / 400 V < 43 kVA → trống. Gap: "Đầu phát ghép: code thử 3 ứng viên của lượt, không ghép: … (công suất liên tục của dòng 43 kVA, HSMT 40 kVA)."
- #7 4TNV98 (elitech-power n10576, tờ EPS40YMA-3S, power `rated` 40 kVA): TAL 042 E (Leroy-Somer [1016], tờ hãng) đạt, chấm thử 0 "không đạt".
  Check đầu phát: trước 7 chưa rõ + 2 cần xác nhận; sau 4 đạt (công suất 39,5 kVA tờ hãng, AVR R120 / R180, ổn định điện áp ±1 / ±0,5 %,
  cấp cách điện H), 4 chưa rõ (hãng, kiểu, ổ đỡ, làm mát), 1 cần xác nhận (IP). Cả cấu hình: met 7 → 11, unclear 39 → 36.
- Ảnh màn Gợi ý trước / sau (Playwright, kết quả lưu ↔ kết quả chạy lại, web main ↔ nhánh): gửi kèm tin báo phiên (không commit ảnh).

### Cách đo / hạn chế
- Script tạm ở phiên (không commit): `prep` của main (đọc API: configreq, analysis, hsmt, supplier…; ghi thư mục tạm) để lấy `alt-fill.json`,
  `hsmt.txt`, `suppliers.json`, `ctl-std.json`; rồi `check(result_đã_lưu, { altFill, … })` + `rankConfigs`, code main và code nhánh, 3 lần.
- `composed` không truyền (giữ cấu hình ghép đã lưu); không có `web/` của lượt gốc. Prep hôm nay ≈ prep lúc chạy (626251 chạy 13:08 cùng ngày).
- 603983: bản chuẩn không dùng được lúc đo ("khác phiên bản mã web/catalog.js") → prep chạy đường cũ; kết quả không đổi so với main.
- Danh sách từng cấu hình: `ghep-dau-phat.tsv`.

---

## Báo cáo cũ cùng tên (PR #873, 17/11/2026), giữ nguyên văn

### Nghiệm thu: ghép đầu phát ghi kèm hãng ở `candidates`

PR: https://github.com/khoanguyenminh6868/GenSet-Pro/pull/873 (draft, nhánh `ghep-dau-phat`, worktree `wt-ghep-dau-phat`)

## Đã đổi
- `suppliers/config-bot.mjs`: hàm mới `altOf(alts, cell)` (xuất ra): tra `keyOf(ô)`, không thấy thì bóc tối đa 3 từ hãng đầu phát ở đầu ô (theo `CAT.ALT_BRANDS`) rồi tra lại. `candidates` dùng nó thay `alts.get(CAT.keyOf(u.other))`. Không đoán: hãng lạ hoặc mã không có trong danh mục → `null`. Không đụng `catalog.js`.
- `suppliers/alt-cell.test.mjs` (mới, 3 test, dòng thật của fdk-energy "Stamford S5L1D-C41").
- `suppliers/CLAUDE.md`: một dòng bẫy (khoá dòng của do-gop có trường đầu phát).

## Kiểm
- `node --test suppliers/`: 937 pass, 0 fail.
- `node suppliers/quality.mjs --check`: "không chỉ số nào xấu đi quá ngưỡng".

## Đo (ĐO, không ước tính)
1. Dòng ứng viên (47.239 dòng có `line`/`lines`) có ô đầu phát (`other`): 11.297. Ghép được với danh mục:
   - trước: 10.715 (94,8%); sau: 11.195 (99,1%); thêm 480 dòng.
   - Còn lại 102 dòng không ghép: ô rác ("55A", "24V × 80A", "Self-excited,4-pole…"), ô hai hãng ("Stamford UCI274H / Leroy-Somer TAL-A44-M"), FG Wilson (hãng không thuộc `ALT_BRANDS`), mã "MG-S73G / S7G". Không sửa (ngoài phạm vi, ghi bên dưới).
   - Tức là lỗi KHÔNG phải "hầu như không chạy": 95% ô vốn đã ghép; chỉ ô có chữ hãng (nhiều nhất fdk-energy, uleengen…) bị hụt.
2. Top 30 ứng viên của 1.093 gói lịch sử (`do-gop.mjs`, `GENBID_SPEC_NORM=1`, main `origin/main` 4f4144bd so nhánh), so bằng `cmp-ghep.mjs` (khoá dòng BỎ trường đầu phát; `cmp-gop` gốc báo 713 gói đổi nhưng một phần chỉ là khoá đổi):
   - giống hệt 379; chỉ đổi thứ tự 16; đổi tập hợp 698 gói; 1.892 dòng vào / 1.892 dòng ra (TB 2,7 dòng mỗi gói đổi); không gói lỗi.
   - Số dòng top 30 có đầu phát ghép được tăng 277 (tổng 1.093 gói).
   - `all` và `dropped` không đổi (không dòng nào bị loại thêm/bớt).
   - Cơ chế: dòng ghi "Stamford …" nay nhận điểm đầu phát như dòng ghi mã trơ (+40 có bản ghi, +3 mỗi khoản thông số, +80 nếu HSMT nêu đầu phát, và chấm nơi sản xuất đầu phát ở gói đòi nhóm).
3. Soi tay 5 gói đổi nhiều nhất (8 dòng đổi mỗi gói): IB2300000242, IB2300015591, IB2300192935, IB2300275764, IB2400164837. Cả 5 cùng một kiểu: dòng fdk-energy / uleengen / gb-power (ô "Stamford S5L1DH41", "UCDI274K", "S6L1DG41"…) vốn bị hụt điểm đầu phát nay lên đầu (ví dụ IB2300000242: fdk KTA38G2|S5L1DH41 và QSK23G2|S5L1DH41 từ ngoài top 30 lên hạng 0–1); dòng bị đẩy ra là dòng sanq-power / bobig / eastern-lion / rcg (cùng công suất, đầu phát HCI/BW/EL/TALA) ở cuối top. Công suất và động cơ đúng cỡ gói, không thấy dòng sai cỡ lọt vào. Chưa đối chiếu tay với nguồn gốc từng dòng.

## Mẫu đối chiếu nguồn
Ô thật trong `suppliers/cn/fdk-energy.json`: `| CD550EV1/H1 CONTACT | 550KVA/ 440KW | 500KVA/ 400KW | QSZ13-G3 | Cummins (China Dongfeng) | Stamford S5L1D-C41 | Click Here |`; `| CG688-H1 CONTACT | … | VTA28-G5 | Cummins (India) | Stamford S5L1D-F41 |` (đều ghép được sau sửa). Đối chiếu URL gốc của trang fdk-energy chưa làm (không đổi dữ liệu NCC).

## Rủi ro / quay lui
- Thứ hạng 698/1.093 gói đổi trong top 30 (hướng: dòng ghi hãng đầu phát ngang hàng dòng ghi mã trơ). Agent xếp hạng thấy tập ứng viên khác; không đổi `build()` hay dữ liệu.
- Quay lui: revert PR.

## Chưa kiểm
- Chưa chạy agent thật (không đo chất lượng xếp hạng cuối).
- Không sửa: ô hai hãng ("Stamford X / Leroy-Somer Y"), FG Wilson không có trong `ALT_BRANDS` (`catalog.js`, phiên khác đang sửa), ô nhiễu ("55A").

## Cần ghi nhớ
- Đề xuất việc nhỏ: thêm FG Wilson (và ô hai hãng) vào đọc đầu phát trong `catalog.js` khi tệp rảnh.
- Script đo: `genbid-test\cmp-ghep.mjs`, `genbid-test\ghep-dau-phat-count.mjs` (ngoài git).
