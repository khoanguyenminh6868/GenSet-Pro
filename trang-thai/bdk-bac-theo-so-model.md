# bdk-bac-theo-so-model — trạng thái
- 2026-12-11 05:40 UTC: XONG sửa xếp bậc (ctlRank) + nạp lại tờ DSE5510, 4310/20, 4410/20, 4510/20 đời cũ. Khoa 05:17Z: GIỮ CẢ BA LUẬT.
- 2026-12-11 07:10 UTC: thêm luật (d) đọc cột trái tờ hai cột (Khoa hỏi 06:45Z): DSE4320 / 4420 / 6020 ra AMF, DSE8810 / 8910 ra hoà, loại cũ 0 đổi.
- 2026-12-11 08:10 UTC: Khoa 07:35Z "3 kiểu, DSE7220 ghi tay": đọc thêm 3 kiểu dàn chữ + DSE7220 ghi tay, 15 model thêm loại, loại cũ 0 đổi.
- PR NHÁP #1466, nhánh `bdk-bac-theo-so-model`, đầu `6127b3b360674b4d935318becdee55a4e7517af2` (gốc main ab1b667). Không merge.
- Test suppliers 2.627 pass / 0 fail; verify 0 lỗi; mọi bản ghi BĐK 0 mất, chỉ thêm cho 7 model nạp lại.
- Top 30 thu nhỏ (3 HSMT thật + 60 gói giả, --bidhist tự dựng) 0 đổi; 6 Gợi ý đã lưu trong fixtures 0 đổi (đo lại sau luật d).
- CÒN: top 30 đủ ~990 gói + Gợi ý đã lưu IB2600612866 / 613475 trên web → cần phiên môi trường GenSet-Cloud (luồng này không vào được web).
- Báo cáo: nghiem-thu/bdk-bac-theo-so-model-sua.md.
