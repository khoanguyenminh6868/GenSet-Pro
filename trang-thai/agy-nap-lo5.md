# agy-nap-lo5: nạp tờ agy lô 5 / lô 6, ĐÃ CÓ 3 PR NHÁP #1802 / #1803 / #1804 (16/12, chờ đo top 30 trên cloud + Khoa trả lời câu hỏi)

Bàn giao 15/12/2026. Phiên agy-nap-c không làm việc này vì context đã quá 45 %. Cần mở phiên mới.

## Đang ở đâu
- Chưa có worktree, nhánh hay PR nào. Chưa nạp gì.
- Dữ liệu ở `C:\Projects\GenSet Pro\genbid-work\agy\datasheet-lo5\`:
  - `ket-qua-agy.tsv`: 1.390 dòng, các cột `type model URL local_file source_kind page_title verbatim_sentence notes`.
    261 dòng có `local_file`: dong-co 217, dau-phat 42, bdk 2. Theo `source_kind`: maker 145, "name variant" 95, licensed distributor 21.
  - `PROGRESS.txt`: tiến độ agy. Dòng `[ ]` hoặc ghi "not found" thì không nạp. agy đã DỪNG vì Gemini hết hạn mức, KHÔNG chạy lại.
  - `TASK.md`: brief đã giao cho agy.
  - `DE-RIENG-perkins-fawde.txt` và `nghiem-thu/agy-lo5-perkins-fawde-de-rieng.tsv`: nhóm Perkins / FAWDE để riêng, giữ quyết định cũ.
- Tệp tải về nằm ở `genbid-work\datasheet-hang\<type>\<model>\`.

## Cần đọc trước khi làm
- `suppliers/CLAUDE.md`, mục "Tờ chính hãng agy tìm được": bẫy (1)–(14) của phần B / C. Chú ý (9) `MAKER_LISTS` là object, (10) `catalog: false`, (11) số nguồn, (12) mức không đọc làm prime, (14) `add` của `modelFacts` có tính rpm.
- Báo cáo phần B / C: `nghiem-thu/agy-nap-bc.md`, `nghiem-thu/agy-nap-c.md` (cách đo, script tạm).
- 95 dòng "name variant": agy tìm thấy tờ của TÊN KHÁC với model. Phải soát từng dòng có đúng cùng mã không; không chắc thì đưa vào câu hỏi, không nạp.

## Cách làm (như phần B / C)
1. Tạo worktree `wt-agy-lo5` từ `origin/main` mới nhất. PR nháp base `main`, chia nhiều PR nếu lớn. Không merge, không commit PDF / ảnh.
2. Kiểm: verify 0 lỗi, `quality --check`, spec-diff, modelFacts và bản chuẩn trước / sau (soát mọi fact thêm), test. Top 30: ghi "cần đo trên cloud".
3. Báo cáo: `nghiem-thu/agy-nap-lo5.md` + `.tsv`, `trang-thai/agy-nap-lo5.md`, `cau-hoi/agy-nap-lo5.md`, rồi chạy `Sync-DieuPhoi.ps1`.

## Lưu ý máy
Lúc 18:10 ngày 15/12 có 4 tiến trình Sync-DieuPhoi theo lịch bị treo (khởi chạy 17:13, 17:28, 17:43, 17:57; hai cái đang ở wermgr). Kiểm chúng trước khi chạy Sync.

## 15/12 22:58: Codex tìm tiếp phần còn lại (Khoa bảo)
- Codex `gpt-6.2-sol` medium, việc ở `genbid-work\codex\agy-tiep-1512\` (task.txt, start.cmd, run.log; bản sao PROGRESS / ket-qua trước khi chạy). Chạy lô 5 (854 dòng `[ ]`) rồi lô 6 (191 dòng), ghi thẳng vào `agy\datasheet-lo5|lo6\PROGRESS.txt` + `ket-qua-agy.tsv`. Không dùng Firecrawl. Hết token tự chờ reset rồi chạy tiếp.
- Nạp vào repo (phần "Cách làm" trên) làm SAU khi Codex xong, phiên trên máy.
- 15/12 23:25: Khoa duyệt Firecrawl cho 255 động cơ "thấy trang hãng nhưng không tải được" (lô 2 + lô 4, ngoài phần Codex), trần 500 lượt. Agent phụ trên máy, thư mục `genbid-work\firecrawl-255-1512\` (ung-vien.tsv, PROGRESS, dem.txt, ket-qua.tsv, TONG-KET.txt); tệp đọc được lưu ở `datasheet-hang\dong-co\<model>\*-firecrawl.md`. Không đọc trang 401 / 403. Nạp cùng lô 5.
- 15/12 23:35: Khoa cho dùng Firecrawl cả 117 model "không thấy, trang hãng bị chặn" (cummins.com, sdec, perkins.com, yangdong…), trần 300 lượt. Agent phụ trên máy, thư mục `genbid-work\firecrawl-117-1512\`. Bộ nhớ chưa sao lưu: config-suggest.md (luật Firecrawl đọc trang hãng bị 403).
- 15/12 23:50: việc 255 xong: 26 nhận, 36 lượt. Khoa: đợi việc 117 xong rồi làm MỘT lượt bổ sung: kiểm lại Scania + FPT (126 dòng none chỉ dựa ghi chú agy) + đọc tờ thật 2 dòng mới có đoạn trích (6M31G1000/5, WP13D360E201 6M16G308/6). Soát tay 7 dòng tên đôi + Baudouin 6M21G460/6 hai số trước khi nạp.
- 15/12 23:55: việc 117 xong: 15 nhận (maker), 102 none, 132 lượt. Chỉ 6 tệp có bảng thông số thật (4006-23TAG4, 2506C-E15TAG4, NT855G6, 3TNM74F, KSD 1403TCA, KSD 1403 NA); 7 dòng cummins là trang "Generator models", không phải datasheet. Soát tay: 1104D-E44TG1 (lưu bảng họ 1104D-E44TG), YD4GZLD (bảng đề Y4110ZLD), KSD 1403 NA (PDF ghi "KSD 1403NA"). Lượt bổ sung đang chạy ở `genbid-work\firecrawl-bo-sung-1512\` (trần 200): A đọc tờ thật cho 6 dòng mới có đoạn trích; B kiểm lại Scania + FPT.
- 15/12 23:40: Codex chưa tải được tệp (curl.exe trong sandbox lỗi TLS SEC_E_NO_CREDENTIALS): dòng tìm được trang hãng có URL, không có tệp → tải bù từ máy sau. Khoa: Codex xong HOẶC hết token thì gọi Firecrawl chạy các model không lấy được (trừ dòng chỉ có trang bán lẻ). Điều phối đặt lệnh nền chờ run.log.
- 16/12 00:00: lượt bổ sung xong, 102 / 200 lượt. A: 6 / 6 có tờ thật (6M31G1000/5 + 6M16G308/6 có bảng; 4 dòng cummins chỉ là công suất máy phát). B: 78 Scania / FPT, nhận 2 (NEF45TE1P.A82, NEF45TE2P.A100 từ brochure FPT). SOÁT TRƯỚC KHI NẠP: công suất 2 dòng FPT gán theo THỨ TỰ hàng bảng (không có tên model từng hàng); kết quả search song song gán theo thứ tự gọi (59 "không kết quả" chưa chắc); WP13D360E201 không có trên tờ (khớp theo 6M16G308/6). Tổng Firecrawl tới giờ: 36 + 132 + 102 = 270 lượt.
- 16/12 01:00: firecrawl-codex-1612 xong: 102 tải thẳng (95 đúng mã + 7 name variant), 7 qua Firecrawl, 22 không được, 41 none (search 0 kết quả), 53 lượt. CẢNH BÁO TRƯỚC KHI NẠP: 5 tệp markdown Firecrawl (YC6MK240L-C22, YC4D55Z-C12, YC6TD600L-C20, YC6K450L-C20, 4TNV98CT) agent TỰ VIẾT LẠI rút gọn, KHÔNG phải chữ nguyên văn → không dùng làm nguồn; scrape lại bản thô (khoảng 5 lượt) hoặc lấy PDF gốc. Tổng Firecrawl đêm 15–16/12: 36 + 132 + 102 + 53 = 323 lượt.
- 16/12 01:15: 5 tệp đã scrape lại (5 lượt, cache Firecrawl 15/12), chữ + bảng không rút gọn nhưng vẫn do agent chép qua Write (có thể lệch khoảng trắng). Khi nạp: soát số từng ô với trang hãng; cột notes ket-qua.tsv của 5 dòng còn ghi "ban rut gon" (chưa sửa).
- 16/12 05:10: firecrawl-codex-1612b xong: 122 tải thẳng (3 dòng MTU chỉ là PDF REACH SVHC, không phải tờ thông số → không dùng), 4 qua Firecrawl (agent gõ lại markdown, chữ không đổi nhưng khoảng trắng có thể lệch → soát số khi nạp), 17 không được (Googol GPDG* 10 dòng lỗi chứng chỉ TLS: KHÔNG bỏ qua kiểm chứng chỉ, hỏi Khoa; Weichai TH 500; DNS m.en.weichai.com; 404), 24 none. 35 lượt. Tổng Firecrawl đêm 15–16/12 ≈ 363 lượt.
- 16/12 05:15: Codex XONG lô 5 (04:32) + lô 6 (05:08): lô 6 191 model = 49 maker + 4 name variant (0 tệp tải được trong sandbox), 116 chỉ bán lại, 22 không thấy. Agent máy firecrawl-codex-lo6: 53 có URL + 22 none, trần 150. Sau đó: nạp toàn bộ lô 5 + lô 6 + 4 thư mục firecrawl-* vào repo (phiên trên máy, xem "Cách làm" trên + soát tay các điểm đã ghi).
- 16/12 05:40: firecrawl-codex-lo6 xong: nhận 31 / 75 (27 tải thẳng + 4 none tìm lại), 33 lượt; loại 8 (case study, brochure, sổ tay O&M). SOÁT KHI NẠP: ~8 dòng nhận là tờ TỔ MÁY (Cat GEH/GEP, FG Wilson, Cummins) chỉ ghi mã động cơ — không phải tờ hãng động cơ, cân nhắc chỉ dùng số của động cơ có nhãn rõ; PDF hậu tố khác / tờ họ để ở `firecrawl-codex-lo6\dl2\` (không nạp). Tổng Firecrawl đêm ≈ 396 lượt.
- 16/12 07:00: Khoa cho bỏ kiểm chứng chỉ TLS cho Googol. Firecrawl khoá chính 402 (hết lượt tới 17/12 05:23 UTC) → khoá dự phòng .firecrawl-key-2, 4 lượt, lưu nguyên văn bằng script (không gõ lại) ở genbid-work\firecrawl-googol-1612\{107,108,116,118}.md. Có 8/10: GPDG3750E / 3438E / 3575E / 3300E (108), 2500E / 2750E / 3000E (107), 2063E (116). KHÔNG có trong chữ: GPDG4125E (118), GPDG2250E (116). Nạp cùng lô 5 / 6.
- 16/12 07:25: Khoa hỏi nạp chưa → CHƯA. Giao agent máy nạp lô 5 / lô 6 / 7 thư mục firecrawl-* (worktree wt-agy-lo5, PR nháp theo hãng, Firecrawl khoá dự phòng tối đa 150 lượt, bỏ FPT R24 / unregulated của agent fpt-r24).
- 16/12 (agent máy, xong): 3 PR NHÁP, không merge: #1802 động cơ 35 tờ (067e9e53), #1803 Stamford 10 tờ (579174b1), #1804 SmartGen HGM1790N (bb293749). Nạp 48 cặp loại | model, đã có trên main 123, không nạp 466 (lý do từng dòng: `nghiem-thu/agy-nap-lo5.tsv`).
- Đo nhánh gộp: verify 0 lỗi; spec-diff 0 đổi / 0 mất / 0 thêm; modelFacts mất 0, thêm 1.070; bản chuẩn 0 giá trị mất, ~168 mục mới; quality --check exit 0. TOP 30: cần đo trên cloud. Chi tiết: `nghiem-thu/agy-nap-lo5.md`.
- Googol KHÔNG nạp: curl -k bị bộ kiểm quyền của phiên từ chối (câu C2). Firecrawl phiên này 8 lượt khoá dự phòng.
- Câu hỏi C1–C7: `cau-hoi/agy-nap-lo5.md`. Worktree giữ: wt-agy-lo5, wt-agy-lo5-dong-co / -stamford / -smartgen.
