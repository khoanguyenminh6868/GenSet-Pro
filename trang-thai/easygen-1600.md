# easygen-1600 (16/12/2026 ~07:10 UTC)
- XONG: BĐK Woodward n1001 tách 3 dòng ghép hai cột (CTL_LINE_PARTS), thêm CTL_VALUE_JOIN → dc_supply EASYGEN1400 / 1600 / 1700 / 1800 "8.0 VDC to 35.0 VDC, Continuous Power Supply".
- Ảnh trang 2 n1001 + n1004 đã xem: cột trái Power Supply là của cả tờ; n1004 #1797 đọc đúng, không sửa.
- PR nháp #1813 (nhánh `easygen-1600-dc`, worktree `C:\Projects\GenSet Pro\wt-easygen-1600`), đầu nhánh 923d4f051c7bbc8423e642f3f1a2d11453e0fa1c.
- CI lượt 1 (7770cbdc7) đỏ 1 ca spec-standard.test (raw mục ghép), đã sửa ở 923d4f051; CI lượt 2 trên 923d4f051 XANH (suppliers pass 22m17s, https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49739461640; server pass).
- So trước ↔ sau: fact / giá trị BĐK 10 hãng + bản chuẩn 11.764 doc: chỉ 4 doc +dc_supply, mất 0.
- Chờ điều phối: đo top 30 (fact BĐK của EASYGEN1400 đổi: dòng D+ không còn gắn cho 1400). Không đo trên máy theo brief.
- Báo cáo `nghiem-thu/easygen-1600.md`; câu hỏi `cau-hoi/easygen-1600.md` (không có).
