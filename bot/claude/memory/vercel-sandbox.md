---
name: vercel-sandbox
description: "Bot dự phòng trong Vercel Sandbox: chạy theo nhu cầu khi máy Windows tắt; quyết định của Khoa, cách vận hành, mở sandbox đọc log không cần hỏi (01/12)"
metadata:
  node_type: memory
  type: project
  originSessionId: 002f765c-d667-4ca2-b611-252cd3c8bf93
  modified: 2026-12-08T00:28:18.530Z
---

Bot GenBid dự phòng chạy trong Vercel Sandbox `genbid-bot` (project genset-pro-web, sin1, persistent). Chi tiết kỹ thuật, bẫy: `bot/sandbox/README.md`. Mã bật / dừng: `web/api/_sandbox.js`, `_wake.js`.

**Khoa quyết (17/11/2026):**
- Chạy THEO NHU CẦU, không 24/7: web có yêu cầu mà không máy Windows nào có nhịp tim 1 phút → web tự bật sandbox (hàm Vercel, OIDC). Rảnh 5 phút (tính từ việc CUỐI, `sandboxbusy`) hoặc máy Windows bật lại → web dừng. Tắt bằng xoá biến Vercel `SANDBOX_WAKE`. Trang nhắc đánh thức mỗi 30 s. Máy Windows chỉ nhận việc khi tim sandbox im 2 phút (giữ mốc này). Khoa 08/12: bot máy KhoaMiniPC để TẮT, Khoa dùng sandbox — đừng hỏi bật lại; cờ bot mới (vd GENBID_STD_CTL) phải truyền được vào sandbox.
- Mọi máy Windows ghi chung `botstatus/pc`; máy bản bot cũ ghi tim chậm → web bật sandbox thừa: cập nhật bằng `/update-bot`.
- KHÔNG dùng GitHub Actions cho sandbox (tốn phút, [[repo-public-khong-hoi]]). Sync theo lịch khi mọi máy tắt: Vercel Cron gọi `web/api/cron.js` 10:10 / 14:10 / 18:10 giờ VN, thứ Hai–thứ Sáu (Khoa 18/11; biến `CRON_SECRET` Khoa đặt).
- Snapshot giữ 5 năm; cache OCR đối chiếu HSDT (`Downloads/GenBid-HSDT/.ocr-cache`) không bao giờ xoá, mọi máy.
- Bot sandbox trả bằng gói tháng (`CLAUDE_CODE_OAUTH_TOKEN`, Khoa đặt). Gemini cho bản dịch: đăng nhập Google (agy) MỘT LẦN trong sandbox, không dùng API key; snapshot hết hạn thì đăng nhập lại.
- Claude không đặt / xoá token: Khoa tự làm. Khoa 17/11: không cần xoá secret GitHub / `GEMINI_OAUTH_CREDS`, thu hồi token, Repair KayenGram, bấm lại Gợi ý IB2600612866; Khoa 19/11 bỏ việc chạy thử Tìm thông số trên sandbox: đừng nhắc lại.
- Không ghi trạng thái tạm (bot máy nào bật / tắt) vào sổ hay bộ nhớ.

**Mở sandbox tự do** (Khoa 01/12/2026: "Anh cho em mở sandbox bất cứ lúc nào"): cần log / kiểm trạng thái thì cứ nối vào, không hỏi. Lệnh: `vercel sandbox exec genbid-bot --project genset-pro-web --scope team_8zB3fhM5zT83PRiLbjpUAWQw -- bash -lc '…'` (slug `khoanguyenminh6868-3812` ở `--scope` trả 403 với lệnh sandbox). Log ở `$HOME/genset-pro/genbid-bot-logs/` (`bot-YYYY-MM.log` giờ UTC, `run-*.log`, `sandbox.out`). Log hàm Vercel: `vercel logs --project genset-pro-web --scope khoanguyenminh6868-3812 --since … --json`. Vẫn KHÔNG `stop` khi bot sandbox đang làm dở (kiểm `running` ở `/api/requests?kind=bots`).

**How to apply:** thử sandbox: tạm dừng bot Windows (không dừng giữa lượt), chờ > 3 phút rồi Khoa bấm yêu cầu. Sửa `bot/genbid-hsmt/*` thì sandbox tự lấy main khi khởi động lại; bot đang chạy giữ mã cũ. Sổ tiền API: mỗi máy sổ riêng, web cộng qua `botstatus/api-<máy>`.

Liên quan: [[bot-ops]], [[git-workflow]].
