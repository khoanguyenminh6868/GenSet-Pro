# Keypower OCR giai đoạn 2 — phần 1 (sửa S1–S4 soát lần 3 #1494)

- 2026-12-12T14:31Z: phần 1 XONG, DỪNG chờ điều phối soát / merge. Chưa chạy OCR, chưa `--rejudge`, chưa đụng `ocr/keypower-run`.
- PR NHÁP **#1522**, nhánh `fix/ocr-gate-s1-s4`, đầu nhánh `3433f185f39d198daac8bc251e273b927d70fb62` (từ main fae41787).
- S1 tệp chặn ghi trước `_gate-*`; S2 dừng theo nhóm: in ở ≥ 8 tờ của nhóm, thiếu > max(50 % kỳ vọng nhóm, **3σ** nhóm); S3 `_gate-<run>.json` có sẵn → `-2`, `-3`, workflow lượt = `run_id-run_attempt`; S4 xoá `.part` trước kiểm tệp chặn + trước `git add`.
- Test `suppliers/ocr-sheets-s1s4.test.mjs`: bỏ từng phần (6) đều đỏ. Cả bộ 2.793 test 0 lỗi; verify 0 lỗi. Test cũ c1c2 đổi 1 ca (10 tờ cùng nhóm mất hết dầu: nay dừng).
- Chặn 3σ là THÊM so với brief: đúng chữ "> 50 % kỳ vọng nhóm" thì 77 % lượt 48 tờ (61 % lượt 94 tờ) rút từ mốc dừng oan; có 3σ 9 % / 7 %; 80 %+3σ 2,9 % / 1,6 %. Cả ba biến thể 3σ bắt 146 / 154 ca "một nhóm mất 100 % ô" (bảng trong PR).
- Câu chờ quyết: `GROUP_SHARE` 0,5 (đang để) hay 0,8. Đề xuất 0,8 + 3σ (ít dừng oan hơn 3 lần, bắt lỗi mất hết ô như nhau).
- Bị chặn: `send_message` về điều phối session_011tAj4PjqoKhorAt48WnvbA bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn phiên chạy trên máy Khoa); không lách, báo qua tệp này. Phần 2 chờ điều phối nhắn (vào phiên session_011tAj4MpNM3ttcWaUu6CmJg).
