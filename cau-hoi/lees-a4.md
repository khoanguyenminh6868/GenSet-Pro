# lees-a4 (PR #1688, báo cáo nghiem-thu/lees-a4.md)
- [ ] C1 | không chặn | 5 tờ lees LSDS / LSM: bảng tờ cũ chữ Hán ghi kích từ "无刷自励" (tự kích), tờ mới cùng tổ máy in "Brushless, Permanent-Magnet," (PMG); a4 giữ số tờ mới — được không? | giữ số tờ mới (nguyên văn nguồn mới nhất, không ghép hai nguồn)
- [ ] C2 | không chặn | Thêm trường tiêu hao 25 % tải (`fuel25`) vào spec-fields? 244 tờ leesLS in ô này, a4 chưa đọc vì chưa có trường | chưa cần (Gợi ý cấu hình không dùng); nếu cần thì duyệt trường mới, PR riêng
- [ ] C3 | không chặn | 14 tờ lees còn thiếu công suất (ô kW lệch kiểu "| Standby | 160" không có chữ kW cùng dòng, vd. LSC200S3-E): đọc theo thứ tự trang như LSV715S3-E? | không đọc (số không kèm đơn vị trên dòng, dễ nhầm); chờ OCR / tờ khác
