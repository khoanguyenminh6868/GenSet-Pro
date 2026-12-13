# to-may-sua-nho — bốn việc nhỏ ở bộ đọc tờ (`web/catalog.js`), 14/12/2026 (UTC)
**XONG, chờ soát.** PR nháp **#1661** `fix/to-may-sua-nho-1412`, đầu **`f06b4c05`** (đã gộp main `9a15066a` = #1656 vào). CI xanh (suppliers, web, server, spec-diff). Không merge.
Danh sách đủ: `to-may-sua-nho.tsv` (cột 1 = phần: `spec-diff` 322 ô, `genlitec-bang-cu`, `fdk-9-to`, `top30` 625 dòng).
1. **longkai-power**: `LONGKAI_DROP` +2 mục, bỏ riêng `bore` n1082 LG250C NTA855-G2 "125*147" (9 NCC ghi 140×152: depco, fdk, jinlongteng,
   pauway ×2, sunkings, wiseke, xinzhengfa, zhengdian) và n1074 LG160C QSL8.9-G2 "114*135" (5 NCC 114×144,5: hanyang, mpmc, senci, senci-jiangsu,
   yunding). Luật Khoa 24/11; không ghi số thay; ô nén / xi lanh khác giữ.
2. **gfe-power `gfeG`**: đọc "| Phase / Poles | 3-Phase / 4-Pole" → `phase` + `altPhase` "3-Phase", `poles` "4" (khoá sẵn có); "| Power factor |
   Cos Φ = 0.8" → `pf`; chỉ trang đầu phát (trước "Page 2"; bảng BĐK lặp "| Power factor | ○") và chỉ khi dòng đầu tờ "| 50Hz | 1500rpm | 3-Phase |
   Factor Φ = 0.8" ghi cùng số. 56 / 56 tờ in dòng đó. GFE35CSC-1 n1076: đầu "Factor Φ = 1" ↔ trang "Cos Φ = 0.8" → KHÔNG đọc pf. GFE65CSC-1 n1077:
   1-Phase, pf "Cos Φ = 1" (shape riêng gfe). **Thêm (bắt bởi test `to-hang-n1-n3`)**: S1L2-R1 là đầu phát MỘT pha (soát #1361 N2, Khoa 07/12) →
   GFE50PSC n1064 / GFE55CSC n1079 bỏ `altPhase` (như n1038), giữ `phase` tổ máy. 56 tờ đọc lại từ `sources/` (bảng lưu chỉ giữ dòng `keep`), chỉ thay
   `rows` của đúng 56 bảng ở `datasheets/` + `cn/` (KHÔNG chạy `merge-specs`: trên main nó thêm 2 bảng n1003 / n1011 và xếp lại `sources`).
3. **genlitec bảng cũ (soát #1648)**: cổng "nhãn chỉ một lần" KHÔNG phải nguyên nhân — đếm ở cả 11 tờ n1001–1012: mọi nhãn chỉ một dòng. 15 bản ghi
   mất cyl / disp / compr: 11 bản ghi ĐẦU PHÁT = đúng (số động cơ về bản ghi động cơ); n1002 / n1003 nén 17.5:1 = `drop` Khoa 13/12 (giữ bỏ);
   **n1010 / n1012**: luật hình học `sheetGates` (4 × π/4 × 85² × 110 = 2.50 ≠ 2.3 L) bỏ cả 4 xi lanh, 2.3 L và ô "85 x110" → `SHEET_BORE_ONLY` +2 mục:
   chỉ bỏ ô bore (y quyết định cũ cùng dòng: n1010 Khoa 24/11, n1012 Khoa 01/12 dung-tich-285); 7 NCC ghi 4 xi lanh, 2.3 L, 85×100 cho 4Z2.3-G21/-G11.
4. **fdk-energy 9 tờ** (n1034 / 1042 / 1043 / 1044 / 1048 / 1324 / 1327 / 1328 / 1332, sau #1656): chữ `sources/` = nhánh `pdf-dot-1/tai-1a` từng ký tự;
   chạy lại → đúng 9 tờ đổi (+ "| Engine Manufacturer | Cummins"; n1043 thêm "| Output Frequency/ Rated speed | 50Hz/1500rpm"), 323 tờ khác y hệt.
   `cn/` đã có các dòng này TỪ TRƯỚC (cả main cũ 2defa971): chỉ `datasheets/fdk-energy.json` cũ → danh mục fdk không đổi (spec-diff fdk 0).
**Kiểm** (đầu f06b4c05 ↔ main 9a15066a): spec-diff 79.858 → 79.858, **112 bản ghi đổi, 0 mất / thêm, chỉ 3 NCC** (gfe 108, genlitec 2, longkai 2);
  322 ô: phase +108, pf +106, altPhase +50, poles +52, cyl +2, disp +2, bore −2; đảo vai 0 → 0; chuẩn hoá: 0.8 / 1 / 3 / 4 / 2.3 L, không ô `missing` lạ.
  verify 0 lỗi; `quality --check` đạt; tab-to-may-so 0 lệch cả 10 mục (49.592 dòng); test suppliers 3.300: 3.298 đạt, 0 hỏng, 2 bỏ qua; web/test
  node 322 / 322; Playwright 411 / 416 — 5 ca tải tệp (file-transfer ×3, lam-ro, web3 R324) hỏng Y HỆT trên main ở container này (môi trường).
**Nén / dung tích / xi lanh mới**: chỉ 4 ô genlitec (4 xi lanh, 2.3 L × 2) — khớp mọi NCC khác; không ô nào mâu thuẫn, không ô bỏ thêm.
**Top 30** (do-gop, 2 lượt song song, cùng bidhist 13/12 22:04Z, 990 gói / 1.129 lượt, 0 lỗi; gốc = main 9a15066a, nhánh = f06b4c05): 1.075 y hệt,
  **54 lượt đổi top**; **MỞ LOẠI 0, LOẠI MỚI 0** (tập `all` không thêm / bớt dòng nào); 1.693 dòng đổi điểm trong `all` (long-gen 523, sr-genset 509,
  rcg-power 358, uleengen 171, …: dòng có động cơ / đầu phát của bản ghi đổi — S1L2-R1, S4L1D-E4 / -F4 … — qua bản chuẩn pha / số cực / pf).
  Trong top: VÀO 41 (34 NCC khác qua bản chuẩn, 1 dòng gfe, 6 lấp chỗ), RA 41 (đẩy), đổi điểm 64, đổi hạng 479. **0 dòng chưa giải thích.**
**Câu cần Khoa quyết** (không chặn): genlitec n1041 GSC20S6-II 4Z2.3-G21 (tờ mới của #1648, không phải bảng cũ) ghi "80 x100" → luật hình học bỏ
  cả 4 xi lanh + 2.3 L như n1010 / n1012 trước sửa. Đề xuất: thêm vào `SHEET_BORE_ONLY` (chỉ bỏ ô bore) theo cùng căn cứ 7 NCC; chưa làm (ngoài 13 bản ghi).
**Ghi chú**: soát #1648 ghi "13 bản ghi"; đếm từ `soat-1648-bang-cu.tsv` là 15 bản ghi có mất cyl / disp / compr (11 đầu phát + 4 động cơ), liệt kê đủ ở tsv.
Bẫy mới (đã ghi `suppliers/CLAUDE.md`): `datasheets/<id>.json` có thể lệch `cn/<id>.json` (fdk); danh mục đọc `cn/`.

---
## Chi tiết

### Cách đọc lại tờ
Script tạm (không commit): với mỗi bảng tờ của định dạng trong `SHEET_FORMATS`, lấy chữ `sources/<id>/<n>.md` (sau dòng trống đầu), `C.sheetPick` →
`rows`; kiểm đọc lại từ `rows` ra cùng số (như `sheet-datasheets.mjs`); thay `rows` khi khác. Trên main (trước sửa) gfe 56 / 56 tờ cho ra đúng `rows` đang
lưu (đối chứng). Sau sửa: gfe 56 tờ đổi (+2 dòng mỗi tờ; n1076 / n1077 +dòng đầu tờ 1-Phase), fdk 9 tờ.

### gfe — 56 tờ
54 tờ 3-Phase, pf 0.8; n1076 GFE35CSC-1 1-Phase, không pf; n1077 GFE65CSC-1 1-Phase, pf 1 (chỉ bản ghi động cơ: tờ này không có bản ghi đầu phát
từ trước). `poles` chỉ ở bản ghi đầu phát (khoá phạm vi alternator). n1064 / n1079 (S1L2-R1): không `altPhase`.

### longkai / genlitec — ô đổi
`(!) longkai n1074 bore 114*135 → ∅`, `n1082 bore 125*147 → ∅`; `genlitec n1010 cyl ∅ → 4, disp ∅ → 2.3`, `n1012 cyl ∅ → 4, disp ∅ → 2.3`.

### Top 30
Script `top30` (tạm): khoá bản ghi đổi = 93 khoá (gfe 56 tờ, genlitec n1010 / 1012, longkai n1074 / 1082). Dòng VÀO / ĐỔI ĐIỂM có NCC + khoá trùng
bản ghi đổi → "dòng có bản ghi đổi"; khoá động cơ / đầu phát trùng → "qua bản chuẩn"; dòng cùng điểm bị đẩy / lên trong lượt mà mọi dòng đổi đều thuộc hai
loại trên → "đẩy / lấp chỗ". Cả 1.693 dòng đổi điểm trong `all` đều có khoá thuộc tập đó.
