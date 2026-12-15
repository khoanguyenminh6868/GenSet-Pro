# loc-dong-co-tiep — 2026-12-15 ~03:40 UTC
- XONG C2: PR nháp **#1752** `feat/loc-dong-co-c2` (base feat/loc-dong-co-cs của #1741), đầu **0deded004cc75f14605ff492855c89ebc74ddef3**. 4 động cơ Lister Petter đổi khí thải sang "Stage …"; 697 doc bản chuẩn có thêm `word`; bot không đọc khí thải bản chuẩn nên không đo top 30.
- XONG C3: PR nháp **#1753** `feat/loc-dong-co-c3` (base feat/loc-dong-co-c2), đầu **9782b11638ac2f2610064b317afa14e387176285**. 19 động cơ đổi: làm mát 15, nạp khí 13, khởi động 4.
- CI XANH: #1752 trên 0deded00 có web, khong-cat-chu, suppliers, api, server (Supabase Preview bỏ qua). #1753 trên 9782b116 có web, khong-cat-chu, suppliers, server (không có job api vì không sửa web/api). Ngừng đẩy.
- XONG C1 (Khoa duyệt 15/12, điều phối chuyển): PR nháp **#1756** `feat/loc-dong-co-c4` (base feat/loc-dong-co-c2), đầu **2ebb01c66e25b91d602fd49bf32f335dea8f09b7**. Chi tiết Tổ máy hiện "Tier 2" / "Stage 2" theo chữ nguồn, không gán thang. Playwright 12 ca không cắt chữ 360–1920 px sáng + tối. CI XANH (web, khong-cat-chu, suppliers, server). Merge sau #1752.
- XONG xếp ô lọc theo nhóm (Khoa 15/12, C2 soat-1741): PR nháp **#1757** `feat/loc-dong-co-thu-tu` (base feat/loc-dong-co-c3), đầu **fa493b2fcc3e4b3f7df85b871813710f418bdcb8**. CI XANH (web, khong-cat-chu, server). Ảnh trước / sau: `nghiem-thu/loc-dong-co-thu-tu/`. Merge sau #1753.
- loc-dong-co-so.mjs 0 lệch cả hai. Thứ tự merge: #1741 → #1752 → #1753. Không merge.
- Báo cáo `nghiem-thu/loc-dong-co-tiep.md` (+ `-c2-word.tsv`, `-c3.tsv`). Câu hỏi `cau-hoi/loc-dong-co-tiep.md` (1 câu, không chặn).
