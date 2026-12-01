# Đo gộp lượt 15: PR nháp #1295 (dropspec-cyl), 10 ngoại lệ `dropspec cyl`

Phiên ĐO, 01/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo, tiêu chí, khuôn báo cáo như lượt 13 / 14. TSV top 30: `do-gop-luot-15-pr.tsv` (55 dòng đổi); TSV `all`: `do-gop-luot-15-all.tsv` (17.193 dòng đổi).

## Kết luận

**KHÔNG MERGE ĐƯỢC theo tiêu chí đã giao** ("lượt không đòi xi lanh phải 0 dòng đổi"): 35 lượt KHÔNG đòi xi lanh có đúng 1 dòng genlitec V1505-E2BG-CHN đổi điểm 8 (+ 244 dòng đổi hạng theo). Cơ chế đã tìm ra và giải thích được (0 chưa giải thích): bỏ số xi lanh duy nhất của khoá V1505E2BGCHN làm động cơ mất 1 loại thông số, mà `candidates` cộng 8 điểm mỗi loại thông số của động cơ (`config-bot.mjs` dòng 2243). Mọi chỗ còn lại ĐÚNG chiều. Quyết định gỡ / giữ ngoại lệ genlitec là của Khoa (mục "Câu cần Khoa").

| | Kết quả |
|---|---|
| Gốc | `origin/main` **155604fa** lúc bắt đầu |
| Cây đo | `dropspec-cyl` đầu **bce2b597** (đúng đầu đã khoá); đã chứa main 155604fa nên đo thẳng đầu nhánh, không gộp. Cờ `GENBID_STD_ENGINE` không đặt |
| Khoá đổi lá phiếu xi lanh | **8 khoá / 10 phiếu** đúng như kỳ vọng (so `modelFacts` hai cây trên MỌI khoá: chỉ 10 fact `cyl` mất, 0 fact khác đổi) |
| Top 30 | **55 dòng đổi, 6 lượt** (đều lượt có đòi xi lanh): 8 ra, 9 vào, 38 đổi hạng, 0 đổi điểm; 9 dòng trực tiếp + 46 hệ quả |
| `all` | **17.193 dòng đổi, 95 lượt**: 70 ra, 33 vào, 50 đổi điểm, 17.040 đổi hạng |
| Chưa giải thích | **0** (top 30 và `all`) |
| `dropped` | đổi ở **43 lượt**; ở cả 43 lượt Δ`dropped` = (dòng ra) − (dòng vào) khớp tuyệt đối; `rowflag` 0 lượt đổi |
| Lượt lỗi | 0 / 0 (996 lượt, 877 gói, 436 NCC) |
| Chiều đổi sai so với số xi lanh thật | **0 ra sai**; 2 dòng "vào" mà máy thật không đạt: genlitec V1505 ở 2 lượt đòi đúng 2 (IB2300108940#0, IB2400040566#0), do khoá hết số xi lanh nên không còn gì để loại ("thà thiếu": giữ) |

### Tách theo lượt có / không đòi xi lanh

| Nhóm lượt | Lượt có dòng đổi | Dòng đổi (`all`) | Top 30 |
|---|---:|---|---:|
| ĐÒI xi lanh (`minCyl` / `cylExact`; 447 lượt) | **60** | 16.914: 70 ra, 33 vào, 15 đổi điểm, 16.796 đổi hạng | 55 dòng, 6 lượt |
| KHÔNG đòi xi lanh (549 lượt) | **35** (**KHÔNG ĐẠT**) | 279: **35 đổi điểm −8** (genlitec V1505E2BGCHN, mỗi lượt đúng 1 dòng) + 244 đổi hạng (hệ quả) | 0 |

35 lượt vi phạm: xem cột phân loại `NGOAI-KY-VONG` trong TSV `all`. Điểm trước → sau (đều −8): 66→58 15 lượt, 86→78 8, 96→88 5, 91→83 4, 70→62 / 73→65 / 71→63 mỗi loại 1. Không dòng nào ra / vào top 30 vì chuyện này (top 30 không có lượt không đòi).

### Bảng theo khoá (dòng trong `all`, theo yêu cầu xi lanh của lượt; số xi lanh thật theo nguồn)

| Khoá | Xi lanh thật | Phiếu trước → sau | Yêu cầu | Đổi | Đúng chiều? |
|---|---:|---|---|---|---|
| BF8M1015CPLAG1A (depco n2358) | 8 | {6:1, 8:10} → {8:10} | đúng 6 | 5 ra | ĐÚNG (8 ≠ 6) |
| CA6DF2D16D (depco n2302) | 6 | {4:1, 6:1} → {6:1} | đúng 4 | 10 ra (9 NCC) | ĐÚNG (6 ≠ 4) |
|  |  |  | đúng 6 | 3 vào, 28 hạng | ĐÚNG (6 = 6) |
|  |  |  | ≥ 6 | 11 hạng | — |
| WP6D152E310 (yunding n2008) | 6 | {6:2, 9:1} → {6:2} | đúng 6 | 10 vào, 7 hạng | ĐÚNG (6 = 6) |
|  |  |  | ≥ 6 | 1 hạng | — |
| WP4D100E200 (victory n114 ×3) | 4 | {4:12, 4L:2, 6:1} → {4:12, 4L:2} | đúng 4 | 7 vào, 53 hạng | ĐÚNG (4 = 4) |
| WP4D100E201 (victory n114) | 4 | {4:1, 6:1} → {4:1} | đúng 4 | 3 vào, 4 hạng | ĐÚNG |
|  |  |  | đúng 6 | 15 ra | ĐÚNG (4 ≠ 6) |
|  |  |  | ≥ 6 | 6 ra | ĐÚNG (4 < 6) |
| WP4D118E200 (victory n114) | 4 | {4L:1, 6:1} → {4L:1} | đúng 4 | 3 vào, 1 hạng | ĐÚNG |
|  |  |  | đúng 6 | 11 ra | ĐÚNG |
|  |  |  | ≥ 6 | 4 ra | ĐÚNG |
| WP4D118E201 (victory n114) | 4 | {4:1, 6:1} → {4:1} | đúng 4 | 1 vào, 2 hạng | ĐÚNG |
|  |  |  | đúng 6 | 15 ra | ĐÚNG |
|  |  |  | ≥ 6 | 4 ra | ĐÚNG |
| V1505E2BGCHN (genlitec n145) | 4 | {3:1} → {} (hết số) | ≥ 4 | 4 vào | ĐÚNG (4 ≥ 4) |
|  |  |  | đúng 2 | 2 vào | SAI: máy 4 ≠ 2, nhưng hết số nên giữ |
|  |  |  | ≥ 1, ≥ 2, ≥ 3, đúng 3 | 15 điểm −8 | điểm đổi vì mất loại thông số, không ra / vào |
|  |  |  | không đòi | **35 điểm −8** | **KHÔNG ĐẠT** (xem trên) |

(Nhân phiếu: một NCC một phiếu; "4L", "6 L" là cách viết của NCC khác, `tally` vẫn đếm là chữ riêng.)

### So với kỳ vọng của người soát

| Kỳ vọng | Đo được |
|---|---|
| đòi đúng 4: 6 dòng victory + genlitec hết bị loại | victory: **14 dòng vào** `all` (WP4D100E200 7, WP4D100E201 3, WP4D118E200 3, WP4D118E201 1; đếm theo dòng-lượt, 3 + 1 + 1 + 1 + 1 khoá). genlitec: **0 dòng** (không lượt đòi đúng 4 nào có dòng V1505 trong `all` của cả hai cây; không đo được) |
| đòi đúng 4: 10 dòng CA6DF2D16D (9 NCC) bị loại mới | **10 ra, đúng** (koten-power, minsun-motor… xem TSV) |
| đòi ≥ 6: 12 dòng WP4D100E201 / WP4D118E201 / WP4D118E200 bị loại mới | **14 ra** (6 + 4 + 4), lệch 2 so với 12 (người soát đếm dòng nguồn, đo đếm dòng-lượt) |
| đòi đúng 6: depco CA6DF2D, yunding WP6D152E310 giữ; depco n2358 bị loại | CA6DF2D16D **3 vào**, WP6D152E310 **10 vào**, BF8M1015CPLAG1A **5 ra**: đúng |
| đòi ≥ 8: 3 dòng WP6D152E310 bị loại mới | **0 dòng**: 2 lượt đòi ≥ 8 không có dòng WP6D152E310 nào trong `all` (cả hai cây); không đo được |
| đòi đúng 8: depco n2358 được giữ | **0 dòng**: 3 lượt đòi đúng 8 không có dòng BF8M1015CPLAG1A nào trong `all` (cả hai cây); không đo được |
| 8 khoá đổi lá phiếu | đúng 8 khoá |

## Số liệu

| Cây | Commit | Giây | RAM đỉnh |
|---|---|---:|---:|
| gốc `main` | 155604fa | 3.110 | 2.565 MB |
| nhánh PR | bce2b597 | 3.158 | 2.709 MB |

Bidhist: MỘT bản cho cả hai cây, tải 01/12/2026 13:14:08 UTC (1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; ngoài repo). Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc) và `--bidhist <tệp>` (cây PR); hai tiến trình cùng lúc. Bidhist mới hơn lượt 14 nên số tuyệt đối không so trực tiếp.

## Cách phân loại

Yêu cầu xi lanh của từng lượt lấy từ `hintsOf(...)` (`minCyl`, `cylExact`) đúng như bot (996 lượt: 549 không đòi, 447 đòi). Khoá bị đổi lá phiếu: so `modelFacts` hai cây, 10 fact `cyl` mất. Dòng đổi quy về: trực tiếp-nguồn (đúng NCC + động cơ của dòng bị bỏ), trực tiếp-cùng-khoá (NCC khác cùng động cơ, đổi theo lá phiếu), hệ quả (lượt có dòng trực tiếp đổi: hạng / chỗ trống đổi), còn lại chưa giải thích (0). Với dòng trực tiếp ra / vào, so với số xi lanh thật của máy (WP4D* = 4, WP6D* = 6, BF8M1015 = 8, CA6DF2D = 6, V1505 = 4). Script phân tích ở ngoài repo, không commit.

## Câu cần Khoa quyết

Ngoại lệ genlitec n145 V1505-E2BG-CHN (nhóm B) làm đổi điểm −8 cho 35 lượt không đòi xi lanh (V1505 chỉ có MỘT nguồn xi lanh nên bỏ ra là mất cả loại thông số). Lựa chọn: (a) giữ nguyên PR, chấp nhận −8 ở 35 lượt (dòng genlitec V1505 vẫn đúng và không ra / vào top 30); (b) **đề xuất**: gỡ riêng ngoại lệ genlitec khỏi PR (9 ngoại lệ nhóm A còn lại sạch: 0 lượt không đòi bị đổi), rồi đo lại. Không tự chọn thay.
