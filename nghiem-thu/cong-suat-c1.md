# Nghiệm thu: cong-suat-c1 (16/12/2026), nạp công suất động cơ lô C1 của codex-3lo-1612
Kết luận: nạp được 20 / 500 động cơ (Baudouin, đều từ tên miền chính hãng), qua 2 PR nháp. 480 không nạp: 377 chỉ có nguồn đại lý, 20 không tải được tệp, 83 có tệp nhưng trái luật (tờ tổ máy, không ghi mức, cả họ, chưa có bộ đọc, tên miền chưa xác nhận).
PR (nháp, base main, chưa merge, cần soát cloud đo top 30 vì có thêm fact công suất):
- #1834 `codex-nap/cong-suat-c1-weichai`, đầu nhánh 131917a6698421397115da4e3ece3413803cd0b1: 6 trang dòng máy Baudouin trên en.weichaipower.com → weichai-power n1015–1020 (bảng `makerAcrossFacts`, chỉ vào modelFacts). 19 động cơ C1 + 4 ngoài lô có công suất. Bỏ 6 hàng `6M31G…/6` ghi 1500 rpm.
- #1835 `codex-nap/cong-suat-c1-baudouin`, đầu nhánh 1f59f307f6f9cba72f5b502237bcc2e740baa079: brochure 4M10 PK.S.308 (baudouin.com, n7009) + 8M33 revE (us.baudouin.com, n7010) → `brochureRatings`. 3 động cơ có công suất (4M10G4D0/S, 8M33G800/6, 8M33G900/6). Hai động cơ 8M33 sau cũng có ở #1834 với CÙNG số (826 / 909, 910 / 1012 kWm @1800).
Kiểm (gốc 2ac604a6f, so toàn bộ, cả hai nhánh):
- verify 439 bản ghi, 0 lỗi; `quality --check` không chỉ số nào xấu đi.
- spec-diff: 88.356 = 88.356, khác 0, mất 0, thêm 0, đảo vai 0, không đổi tần số / số pha. #1834: makerAcrossFacts 52 → 63 (11 bảng mới, danh mục không đọc).
- modelFacts: #1834 238.658 → 238.807, mất 0, thêm 149 (engPrime 47, engStandby 47, disp 55); mọi số mới nằm trong chữ dòng nguồn, mọi dòng có trong tệp nguồn: 0 lỗi. #1835 mất 0, thêm 0.
- Bản chuẩn: 11.793 doc, mất 0 doc, mất 0 giá trị. #1834 +102 giá trị / 55 doc, 23 động cơ có thêm power_kwm; #1835 +20 giá trị / 8 doc, 3 động cơ. Hợp hai PR: 24 động cơ, 20 thuộc C1.
- Test mới: `suppliers/cong-suat-c1-weichai.test.mjs` (4 ca), `suppliers/cong-suat-c1-baudouin.test.mjs` (2 ca), pass.
- Top 30: CHƯA ĐO (đo trên cloud, theo luật).
- #1834 đặt lại lên main bd607e372 sau khi đo, chỉ để gỡ xung đột `suppliers/CLAUDE.md` (bẫy (25) merge-specs xoá bảng chỉ ở cn/ của weichai-power, (26) 6M31 /6 ghi 1500 rpm). Dữ liệu không đổi, test pass lại.
Tải: 0 lượt Firecrawl, 0 lượt curl (chỉ dùng tệp Codex đã tải ở `codex/cong-suat-1612`, `firecrawl-cong-suat-1612`).
Câu cần Khoa quyết (`cau-hoi/cong-suat-c1.md`, không chặn PR): C1 yc-europe.com, C2 cnpc.com.cn, C3 tờ PK.S.308 có URL đã có thì brochure không đọc, C4 Fiche 4M11, C5 4 trang khí Weichai chỉ 2 dòng, C6 Deutz BFM 2011, C7 FPT Line UP 2025 / cert2.ivecogroup, C8 VMAN, C9 kofopower.com.
Sự cố: thư mục scratchpad dùng chung với phiên khác. Phiên này đã ghi đè `scratchpad/domains.mjs` và `scratchpad/append-new.mjs` (của phiên khác) và để lại một phần `scratchpad/std-base` (2.899 tệp, lượt spec-standard bị chính phiên dừng giữa chừng). Không đụng `scratchpad/mf-base.tsv` của phiên khác. Từ đó mọi tệp để ở `scratchpad/c1/`.
Không lặp lý do của codex-nap-1612: không dùng ghaddar / dieselpartsdirect / cdn.shopify / baifapower / tech-expo.ru / sdec-engine.com / vpcenter.bg.

## Không nạp theo lý do (480)
| Lý do | Số |
|---|---|
| Codex chỉ tìm được nguồn đại lý / bên thứ ba (reseller) | 377 |
| Không tải được tệp (404, 403, hết giờ, fc 500) | 20 |
| MTU: tờ tổ máy, "Max power" không ghi mức; 6R1600 là sổ tay | 16 |
| Baudouin: 6M31 /6 ×3 (1500 rpm trái 60 Hz), trang dòng máy baudouin.com 4, 16M55 revC 0 hàng, 8M21 cột RPM, 6M21G8D0/S URL đã có (C3), 4M11 Fiche (C4), 6M31G1000/5^, 6M21G385/5 đã có từ #1819 | 13 |
| Perkins: html kVA tổ máy / dải nhiều mã / 0 bảng (5); scene7 power selector 0 hàng, PG620B1 tổ máy (6) | 11 |
| Yanmar: 0 dòng bảng, tiêu đề kW không ghi mức | 7 |
| FPT: brochure chưa có bộ đọc (C7) | 6 |
| Deutz: bố cục chưa có bộ đọc (C6), tờ mobile ISO 14396 | 6 |
| Yuchai: yc-europe.com chưa xác nhận (C1) | 5 |
| Weichai khí: 2 dòng bảng, công cụ từ chối (C5) | 5 |
| HD Hyundai / Doosan: trang máy xúc lật / 0 bảng, tên miền chưa xác nhận | 3 |
| VMAN: chưa có hồ sơ hãng, tên miền chưa xác nhận (C8) | 3 |
| SDEC sdec.vn: cột theo dải mã | 2 |
| Jichai: chờ bộ đọc ô gộp (#1818 nay đã merge, chưa nạp lại ở lô này) | 2 |
| Cummins: NT855-DM một mã nhiều mức (máy thuỷ), QSK19-G3 trang rỗng | 2 |
| CNPC: cnpc.com.cn tờ cả họ (C2) | 1 |
| Kofo: chỉ "Rated output" không mức (C9) | 1 |

Chi tiết từng động cơ: `nghiem-thu/cong-suat-c1.tsv` (500 dòng: model, hãng, loại nguồn Codex, URL, tải, kết quả, lý do).

## Nạp (20)
- #1834: 12M33G6D3/5, 12M33G8D3/5, 12M33G10D3/5 (n1015); 8M33G2D3/5, 8M33G4D3/5, 8M33G770/6, 8M33G800/6, 8M33G900/6 (n1016); 6M31G725/5, 6M31G750/5, 6M31G825/5, 6M31G900/5, 6M31G1000/5 (n1017); 6M33G6D2/5, 6M33G8D2/5, 6M33G8D2/6 (n1018 / n1019); 6M33G6D3/5 (n1019); 16M33G8D3/5, 16M33G0D3/5 (n1020).
- #1835: 4M10G4D0/S (n7009, chỉ 60 Hz 95 / 85 kWm @1800; hàng 50 Hz tờ tự mâu thuẫn bị bộ đọc bỏ), 8M33G800/6, 8M33G900/6 (n7010).
- 6M31G725/5: Codex chỉ tìm được reseller, nhưng mã có trong bảng n1017 (580 / 640 kWm @1500).
