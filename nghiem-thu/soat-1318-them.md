# Soát độc lập phần thêm PR #1318 (bộ đọc B đợt thêm: BLOCK / SAFETY TRIP / Woodward phía lưới), 03/12/2026

## Tóm tắt (30 dòng đầu)
- **Kết luận: ĐẠT.** Phần thêm `54fbb746 → 4147d0b3` (nhánh `bdk-bo-doc-b`, PR nháp #1318) đúng 3 luật Khoa duyệt 03/12; 0 giá trị sai, 0 mất, 0 đổi chữ; mọi thay đổi (kể cả dòng nguồn đại diện) giải thích được. Không sửa nhánh, không merge.
- **So MỌI giá trị BĐK** (script riêng: `standardOf` mọi NCC, mọi item của 256 doc controller, so nguyên item `stable(...)`): 3.673 → 3.676. Thêm đúng 3 (EASYGEN3100 "Mains Protection: Phase shift (ANSI 78)" / "…Phase Sequence (ANSI 47)" / "…Over/under frequency (ANSI 81O/U)", woodward 1003 dòng 101–103). Đổi đúng 2 item, chỉ `src.row` + `raw`: HGM9510N / HGM9530N protections "Loss of Speed Signal" 1005 dòng 1026 → 911. Toàn bộ bản chuẩn (`--out`, mọi doc engine / alternator / genset / controller): chỉ 3 tệp khác (EASYGEN3100, HGM9510N, HGM9530N). Cặp `controllerFeatures --list`: 6.220 → 6.225, +5 (3 Woodward + 2 dòng 911), 0 mất. **Khớp đúng số tác giả.**
- **Dòng nguồn 1026 → 911 đúng:** 911 "| 3 | Loss of Speed Signal | When the controller detects the genset speed is 0…" nằm giữa đề mục "5.5 SAFETY TRIP AND STOP ALARMS" (907) và "5.6 TRIP ALARMS" (919) → protections theo luật mới; 1026 "| 4 | Loss of Speed Signal" (SHUTDOWN) ra cùng giá trị; bản chuẩn gộp theo giá trị, giữ dòng đầu trong bảng. Chữ, trường, model không đổi.
- **Woodward phía lưới đúng:** 1003 dòng 100 "Mains Protection (Generator Decoupling)" → 101–103 nhận kèm "Mains Protection: "; 104–105 "Rate of change of frequency (ANSI 81" + "ROCOF)" cụt → không đọc (đúng luật dòng trọn). Tiền tố cần thiết: phía máy phát đã có "Phase rotation (ANSI 47)" (dòng 91) và "Over/under frequency (ANSI 81 O/U)" (dòng 98) — nay là giá trị riêng, không lẫn. Chỉ woodward.json có "Mains Protection".
- **Vì sao BLOCK / SAFETY TRIP gần như không thêm gì — xác nhận: PDF mất tên mục đầu, và luật "mục đầu ≤ 3" (bẫy (2)) cắt đề mục ngay mục đánh số đầu tiên.** Đếm dòng đánh số trong từng đề mục (quét độc lập, tới đề mục số kế):
  - 1005 "5.3 BLOCK ALARMS" (HGM9510N / 9530N): 28 dòng số, mục 30–57; mục 1–29 chỉ còn câu mô tả ("…it shall issue a block alarm."), không tên → 0 giá trị.
  - 1005 "5.4 SAFETY TRIP ALARMS": 3 dòng số (34 MSC Too Few Sets, 55 Ground, 56 Ground), 27 câu mô tả → 0 giá trị.
  - 1005 "5.5 SAFETY TRIP AND STOP ALARMS": 5 dòng số (3 Loss of Speed Signal; 26 / 27 / 28 "Flex."; 41 AIN24 Comm. Failure) → nhận mục 3, mục 26 nhảy > 3 nên hết → 1 giá trị, trùng SHUTDOWN (nên chỉ đổi dòng nguồn).
  - 1011 "6.2 BLOCK ALARMS" (HGM9420N): 34 dòng số, mục 24–65; mục 1–23 mất tên → 0 giá trị.
  - Không NCC nào khác có đề mục BLOCK / SAFETY (quét mọi `cn/*.json`). Tác giả nêu đúng; câu hỏi nới luật đã ở báo cáo tác giả.
- **GSM / SMS không lọt:** đề mục 1006 dòng 1851, 1008 dòng 1818, 1012 dòng 1957 ("14.1GSM…", không dấu cách) = "GSM SHORT MESSAGE ALARM"; 1011 dòng 2892 "SMS MESSAGE ALARM" → `otherHeads`, kind = null; cả 4 đề mục có 0 dòng mục đánh số; không giá trị nào từ các vùng đó (diff toàn bộ chỉ 5 dòng trên).
- **Test / kiểm:** `bdk-bo-doc-b.test.mjs` 5/5 pass; `verify.mjs` 436 bản ghi 0 lỗi; `spec-standard-check.mjs` ctlSheetChecked 2.907, ctlSheetBad 0; toàn bộ `node --test suppliers/*.test.mjs` trên 4147d0b3: 2.317 test, 2.315 pass, 0 fail, 2 skip (khớp tác giả). CI nhánh (`suppliers`, `server`) xanh.
- **Mergeable với origin/main mới (`5b5b185c`, +#1317, #1315):** `git merge-tree` sạch, không xung đột. Trên bản merge: mọi item BĐK GIỐNG HỆT 4147d0b3 (3.676, 0 khác); main → merge: +1.339 (= 661 + 675 + 3), 0 mất. Test liên quan trên bản merge (bdk-*, controllers-features*, spec-std-ratings) 44/44 pass; verify 0 lỗi. `web/spec-std.js` của main vẫn ghi protections / alarms "CHƯA làm" → không hiện lên web.
- **Câu cần Khoa quyết:** không có câu mới. (Câu nới luật "mục đầu ≤ 3" đã nêu ở `bdk-bo-doc-b-them.md`; đề xuất giữ việc riêng.) Lưu ý cho việc đó: 1011 dòng 1121 "| 57 | AIN16-M02" khớp `NEXT_HEAD` (số + chữ HOA) → nếu nới luật sẽ cắt BLOCK 1011 giữa chừng; cần tính vào.

## Chi tiết
### 1. Lệnh đo (script tạm ở scratchpad, không commit)
```
dump.mjs <repo> <out.tsv>        # standardOf(mọi cn/*.json), mọi item doc controller: key, fid, value, stable(item); sort; diff
node suppliers/spec-standard.mjs --out <dir>   # ở 54fbb746 và 4147d0b3; diff -rq → 3 tệp
node suppliers/controllers-features.mjs --list <tsv>   # 6.220 → 6.225
heads.mjs <repo>                 # mọi dòng có BLOCK / SAFETY / GSM / SMS + ALARM trong mọi cn/*.json, đếm dòng "| N | …" tới đề mục kế
git merge-tree --write-tree origin/main 4147d0b3 ; worktree merge → dump.mjs → so với 4147d0b3 và origin/main
```
### 2. Mã thay đổi (đọc từng dòng)
- `kindOfHead`: thêm `^BLOCK ALARMS?$` → alarms; `SAFETY TRIP` / `SAFETY TRIP AND STOP` → protections. `ALARM_HEAD` cho ≤ 4 chữ trước ALARMS nên "SAFETY TRIP AND STOP ALARMS" khớp. Đề mục khác (GSM / SMS) vẫn `other`.
- ANSI phía lưới: bỏ điều kiện loại `mains`; chỉ nhận khi đề mục bắt đầu "Mains Protection", giá trị thêm tiền tố. Đề mục có "mains" ở chỗ khác vẫn bỏ.
- Test cập nhật đúng luật (tổng hợp + dữ liệu thật 1005 dòng 911, 1003 phía lưới, ROCOF không đọc, otherHeads chỉ GSM / SMS). `suppliers/CLAUDE.md` dòng bẫy bộ đọc B cập nhật khớp.
### 3. Danh sách: `soat-1318-them.tsv` (3 thêm, 2 đổi nguồn, 4 đề mục đếm mục, 4 đề mục GSM / SMS, 1 bẫy).
### 4. Không làm
Không sửa nhánh, không merge, không mở PR. Không đọc nguồn ngoài repo.
