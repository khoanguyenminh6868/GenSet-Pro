# Bộ đọc B — đợt thêm: BLOCK / SAFETY TRIP / Woodward phía lưới (03/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** đã làm 2 câu Khoa duyệt 03/12/2026 trên nhánh `bdk-bo-doc-b` (PR nháp **#1318**, không PR mới, không merge). Đầu nhánh mới **`4147d0b3b982bdd794e336167ba72e7a3df80914`** (trước: 54fbb746). Không đụng `web/`, `config-bot.mjs`, `spec-fields.json`.
- Luật thêm (`alarmSections` / `kindOfHead` của `suppliers/controllers-features.mjs`): SmartGen "BLOCK ALARMS" → `alarms`; "SAFETY TRIP ALARMS" / "SAFETY TRIP AND STOP ALARMS" → `protections`; "GSM SHORT MESSAGE ALARM" / "SMS MESSAGE ALARM" → vẫn không đọc. Woodward dòng "Tên (ANSI NN)" dưới "Mains Protection (Generator Decoupling)" → `protections`, giá trị "Mains Protection: Tên (ANSI NN)".
- **So 54fbb746 ↔ 4147d0b3 MỌI giá trị BĐK của bản chuẩn** (256 doc controller, không lấy mẫu): 3.673 → 3.676 giá trị; **0 giá trị mất, 0 giá trị đổi chữ**; thêm 3 (EASYGEN3100: "Mains Protection: Phase shift (ANSI 78)", "Mains Protection: Phase Sequence (ANSI 47)", "Mains Protection: Over/under frequency (ANSI 81O/U)").
- **Lưu ý 1 thay đổi nguồn đại diện (giá trị giữ nguyên):** HGM9510N / HGM9530N "Loss of Speed Signal" (protections) đã có từ SHUTDOWN (1005 dòng 1026); nay mục "| 3 | Loss of Speed Signal" dưới 5.5 SAFETY TRIP AND STOP (1005 dòng 911) cũng ra cùng giá trị, bản chuẩn gộp theo giá trị và giữ dòng nguồn đầu tiên trong bảng → `src.row` 1026 → 911, `raw` đổi theo. Chữ giá trị, trường, model không đổi.
- Cặp `--list` (mọi trường): 6.220 → 6.225 (+5, 0 mất) = 3 Woodward + 2 SmartGen (HGM9510N, HGM9530N "Loss of Speed Signal" dòng 911). **Soát tay cả 5: đúng** (`bdk-bo-doc-b-them.tsv`).
- **Vì sao BLOCK / SAFETY thêm rất ít:** bản PDF 1005 / 1011 có tên mục (1005 BLOCK: "| 32 | Battery Under Voltage", "| 33 | Fail to Sync." … "| 57 | Main Controller Failure"; 1011 BLOCK: "| 24 | Flex. Sensor 1 Open" … "| 65 | BAC150CAN") nhưng số mục đầu đề mục > 3 (mục 1–23 mất dòng tên), mà luật (2) của bộ đọc B bắt mục đầu ≤ 3 để chặn bảng đấu dây. Đúng phạm vi brief nên không nới luật.
- Test: `bdk-bo-doc-b.test.mjs` sửa theo luật mới (BLOCK / SAFETY / GSM / SMS, Woodward phía lưới + ROCOF cụt không đọc, dữ liệu thật 1005 dòng 911, otherHeads 1006/1008/1011/1012 chỉ còn GSM / SMS). `node --test suppliers/*.test.mjs` 2.317 test: 2.315 pass / 0 fail / 2 skip; `verify.mjs` 0 lỗi; `spec-standard-check.mjs` ctlSheetChecked 2.907, ctlSheetBad 0.
- `suppliers/CLAUDE.md`: cập nhật dòng bẫy bộ đọc B (luật đề mục mới, Woodward phía lưới, bẫy (6) số mục > 3 của BLOCK / SAFETY).
- Không làm (Khoa: để phiên sau): model anh em HGM410 / HGM9610 / HGM7120N (config-bot), 282 tên chung (web quyết).
- Sau merge vẫn cần chạy Supplier publish (đổi dấu readers), như báo cáo `bdk-bo-doc-b.md`.

## Câu cần Khoa quyết (đề xuất kèm theo)
1. **Mục BLOCK / TRIP có số bắt đầu > 3** (1005 BLOCK 28 mục số 30–57; 1011 BLOCK mục 24–65; 1011 TRIP ALARMS mục 30–52 — đề mục TRIP đã duyệt từ đợt trước, cũng đang bị bỏ vì cùng luật): muốn đọc thì phải nới luật "mục đầu ≤ 3" (vd. cho phép khi ngay sau dòng chú thích "Table NN … Alarms" của chính đề mục). **Đề xuất:** để việc riêng (đổi luật chung, phải soát lại mọi cặp), không gộp vào PR #1318.

## Chi tiết
### Lệnh đo (script tạm ở scratchpad, không commit)
```
dumpall.mjs <repo> <out.tsv>   # standardOf(mọi NCC), mọi item của doc controller → sort; comm before ↔ after
node suppliers/controllers-features.mjs --list lb.tsv   # ở worktree 54fbb746: 6.220 dòng; ở 4147d0b3: 6.225
node --test suppliers/*.test.mjs ; node suppliers/verify.mjs ; node suppliers/spec-standard-check.mjs
```
### Đề mục loại khác còn lại (otherHeads, toàn bộ dữ liệu SmartGen / DSE / Woodward)
- smartgen 1006 dòng 1851, 1008 dòng 1818, 1012 dòng 1957: "GSM SHORT MESSAGE ALARM"; 1011 dòng 2892: "SMS MESSAGE ALARM" (cùng nghĩa nhắn tin, không đọc).
### Woodward 1003 dòng 100–105
"Mains Protection (Generator Decoupling)" → 101 Phase shift (ANSI 78), 102 Phase Sequence (ANSI 47), 103 Over/under frequency (ANSI 81O/U) nhận; 104–105 "Rate of change of frequency (ANSI 81" + "ROCOF)" cụt dòng → không đọc (luật dòng trọn như cũ). Dòng mục lục 13 ("Mains Protection (Generator Decoupling).....4") không là đề mục.
