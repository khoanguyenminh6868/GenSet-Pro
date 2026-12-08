# to-hang-ban-chuan — cập nhật 2026-12-08 12:15Z
- #1361 đã merge (soát ĐẠT). Việc tiếp N1–N3 của `soat-1361.md`: PR #1366 NHÁP (nhánh `to-hang-n1-n3` 8ee87933).
- N1 cặp bore HD mang "mm" (0 mục đổi hôm nay: #1357 cb5460ee đã bỏ dòng Stroke; giữ cho ca sau, có test); N2 dropspec `altPhase` gfe-power n1038 S1L2-R1 (luật tờ hãng Khoa 07/12); N3 lọc engPrime / engStandby.
- Bản chuẩn A↔B và C↔D: đúng 1 mục mất (alternator:S1L2R1 phases 3, gfe-power). spec-diff 2 bản ghi (altPhase cùng dòng). Test 2.457 / 0 lỗi, verify 0, quality không xấu.
- Top 30: A↔B 22 lượt, 24 dòng −3 (uleengen / fdk-energy có đầu phát S1L2-R1: mất +3 loại thông số pha), 0 ra / vào; C↔D 0 lượt. Bảng `nghiem-thu/to-hang-n1-n3-top30.tsv`.
- #1366 ĐÃ MERGE (12:11Z). Việc to-hang-ban-chuan + N1–N3 XONG. Sau merge: workflow đăng lại bản chuẩn (dấu readers đổi). Không còn việc dở.
