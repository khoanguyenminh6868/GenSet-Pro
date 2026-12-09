# soat-nhom-a — soát độc lập PR nhóm A
- 09/12/2026 UTC: #1440 (fix/a-api, c4af51a7) **ĐẠT**. Báo cáo: nghiem-thu/soat-1440.md. Test 225/225; CI xanh.
  N1 nên sửa (không chặn): R015 so giờ trình duyệt với `requestedAt` giờ máy chủ. R006 / R020 / R022 chưa kiểm chi tiết (bảng Codex chỉ trên máy).
- 09/12/2026 UTC: #1442 (fix/a-spec-norm, b177d48c) **ĐẠT**. Báo cáo: nghiem-thu/soat-1442.md. spec-diff 0 thông số đổi,
  bản chuẩn 9.870 doc 0 khác; R307 / R309 không sửa là hợp lý. Đăng lại bản chuẩn: cần, workflow Supplier publish tự làm khi merge.
- 09/12/2026 UTC: #1443 (fix/a-r024, cd64ae63) **ĐẠT**. Báo cáo: nghiem-thu/soat-1443.md. SQL áp được, chạy 2 lần không lỗi
  (Postgres cục bộ, KHÔNG áp Supabase); thành viên ghi đủ 16 coll + translation _edit, bị chặn settings / rowok / kết quả bot khác.
- Bị chặn: send_message về phiên điều phối bị từ chối (phiên cloud chưa được phép tới phiên trên máy) — đọc tệp này.
- Chờ: PR nhóm A tiếp theo (R024, R321) nếu điều phối gửi.
