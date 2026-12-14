# to-may-sua-nho — bảy việc nhỏ ở bộ đọc tờ (`web/catalog.js`), 14/12/2026 (UTC)
**XONG, chờ soát.** PR nháp **#1661** `fix/to-may-sua-nho-1412`, đầu **`c4ae9927`** (đã gộp main `4d03813f`; từ 4dbfe175 main chỉ thêm tệp bộ nhớ bot). Không merge.
Danh sách đủ: `to-may-sua-nho.tsv` (cột 1: `spec-diff` 325 ô, `genlitec-bang-cu`, `fdk-9-to`, `mpmc-chu-thich`, `top30` 653 dòng).
1. **longkai**: `LONGKAI_DROP` +2, bỏ riêng `bore` n1082 LG250C NTA855-G2 "125*147" (9 NCC 140×152) và n1074 LG160C QSL8.9-G2 "114*135" (5 NCC
   114×144,5). Luật Khoa 24/11, không ghi số thay.
2. **gfe `gfeG`**: 56 / 56 tờ đọc "| Phase / Poles | 3-Phase / 4-Pole" (`phase`, `altPhase`, `poles` "4") + "| Power factor | Cos Φ = 0.8" (`pf`) của
   trang đầu phát, chỉ khi dòng đầu tờ ghi cùng số (n1076 GFE35CSC-1 đầu "Φ = 1" ↔ trang "0.8": không pf). S1L2-R1 (n1064, n1079) không `altPhase`
   (đầu phát một pha, soát #1361 N2, bắt bởi test `to-hang-n1-n3`). Chỉ thay `rows` của 56 bảng (KHÔNG chạy `merge-specs`: nó thêm 2 bảng lạ).
3. **genlitec bảng cũ**: KHÔNG do cổng "nhãn một lần" (11 tờ: mọi nhãn một dòng). 15 bản ghi mất cyl / disp / compr: 11 đầu phát = đúng vai;
   n1002 / 1003 nén = `drop` Khoa 13/12 (giữ); n1010 / 1012: luật hình học bỏ 4 xi lanh + 2.3 L vì ô "85 x110" → `SHEET_BORE_ONLY` chỉ bỏ ô bore
   (y quyết định cũ cùng dòng 24/11, 01/12; 7 NCC ghi 4 / 2.3 L / 85×100).
4. **fdk 9 tờ** (sau #1656): chữ `sources/` = `pdf-dot-1/tai-1a` từng ký tự; đúng 9 tờ đổi (+ "| Engine Manufacturer | Cummins"). `cn/` ĐÃ CÓ từ
   trước → chỉ `datasheets/` đồng bộ; danh mục fdk 0 đổi.
5. **maverick n1004 AGF-66S** (Khoa duyệt 14/12): `MAVERICK_PRIME_ONLY` nạp CHỈ prime 60 kVA / 48 kW từ dòng nhãn nhầm "AGF-69/S", khi khối đầu phát
   cùng tờ ghi "Alternator prime power (KW) 48 / (KVA) 60"; standby 66 / 53 không nạp. Mọi spec khác của 2 bản ghi giữ nguyên.
6. **mpmc** MCL200(S)-1 QSL8.9-G2 nén 17.73:1: `why` "chờ Khoa" → "Khoa duyệt bỏ 14/12/2026"; hành vi không đổi (spec-diff mpmc 0).
7. **fdk n1088** FDK-P165/H1 1106A-70TAG2 "| Compression Ratio | 6:1" (Khoa duyệt 14/12): `FDK_COMPR_DROP` bỏ riêng ô nén (20+ NCC ghi 16 / 17 / 18.2), dòng giữ.
**Kiểm** (c4ae9927 ↔ main 4d03813f): spec-diff 80.297 → 80.297, 113 đổi + maverick 2 bản ghi (ghi "mất 2 / thêm 2" vì dòng bản ghi 0 → 2; theo nội
  dung chỉ thêm công suất prime), **chỉ 5 NCC** (gfe 108, maverick 2, genlitec 2, longkai 2, fdk 1); ô: phase +108, pf +106, altPhase +50, poles +52, cyl +2,
  disp +2, bore −2, compr −1 (fdk n1088), power +2; đảo vai 0 → 0. verify 0 lỗi; `quality --check` đạt; tab-to-may-so 0 lệch cả 10 mục; web/test node 322 / 322; test
  suppliers 3.320: 3.318 đạt, 0 hỏng, 2 bỏ qua; Playwright (đo ở f06b4c05) 411 / 416 — 5 ca tải tệp hỏng Y HỆT trên main ở container này.
**Nén / dung tích / xi lanh mới**: chỉ 4 ô genlitec (4 xi lanh, 2.3 L × 2), khớp mọi NCC khác; không ô mâu thuẫn.
**Top 30** (do-gop 2 lượt song song, cùng bidhist 13/12 22:04Z, 990 gói / 1.129 lượt, 0 lỗi; gốc main 4dbfe175 (code + dữ liệu = 4d03813f), nhánh c4ae9927): 1.074 y hệt,
  **55 lượt đổi top**. **MỞ LOẠI 4** = đúng 4 dòng maverick AGF-66S (4DX23-78D + WR224E16: có công suất lại, việc 5); **LOẠI MỚI 0**. 1.697 dòng đổi điểm
  trong `all` (long-gen, sr-genset, rcg-power, uleengen…: động cơ / đầu phát trùng bản ghi đổi — S1L2-R1, S4L1D-E4 / -F4 — qua bản chuẩn).
  Trong top: VÀO 44 (34 NCC khác qua bản chuẩn, 4 dòng bản ghi đổi, 6 lấp chỗ), RA 44 (đẩy), đổi điểm 64, đổi hạng 501. **0 dòng chưa giải thích.** Ô nén n1088 (việc 7): so nhánh trước ↔ sau việc 7 = 0 / 1.129 lượt đổi.
**Câu cần Khoa quyết** (không chặn): genlitec n1041 GSC20S6-II 4Z2.3-G21 (tờ mới #1648) ghi "80 x100" → luật hình học bỏ cả 4 xi lanh + 2.3 L.
  Đề xuất: thêm `SHEET_BORE_ONLY` (chỉ bỏ ô bore) theo căn cứ 7 NCC; chưa làm (ngoài phạm vi).
**Ghi chú**: soát #1648 ghi "13 bản ghi"; đếm từ `soat-1648-bang-cu.tsv` là 15 (11 đầu phát + 4 động cơ), liệt kê ở tsv. Bẫy mới (ghi ở
  `suppliers/CLAUDE.md`): `datasheets/<id>.json` có thể lệch `cn/<id>.json`; danh mục đọc `cn/`.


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
