# buoc-5-q2 (01/12/2026 UTC)
- XONG cả hai việc: bản chuẩn ghi `ids` + `maker` cho từng giá trị (động cơ / đầu phát / BĐK); màn Thông số gộp tỉ số nén chỉ khác độ làm tròn bằng hàm chung (`web/spec-std.js`, config-bot import lại); hai việc tiện thể.
- PR NHÁP #1279, nhánh `buoc-5-q2`, đầu nhánh 2ae95005 (gốc cbe4a130). Không merge.
- Số chính: tổng bản chuẩn 47,88 → 49,39 MB (+3,1 %); 9.627 doc bỏ khoá mới y gốc; tỉ số nén bằng phiếu 61 → 54, số đầu khác 10 → 8, mất / thêm 0, 17 model gộp.
- Test + Playwright spec-std + verify 0 lỗi: qua. Không đo top 30 (brief).
- Báo cáo: `nghiem-thu/buoc-5-q2.md` (+ `.tsv`).
- Chờ Khoa: Q2-A giữ id đầy đủ hay số thứ tự (đề xuất giữ id); Q2-B số hiện của nhóm gộp = số chính xác nhất như Gợi ý (đề xuất giữ).
- Lưu ý Q1: thêm `web/spec-std.js` vào danh sách `readers`.
- Không bị chặn.
