# gp-cgm-datasheet — datasheet tổ máy green-power-generators + cgm-italia (phiên con, 08/12/2026)

TÓM TẮT (30 dòng đầu cố định)
- Việc: Khoa 07/12/2026 "cào tất cả datasheet của green-power và cgm"; điều phối 08/12: viết bộ đọc riêng 2 mẫu tờ, PR NHÁP.
- PR NHÁP: xem `trang-thai/gp-cgm-datasheet.md` (nhánh `gp-cgm-datasheet`, gốc origin/main 2e110d7e). Không merge.
- green-power: 1.296 link PDF tìm thấy; 121 PDF không phải tờ tổ máy (catalog, máy hàn, bơm…); 307 tổ máy.
  Tải / đọc được 300 tờ (31 link lỗi đều có bản khác thay; 7 tổ máy cả 4 bản lỗi: GP30-REHLKO-SV, GP44-YANMAR-0,
  GP100-MITSUBISHI-0, GP50-FPT-0, GP560 TAD1641 / TAD1346 VOLVO, GP100-MTU-0). Lưu 300 tờ n1002–1301 (1 tờ trùng nguyên văn bị
  merge-specs bỏ: GP33 GPL = GP33 GAS) → 299 bảng; 273 bản ghi động cơ MỚI.
  26 tờ không ra bản ghi, có lý do: 21 tờ PSI khí (ô động cơ chỉ ghi dung tích "2.4 L", "6.7LNA"), 3 tờ "4X" (không phải mã),
  2 tờ tổ máy hai động cơ ("2X DC13 505A AE", "2X TWD1683GE"; như bảng tổng, chưa duyệt).
- cgm-italia: 143 model trong catalog; chỉ 75 có thư mục hãng thật (Perkins / Cummins / Mitsubishi / Baudouin, thấy ở link thật,
  không đoán); 74 model FPT / Scania / Doosan / Volvo / Deutz KHÔNG có link → bỏ. Tải 67 / 75 (8 trả 404: 2500P, 1015CU, 1820CU,
  2750CU, 1380MH, 1720MH, 2250MH, 2500MH); đọc được 67 / 67 → 67 bản ghi động cơ MỚI (n1002–1068).
- Tổng: 340 bản ghi thêm (green-power 273, cgm 67).
- Đối chiếu tờ ↔ bảng tổng của chính NCC: green-power so 544 giá trị, KHÁC 28 (27 tờ không có dòng bảng tổng);
  cgm so 497 giá trị, KHÁC 30 (2 tờ không có dòng bảng tổng: 200CU, 500MH). KHÔNG sửa bảng tổng.
  Danh sách đủ: `nghiem-thu/gp-cgm-datasheet.tsv` (58 dòng).
- verify.mjs: 436 hồ sơ, 0 lỗi. quality --check: không chỉ số nào xấu đi. Test: sheet-formats + 11 tệp liên quan, 110 qua.
- spec-diff (gốc 2e110d7e): 0 bản ghi cũ đổi, 340 mới, đảo vai 0 → 0. PR NHÁP #1343, chờ điều phối đo top 30.

CẦN XÁC NHẬN (Khoa)
1. green-power giữ MỘT bản mỗi tổ máy (ưu tiên ST, rồi LE → LI → MC; điều phối 08/12). Công suất 4 bản LỆCH nhau theo đầu
   phát (GP760 ST 670 kVA ↔ LE 680 kVA): số trong danh mục là số của bản ST. Đúng ý Khoa không?
2. Chỗ khác bảng tổng (tsv) — Khoa quyết sửa bảng tổng hay giữ, từng nhóm:
   a. cgm Baudouin: 600B / 680B tờ 6M33 ↔ bảng 6M31; 800B tờ 12M26 (12 xi lanh) ↔ bảng 6M31 8 xi lanh; 600B 6 ↔ 8 xi lanh;
      80B tờ 4M11G90/5 ↔ bảng 4M10G4D0/S. (Bảng tổng ghi 6M31 "8 xi lanh" là sai với mọi tài liệu Baudouin: 6M31 = 6 xi lanh.)
   b. cgm Cummins / Perkins: 350P 2206A-E13TAG2 ↔ 1706A-E93TAG2; 750P 4006-23TA2A ↔ 2806A-E18TTAG5; 410CU QSG12-G2 ↔ G4;
      500CU QSX15-G8 ↔ M15-G8; 1500CU QSK50-G4 ↔ KTA50-GS8; 10P 403A-11G ↔ 403A-11G1.
   c. cgm kVA / kW chỉ khác làm tròn (bảng tổng thêm .4 / .8; 275CU / 315CU standby kVA 302 ↔ 303, 346,5 ↔ 347; 1022P
      prime 818 ↔ 817,6): 17 chỗ; 140CU standby 119 ↔ 123,2 kW (khác thật).
   d. green-power Hyundai: tờ DP054CC / DP086CB / DP086CE / DP126CD / DP126CE / DP158CC / DP158CD ↔ bảng P086TI / DP086LA /
      P126TI-III / P158LE / DP158LC / DP180LA / DP180LB (xi lanh 4 ↔ 6, 6 ↔ 8): tờ mới dùng động cơ khác bảng tổng.
   e. green-power khác: GP2800 A/M S16R2-PTAW2-E ↔ 20V4000G14F; GP330 / 385 / 810 A/P Perkins khác mã; GP88 A/I F36… ↔ N45SM3;
      GP33 A/K-T KDI2504TM40 ↔ TM30; GP33 A/Y-T 4TNV98T ↔ 4TNV98; GP280 / GP560 A/S xi lanh 5 ↔ 6, 6 ↔ 8;
      MTU GP2310 / 2530 / 3100 kVA lệch; GP50 A/K-SV standby 49,5 ↔ 50.
   f. Tờ GP280-HYUNDAI tự ghi tên "GP280 A/V-SV" (chữ "/V" là Volvo): giữ đúng chữ tờ.

## Cách làm
- `suppliers/sheet-datasheets.mjs <id> --urls <tệp> [--text-cache <dir>]`: nhóm link theo tổ máy, đọc PDF bằng pdftotext -table
  (xpdf của Git), chỉ lưu tờ mà tên tổ máy trên tờ khớp tên tệp (tên tệp dính mảnh mã động cơ: phần đó phải nằm trong mã động cơ
  của tờ). Bản tải lại "-0-1" / "-SV-2" cùng nhóm với bản gốc.
- `web/catalog.js` `SHEET_FORMATS` + `SHEET_PICK.gp` / `.cgm`: chỉ NCC trong danh sách, chỉ n 1001–1999, tiêu đề phải là
  "Datasheet: <model tổ máy tờ ghi>". Đọc: model tổ máy, hãng + mã động cơ ở dòng không nhãn (gp) / ô "Motore – Engine"
  (cgm), prime / standby kVA kW, tần số, xi lanh, dung tích, đường kính × hành trình (cgm). Không đọc đầu phát.
  `line` của bản ghi là dòng tổ máy (hai tờ cùng động cơ không bị mergeRepeats gộp: cgm 275CU / 300CU).
- GP10006M31: dropspec xi lanh + dung tích (Khoa 07/12/2026) đặt trong `SHEET_FORMATS` (không đụng khối `cil-green-power`
  của PR #1340).
- Mã có dấu cách ("KSD 1403 NA") nhận như ghi, như ENGINE_CELL_TABLES; Rehlko → Kohler theo ENGINE_BRANDS.
- Bẫy mới ghi ở `suppliers/CLAUDE.md`.

## spec-diff (gốc 2e110d7e ↔ nhánh)
- Bản ghi 64.970 → 65.310: khác 0, chỉ cũ 0, chỉ mới 340, bảng có đổi 340 (đều là bảng tờ mới).
- Đảo vai 0 → 0; tự kiểm cần soát tay 0. Tổ máy `gensetsOf` 0 đổi.
- Chưa đọc được: thêm "ô động cơ chỉ ghi dung tích" 21, "không đọc được model động cơ" 3, "tổ máy nhiều động cơ" 2,
  "bỏ thông số theo tờ" 1 (GP10006M31), "prime lớn hơn standby" +1; các mục khác không đổi.
- Chưa đo top 30 (điều phối đo trên cloud).
