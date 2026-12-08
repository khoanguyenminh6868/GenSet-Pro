# Nạp tờ hãng 08/12 (to-hang-0812)

**Kết luận:** hai PR nháp, chờ điều phối soát. PR 1 xong đủ phép đo; PR 2 còn chờ đo top 30.

- PR 1 https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1356 (nhánh `to-hang-0812`, 86c7a9eb): hãng đã có hồ sơ.
- PR 2 https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1357 (nhánh `to-hang-0812-hang`, 49a72b2f), xếp chồng trên PR 1: merge PR 1 trước rồi đổi base về `main`.

## Số liệu
- Lô Codex 207 tờ: 189 đạt, 18 không. Lô agy 54 tờ: 52 đạt, 2 không (4016TAG1A là tờ tổ máy FG Wilson; ECO46-2L là trang phụ tùng).
- PR 1 nạp 41 tờ (15 BĐK Deep Sea / Datakom, 11 đầu phát Stamford, 15 động cơ Perkins).
- PR 2 nạp 20 tờ; hồ sơ mới `cummins-engines` (4), `rehlko-controls` (2), `mitsubishi-engines` (6); thêm `perkins` (5), `hd-hyundai-infracore` (3).
- Cả hai: verify 0 lỗi, test liên quan xanh (178 / 159), spec-diff 65.312 bản ghi 0 đổi / mất / thêm. PR 2 không đổi bản chuẩn.
- Top 30 PR 1 (993 lượt): 115 lượt đổi, 31 đổi hạng 1; chỉ do điểm tăng ở đầu phát S0L2G1 +3, S1L2R1 +6, S1L2J1 +15. Từng dòng: `to-hang-0812-top30-pr1.tsv`. bidhist là bản sao tệp ngày 26/11.

## Câu cần Khoa quyết
1. PR 1 đẩy dòng dùng 3 đầu phát Stamford lên chỉ vì có thêm tờ hãng (+3 mỗi loại thông số). Đề xuất: chấp nhận, đây là luật chấm sẵn có; muốn bỏ thì làm việc riêng.
2. Nạp tờ DSE7310/20 đời cũ và đổi 3 test? Đề xuất: chưa.
3. Viết bộ đọc cho tờ html / md và tờ, brochure nhiều model (hơn 130 dòng đạt đang bỏ)? Đề xuất: giao việc riêng, làm Volvo Penta trước.
4. APM303 / APM403 đã lưu nhưng `catalog.js` chưa nhận tên APM. Đề xuất: thêm khi làm bộ điều khiển đợt sau.

Chi tiết từng tờ: `to-hang-0812.tsv` (cột `nguon` = codex / agy). Tờ Baudouin 4M06 nằm trong `specs-hold.json`; PowerCommand 3.3 là tờ quảng cáo; tờ Perkins trên scene7 của Caterpillar không kiểm được link từ perkins.com (403).
