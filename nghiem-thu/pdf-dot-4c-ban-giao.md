# PDF đợt 4c — bàn giao (13/12/2026)

Phiên 4c làm brief "làm nốt PDF đợt 4". Báo cáo: `nghiem-thu/pdf-dot-4c.md` (+ `.tsv`); trạng thái `trang-thai/pdf-dot-4c.md`.

## Đã xong
| PR | nhánh | base | nội dung |
|---|---|---|---|
| #1655 | `pdf-dot-4c/khi` | main | repower-gas 4 tờ + jichai-huanneng 3 tờ (máy khí, `repowerGas` / `jichaiGas`) |
| #1657 | `pdf-dot-4c/gfe` | `pdf-dot-4/pr1` (#1646) | gfe-power `SAME_READ`: 24 nhóm nạp một, 43 nhóm khác số không nạp |
- Mục 2 (kingway / aj / rehlko) 0 dòng mới; shanhua 47/50 đã nạp từ 03/11, 3 link mới chữ trùng: không PR. deman: câu hỏi (xem trạng thái).

| #1658 | `pdf-dot-4c/maverick` | main | maverick 7 tờ thay bảng Tìm NCC n2001–2007 (n1001–1007; điều phối 16:44 đồng ý n mới) |

## Việc dở: powerco (Khoa DUYỆT 13/12, tin điều phối 16:01 UTC; maverick đã làm ở #1658)
"Đọc lại đầy đủ bằng bộ đọc tờ và THAY bảng Tìm NCC n2001+ cùng URL: mỗi PDF còn đúng một bảng, giữ cùng n và nguồn. PR riêng. Trước khi bỏ bảng cũ: so từng ô cũ ↔ mới, ô nào bảng cũ có mà bảng mới không có hoặc khác thì liệt kê kèm chữ tờ. Chỉ thay đúng các n cùng URL. Tờ TAL / ECP / S…L…D trên site powerco là tờ hãng đầu phát: không nạp."
- **"Cùng n"**: điều phối 16:44 đồng ý: bảng tờ mới n1001+ cùng URL, xoá bảng + tệp nguồn n2001+ cùng URL (không nới `isSheetNo`). Cách làm như #1658: `rmold.mjs` (xoá n2001+ cùng URL), `remap.mjs` (productLines / controllers `src` + `line` sang n mới), `quote.mjs` (thêm dòng công suất vào câu trích), `oldnew.mjs` (so ô cũ ↔ mới, chạy TRƯỚC rmold).
- **maverick** (ĐÃ LÀM #1658, ghi lại để tham khảo) (7 tờ, chữ ở `pdf-dot-4/tai` `pdf-dot-4/text/maverick-generators/`, bỏ "Standard-Terms-and-Conditions"): một tổ máy / tờ. Tên tổ máy ở "| Silent type (Soundproof) | AGF-33S | 400 | 43.2" (bảng công suất ghi "AGF-33/S"; n2004 tên tệp FAW-66S, bảng cũ tiêu đề AGF-66S mà dòng công suất "AGF-69/S": soát chữ tờ). Công suất "| AGF-33/S | 30 | 24 | 33 | 26.5" dưới "| Prime | Standby" + "| KVA | KW" ×2. Động cơ "| Engine Make & Model: | 4DX21-45D" + "| Engine Brand | FAWDE"; đầu phát "| Alternator Model: | WR184G16" + "| Alternator manufacturer/Brand | WERNA" ("Alternator technology | Stamford Technology": KHÔNG gán Stamford); BĐK "| Control System: | Digital Panel HGM420" / "Smartgen HGM420"; mục động cơ: "| Number of Cylinders | 4", "| Displacement (L) | 3.86" (`unitCell` L), "| Bore×Stroke(mm) | 102 x 118", "| Compression ratio | 17.0: 1", "| Rotating speed | 1500rpm"; tiêu hao "| Fuel Consumption: l/hr | Prime | 5.5"; kích thước / khối lượng bảng cuối "| AGF-33S | 2100 | 900 | 1150 | 1008" (ba ô L / W / H: không đọc như các NCC khác). Bảng cũ n2001+ chỉ có công suất, động cơ, đầu phát, hãng, BĐK.
- **powerco** (12 tờ series "Data-Sheet-PCS…", tờ TAL / ECP / S…L…D / LSA / UCI / mã Perkins là tờ hãng: không nạp; "Data-Sheet-PCS30P-PCS60P.pdf30P-PCS60P" là link hỏng tên trùng): MỖI TỜ 2–4 MODEL theo cột ("| Generating Set Model: | PCS65P | PCS80P | PCS100P", "| Model: | 1104A-44TG1 | …"), bảng công suất "| PCS65P (PRIME) | 1104A-44TG1 | 65 | 52 | 74 | 59.2" (50 Hz kVA kW | 60 Hz kVA kW), đầu phát ba hãng ("Mecc Alte (UK) | ECP32-1L", "Newage Stamford | UCI224F", "Leroy Somer | TAL044A" — bảng cũ đọc cả ba). Cần bộ đọc nhiều model / tờ (như `multi` của winco, KHÔNG qua `partsRecords`) hoặc catalog theo cột: việc phải làm mới.
- Script tạm (`nghiem-thu/pdf-dot-4-script/`): thêm `run3.sh`, `dump.mjs`, `ct.mjs` (catalog-text với chữ nhánh tải), `mk4c.mjs` (tsv), `rmold.mjs` / `remap.mjs` / `quote.mjs` / `oldnew.mjs` (thay bảng n2001+), `top2.sh`; `mkcache.mjs` bỏ dòng index thiếu chữ.

## Bẫy mới (đã ghi `suppliers/CLAUDE.md` trong PR)
- `sheetFormatOf` lấy format ĐẦU khớp tiêu đề: hai format cùng NCC cùng dạng tên → format sau không bao giờ chạy; một format / NCC dò từng mẫu.
- Máy khí tốc độ thấp (1000 / 900 r/min): đọc `speed` thì `sheetGates` bỏ cả tần số.
- Nhiên liệu tờ khí ra "gas" mức B từ dòng giữ trong rows; mục `FUEL_PAGES` chỉ chạy khi `fuelFrom` không ra gì (thêm vào sẽ là mục chết).
- gfe `SAME_READ`: bản chọn phải là link đã có bảng tờ cũ (không thì bảng cũ còn + tờ mới = nhân đôi, GFE2200CSC_new1 n1005).
- catalog-text `known` so theo ô "|": bảng Tìm NCC n2001+ ghi bằng dấu cách (một ô) nên không bao giờ "đã có" → dòng trùng lọt (deman).
