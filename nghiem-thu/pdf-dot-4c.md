# PDF đợt 4c — làm nốt PDF đợt 4 (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Kết luận: 3 PR nháp, CI xanh. **#1655** `pdf-dot-4c/khi` SHA **8c8d171f** (gộp main) (main): repower-gas 4 tờ + jichai-huanneng 3 tờ (máy khí). **#1657** `pdf-dot-4c/gfe` SHA **c1a8283e** (gộp #1646 688c66d4; top 30 đo trên 965e3242, dữ liệu gfe giống hệt) (base `pdf-dot-4/pr1` #1646): gfe-power nhiều bản tờ — 24 nhóm nạp một, 43 nhóm khác số không nạp. **#1658** `pdf-dot-4c/maverick` SHA **4fa249c9** (gộp main) (main): maverick 7 tờ thay bảng Tìm NCC n2001–2007 (Khoa duyệt 13/12).
- Mục 2 catalog: kingway 0 dòng mới (6 dòng đủ ô đã có trên web), aj 0 (brochure chỉ công suất, không mã động cơ), rehlko 0 (bảng gộp ô, không mã) → không PR. deman: chờ Khoa (như maverick / powerco). Mục 3 shanhua: 47/50 tờ đã nạp từ 03/11 (n1001–1050), 3 link mới chữ giống hệt → không PR.
- powerco: CHƯA làm (tờ series 2–4 model theo cột: cần bộ đọc nhiều model, làm mới) → `pdf-dot-4c-ban-giao.md`.
- Kiểm mỗi PR: so chữ từng ô 0 thiếu (khí 26 + 82 giá trị, gfe 2.008, maverick 166) · nhãn / ô gfe 629 mục 0 sai · spec-diff: khí 0 đổi 7 thêm; gfe theo nội dung mất 0 thêm 40 đổi 6 (3 URL đọc lại); maverick 0 đổi, 7 mất (n2001+) / 14 thêm (n1001+) · verify 0 lỗi · quality --check qua · tab-to-may-so 0 lệch · test mới đạt (CI suppliers xanh cả ba).
- Top 30 (do-gop, cùng bidhist, gốc → nhánh): khí 0 / 1.129 lượt đổi; gfe 84 / 1.129 lượt (17 chỉ đổi thứ tự), 221 dòng ở 67 gói, 0 dòng không giải thích; maverick 59 / 1.129 lượt (1 chỉ đổi thứ tự), 172 dòng ở 58 gói, 0 dòng không giải thích (đo trên gốc main e612db65 + commit maverick).
- Ô mâu thuẫn bỏ bằng `drop`: maverick AGF-82S 4110/125Z09D nén 17.0: 1 ↔ 17.5 (depco). Khí 0, gfe 0 mới. Số một nguồn giữ + liệt kê: khí 11, maverick 9 (`.tsv`).
- maverick so ô cũ ↔ mới: 1 ô cũ không còn — AGF-66S prime 60 kVA (tờ in "AGF-69/S | 60 | 48 | 66 | 53" dưới "Silent type | AGF-66S"); productLines AGF-66S bỏ power 60 kVA cùng lý do.

**Câu cần Khoa quyết (kèm đề xuất)**
1. deman-power: 3 PDF dải đã có 456 bảng Tìm NCC n2001+ một dòng; 7 PDF theo hãng trùng phần lớn (Ricardo 11 dòng + ~70 dòng chỉ ở PDF hãng). Đề xuất: thay bằng catalog-text đủ cột của 3 PDF dải + thêm dòng chỉ có ở PDF hãng (điều phối đang hỏi).
2. maverick AGF-66S: dòng công suất in "AGF-69/S". Đề xuất: giữ không đọc (không suy "69" là gõ sai); nếu Khoa chốt là gõ sai thì ngoại lệ tường minh.
3. Nhiên liệu tờ khí: ra "gas" mức B từ chữ chính tờ (dòng đầu / mục "Gas engine" giữ trong rows), nên KHÔNG thêm mục FUEL_PAGES (mục đó chỉ chạy khi luật không ra gì: thêm là mục chết). Đề xuất: giữ như vậy, test ghim gas cho cả 7 bản ghi.

## 1. Khí (#1655)
| NCC | tờ chữ | nạp | không nạp |
|---|---|---|---|
| repower-gas | 10 | 4 (300GF-T, 1200GF-T, 3500GF-T, 1900GF-TK1) | 2 bồn H2, 2 "Checking List" (một chữ), brochure, "500Kw…" đã là n1001 |
| jichai-huanneng | 5 | 3 (200GF, 1000GF9-Z, 1200GF-T) | 2 link chữ trùng |
- Công suất không ghi mức → `rated`; không đọc tốc độ (1000 / 900 r/min: `sheetGates` sẽ bỏ cả tần số); jichai 1000GF9-Z không đọc "Rated current(kVA) | 1250" và điện áp (6300 ↔ 63000 tự mâu thuẫn).

## 2. gfe (#1657)
`SAME_READ` + `readSum` / `readDiff` (sheet-datasheets.mjs): so mọi số bộ đọc ra (công suất, tần số, động cơ, đầu phát, BĐK, key + bản + giá trị + đơn vị từng thông số; nhãn không so). 24 nhóm giống hệt → nạp link đã có bảng cũ (n1002 / 1005 / 1006 đọc lại) hoặc link đầu (21 tờ mới n1073–1093). 43 nhóm khác: 33 chỉ khác ô dầu "oil", 10 khác tank / fuel / alt / power / ô khác — từng model ở `.tsv` (`gfe-khac-so`).

## 3. maverick (#1658)
Bộ đọc `maverickAGF`; n1001–1007 cùng URL thay n2001–2007 (điều phối 16:44 đồng ý n mới, không nới isSheetNo). Thêm: standby, kW, tần số, tiêu hao, xi lanh, dung tích, nòng × hành trình, nén, tốc độ, điều tốc, khởi động, bản ghi đầu phát.

## 4. Top 30
- Gốc main e612db65 (khí, maverick), gốc #1646 965e3242 (gfe); bidhist lưu một lần ngoài repo.
- gfe (`pdf-dot-4c-top30-gfe.tsv`): động cơ + đầu phát bản ghi mới vào 63 / ra 10; đầu phát mới vào 19 / ra 3; động cơ mới vào 10 / ra 11; dòng tờ mới vào 3; ranh top 30 vào 19 / ra 83. 0 dòng "KHÁC".
- maverick (`pdf-dot-4c-top30-maverick.tsv`, cây đo = e612db65 + commit 632abff7): động cơ có bản ghi mới vào 59 / ra 14 (FAWDE 4DX… / 6DF2… nay có thông số tờ); động cơ + đầu phát mới vào 8; ranh top 30 vào 19 / ra 72. 0 dòng "KHÁC".
- khí: 0 lượt đổi (máy khí không vào gói diesel).

## 5. Chi tiết
`pdf-dot-4c.tsv`: khi-nap-moi / khi-khong-nap / khi-mot-nguon, catalog-khong-nap, shanhua-*, gfe-nap-mot / gfe-khac-so, mav-o-cu-mat / mav-drop / mav-mot-nguon.
