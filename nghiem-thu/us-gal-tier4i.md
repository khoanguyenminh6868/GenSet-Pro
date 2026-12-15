# us-gal-tier4i — PR #1768 (litres (US gal) | A (B) → A L) + PR #1767 (Tier 4i) — 2026-12-15T08:30Z

**Kết luận:** hai PR nháp xong, CI xanh toàn bộ trên SHA chốt, mergeable clean. Không merge.

**PR #1768** `feat/us-gal-nhan-dong` (base #1750 `feat/gop-nhan-dong-co` @8cc970ce) — SHA chốt `07ca74b8c31bcbb50de0feb62ceb64f64f1528a1`
- `spec-norm.js` `capacity()`: nhãn "…, litres (US gal)" + ô "A (B)" → A L (đơn vị nhãn, Khoa chốt 15/12); số trong ngoặc không đọc / không quy đổi. Khoảng và nhãn chỉ "litres" giữ như cũ.
- Ô đổi: 46 dạng (27 nước làm mát, 19 dầu), đều tờ perkins.com; 46 / 46 khớp dòng nguyên văn `sources/perkins/<n>.md`, số = số đầu, đơn vị L.
- Catalog (normalizeRecord 87.974 bản ghi, spec-diff): 0 đổi. Bản chuẩn: 95 doc động cơ, chỉ `coolant_capacity` / `oil_capacity`; 162 mục "A (B)" → 75 gộp vào mục A L có sẵn, 87 thành mục A L riêng; 0 id mất, 0 mục khác mất / lạ.
- Màn Động cơ (dòng số hãng): 162 ô hết "chữ nguồn, chưa đọc ra số"; 9 ô hai dòng → một (nước làm mát 1103A-33G/TG1/TG2, 1104C-44TAG2, 2806A-E18TAG1A/TAG2; dầu 1104C-44TAG2, 2206A-E13TAG5/TAG6). Vẫn hai dòng vì khác số: dầu 1103A-33x 8,3 / 7,9; nước làm mát 2206A-E13TAG5/6 51,4 / 51; dầu 4012-46TAG2A 157,5 / 177,6.
- Gợi ý: CAT.build, modelFacts, engineStd không đổi băm; otherOf đổi 77 động cơ chỉ `oil_capacity` (bước chấm). **Top 30 (do-gop.mjs, gốc 8cc970ce ↔ f2ef0794, cùng bidhist + cn, 990 gói / 1.129 lượt / 0 lỗi): giống từng byte.**
- verify 0 lỗi; quality --check không xấu đi; test suppliers 20/20, spec-norm 271/271, Playwright so-hang-con-thieu + gop-nhan-dong-co 11/11.
- Ca bàn giao KHÔNG đổi: dầu 2806A-E18TAG1A "62 (16.4)" — nhãn vỡ dòng ở tệp nguồn (C1).

**PR #1767** `fix/tier-4i` (base main @f432dad2) — SHA chốt `099bf485aa58b7c5383c37fdff899d8c440861fd`
- `spec-norm.js` `emission`: "Tier 4i" / "T4i" → mức "4i" (trước "4"); "i" phải liền số và hết từ ("Tier 3 i.e." không khớp). "Tier 4 Final" vẫn 4F.
- Ô đổi: 6 (wiseke-taizhou n107 403D-11G, 403D-15G, 404D-22G, 404D-22TG, 404D-22TAG; aurora-generators n1002 404D-22TG "U.S. EPA T4i") trên 275.305 thông số; 0 thêm / mất.
- Bản chuẩn: 5 doc (cùng 5 mã), chỉ level 4 → 4i. Ô lọc tab Động cơ (loc-dong-co-so --keys): 2 model đổi (403D-11G, 403D-15G "Tier 4" → "Tier 4 Interim"); 3 mã 404D lấy khí thải tờ hãng nên không đổi. Chi tiết Tổ máy hiện "Tier 4i".
- quality --check không xấu đi (không đổi baseline). Top 30 không đo: bot không đọc khí thải qua spec-norm (normFig chỉ engPower; std-engine không có khí thải).
- Test spec-norm + loc-dong-co + to-may-thong-so-bo-phan 301/301.

**Câu chờ Khoa** (`cau-hoi/us-gal-tier4i.md`, không chặn): C1 nhãn vỡ dòng perkins n1057 / n1090 (9 ô) — đề xuất ngoại lệ tường minh; C2 ô khoảng dưới "litres (US gal)" (11 ô dầu) — đề xuất giữ chữ.

**Phép kiểm:** tự chạy hết (script riêng ngoài nhánh, scratchpad): normalizeRecord mọi bản ghi, spec-standard --out trước/sau, loc-dong-co-so --keys, kiểm chữ nguồn, băm đầu vào Gợi ý, do-gop. CI: #1767 suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49488161167 , web/khong-cat-chu …/49488161141 , spec-diff …/49488161127 , server …/49488161248 ; #1768 suppliers …/49491112758 , web/khong-cat-chu …/49491112601 , spec-diff …/49491112657 , server …/49491112636 .
Danh sách đủ: `nghiem-thu/us-gal-tier4i.tsv` (458 dòng: ô spec-norm, mục bản chuẩn, ô màn, otherOf).

---

## Chi tiết
- Bẫy mới (ghi `web/CLAUDE.md` ở #1768): tờ perkins n1057 / n1090 nhãn "…, litres" rồi "(US gal)" ở hàng sau tệp nguồn → bảng thiếu "(US gal)".
- Đo top 30: lượt gốc đầu bị ngắt (timeout đặt nhầm) rồi chạy lại từ đầu với tệp bidhist đã lưu (băm khác bản tải trực tiếp) → hai bên chung một bidhist. Bidhist lưu ngoài repo, không commit.
- Base #1768 là #1750 (chưa merge): khi #1696 / #1750 merge, #1768 cần đổi base sang main; main đã có #1755 sửa `disp` (không đụng `capacity()`).
- #1767 và #1768 cùng sửa `web/spec-norm.js` ở hai hàm khác nhau (emission ~dòng 812, capacity ~dòng 845): kỳ vọng gộp không xung đột, chưa thử.
