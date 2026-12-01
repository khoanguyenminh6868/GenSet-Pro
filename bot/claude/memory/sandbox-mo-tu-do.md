---
name: sandbox-mo-tu-do
description: "Khoa 01/12/2026: Claude được mở / nối vào Vercel Sandbox genbid-bot bất cứ lúc nào (đọc log, kiểm tra), không cần hỏi"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 688bc039-9d47-4f8f-ac1e-f7b5cf56c119
  modified: 2026-11-30T23:47:37.090Z
---

Khoa 01/12/2026 (khi điều tra IB2600601829 không được phân tích): "Anh cho em mở sandbox bất cứ lúc nào".

**Why:** log bot sandbox (`$HOME/genset-pro/genbid-bot-logs/sandbox.out`, `bot-YYYY-MM.log`) chỉ đọc được khi nối vào sandbox; trước đó em ngại vì nối vào là bật lại phiên (tốn phút) nên dừng điều tra giữa chừng.

Lệnh chạy được (01/12/2026): `vercel sandbox exec genbid-bot --project genset-pro-web --scope team_8zB3fhM5zT83PRiLbjpUAWQw -- bash -lc '…'` (slug `khoanguyenminh6868-3812` ở `--scope` trả 403 với lệnh sandbox). Log ở `$HOME/genset-pro/genbid-bot-logs/` (`bot-YYYY-MM.log` giờ UTC, `run-*.log`, `sandbox.out`); thư mục `genbid-work/ai-*` bị xoá sau lượt.

**How to apply:** cần log / kiểm trạng thái bot sandbox thì cứ `vercel sandbox exec` / `connect` (hoặc Vercel MCP), không hỏi. Vẫn KHÔNG `stop` khi bot sandbox đang làm dở ([[vercel-sandbox]]). Log hàm Vercel (không cần mở sandbox): `vercel logs --project genset-pro-web --scope khoanguyenminh6868-3812 --since … --until … --json` (chỉ dòng console).
