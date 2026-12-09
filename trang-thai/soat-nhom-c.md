# soat-nhom-c — XONG (09/12/2026 UTC; chỉ soát, không sửa PR)
- #1413 (58ef089b) R197: **ĐẠT**. 1.551 gói chữ HSMT thật × 5 việc: 0 dòng mất, 0 lặp, 0 sai thứ tự; thiếu > 10 % Ch.V 74 → 2.
  Chữ gói đổi +24 … +40 %; Phân tích 2 gói mới quá 450.000 ký tự (sang agent). Báo cáo nghiem-thu/soat-1413.md (+ .tsv).
- #1411 (dbd9f4a3) R181, R194–R196, R198: **KHÔNG ĐẠT** — logic đúng (47.191 trích: 0 đổi) nhưng CI `bot` đỏ: gộp main thì 3 test
  finish-send.test.mjs đỏ (kết quả giả không có `items` → R181 ném lỗi). Cần gộp main + sửa test giả. Xung đột nhỏ với #1413 ở sync-text.test.mjs.
- #1410 (b4b9450b) R071, R072, R185, R199, R200: **ĐẠT** (CI xanh; lưu ý Low: utc() ở bidders-ids.js / search-extract.js vẫn văng ngày hỏng).
- Báo cáo nghiem-thu/soat-1410-1411.md. Câu chờ Khoa: không. Bị chặn: không.
