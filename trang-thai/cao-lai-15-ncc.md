# cao-lai-15-ncc — cào lại 15 NCC nhóm 2–10 (cao-thieu-ncc)
- 2026-12-12 ~12:50 UTC: XONG. 4 lượt Actions (48964093190 / 94712 / 96378 / 98028, nhánh thử `thu-cao/15ncc-g1..g4`, không PR), 0 × 401 / 403 / 429 / CAPTCHA.
- PR nháp, CI xanh, không merge: #1500 koten (+15 model; powerpack không đổi) đầu a32ab376 · #1504 zhengchi / elitech / ettes (+606) d89b15ef · #1503 acepow / bobig / aoke (+514) 4a3257a9 · #1506 powerzoo / yongcai / genlitec / jiuan (+981) 47c48db6 · #1511 sửa `model-makes.test` 94ad1336 (base của #1503 / #1504 / #1506).
- Kết quả: +2.116 model, 0 bản ghi / model / thông số / công suất / Hz mất so với main; cách "giữ trang cũ, chỉ thêm trang mới" (cào nguyên làm lệch ngoại lệ / test theo số nguồn).
- Không đổi: powerpack (126 trang máy là đủ), eastern-lion (trang mới chỉ /zh/), pingchang (0 bảng, không mã lỗi), camda (ít dòng hơn).
- Top 30 do-gop 995 lượt: đổi tập 8 / 321 / 728 / 707 (#1500 / #1504 / #1503 / #1506), lượt đổi không có NCC của PR đều chung khoá động cơ trừ 5 của #1504.
- Báo cáo: `nghiem-thu/cao-lai-15-ncc.md` + `.tsv`. Bẫy mới ghi `suppliers/CLAUDE.md` (#1500).
- Chờ Khoa: (1) duyệt cách giữ trang cũ + thêm trang mới; (2) ngoại lệ dung tích AOKE-H55 / ZCDL-H55 (WP4D66E200 6.23 L ghi sai); (3) thứ tự merge #1511 → 4 PR dữ liệu.
- Bị chặn: `send_message` về phiên điều phối bị từ chối (elevated_session_untrusted_device: phiên cloud không được nhắn vào phiên trên máy Khoa) → báo bằng tệp này; nhánh thử `thu-cao/15ncc-g1..g4` cần xoá tay. Tiến trình nền: không còn.
