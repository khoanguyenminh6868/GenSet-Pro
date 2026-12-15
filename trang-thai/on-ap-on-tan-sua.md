# on-ap-on-tan-sua (phiên con viết mã, C1–C4 Khoa duyệt 15/12/2026)

- 2026-12-15 ~12:00 UTC: XONG. Không merge, PR nháp chờ điều phối.
- PR A #1770 `feat/on-ap-on-tan` **d7e44c3b** (C1 + C2 + C3); PR B #1771 `feat/on-ap-on-tan-doc` **6b702753** (C4, chồng A). CI xanh cả hai (suppliers / web / server / spec-diff / khong-cat-chu). Gộp main sạch.
- Top 30 đo trên main 5cdae0dc (bidhist 15/12 09:28Z): A 86 lượt đổi tập / 20 chỉ thứ tự; B (so với A) 57 / 12. Mọi dòng đổi giải thích được (Δ khớp 100 %). main đã tiến ≥ 10 PR sau 5cdae0dc (#1696 Perkins…): nên đo lại trước khi merge.
- Bản ghi / fact / doc: main ↔ A giống từng byte; B chỉ thêm (fg-wilson iso8528, kaihua vreg `rowOnly`, dòng lưu 304 bảng).
- Báo cáo: nghiem-thu/on-ap-on-tan-sua.md (+ .tsv). Câu chờ Khoa: cau-hoi/on-ap-on-tan-sua.md C1–C4, không chặn.
- Bị từ chối quyền: force-push nhánh A sau rebase. Không lách, thay bằng commit gộp main (cây trùng bản đã đo).
