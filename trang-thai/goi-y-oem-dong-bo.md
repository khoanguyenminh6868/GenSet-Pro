# goi-y-oem-dong-bo (12/12/2026 15:51 UTC)
- XONG: `candidates` đọc câu cấm OEM + xếp sau dòng trái câu đồng bộ (dùng syncCheck sẵn có), không loại. PR #1525 NHÁP, đầu f3fdfdb5f8b65eb9b98192e3d0e94474c624a6c2 (đã gộp main daf090a0).
- Đo top 30 (gốc e17f3b17 ↔ mã 27308b729fce390bfc759571e07477e98cc92bc8, 1.027 lượt): 894 y hệt, 133 đổi, 100 % ở gói có câu; điểm 0 đổi; mọi dòng giải thích.
- Test: 2.793 đạt / 0 lỗi sau gộp main; verify 0 lỗi. CI trên f3fdfdb5: suppliers XANH, server xanh, mergeable clean.
- Báo cáo: nghiem-thu/goi-y-oem-dong-bo.md + .tsv.
- Chờ Khoa: (1) brandSyncOf đọc sai 13 / dư 5 / nghi 9 gói — đề xuất PR riêng sửa brandSyncOf, merge trước PR này; (2) ghép câu từng bộ phận (6 gói); (3) dòng hãng động cơ lister-petter "cần xác nhận" ở hạng 1.
- Không bị chặn.
