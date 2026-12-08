# Soát lại #1355 lần 2 (đầu 189ac914) — phiên soát cloud, 08/12/2026
KẾT LUẬN: ĐẠT. Không sửa PR, không merge.
- Phạm vi soát: phần sửa sau `soat-1349-1355.md` — L1 (cgm 800B), Q1 (GP280 A/S), Q2 (600B) theo Khoa 08/12, và việc tác giả rà lại
  58 dòng với mọi tờ hãng. Diff PR ↔ origin/main 294b936b chỉ gồm `web/catalog.js`, `cn/` + `datasheets/` của green-power / cgm, test,
  `suppliers/CLAUDE.md` (phần còn lại của các commit gộp là của main: #1349, #1351, #1358–#1360).
- Ba ô đã sửa đúng, tự đọc bản ghi `fromSupplier` (gốc ↔ nhánh):
  · cgm 800B n1066 `12M26G900/5`: xi lanh 12, dung tích 31800 cc (giữ). Tờ hãng `sources/baudouin/1015.md` "| N° of Cylinders | 12",
    dòng "| 12M26G900/5 | 793 | 725 | …".
  · green-power GP280 A/S n1103 `DC09 072A 0211`: xi lanh 5 (giữ) — Khoa 08/12 Q1 (= DC09 072A, Scania `sources/scania-engines/2003.md`
    "No of cylinders            5 in-line").
  · cgm 600B n1061 `6M33G660/5`: xi lanh 6 (giữ) — Khoa 08/12 Q2 (tờ họ 6M33 `sources/baudouin/1012.md` "| N° of Cylinders | 6").
  · 55 / 58 dòng còn lại: giá trị bản ghi giống hệt đầu cũ 67d557bb mà lần soát trước đã kiểm (`soat-1355-lan2-58dong.tsv`).
- Rà độc lập tờ hãng (mọi `cn/*.json` role engine_maker + mọi tệp `sources/<id>/` của chúng, so khoá bỏ dấu cách / gạch):
  · DP054CC, DP086CB, DP126CD, DP126CE, DP158CC, DP158CD: chỉ xuất hiện ở 3 dòng menu sản phẩm của mỗi trang hd-hyundai-infracore 2001–2013
    (39 dòng); không có trang thông số / "| model | …" của các mã này → không có tờ hãng: để trống đúng.
  · S16R2-PTAW2-E: 0 dòng (shanghai-mhi-engine chỉ có tin S16R2 / S16R2-PTAW-C); DC13 072A 0214: 0 dòng, họ "DC13 072A" 0 tệp → để trống đúng.
  · 12M26G900/5: 7 dòng (baudouin 1005 / 1007 / 1015 / 119 + cn) → đã giữ. 6M33G660/5: 0 dòng đúng mã, họ 6M33 ở 21 tệp → theo Q2.
  · Mã cũ của bảng tổng (P086TI, DP086LA, P158LE, DP158LC, DP180LA / LB) CÓ trang Hyundai, nhưng sau `setmodel` dòng bảng tổng mang mã tờ
    riêng nên số xi lanh của nó so với mã mới — luật để trống vẫn đúng. 20V 4000 G14F: 0 tệp.
- spec-diff (tự chạy, origin/main ↔ main + PR): 65.312 → 65.312, khác 79 (lần trước 82: xi lanh bỏ 20 → 17, đúng 3 ô trên); power 26,
  model 25, disp bỏ 4, disp thêm 9, bore +2, cyl +2, freq 7; 0 mất / 0 thêm; đảo vai 0 → 0.
- verify.mjs: 436 hồ sơ, 0 lỗi; one-source 0 lỗi. Test gp-cgm-tong + sheet-formats + bang-bo-sot: 19 / 19 qua.
- Top 30 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng bidhist 08/12 01:49Z, 875 gói / 995 lượt / 0 lỗi): gốc 294b936b ↔
  main + PR (54a1d3bd): 29 lượt top / 76 `all` / 56 `dropped`, 145 dòng (39 RA, 37 VÀO, 67 đổi hạng, 2 chỉ đổi điểm). So với đầu cũ
  67d557bb: 0 lượt khác ở top, `all`, `dropped` (ba số xi lanh giữ lại không đổi điểm dòng nào). Gốc 294b936b giống gốc f5d2fecc lần trước
  từng byte. Vì vậy 145 dòng = đúng 145 dòng tsv tác giả đã khớp 145 / 145 và đã giải thích ở `gp-cgm-cells-1.tsv` (`soat-1349-1355.md`).
- Còn nguyên ghi nhận không chặn của lần trước: 5 lượt top đổi chỉ do dòng NCC khác cùng khoá (genmac KDI2504TM30, aosif DP158CC), không
  có dòng gp / cgm đổi trong `all` — câu "mỗi lượt đều có ≥ 1 dòng gp / cgm đổi" trong báo cáo tác giả vẫn nên sửa chữ.
- Câu cần Khoa: không.
