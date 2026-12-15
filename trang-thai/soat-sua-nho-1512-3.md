**KHÔNG ĐẠT 1 / 7** — #1717 `2d17a749` ĐẠT · #1736 `1def1fae` ĐẠT · #1745 `ef16778d` ĐẠT · #1744 `76f24ec1` KHÔNG ĐẠT · #1746 `65ec3b88` ĐẠT nội dung, phải rebase · #1749 `93bb8262` ĐẠT · #1751 `7f04b7d2` ĐẠT.
- 2026-12-15 (UTC) xong: soát độc lập 7 PR (phiên `soat-sua-nho-1512-3`), không sửa mã / không đẩy PR / không merge. Số đo trên main `7fe62402`, bidhist 06:13:43Z, 990 gói / 1.129 lượt / 0 lỗi.
- #1744 KHÔNG ĐẠT vì 1 giá trị: n1004 `excit = "Brush"` (nguồn "Brush less, self-exciting", dòng gãy bị cắt sẵn trong `cn/uleengen.json`); phần còn lại đúng (0 đổi / 0 mất / 4 thêm, top 30: 0). Sửa: nối dòng gãy ở n1004 (câu C2).
- Top 30: main → +#1717: 448 lượt đổi tập, mọi Δ đúng ±5, 443 / 448 có nguyên nhân trực tiếp, 5 dời chỗ gián tiếp; +#1736: 9; +#1745: 2 (387 dòng +10, đều có "416"); +#1744 +#1746 +#1749 +#1751: 0.
- Gộp thử chuỗi trên main: chỉ #1746 xung đột 4 tệp (base là nhánh #1737 đã squash; thật sự chỉ dòng import `spec-standard.mjs`). Chuỗi gộp: verify 0 lỗi, quality --check đạt, tab-to-may-so 0 lệch, 3.604 test (0 fail), spec-norm 265 / 265.
- Điều phối cần biết: squash-merge #1717 thì #1736 / #1745 / #1746 phải rebase (cherry-pick commit riêng); #1746 phải rebase trước khi merge.
- Báo cáo `nghiem-thu/soat-sua-nho-1512-3.md` (+ `.tsv`). Câu chờ Khoa ở `cau-hoi/soat-sua-nho-1512-3.md`: C1 (không chặn, #1717), C2 (chặn #1744). Bị chặn: không.
- Tin báo về phiên điều phối (session_011tAj4PjqoKhorAt48WnvbA) bị từ chối: send_message → elevated_session_untrusted_device (phiên chạy trên máy của chủ). Không lách; điều phối đọc tệp này và báo cáo.
