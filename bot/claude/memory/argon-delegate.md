---
name: argon-delegate
description: "Gemini 4 Argon qua OpenRouter: CHỈ gọi khi Khoa bảo; default Claude tự làm. Quy trình tiết kiệm, script, giá, bẫy."
metadata:
  node_type: memory
  type: feedback
  originSessionId: 502fc1b2-d0ac-4c6f-a0d7-380269edf2f2
  modified: 2026-12-08T17:09:16.764Z
---

**Quy tắc gốc (Khoa 13/11/2026):** mặc định Claude tự làm việc; chỉ gọi Gemini 4 Argon khi Khoa nói muốn gọi ("gọi Argon", "giao cho Argon"). Không tự giao, không tự đề xuất giao trừ khi Khoa hỏi.

**Cách gọi:** OpenRouter, model `google/gemini-4-argon`, key ở biến môi trường User `OPENROUTER_API_KEY` (Khoa đã `setx`; trong phiên cũ phải nạp từ `[Environment]::GetEnvironmentVariable('OPENROUTER_API_KEY','User')` vào từng lệnh). Không đưa key vào chat, repo hay log. Script: `C:\Projects\GenSet Pro\genbid-work\argon\delegate.mjs` (đầu tệp có cách dùng; có `--dry` để ước chi phí không tốn tiền; ghi `argon-cost.log` cạnh nó).

**Giá (13/11/2026, USD/triệu token vào/ra):** Argon 2/10 (đã đối chiếu chi phí thật), Hydrogen 1.5/7.5; bản `:batch` rẻ bằng nửa (chưa thử, có thể chậm). Một lượt viết 11 test tốn $0.032.

**Chỉ giao khi tiết kiệm thật:** đầu ra DÀI và cơ học (tệp test, tài liệu, chuyển đổi hàng loạt, dữ liệu mẫu). Việc sửa ngắn, đổi kiến trúc, bẫy nhiều tệp: Claude tự làm vì phải đọc lại đầu ra nên giao không lợi.

**Quy trình rẻ nhất:**
1. Đầu vào tối thiểu: chỉ tệp nguồn cần (`--ctx`), không cả repo; script dừng khi >60 000 ký tự trừ `--force`. Tệp ngữ cảnh đặt trước, brief sau (lượt lặp có thể trúng cache).
2. Mỗi lượt MỘT tệp đầu ra nguyên vẹn, không bắt viết diff (diff do model viết hay hỏng); `--max-tokens` vừa đủ (mặc định 8000); thấy `finish=length` là bị cắt.
3. Brief ≤ 15 dòng: mục tiêu, phong cách theo tệp mẫu, danh sách ca phải phủ, "chỉ trả nội dung tệp". Bắt model tự tính kỳ vọng bằng tay, không sao chép biểu thức của hàm đang test.
4. Chạy `--dry` trước nếu ngữ cảnh lớn.
5. Kiểm thay vì tin: đọc đầu ra, chạy test; với test thì phá cố ý hàm gốc ở vài chỗ (sed rồi `git checkout`) xem test có bắt không. Chỉ đọc phần cần, không đổ cả diff vào ngữ cảnh.
6. Làm trong worktree `wt-*` theo [[git-workflow]]; PR ghi rõ tệp do Argon soạn và đã kiểm cách nào. Không lệ thuộc mô tả của model.

**Review mã (13/11/2026, Khoa bảo thử):** cả mã nguồn (~2,2 MB, 7 nhóm, `cat -n`, `--force`) tốn $1,80, 40 phát hiện: 7 lỗi đáng sửa (đã sửa), 17 nhẹ, 16 sai dù gắn "chắc". Dùng như bước SÀNG, mỗi phát hiện kiểm bằng grep / chạy thử trước khi báo hay sửa; đừng tin nhãn "Độ chắc"; đòi trích mã nguyên văn.

**Bẫy:** `agy` (Antigravity CLI) không dùng được Argon cho key này: gói Free của key Gemini trực tiếp có hạn mức 0 cho Argon, và đăng nhập `agy` chỉ hiện nhóm Free/Plus (Claude 4.6 và GPT-OSS bị gỡ 18/11/2026). OpenRouter chỉ là API chat, không có agent đọc/sửa tệp. PowerShell 5.1 làm mất dấu nháy kép khi truyền JSON cho lệnh ngoài → đưa JSON qua tệp.

**agy cào datasheet (Khoa 08/12):** "nhờ agy" = Antigravity CLI (`agy -p … --model gemini-4-hydrogen-medium --print-timeout 0s`, có search_web, đăng nhập sẵn); dùng thay Codex khi Codex hết hạn mức. Khoa 08/12 CHO PHÉP Claude tự chạy agy với `--dangerously-skip-permissions` (+ `--add-dir genbid-work\datasheet-hang`) cho việc tìm datasheet; khuôn: `genbid-work\agy\datasheet-lo<N>\` (TASK.md, PROGRESS.txt `[ ]/[x]`, ket-qua-agy.tsv, TONG-KET.txt). Bẫy: agy hay kết luận "không thấy" hàng loạt theo catalog hãng → TASK phải bắt tìm TỪNG model và ghi truy vấn đã thử; chạy nền từ phiên Claude thì đóng phiên / app có thể dừng agy — chạy lại đúng lệnh, agy làm tiếp từ dòng `[ ]`. Hạn mức agy tính RIÊNG cho từng model (08/12: medium + low hết "Individual quota reached", high vẫn chạy) → dùng `genbid-work\agy\Invoke-AgyRetry.ps1 -Dir <lô>`: hết hạn mức thì đổi model (medium → high → xhigh → low), hết cả thì chờ reset. Lô 4 (08/12): dù TASK bắt tìm từng model, một lượt agy dài vẫn làm gọn ~2.450 dòng cuối bằng grep tờ đã tải + ghi chú chung theo hãng → lô 5 TASK bắt mỗi lượt chỉ 15 dòng, ghi nguyên văn từng truy vấn có mã model; chạy `-Validate` để script trả dòng "none" có ghi chú thiếu mã model về `[ ]`. Một lượt agy có thể treo ("root agent idle; waiting for 1 background task") → `-RunMinutes 30` (mặc định) dừng lượt quá giờ. Kết quả agy luôn phải qua phiên KIỂM từng dòng trước khi nạp (lô 4: 248 / 695 đạt; 95 câu trích agy không nguyên văn). agy trả lời câu thử ngắn KHÔNG có nghĩa là còn hạn mức: 12/12 medium / low trả "OK" nhưng chạy lô thật báo 429 ngay; xem giờ reset trong run.log.

Liên quan: [[orchestrator-delegate-by-model]] (giao session con theo model Claude, khác với đường này).
