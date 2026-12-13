# mot-to-may-sua-nho: sửa nhỏ sau soát #1637 (13/12/2026)

**Kết luận**
- PR nháp #1653 (nhánh `claude/mot-to-may-sua-nho`, từ `origin/main` `2b2de0d2` có #1637), đầu `fbb95ac1`, CI xanh (suppliers, server). Không merge.
- (1) `powerAgree`: lệch ≤ 0,5 HOẶC (≤ 1 VÀ ≤ 1 %). 7 cặp pauway gộp lại (PWP10 7 ↔ 7,2 kW, PWP17, PWP33, PWP30, PWY22, PWY40, PWY40Y); 12 ↔ 13 kVA, 15 ↔ 12,5 kVA (fg-wilson P13.56), 9,4 ↔ 10 vẫn chặn.
- (2) Khác nhóm xếp do MÁY 60 Hz (`silent60`): chỉ gộp khi bảng web ghi Hz hoặc tên tổ máy web có hậu tố "60" / "-6". kaihua KH-24GF / KH-32GF / KH-200GF và thêm **KH-80GF** (cùng kiểu: bảng web n121 không ghi Hz, tờ 60 Hz) không gộp nữa.
- **Lệch brief có chủ ý (cần điều phối xác nhận):** điều kiện Hz / hậu tố CHỈ áp khi hai dòng khác nhau ở máy 60 Hz, KHÔNG áp khi khác nhau ở câu đồng bộ thương hiệu (`syncOff`). Bản đầu (`71ded6a3`) áp cho mọi nhóm xếp: đo đủ gói mất 195 gộp đúng (pauway PWP165 / PWC… web n104 / n105, kaihua HC… Volvo / MTU n124 / n125: web không ghi đầu phát nên đạt câu đồng bộ, tờ ghi đầu phát trái câu; cùng một máy). Đã sửa ở `fbb95ac1`.
- (3) `suppliers/CLAUDE.md`: một mục mới cho `oneSetRows` / `powerAgree` / calcL: CHỈ dung tích tính từ hình học được làm tròn theo số chữ số của ngưỡng (`roundCompat`); số nguồn / bản chuẩn vẫn so thẳng (`lowOf`, luật Khoa 22/11). Kèm bẫy "áp điều kiện Hz cho mọi nhóm xếp".

**Số đo** (do-gop đủ 990 gói / 1.129 lượt để tìm mọi lượt có cặp đổi, 0 lỗi, bidhist tải 2026-12-13T09:55:08Z; gốc `2b2de0d2` ↔ nhánh `fbb95ac1`)
- 240 lượt có cặp gộp đổi: thêm 277 lượt-cặp (7 cặp pauway: PWP17 ×76, PWP10 ×58, PWP30 ×33, PWP33 ×30, PWY22 ×27, PWY40 ×27, PWY40Y ×26), bớt 57 (kaihua KH-200GF ×18, KH-24GF ×15, KH-32GF ×14, KH-80GF ×10).
- **Top 30: 0 / 1.129 lượt đổi** (thứ tự và điểm giống hệt); `all` giống hệt theo đa tập (khoá + điểm) ở mọi lượt: điểm không đổi. Các cặp đổi đều nằm ngoài top 30 hiện nay (máy pauway cỡ 9–41 kVA, kaihua web n121).
- Test `suppliers/mot-to-may-mot-dong.test.mjs`: 13 / 13 (ca mới: 7 cặp pauway, 9,4 ↔ 10 chặn; KH-24GF không gộp; PWY900-60 / HC34GF60 / P13.5-6 / web ghi Hz gộp; khác nhóm do đồng bộ gộp không cần Hz). Hai test mới HỎNG trên main (kiểm đúng chỗ đổi), đạt trên nhánh. CI suppliers xanh (chạy `suppliers/*.test.mjs` + verify).

**Câu cần quyết**
1. Giữ cách áp điều kiện Hz / hậu tố chỉ cho khác nhau ở 60 Hz (đề xuất: GIỮ; áp cho cả câu đồng bộ làm mất 195 gộp đúng, xem trên).
2. KH-80GF (ngoài 3 cặp soát nêu) cũng không gộp theo cùng luật: đề xuất chấp nhận.

## Chi tiết
- Mã (`oneSetRows`): sau `if (tierOf(keep) < tierOf(drop)) continue;` thêm: `is60(keep) !== is60(drop)` VÀ dòng web (`sheetParts` false) `u.freq == null` VÀ tên không khớp `/(?:60|-6)$/i` → không gộp. `is60` mặc định `r.silent60`.
- Cách đo: `do-gop.mjs` chép ra phiên (không commit) ghi thêm mọi dòng có `sameSet` (`gop`), so gốc ↔ nhánh mọi lượt; TSV `mot-to-may-sua-nho.tsv`: `gop-them` / `gop-bot` (lượt, dòng giữ ← dòng gộp), không có dòng `top-*` vì top không đổi.
- Lượt đo bản `71ded6a3` (bỏ): gốc `7d96ae8f` ↔ `71ded6a3`, thêm 273, bớt 195, top 0 đổi.
