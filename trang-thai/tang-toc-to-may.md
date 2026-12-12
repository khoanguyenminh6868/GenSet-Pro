# tang-toc-to-may (phiên con) — cập nhật 2026-12-12T21:47Z
- Đợt 1 xong: PR #1545 ĐÃ MERGE (7b2c132b, soát ĐẠT).
- Đợt 2 (Q1 + T1 + T2) xong: PR #1549 ĐÃ MERGE (Khoa, 21:45Z; CI xanh), nhánh `tang-toc-to-may-q1`, đầu nhánh 2b916714dffa5da2fd1e42cc8e3f6f2b14d2d191 (từ origin/main ee8285e3).
- Q1: worker dựng chỉ mục tổ máy cùng danh mục (`cat.gsRows` + băm to-may.js `cat.gsCode`); trang chỉ dùng khi băm khớp, không thì dựng như cũ. CPU ÷4: `gsIndex` 2,0–2,2 s → 0,14–0,22 s; F5 5,3–6,2 → 4,4–4,6 s; đọc IndexedDB +0,4–0,7 s (bản lưu +31 %); mở lần đầu 16,0–16,5 → 15,9–16,0 s (worker không giảm CPU được: phần dời vào worker là thời gian thật).
- T1: `suppliers/tang-toc-to-may.test.mjs` so `lister` / `sortRows` với bản cũ chép nguyên (+ ca structured clone). T2: viền ô lọc + "Xoá lọc" theo ngay chữ gõ.
- Kiểm: 43.418 dòng chỉ mục qua clone = indexOf, uses dùng chung; `to-may-worker.spec.mjs` 5/5 (worker mới / bản lưu cắt 5 dòng → dùng / băm lệch / bản lưu cũ / không worker / worker cũ / to-may.js lỗi); Playwright 344 xanh, hỏng chỉ ca tải tệp (hỏng như main).
- Chờ Khoa: không. Q2 chưa làm (theo điều phối), Q3 giữ nút.
- Bị chặn: gửi tin về phiên điều phối bị từ chối (phiên đám mây không được nhắn phiên chạy trên máy Khoa); không lách, báo qua tệp này.
