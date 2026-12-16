# catalogue-tiep-3 — bàn giao từ phiên catalogue-tiep-2 (16/12/2026 08:35 UTC)
Phiên catalogue-tiep-2 nhận việc catalogue-tiep-3 nhưng context đã lớn (≥ 45 %): CHƯA làm gì, bàn giao cho phiên mới.

## Việc (điều phối giao, Khoa duyệt 16/12) — PR nháp MỚI từ origin/main, tách PR theo phần
- (a) saonon 42 dòng PDF tách (S2750EC, S275JMI…) + senci 45 dòng dính chữ (`cau-hoi/soat-1783-1793-1795-1794.md` C1).
- (b) saonon 7 dòng tách hai dòng của catalogue 2023 (n5009): S650CC, S688CC, S1250CC, S2250EC, S2500EC, S2750EC, S3000EC bằng `joins` tường minh (cách deman: `dmJoin` ở catalog-text.mjs). Hai dòng ô gộp (S2000CC "S2000CC 2000", S2500SSM) + S1375SSM (tiêu hao in "2266") giữ bảng cũ n2035 / n2078 / n2070. Khi đọc được thì bỏ bảng cũ n2020 / 2021 / 2029 / 2036–2039 CHỈ nếu dòng mới chứa trọn mọi ô cũ (script `nghiem-thu/catalogue-tiep-2-script/old-vs-new.mjs` + `drop-old.mjs`), `productLines[].src` trỏ n5009, câu trích n5009 = mọi dòng bảng.
- (c) PR RIÊNG, đo riêng: `isCode` (web/catalog.js) "chữ hoa liền số + CC" cho yongcai-elecmama YCM…CC (40 ô n117 / n306), Doosan SP344CC (~25 bảng / ~20 NCC), D8000CC (xinhengxin n102), D6CC (elitech n10637). Danh sách ô: `nghiem-thu/catalogue-tiep-2-o-cc.tsv`. Ngoại lệ hiện có: `DOOSAN_DP`, `SAONON_CC` (catalog.js gần dòng 103).
- Kiểm như trước: so MỌI bản ghi theo nội dung (`catalogue-tiep-2-script/dump-recs.mjs` + `comm`), modelFacts, bản chuẩn, spec-diff, `quality --check` (PR sửa catalog.js bị CI chặn), `tab-to-may-so`, top 30 giải thích mọi dòng đổi (`do-gop.mjs` + `catalogue-tiep-2-script/cmp.mjs`, `probe.mjs` = do-gop lọc một gói + lý do loại). Báo cáo `nghiem-thu/catalogue-tiep-3.md`, `trang-thai/catalogue-tiep-3.md`, `cau-hoi/catalogue-tiep-3.md`. Không merge, commit không ghi Co-Authored-By.

## Bẫy đã gặp ở catalogue-tiep-2
- Chữ PDF ở nhánh `pdf-dot-3/tai` (`pdf-dot-3/text/<ncc>/`). Artifact / log Actions KHÔNG tải được từ cloud (host blob bị chặn) → ảnh trang đẩy lên nhánh tạm `tmp/…`.
- do-gop: ~50 phút / lượt, RSS ~5 GB; tối đa 2 lượt song song trên máy 15 GB; dùng chung `--bidhist`.
- spec-diff so theo vị trí dòng: bảng hai cột cạnh nhau làm số "khác" vọt; so theo nội dung mới đúng. Spec-diff CI của PR chồng so với base cũ → báo NCC khác (từ main).
- Nhãn mục catalog-text không được chứa cả "50Hz" lẫn "60Hz" (tên bảng → `freq` null).
- `catalog.js` không đọc nhãn tiếng Nga → `header` tiếng Anh, dấu nhận chữ Nga.
- Luật `layout` của candidates nhận cách xếp xi lanh khi ≥ 2 NCC ghi: thêm "12V" có thể loại dòng NCC khác (đúng).
- send_message từ phiên cloud về điều phối bị chặn ("elevated_session_untrusted_device"): báo qua tệp trên `dieu-phoi`.
- `git push --delete` có thể báo "remote end hung up" mà vẫn xoá được: kiểm lại bằng `gh api …/branches/<b>`.
