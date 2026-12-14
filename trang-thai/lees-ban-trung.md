# lees-ban-trung (PDF đợt 3 phần A, a3: lees tờ nhiều bản + thay bảng tờ cũ)
- 2026-12-14 ~12:45 UTC: XONG. PR nháp **#1680** `pdf-dot-3/a3` (base `pdf-dot-3/a2`), đầu nhánh **11e98277** (14:00 UTC gộp a2 795dc944 = soát #1665: tờ 424 → a3 467; dữ liệu a3 chạy lại y nguyên; sửa test LEES_NO_MAKE xét đúng hai tờ ngoại lệ; top 30 đo ở e52daa57). CI đang chạy lại.
- Việc 1 `SAME_READ` lees: 102 tổ máy (không phải 103: LSP22S 404D-22G ↔ 404D22G một khoá); 3 nạp (LSYC), 99 có ô khác không nạp (72 khác số, 27 chỉ khác có / không ô).
- Việc 2 `REPLACE_OLD`: 40 / 40 trùng model + động cơ + tần số → thay; ô cũ: 299 mất (245 có nguyên văn trong tờ mới, leesLS chưa đọc nhãn đó), 3 đổi số, `LEES_DROP` +3 ô.
- Tờ leesLS 425 → 468. Test 3.327 / 0 lỗi, verify 0, spec-diff chỉ lees, quality qua, tab 0 lệch, 4.552 giá trị 0 thiếu nguyên văn.
- Top 30 (cả hai bên gộp main): 21 / 1.129 lượt đổi, 0 chưa giải thích (YND490D).
- Báo cáo `nghiem-thu/lees-ban-trung.md` + `.tsv` + `-top30.tsv`; script `nghiem-thu/pdf-dot-3-script/`.
- Bị chặn: send_message về phiên điều phối bị từ chối (phiên cloud không được nhắn vào phiên chạy trên máy Khoa) → báo qua tệp này.
- Chờ Khoa (3 câu, kèm đề xuất): 19 tổ máy một bản chứa trọn bản kia; 35 model hai tờ khác đuôi mã động cơ; mở rộng leesLS đọc voltage / speed / tiêu hao.
