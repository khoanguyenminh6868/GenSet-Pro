# soat-1494-lan-3 (phiên soát độc lập) — 2026-12-12 (UTC)
- Xong soát lần 3 PR #1494, đầu nhánh `ocr/keypower-c1-c2` 40c62fb6f3d9a0d06d2fbaf9b4a861017b15b053 (đúng SHA giao).
- Kết luận: ĐẠT, không còn lỗi chặn. G1b hết: ca C / D / E / K + 16 ca thêm đều DỪNG (runner thoát 3 hoặc dừng vì `_cho-soat.json`).
- N1 / N2 / N3 đúng lời khai; mốc `gate` tái sinh khớp từng ô. Test gộp main acfe9a21: 2.780 / 0 lỗi; verify 440 bản ghi 0 lỗi; diff 8 tệp, không token / PDF / ảnh.
- Nên sửa: S1 gate bị giết giữa ghi `_gate` và `_cho-soat` thì lượt kế đọc tiếp (ghi tệp chặn trước); S2 ngưỡng bỏ lọt cả một nhóm công suất trong lượt trộn (40 trường 50–300 kW); S3 re-run cùng run_id ghi đè `_gate-*`; S4 `.part` sót bị commit.
- Báo cáo: `nghiem-thu/soat-1494-lan-3.md` + `.tsv`.
- Chờ Khoa: (A) (B) (N3) giữ đề xuất NHẬN; thêm: sửa S1 + S2 trước giai đoạn 2 (merge trước sửa sau cũng được vì chỉ làm thiếu soát).
- Không sửa PR, không merge, không chạy workflow OCR. Không bị chặn quyền.
