# Sửa PR #1539 theo soát + kingway biogas (PR #1548) — 12/12/2026

**KẾT LUẬN: cả hai việc xong, hai PR nháp, KHÔNG merge. Đo đủ, không lấy mẫu: không số nào xấu đi.**
- **#1539** nhánh `claude/45-ncc-0-model`, đầu `37e6f79d5df57bafaf2bc6d82c27ff02be8dc97f` (gộp main a4559cb9: #1529, #1534, #1540).
  - L1 `isCode`: "GB-T 2820", "GB-T2820", "GB-T 2820.1", "GB-Z 25", "GB-J 16", "BS-EN 60034", "BS-EN60034", "BS-ISO 8528", "BS-EN 12601", "BS-IEC 60034" → không là mã; "GB-P10 / GB-D / GB-C / GB-I / GB-YM / GB-TA50", "BS-YC / YT / YD / R / H2000iS" vẫn là mã. 21 ca test mới.
  - L3 `POWER_DOUBT` (danh sách tường minh): taylor n102 TM704 / TM1000 / TM1250 giữ chữ / số nguồn, mang `powerDoubt`; row-flags lý do mới `doubt` mức "drop" (ra khỏi Gợi ý, hiện "Dòng nghi sai", Superadmin "cho dùng" được); dải kW danh mục: TWD1683GE 528–1250 → **528–616**, TWD1672GE 504–1000 → **504–555**. Không đoán hai động cơ.
  - L4: 36 "HGM…" của honny ra khỏi tab Bộ điều khiển (`ctlLineOf`: ô đầu của bảng `CTL_GENSET_TABLES` không đọc bộ điều khiển). HGM thật của SmartGen ở NCC khác: 0 mục đổi.
  - L5: `genTitle0` → danh sách `CTL_GENSET_TABLES` (honny n101–n103 + dòng tiêu đề nguyên văn); test: bảng honny chép sang id khác thì HGM… lại là BĐK.
  - L2: thân PR sửa: "NCC ngoài 11: y hệt" → nêu 2 dòng keypower KPKL59P / KPXKL60P (KDI3404TCR hãng "" → "Kohler", ảnh hưởng chéo qua khoá chung). Dòng cuối PR đổi sang 🤖 theo PHIEN-CON.
  - Đo lượt sửa (9906ab30 ↔ 37e6f79d): spec-diff **0** bản ghi đổi; `build()` mọi NCC: chỉ 2 dải kW + 36 BĐK mất (`sua-1539-kingway.tsv`); row-flags 141 → 144 cờ (+3 doubt), loại 46 → 49; top 30 **1.112 / 1.112 y hệt**.
  - Đo gốc a4559cb9 ↔ nhánh: spec-diff 66.149 → 66.173, 875 đổi / 6 mất / 30 thêm, 11 NCC, đảo vai 0 → 0, soát tay 0 (như soát-1539); tab Tổ máy 43.423 → 43.907, `tab-to-may-so` mọi lệch 0; top 30: 1.111 y hệt, 1 đổi (IB2500001551 thêm taylor TM25 hạng 11, không dòng nào bị đẩy).
  - verify 0 lỗi; quality --check không xấu đi; test suppliers 2.876: 2.874 qua, 0 hỏng, 2 bỏ qua.
- **#1548** (MỚI, nháp) nhánh `claude/kingway-biogas` từ main, đầu `e2ee38328ce2a1198163adb50d236c52d344147d`.
  - `LEAD_SKIP` (tường minh NCC + n + 3 dòng nguyên văn): n118 → **KGD625BS** prime 625 kVA / 500 kW, standby 688 / 550, fuel gas; n119 → **KGD2500BS** 2500 / 2000, 2750 / 2200, fuel gas. Trước: tên "YC6C935N-D30", standby 628 / 500 (n119 prime 2000 / standby 500).
  - Rà mọi trang kingway cùng bố cục: n102 KGY250L, n117 KGD250B đúng sẵn (không vào danh sách); n101 / n103 / n104 không ra bản ghi từ trước (không suy ra tên). 0 bản ghi còn lấy YC6C935N-D30 làm tên tổ máy.
  - Đo: spec-diff **2 đổi** (đúng n118 / n119), 0 mất / thêm, đảo vai 0; `build()`: chỉ 2 dải đầu phát Kingway KAI6250 / KAI2500; tab Tổ máy 43.423 → 43.424, lệch 0; top 30 **1.112 / 1.112 y hệt**; verify 0 lỗi; quality không xấu; test 2.870: 2.868 qua, 0 hỏng.
  - Máy khí trong Gợi ý: n118 / n119 không có bản ghi động cơ → không là ứng viên ở lượt nào. Dòng kingway trong top 30 chỉ KGZS16 (F2M2011, trang diesel).

## Câu cần Khoa quyết (kèm đề xuất)
1. n117 KGD250B (SC9D340D2) nhiên liệu đang TRỐNG theo quyết định 20–22/11 → Gợi ý coi diesel; là ứng viên ngoài top 30 ở **51 lượt**. Bằng chứng mới: chính bảng nguồn n117 ghi "| Fuel | Biogas" (dòng 83 của `sources/kingway-power/117.md`, bảng lưu thiếu dòng này) và URL ở mục `biogas-generator-set`. Đề xuất: ghi `gas` cho n117 bằng `FUEL_PAGES` tường minh (PR nhỏ, đo top 30).
2. n119: khối động cơ YC6C935N-D30 (500 / 628 kW) dưới tổ máy 2000 kW: xi lanh 6 / 39,5 L vẫn gắn vào bản ghi đầu phát của dòng. Đề xuất: giữ (như các trang cùng bố cục), ghi nhận.
3. taylor TM25 / TM50 / TM80 (cao hơn NCC khác của cùng động cơ, có thể là mức 60 Hz): đưa vào `POWER_DOUBT` không? Đề xuất: chưa, chờ cào tờ spec taylor có tần số; TM25 đang vào top 30 hạng 11 ở IB2500001551.
4. Điều kiện merge #1539 trong soát (L1 sửa, L2 lời khai) đã đủ; L3 / L4 / L5 cũng đã làm trong #1539.

## Chi tiết
- Danh sách mọi giá trị đổi: `sua-1539-kingway.tsv` (cột `phan`: lượt sửa #1539 9906ab30 → 37e6f79d; kingway a4559cb9 → e2ee3832; dòng spec-diff kingway).
- Lượt sửa #1539 không đổi bản ghi nào (`powerDoubt` không nằm trong `FIELDS` của spec-diff), nên so ở cấp danh mục `build()` theo khoá trên mọi NCC (dải kW / kVA, NCC, số dòng, hãng): base → nhánh: động cơ +11, 13 mục thêm NCC / dòng, 4 dải kW đổi (1106DE70TAG3 120–176 → 120–180, KDI2504TCR 32–40 → 32–50, 4LE2T 20–22 → 20–25, KDI3404TCR 47,2–52,8 → 47,2–80) + hãng KDI3404TCR "Kohler"; đầu phát −4 (gillette); BĐK −36.
- L1 không đổi bản ghi nào: spec-diff 9906ab30 ↔ nhánh 0 đổi (không chuỗi dữ liệu nào dạng "GB-T…/BS-EN…" là mã ở PR cũ).
- Top 30: `do-gop.mjs` bốn cây (gốc, PR cũ 9906ab30, PR mới, kingway) cùng `bidhist` tải 12/12/2026 ~19:30 UTC (976 gói, 1.112 lượt, 0 lượt lỗi); bidhist + kết quả ở scratchpad phiên, không commit.
- Bẫy mới (đã ghi web/CLAUDE.md của từng PR): `fromLabelTable` lấy "Model" ĐẦU làm tổ máy và ghép "a/b" theo tỉ số 1,15–1,35 thành kVA / kW, nên dòng tóm tắt động cơ đầu trang ("Rated /Standby Power(KW): 500/628") thành standby của tổ máy; spec-diff không thấy cờ mới (`powerDoubt`) — đo bằng `build()` + row-flags.
- Không gửi được `send_message` (bị chặn như brief nói): báo qua tệp này + `trang-thai/sua-1539-kingway.md`.
