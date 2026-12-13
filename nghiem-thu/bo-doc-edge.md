# Bộ đọc cho bảng Edge: traknus, fg-wilson, stephill, kigerpower (13/12/2026; sửa theo soát #1606)

**Kết luận:** bộ đọc lấy được các số có sẵn trong bảng nguồn mà bản ghi còn trống. Soát #1606 báo dung tích fg-wilson làm tròn loại nhầm 4 dòng, đã sửa. So với main (bộ đọc cũ, cùng dữ liệu): 232 bản ghi đổi, 0 mất, 0 thêm, 0 đảo vai, chỉ ở 4 NCC. 4 dòng 5016-E61TRG3 của IB2300233670 đã trở lại ứng viên.

**PR:** #1606 (NHÁP, không merge), nhánh `bo-doc-edge`, đầu nhánh **`86232d0f`**. Gồm commit gộp origin/main `bf688ef8` (main đã có #1579, #1586, #1597; gộp sạch, không xung đột) và commit sửa theo soát `86232d0f`. Commit bộ đọc đầu: `2e608792`.

**Sửa theo soát #1606** (điều phối 13/12/2026; luật dung tích chung KHÔNG đổi)
1. fg-wilson: dung tích ghi tròn một chữ số ("61.1l", "2.2l") để TRỐNG (`litreRound`, note "dung tích ghi tròn một chữ số"). Bản ghi giữ nguyên, đường kính × hành trình vẫn đọc. Cả 79 ô fg-wilson hôm nay đều dạng này, nên fg-wilson không cho dung tích nào.
2. stephill: hai ô "MGW 1755 KG" (n103) / "MGW 1766 KG" (n2005) không đọc (không có basis); note "ô không đúng dạng thông số".
3. spec-diff đầu cũ `bf688ef8` ↔ `86232d0f`: đúng 81 bản ghi đổi (79 "disp bỏ" fg-wilson, 2 "weight bỏ" stephill), 0 mất, 0 thêm, không gì khác.

**Phần còn lại của bộ đọc** (không đổi so với lần trước)
- traknus (`POWER_AFTER_PARTS`): 104 / 104 bản ghi có công suất theo tiêu đề cột Prime / Standby. "Base Load" không đọc. PL300P standby "339 | 220" để trống mức standby.
- fg-wilson / stephill / kigerpower (`LABEL_SPEC_SHEETS`): nay có 234 giá trị thêm. Gồm đường kính × hành trình 80 (fg-wilson), dung tích 30 (kigerpower, cc nguồn ghi), bồn dầu 48, khối lượng 44, độ ồn 32. Giá trị nguyên văn, không quy đổi.

**Số liệu đo (đầu `86232d0f`, gốc = origin/main `bc4bcc41`)**
- spec-diff: 75.078 → 75.078 bản ghi; 232 đổi (traknus 104, fg-wilson 80, kigerpower 30, stephill 18), 0 mất, 0 thêm, đảo vai 0 → 0. Có 338 giá trị thêm (power 104 + 234 thông số), 0 mất, đều có nguyên văn trong dòng nguồn (`.tsv` phần `spec-diff`).
- verify 0 lỗi; quality --check không chỉ số nào xấu đi; tab-to-may-so 0 lệch cả 10 mục; test suppliers 3.020 (3.018 đạt, 2 bỏ qua, 0 hỏng, có `bo-doc-edge.test.mjs` 11 ca); spec-norm 251 / 251.
- Top 30 (`do-gop.mjs`, bidhist tải 2026-12-13T05:56Z, 990 gói / 1.129 lượt, 0 lượt lỗi, ba cây cùng bidhist + `cn`): main ↔ nhánh có 125 lượt đổi. Giải thích đủ ở dưới.
- IB2300233670 (HSMT ≥ 61.123 L): kaihua KH1800GF, mecca MC2500P ×2, agg-fuzhou P2500E5 có mặt ở main (152 / 112 / 112 / 62), MẤT ở đầu cũ `bf688ef8`, CÓ LẠI ở đầu mới (160 / 120 / 120 / 70). Mỗi dòng +8 vì có fact đường kính × hành trình mới; vẫn dưới điểm hạng 30 (170) nên top 30 của gói không đổi.

**Câu cần Khoa quyết** (đề xuất kèm theo)
1. Nhãn khác trên các tờ chưa đọc: tốc độ, điện áp, kích thước, dầu, tỉ số nén "23:01", giờ chạy, "DAILY TANK" traknus n102, "ENGINE PANEL" DSE traknus. Đề xuất: phiên riêng, đo top 30.
2. Dung tích fg-wilson: nay để trống cả 79 ô. Nếu muốn dùng, phải sửa luật dung tích chặt để số tròn một chữ số không loại chặt, và đo cả 1.129 lượt. Đề xuất: để trống như điều phối chọn.
3. fg-wilson n2001–2008 in mỗi ô hai lần, không đọc. Đề xuất: sửa ở dữ liệu (cào lại), không sửa bộ đọc.
4. kigerpower n2010 KG13000E chưa có bản ghi ("Rated Power (VA)"). Đề xuất: để nguyên.

## Top 30 main ↔ nhánh: giải thích mọi dòng đổi
Danh sách đủ: `bo-doc-edge.tsv` phần `top30` (540 dòng) và `ung-vien-roi` (79 dòng, kèm lý do in từ `candidates()`).
- **Đổi điểm (115 dòng):** mọi dòng +8. Nguyên nhân: 8 điểm cho mỗi khoá fact động cơ mới (`eKeys` của `candidates`); nay chỉ còn bore của fg-wilson và disp của kigerpower. Động cơ: 404D-22G1 33, 1103D-33G3 15, 1104D-44TG2/3 15, 1506D-E88TAG4 7, 1104C-44TG2/3 6, 1103C-33TG2/3 5, 5016A(C)-E61TRG3 6, KG178F / KG192F / KG1100F / KG186F / KG186FA / KG188F 28. 9 dòng NCC khác cùng động cơ cũng được cộng: koten, world-power-fuzhou, voltgent ×2 (404D-22G1); tecnogen, hgi ×2 (1103D-33G3); kaihua, mecca (5016A(C)-E61TRG3). Không dòng nào bị trừ điểm.
- **Vào top, trước không là ứng viên (16 dòng, đều traknus):** nay có công suất nên qua lọc cỡ máy.
- **Vào top, đã là ứng viên (33 dòng):** 19 dòng tự lên điểm (kigerpower +8 ×14, fg-wilson +8 ×5). 14 dòng giữ điểm (ade 6, cgm 2, conductorjasa, kangwo, bobig, jet, lees, genmac), được kéo lên vì dòng trên rời danh sách.
- **Rời hẳn danh sách ứng viên (79 dòng, 25 gói, 14 trong số đó đang ở top 30):** chỉ dòng của chính kigerpower (68) và fg-wilson (11), luật `disp` có sẵn; không dòng NCC khác nào bị loại (đầu cũ loại thêm agg-fuzhou 5, mecca 2, kaihua 1).
  - kigerpower 68 dòng: dung tích nguồn ghi bằng cc (0,296–1,247 L) dưới ngưỡng HSMT, ví dụ "dung tích 0.733 L < 2.67 L HSMT yêu cầu".
  - fg-wilson 11 dòng, đều 404D-22G1 ở 6 gói (IB2400531851, IB2500189560, IB2500460613#2, IB2500471911, IB2500476713, IB2500531255), HSMT ≥ 2,3 L. Lý do "dung tích 2.22 L < 2.3 L HSMT yêu cầu" là `calcL` = đường kính × hành trình × xi lanh của luật S1 (soát #1330, Khoa 07/12/2026): 84 × 100 mm × 4 = 2,217 L. Số này là dung tích thật của động cơ, không phải số làm tròn.
  - Báo cáo lần trước thiếu 3 gói (IB2300215868, IB2300329776, IB2400339967). Với đầu mới, IB2300329776 (≥ 1,64 L) và IB2400339967 (≥ 2,2 L) chỉ còn dòng kigerpower rời. IB2300215868 (1506D-E88TAG4 8.8 L > trần 6.8 L) không còn dòng nào rời, vì dung tích fg-wilson đã để trống.
- **Rời top nhưng vẫn là ứng viên (44 dòng: cameo 12, ade 6, welland / cgm / lister 4, tecnogen 3…):** bị đẩy xuống dưới hạng 30. Điểm của chính chúng không đổi.
- **Đổi hạng, cùng điểm (318 dòng):** chỉ dời vị trí.

## Cách đo
- spec-diff: `node suppliers/spec-diff.mjs git:origin/main . --gate` và `git:bf688ef8 .`.
- Top 30: `do-gop.mjs` trên ba cây: origin/main `bc4bcc41`, đầu cũ `bf688ef8`, đầu mới `86232d0f`. Lý do loại lấy bằng bản sao tạm của `do-gop.mjs` lọc 25 gói và in `dropped[].why` (scratchpad, không commit). bidhist lưu ngoài repo.

## Bẫy (đã ghi `web/CLAUDE.md`)
- traknus đi nhánh `mesinRow` vẫn không ra công suất (hai cột Base Load làm lệch dòng đơn vị khỏi `titledPowers`).
- `specFits` loại "280.0 Litres": bộ đọc theo nhãn dùng `SPEC[key].ok`. Bản ghi `fromLine` phải được đặt `lines`.
- Dung tích tờ ghi tròn một chữ số mà luật dung tích chặt coi là số chính xác: loại nhầm động cơ đúng (soát #1606). Để trống, không đọc.
