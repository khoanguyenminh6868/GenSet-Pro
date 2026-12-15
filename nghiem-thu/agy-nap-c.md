# agy-nap-c — nghiệm thu (15/12/2026)
- PR nháp: https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1763 (nhánh `agy-nap/c`, chồng lên #1748 `agy-nap/b` @ 1ea48a24), commit d5c17fee6.
- Việc: nạp phần C các tờ chính hãng agy tìm được, mỗi tờ một BẢNG RIÊNG trong hồ sơ hãng, bộ đọc theo bố cục ở `MAKER_LISTS` (web/catalog.js).
- Đã nạp: FPT n1001 (pocket ITA 04/2022, 27 dòng; N45SM1F = NEF45SM1F theo Khoa), Cummins n1010 (G-Drive 0057734, 4 bảng),
  MTU n1006 (1600 3B, 12 model) + n1007 (4000 3D, 19 model), HD Hyundai n1014 (leaflet DP054C / DP086C, 8 model Non-Tier),
  Baudouin n1022 (6M26) + n1023 (6M33), Volvo Penta n114 (D13) + n115 (D8, chỉ dung tích).
- Không nạp: Scania DC13 072A (Khoa bỏ), 6R1600 (sổ vận hành, kW/xi lanh), Baudouin DCP card, HD Tier3 / Tier4F, FPT bản ENG
  (chữ lệch hàng), FPT R24 datasheet e0d9bdc9 + tờ unregulated af5fa2e3 (chưa làm, câu C1), phần MTU #1727 đã có.
- Mức không đọc làm prime / standby: MTU 3E, 3F (DCP); Cummins COP; Baudouin model "^" (chỉ ESP); HD "PRP*".
- Sửa mã ngoài bộ đọc: `modelFacts` `add` (config-bot.mjs) coi fact trùng theo khoá + NCC + dòng + rpm. Trước đó số 1800 rpm
  của dòng FPT / HD bị bỏ (cùng dòng với số 1500 rpm), test bộ đọc vẫn xanh. Đo: mất 0 fact ở MỌI bảng cũ.
- Dòng `rows` dựng bằng ghép chữ poppler `-bbox` theo tung độ (chữ `-layout` lệch cột theo hàng), soát với ảnh trang.
- verify: 439 bản ghi 0 lỗi; one-source 236 bản ghi 0 lỗi. quality --check: không chỉ số nào xấu đi.
- spec-diff git:1ea48a24 ↔ nhánh: bản ghi 81.288 → 81.327, khác 0, chỉ cũ 0, thêm 39 (FPT 27, Baudouin 12), đảo vai 0 → 0,
  chuẩn hoá 0 đổi, tổ máy 1.993 = 1.993.
- modelFacts (stdKeys, MỌI fact): 225.812 → 226.549; mất 0; thêm 737, chỉ từ bảng mới: Cummins 458, FPT 158, Baudouin 56,
  HD 32, MTU 24, Volvo 9. Kiểm độc lập (script riêng): 737 / 737 số có trong dòng, dòng có trong tệp nguồn. Danh sách: `agy-nap-c.tsv`.
- Bản chuẩn: 11.142 → 11.150 doc; 8 doc mới (6M26G450/6, 6M26G500/5, 6M33G633/6^, 6M33G660/6^, 6M33G750/5^, 6M33G825/5^,
  NEF67TM3A, S8000AM1; chỉ hãng / model / công suất của hãng, suppliers 0); 129 doc đổi; 397 mục thêm (power_kwm 394, speed 1,
  model 2). "Mất" 2 = chữ hiển thị model "NEF67 TM4" → "NEF67TM4", "NEF67 TM7" → "NEF67TM7" (không mất số).
- Mục công suất bản chuẩn theo Hz (src NCC hãng): Cummins 50 Hz 158 / 60 Hz 130; FPT 56 / 46; Baudouin không Hz 97 → 117.
- MTU / HD n1014: không thêm mục bản chuẩn mới (model MTU không NCC chào → không doc; số HD trùng mục sẵn có, chỉ thêm id).
- Test: suppliers/agy-nap-c.test.mjs 7 ca (thêm ca modelFacts rpm) + agy-nap-bc, cand-*, to-hang-*, config-one-source,
  mot-to-may-mot-dong: 191 + 7 xanh.
- TOP 30 ỨNG VIÊN: CHƯA ĐO — cần đo trên cloud (máy này kín CPU). Fact động cơ thêm (8 × số khoá fact) đổi điểm `candidates`.
- Bẫy mới (8)–(13) ghi ở suppliers/CLAUDE.md mục "Tờ chính hãng agy tìm được".
- Câu hỏi: `cau-hoi/agy-nap-c.md` (C1 FPT R24 / unregulated, C2 MTU 3E, C3 Baudouin "^").
- Lưu ý quy trình: một chỗ sửa số trong test dùng sed và một lần nối test bằng heredoc (thay chuỗi nhỏ, trái luật
  "chỉ Edit / Write"); nội dung đã chạy test xanh.
- Worktree tạm `wt-agy-c-base` (so gốc) đã xoá; worktree `wt-agy-c` giữ tới khi PR xong.
-
-
-
-
-
-

## Chi tiết

### Bố cục từng tờ (MAKER_LISTS)
- FPT: dòng đúng 19 ô; ô 6 / 9 / 12 / 15 = stand-by 50, principale 50, stand-by 60, principale 60 (kWm netto); chỉ đọc khi ô và
  ô +2 là số; bỏ cặp nếu prime > standby. cyl = ô 1 trước "/", disp = ô 3 ("4,5").
- Cummins: `catalog: false` (đường bảng chung đọc ra "weight=47"); tốc độ từ tên bảng "1500 RPM (50HZ)"; đọc từ phải sang:
  "■", 13 số (4 kích thước + 9 công suất), ô cyl; ESP ≥ PRP ≥ COP; nhãn mang "(50HZ)" / "(60HZ)" để bản chuẩn có Hz.
- MTU: dòng mở phần "1500 rpm (50Hz)"; ô "806 (1081)" → raw = kW; dừng ở "Fan power requirement".
- HD: mục đẩy vào mảng phần B (đừng viết khoá lần hai: đè mất mục cũ); ESP / PRP 50 Hz ô 1 / 2, 60 Hz ô 3 / 4.
- Baudouin: model "^" không đọc prime; bore / disp / cyl series gán mọi model của tờ.
- Volvo: `catalog: false` (đường chung đọc model "12.8 litres"); chỉ dòng "Displacement litres".

### Số nguồn
- cummins-engines 1009 đã có tệp `sources/cummins-engines/1009.md` (dieu-toc-52, spec-wants.mjs) mà `sources[]` không ghi → dùng 1010.
