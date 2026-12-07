# ctl-hsmt-c (phiên con cloud, việc C bước 1: chấm yêu cầu BĐK trong HSMT theo bản chuẩn BĐK)
- 2026-12-07 UTC: XONG bước 1. PR nháp #1338 nhánh `ctl-hsmt-c` đầu cbe3eede (gộp main dde43bb9, xung đột CLAUDE.md đã gỡ), không xung đột. Không merge.
- CI trên cbe3eede: lượt pull_request `startup_failure` lúc 19:24Z (sự cố Actions toàn repo, "Supplier publish" main 19:21Z cũng hỏng); Actions hồi lại, chạy CI bằng workflow_dispatch: XANH (run 47904456280). Tại chỗ: suppliers 2.398 / 0 lỗi / 2 bỏ qua, verify 0 lỗi; đo check lại 79 lá y hệt. Lưu ý: "Supplier publish" main 19:21Z hỏng chưa chạy lại (không phải việc của phiên này).
- Sửa lỗi chặn của soát #1338 (Q4): mức tắt / dừng / ngừng / ngắt máy ở tên nhóm, yêu cầu nhóm, yêu cầu check (mọi mã, mọi vế) → chỉ protections / bool; 3 ca A/B/C + 3 đối chứng vào ctl-req.test.mjs; sửa nit xuống dòng CLAUDE.md. Test suppliers 2.395 / 0 lỗi / 2 bỏ qua; đo check lại: 79 lá y hệt (0 lá đổi do sửa). Không chạy được s1338/neg.mjs (script ở scratchpad phiên soát, không commit); ca Q4 của nó đã vào test.
- `check(…, { ctlStd })` + `suppliers/ctl-req.mjs`; không truyền ctlStd = y main (bước 2 nối nguồn bản chuẩn cho lượt bot chưa làm).
- Top 30: 995 lượt, 0 đổi, 0 lỗi, tệp giống từng byte (đo cả cờ tắt trên afef0d1a và cờ bật trên aede1955). Chạy lại check 21 gói / 24 lượt đã lưu: 79 lá đổi ở 4 gói có yêu cầu BĐK (30 → đạt, 49 → cần xác nhận đời), 0 hạ, 0 đổi hạng; soát tay đủ.
- Câu 9 bản sao IB2600601829 (tin phiên điều tra): đã phủ, 12 lá → cần xác nhận đời MKII.
- Báo cáo: nghiem-thu/ctl-hsmt-c.md (+ .tsv, script ở nghiem-thu/ctl-hsmt-c/).
- Chờ Khoa: nhóm A (đọc requirement thay hsmtQuote; nhật ký không số; cảm biến / kVAr / lệch pha giữ chưa rõ), B (BĐK không đời → cần xác nhận), C (mở brief bước 2: API trả raw + cổng dấu).
- Không việc bị chặn.
