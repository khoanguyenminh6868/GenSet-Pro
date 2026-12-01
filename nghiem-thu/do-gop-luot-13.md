# Đo gộp lượt 13: #1293 (dung-tich-285), 135 ngoại lệ DISP_285

Phiên ĐO, 01/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo, tiêu chí, khuôn báo cáo như lượt 12 (`do-gop-luot-12.md`). TSV top 30: `do-gop-luot-13-pr.tsv` (294 dòng đổi); TSV `all`: `do-gop-luot-13-all.tsv` (428 dòng đổi).

## Kết luận

**MERGE ĐƯỢC (về số đo)**, 0 chưa giải thích (top 30 và `all`). Kèm 2 chỗ số đo KHÁC bản mô tả của tác giả (mục "Lệch so với kỳ vọng") mà điều phối / Khoa cần biết trước khi duyệt: ngoài 6 khoá −8 còn có **259 dòng-lượt rời `all`** và **38 dòng-lượt vào `all`**.

| | Kết quả |
|---|---|
| Gốc | `origin/main` **ae8f5e26** (#1289) lúc bắt đầu đo (main nay là 5e5aafa2, xem lệch 5) |
| Cây đo | nhánh `dung-tich-285` đầu **3955d21e** (đúng đầu đã khoá); nhánh ĐÃ chứa ae8f5e26 (`merge --no-ff` báo "Already up to date") nên cây đo = chính đầu nhánh, không gộp thêm |
| Top 30 | **294 dòng đổi, 12 lượt**: 29 ra, 28 vào, 237 đổi hạng, **0 đổi điểm** |
| `all` | **428 dòng đổi, 120 lượt**: 131 đổi điểm (**131 / 131 đúng −8**), 259 ra, 38 vào |
| Chưa giải thích | **0** (top 30: 26 trực tiếp + 268 hệ quả; `all`: 428 trực tiếp) |
| `dropped` | đổi ở **39 lượt**, tổng +221; ở cả 39 lượt Δ`dropped` = (dòng ra) − (dòng vào) khớp tuyệt đối |
| `rowflag` | **0** lượt đổi |
| Lượt lỗi / chạy tiếp | 0 / 0 ở cả hai cây; 996 lượt, 877 gói, 436 NCC |

### Theo nhóm

| Nhóm | `all` (dòng-lượt) | Top 30 trực tiếp |
|---|---|---|
| A. 6 khoá mất hẳn `disp` (4ZTAA3.2-G31, YC4FA40Z-D20, YC4FA75L-D20, YC6K550L-D30; HP9D310D2 và WD12D255E10: 0 dòng) | 131 đổi −8; 38 vào; 1 ra | 0 |
| B. 8 khoá khác mất MỘT số dung tích sai (còn số khác) | 258 ra | 26 ra |
| Hệ quả (hạng / chỗ trống đổi do dòng khác cùng lượt) | | 268 (3 ra, 28 vào, 237 hạng) |

(26 + 268 = 294.)

### Trả lời các câu hỏi

- **6 khoá mất hẳn dung tích: ĐÚNG 6 / 6.** So `modelFacts` hai cây trên MỌI khoá: đúng 84 khoá đổi thông số dung tích / đường kính × hành trình; loại thông số `disp` biến mất ở đúng 6 khoá nêu. Các dòng của 4 khoá có dòng trong 996 lượt đều **−8 chính xác** (131 / 131, mọi NCC: mingbang-mbkl 36, xinhengxin-fujian 31, taihai-taizhou 23, voltgent 11, pauway-tianjin 11, app-power-anpu 11, yunding-jiangsu 6, power-hf 2). HP9D310D2 và WD12D255E10: **không dòng nào** trong 996 lượt (không ở `all` lượt nào) nên 0 đổi. Không đếm lại 18 dòng `uses` (facts gộp theo NCC + số nguồn), chỉ kiểm khoá.
- **"Không khoá nào khác đổi giá trị dung tích thắng":** chỉ kiểm được ở mức đếm số NCC ghi từng giá trị (chưa gộp NCC chép chung bảng như `majorityRound`): số nhiều phiếu nhất đổi ở YC6B130ZD20, CA6DL127D, CA6DF2D16D, P222FEII (dung tích) và 4Z23G11, 4BTA39GM47 (đường kính × hành trình); đều là khoá chỉ còn 1 số sau khi bỏ 1 số (hoà 1 – 1 nay còn 1), riêng P222FEII 25,42 (2 NCC: bdadl n133 bị bỏ + bản chép) → 21,927. **0 dòng đổi** ở các khoá đó, trừ CA6DF2D16D (5 dòng ra, nhóm B). Không phát hiện đổi số thắng nào có hệ quả điểm.
- **Mọi dòng đổi giải thích được:** nhóm A / B đều quy về một mục `DISP_285` cụ thể (cột "cơ chế" của TSV nêu NCC + số nguồn + giá trị bị bỏ; TSV `all` kèm dòng nguồn); phần còn lại ở top 30 là hệ quả (lượt có ≥ 1 dòng gốc đổi).

### Lệch so với kỳ vọng (không phải chưa giải thích)

1. **Ngoài "−8", có 259 dòng-lượt rời `all` và 38 vào `all`.** (a) Nhóm A: 38 dòng vào `all` (4ZTAA3.2-G31 19, YC4FA40Z-D20 17, YC4FA75L-D20 1, YC6K550L-D30 1; hạng 129 – 1168, điểm 77 – 376) vì hết số dung tích sai nên luật dung tích không còn loại; 1 dòng ra (IB2400041536#0 taihai-taizhou YC6K550L-D30, hạng 502, điểm 100). **Không dòng nào vào top 30.** (b) Nhóm B: 8 khoá WP41D100E200 (120 dòng-lượt, 7 lượt; bỏ hanyang n113 6,75), YC4A140L-D20 (37; mingbang n123 6,9), YM6H4LD (34; depco n2061 11,596), WP4D100E201 (22; victory n114 6,25), 8M33G1000/5 (15; depco n2407 31,8), WP12D317E200 (13; victory n114 6,25), WP4D118E201 (12; victory n114 6,25), CA6DF2D16D (5; depco n2302 7,13). Cơ chế đã kiểm tận nơi ở 1 lượt: IB2600472762#0 8M33G1000/5, trước dòng depco 31,8 L qua đòi hỏi dung tích ≥ 30 L của HSMT; nay số còn lại 26,1 L → loại bởi luật dung tích (`ruled: disp`, "26.1 L < 30 L HSMT yêu cầu"). 7 khoá còn lại suy từ tập số dung tích trước / sau (một số bị bỏ làm các dòng không còn qua giới hạn) và từ Δ`dropped` khớp 39 / 39 lượt; KHÔNG in từng dòng bị loại bằng luật nào ngoài ca đã kiểm.
2. **Top 30 đổi ở 12 lượt, 294 dòng, 268 là hệ quả:** 26 dòng rời trực tiếp (nhóm B) kéo 237 dòng đổi hạng và 28 dòng vào top (hạng 30 trống) trong cùng lượt; 3 dòng ra là hệ quả `choose` (hạn mức theo hãng / động cơ / NCC). Lượt đổi: IB2200100465#0, IB2300163186#3, IB2300278731#0, IB2300356147#0, IB2400299108#2, IB2400448320#1, IB2400495696#1, IB2500089757#1, IB2500410768#2, IB2500464050#0, IB2600252022#0, IB2600472762#0. Không dòng đổi điểm ở top 30.
3. Số điểm −8 (nhóm A) nằm ở hạng `all` 91 – 2336; không dòng nào làm đổi top 30 trực tiếp (không có dòng A trong top 30).
4. HP9D310D2, WD12D255E10: 0 dòng trong 996 lượt (xem trên); hai ngoại lệ này không có tác động đo được ở bidhist hiện tại.
5. **Gốc đo là ae8f5e26, main nay là 5e5aafa2** (+#1291, +#1292: thêm API lưu bản đọc `readsOf` / `useReads` trong `web/catalog.js`, `web/catalog-worker.js`, `web/index.html`, `web/shim.js` và test; không đụng `config-bot.mjs` / `candidates` / `modelFacts` / `cn/`). Đã xem diff, KHÔNG đo lại.

## Số liệu

| Cây | Commit | Giây | RAM đỉnh |
|---|---|---:|---:|
| gốc `main` | ae8f5e26 | 2.403 | 2.313 MB |
| PR #1293 | 3955d21e | 2.348 | 2.047 MB |

Bidhist: MỘT bản cho cả hai cây, tải 01/12/2026 07:41:24 UTC (1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; ngoài repo). Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc) và `--bidhist <tệp>` (cây PR); hai tiến trình cùng lúc. Bidhist mới hơn lượt 12 nên số tuyệt đối không so trực tiếp.

## 1. Phân loại 100 % dòng đổi

Dòng gốc xét trên toàn bộ `all` (khoá `NCC | động cơ | đầu phát | chữ dòng` + thứ tự lặp): nhóm A nếu khoá động cơ nằm trong 6 khoá mất `disp`; nhóm B nếu khoá có facts đổi (số bị bỏ nêu ở cột cơ chế); dòng top không phải dòng gốc là hệ quả khi lượt có dòng gốc đổi, còn không thì "chưa giải thích".

| Nhóm | Top 30 | `all` |
|---|---:|---:|
| A (6 khoá mất `disp`): đổi điểm −8 / vào / ra | 0 | 131 / 38 / 1 |
| B (8 khoá mất 1 số dung tích sai): ra | 26 | 258 |
| hệ quả | 268 | — |
| **chưa giải thích** | **0** | **0** |

## 2. Mất `disp` của 6 khoá (kỳ vọng ↔ đo)

| Khoá | Dòng đổi điểm −8 | Vào | Ra | Lượt | NCC |
|---|---:|---:|---:|---:|---:|
| YC4FA40ZD20 | 60 | 17 | 0 | 52 | 2 |
| 4ZTAA32G31 | 39 | 19 | 0 | 19 | 5 |
| YC6K550LD30 | 23 | 1 | 1 | 25 | 1 |
| YC4FA75LD20 | 9 | 1 | 0 | 10 | 2 |
| HP9D310D2 | 0 | 0 | 0 | 0 | 0 |
| WD12D255E10 | 0 | 0 | 0 | 0 | 0 |

Giá trị bị bỏ (facts `disp` ở gốc): 4ZTAA3.2-G31 3,5 (yunding n2007); YC4FA40Z-D20 2,2 (mingbang n123); YC4FA75L-D20 2,5 (mingbang n123); HP9D310D2 2,88; WD12D255E10 9,73; YC6K550L-D30 16,35 (taihai n109).

Chi tiết từng dòng (kèm dòng nguồn) trong hai TSV.
