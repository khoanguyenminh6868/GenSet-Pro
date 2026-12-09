# Codex review nhóm D (config-bot) — BÀN GIAO 10/12/2026 (phiên cũ dừng vì context; cần phiên mới)

Danh sách mục và chi tiết: `genbid-work\codex\review-2026-11-27\kiem\D-config.md` (chỉ trên máy, không đưa chi tiết lỗ hổng lên git). KHÔNG merge. Làm theo `PHIEN-CON.md`.
Scratchpad phiên cũ = `C:\Users\Khoa\AppData\Local\Temp\claude\s\332987061180\scratchpad` (máy KHOAMINIPC; có thể bị xoá): `so-top.mjs a.json b.json` (so top 30 hai lượt do-gop, in lượt đổi hạng 1), `dbg-origin.mjs <wt> <bidhist> <TBMT>` (nhóm xuất xứ HSMT + câu trích), `dbg-kw.mjs <bidhist> <TBMT>` (câu công suất HSMT), `gop-main.json` (do-gop gốc f121116b, bidhist `genbid-work\doc-cache\bidhist.json`).
Lệnh đo: `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0 node <wt>/suppliers/do-gop.mjs <wt> <wt-gốc>/suppliers/cn <out.json> --bidhist "C:/Projects/GenSet Pro/genbid-work/doc-cache/bidhist.json"` (~6 giờ trên máy; chậm thì nhắn điều phối đo trên cloud). Gốc và nhánh phải cùng gốc main (worktree gốc detached ở commit main tương ứng).

## Đã xong
- #1449 (đọc số / so mã) MERGED. #1458 (R237, R248, R249) MERGED. #1451 (vận hành; R239 theo Khoa (b) ở 88fb9012) nháp, đã nhắn điều phối.

## CÒN LÀM (Khoa duyệt 10/12/2026 qua điều phối)
1. **Nhánh xuất xứ** `claude/codex-sua-d-xuat-xu` (`wt-d-xx`, commit 5aa04f6f, gốc f121116b; R230, R240, R244, R250, R306): SỬA R230 — dòng dưới mục tổ máy mà nêu "động cơ" / "đầu phát" thì luật thương hiệu / nhóm nước tính cho bộ phận đó, không cho NCC tổ máy (`originOfHsmt` / `scopeOfLine`; ca IB2500360458 "Tổ máy phát điện diesel: Thương hiệu động cơ: Động cơ diesel thương hiệu G7." đang ra `gensetOrigin: g7`; IB2500405459 "Thương hiệu tổ máy thuộc nhóm G7" phải GIỮ g7). Thêm test, gộp origin/main mới, đo lại top 30 (đo trước: 3/993 đổi, 2 đổi hạng 1 đều ade-power AU), giải thích mọi đổi hạng 1, PR nháp, nhắn điều phối.
2. **PR nháp riêng mới từ origin/main** cho R229 / R232 / R236 (test đỏ main xanh nhánh, đo top 30, giải thích mọi dòng đổi):
   - R229: chấm không chỉ kiểm câu trích có trong nguồn mà so số / đơn vị với câu HSMT ("≥ 600 cc" mà trích "≥ 11 lít", chào 633 cc không được met); sửa 2 test đang khẳng định hành vi sai.
   - R232: trang tier A nhiều model chỉ lấy câu ứng đúng model, không góp số model khác.
   - R236: bore và số xi lanh lấy cùng một dòng (dung tích tính từ bore × xi lanh).
   - R265: GIỮ, không sửa. R264 / R268 / R271 không sửa (không đáng). R246 để sau.
3. Mỗi PR xong: nhắn điều phối, cập nhật `trang-thai/codex-sua-D.md`, Sync-DieuPhoi.ps1 (kiểm không có tiến trình Sync khác). Xong hết: xoá worktree `wt-d-main` (detached f121116b, mốc đo), `wt-d-a0`, `wt-d-xh`, `wt-d-codex`.
