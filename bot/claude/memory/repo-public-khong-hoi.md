---
name: repo-public-khong-hoi
description: Repo GenSet-Pro đã PRIVATE từ 07/12/2026 (Khoa bảo); CI chỉ chạy trên PR để vừa 2.000 phút Actions / tháng
metadata:
  node_type: memory
  type: project
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-07T12:33:26.857Z
---

Repo GenSet-Pro public tạm 05/11 → 07/12/2026 vì hết 2.000 phút Actions miễn phí tháng 11 (hạn mức chung mọi repo private
của tài khoản, kể cả 247power.vn). Tác vụ hẹn giờ 01/12 lẽ ra chuyển private nhưng repo vẫn public tới 07/12; Khoa 07/12
"chuyển sang private đi" → điều phối chạy `gh repo edit --visibility private`, đã PRIVATE.

CI đã cắt (#855) để vừa ~2.000 phút / tháng: workflow test chỉ chạy trên PR, `concurrency` huỷ lượt cũ, PR chỉ sao lưu bộ nhớ
(`bot/claude/**`) không chạy test, Pester Windows chỉ khi sửa `.ps1` / `bot/test/`.

**Why:** Khoa muốn repo private (bộ nhớ nội bộ: lý do bị loại thầu, cách tính giá) nhưng không trả thêm phút Actions.

**How to apply:** đừng thêm trigger `push` / `schedule` tốn phút cho workflow mới. CI bỗng không chạy (job bị từ chối
"payments failed / spending limit") → nghi hết phút (github.com/settings/billing/usage), báo Khoa ngay. Không đưa token / khoá
vào git ([[bot-ops]]).
