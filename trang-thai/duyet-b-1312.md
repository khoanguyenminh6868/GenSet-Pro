# duyet-b-1312 (việc dữ liệu NCC Khoa duyệt 13/12/2026)
- 13/12/2026 14:00 UTC: ĐANG LÀM. Đo top 30 tuần tự (do-gop, bidhist 13/12 11:37Z, 1.129 lượt): PR 1 xong; PR 2 + #1628 đang chạy.
- **SHA cuối: #1641 `a52b2903` · #1645 `2a3691a1` · #1628 `8291ce96`** (cả ba CI xanh trừ #1645 đầu mới đang chạy CI; không đẩy thêm vào #1628).
- PR 1 #1641 `data/nhien-lieu-khi-xang`: Winco Honda / Vanguard xăng (15 tờ), liyu / stemac / sevenpower / haut khí, grupel xăng. Top 30: 1.128 / 1.129 lượt y hệt; 1 lượt mất dòng winco GX160 (nhiên liệu) — đúng mục đích.
- PR 2 #1645 `data/hai-to-mot-ban`: (a) 13 tờ chữ giống hệt + P1250P5 (Khoa chốt, `SAME_TEXT_IGNORE`, bản không chân trang n1755) = 14 tờ; spec-diff main `28c4501e` ↔ `2a3691a1`: 0 đổi 0 mất 15 thêm. (b) fdk chờ #1619 (còn mở).
- #1628 `pdf-dot-1a/westinpower-2`: regex hình học + `SHEET_BORE_ONLY` n1022 (`6ab44b1d`); T → L → Z (`51036cfe`, 85 bảng bỏ, 156 bản ghi mất đều của bảng bỏ; 4 nhóm TP550 / TP1100S / TP385S / TX1500S giữ đúng luật, Khoa chốt); test dropspec-2 (`8291ce96`).
- Báo cáo: `nghiem-thu/duyet-b-1312.md` (+ .tsv): phần PR 1 xong; PR 2 / #1628 bổ sung khi đo xong.
- Câu chờ Khoa: không còn (P1250P5 và 4 nhóm T → L → Z đã chốt 13/12).
