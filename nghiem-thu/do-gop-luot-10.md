# Đo gộp lượt 10: #1274 (trung-ma-30-11), #1278 (qua-tai-senci) + cây tích hợp

Phiên ĐO, 30/11/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo và tiêu chí như lượt 9 (`do-gop-luot-9.md`; lượt 8, lượt 6 mục 2, 3). TSV top 30: `do-gop-luot-10-pr.tsv` (236 dòng, cùng cột với lượt 9). TSV mức `all`: `do-gop-luot-10-all.tsv` (243 dòng gốc đổi ở `all`; thêm vì #1278 không đổi dòng nào ở top 30).

## Kết luận từng PR

Gốc `main` **cbe4a130** (#1275, `origin/main` mới nhất lúc bắt đầu). Cả hai nhánh gộp `--no-ff` vào gốc **sạch, 0 xung đột**; cây tích hợp (gộp #1274 rồi #1278) cũng sạch. Test của hai PR trên cây tích hợp: 12 / 12 đạt.

| PR | Nhánh (đầu đo) | Đổi ở `all` | Đổi ở top 30 | Kết luận |
|---|---|---:|---:|---|
| **#1274** ngoại lệ tường minh (B1 gộp 6 mã Mecc Alte, D bỏ ô 18.3:1, A googol) | `trung-ma-30-11` (61944240) | 212 dòng / 14 lượt | **118 dòng, 11 lượt / 11 gói** | **KHÔNG merge nguyên trạng: có hồi quy ở B1.** Gộp khoá đầu phát làm **4 ô đầu phát thô của energy-gruppi** (`ECO40-2L/4 C`, `-2S/4 C`, `-3S/4 C`, `-VL/4 C`) **không còn tra được đầu phát** trong `candidates` → 11 dòng-lượt mất **−40**; ở top 30, 8 dòng energy-gruppi đổi: 5 dòng hạng 1 tụt xuống hạng 2, 2, 3, 4, 9; 1 dòng hạng 2 tụt xuống 15; 1 dòng ra khỏi top; 1 dòng chỉ tụt điểm. D và A đúng cơ chế (mục 4.1). 0 chưa giải thích. |
| **#1278** bộ đọc senci n113 | `qua-tai-senci` (e374d68c) | 31 dòng / 18 lượt | **0** | **Merge được.** Không dòng nào đổi ở top 30. 18 dòng senci-jiangsu mới vào `all` (hạng 133–1.751, điểm 139–150), 13 dòng awt-aiweite +32 điểm (đều ngoài top 30). 0 chưa giải thích. |
| **Tích hợp** #1274 + #1278 | `735f687f` | 243 dòng / 32 lượt | **118 dòng, 11 lượt / 11 gói** | Bằng đúng hợp độc lập của hai bước: **0 dòng chỉ đổi khi gộp** (mục 5). |

**Trả lời các câu cụ thể**
- **#1274, ô 18.3:1:** bỏ ô làm **1104C-44TAG2 mất** ở luật tỉ số nén, **không dòng nào được**: 201 dòng-lượt rời `all` ở 3 lượt (IB2300165131#0 102, IB2300340905#0 95, IB2400325367#0 4), 8 dòng trong số đó đang ở top 30. Lý do: HSMT ba lượt ghi tỉ số nén trơn 16,1 / 17,5 / 17,3; trước đó ô 18.3 của genlitec n1016 làm nguồn mâu thuẫn nên động cơ được giữ; hết ô đó thì mọi nguồn còn lại ghi 18.2 / 18.23 và động cơ bị loại như 1104C-44TAG1. Không động cơ nào khác đổi ở luật này.
- **#1274, đổi model đầu phát:** hãng và nơi sản xuất **của bản ghi đầu phát** không đổi (Mecc Alte, không `made` ở cả 6 khoá). Nhưng **nối đầu phát của 11 dòng energy-gruppi bị mất** → điểm −40 và mất "đầu phát sản xuất tại Ý" (mục 4.1). Các dòng jet-power / welland / himoinsa / endress dùng ô đã là mã gộp: 0 dòng đổi.
- **#1278, 2 bản ghi senci:** vào `all` ở 18 lượt nhưng **không lượt nào vào top 30** (hạng trong `all` 133–1.751). Dải kW mới của khoá YCMJ12520D40 ([310, 341] → [300, 341], kVA [388, 426] → [375, 426]) **không** làm dòng awt-aiweite đổi điểm do dải, vào hay rời `all` / top: 0 dòng vào / ra; +32 là do 4 loại thông số động cơ mới (mục 4.2).
- **Chỉ đổi khi gộp hai PR:** 0.

**Chờ Khoa / điều phối**
1. **#1274 B1:** sửa trước khi merge. Đề xuất (chưa làm, không sửa mã PR): để `altOf` / catalog tra theo mã đã gộp (áp `ALT_CELL_LIST` cho ô thô `u.other` của dòng, hoặc ghi lại `other` thành mã gộp). Sau sửa, đo lại: kỳ vọng 11 dòng energy-gruppi về điểm cũ và top 30 chỉ còn đổi do tỉ số nén ở 3 lượt (8 dòng ra, 8 dòng vào); đây là kỳ vọng, chưa đo.
2. **#1278:** merge được; không cần quyết gì thêm.

## Tóm tắt số liệu

| Cây | Commit đo | Lượt đổi top | Gói | Dòng top đổi | Dòng `all` đổi | Chưa giải thích | RAM đỉnh |
|---|---|---:|---:|---:|---:|---:|---:|
| `main` | cbe4a130 | gốc | | | | | 3.696 MB |
| main + #1274 | a2abae88 | 11 | 11 | 118 | 212 | 0 | 3.580 MB |
| main + #1278 | 1089b4ff | 0 | 0 | 0 | 31 | 0 | 3.702 MB |
| tích hợp | 735f687f | 11 | 11 | 118 | 243 | 0 | 4.401 MB |

- Loại dòng top đổi: #1274 có 95 đổi hạng, 11 vào, 11 ra, 1 chỉ đổi điểm. Tích hợp giống hệt.
- **Bidhist:** MỘT bản cho cả bốn cây, tải 30/11/2026 17:15:34 UTC: 1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; mỗi cây 0 lượt lỗi, `chayTiep` 0 (không khởi động lại). Bidhist mới hơn lượt 9 nên số tuyệt đối không so trực tiếp với lượt 9.
- **Cách chạy:** `NODE_USE_ENV_PROXY=1 node do-gop-x.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist` (cây đầu) rồi `--bidhist` (ba cây sau); tối đa 2 tiến trình cùng lúc (đợt 1: gốc + #1274, 3.317 s và 3.734 s; đợt 2: #1278 + tích hợp, 3.330 s và 3.317 s). `do-gop-x.mjs` là bản sao `suppliers/do-gop.mjs` của main cbe4a130, phần tính giữ nguyên; chỉ thêm vào kết quả: danh sách dòng bị loại kèm luật và lý do, 150 dòng đầu của `all` kèm "lý do xếp", đầu phát, hãng, tần số. Script ngoài repo, không commit.

## 1. Gộp nhánh

- main cbe4a130 ← `trung-ma-30-11` (a2abae88): sạch. main ← `qua-tai-senci` (1089b4ff): sạch. Tích hợp: gộp lần lượt #1274 rồi #1278 (735f687f): sạch (cả hai đều sửa `web/catalog.js` ở chỗ khác nhau và `web/CLAUDE.md`, git tự gộp).
- Test: `trung-ma-30-11.test.mjs` 4 / 4 trên cây #1274; `trung-ma-30-11` + `qua-tai-senci` 8 / 8 trên cây tích hợp.

## 2. Cách đo, phân loại

- Khoá dòng `NCC | động cơ | đầu phát | chữ dòng`; so giữa các cây theo khoá bỏ đầu phát (đầu phát là thứ #1274 đổi). Dòng gốc xét trên toàn bộ `all` (vào, ra, đổi điểm, đổi đầu phát); dòng top không phải dòng gốc là hệ quả (`he-qua-truc-tiep`: lượt đó có dòng gốc ở top; chỗ trống / hạng bị đẩy).
- Soát bản ghi (so mọi bản ghi động cơ và đầu phát gốc ↔ cây): #1274 **0 bản ghi động cơ thêm / mất / đổi**; 6 khoá đầu phát gộp (xem dưới), `gensetsOf` mất đúng 11 khối lượng googol; #1278 **+1 bản ghi động cơ** (senci n113 YCMJ12520D40) + 1 khoá đầu phát mới SC314G300D7.

## 3. Phân loại 100 % dòng top 30 đổi

| Nhóm | #1274 | #1278 | tích hợp |
|---|---:|---:|---:|
| diem+ma-dau-phat (ô đầu phát không tra được) | 8 | 0 | 8 |
| luat-loai (tỉ số nén) | 8 | 0 | 8 |
| he-qua-truc-tiep | 102 | 0 | 102 |
| chưa giải thích | **0** | **0** | **0** |
| **Tổng** | **118** | **0** | **118** |

Dòng gốc ở `all`: #1274 201 rời `all` (tỉ số nén) + 11 đổi điểm / đầu phát (energy-gruppi); #1278 18 bản ghi mới + 13 đổi điểm; tích hợp 201 + 11 + 18 + 13 = 243.

## 4. Từng PR

### 4.1 #1274

**A. googol (11 dòng `dropspec` khối lượng):** chỉ ở `gensetsOf`: 11 / 11 tổ máy mất `weight` (và hết cờ cần xác nhận), thông số khác giữ. Không vào `candidates`: **0 dòng đổi ở `all`, top, `dropped`** (khối lượng không dùng để chấm).

**B1. 6 nhóm Mecc Alte gộp khoá:** `ECO402L/4C`, `ECO402S/4C`, `ECO403S/4C`, `ECO40VL/4C`, `ECP282S/4C`, `ECP322S/4C` mất, gộp vào `ECO402L4C`, `ECO402S4C`, `ECO403S4C`, `ECO40VL4C`, `ECP282S4C`, `ECP322S4C`. Bản ghi đầu phát: số dòng dùng 2→3, 2→3, 3→4, 2→3, 3→6, 2→5; hãng Mecc Alte (ECP32: không hãng) và `made` không đổi.
- **Hồi quy (đã kiểm bằng `altOf`):** catalog đổi khoá của bản ghi đầu phát, nhưng `candidates` tra đầu phát bằng ô thô của dòng (`altOf(alts, u.other)`, `config-bot.mjs`). Trên cây #1274, `altOf` trả `null` cho 4 ô thô energy-gruppi: `ECO40-2L/4 C` (trước: `ECO402L/4C`), `ECO40-2S/4 C`, `ECO40-3S/4 C`, `ECO40-VL/4 C`. Ô của jet-power / welland-power / himoinsa vẫn tra được (đã là mã gộp).
- Hậu quả: 11 dòng-lượt energy-gruppi (2506CE15TAG2 ×6, 2806AE18TTAG4 ×2, 2506AE15TAG1 ×2, DC16093A ×1) mất **đúng 40 điểm** (237→197, 234→194, 269→229, 256→216, 259→219, 191→151, ...; lý do xếp mất "đầu phát sản xuất tại Ý"). 8 dòng đang ở top 30: hạng 1 → 2 (IB2500371475#0, IB2600046158#1), 3 (IB2500159012#0), 4 (IB2400453053#0), 9 (IB2400058723#0); hạng 2 → 15 (IB2200019427#0); hạng 1 → ra khỏi top (IB2500257276#0); IB2500626302#0 chỉ tụt điểm 191 → 151, vẫn hạng 1. 102 dòng top còn lại là hệ quả (đổi hạng, hoặc vào / ra top theo chỗ trống).
- Dòng ECP của endress / himoinsa (ô `ECP 28-2S/4C`...): không dòng nào của chúng có trong `all` ở lượt nào, nên không thấy ảnh hưởng ở đo này; cơ chế `altOf` giống nhau, nên sẽ lỗi cùng kiểu khi có.

**D. ô 18.3:1 của genlitec n1016 (`dropspec` compr):** 1104C-44TAG2: phiếu tỉ số nén `18.2:1 ×3, 18.23:1 ×2, 18,2:1 ×1, 18.3:1 ×1` → còn `18.2 / 18.23 / 18,2`. Trước: nguồn mâu thuẫn nên `comprOff` giữ động cơ; nay `comprOff` loại (như 1104C-44TAG1). HSMT (đọc bằng `hintsOf`): IB2300165131#0 16,1; IB2300340905#0 17,5; IB2400325367#0 17,3, đều trơn (`comprExact`). Kết quả: 201 dòng-lượt rời `all` (61 NCC), **0 dòng vào**; top 30: 8 dòng ra (sr-genset, tecgen-fujian, jet-power ở IB2300165131#0; tecgen-fujian, sanq-power, jet-power ở IB2300340905#0; elitech-power, rise-power ở IB2400325367#0), 8 dòng khác vào chỗ trống (3 + 3 + 2) và các dòng còn lại đổi hạng. `dropped` đổi ở đúng 3 lượt; 0 lượt `rowflag` đổi.

### 4.2 #1278

- **Bản ghi:** +1 bản ghi động cơ senci-jiangsu n113 (`| 型 号 | YCMJ12520-D40 |`; đầu phát SC314G300D7; công suất rated 300 kW / 375 kVA, standby 330 kW / 412,5 kVA, 50 Hz) và khoá đầu phát SC314G300D7. Khoá YCMJ12520D40 có 2 NCC (awt-aiweite n102 + senci n113); `kw` [310, 341] → [300, 341], `kva` [388, 426] → [375, 426].
- **18 dòng senci mới vào `all`** (18 lượt, 18 gói): điểm 139–150, hạng trong `all` 133–1.751 (IB2500314401#0 133, IB2300127113#0 438, IB2600315904#0 575, ...), **không lượt nào vào top 30**. Thêm **27 dòng-lượt senci bị loại `band`** ("công suất tính theo prime 375 kVA, ngoài 100% đến 120% của 400 / 410 kVA ..."): `dropped` đổi 27 lượt, chỉ do bản ghi mới.
- **13 dòng awt-aiweite +32 điểm** (114→146, 107→139, 106→138, 306→338, 314→346, 115→147), hạng trong `all` 197→143 ... 2.072→1.382; không dòng nào ở top 30. Cơ chế: `modelFacts` của `engine:YCMJ12520D40` từ **0 → 4 loại** (start, fuelsys, bore, cooling, đều từ senci n113) → +8 × 4 = +32; khớp 13 / 13. Đầu phát SC314G300D7 có thêm 3 loại (altOverload, insul, ip), chỉ ảnh hưởng dòng senci. Dải kW mới không làm dòng awt vào / ra `all`: 0 dòng awt vào hoặc ra.
- `rowflag` 0 lượt đổi.

## 5. Cây tích hợp so `main`

- Top 30: `top` và `topScore` của cây tích hợp **trùng từng lượt** với cây #1274 (0 / 996 lượt khác); vì #1278 không đổi dòng top nào, 118 dòng top đổi đều quy về #1274.
- `all`: với mọi lượt, `all` của cây tích hợp = `all` của #1274 chồng thêm phần đổi của #1278 (0 / 996 lượt lệch); `dropped`: số loại tích hợp = số loại #1274 + chênh của #1278 (0 lệch); `rowflag` 0 đổi.
- **Chỉ đổi khi gộp: 0 dòng.**

## 6. Việc đề nghị điều phối

1. Báo #1274: sửa B1 (tra đầu phát qua mã gộp) rồi đo lại; A và D không cần sửa. Khoa đã duyệt D ở `1104c44tag2-ti-so-nen.md`; kết quả (1104C-44TAG2 mất ở 3 lượt, không được ở đâu) khớp ý "chạy như 1104C-44TAG1".
2. #1278 merge được.
3. Không sửa mã hai PR, không merge, không bình luận (đúng yêu cầu).
