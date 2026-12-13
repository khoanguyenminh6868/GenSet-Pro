# duyet-b-1312 (việc dữ liệu NCC Khoa duyệt 13/12/2026)
- 13/12/2026 13:45 UTC: ĐANG LÀM. Đo top 30 tuần tự (do-gop, bidhist 13/12 11:37Z, 1.129 lượt): PR 1 xong; PR 2 đang chạy; #1628 còn 3 cây.
- PR 1 #1641 `data/nhien-lieu-khi-xang` đầu `a52b2903` (phần PR `471a0e87`): CI xanh. Top 30: 1.128 / 1.129 lượt y hệt; 1 lượt (IB2300027073#1) mất dòng winco GX160 vì nhiên liệu — đúng mục đích. spec-diff 0 đổi, `fuel` đổi 91.
- PR 2 #1645 `data/hai-to-mot-ban` đầu `8b0176d7` (phần (a) `0a5f7b4f`): CI xanh. 13 tờ chữ giống hệt nạp một; spec-diff 0 đổi 0 mất 14 thêm. (b) fdk chờ #1619 (còn mở).
- #1628 `pdf-dot-1a/westinpower-2` đầu **`8291ce96`**: CI xanh, không xung đột (gộp main `28c4501e`). `6ab44b1d` regex hình học "152mm×180 mm" + `SHEET_BORE_ONLY` n1022 (quét mọi NCC `parts`: chỉ westinpower đổi, 1 ô bore bỏ); `51036cfe` T → L → Z (85 bảng bỏ, 156 bản ghi mất đều của bảng bỏ); `8291ce96` sửa test dropspec-2 (tờ n1064 TP880L đã bỏ).
- Báo cáo: `nghiem-thu/duyet-b-1312.md` (+ .tsv): phần PR 1 đã có; PR 2 / #1628 bổ sung khi đo xong.
- Câu chờ Khoa: P1250P5 powerzoo (hai tờ chỉ khác chân trang) nạp một?; T → L → Z ở 4 nhóm chỉ có bản T là bảng tờ cũ (TP550, TP1100S, TP385S, TX1500S) — giữ luật (đã làm) hay ưu tiên tờ mới.
