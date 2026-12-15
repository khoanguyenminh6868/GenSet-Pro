# on-ap-on-tan-sua (phiên con viết mã, C1–C4 Khoa duyệt 15/12/2026)

- 2026-12-15 ~10:20 UTC: ĐANG ĐO top 30. Mã xong, PR nháp: #1770 (A = C1 + C2 + C3, `feat/on-ap-on-tan` d7e44c3b) · #1771 (B = C4, chồng A, `feat/on-ap-on-tan-doc` 19a14d28). Không merge.
- main nhận #1701 giữa chừng → đo lại trên main 5cdae0dc (bidhist 15/12 09:28Z, chung một tệp): main ↔ A ↔ B đang chạy.
- Đã kiểm: A bản ghi / modelFacts / doc bản chuẩn giống từng byte main (238.157 mục, đo trên gốc 0d20f2ee); B verify 0 lỗi, quality --check đạt.
- Bị từ chối quyền: `git push --force-with-lease` nhánh A (sau rebase lên main mới) — không lách; thay bằng commit gộp main (cây trùng bản rebase). Nhánh B đã force-push được trước đó rồi gộp lại cho khớp A.
- Báo cáo (khi xong): nghiem-thu/on-ap-on-tan-sua.md (+ .tsv); câu hỏi: cau-hoi/on-ap-on-tan-sua.md.
