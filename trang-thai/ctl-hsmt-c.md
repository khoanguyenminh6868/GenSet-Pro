# ctl-hsmt-c (phiên con cloud, việc C bước 1: chấm yêu cầu BĐK trong HSMT theo bản chuẩn BĐK)
- 2026-12-07 UTC: mã XONG, PR nháp #1338 nhánh `ctl-hsmt-c` đầu a6fe2508 (gốc main afef0d1a), CI xanh. Không merge.
- `check(…, { ctlStd })` + `suppliers/ctl-req.mjs`; không truyền ctlStd = y main (bước 2 nối nguồn bản chuẩn cho lượt bot chưa làm).
- Chạy lại check trên 21 gói / 24 lượt đã lưu: 79 lá đổi ở 4 gói có yêu cầu BĐK (30 → đạt HGM4020T; 49 → cần xác nhận đời DSE7320 / AMF25 / AMF9), 0 hạ, 0 đổi hạng.
- Câu 9 bản sao IB2600601829 (tin phiên điều tra): đã phủ, 12 lá → cần xác nhận đời MKII.
- ĐANG ĐO top 30 (gốc + nhánh, ~45 phút).
- Báo cáo: nghiem-thu/ctl-hsmt-c.md (+ .tsv). Câu chờ Khoa: 3 nhóm A / B / C ở đầu báo cáo.
