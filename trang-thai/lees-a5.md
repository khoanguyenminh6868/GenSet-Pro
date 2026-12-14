# lees-a5 (PDF đợt 3 phần A, a5: công suất 14 tờ lees lệch dòng)
- 2026-12-14 ~18:00 UTC: XONG. PR nháp **#1705** `pdf-dot-3/a5` (base main f7b34c49), đầu nhánh **698b40d9**. CI xanh.
- 10 / 14 tờ đọc được công suất qua `LEES_POWER` (dòng nguyên văn từng tờ): 5 hai mức, 5 chỉ standby (tờ không in prime; LSSM2500S3 thiếu kVA prime). 4 tờ để trống: LSP70S3-6 (71 ↔ tên 70), LSP88S3-E / LSP200S3-E (ô lệch thứ tự), LSIM650S3 (hai mức bằng nhau).
- Trước ↔ sau mọi giá trị lees: 0 đổi, 0 mất, +30 ô công suất; tab-to-may-so 0 lệch; top 30: 0 / 1.129 lượt đổi.
- Báo cáo `nghiem-thu/lees-a5.md`; câu hỏi `cau-hoi/lees-a5.md` (3 câu, không chặn).
- Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên chạy trên máy Khoa) → báo qua tệp này, không lách.
