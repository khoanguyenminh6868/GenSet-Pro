---
name: codex-cli
description: "Gọi Codex CLI cho việc dài (review code...): script tự chờ reset token / mất mạng rồi resume, chạy nền tách phiên, sandbox Windows, cách kiểm trạng thái"
metadata:
  node_type: memory
  type: reference
  originSessionId: 6dd2b4b3-a212-4a81-a334-618054c1e7a5
  modified: 2026-12-07T12:52:18.258Z
---

Rút từ đợt Codex review toàn bộ mã nguồn 27/11–01/12/2026 (Khoa yêu cầu: model Astra, effort medium, hết token thì tự chạy tiếp, xuất ra tệp, phiên Claude không làm gì thêm cho tới khi Khoa hỏi).

**Model mặc định: `gpt-6.3-astra`** (Khoa 13/12/2026 "codex nay đã có model astra 6.3, cập nhật sang model này"); cần codex-cli ≥ 0.177.4 (0.172.0 báo "not supported when using Codex with a ChatGPT account"). Model mới không gọi được → `npm install -g @openai/codex@latest` trước khi kết luận là chưa có. Model Codex không ghi `-Effort` thì chạy mức low.

**Script:** `C:\Projects\GenSet Pro\genbid-work\codex\Invoke-CodexRetry.ps1` (ngoài git, chỉ máy này). Tham số: `-PromptFile` (bắt buộc), `-WorkDir`, `-Model`, `-Effort`, `-SessionId` (chạy tiếp phiên cũ), `-ProgressFile` (còn dòng `[ ]` thì resume tiếp, 3 lượt không tiến triển thì dừng mã 2), `-MaxWaits` (mặc định 10, việc dài đặt 100). Hết giới hạn 5 giờ / tuần → chờ tới giờ reset rồi `codex exec resume`; mất mạng → thử lại mỗi 5 phút, tối đa 100 lần liền; lỗi khác → dừng.

**Cách dựng một việc** (mẫu: `genbid-work\codex\review-2026-11-27\`: `task.txt`, `resume.cmd`):
1. Thư mục riêng `genbid-work\codex\<việc>-<ngày>\`; mã chép sạch bằng `git archive origin/main | tar -x -C src` (không lẫn token / tệp trạng thái, không đụng checkout bot).
2. `task.txt`: không sửa `src`; liệt kê hết tệp vào `PROGRESS.txt` dạng `[ ]`, làm từng lô, ghi ngay kết quả vào tệp kết quả (đứt giữa chừng không mất).
3. `start.cmd` gọi script, `>> run.log 2>&1`, thêm dòng `echo Finished ... exit code %errorlevel%`.
4. Chạy nền tách khỏi phiên Claude: `Invoke-CimMethod -ClassName Win32_Process -MethodName Create` gọi `cmd.exe /c` tệp .cmd, ShowWindow=0. Sau khi có `thread_id`, tạo `resume.cmd` có `-SessionId` + `-ProgressFile` và xoá `start.cmd` (chạy lại là mở phiên mới).
5. Kiểm trong 2–3 phút đầu rằng `run.log` có `command_execution` chạy được và `PROGRESS.txt` đã ghi.

**Bẫy:**
- Windows không đặt `-c windows.sandbox=unelevated` thì `workspace-write` thành read-only, mọi lệnh "rejected: blocked by policy" mà vẫn thoát mã 0 (script đã đặt sẵn). `~/.codex/config.toml` không bị sửa.
- Báo hết token có dạng "try again at 2:00 PM" / "at Dec 2nd, 2026 8:24 AM"; giờ reset chính xác ở `resets_at` trong `~/.codex/sessions/**/rollout-*<thread_id>.jsonl`, chỉ lấy bản ghi `"limit_id":"codex"`.
- Mã thoát 0 không có nghĩa là xong: Codex hay tự kết thúc lượt giữa chừng → phải dùng `-ProgressFile`.
- Khoa reset giới hạn bằng tay hay mua thêm credit: tiến trình đang ngủ vẫn chờ giờ cũ → dừng đúng tiến trình của mình rồi chạy lại `resume.cmd`.
- Máy khởi động lại / đăng xuất là mất tiến trình (ngủ thì chỉ tạm dừng). Chạy lại `resume.cmd` sau khi chắc không có tiến trình nào đang chạy.
- `run.log` bị xuống dòng và lỗi font nhẹ do PowerShell 5.1; lọc bằng `^(Usage limit|Turn ended|Connection failure|Codex failed|Stopped|Finished)`.

**Hỏi "xong chưa":** đếm `[x]` / `[ ]` trong `PROGRESS.txt`, xem dòng trạng thái cuối trong `run.log`, tiến trình `Invoke-CodexRetry` còn sống không, `used_percent` / `resets_at` trong rollout. Phát hiện của Codex phải kiểm lại với mã trước khi đề xuất sửa ([[kiem-cheo-toan-bo]]).

**Mức tiêu thụ đo được** (gói Plus, medium): một cửa sổ 5 giờ chạy chừng 10–15 phút, đọc 0,5–1,3 MB mã, ăn chừng 15 % giới hạn tuần.
