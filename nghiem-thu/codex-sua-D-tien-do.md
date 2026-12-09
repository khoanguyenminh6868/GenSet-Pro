# Codex review nhóm D (config-bot) — tiến độ 09/12/2026

Danh sách mục và chi tiết: `genbid-work\codex\review-2026-11-27\kiem\D-config.md` (chỉ trên máy, không đưa lên git).
PR nháp: #1449 (nhánh A, test sau rebase qua), #1451 (vận hành, cả bộ 2.579 qua, đã rebase). Xuất xứ / xếp hạng: đang đo top 30 (3 lượt do-gop song song, ~11 giờ; chạy lại cùng lệnh thì lấy lại phần đã đo). KHÔNG merge.

| Nhánh (worktree) | Mục | Trạng thái |
|---|---|---|
| `claude/codex-sua-d` (`wt-d-codex`) | R228, R231, R233–R235, R245, R251, R252, R255–R262 | Đã rebase lên main 30c41aac (commit 293da865, ad96bb95). Test `codex-d-so` 14 ca đỏ main / xanh nhánh. Bộ đầy đủ trước rebase: 2.554 qua, 1 hồi quy IB2600601812 đổi đúng (R233: YC4D140-D31 có hai nguồn ghi đường kính × hành trình 110×125 / 108×115 → cần xác nhận), đã cập nhật expected. Đo 1.499 HSMT: tần số 3 gói null→50 (đúng), cỡ máy 2 gói thêm 1275 (đúng), nhiệt độ 0. Còn: chạy lại test sau rebase, push, PR nháp. |
| `claude/codex-sua-d-xuat-xu` (`wt-d-xx`, gốc f121116b) | R230, R240, R244, R250, R306 | Commit 5aa04f6f, test `codex-d-xuat-xu` 4 ca đỏ main / xanh nhánh. Đang đo top 30 do-gop: gốc `wt-d-main` (f121116b) ↔ nhánh, kết quả `scratchpad\gop-main.json` / `gop-xx.json`; so bằng `scratchpad\so-top.mjs`. Còn: giải thích mọi lượt đổi hạng 1, rebase, PR nháp. |
| `claude/codex-sua-d-xep-hang` (`wt-d-xh`, gốc f121116b) | R237, R248, R249 | Commit 03bac643, test `codex-d-xep-hang` 3 ca đỏ main / xanh nhánh. R249 / R248 chỉ đổi `check` (không đổi top 30); R237 đổi `candidates`: đo do-gop sau khi đo xuất xứ xong (`gop-xh.json`). Còn: giải thích hạng 1, rebase, PR nháp. |
| `claude/codex-sua-d-van-hanh` (`wt-d-vh`, gốc 576690cc) | R238, R239, R241–R243, R247, R253, R254, R263, R266, R267, R269, R270, R272, R273 | Commit 78f7e1a7 (agent con), test `codex-d-van-hanh` 15 ca. Chưa chạy cả bộ. R239 làm lượt chạy lại đầu tiên sau merge đọc lại yêu cầu mọi gói. |

Không sửa: R236 (đổi `candidates`, cần Khoa duyệt: lấy bore và xi lanh cùng một dòng), R229 / R232 / R265 (cần quyết định hoặc chủ ý thiết kế), R264 / R268 / R271 (đúng nhưng không đáng), R246 (Khoa: để sau).

Scratchpad = `C:\Users\Khoa\AppData\Local\Temp\claude\s\332987061180\scratchpad` (máy Khoa, có thể bị xoá khi khởi động lại).
Khi xong: send_message "@parent" ≤ 10 dòng; ghi `trang-thai/codex-sua-D.md` ≤ 10 dòng; chạy Sync-DieuPhoi.ps1; dọn `wt-d-main`, `wt-d-a0`.
