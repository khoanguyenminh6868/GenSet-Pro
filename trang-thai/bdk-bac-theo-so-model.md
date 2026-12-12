# bdk-bac-theo-so-model — trạng thái
- 2026-12-11 05:40 UTC: XONG sửa xếp bậc (ctlRank) + nạp lại tờ DSE5510, 4310/20, 4410/20, 4510/20 đời cũ. Khoa 05:17Z: GIỮ CẢ BA LUẬT.
- 2026-12-11 07:10 / 08:10 UTC: luật (d) cột trái tờ hai cột (DSE4320 ra AMF) + 3 kiểu dàn chữ, DSE7220 ghi tay: 15 model thêm loại, loại cũ 0 đổi.
- PR NHÁP #1466, nhánh `bdk-bac-theo-so-model`, đầu `6127b3b360674b4d935318becdee55a4e7517af2` (gốc main ab1b667). Không merge.
- Test suppliers 2.627 pass / 0 fail; verify 0 lỗi; mọi bản ghi BĐK 0 mất, chỉ thêm cho 7 model nạp lại.
- 2026-12-12 03:50 UTC (Khoa "đo gộp 1 lần"): bản gộp CHỈ ĐỂ ĐO #1466 + #1467 (5ff251b1) + #1468 (e435cd6a) so main ab1b667, không đẩy.
  Bản gộp test 2.641 / 0. Top 30 đủ 926 gói / 1.056 lượt (bản chụp bidhist 1.556 hồ sơ trong dau-vao/cyl-ky): giống từng byte.
  Thêm 63 gói thu nhỏ (có IB2600612866 / 613475): 0 đổi. 6 Gợi ý fixtures: BĐK chọn không đổi, chỉ thêm ghi chú bản thấp hơn.
- CÒN: bản chụp không có IB2600603983 / 612866 / 613475 bản trên web; đo đúng bản web vẫn cần phiên GenSet-Cloud. Merge là Khoa quyết.
- Báo cáo: nghiem-thu/bdk-bac-theo-so-model-sua.md.
