# ctl-hsmt (phiên con cloud, khảo sát yêu cầu đặc biệt về BĐK trong HSMT + đề xuất luật chấm)
- 2026-12-03 UTC: XONG khảo sát + đề xuất. Không sửa mã, không nhánh mã, không PR (đúng brief).
- Dữ liệu: web configmatch 20 gói / 1.704 lá check BĐK, Phân tích 1.308 gói (đọc qua proxy, không cần token); repo main e0ba3716.
- Kết quả: 801 gói mua mới có dòng BĐK; bảo vệ 568 gói (áp dầu 419, nhiệt nước 397 — ý động cơ, bản chuẩn chưa có). Agent chấm đạt đúng 91 % (689/759 lá), sai rõ 22 lá; chưa rõ 542 lá (94 bản sao ctlTwin, ~120 DSE7320 MKII lượt trước manual 21/11).
- Báo cáo: nghiem-thu/ctl-hsmt-de-xuat.md (+ .tsv, script ở nghiem-thu/ctl-hsmt-de-xuat/).
- Chờ Khoa: 10 câu đầu báo cáo (phạm vi đợt 1, dòng thô không chấm, code đè agent, mức tắt máy / cảnh báo, ca "đầy đủ", ngôn ngữ, biến thể, tên chuẩn động cơ, ctlTwin, chấm lại kết quả cũ).
- Ước công: 2–3 phiên SAU bộ đọc B (SmartGen / DSE); không cần đo top 30 nếu chỉ đổi chấm.
- Không việc bị chặn.
