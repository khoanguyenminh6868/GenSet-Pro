# trinh-cao-vong-link
- 2026-12-12 ~17:10 UTC: XONG. Sửa 3 lỗi bộ cào (vòng /products/products/ powerpack do bỏ qua `<base href>`, chuyển hướng sang host khác = lỗi, báo "trang đã gỡ, chuyển về <url>").
- PR nháp #1532, nhánh `fix/trinh-cao-vong-link`, đầu nhánh `0a2d0d97a40c886171c70c87b0d08f0520642ebb`; CI suppliers + server xanh; 2.810 test 0 lỗi, verify 0 lỗi.
- Thử thật powerpack: nhánh `thu-cao/vong-link-powerpack` (`9e148e6cd916e7dbd9a818c6c8594c9cacc5ca6c`, không merge), run 48999065313 + 48999660545: 131 trang đọc (cũ 4.032), 0 trang vòng, 126/126 trang máy đọc lại, không 401/403/429, dữ liệu không đổi.
- Báo cáo: `nghiem-thu/trinh-cao-vong-link.md` + `.tsv`.
- Chờ Khoa: (1) powerpack vẫn không cào mới vì `tablesOf` ra 1 dòng trên bảng dọc → việc riêng; (2) thêm `genpower.com` / `starlightgenset.com` vào `otherWebsites`; (3) trang đổi địa chỉ cùng máy cũng báo "trang đã gỡ"; (4) `bareUrl` bỏ "/" cuối gây 404 → việc riêng.
- Không bị chặn quyền. Brief không có id phiên điều phối nên không gửi tin, chỉ ghi tệp này.
