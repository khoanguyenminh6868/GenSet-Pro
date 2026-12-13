# Keypower OCR giai đoạn 2

- 2026-12-13T05:30Z: **lượt 16 đang chạy** (`021409f6`). Lượt 15 (49070474602-1): 43 đọc / 40 nhận / 3 loại (7 %, đều đúng) / 3 không PDF; 386 ô (86 công suất) → **0 sai**, không dừng. Lượt 14 (49069210755-1): 43 / 40 / 3, 505 ô 0 sai.
- Lượt 14 dừng (gate) vì: 3 tờ "không thấy nhãn" p543 p552 p69 = mẫu tờ Cummins KHÔNG in hàng tỉ số nén (`compr` là khoá core; cùng mẫu p64, p546 đã soát 0 sai) + nhãn lạ `coolingsystemdesign`. Không ô sai, loại < 15 %, không đổi luật nhận số → chạy tiếp. Nhãn → commit `90b6ef75` vào **#1610** (kèm `enginewaterflowtoengine`, gặp 6 tờ), gộp nhánh chạy (`a890555b`).
- Câu 6 (đề xuất, không chặn): mẫu Cummins này còn gặp thì lượt có ≥ 3 tờ sẽ dừng lại vì `compr`. Đề xuất: `compr` ra khỏi `gate.core` (đếm theo `groups` như trường thường) hoặc thêm mẫu tờ này vào `gate.shapes`; chưa làm vì là đổi luật chốt kiểm.
- Câu 5 XONG: #1610 (numVote, `--revote` +140 ô nhận, 0 đổi, soát mắt 142 ô 0 sai; p99 bỏ engPrime 236 + engStandby 213 vì tờ in PRP > ESP).
- PR chờ review / merge: **#1603** (`1fd9b4f4`, thử lại lỗi mạng), **#1610** (đầu mới `90b6ef75`). Cùng sửa `suppliers/CLAUDE.md` + `ocr-sheets-run.mjs`: merge cái sau cần gộp tay `suppliers/CLAUDE.md` (giữ cả hai đoạn).
- Tổng: 15 / ~19 lượt, 686 tờ đọc, 642 nhận; lượt 10–15: 2776 ô soát, 0 sai.
- NỢ (cuối đợt): hàng nước động cơ, nhiệt độ khí xả, tốc độ piston, công suất đề nhiều máy đề, `Cooling system design` khối khác vào khung.
- Chờ: xoá tay `tmp/keypower-crops-*`, `ocr/keypower-powercrops` (proxy cấm xoá ref). `send_message` về điều phối bị từ chối: chỉ báo qua tệp.
