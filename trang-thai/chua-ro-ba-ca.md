# chua-ro-ba-ca — 2026-12-13 13:2x UTC
- XONG: PR nháp #1642, nhánh `claude/chua-ro-ba-ca` (từ `origin/main` `0d72ecc5`, sau khi #1634 merge), SHA cuối `88e5a1f6`, CI xanh (suppliers, server), mergeable clean. Không merge.
- Ba luật: BĐK có tên / hãng mà chưa nguồn → chưa rõ (`noController`); bộ điều tốc mà nguồn mâu thuẫn cơ ↔ điện tử → chưa rõ (`govChecks`); model đầu phát khác model HSMT nêu → chưa rõ + NCC chứng minh tương đương (`altModelChecks`). Sửa `config-prompt.md` 3 chỗ, thêm mục vào `suppliers/CLAUDE.md`, test mới `chua-ro-ba-ca.test.mjs` 10 ca.
- Chấm lại 22 lượt / 102 cấu hình: nền còn 50 / bỏ 43 → PR còn 54 / bỏ 39. Giữ thêm 4 cấu hình: 574589 WP13D385E200, 604739 cỡ 1.000 S12R-PTA, 609805 ×2. 0 cấu hình giữ sai; lũy đẳng 25/25 lượt-cỡ.
- Top 30 `do-gop`: nền ↔ PR giống hệt từng byte. Test suppliers 3.156 qua / 0 đỏ / 2 bỏ qua; verify 0 lỗi.
- Báo cáo: `nghiem-thu/chua-ro-ba-ca.md` + `.tsv`.
- Chờ Khoa: (1) 609805, check hãng đầu phát Leroy-Somer vẫn chưa rõ theo luật cũ (đề xuất: giữ); (2) 595853 không có BĐK nào, chỉ `gaps` nhắc DSE7320, nên vẫn bị bỏ (đề xuất: giữ đúng câu chữ).
- Không đăng lại lượt cũ lên web. Bị chặn: send_message về điều phối (session_011tAj4PjqoKhorAt48WnvbA) bị từ chối (elevated_session_untrusted_device), nên tôi báo qua tệp này.
