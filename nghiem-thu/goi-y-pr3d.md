# Gợi ý 8 cấu hình, PR 3d: đầu phát ghép cho dòng NCC không ghi đầu phát, agent chọn + chấm (cờ GENBID_COMPOSED tắt) — 09/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN:** PR nháp **#1430** (`claude/goi-y-pr3d`, đầu **de261491** (sửa soát #1430 L1 + chỗ dành tờ hãng, gộp main d7037514), từ `claude/goi-y-pr3c` đã gộp main), thay #1409 theo điều phối.
  Luật Khoa 09/12/2026 "chỉ cần bất cứ đầu phát nào đáp ứng yêu cầu hsmt thì ghép vào": làm ở prep, agent chọn + chấm.
- **Mã:** dòng ứng viên (30 dòng) không ghi đầu phát → catalog.md mục "Đầu phát ghép…" + `alt-fill.json` + `ALT_FILL_PROMPT` (chỉ khi có ứng viên).
  Bộ chọn = bộ của cấu hình ghép (`altPoolOf` tách từ `composeConfigs`, không đổi): đầu phát NCC khác chào có tờ hãng chứng minh (3 pha, Hz,
  kVA cột liên tục tại điện áp HSMT), kVA nhỏ trước; rồi `makerAlts`; lọc thêm hãng / xuất xứ HSMT đòi. Không cần nguồn cùng NCC.
  **Giới hạn: một danh sách chung cho cả lượt, tối đa 3 ứng viên** theo thứ tự đó; số bị bỏ ghi trong mục.
- **check:** đầu phát agent đặt khớp `alt-fill.json` → `alternator.label` "Đầu phát ghép, NCC chưa ghi trên dòng chào", **trường mới
  `alternator.altFill`** { kind, supplierId, n, line?, sheet } (thay `rowFill` của 3c), gap hỏi NCC, không "NCC trọn bộ". Bỏ đường
  điền-sau-check của 3c (soát #1409 L1); test ca L1 đỏ trên 3c, xanh trên 3d.
- **Cờ tắt = main từng byte (đo lại trên de261491 ↔ origin/main d7037514):** prep 25/25 lượt, 540/540 tệp; check + rankConfigs 24/24 (`result` + `problems` + `hints`).
  Cờ bật không `alt-fill.json`: check 24/24 = main; `result` 24/24 = 3c (3c chỉ thêm 17 dòng `problems` "để trống").
- **prep cờ bật (25 lượt):** 18 lượt có dòng không ghi đầu phát; 13 có ứng viên (38 ứng viên; sau chỗ dành tờ hãng: 13 ứng viên tờ hãng ở 12 / 13 lượt, trước đó 2 ở 1 lượt; 12 × 3, 1 × 2); 5 không: HSMT 1 pha ×2 (601829 cỡ 15 kVA,
  613475), không đọc được tần số ×3 (604739 ×2 "50 Hz/60 Hz", 612866).
- **17 cấu hình của báo cáo 3c:** 11 nhận ứng viên, 6 không (lý do trên); 4 / 11 có dòng chào không còn trong 30 dòng prep hôm nay.
  3c: 0 / 17 điền. 3d: 11 / 17 được đưa ứng viên; mô phỏng (agent giả đặt Đ1) 5 / 5 giữ đúng nhãn. **Agent chấm đạt: CHƯA ĐO.**
- **Chi phí:** đầu vào agent +4,8 – 7,5 nghìn ký tự / lượt có ứng viên (~2 %), +0,4 – 1,7 nghìn ở lượt không ứng viên; prep không đổi
  ngoài nhiễu (3c 49 – 84 s ↔ 3d 44 – 73 s). Thời gian lượt agent: chưa đo.
- **Test:** `goi-y-pr3d.test.mjs` 6 test, 5 đỏ trên main và trên 3c; `node --test suppliers/*.test.mjs` 2.526, 2.524 qua, 0 lỗi, 2 bỏ qua.
- **Q1 (điều phối / Khoa) — đo "agent chấm đạt":** cloud không chạy agent bot. Đề xuất (a): cờ bật, Gợi ý lại trên máy bot 6 gói có
  ứng viên (592684, 602880, 603983, 609805, 617747, 594596); hoặc (b) `claude -p` ở cloud 2–3 lượt (tốn token Opus).
- **Q2:** HSMT "50 Hz/60 Hz" (604739) → không ứng viên. Đề xuất giữ (an toàn); hoặc cho ứng viên 50 Hz khi gói không ràng buộc.
- Web (PR sau): `cfgKind` thêm `!c[p].altFill`; thẻ vẽ `alternator.label` cho đầu phát `altFill` (kể cả `src.kind: "catalog"`).

---

## 1. Cách đo
- **Dữ liệu:** configmatch 21 gói / 24 lượt tải qua proxy 09/12 ~03:30Z. prep chạy lại cho mọi cỡ `sizesFor` tìm hôm nay (25 lượt: 601829 nay
  tách hai cỡ). NCC: `cn/` của từng nhánh (`GENBID_LOCAL_SUPPLIERS=1`). `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0`.
  Chữ HSMT: hsmt.txt prep vừa ghi; meta (origin, basis, cap) theo prep.
- **prep:** main cờ tắt ↔ 3d cờ tắt, so mọi tệp mọi lượt (đường dẫn repo chuẩn hoá); 3c cờ bật ↔ 3d cờ bật.
- **check + rankConfigs:** trên kết quả configmatch đã lưu (cờ tắt / bật, main / 3c / 3d).
  Mô phỏng: cấu hình có đầu phát trống nhận Đ1 của `alt-fill.json` cùng lượt, chạy check với danh sách đó.
- Script ở phiên, không commit: `runprep.mjs`, `chk.mjs`, `cmpprep.mjs`, `report.mjs`.

## 2. Từng cấu hình (báo cáo 3c) — chi tiết ở `goi-y-pr3d.tsv` (khối đầu)
| Lượt | # | Động cơ | Ứng viên ghép (thứ tự) | Agent chấm | Lý do để trống |
|---|---|---|---|---|---|
| 592684-30 | 2 | 4B3.9-G12 | TAL-A42-C (sr-genset [2002]), TAL-A42-E, TAL-A42-F (rcg-power [101]); tờ leroy-somer-fuzhou [1002] | chưa đo | — |
| 592684-30 | 3, 5 | 4DW93 / 4DX21 (longkai) | như trên | chưa đo | dòng chào không còn trong 30 dòng hôm nay |
| 601829 (15 kVA) | 1, 3, 5 | 6BTA5.9G5, 1104D-E44TAG1, 4M10G4D0/S | — | — | HSMT 1 pha (15 kVA, 220 V, 1 pha); code chỉ đọc định mức 3 pha của tờ hãng |
| 602880, 609805 | 1 | 6BTAA5.9-G12 (longkai LG120C) | TAL-A44-J (wintpower [110]), LSA44.3 L10 (dingbo [108]), TAL-A44-L (rcg-power [104]) | chưa đo | — |
| 603983 | 1 | QSK19-G20 | TAL-A49-B (rcg [106]), S6L1D-C4 (kachai [2007]), TAL-A49-C (rcg [102]) | chưa đo | dòng chào không còn trong 30 dòng hôm nay |
| 603983 | 2, 4, 5 | V20 TE2, 12V2000G63, DC16 078A 02-43 | như trên | chưa đo | — |
| 604739 (cả hai cỡ) | 1, 2 / 1, 2 | TAD841GE, TAD734GE / S12H-PTA, S12R-PTA | — | — | HSMT ghi "50 Hz/60 Hz": code không đọc được tần số, không chứng minh đầu phát nào |
| 617747 | 4 | QSK78-G9 | LSA52.3 UL16 (uleengen [131]), LSA 53.2M9 (longkai [108]), LSA 53.2M12 (kaihua [119]) | chưa đo | dòng chào không còn trong 30 dòng hôm nay |

## 3. Chi phí (khối "chi-phi" của tsv)
- Đầu vào agent = mọi tệp read-order + prompt.md: main cờ tắt 193 – 498 nghìn ký tự.
  3d cờ bật hơn 3c cờ bật 0 – 7.538 ký tự (mục đầu phát ghép ≤ 6.695, cộng `ALT_FILL_PROMPT` ~800 và mục thông số đầu phát ứng viên).

## 4. Thiết kế, chỗ đụng
- `altPoolOf` (tách nguyên văn), `altFillOf`, `altFillMakeOk`, `altFillMd`, `ALT_FILL_PROMPT`, `altFillPut` (config-bot.mjs).
  catalogMd thêm mục thông số cho đầu phát ứng viên NCC chào để agent trích.
- `makerAltFix` nhánh cờ bật: đầu tiên `altFillPut` (dòng không ghi đầu phát + đầu phát agent khớp danh sách: model + loại nguồn + NCC), rồi
  mới tới luật PR 3 "đầu phát tờ hãng bị trả về". Không khớp → như PR 3. Kết quả lưu chạy lại không có tệp: giữ đầu phát mang `altFill`.
- Bẫy: (1) `composeConfigs` không lọc hãng / xuất xứ cho đầu phát NCC chào (chưa đổi, ngoài phạm vi);
  (2) đầu phát NCC khác chào, agent đặt mà KHÔNG có trong danh sách, vẫn như main (giữ, không nhãn).
- Đã ghi `suppliers/CLAUDE.md` (PR 3d + 3c không vào main).
