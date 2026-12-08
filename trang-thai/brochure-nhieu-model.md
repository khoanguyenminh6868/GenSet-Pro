# brochure-nhieu-model (phiên con cloud, Khoa 09/12 giao: A brochure nhiều model, B HD Hyundai Stroke)
- 2026-12-08 23:45Z: VIỆC B XONG. PR nháp #1386 (nhánh claude/hd-hyundai-stroke, gộp main faf7548e). Không merge.
  Đặt lại 8 dòng "| Stroke | …mm" nguyên văn (P126TI, P086TI, P086TI-1, DP126CA, SP344CB, DP086CE, DP126CAK, DP126CBK) → +8 fact bore, 0 mất.
  verify 0 lỗi; test suppliers 2.504 (0 lỗi); spec-diff 0 bản ghi đổi; bản chuẩn: thêm bore_stroke DP126CAK / CBK / DP086CE, thêm HD vào 3 mục cùng số.
  Top 30 (995 lượt, main 86aae704): 6 lượt đổi (5 dòng, 1 thứ tự), 0 đổi hạng 1; điểm chỉ đổi ở DP126CAK / CBK (+8). Chi tiết ở mô tả PR.
- VIỆC A BỊ CHẶN (không làm được): container cloud mạng limited (chỉ genset-pro-web.vercel.app); curl hãng → proxy 403. 94 URL brochure
  của to-hang-0812.tsv không có trong suppliers/sources (PDF chỉ ở máy Windows genbid-work\datasheet-hang\). Không lách (không tải qua Firecrawl:
  chữ khác pdftotext -table, dòng bảng không khớp đường nạp). Nhắn phiên điều phối bị chặn quyền liên phiên → ghi ở đây.
- Cần (chọn một): (1) máy Windows chạy `pdftotext -table -enc UTF-8` (xpdf của Git) cho các PDF brochure, đẩy lên dieu-phoi
  `dau-vao/brochure-nhieu-model/<tên>.txt` (dòng 1 = URL) rồi giao lại; (2) Khoa thêm host hãng vào env GenSet-Cloud; (3) làm A trên máy Windows.
- Ghi chú: Cummins QSK60-G6 "| Stroke mm | 159" (bỏ ở #1383) chưa ghép được: makerConstCells không nhận nhãn có đơn vị. Việc nhỏ, chưa làm.
