# fdk-wintpower-sua (phiên con) — cập nhật 2026-12-13 ~12:30 UTC
- XONG cả hai, PR vẫn nháp, không merge. Gộp origin/main 5c185722 vào cả hai.
- #1619 `pdf-dot-1a/fdk-tiep` = a18b42bd4157974ccdab14a35ee7283785ddc706, CI xanh. Nianfeng "NIANFENG NF…" 158/158 (0 doc song song); hãng Cummins 9 tờ; tần số n1043; bỏ ô nén 11 tờ (`FDK_COMPR_DROP`).
- #1620 `pdf-dot-1a/wintpower` = 9456184feb1f3d4ff39b0db5b15c8565a105a44a, CI xanh. Hình học mẫu R: bỏ xi lanh + dung tích đúng 7 tờ; bỏ ô nén 7 tờ (`WT_COMPR_DROP`). Một tổ máy hai dòng: 6 nhóm web-không-đầu-phát + tờ, KHÔNG gộp (luật chung ở PR riêng).
- quality compr: main 83 → 82 / 82, cây gộp 81; mốc = main (không ghi). Top 30: NCC khác mở loại 0 / 0; bị loại (nén một nguồn) 96 / 4 lượt và 633 / 39 lượt; chưa giải thích 0.
- Báo cáo: `nghiem-thu/fdk-wintpower-sua.md` (+ .tsv), có cách gộp #1620 sau #1619 (mục 6).
- Chờ Khoa: duyệt danh sách nén một nguồn (21 động cơ / 729 dòng, báo cáo mục 3); n1088 fdk "6:1" có từ main (đề xuất PR riêng). Bị chặn: send_message về phiên điều phối bị từ chối (elevated_session_untrusted_device), không lách: đọc tệp này.
