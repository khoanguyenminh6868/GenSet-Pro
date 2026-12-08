# Gán hãng cho model "(chưa rõ hãng)" — tìm bằng chứng trong dữ liệu đã có (phiên con cloud, 08/12/2026)

**Kết luận:** quét TỪNG model của `danh-sach.tsv` (1.404 động cơ) + `danh-sach-dau-phat.tsv` (2.378 đầu phát; brief ghi 2.312, tệp có 2.378) trên main a2d26988: **750 gán được có nguồn** (358 động cơ, 392 đầu phát), **33 mâu thuẫn**, **2.998 không rõ**. KHÔNG sửa mã, KHÔNG PR (lý do + đề xuất ở câu 1).
| Nhóm | Động cơ | Đầu phát |
|---|---|---|
| Gán được — mức A: dòng bảng / dòng nguồn ghi hãng sát mã / cột "Engine Brand" | 153 | 151 |
| Gán được — mức B: hãng tự SX (mã có trên trang / tờ của NCC vai hãng) / tiêu đề cột | 82 | 241 |
| Gán được — mức C: chỉ tên trang / dòng sản phẩm `productLines` (một hãng) | 123 | 0 |
| Mâu thuẫn (cùng mức cao nhất, hai hãng không thuộc cặp `SAME_MAKER`) | 33 | 0 |
| Không rõ — tên NCC tự đặt (mã tổ máy / mã nội bộ cùng tiền tố tên tổ máy, mã chứa tên NCC) | 130 | 439 |
| Không rõ — mã viết lệch / gõ sai của model đã có (chỉ đề xuất, KHÔNG gộp) | 5 | 0 |
| Không rõ — tên dòng chung nhiều xưởng (STC / ST / TFW2 / TZH) | 0 | 125 |
| Không rõ — đảo vai (mã là động cơ ở NCC khác: P158LE, P086TI-1…) | 0 | 27 |
| Không rõ — số trơn / "Series" / chuỗi không phải mã (1100, 195, "12V190 Series", "180cSt/50℃ HFO"…) | 11 | 2 |
| Không rõ — còn lại (không nguồn nào ghi hãng cạnh mã) | 867 | 1.393 |
- Danh sách lô tìm tờ tiếp theo: `dau-vao/datasheet-dong-co/danh-sach-gan-hang.tsv` (750 dòng; `mien_hang` cùng cách tính `ds-thieu-toan-bo.mjs`): động cơ 153 có hồ sơ hãng / 205 "cần tạo hồ sơ hãng"; đầu phát 388 / 4. Model ≥ 2 NCC: 106.
- Hãng mới nhiều nhất: đầu phát Nianfeng 112, Easternlion 87, Agestar 49, Keliang 43, Nenjo 40; động cơ 康姆勒 (Comler) 40, Kaipu 凯普 30, 乾能 21, Huafeng 24, Xinchai 19, Yunnei 19, 长松 19, Kirloskar 15.
- Mọi dòng có nguồn: id NCC + n + bảng/dòng + đường dẫn `sources/<id>/<n>.md dòng N` + câu nguyên văn (cột `nguon`, `trich_nguyen_van` của `gan-hang-2.tsv`).

**Câu cần Khoa quyết (đề xuất kèm theo):**
1. Ghi hãng vào danh mục: catalog CHƯA có chỗ hợp lệ. `keptMakes` chỉ đọc hãng trong `ENGINE_BRANDS` / `ALT_BRANDS` từ dòng / tiêu đề cột / tên trang của bảng; 750 ca ở đây cần (a) tên hãng chưa có trong danh sách (Yunnei, Xinchai, Kaipu, Nianfeng, Easternlion…), hoặc (b) bằng chứng ngoài bảng (dòng chữ của trang "Yunnei YN48GBZ …", hãng tự SX không có tên trong `ALT_BRANDS`). `SHEET_MAKE` / `MAKE_EXCEPTIONS` là danh sách đóng Khoa duyệt từng mã. Đề xuất: **A** = thêm danh sách tường minh `MODEL_MAKES` (khoá + hãng + NCC + n + dòng nguyên văn, mức "nguồn ngoài bảng", chỉ khi khoá chưa có hãng, như `SHEET_MAKE`) cho nhóm mức A + B (627 model), đo top 30; mức C giữ ngoài. **B** = chỉ dùng danh sách này để tìm tờ hãng, không đưa vào danh mục. Em đề xuất A, làm PR riêng sau khi Khoa duyệt.
2. Hãng là CHÍNH NCC ghi cho tổ máy của mình (comler-power "油机品牌 | 康姆勒" 40 động cơ COMLER…, voltgent "Engine Brand | RAYWIN" 12): giữ gán được (nguồn ghi rõ) hay chuyển "tên NCC tự đặt"? Đề xuất: giữ, đánh dấu "nhãn riêng của NCC".
3. Tên viết khác của cùng hãng KHÔNG gộp (không suy): 无锡动力 ↔ Wudong (无动), 磐谷 ↔ 磐古, Kaipu 凯普 ↔ Kaixun (eastern-lion "Engined By Kaixun Series"), Huafeng 华丰 ↔ Weichai (潍柴华丰). Khoa có cho gộp cặp nào không? Đề xuất: chưa gộp tới khi có trang hãng nói rõ.

Script / dữ liệu tái lập: `nghiem-thu/gan-hang-2/` (scan → classify → finalize, chạy trong cây origin/main). Không cào web, không tốn credit.

---

## Cách làm (không lấy mẫu)
1. `scan.mjs`: dựng `CAT.build` trên `suppliers/cn` (main a2d26988), lấy mọi dòng `uses` của từng khoá; quét MỌI tệp `suppliers/sources/**/*.md` (9.600 tệp), tách ô / từ, n-gram 1–4 từ qua `CAT.keyOf` để tìm đúng khoá (không khớp chuỗi con: bỏ khi từ ngay trước là tiền tố mã 1–5 chữ hoa như "UCI 274C" ≠ "274C", "EL 274C"); `productLines` có đúng model.
2. `classify.mjs`: bằng chứng theo mức của luật Khoa 16/11 (dòng bảng > tiêu đề cột / hãng tự SX > tên trang):
   - A (3): hãng trong CHÍNH dòng bảng của model; dòng nguồn (ngoài bảng) có tên hãng cùng ô ≤ 4 từ hoặc ô liền kề mã; ô dưới cột nhãn hãng động cơ ("Engine Brand", "发动机品牌", "油机品牌"; KHÔNG "机组品牌" = hãng tổ máy); dòng tờ nhãn "Manufacturer | WUXI STAMFORD".
   - B (2): ô tiêu đề cột ngay trên ô mã; NCC vai `engine_maker` / `alternator_maker` có mã trên trang / tờ của mình mà dòng không ghi hãng khác (trừ `MAKER_EXCLUDE`).
   - C (1): tên trang có đúng một hãng; `productLines` một hãng.
   - Mỗi văn bản chỉ tính khi có ĐÚNG MỘT hãng (dòng nhiều hãng ghi "nhiều hãng trong dòng", không tính).
   - Giữ quyết định đã chốt: zhengchi-power bảng 整机编号 ô 品牌 = mức tên trang (`MAKE_LEVEL_LOW`); vantek n105 bỏ hãng tên trang (`dropmake`); mã đầu phát TQ `CN_ALT_CODE` (BW-, NFS, JET, WT) không lấy hãng tiêu đề cột / tên trang; hãng tiêu đề cột / tên trang trái họ mã `ALT_CODE_FAMILY` (LSA dưới cột Stamford) bị bỏ — họ mã chỉ để phát hiện, KHÔNG gán; saudi-diesel "SDEC" là tên công ty, bỏ; "psi" (đơn vị) không là PSI.
   - Quyết định: hãng ở mức cao nhất; các hãng ở mức đó cùng nhóm `SAME_MAKER` → gán được; khác nhóm → mâu thuẫn (không áp luật số đông, theo brief). Hãng khác ở mức thấp hơn ghi ở `ghi_chu`.
3. `finalize.mjs`: tách "không rõ" thành nhóm con; `mien_hang` theo đúng hàm `makerOf` của `ds-thieu-toan-bo.mjs` (bằng chứng "hãng tự SX" thì lấy chính NCC đó).

Danh sách hãng thêm ngoài `ENGINE_BRANDS` / `ALT_BRANDS` (chỉ để GHI bằng chứng, chữ phải đứng riêng): động cơ Huafeng, Laidong, Jiangdong, Yunnei, Kipor, Beinei, Yangchai, Hatz, Lombardini, Briggs & Stratton, Loncin, Zongshen, JCB, Mahindra, Kirloskar, Ashok Leyland, Jenbacher, Wartsila, VM Motori, Dongfeng (không kèm Cummins), Sinotruk, Greaves, PSI, Guascor, Farymann, Ruggerini, Kaipu 凯普, Kaixun, Weifang Diesel, Xinchai, Hanma; đầu phát Kwise, Shangyan, Firstall, Nidec, Newage, Kingway, Marelli, Sogga, Cramaco, FG Wilson, Easternlion, Nianfeng, Agestar, Shengfeng, Keliang, Nenjo, Werna, Lingyu, Gooall, EvoTec, Gordon, Engga. Tên khác ghi nguyên văn ("康姆勒", "乾能", "RAYWIN"…). Hyundai / Daewoo / Kaihua KHÔNG dùng cho đầu phát (là hãng động cơ / tên tổ máy: "AJ66 Hyundai 50Hz", "DOOSAN DAEWOO Diesel Generator").

## Ghi chú theo nhóm
- **Hãng tự SX của đầu phát (241):** eastern-lion (EL / ELS …, Khoa 20/11 đã coi là đầu phát tự gắn nhãn), agestar (ASG…), keliang (WT-274C… trong bảng tổ máy của chính keliang), nenjo (HJI-…), shangyan (GRM…), werna (WR…), lanzhou-electric (TZH…-TH), leroy-somer-fuzhou [6003], stamford-avk-china. Luật giống `makesFor` "hãng sản xuất" của catalog, chỉ khác tên hãng chưa có trong `ALT_BRANDS`.
- **Hãng tự SX của động cơ (82):** power-hf 华丰动力 (PHF…, D48-EH4), 潍坊长松 changsong-weifang (19 mã, có cả "1006TGA", "1306.9TAG" — mã trùng dạng Perkins, nguồn không nói là Perkins; vẫn theo luật), hykama-wuxi (KM…), wartsila, fpt-industrial, vm-motori, hatz, yunnei-power, zichai, baudouin, hnd-henan (TD234…), cameo-power n112 (CP186FE…).
- **Tên dòng chung đầu phát (125):** STC / ST / TFW2 / TZH có ở nhiều xưởng (eastern-lion, gordon, keliang, shengfeng…; suppliers/CLAUDE.md "bảng rời"); có bằng chứng nhưng KHÔNG gán (khoá dùng chung tên).
- **Mã viết lệch (đề xuất, không gộp):** P158LE-Ⅰ ≈ P158LE-1 (Doosan / Hyundai, 17 NCC); 4135AZD-2 ≈ 4135ADZ2 (SDEC); P086TA ≈ PO86TA (Doosan — chính "PO86TA" có vẻ là bản gõ sai O/0); G128ZLCafl ≈ G128ZLCaf1 (SDEC); H16V190ZLL ≈ H16V190ZL-1 (Jichai). Chỉ xét O↔0, I↔1, L↔1 và đảo hai chữ cái kề.
- **Mâu thuẫn (33, đều động cơ):** Huachai ("Engine By Huachai Series", eastern-lion n114) ↔ Ricardo / Weichai ở tên trang (N4105D, 4100ZD, ZH410x, 6105ZD, 618AZLD…); FAWDE ↔ Baudouin (R1180GE … R2640GE) và FAWDE ↔ Yuchai (YC12VC…, YC6TH…) ở tên trang; Kaipu ↔ Kaixun (KP…); 磐谷 ↔ 磐古 (PTAA13EG1); K4100D5-1 (aoke n150 潍柴 ↔ n151 玉柴, cùng NCC hai trang); J320 (Jenbacher ↔ "Kubota Generators J320"); ZS195 Weichai ↔ Changchai; R6105ZLD Ricardo ↔ Weichai; đầu phát: 0 (P80 LVSI804W hết mâu thuẫn khi hồ sơ stamford-avk-china được gọi là Stamford).
- **Gán được đè mâu thuẫn tên trang của catalog:** WD150D15, WD129D11 (aoke "发动机品牌 | 无锡动力" mức dòng; tên trang NCC khác ghi Cummins / Wudong / FAWDE) — xem câu 3.
- **Không rõ — tên NCC tự đặt (569):** landtop LTP…, wintpower WT…, bison BS…, kaihua KH…, huipu HP…, acepow AP…, gfe GFE…, endress "Endress 300i"…: một NCC, cùng tiền tố tên tổ máy hoặc chứa tên NCC. Không suy hãng.
- **Không rõ — còn lại (2.260):** không dòng / tiêu đề / tên trang / tờ hãng nào ghi hãng cạnh mã (phần lớn bảng tổ máy TQ chỉ ghi mã; nhiều mã đầu phát Stamford / Leroy / Mecc viết tắt "315D", "LV634E", "LSA51.2S55" mà chính nguồn không ghi hãng ở dòng đó — theo luật KHÔNG gán theo họ mã).

## Bẫy gặp khi làm (không thuộc catalog, ghi lại cho lần sau)
- Khớp chuỗi con theo khoá làm "274C" ăn vào "UCI 274C" / "EL 274C" → phải xét từ đứng trước mã.
- "psi" là đơn vị áp suất; "SDEC" của saudi-diesel là tên công ty; "Weichai Huafeng" / "Dongfeng Cummins" là một hãng ghép, không phải hai hãng.
- Cột "机组品牌" là hãng TỔ MÁY, "油机品牌" / "发动机品牌" mới là hãng động cơ.
- Danh mục còn khoá rác ở vai đầu phát / động cơ: "CSAC22.2-100, AS1359" (stamford-avk-china), "180cSt/50℃ HFO" (gdf), số trơn 1100 / 1110 / 195 / 395 / 2100 — nên lọc ở bộ đọc (việc riêng).
