# Bàn giao phiên dieu-tra-IB2600601829 (07/12/2026 ~17:00 UTC) — đọc tệp này nếu phiên bị compact / khởi động lại

## Khoa đã quyết (07/12/2026, trong phiên này)
- "làm 2, 3, 4" của báo cáo `dieu-tra-IB2600601829.md`; "Mục (e) giải thích thêm vì sao không chấm lại"; "Mục (a) [thực ra là (b)
  thiếu datasheet] giao codex và gemini cùng phụ cào các datasheet động cơ hiện hệ thống đang thiếu"; "ghi nhớ điều quan trọng".
- Đã ghi bộ nhớ: PR nháp #1337 (`bo-nho-ib2600601829`): config-suggest.md (chấm số NCC khác, cờ không giảm chưa rõ),
  config-suggest-bo-phan.md (chấm bản sao BĐK, model không đời → cần xác nhận đời).

## Đã xong
- Mục 2: tin gửi phiên việc C `session_011tAj4RV2P3Gjg37EYhSqFK` (câu 9 = CÓ; ca #2/#4/#6 IB2600601829; DSE7320 trơn ↔ doc MKII
  → "cần xác nhận đời"). Không viết mã ở phiên này.
- Mục 3: PR nháp #1339 nhánh `cham-so-ncc-khac` (std-engine `CHECK_FIELDS` / `otherOf`; config-bot `stdOtherChecks` /
  `stdOtherRelease`, prep ghi `std-other.json`, checkDir → `result.stdOther`). Test mới 7 ca + hồi quy 84/84. Không đổi candidates →
  không đo top 30. IB2600601829: 134 → 128 chưa rõ (`dau-vao/dieu-tra-1829/try-other.mjs`). Chờ CI.
- Mục 4: PR nháp #1340 nhánh `cil-green-power` (COLUMN_SPECS green-power n105–114, 116, 118–121: ô 4 động cơ, ô 6 CIL.). Test 5 ca.
  spec-diff (trên 389a5d2a): 219 bản ghi chỉ "cyl thêm", 0 khác. Đối chiếu NCC khác: 155 khớp, 76 không ai ghi, 12 khoá vốn mâu thuẫn,
  3 khác (DC09 072A 02 11: gp 6 ↔ tecnogen 5; DC13 072A 02 14: gp 8 ↔ tecnogen 6; 18V 2000 G26F n115 cũ). Câu chờ Khoa: dropspec 2
  dòng DC09 / DC13 (đề xuất có).
- Giao việc datasheet: `dau-vao/datasheet-dong-co/GIAO-VIEC.md` (phân vai Gemini tìm URL / Codex tải + maker-datasheets / Claude kiểm;
  luật). Phiên cloud KHÔNG chạy được Codex / Gemini (chỉ KhoaMiniPC; máy không mở cho phiên cloud) → phiên điều phối trên máy khởi động.

## ĐANG CHẠY / còn phải làm
1. Đo top 30 cho #1340 (bắt đầu ~16:05 UTC, ~75 phút, mất nếu container khởi động lại): `do-gop.mjs` main = worktree tách
   `/home/user/wt-base` (fd86da63) → `scratchpad/dg/main.json`, nhánh `/home/user/wt-cil` → `nhanh.json`, chung `dg/bidhist.json`
   (tải 07/12 16:01Z, 875 gói), cn = `wt-base/suppliers/cn`. Mất thì chạy lại y lệnh trong suppliers/CLAUDE.md mục "Đo top 30 trên cloud".
   Xong: so top 30 (mọi dòng ra / vào, giải thích từng dòng: kỳ vọng là dòng 6BTA5.9 / động cơ có số xi lanh mới bị loại `cyl` ở gói
   đòi đúng N xi lanh), điền `__TOP30__` trong `dau-vao/dieu-tra-1829/pr4.md` rồi sửa thân PR #1340 (`gh api -X PATCH .../pulls/1340`).
2. BỎ (điều phối 07/12 16:33Z): `danh-sach.tsv` do phiên rà toàn bộ danh mục lập; KHÔNG chạy `ds-thieu.mjs` kẻo đè tệp.
   #1340 CI đỏ do PR: green-power CIL. ghi 6M31G1000/5 = 12 xi lanh, che số 6 mượn của khoá `^` (test tach-mu-muon-so);
   cùng DC13 (8 ↔ 6), DC09 (6 ↔ 5). Đã bình luận PR; chờ Khoa duyệt `dropspec` cyl 3 dòng đó rồi mới sửa.
3. Báo cáo: nối `dau-vao/dieu-tra-1829/phan5.md` vào cuối `nghiem-thu/dieu-tra-IB2600601829.md` (thay `__PR3__`=#1339, `__PR4__`=#1340,
   `__KQ4__` = số đo mục 4, `__DS__` = số động cơ thiếu tờ hãng), sửa 30 dòng đầu, cập nhật `trang-thai/dieu-tra-IB2600601829.md`, push
   `dieu-phoi`. Phần (e) đã viết trong phan5.md.
4. Theo dõi CI #1337 / #1339 / #1340 (đã subscribe); đỏ thì sửa. Không merge, không chuyển sẵn sàng.
5. Báo Khoa ngắn: PR, số đo, câu chờ (DC09 / DC13; bấm Gợi ý lại IB2600601829; khởi động Codex / Gemini trên máy).

## Bẫy gặp trong phiên
- Container cloud khởi động lại đã XOÁ cả worktree lẫn scratchpad chưa đẩy: đẩy nhánh ngay sau mỗi bước, để script ở `dau-vao/`.
- Dòng bảng green-power đã lưu KHÔNG có ô trống đầu (tiêu đề thì có): chỉ số ô của dòng lệch một so với tiêu đề.
