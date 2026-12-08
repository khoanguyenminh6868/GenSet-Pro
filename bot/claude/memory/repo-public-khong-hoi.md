---
name: repo-public-khong-hoi
description: Repo GenSet-Pro PUBLIC lại từ 08/12/2026 (Khoa: Actions vượt 100 %); private / public do Khoa bảo; CI chỉ chạy trên PR
metadata:
  node_type: memory
  type: project
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-08T13:46:09.758Z
---

Lịch sử hiển thị repo GenSet-Pro:
- 05/11 → 07/12/2026: public tạm, vì hết 2.000 phút Actions miễn phí của tháng 11. Hạn mức này tính chung cho mọi repo private của tài khoản, kể cả 247power.vn.
- 07/12: Khoa bảo "chuyển sang private đi" → điều phối chạy `gh repo edit --visibility private`.
- 08/12: Khoa "github action lại vượt 100% rồi, mở public lại" → điều phối chạy `gh repo edit --visibility public --accept-visibility-change-consequences`. Repo đã PUBLIC.
- Trước khi mở public đã kiểm `git ls-tree` không có tệp token hay `.genbid-*.json`.
- Chuyển private / public chỉ làm khi Khoa bảo.

`gh` chưa có scope `user` nên không đọc được số phút đã dùng. Xem ở github.com/settings/billing/usage.

CI đã cắt (#855) để vừa khoảng 2.000 phút / tháng:
- workflow test chỉ chạy trên PR, `concurrency` huỷ lượt cũ;
- PR chỉ sao lưu bộ nhớ (`bot/claude/**`) không chạy test;
- Pester Windows chỉ chạy khi sửa `.ps1` / `bot/test/`.

**Why:** Khoa muốn repo private (bộ nhớ nội bộ có lý do bị loại thầu, cách tính giá) nhưng không trả thêm phút Actions. Hết phút thì mở public tạm.

**How to apply:**
- Đừng thêm trigger `push` / `schedule` tốn phút cho workflow mới.
- CI bỗng không chạy (job bị từ chối "payments failed / spending limit") → nghi hết phút, báo Khoa ngay.
- Đầu tháng có phút lại thì hỏi Khoa có chuyển private không.
- Không đưa token / khoá vào git ([[bot-ops]]).
