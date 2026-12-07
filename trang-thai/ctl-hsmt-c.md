# ctl-hsmt-c (phiên con cloud, việc C bước 1: chấm yêu cầu BĐK trong HSMT theo bản chuẩn BĐK)
- 2026-12-07 UTC: XONG bước 1. PR nháp #1338 nhánh `ctl-hsmt-c` đầu 224fe5a8 (đã gộp main aede1955: cờ STD_ENGINE bật), CI xanh, không xung đột. Không merge.
- `check(…, { ctlStd })` + `suppliers/ctl-req.mjs`; không truyền ctlStd = y main (bước 2 nối nguồn bản chuẩn cho lượt bot chưa làm).
- Top 30: 995 lượt, 0 đổi, 0 lỗi, tệp giống từng byte (đo cả cờ tắt trên afef0d1a và cờ bật trên aede1955). Chạy lại check 21 gói / 24 lượt đã lưu: 79 lá đổi ở 4 gói có yêu cầu BĐK (30 → đạt, 49 → cần xác nhận đời), 0 hạ, 0 đổi hạng; soát tay đủ.
- Câu 9 bản sao IB2600601829 (tin phiên điều tra): đã phủ, 12 lá → cần xác nhận đời MKII.
- Báo cáo: nghiem-thu/ctl-hsmt-c.md (+ .tsv, script ở nghiem-thu/ctl-hsmt-c/).
- Chờ Khoa: nhóm A (đọc requirement thay hsmtQuote; nhật ký không số; cảm biến / kVAr / lệch pha giữ chưa rõ), B (BĐK không đời → cần xác nhận), C (mở brief bước 2: API trả raw + cổng dấu).
- Không việc bị chặn.
