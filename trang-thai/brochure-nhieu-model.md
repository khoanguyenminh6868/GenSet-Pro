# brochure-nhieu-model (Khoa 09/12 giao: A brochure nhiều model, B HD Hyundai Stroke)
- B XONG (cloud, 08/12): PR nháp #1386, +8 fact bore HD; 0 đổi hạng 1.
- 2026-12-09 16:45 (máy Khoa): A XONG, đã sửa theo soát #1418 (L1, N1–N3). PR nháp #1418 nhánh brochure-nhieu-model 62da4a49 (gộp main 2257be40). Không merge.
  Bộ đọc `brochure-ratings.mjs` + nạp 11 brochure hãng (baudouin 7001–7007, HD 7001–7002, perkins 7001, mitsubishi 7001), nguồn 7001+, không specTables.
  Sửa soát: −13 prime Mitsubishi "91% Load" (standby giữ), −33 prime HD 7001 (20 mã K / S), −2 prime mã "^" (7003), "/5a" → "/5" (3 mã). 1.130 → 1.082 số.
  Đo: verify 0 lỗi; spec-diff 0 bản ghi đổi; test 81/81 + brochure 12/12; top 30 874 gói / 993 lượt GIỐNG HỆT từng byte (0 đổi hạng 1).
  Bù công suất: 337 động cơ có số brochure, 316 trước chưa có (243 NCC chào, 73 chỉ tờ hãng); 21 đã có, 0 lệch > 3 %.
  Việc nhỏ Cummins "| Stroke mm |": XONG (makerConstCells nhận nhãn có mm, +dòng QSK50-G7 / QSK60-G6).
- Chưa nạp (lý do ở suppliers/CLAUDE.md + nghiem-thu/brochure-nhieu-model.md): Cummins, Baudouin 60 Hz card, FPT, MTU, Scania, Deutz, Kohler, brochure đầu phát.
- Không nhắn được phiên điều phối: công cụ send_message (claude-code-remote) đã bị gỡ khỏi phiên → báo ở đây.
