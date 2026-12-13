# Keypower OCR giai đoạn 2

- 2026-12-13T06:25Z: **lượt 18 đang chạy**. Lượt 17 (49074956516-1): 44 đọc / 42 nhận / 2 loại (4,5 %) / 2 không PDF; 407 ô (88 công suất) → **0 sai**. Dừng sát ngưỡng `coolAir` 0 / 16 (thiếu 5,7 > 5,6): 7 mất nhãn, 4 luật khoảng bỏ đúng, 4 tờ in số không đơn vị, 1 OCR lẫn — không ô sai, không đổi luật, xoá `_dung.json` chạy tiếp. Lượt 16: 45 / 43 / 2, 421 ô 0 sai.
- Lượt 14 dừng (gate) vì: 3 tờ "không thấy nhãn" p543 p552 p69 = mẫu tờ Cummins KHÔNG in hàng tỉ số nén (`compr` là khoá core; cùng mẫu p64, p546 đã soát 0 sai) + nhãn lạ `coolingsystemdesign`. Không ô sai, loại < 15 %, không đổi luật nhận số → chạy tiếp. Nhãn → commit `90b6ef75` vào **#1610** (kèm `enginewaterflowtoengine`, gặp 6 tờ), gộp nhánh chạy (`a890555b`).
- Câu 6 (đề xuất, không chặn): mẫu Cummins này còn gặp thì lượt có ≥ 3 tờ sẽ dừng lại vì `compr`. Đề xuất: `compr` ra khỏi `gate.core` (đếm theo `groups` như trường thường) hoặc thêm mẫu tờ này vào `gate.shapes`; chưa làm vì là đổi luật chốt kiểm.
- Câu 5 XONG: #1610 (numVote, `--revote` +140 ô nhận, 0 đổi, soát mắt 142 ô 0 sai; p99 bỏ engPrime 236 + engStandby 213 vì tờ in PRP > ESP).
- #1603 ĐÃ MERGE (05:58Z). **#1610** chờ review / merge: đã gộp main (xung đột `suppliers/CLAUDE.md` gỡ, giữ cả hai đoạn), đầu mới `1a5d22aa`.
- Tổng: 17 / ~19 lượt, 775 tờ đọc, 727 nhận; lượt 10–17: 3604 ô soát, 0 sai. Hàng đợi còn ~96 trang (968 − 872 đã có kết quả).
- NỢ (cuối đợt): hàng nước động cơ, nhiệt độ khí xả, tốc độ piston, công suất đề nhiều máy đề, `Cooling system design` khối khác vào khung.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối bị từ chối: chỉ báo qua tệp.
