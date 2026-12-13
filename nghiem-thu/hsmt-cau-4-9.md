# Đọc yêu cầu đồng bộ / xuất xứ HSMT — câu 4 và 9 Khoa 13/12/2026

**Kết luận.** Hai PR NHÁP, chưa merge, đều đã gộp main (có #1553, #1525) và đặt base `main`.
- **#1569** mục 1–4 + L1 / L2 / L4 của soát #1525 (nhánh `claude/hsmt-cau-4-9`, đầu `9a4c94cc07a2aefaeb78ba52c40eaeedc72cd2c5`). **#1580** mục 5 PDF hai cột (nhánh `claude/hsmt-hai-cot`, đầu `45314340906c53e64b19c8b4e7feb388ed65dc6d`). Hai PR độc lập, cùng sửa `web/bidprice.js brandSyncOf` ở chỗ khác nhau. Việc thêm "câu không nêu hãng tổ máy" (Khoa 13/12 ~06:05): **#1591**, báo cáo `dong-bo-khong-to-may.md`.
- **L1 / L2 / L4** (điều phối giao thêm): L1 nhánh xưởng lắp ráp của `syncCheck` chỉ xét hãng động cơ khi câu đòi động cơ (test hai chiều); L2 lý do trích đủ dòng ghép và chỉ nhắc bộ phận câu đòi; L4 câu cấm OEM gói nhiều cỡ theo cỡ nêu nó. Top 30 so với bản trước L: 2 lượt đổi (IB2200069368#0, IB2500473200#0, đúng 2 gói bảng F soát), hạng 1 không đổi.
- **Đo đọc câu** trên MỌI chữ (tải API web 12/12 22:46:54Z: 1.552 HSMT có chữ, 1.417 lô bidhist), không lấy mẫu; mỗi mục đổi kèm câu nguyên văn ở `.tsv`:
  - #1569 `brandSyncOf`: 6 HSMT đổi kết luận, cả 6 khớp lô cùng gói (IB2600194231 null → 3/3 là mục 4); 1 HSMT chỉ đổi câu trích; 0 lô đổi.
  - #1569 nhóm nước: 11 mục đổi (7 nhận nhóm theo vế mục 2; 4 HSMT bỏ nhóm lọc động cơ vì G7 nằm dưới tiêu đề mục đầu phát / BĐK).
  - #1569 tách phần (mục 3): chỉ IB2400592848 (lô + HSMT) tách 2 lượt; 34 chữ khác có nhiều phần cùng cỡ nhưng đòi như nhau → giữ một lượt.
  - #1580: 19 HSMT đổi kết luận + 3 chỉ đổi câu trích, 2 lô đổi; 17/19 khớp lô, 2 không có lô (câu nêu đủ 3 bộ phận). Cả 6 gói Khoa nêu đọc đúng. 0 mục trước đúng nay sai.
- **Top 30** (do-gop, cùng bidhist, cùng `cn` của main; main `3d78af17`, 988 gói, 0 lỗi mỗi bên; mọi lượt đổi ở `.tsv` M1 / M2):
  - #1569: 1.127 lượt, 1.120 y hệt, 7 đổi (6 gói, đều có câu đọc đổi; IB2400592848#1 là lượt mới Phần B), hạng 1 đổi 4 + 1 lượt mới; điểm dòng chung khác 27 (nhóm nước có cộng điểm).
  - #1580: 1.126 lượt, 1.123 y hệt, 3 đổi (IB2200026268 #0 #1, IB2400564384 #0: câu mới đọc ra), hạng 1 đổi 3, điểm 0 khác.
  - Trên gốc #1553 85cebeb6 (chưa có #1525): #1569 7 đổi / hạng 1 đổi 3; #1580 3 đổi / hạng 1 đổi 0.
- **Chữ HSMT thật** (gói đổi + 20 đối chứng, gốc #1553 85cebeb6): #1569 12 lượt đổi, hạng 1 đổi 5 + 1 lượt mới, đối chứng 0; #1580 9 lượt đổi, hạng 1 đổi 1, đối chứng 0.
- **Test:** #1569 2.888 test, 0 lỗi (5 test mới, đỏ cả 5 trên gốc); #1580 2.886 test, 0 lỗi (3 test mới, đỏ cả 3). Câu trích luôn là dòng nguyên văn (537/537).

**Câu cần Khoa quyết**
1. **Câu chọn cũng đang lọc nhóm nước**: IB2500287209 "một trong bốn tổ hợp … đầu phát G7 + động cơ cùng thương hiệu tổ máy; …" không đòi đồng bộ (đúng), nhưng `originOfHsmt` vẫn đọc dòng đó thành động cơ G7 (lọc động cơ G7) dù có cách chọn động cơ không G7. Đề xuất: câu chọn không đặt nhóm lọc động cơ; PR riêng nếu Khoa đồng ý.
2. **Lượt phần xăng (IB2400592848 Phần B)**: danh mục gần như không có máy xăng, top 30 của lượt này là máy diesel không ghi nhiên liệu (giữ, "cần xác nhận"). Đề xuất: giữ lượt (đúng yêu cầu HSMT), không thêm luật.
3. **IB2300062472 HSMT**: dòng G7 của động cơ có nhãn "Hãng sản xuất:" cách 3 dòng nên chưa đọc; trước đây gói lọc G7 nhờ dòng G7 của đầu phát (sai luật #1534), nay không lọc. Đề xuất: việc riêng nới cửa sổ nhãn bảng lên 3 dòng, đo lại.

## 1. Mục 1 — câu cho CHỌN (test canh)
- IB2500287209 (HSMT 2 lô + lô), IB2600511196 (HSMT + lô): main đã không đòi; test thêm: danh sách "+ …" dài hơn 3 dòng (`ofChoice`), các dòng một bộ phận dưới câu chọn không ghép, bản HSMT cột phải thụt lề, câu đòi thật nằm sau danh sách vẫn đọc.
- Đo: `ofChoice` không đổi chữ nào (chỉ canh).

## 2. Mục 2 — "thương hiệu G7" bên "xuất xứ ASEAN" / "tương đương"
- `ruleClausesOf`: dòng có chữ bị luật cũ loại (ASEAN, Asian, ưu tiên, tương đương, nước khác) thì cắt vế (";", ". ", ", " trước nhãn mới), vế có G7 / G20 và không có các chữ đó là luật. Ví dụ, điểm, ưu đãi, "không yêu cầu", "Đối với … G7:" vẫn bỏ cả dòng. Vế nhãn ATS / tủ bỏ.
- `partOriginOfHsmt` cắt cùng kiểu: "Động cơ thương hiệu G7, xuất xứ Asian" → động cơ, đầu phát: **thương hiệu** (nơi sản xuất không ràng); BĐK "xuất xứ G7" → nơi sản xuất.
- Kết quả: IB2500553750 HSMT + lô null → g7 (bộ phận); IB2500084609 / IB2500211376 lô null → g7 (HSMT vốn g7); IB2500386628 lô null → g7 ("Model C18 hoặc tương đương; …; xuất xứ G7." — vế G7 là "xuất xứ" nên đọc nơi sản xuất, không phải thương hiệu).
- Đổi thêm do cùng luật: IB2300369012 lô → g7eu tổ máy ("Xuất xứ các thành phần chính (động cơ diesel, máy phát, bộ điều khiển, ACB): EU/G7; container … xuất xứ châu Á"); IB2300249535 lô → g7 tổ máy ("Hãng sản xuất thuộc các nước khối G7 hoặc tương đương; máy do hãng các nước G7 sản xuất, lắp ráp tại các nước G7 hoặc tại các nước không thuộc G7"; nền vẫn "nơi sản xuất" vì dòng động cơ / đầu phát "G7 hoặc tương đương" cùng gói tính nơi sản xuất như cũ).
- `sectionPartOf` (cần cho IB2400592848 HSMT dạng bảng): ô "Xuất xứ / Thuộc các nước G7 hoặc G20" dưới tiêu đề "III / Yêu cầu đối với đầu phát điện" là của đầu phát. Đổi 4 HSMT, đọc lại cả 4: IB2300018261 (G7 dưới "II Thông số đầu phát điện"), IB2300067330 (G7 của "IV Yêu cầu đối với hệ thống điều khiển"; động cơ "Nhà thầu đề xuất/Cùng nhãn hiệu tổ máy"), IB2300191244 (G7 của "III Yêu cầu về đầu phát điện"; động cơ "G20/G7 hoặc tương đương") → bỏ lọc động cơ, đúng luật #1534; IB2300062472: câu hỏi 3.

## 3. Mục 3 — gói nhiều phần cùng cỡ
- `partSizesOf(sizes, text)`: phần = tiêu đề "Phần A / Hạng mục 2 / Lô 1 / Mục II" đầu dòng có MỘT số công suất (mã phần là số / La Mã / một chữ; "Phần động cơ và đầu phát…" không là phần); ở HSMT, dòng tiêu đề máy đứng riêng có NHIÊN LIỆU ("Máy phát điện 8,5KVA chạy nhiên liệu dầu Diesel / xăng"). Tách khi ≥ 2 phần nêu cùng một cỡ và đọc ra nhóm lọc động cơ hoặc đồng bộ khác nhau; không đẩy cỡ thật ra ngoài `MAX_SIZES`.
- Mỗi phần một lượt (`runsOf`; prep / vòng trả lời / do-gop), nhãn "8,5 kVA – Phần A"; `runTextOf` cho mọi bộ đọc của lượt chữ của phần + dòng chung (`originOfHsmt`, `hintsOf` (nhiên liệu, ngưỡng…), `syncOfRun` ở prep / check / do-gop); `meta.json sizing` mang `part`; `sameSize` so cả phần; agent được dặn chỉ ghi yêu cầu của phần mình.
- IB2400592848 lô: Phần A g7, không đồng bộ, diesel; Phần B g20, đồng bộ 2/2 động cơ + đầu phát, xăng. HSMT: cũng tách 2 lượt (tiêu đề theo nhiên liệu): Phần A g7, Phần B g20.
- Thử bỏ điều kiện (đo 13/12): tiêu đề máy không nhiên liệu tách oan 23 HSMT (mục lục, tiêu đề lặp, "1.1 … trong nhà"); so cả nơi sản xuất BĐK tách oan IB2400115378 (bảo dưỡng, Phần B / C cùng 500 kVA) và đẩy cỡ 1.250 kVA ra ngoài.

## 4. Mục 4 — IB2600194231
- HSMT (OCR bảng quét): "+ Tổ máy phát điện phải có động cơ, đầu phát" / "và bộ dieu khiên được sản xuat và bảo hành" / "1 | Ching loại: bởi một hãng duy nhất." → 3/3 (lô đã 3/3). Cách: câu lùi qua dòng bắt đầu chữ thường tới dòng nó nối (tối đa 2 dòng, dừng ở dòng "Nhãn: giá trị", không qua dòng kết thúc bằng . : ;); "dieu khiên" là BĐK.
- IB2400446772 HSMT + lô vẫn không đòi (danh sách có "phụ tùng", chủ ngữ là tổ máy).
- Cùng luật đổi thêm 5 HSMT, cả 5 khớp lô: IB2500448140, IB2600327799 null → 3/3; IB2500394492, IB2600253287 2/2 → 3/3 (động cơ ở dòng trên); IB2400218348 3/3 → null ("… nếu hãng sản xuất máy phát điện và các hãng sản xuất các bộ phận chính … cùng một hãng sản xuất. Hoặc": điều kiện hồ sơ CO).

## 5. Mục 5 — PDF hai cột (#1580)
- `unColumn`: cột phải = thụt lề của dòng chỉ có giá trị (≥ 12, ±2; ô căn giữa ±8). Chỉ chỗ nhãn cột trái chen giữa câu đang dở (dòng trước chưa hết câu, giá trị sau chữ thường) mới ghép thành một dòng "nhãn + giá trị"; tối đa 4 dòng mỗi phía, không lùi qua dòng có nhãn riêng, không tiến tới dòng có nhãn mà giá trị bắt đầu chữ hoa; bỏ cột thứ ba ("Đạt / Không đạt"). Dòng ghép đặt ở dòng đầu, các dòng sau giữ giá trị. `quote` là dòng nguyên văn của chữ gốc.
- 6 gói Khoa nêu: IB2400375383, IB2400448320, IB2400367420, IB2200021336 null → 3/3; IB2400496799 2/2 → 3/3 (đủ BĐK); IB2400564384 null → 2/2 (thêm "Đồng bộ với thương hiệu đầu phát điện").
- Đổi thêm, khớp lô: IB2200069368, IB2300089882, IB2300119452, IB2300239791, IB2500039578, IB2500068145, IB2500271735, IB2500314001, IB2500390999, IB2600327799; IB2600325773 (không lô) 3/3. Lô đổi 2: IB2200026268 null → 3/3 ("… bảng điều khiển và tủ tự động chuyển nguồn ATS yêu cầu cùng một hãng sản xuất"), IB2400564384 null → 2/2.
- Các bản thử bị bỏ (đo 13/12): ghép cả ô theo dấu câu nối cả cột bảng nhiều cột (24 đổi, nhiều sai); đặt dòng ghép ở dòng cuối làm mất dòng tiêu đề mục phía trên (IB2400481610 2/2 → null); chưa có luật "không qua dòng có nhãn riêng" thì nối cả bảng giá trị ngắn (IB2400489270 3/3 → 2/2).

## 6. Top 30 — hạng 1 đổi (lý do)
So với main 3d78af17 (lô). "Cũ ở nhánh" / "mới ở gốc" = hạng của dòng đó bên kia.
- #1569 IB2500553750#0: nay lọc động cơ thương hiệu G7 (mục 2) → uleengen WP10D200E200 (Weichai) ra ngoài top 30; hạng 1 fdk-energy NT855GA (Cummins), ở gốc hạng 4.
- #1569 IB2300369012#0: nay nhóm tổ máy G7 / EU ("thành phần chính … EU/G7; container … châu Á") → yongcai KTA38G5 ra; hạng 1 lister-petter LP625 (gốc hạng 30).
- #1569 IB2300249535#0: nay G7 tổ máy ("hãng các nước G7 sản xuất, lắp ráp tại … không thuộc G7") → bobig D905 ra; hạng 1 aj-power 403D11G (ngoài top 30 ở gốc). Nền "nơi sản xuất" vì hai dòng "G7 hoặc tương đương" của động cơ / đầu phát cùng gói tính như cũ: xem lại nếu Khoa muốn đọc là thương hiệu.
- #1569 IB2400592848#0 (Phần A diesel): không còn đồng bộ 2/2 / nhóm G20 của Phần B → ade-power X25G2 ra; hạng 1 depco S4L2 (gốc hạng 9). #1 (Phần B xăng) là lượt mới: hạng 1 comappower 403D11G (máy diesel không ghi nhiên liệu, câu hỏi 2).
- #1580 IB2200026268#0 / #1, IB2400564384#0: câu đồng bộ nay đọc ra (3/3, 2/2), #1525 xếp sau dòng trái câu → hạng 1 cũ (wintpower 3TNM68GGE + PI044D, kaihua 1103A33G, sunkings 6ZTAA13G4) xuống hạng 7 / ngoài top 30; hạng 1 mới ở gốc hạng 2 / 21 / 2.
- Chữ HSMT thật (gốc 85cebeb6): #1569 hạng 1 đổi ở IB2300018261, IB2300062472, IB2300191244 (bỏ lọc G7 của đầu phát / BĐK), IB2400218348#0 (câu điều kiện không còn là đồng bộ), IB2500553750#0 (G7 động cơ), + IB2400592848#1 lượt mới; #1580 IB2400564384#0 (câu 2/2 đọc ra).

## 7. Tệp
- `hsmt-cau-4-9.tsv`: A = `brandSyncOf` đổi #1569 (câu trích, đoạn đọc, đọc của lô); B = nhóm nước đổi #1569; C = lượt theo cỡ / phần đổi; F = `brandSyncOf` đổi #1580; D / E / G / H = top 30 (lô / HSMT thật) từng PR, mọi lượt đổi + hạng 1 trước / sau; M = top 30 so với main.
- Script ở scratchpad phiên, không commit: `dl.mjs`, `corpus.mjs`, `run1.mjs`, `cmp.mjs`, `sub.mjs`, `tsv.mjs`, `uncol.mjs`, `parts-h.mjs`.
- Ghi chú quy trình: ba thay chuỗi trong `originOfHsmt` (`g7` thay `l`, dòng nền) tôi làm bằng python thay chuỗi đúng (đã soát diff), trái dặn "chỉ Edit / Write"; mọi sửa khác bằng Edit.
