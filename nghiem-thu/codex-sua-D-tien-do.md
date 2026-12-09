# Codex review nhóm D (config-bot) — tiến độ / bàn giao 09/12/2026 23:30

Danh sách mục và chi tiết: `genbid-work\codex\review-2026-11-27\kiem\D-config.md` (chỉ trên máy, không đưa lên git). KHÔNG merge.
Scratchpad = `C:\Users\Khoa\AppData\Local\Temp\claude\s\332987061180\scratchpad` (máy KHOAMINIPC; có thể bị xoá khi khởi động lại).

| Nhánh (worktree) | Mục | Trạng thái |
|---|---|---|
| `claude/codex-sua-d` (`wt-d-codex`) | R228, R231, R233–R235, R245, R251, R252, R255–R262 | #1449 MERGED. |
| `claude/codex-sua-d-van-hanh` (`wt-d-vh`) | R238, R239, R241–R243, R247, R253, R254, R263, R266, R267, R269, R270, R272, R273 | #1451 nháp. R239 sửa theo Khoa (b) ở 88fb9012 (`reqHashTextOf`: tệp + chương webform + danh mục, bỏ `notice.info`), cả bộ 2.603 qua, đã push, đã nhắn điều phối. |
| `claude/codex-sua-d-xuat-xu` (`wt-d-xx`, gốc f121116b, commit 5aa04f6f) | R230, R240, R244, R250, R306 | Đo top 30 xong (`gop-main.json` ↔ `gop-xx.json`, `so-top.mjs` → `so-xx.txt`): 3/993 lượt đổi, 2 đổi hạng 1, cả hai mất ade-power (AU) do R230. IB2500405459 đúng ("Thương hiệu tổ máy thuộc nhóm G7"). IB2500360458 SAI: dòng "Tổ máy phát điện diesel: Thương hiệu động cơ: … G7" là luật thương hiệu động cơ nhưng `scopeOfLine` xếp vào tổ máy → `gensetOrigin` g7. CHỜ Khoa (hỏi qua điều phối 09/12 23:30): sửa thì đo lại (~6 giờ), rồi rebase + PR nháp. Soát: `dbg-origin.mjs <wt> <bidhist> <TBMT>` in nhóm đọc + câu trích. |
| `claude/codex-sua-d-xep-hang` (`wt-d-xh`, gốc f121116b, commit 03bac643) | R237, R248, R249 | Test đỏ main / xanh nhánh. Đo top 30 đang chạy (`gop-xh.json`, xong ~00:15 10/12): so `node so-top.mjs gop-main.json gop-xh.json`, giải thích mọi đổi hạng 1 (chỉ R237 đổi `candidates`), rồi rebase + PR nháp. Chạy lại cùng lệnh thì lấy lại phần đã đo. |

Không sửa: R236 (đổi `candidates`, chờ Khoa: lấy bore và xi lanh cùng một dòng), R229 / R232 / R265 (cần quyết định hoặc chủ ý thiết kế), R264 / R268 / R271 (đúng nhưng không đáng), R246 (Khoa: để sau).
Khi xong: nhắn điều phối ≤ 10 dòng; cập nhật `trang-thai/codex-sua-D.md`; Sync-DieuPhoi.ps1; dọn `wt-d-main`, `wt-d-a0` (worktree tạm để đo).
