# Soát lại PR #1338 lần 2 (việc C bước 1, nhánh `ctl-hsmt-c`, đầu `af7c3102`) sau khi sửa lỗi chặn Q4 (07/12/2026)

## Tóm tắt (30 dòng đầu)
- **KẾT LUẬN: ĐẠT**, không còn lỗi chặn. Lỗi Q4 của lần soát trước sửa đúng chỗ, hẹp. Có 2 nit không chặn (dưới).
- **Diff `224fe5a8..af7c3102`**: 1 commit, chỉ phần sửa, không gộp main (gốc vẫn `aede1955`); 4 tệp +23/−8 (chi tiết ở phần sau).
  Mức "prot" khi mã `ctl_protection` HOẶC `STOP_WORDS` (tắt|dừng|ngừng|ngắt|bảo vệ) có ở tên nhóm, yêu cầu nhóm hay chữ của lá, cho
  MỌI mã (kể cả `ctl_alarm_log`) và MỌI vế. Vế tự ghi "Cảnh báo …" vẫn lấy alarms.
- **3 ca A / B / C nay ra null, tức giữ "chưa rõ" của agent** (cả hai mã của ca A).
- **Ca âm: 89 ca** (`nghiem-thu/soat-1338-lan2.tsv`, cột cuối là kết quả trên `224fe5a8`):
  - 53 ca dựng lại theo lần trước: **53/53 đúng**. Trên `224fe5a8` đúng 49/53, 4 ca sai là Q4 A (×2 mã), B, C; nhóm khác không đổi.
  - 30 ca mới (ngừng / ngắt, chữ HOA, NFD, nhiều vế, nhóm có yêu cầu riêng, `ctl_alarm_log`): **30/30 đúng**. Trên `224fe5a8` sai 15:
    14 ca nâng "đạt" sai + 1 ca "Ngừng máy khi áp dầu thấp, quá tốc" ra null.
  - Không hạ nhầm: 12 ca dương trong số đó đều met (ý ở protections dưới nhóm / yêu cầu có chữ dừng; vế "Cảnh báo …"; nhóm chỉ cảnh báo).
  - 6 ca dò khe: 5 ca lệch, đều thuộc 2 nit. Không ca nào ra "không đạt" sai.
- **Nit 1 (không chặn), đồng nghĩa ngoài STOP_WORDS ("ngưng máy", "Shutdown"):** nhóm "Ngưng máy khi sự cố", yêu cầu nhóm "Tự động
  ngưng máy khi: …" hay nhóm "Cảnh báo / Shutdown" + phần "Mức nhiên liệu thấp" (chỉ ở alarms) vẫn ra **met** (`ctl-req.mjs:108`).
  Trên 2 ảnh chụp phân tích HSMT của nhánh dieu-phoi: 5 mục ghi "ngưng máy" ở yêu cầu bảo vệ, cả 5 có "bảo vệ" / "tắt" / "dừng" /
  "ngắt" ở tên mục và yêu cầu (đã "prot"). "Shutdown" chỉ có ở mục đèn LED, nhật ký, hoặc trong ngoặc (vế không đọc được).
  → **0 mục thật lọt.** Đề xuất: thêm "ngưng" vào `STOP_WORDS` / `LEAD` / `LEVEL_ONLY` kèm một test ở bước 2.
- **Nit 2 (không chặn), chuỗi con:** STOP_WORDS không neo từ. "Hiển thị tóm tắt cảnh báo" ("tóm tắt" chứa "tắt") hay "Cảnh báo (không
  dừng máy)" bị coi là "prot", nên ý chỉ ở alarms ra null (giữ agent). Lệch phía an toàn. Nhóm `ctl_alarm_log` có "bảo vệ" nay cũng
  "prot": đúng câu Q4 Khoa đã duyệt.
- **Không đổi candidates:** diff chỉ đụng `ctlStdEval` / `protClause` + một tham số ở `check`; bước 1 chưa truyền `ctlStd` cho bot.
- **Test `af7c3102`:** `node --test suppliers/*.test.mjs` 2.397 / 2.395 pass / 0 fail / 2 skip. `verify.mjs` 436 bản ghi 0 lỗi,
  one-source 236 bản ghi 0 lỗi. `bot/` không đổi.
- **Gộp thử:** origin/main `dde43bb9` (đã có #1342) + #1338: **1 xung đột** ở `suppliers/CLAUDE.md` (dòng bẫy ctl-sheet-facts của
  #1342). Gộp tay giữ dòng main + thêm dòng "Yêu cầu đặc biệt về BĐK". Sau gộp 2.400 / 2.398 pass / 0 fail / 2 skip, verify 0 lỗi.
  Thêm #1339 (`cham-so-ncc-khac`, `48db71f3`): **1 xung đột** ở `config-bot.mjs`, chỉ dòng khai báo `check` (giữ cả `ctlStd` và
  `stdOther`). Sau gộp 2.408 / 2.406 pass / 0 fail / 2 skip.
- Câu cần Khoa quyết: không có.

## Chi tiết

### Diff `224fe5a8..af7c3102`
- `ctl-req.mjs`: thêm `STOP_WORDS`; `LEAD` / `LEVEL_ONLY` nhận "ngừng máy (khi)", "ngừng / ngắt khi". Mức mặc định ở `ctlStdEval`
  xét STOP_WORDS trên `[groupItem, groupRequirement, text]` cho mọi mã; `evalProt` vẫn để `pc.level` của vế thắng.
- `config-bot.mjs:3568`: truyền `groupRequirement` (chỉ một chỗ gọi `ctlStdEval`; check đơn: `groupItem` = `x.item`).
- `ctl-req.test.mjs`: ca A (2 mã), B, C, yêu cầu nhóm, ca dương "Cảnh báo …" và "mọi vế ở protections".
- `suppliers/CLAUDE.md`: bẫy (7); nit thiếu xuống dòng của lần trước đã sửa.
### Khối xung đột 1: main `dde43bb9` + #1338, `suppliers/CLAUDE.md` (mỗi dòng cắt còn 150 ký tự)
    ++<<<<<<< HEAD
     +- Mục của một model trong tờ BĐK nhiều model (ctl-sheet-facts, Khoa 07/12/2026; `controllerSheetFacts`, test `ctl-sheet-facts.test.mjs`): dòng bắt đầu
    ++=======
    + - Mục của một model trong tờ BĐK nhiều model (ctl-sheet-facts, Khoa 07/12/2026; `controllerSheetFacts`, test `ctl-sheet-facts.test.mjs`): dòng bắt đầu
    + - Yêu cầu đặc biệt về BĐK chấm theo bản chuẩn (việc C, Khoa duyệt 03/12/2026 10 câu của `dieu-phoi\nghiem-thu\ctl-hsmt-de-xuat.md`; `ctl-req.mjs
    ++>>>>>>> origin/ctl-hsmt-c
Gộp: giữ dòng HEAD (bản của #1342) + thêm nguyên dòng "Yêu cầu đặc biệt về BĐK …" của #1338 thành dòng riêng. Cách sạch hơn: tác giả
gộp origin/main vào `ctl-hsmt-c` trước khi merge.

### Khối xung đột 2: thêm #1339, `suppliers/config-bot.mjs`
    ++<<<<<<< HEAD
     +// ctlStd: Map khoá BĐK (CAT.keyOf) → fields của doc bản chuẩn BĐK (việc C, ctl-req.mjs). null (mặc định) = không chấm theo bản
     +// chuẩn, y như trước. Nguồn bản chuẩn cho lượt bot là bước sau (đặc tả ctl-hsmt-de-xuat mục 3.2.3); hiện chỉ test / đo truyền.
     +export function check(result, { hsmtText, suppliers, readWeb, origin, basis, sized = false, sourcesDir, cap = null, oneSource = null, ctlStd = null }) {
    ++=======
    + export function check(result, { hsmtText, suppliers, readWeb, origin, basis, sized = false, sourcesDir, cap = null, oneSource = null, stdOther = null }) {
    ++>>>>>>> origin/cham-so-ncc-khac
Gộp: giữ hai dòng chú thích, khai báo `… oneSource = null, ctlStd = null, stdOther = null }`. PR nào merge sau thì rebase sửa dòng này.

### Ca âm theo nhóm (`soat-1338-lan2.tsv`)
| nhóm | số ca | đúng trên af7c3102 | đúng trên 224fe5a8 |
|---|---:|---:|---:|
| Q2 dòng thô / một nguồn | 3 | 3 | 3 |
| Q3 không hạ / không nâng sai | 4 | 4 | 4 |
| Q4 cũ (A×2 mã, B, C, đối chứng, 3 ca dương) | 8 | 8 | 4 |
| Q5 yêu cầu chung | 10 | 10 | 10 |
| Q6 ngôn ngữ | 4 | 4 | 4 |
| Q7 biến thể | 4 | 4 | 4 |
| Số | 9 | 9 | 9 |
| Từ điển / phạm vi / vế lạ | 11 | 11 | 11 |
| Mới: ngừng / ngắt / chữ HOA / NFD | 9 | 9 | 4 |
| Mới: nhiều vế | 6 | 6 | 3 |
| Mới: nhóm có yêu cầu riêng | 7 | 7 | 3 |
| Mới: ctl_alarm_log | 8 | 8 | 5 |
| Dò khe: đồng nghĩa (ngưng, Shutdown) | 4 | 1 | 1 |
| Dò khe: chuỗi con (tóm tắt, không dừng) | 2 | 0 | 2 |

### Cách chạy
- Worktree tách `af7c3102` và `224fe5a8`. Script tạm `neg2.mjs <worktree>` ở scratchpad, không commit. Fixture HGM6120N giống test tác giả:
  Low Fuel Level, Charge Alt Fail chỉ ở alarms.
- Gộp thử: worktree `origin/main` → `merge --no-commit --no-ff origin/ctl-hsmt-c` → gộp tay → commit tạm → `merge --no-commit --no-ff
  origin/cham-so-ncc-khac` → gộp tay. Không push.
- Đếm "ngưng máy" / "shutdown" trên 2 ảnh chụp phân tích của nhánh dieu-phoi: chỉ đếm số mục, không trích chữ HSMT vào báo cáo.
