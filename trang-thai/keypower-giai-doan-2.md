# Keypower OCR giai đoạn 2

- 2026-12-13T04:58Z: **lượt 14 đang chạy** (`617dde12`). Câu 5 XONG: PR nháp **#1610** (`08a92d22`; numVote engPrime / engStandby, `--revote`, ô NA/1500 không có số) gộp vào nhánh chạy (`7d2ffa67`), `--revote` dữ liệu (`956b14e7`): 0 ô đổi, +140 ô nhận, soát mắt 142 ô → **0 sai**.
- Ngoại lệ cần biết: p99 mất engStandby 213 — engPrime mới 236 > 213, luật có sẵn PRP ≤ ESP bỏ cả hai; ảnh xác nhận TỜ in đúng 236 / 213 (tờ tự mâu thuẫn). Không đổi luật.
- Lượt 13 (49060508499-3): 41 / 39 / 2 loại, 441 ô 0 sai; tính lại với #1610: engStandby 28 / 37, không dừng.
- PR chờ review / merge: **#1603** (thử lại lỗi mạng, `1fd9b4f4`, CI xanh), **#1610**. Hai PR cùng sửa `suppliers/CLAUDE.md` + `ocr-sheets-run.mjs`: merge cái sau cần gộp tay `suppliers/CLAUDE.md` (giữ cả hai đoạn; đã làm vậy trên nhánh chạy).
- Lỗi mạng: chạy lại sau 12 phút, không giới hạn, dừng khi > 3 giờ không đọc được tờ (mốc 04:10Z).
- Tổng: 13 / ~19 lượt, 600 tờ đọc, 562 nhận; lượt 10–13 1885 ô 0 sai. Chi tiết `nghiem-thu/keypower-giai-doan-2.md` (+ `.tsv`).
- Việc 3: 101 trang không ghi Hz = 0 tổ máy; p1146 p1147 máy phát gas.
- NỢ (cuối đợt): hàng nước động cơ, nhiệt độ khí xả (hai cách viết), tốc độ piston, công suất đề nhiều máy đề vào khung.
- Chờ: xoá tay `tmp/keypower-crops-*` (gồm `-power-49068004559-1`), `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối bị từ chối: chỉ báo qua tệp.
