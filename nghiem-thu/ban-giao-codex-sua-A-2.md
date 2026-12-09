# Bàn giao nhóm A (sửa review Codex) — phiên Claude nối tiếp, 09/12/2026

Lý do: context quá ~45 % (nạp web/ + suppliers/CLAUDE.md nhiều lần). Cần phiên mới cho việc cuối.

## Đã xong (PR nháp, chưa merge)
- #1440 `fix/a-api` c4af51a7 — API + test: R015, R019, R021, R016–R018 (xoá migrate), test R095 / R117 / R118. Không sửa R004/R005/R006/R013/R020/R022/R023 (lý do trong PR).
- #1442 `fix/a-spec-norm` b177d48c — R308, R310, R311, R312; đo 163.048 thông số main↔nhánh khác 0. Sau merge đăng lại bản chuẩn.
- #1443 `fix/a-r024` cd64ae63 — schema.sql ghi docs theo vai trò; SQL trong mô tả PR, Khoa tự áp, KHÔNG áp Supabase.
- #1446 `fix/a-r321` 4d2420e4 — hsmttext bộ id `textSet`, đọc id cũ; web + genbid-sync + sync-pure + config-bot + Publish ps1. Chép sang genbid-hsmt\ CHỈ sau merge.

## Còn lại (một PR nháp, từ origin/main mới)
- Các điểm nên sửa nhỏ: #1391 N1–N4 (web Gợi ý PR 4) — đọc `nghiem-thu/soat-1391.md`; #1435 R330 (người dùng từ chối hộp thoại tải bị tính là lỗi) — đọc `nghiem-thu/soat-1435.md`. Gộp vào MỘT PR, test đỏ trên main / xanh trên nhánh. Mở PR xong: send_message @parent, cập nhật `trang-thai/codex-sua-A.md`, Sync.

## Bẫy mới
- Khôi phục mã bằng `git diff | Out-File -Encoding ascii` làm hỏng chữ có dấu → `git apply` lỗi. Dùng `git stash push -m <tag> -- <tệp>` + `stash apply <sha>`.
- Worktree `wt-a-api` đã dùng lại cho nhánh fix/a-r024, fix/a-r321 (đang ở fix/a-r321). Đừng xoá trước khi các PR merge.
- `web/test/fixtures.mjs` `writesOf` khớp tiền tố và có cả lần xoá (không `data`): lọc `w.data` khi tìm lần ghi cuối.
