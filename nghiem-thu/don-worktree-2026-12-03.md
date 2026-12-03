# Dọn worktree rác 2026-12-03

Kết quả: đã xoá 170 thư mục `wt-*` trong `C:\Projects\GenSet Pro\`, 0 lỗi. Không xoá nhánh git, không push, checkout chính `GenSet-Pro` vẫn ở `main` và không bị sửa.

## Cách kiểm
- `git fetch origin --prune` (main = e0ba3716). `git worktree list` lúc đầu chỉ có 3 worktree thật (wt-sua-1315, wt-sua-67, wt-sua-67-base) ngoài checkout chính.
- Cả 170 thư mục bị xoá đều KHÔNG phải worktree git (không có `.git`): chỉ là phần sót lại sau khi worktree cũ đã bị gỡ.
- 166 thư mục hoàn toàn rỗng (0 tệp, kể cả tệp ẩn).
- 4 thư mục còn tệp, đã băm từng tệp bằng `git hash-object` rồi so với toàn bộ đối tượng của mọi nhánh `origin/*` (`git rev-list --objects --remotes`): 100% tệp đã nằm trong lịch sử GitHub, không có tệp nào chỉ còn trên máy:
  - `wt-dieu-tra-l3`: 1927 tệp, 30,7 MB (sửa lần cuối 02/12 09:33)
  - `wt-ncc-cap-phep`: 62 tệp, 1,5 MB (17/11)
  - `wt-fix-g3`: 1 tệp (`web\vercel.json`) (13/11)
  - `wt-sup-lines-brief`: 1 tệp (`web\vercel.json`) (16/11)
- Không có thư mục nào chỉ gồm node_modules / test-results / playwright-report.

## KHÔNG xoá (còn 8 thư mục wt-*)
| Thư mục | Lý do |
|---|---|
| wt-sua-67, wt-sua-67-base, wt-sua-1315 | Chủ repo dặn không đụng (phiên khác đang dùng) |
| wt-soat-1314-bdk, -m1, -m2, -wnd | Sửa trong 2 giờ qua (08:18 03/12), đều rỗng |
| wt-cot-thong-so-bdk | Worktree git mới xuất hiện trong lúc dọn (nhánh `cot-thong-so-bdk`, HEAD e0ba3716, đang `locked`): phiên khác đang dùng |

Ngoài ra `git worktree list` còn một worktree detached ở thư mục scratchpad tạm (`...\scratchpad\truoc`) không thuộc phạm vi, để nguyên.

## Dung lượng
Giải phóng khoảng 32 MB (chủ yếu `wt-dieu-tra-l3`). Phần lớn thư mục là rỗng nên dung lượng nhỏ, lợi ích chính là danh sách gọn.

`git worktree prune` đã chạy xong.
