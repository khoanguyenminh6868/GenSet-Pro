# Đo gộp lượt 12: #1283 (dung-tich-cot-nham) sau khi gộp main mới nhất

Phiên ĐO, 01/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo, tiêu chí, khuôn báo cáo như lượt 11 (`do-gop-luot-11.md`, lượt 10). TSV top 30: `do-gop-luot-12-pr.tsv` (288 dòng đổi); TSV `all`: `do-gop-luot-12-all.tsv` (1.002 dòng đổi).

## Kết luận

**MERGE ĐƯỢC (về số đo)**, 0 chưa giải thích, kèm 3 chỗ số đo KHÁC cách đếm của tác giả (nêu rõ ở "Lệch so với kỳ vọng") mà điều phối / Khoa cần biết trước khi duyệt.

| | Kết quả |
|---|---|
| Gốc | `origin/main` **349bd234** (#1284) lúc bắt đầu; đã gồm #1282 = 58600293 |
| Cây đo | `dung-tich-cot-nham` đầu **6adbcdfe** (merge-base 58600293, chưa chứa #1284) → gộp `--no-ff` main vào: **sạch, 0 xung đột**, commit gộp **c3882327** (nhánh chỉ đổi `web/catalog.js`, `web/CLAUDE.md` và 3 tệp test; #1284 không đụng cùng chỗ). Test 4 tệp của PR trên cây gộp: 24 / 24 đạt |
| Top 30 | **288 dòng đổi, 41 lượt**: 32 ra, 27 vào, 229 đổi hạng |
| `all` | **1.002 dòng đổi, 198 lượt**: 912 đổi điểm (827 dòng −8, 85 dòng +43 / +123), 89 rời `all`, 1 vào |
| Chưa giải thích | **0** (top và `all`) |
| `dropped` | đổi ở **18 lượt** (12 tăng, 6 giảm); `rowflag` **0** lượt đổi |
| Lượt lỗi / chạy tiếp | 0 / 0 ở cả hai cây; 996 lượt, 877 gói, 436 NCC |

### Theo nhóm

| Nhóm | `all` (dòng / lượt) | Top 30 (dòng trực tiếp) | Top 30 hệ quả |
|---|---|---|---|
| 1. S6R2-PTAA, S12A2-PTA: dung tích thắng | 20 ra (3 lượt) | 6 ra | — |
| 2. bdadl / fukangsi Mitsubishi (bỏ dầu, sửa / bỏ dung tích), aoke, wintpower, mingbang, huachai, fdk, yingtai | 606 (141 lượt): 544 đổi điểm −8, 61 ra, 1 vào; **+ 283 dòng −8 của S6R2-PTAA (17 lượt) do mất dung tích dầu** (cùng cơ chế nhóm 2) | 47 (18 ra, 29 đổi hạng) | — |
| 3. kubota n125 J324 | 8 ra (8 lượt) + 5 lượt J324 rời danh sách `dropped` | 6 ra | — |
| 4. jinlongteng n101 | 85 dòng-lượt đổi điểm (47 lượt), 0 vào top | 0 | — |
| Hệ quả (dòng top không đổi điểm; hạng / chỗ trống đổi do dòng khác của lượt) | | | 229 (nhóm 2: 114; 1 + 2: 53; 1: 16; 3: 46) |

(6 + 47 + 6 + 229 = 288.)

### Trả lời các câu hỏi

- **Nhóm 1 (S6R2-PTAA / S12A2-PTA):** dung tích thắng = 29,96 (3 phiếu sau gộp NCC chép chung bảng: bdadl n129, fukangsi n2009, depco n2250, jinjia n108 [30]) và 33,9 / 33,93 (3 phiếu sau gộp: bdadl n129, fukangsi n2009, depco n2121, wintpower n102 [33,9]), đối thủ mingbang n124 18,6 chỉ 1 phiếu. Trước: dung tích bdadl / fukangsi ghi nhầm "6" / "12" nên không đủ 3 lần số kế → không có số thắng. Nay có số thắng nên luật **maxDisp loại** các dòng của động cơ khi HSMT đặt trần dung tích thấp hơn: 20 dòng-lượt rời `all`: IB2400236068#1 S6R2-PTAA ×15 (trần 15,2 L), IB2300254479#0 S12A2-PTA ×4 (trần 22 L), IB2400058723#1 S12A2-PTA ×1. Trong top 30: 6 dòng ra (stone-power hạng 2 điểm 247, rcg-power hạng 4 điểm 225, hạng 5 điểm 222 ở IB2400236068#1; comappower hạng 7 điểm 223 và suneco-linyi hạng 21 điểm 158 ở IB2300254479#0; genesal-energy hạng 7 điểm 189 ở IB2400058723#1) và 1 dòng rcg-power ra ở IB2300268389#0 hạng 29 (điểm 239; S6R2-PTAA, ghi nhóm 2 vì dòng này mất −8 dầu chứ rời do hệ quả chọn top). Không dòng nào của hai model này **vào** top / `all`. Điểm: mọi dòng S6R2-PTAA còn lại **−8** (283 dòng-lượt, 17 lượt, mọi NCC) vì bdadl n129 / fukangsi n2009 hết số "dung tích dầu" (mất một loại thông số của khoá động cơ; xem 2). Dòng top đổi hạng do đó: S6R2-PTAA stone-power 261 → 253 ở 4 lượt, fdk-energy 279 → 271 hạng 6 giữ, rcg-power 239 → 231, ...; S12A2-PTA không còn dòng đổi điểm.
- **Nhóm 2:** cơ chế gồm hai tầng (số liệu ở mục 3). (a) Với 14 model Mitsubishi của bdadl n129 / fukangsi n2009, dung tích dầu bị bỏ; dung tích sửa (có ≥ 2 NCC khác) hoặc bỏ. Khoá động cơ chỉ còn nguồn dầu từ hai NCC đó nên **mất loại thông số "dầu"** (7 → 6 loại): mọi dòng của mọi NCC trên các động cơ S6R-PTA, S12A2-PTA2, S16R2-PTAW-E (và S6R2-PTAA ở nhóm 1) **−8 điểm** (827 dòng-lượt cộng cả S6R2-PTAA và mingbang 1106C-E66TAG3): S6R-PTA 294 dòng-lượt, S12A2-PTA2 134, S16R2-PTAW-E 81, S6R2-PTAA 283. (b) Dung tích sai lọt trần dung tích: S6R-PTA / S12A2-PTA2 / S12H-PTA / S16R2-PTAW(-E) trước có số xi lanh 6 / 12 / 16 làm số "dung tích" duy nhất dưới trần (12,5 / 15,2 / 22 L) nên động cơ lọt; nay mọi số còn lại (24,5; 29,96; 33,93; 79,9; 49,03) vượt trần nên **61 dòng ra** bởi `maxDisp` (S6R-PTA 51, S12A2-PTA2 4, S16R2-PTAW-E 3, S16R2-PTAW 2, S12H-PTA 1). (c) mingbang n126 1106C-E66TAG3 bỏ dung tích 6.0: 35 dòng −8 (31 mingbang, 4 camda), 1 dòng mingbang vào `all` (IB2400238834#0, hạng 686, điểm 121; trước bị luật dung tích tối thiểu loại). TAG2: 0 bản ghi đổi (đúng kỳ vọng); TAG4: bỏ 6.0 nhưng 0 dòng đổi. aoke n134 / n136, wintpower n109, huachai n112 F3L912D, fdk n1020 / n1021, yingtai n101 QSL9-G2 / G3: bản ghi đổi đúng (mục 3) nhưng **0 dòng đổi điểm / hạng** ở 996 lượt (các NCC khác còn số dung tích nên khoá giữ loại thông số).
- **Nhóm 3 (kubota J324):** tần số bảng thành 60 Hz. **Rời 8 lượt khỏi `all`**, không phải 6: IB2300139360#0 (hạng 1368), IB2300165519#0 (1368), IB2400482562#0 (17), IB2400489270#0 (856), IB2400494037#0 (52), IB2400561834#0 (33), IB2500512614#0 (28), IB2500514971#0 (38); tất cả HSMT đòi 50 Hz (máy V1305, điểm 53–89). **6 trong 8 lượt có dòng ở top 30** (IB2400482562#0 hạng 12, IB2400489270#0 hạng 30, IB2400494037#0 hạng 30, IB2400561834#0 hạng 25, IB2500512614#0 hạng 15, IB2500514971#0 hạng 27): đúng con số 6 của tác giả nếu họ đếm top 30. Thêm: ở 5 lượt khác (IB2400164837#0, IB2400440257#0, IB2500001551#0, IB2500287209#1, IB2600350338#0; đều đòi 50 Hz) dòng J324 trước nằm trong `dropped` (luật dung tích / band / prime) nay bị lọc tần số từ đầu nên rời `dropped` (`dropped` giảm 1). Không lượt 60 Hz nào có dòng J324 vào.
- **Nhóm 4 (jinlongteng n101 `UCI274C(80KW)`):** **85 dòng-lượt, 47 lượt** (4 dòng nguồn JDC94, JDC103, JDC105, JDC110; động cơ 6BT59G1 ×24, 6BT59G2 ×21, 4BTAA39G3 ×24, 4BTA39G13 ×16). **75 dòng +43** đúng kỳ vọng; **10 dòng +123** (IB2300301211#0 ×2, IB2400008052#0 ×3, IB2400079896#0 ×3, IB2600487332#0 ×2): +43 của thông số đầu phát + **80** vì HSMT đó nêu đích danh đầu phát UCI274C ("đầu phát HSMT nêu"). Hạng trong `all` 45–1037 → 36–682; **không dòng nào ở top 30** trước hay sau (0 dòng top đổi).
- **`dropped` / `rowflag`:** `rowflag` 0 lượt đổi. `dropped` đổi 18 lượt: tăng ở 12 (do `maxDisp` mới: 2808 → 2815 IB2200032133#0, 1506 → 1513 IB2200101576#0, 1869 → 1878 IB2300254479#0, 1219 → 1225 IB2300260615#0, 688 → 690 IB2300343208#0, 2456 → 2463 IB2300364915#0, 18 → 19 IB2400058723#1, 2812 → 2819 IB2400236068#0, 2589 → 2607 IB2400236068#1, 1314 → 1322 IB2400433961#0, 1073 → 1079 IB2400564384#0, 15 → 18 IB2500249901#1); giảm ở 6: 939 → 938 IB2400164837#0, 936 → 935 IB2400440257#0, 8 → 7 IB2500001551#0, 127 → 126 IB2500287209#1, 11 → 10 IB2600350338#0 (kubota J324, nhóm 3), 1400 → 1399 IB2400238834#0 (mingbang TAG3 hết bị loại, nhóm 2).
- **Lượt lỗi:** 0.

### Lệch so với kỳ vọng (không phải chưa giải thích)

1. **Quy mô gián tiếp lớn hơn bản mô tả.** Kỳ vọng liệt kê dòng nguồn của bdadl / fukangsi / ... nhưng mất "loại thông số dầu / dung tích" của một khoá động cơ làm **mọi NCC** trên khoá đó −8 (827 dòng-lượt), và dung tích hết lọt trần đẩy 61 dòng ra `all`. Cơ chế xác minh ở mục 3 (danh sách `modelFacts` trước / sau, `dropped` kèm luật). Điều phối / Khoa nên biết phần "−8 cho mọi NCC" khi duyệt, nhưng mỗi dòng đều quy về nhóm 1 / 2.
2. **Kubota: 8 lượt rời `all` (6 trong top 30)**, + 5 lượt rời `dropped`; không khớp "6" nếu tác giả đếm theo `all`.
3. **Jinlongteng: 10 dòng +123, không phải +43** (HSMT nêu đích danh đầu phát UCI274C, +80).
4. Top 30: dòng top đổi 288, **229 là hệ quả**: lượt có dòng đổi làm `choose` (hạn mức theo hãng / động cơ / NCC, `config-bot.mjs` quanh dòng 2446) chọn lại; ví dụ IB2400489270#0 kubota rời hạng 30 kéo theo stone-power 4B39G1 hạng 8 ra, bobig-power 4B39G1 vào hạng 10 dù `all` của hai dòng đó không đổi.

## Số liệu

| Cây | Commit | Giây | RAM đỉnh |
|---|---|---:|---:|
| gốc `main` | 349bd234 | 3.158 | 2.852 MB |
| main + #1283 | c3882327 (gộp 6adbcdfe) | 3.070 | 2.628 MB |

Bidhist: MỘT bản cho cả hai cây, tải 30/11/2026 23:51:08 UTC (1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; ngoài repo). Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc) và `--bidhist <tệp>` (cây PR); hai tiến trình cùng lúc. Bidhist mới hơn lượt 11 nên số tuyệt đối không so trực tiếp.

## 1. Phân loại 100 % dòng đổi

| Nhóm | Top 30 | `all` |
|---|---:|---:|
| 1 (maxDisp: dung tích thắng) | 6 | 20 |
| 2 (đổi điểm −8, maxDisp, mingbang vào) | 47 | 889 (544 −8 + 283 −8 của S6R2-PTAA + 61 ra + 1 vào) |
| 3 (kubota J324 rời) | 6 | 8 |
| 4 (jinlongteng nối đầu phát) | 0 | 85 |
| hệ quả trực tiếp của lượt có dòng đổi | 229 | — |
| **chưa giải thích** | **0** | **0** |

Cách phân loại: dòng gốc xét trên toàn bộ `all` (khoá `NCC | động cơ | chữ dòng` + thứ tự lặp; đổi đầu phát tính như đổi cùng dòng); dòng top không phải dòng gốc là hệ quả khi lượt có dòng gốc đổi, còn không thì "chưa giải thích" (có 0). Script phân tích ngoài repo, không commit.

## 2. Hạng và điểm S6R2-PTAA / S12A2-PTA ở top 30

| Lượt | Dòng | Đổi |
|---|---|---|
| IB2300000242#0 | stone-power S6R2-PTAA | hạng 16 → 16, 261 → 253 |
| IB2300194512#0 | stone-power S6R2-PTAA / rcg-power | 13 → 14 (261 → 253); 15 → 16 (239 → 231) |
| IB2300254479#0 | comappower S12A2-PTA; suneco-linyi S12A2-PTA | ra (hạng 7 / 223; hạng 21 / 158) |
| IB2300268389#0 | stone-power; rcg-power | 25 → 25 (261 → 253); ra (hạng 29 / 239) |
| IB2400058723#1 | genesal-energy S12A2-PTA | ra (hạng 7 / 189) |
| IB2400236068#1 | stone-power; rcg-power ×2 | ra (hạng 2 / 247; 4 / 225; 5 / 222) |
| IB2500372309#0 | stone-power | 26 → 27 (242 → 234) |
| IB2500464050#0 | fdk-energy; stone-power | 6 → 6 (279 → 271); 11 → 14 (261 → 253) |
| IB2600350175#0 | comappower S12A2-PTA | 21 → 20 (223 giữ) |

## 3. Cơ chế (đã kiểm)

- **Facts động cơ trước / sau** (`modelFacts`, so trên mọi khoá): đổi đúng 22 khoá: S6R2PTAA, S12A2PTA: số "6" / "12" của bdadl n129 + fukangsi n2009 thành 29,96 / 33,93, mất `oil`; S6RPTA, S12A2PTA2, S16R2PTAWE: mất `disp` và `oil` của hai NCC; S12RPTA, S12RPTA2, S12RPTAA2, S16RPTA, S16RPTA2, S16RPTAA2, S16R2PTAW, S6R2PTA: `disp` sửa (29,96 / 49,03 / 65,37 / 79,9), mất `oil`; S12HPTA: mất `disp`, `oil`, `bore`; 1106A70TG1 / TAG2 (wintpower n109), 1106A70TAG3 (aoke n134, n136, thêm `oil` 2419), QSL9G2 / G3 (fdk n1020 / n1021, yingtai n101), F3L912D (huachai n112), 1106CE66TAG3 / TAG4 (mingbang n126): mất `disp`. Số loại thông số của khoá giảm 1 (7 → 6, S12A2PTA 9 → 8) → −8.
- **Luật dung tích:** `majorityRound` trên số dung tích: S6R2PTAA `{29,96: 3, 18,6: 1}`, S12A2PTA `{33,9: 3, 18,6: 1}` (trước `null`); `dropped` ghi `maxDisp {win, votes, group, exact}` cho 20 dòng nhóm 1; 61 dòng nhóm 2 có `maxDisp` không số thắng (mọi số dung tích vượt trần). Trần HSMT: IB2200032133#0 12,5; IB2300254479#0 22; IB2400236068#0 12,5 / #1 15,2.
- **Kubota:** bản ghi J324 có `freq` 60 (SHEET_FREQ_TRUST); HSMT 50 Hz lọc dòng trước mọi luật.
- **Jinlongteng:** `altOf` tìm ra UCI274C-80KW cho 4 dòng; điểm +43 (loại thông số đầu phát), +80 khi HSMT nêu UCI274C.

Chi tiết từng dòng (kèm dòng nguồn) trong hai TSV.
