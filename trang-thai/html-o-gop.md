# html-o-gop (phiên con) — cập nhật 2026-12-16 UTC
- A: PR #1818 NHÁP (base main), đầu MỚI a5c7af0a5f8c348f4c681894cd0c1d10d46c4c24 (sửa soát #1818). Chưa merge.
- B: PR #1824 NHÁP (base html-o-gop), đầu MỚI f95a341c602d792fc89178ec17f10c2bab205bf6 (rebase lên a5c7af0a). Chưa merge.
- Sửa soát #1818: n105 tháp đèn trong specs/jichai.json y main (39 dòng, không đọc lại, không bộ đọc riêng); test "mỗi bảng jichai cn + specs không ít dòng hơn main" (html-o-gop.test.mjs, 11 / 11); bẫy (c) ghi suppliers/CLAUDE.md.
- Số dòng mọi bảng jichai: cn/ 12 bảng = main; specs/ 13 bảng = main (kể cả n105 39). verify 0 lỗi (one-source 0 lỗi).
- B (giữ nguyên số kiểm ở nghiem-thu): verify 0 lỗi; quality exit 0; spec-diff +11 chỉ jichai; modelFacts 218 → 218; bản chuẩn mất 0, thêm 21; test B 3 / 3 (chạy lại sau rebase: 14 / 14 cùng html-o-gop).
- Top 30 chưa đo (cloud đo). Báo cáo: nghiem-thu/html-o-gop.md.
- Sync-DieuPhoi bỏ lượt 2 lần (timeout 115 s); để tác vụ 15 phút đẩy.
