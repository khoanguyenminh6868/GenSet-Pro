- 2026-12-01 (UTC): XONG phần mã Q1 phần 1, PR NHÁP #1282 (nhánh `buoc-5-q1`, đầu nhánh 49c197d9), không merge.
- Đã làm: dấu `spec_std` `meta:current` (spec-stamp.mjs + 2 bước workflow), API `specstd?meta=1|head` + `requests kind=specstd-meta`,
  luật chung `stampCheck` / `READERS` (có web/spec-std.js), màn Thông số khác dấu → đường cũ cả màn + dòng ghi rõ,
  `stamp-gate.mjs` (bot: readers, chờ 20 phút, NCC bỏ) CHƯA nối vào lượt.
- `candidates` KHÔNG đổi (so JSON main ↔ nhánh trên toàn cn/, 32 lượt: giống từng byte) → không cần đo top 30; không cần update-bot.
- Test: stamp 12/12, API 40/40, Playwright 22/22, cand-* + liên quan 217/217, verify 0 lỗi.
- Báo cáo: `nghiem-thu/buoc-5-q1.md`.
- Chờ Khoa: (1) cùng dấu mà model không có số: giữ đường cũ (đề xuất) hay để trống; (2) bot hết hạn mà mã đọc khác / writing:
  đề xuất chạy đường cũ + ghi rõ, không dừng; (3) READERS tính bao đóng import thay danh sách tay (đề xuất, PR sau).
- Không bị chặn.
