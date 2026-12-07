# ctl-sheet-facts
- Cập nhật: 2026-12-07 (UTC). XONG sửa theo soát #1324 (bảng B 33 cặp đã hết); đã gộp main e1c2d0ba, không xung đột.
- PR nháp #1324, nhánh `ctl-sheet-facts`, đầu nhánh 6ab8c04a3e06449c0e357d32247d6b808533d3cf. Không merge.
- Luật mới: mục đánh số có nhãn model giữ model tới mục kế; "| c) |" không là dòng nối; "NOTE: X has no …" bỏ X khỏi dòng trước.
- So main e1c2d0ba ↔ nhánh: bản chuẩn BĐK 0 mất / 165 thêm / 6 đổi nguồn, 171 mục giống hệt bảng A của soát; mức dòng 74 mất (đều về đúng model) / 3.144 thêm.
- Test 2.366 pass / 0 fail, test mới 10/10, verify 0 lỗi, ctlSheetBad 0. CI: chờ kết quả trên 6ab8c04a.
- Báo cáo: nghiem-thu/ctl-sheet-facts.md (+ .tsv). CẦN đo top 30 lại; sau merge chạy Supplier publish.
- Chờ Khoa: tờ DSE hai cột (6010/20, 4610/20, 7210/20) mở việc riêng? Bỏ ngoại lệ woodward của #1321 ở PR dọn?
- Bị chặn: không.
