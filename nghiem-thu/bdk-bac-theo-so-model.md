# Lỗi CHƯA SỬA: Gợi ý xếp bậc bộ điều khiển theo SỐ model (ghi 08/12/2026, phát hiện khi đo #1356)

- Chỗ lỗi: `CM.ctlStep` (`suppliers/ctl-module.mjs`) lấy hai chữ số đầu của mã làm bậc (DSE55xx < 73xx). Đây là suy luận từ cách đặt tên,
  không có tài liệu hãng nào xếp bậc. `ctlLowTwinOf` (config-bot.mjs) dùng bậc đó để sinh bản sao "bộ thấp nhất đủ yêu cầu".
- Hậu quả: DSE5510 là mô-đun hoà đồng bộ / chia tải nhưng bị coi thấp hơn DSE7320, nên được gợi ý làm bản "rẻ hơn" cho gói không đòi hoà.
- Ví dụ (kết quả Gợi ý đã lưu, khi hồ sơ Deep Sea có tờ DSE5510): IB2600612866 (CAT C1.1 và 403A-11G1: thêm bản sao DSE5510),
  IB2600613475 (403A-15G2, 4DW81-23D, 4TNV88-GGE: thêm bản sao DSE5510, thay bản sao HGM4020T).
- Hiện tại: tờ DSE5510 đã bỏ khỏi #1356 nên chưa xảy ra; nạp lại tờ đó (hay tờ bộ hoà đồng bộ số nhỏ khác) thì lỗi quay lại.
- Chưa quyết cách sửa (việc riêng, không sửa trong PR nạp dữ liệu). Hướng để cân nhắc: không cho bộ loại "sync" làm bản thấp hơn khi HSMT
  không đòi hoà đồng bộ.
