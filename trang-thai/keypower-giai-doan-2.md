# Keypower OCR giai đoạn 2 — phần 1 (sửa S1–S4 soát lần 3 #1494)

- 2026-12-12T15:35Z: phần 1 XONG, **#1522 ĐÃ MERGE** (merge `47d770ffe1f66fd8771a8fcfda845711ba4050aa`). DỪNG chờ điều phối nhắn phần 2. Chưa chạy OCR, chưa `--rejudge`.
- Đầu nhánh `fix/ocr-gate-s1-s4` lúc merge: `7f247aecd70766bf044b49fbe49b882912f266a4`; CI suppliers / server XANH.
- S1 tệp chặn ghi trước `_gate-*`; S2 dừng theo nhóm: in ở ≥ 8 tờ của nhóm, thiếu > max(**80 %** kỳ vọng nhóm, 3σ nhóm) (điều phối chọn 0,8); S3 `_gate-<run>.json` có sẵn → `-2`, `-3`, workflow lượt = `run_id-run_attempt`; S4 xoá `.part` trước kiểm tệp chặn + trước `git add`.
- Test `suppliers/ocr-sheets-s1s4.test.mjs`: bỏ từng phần (6) đều đỏ. Cả bộ 2.793 test 0 lỗi; verify 0 lỗi.
- Đo (2.000 lượt rút từ 48 tờ mốc, mã đã merge): dừng oan thêm vì luật nhóm 2,9 % (48 tờ) / 1,6 % (94 tờ); một nhóm mất 100 % ô dừng ở 146 / 154 cặp trường × nhóm.
- Lưu ý phần 2: workflow chạy mã của chính nhánh `ocr/keypower-run` → phải gộp main (≥ 47d770ff) vào nhánh đó trước `--rejudge` / lượt đầu.
- Bị chặn: `send_message` về điều phối bị từ chối (elevated_session_untrusted_device); điều phối nhắn được vào phiên này (session_011tAj4MpNM3ttcWaUu6CmJg).
