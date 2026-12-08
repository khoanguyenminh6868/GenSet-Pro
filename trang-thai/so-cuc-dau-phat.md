# so-cuc-dau-phat (phiên con cloud: số cực / tốc độ tờ đầu phát vào bản chuẩn, điều kiện bật GENBID_COMPOSED)
- 2026-12-08 13:45Z: XONG. PR nháp #1371 (nhánh so-cuc-dau-phat, đầu d2267a2f). Không merge. Chưa nối Gợi ý (config-bot không sửa).
- Bản chuẩn main ↔ nhánh: 257 doc đầu phát thêm `poles` = 4; 7.627 dòng `ratings` / 195 doc thêm `rpm` (50 Hz 1500, 60 Hz 1800) + nguyên văn; 0 trường khác đổi.
- Đo: spec-diff 0 đổi; verify 0 lỗi; test suppliers 2.474 / 0 lỗi; top 30 995 lượt giống từng byte; check-all 24 lượt giống từng byte.
- #1362 L5: 42 / 51 đầu phát có `poles` trong bản chuẩn (+9 không có doc, `speedPolesOf` đọc được 4 cực); tốc độ 50 Hz tờ ghi 34 / 51.
- Báo cáo: nghiem-thu/so-cuc-dau-phat.md (+ .tsv theo doc, -to.tsv theo tờ).
- Chờ Khoa: Q1 duyệt cột `rpm` của alternator.ratings (đề xuất duyệt); Q2 tờ chỉ ghi số cực tính n = 120 f / p cho ghép (đề xuất được); Q3 Shangyan tự lệch để trống (đề xuất giữ).
- Sau merge: đăng lại bản chuẩn (dấu readers). Không việc bị chặn.
