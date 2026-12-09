# Gợi ý 8 cấu hình, PR 3c: điền đầu phát khi biết chính xác + đạt mọi yêu cầu (cờ GENBID_COMPOSED tắt) — 09/12/2026

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN:** PR nháp **#1409** (nhánh `claude/goi-y-pr3c`, đầu 6c5084f8, từ main 86aae704). Làm đúng luật Khoa 09/12/2026, sau cờ.
  **Đo 24 lượt: 0 cấu hình được điền.** 17 cấu hình NCC trống đầu phát: 16 không có nguồn chính xác, 1 có nguồn duy nhất
  (602880 / 609805 LG120C → LK274F/S theo tờ longkai [1068]) nhưng đầu phát đó chưa có check "đạt" cho 6 / 7 yêu cầu → để trống.
- Luật (mã `rowFillOf` trong `makerAltFix`): chỉ nguồn là dòng KHÁC của CHÍNH NCC của dòng chào, cùng TÊN TỔ MÁY + cùng động cơ, tần số
  không trái dòng / HSMT, prime lệch ≤ 5 %, đúng MỘT đầu phát (theo khoá); không dưới mức tờ hãng (sheetBelow), không trùng cấu hình
  khác (kể cả ghép). Tài liệu hãng / "khuyến nghị" chung không là nguồn. Điền thì nhãn `alternator.label` "Đầu phát theo bảng <NCC> [n]
  (tổ máy X), NCC chưa ghi trên dòng chào", `alternator.rowFill` (nguồn, tổ máy, dòng), gap hỏi NCC; không tính "NCC trọn bộ".
- "Đạt mọi yêu cầu": sau khi chấm, mọi yêu cầu `part: alternator` mức core phải có check `met` (không `unverified`). Không đạt →
  `check` (wrapper mới quanh `checkOnce`) chạy lại từ đầu vào ban đầu với cấu hình đó để trống; lý do vào `problems`.
- **Cờ tắt = main từng byte:** check + rankConfigs 24 / 24 (`result` + `problems` + `hints`); prep 25 / 25 lượt, 543 / 543 tệp giống (đường dẫn repo chuẩn hoá).
- **Cờ bật:** `result` 24 / 24 giống main (PR 3b); chỉ `problems` thêm 17 dòng lý do. Lũy đẳng: 15 / 24 lũy đẳng, 9 không lũy đẳng
  Y NHƯ main (lần chạy thứ hai của nhánh = của main ở 24 / 24) — lỗi có sẵn, không do PR.
- **Test:** `goi-y-pr3c.test.mjs` 5 test; test chính ĐỎ trên main (đầu phát không được điền), xanh trên nhánh.
  `node --test suppliers/*.test.mjs`: 2.509, 2.507 qua, 0 lỗi, 2 bỏ qua.
- 11 động cơ soát #1381: cả 11 để trống, lý do "không dòng nào khác của <NCC> ghi đầu phát cho tổ máy <tên>" (bảng mục 2).
- Web: trường mới cho PR 4 hiện (không sửa web): `alternator.label`, `alternator.rowFill { supplierId, n, genset, line }`, gap.
- **Câu cho điều phối / Khoa (Q1):** luật "check đạt, không chưa rõ" + đầu phát điền ở bước `check` (agent chưa từng chấm đầu phát đó)
  ⇒ hãng / model / xuất xứ / ổn định áp / cách điện luôn "chưa chấm" ⇒ thực tế KHÔNG bao giờ điền. Lựa chọn:
  (a) giữ như PR (an toàn, 0 điền); **(b) đề xuất: PR 3d đưa nguồn này lên prep** — catalog.md ghi cạnh dòng không ghi đầu phát
  "đầu phát theo bảng [n] cùng tổ máy" để agent chính chọn + chấm; giữ khi agent chấm đạt mọi yêu cầu đầu phát (cùng thước, đúng
  "mọi cấu hình trong 8 do agent chính chấm"); (c) điền kèm "chưa rõ" + nhãn hỏi NCC — trái câu Khoa, không đề xuất.
- Chi tiết: `goi-y-pr3c.tsv` (17 cấu hình + lý do); script đo ở phiên (`do3c.mjs`, `prep-off.mjs`, `explore.mjs`), không commit.

---

## 1. Cách đo
- Dữ liệu: configmatch 21 gói / 24 lượt tải qua proxy 08/12 ~22:50Z. `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0`, `hsmtText` = câu trích,
  `readWeb` null, `cap` null, `composed: null` hai phía (cách của soát #1381 / #1382).
- `do3c.mjs`: mỗi lượt main ↔ nhánh: cờ tắt (so byte `{result, problems, hints}`), cờ bật (so `result`), lũy đẳng (chạy lại check +
  rankConfigs trên kết quả, so `result`) cho CẢ main và nhánh, và so lần chạy thứ hai nhánh ↔ main.
- `prep-off.mjs`: prep main ↔ nhánh mọi lượt / cỡ, so mọi tệp thư mục lượt (đường dẫn repo trong `input.md` chuẩn hoá thành `<REPO>`).

## 2. Cờ bật — từng cấu hình NCC trống đầu phát
| Lượt | # | Động cơ | Kết quả | Lý do |
|---|---|---|---|---|
| 592684-30 | 2 | 4B3.9-G12 | trống | không dòng nào khác của aosif ghi đầu phát cho tổ máy AC34 |
| 592684-30 | 3 | 4DW93-42D-YFD10W | trống | không dòng nào khác của longkai-power ghi đầu phát cho LG24X |
| 592684-30 | 5 | 4DX21-45D-YFD10W | trống | như trên (LG24X) |
| 601829-80 | 1 | 6BTA5.9G5 | trống | không dòng nào khác của green-power-generators ghi đầu phát cho GP88 A/C |
| 601829-80 | 3 | 1104D-E44TAG1 | trống | không dòng nào khác của tecnogen ghi đầu phát cho PK91TSX** |
| 601829-80 | 5 | 4M10G4D0/S | trống | không dòng nào khác của cgm-italia ghi đầu phát cho 80B |
| 603983 | 1 | QSK19-G20 | trống | không dòng nào khác của aosif ghi đầu phát cho AC825 |
| 603983 | 2 | V20 TE2 | trống | không dòng nào khác của legapower ghi đầu phát cho IV800 |
| 603983 | 4 | 12V2000G63 | trống | không dòng nào khác của rise-power ghi đầu phát cho RMM576 |
| 603983 | 5 | DC16 078A 02-43 | trống | không dòng nào khác của kaihua-genset ghi đầu phát cho KH-560GF |
| 617747 | 4 | QSK78-G9 | trống | không dòng nào khác của mecca-power ghi đầu phát cho MC3000C |
| 604739 (cỡ 1) | 1, 2 | TAD841GE, TAD734GE | trống | không dòng nào khác của kaihua-genset ghi đầu phát cho KH-200GF |
| 604739 (cỡ 2) | 1 | S12H-PTA | trống | không dòng nào khác của generatordieselchina ghi đầu phát cho R-JM1000D5/S |
| 604739 (cỡ 2) | 2 | S12R-PTA | trống | không dòng nào khác của mingbang-mbkl ghi đầu phát cho MB-M900 |
| 602880, 609805 | 1 | 6BTAA5.9-G12 | điền rồi loại | nguồn duy nhất: tờ longkai [1068] của LG120C ghi "Model / LONGKAI / LK274F/S"; 602880 chưa đạt 6 yêu cầu (hãng, model, xuất xứ, ổn định áp, cách điện: chưa chấm; IP: cần xác nhận), 609805 chưa đạt 7 (thêm công suất đầu phát) |
- 11 động cơ soát #1381 = 11 dòng đầu bảng: cả 11 không có dòng nào khác của chính NCC cho cùng tổ máy ghi đầu phát (kaihua KH-200GF có
  dòng n124 ghi UCDI 274J1 nhưng cho tổ máy khác, 60 Hz — không nhận).
- Tờ [1068] cũng ghi IP 23, cách điện H/H, ổn định áp ±0.5 nhưng code không chấm các mục đó cho đầu phát từ dòng tổ máy (chỉ agent),
  và LK274F/S là đầu phát tự gắn nhãn của longkai (HSMT 602880 nêu hãng): không tự kết luận đạt.

## 3. Thiết kế, chỗ đụng
- `makerAltFix` nhánh cờ bật: sau khi trả đầu phát agent chọn theo tờ hãng về dòng / tính `sheetBelow` (PR 3), dòng không ghi đầu phát
  (agent để `null` hoặc `{ model: "" }`) → `rowFillOf`. Không đổi đầu phát NCC đã ghi; không đụng cấu hình ghép.
- Check đầu phát của agent cất ở `rowFill.was`, object đầu phát agent ghi ở `rowFill.wasAlt`; `rowFillRestore` (đầu `makerAltFix`) gỡ
  trước khi xét lại → lũy đẳng (test).
- Không lặp / không mâu thuẫn với PR 3: không điền khi tờ hãng chứng minh dưới mức (`below`, cùng hàm `sheetBelow`), khi đã có cấu hình
  (NCC hay ghép) cùng động cơ + đầu phát. `makerAlt.used` không đổi (0).
- Chi phí: lượt có bản điền bị loại chạy `checkOnce` hai lần (~+1 lần check).
