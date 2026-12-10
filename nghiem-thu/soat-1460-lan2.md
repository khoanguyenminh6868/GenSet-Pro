# Soát lại PR #1460 (claude/codex-sua-d-so-cau, đầu c709a6cb) — lần 2, 10/12/2026

**KẾT LUẬN: ĐẠT.** R236 đã sửa đúng; R229, R232 giữ nguyên kết luận ĐẠT của lần 1 (diff không đụng).
- Diff 224a15a0 → c709a6cb: chỉ `suppliers/config-bot.mjs` (+5/−1, một dòng ghép bore × xi lanh) và `codex-d-so-cau.test.mjs` (+17). Không đụng chỗ R229 / R232.
- R236 mới: khi không có cặp cùng dòng / cùng nguồn mà MỌI nguồn đồng ý MỘT đường kính × hành trình và MỘT số xi lanh thì vẫn tính dung tích (như main); chỉ bỏ khi mâu thuẫn. Ca 1004G (100×127×4 = 3,99 L) lại bị loại ở gói đòi ≥ 4,2 – 4,5 L.
- Đo top 30 (`do-gop.mjs`, bidhist 10/12 00:44Z, 875 gói, 995 lượt, 440 NCC, cùng `cn`): main ab1b667d (đã có #1459, #1462) ↔ nhánh đã gộp main (39da6b37, gộp sạch, không xung đột). **0 / 995 lượt đổi** (`top`, `topScore`, `all`, `dropped`, `rowflag` giống từng byte, 0 lỗi). Lần 1 có 3 lượt đổi top (IB2200012854 #0, IB2400311120 #2, IB2400434949 #0) và 3 lượt đổi `all` (IB2300089150, IB2300239791, IB2400595350): cả 6 nay về giống main. Không còn lượt đổi nào cần giải thích.
- Test: `codex-d-so-cau.test.mjs` chép vào cây main → ca R236 (1004G, bore và xi lanh khác dòng) đỏ trên main; ca mâu thuẫn xanh cả hai (main đã bỏ đúng). Trên nhánh gộp: codex-d-so-cau + config-accuracy + ds-vertical 81/81 xanh. CI c709a6cb: suppliers, server xanh.

## Lưu ý
- Kết quả "0 đổi" nghĩa là sau sửa R236 không làm đổi lượt nào trong bidhist hiện có; ca nguồn mâu thuẫn thật chỉ được test đơn vị phủ (không có lượt thật nào trong 995 lượt chạm tới).
- Hai lưu ý nhỏ của R229 ở lần 1 (cờ nhầm khi chỉ khác quy đổi cc↔L, kW↔kVA, kW↔kWm → unclear, hướng an toàn) vẫn còn, không chặn merge.
- Không sửa PR, không merge. Danh sách lượt đổi: `nghiem-thu/soat-1460-lan2.tsv` (rỗng).
