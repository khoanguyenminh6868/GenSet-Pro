# Keypower OCR giai đoạn 2

- 2026-12-13T06:36Z: **lượt 19 đang chạy** (còn ~50 trang trong hàng đợi). Lượt 18 (49076283901-1): 44 đọc / 43 nhận / 1 loại (p289 oan) / 2 không PDF; 397 ô (88 công suất) → **0 sai**, không dừng. Lượt 17: 44 / 42 / 2, 407 ô 0 sai (dừng sát ngưỡng coolAir, không ô sai, chạy tiếp).
- Lượt 14 dừng (gate) vì: 3 tờ "không thấy nhãn" p543 p552 p69 = mẫu tờ Cummins KHÔNG in hàng tỉ số nén (`compr` là khoá core; cùng mẫu p64, p546 đã soát 0 sai) + nhãn lạ `coolingsystemdesign`. Không ô sai, loại < 15 %, không đổi luật nhận số → chạy tiếp. Nhãn → commit `90b6ef75` vào **#1610** (kèm `enginewaterflowtoengine`, gặp 6 tờ), gộp nhánh chạy (`a890555b`).
- Câu 6 (đề xuất, không chặn): mẫu Cummins này còn gặp thì lượt có ≥ 3 tờ sẽ dừng lại vì `compr`. Đề xuất: `compr` ra khỏi `gate.core` (đếm theo `groups` như trường thường) hoặc thêm mẫu tờ này vào `gate.shapes`; chưa làm vì là đổi luật chốt kiểm.
- Câu 5 XONG: #1610 (numVote, `--revote` +140 ô nhận, 0 đổi, soát mắt 142 ô 0 sai; p99 bỏ engPrime 236 + engStandby 213 vì tờ in PRP > ESP).
- #1603 ĐÃ MERGE (05:58Z). **#1610** chờ review / merge: đã gộp main (xung đột `suppliers/CLAUDE.md` gỡ, giữ cả hai đoạn), đầu mới `1a5d22aa`.
- Tổng: 18 / ~19 lượt, 819 tờ đọc, 770 nhận; lượt 10–18: 4001 ô soát, 0 sai. Hàng đợi còn ~50 trang (968 − 918 đã có kết quả).
- NỢ (cuối đợt): hàng nước động cơ, nhiệt độ khí xả, tốc độ piston, công suất đề nhiều máy đề, `Cooling system design` khối khác vào khung.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối bị từ chối: chỉ báo qua tệp.
