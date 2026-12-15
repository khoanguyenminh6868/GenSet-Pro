# catalogue-5-ncc (phần "chưa đọc" của pdf-dot-3a: genmac, tide, saonon, senci, bobig)
- 2026-12-15 20:15 UTC: XONG phần làm được trong phiên (dừng vì context ≥ 45 %); 2 PR NHÁP, không merge.
- PR nháp **#1785** `catalogue-5-ncc/genmac` SHA **640b47e5**: genmac catalogue Industrial 50 / 60 Hz (`pairs`), 371 bản ghi, 97 bảng Tìm NCC thay, 57 giữ. CI xanh. Top 30: 118 lượt đổi, 0 chưa giải thích.
- PR nháp **#1789** `catalogue-5-ncc/tide` SHA **29123efd**: tide selector 50 / 60 Hz (`lead`), 446 bản ghi, 29 bảng Tìm NCC (lệch dòng) thay. CI xanh. Top 30: 59 lượt đổi, 0 chưa giải thích.
- Kiểm cả hai: verify 0, test 0 hỏng, quality không xấu, tab 0 lệch, spec-diff chỉ NCC của PR / 0 đổi, soát chữ PDF 817 / 817 bản ghi khớp. Hai PR cùng sửa `catalog-text.mjs` + 1 dòng `suppliers/CLAUDE.md` cạnh nhau → gộp PR sau cần gộp tay.
- Báo cáo `nghiem-thu/catalogue-5-ncc.md` + `.tsv` + `-top30-genmac.tsv` / `-top30-tide.tsv`; script `nghiem-thu/catalogue-5-ncc-script/`; câu hỏi `cau-hoi/catalogue-5-ncc.md` (5 câu, không chặn).
- CẦN PHIÊN MỚI cho phần chưa đọc (bàn giao ở báo cáo mục 5): saonon, senci, bobig, genmac Professional + tờ 2018, tide trang 1–2 + bộ vỏ FC/HC. Chữ đều ở nhánh `pdf-dot-3/tai` (không cần máy Windows).
- send_message về điều phối bị từ chối (elevated_session_untrusted_device) → báo qua tệp này, không xin thêm quyền.
- Bẫy: do-gop 3 lượt song song bị hệ thống giết vì hết bộ nhớ (~4,7 GB / lượt) → tối đa 2 lượt; lượt tải bidhist trực tiếp rồi chạy tiếp bằng `--bidhist` tệp đã lưu bị coi là "khác bidhist" (chạy lại từ đầu): luôn `--bidhist` từ lượt đầu.
