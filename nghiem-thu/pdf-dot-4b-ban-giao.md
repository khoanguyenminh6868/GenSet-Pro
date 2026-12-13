# PDF đợt 4b — bàn giao (13/12/2026)

Phiên 4b làm tiếp `nghiem-thu/pdf-dot-4-ban-giao.md`. Báo cáo: `nghiem-thu/pdf-dot-4b.md` (+ `.tsv`); trạng thái `trang-thai/pdf-dot-4b.md`.

## Đã xong
| PR | nhánh | NCC | tờ nạp |
|---|---|---|---|
| #1648 | `pdf-dot-4/pr2` | biao-xiamen, genlitec, younes-bros | 43 / 248 / 53 |
| #1650 | `pdf-dot-4/pr3` | genesal-energy, plus-power | 13 / 79 |
- Cả hai base `main` cũ (28c4501e); bộ đọc chèn ở chỗ khác nhau trong `web/catalog.js` (PR2 sau khối mecca, PR3 trước khối mecca), NAMING sau dòng winco, `sameTextPick` giống hệt #1645 (gộp không xung đột khi hunk giống hệt).
- shanhua: nhánh tải `pdf-dot-4/tai-shanhua` (từ `pdf-dot-4/tai`): links lọc còn 50 link host shanhuachina.cn (17 đã có chữ → 33 tải mới), workflow chỉ `[shanhua]`, một máy, `--refuse 1` (dừng ngay ở 401/403/429/không-phải-PDF).

## Việc dở (thứ tự đề xuất)
1. **repower-gas (10 tờ), jichai-huanneng (5 tờ)** — máy KHÍ, mỗi tờ một bố cục riêng (repower: "| # | Kw, # Hz Gas Genset Technical", "Gas Generator Set ¦ Tianjin Sinogas Repower", "#KW Natural GAS GEN-SET"; jichai: "| Model of generating sets | 200GF" (2 link chữ giống hệt), "JICHAI 1000kW HIGH POWER BIOGAS", "1500KVA(1200KW) GAS GENERATOR" văn xuôi). Cần: bộ đọc từng mẫu + mục `FUEL_PAGES` (`fuel: "gas"`, `ns` = n tờ mới, `why` = chữ "natural gas" / "biogas" của chính tờ) chèn ĐẦU mảng `FUEL_PAGES` (#1641 sửa cuối mảng, dòng ~1819). Hai tờ "10 tubes H2 Skid Container" và "Introduction and Checking List" không phải tờ tổ máy.
2. **deman (11 tờ), aj (1), kingway (1), rehlko (2–3)** — bảng nhiều model, `suppliers/catalog-text.mjs` (#1626 ở main, mục `CATALOG_TEXT[id]`: `start` / `head` từng dòng tiêu đề nguyên văn, `header`, `shape`, `power`). kingway "60HZ-Open-Diesel-Generator": 11 cột (Model, ESP KVA, KW, PRP KVA, KW, L/H 75 %, Open L*W*H, Silent L*W*H, Engine, Cyl, Displacement (L)); chỉ 6 dòng KGZS16–85 đủ ô (từ KGZS100 PDF nhập ô "| KGZS100 110 |": tự bị loại); dòng "| M | OIL" (Gov / Cooling) là mảnh dòng tách. deman: "Deman Power ¦ Cummins" 30–200 / 200–600 / 600–3000 kW (472 / 614 / 366 dòng), các tờ "Deutz / Ricardo / Yuchai / Baudouin / Cummins / Perkins / Volvo Generator Set" (tên tệp có dấu cách: cache theo `_index.tsv` cột 7). rehlko: KD Series brochure / spec guide / sellsheet (80–600 kW). aj: "THE RANGE 10kVA–2800kVA" brochure 1.005 dòng.
3. **shanhua** — tải xong (run 49131418020, SHA 4509d32e, 50 / 50 link shanhuachina.cn, 0 lần bị chặn): `git fetch origin pdf-dot-4/tai-shanhua`, chữ ở `pdf-dot-4/text/shanhua/` (tệp `_dung.txt` là của lượt 12:29, cornell.edu 429: bỏ qua). Mẫu: "机组型号 | HL24GF", "| 备用功率 Standby Power | 26.4 | 33" (kW | kVA dưới "| 千瓦 KW | 千伏安 KVA"), "| 50Hz | 1500 rpm | 400V", "| 发动机型号 Engine Model | WP2.3D33E200", nhãn song ngữ ("| 缸数 Number of cylinders | 4", "| 压缩比 Compression ratio | 17.5：1", "| 排量 | Displacement, total (L) | 2.3"), hai bản OPEN / SILENT ("| 净 重, Weight（net）kg | 720"). 2 tờ Perkins ElectropaK = tờ hãng khác, không nạp. PR riêng (PR 4).
4. **maverick (7 tờ), powerco (13 tờ series)** — CÂU HỎI: các PDF này đã có bảng "Tìm NCC" n2001–2007 / 2001–2012 từ CÙNG URL (đọc 14/11, chỉ công suất / đầu phát). Đọc lại bằng bộ đọc tờ (1001+) sẽ thành hai bảng cùng một PDF. Đề xuất: thay bảng 2001+ bằng bảng tờ đầy đủ (cùng n, giữ nguồn) — cần điều phối / Khoa duyệt.

## Bẫy mới (đã ghi `suppliers/CLAUDE.md` trong PR)
- Bộ đọc dò "ô không bị cắt" bằng dòng kế sau phải `keep` dòng kế (đọc lại từ rows phải ra như cũ, nếu không cả NCC "không tờ nào đọc được").
- `verify` đòi câu trích ≥ 8 ký tự: script chèn (`ins.mjs` ở `nghiem-thu/pdf-dot-4-script/`) lấy dòng ĐẦU ĐỦ DÀI.
- Test `trung-ma-30-11` giả định genlitec không có số nén 1104C-44TAG2: tờ mới ghi 18.2 / 18.23:1 → đã sửa assertion (PR2).
- `run2.sh` / `lbl4.mjs` (có mục BY cho biao / genlitec / younes / genesal) / `why2.mjs` / `shape.mjs` / `mktsv.mjs` / `top.sh`: script tạm, chép lên `nghiem-thu/pdf-dot-4-script/`.
