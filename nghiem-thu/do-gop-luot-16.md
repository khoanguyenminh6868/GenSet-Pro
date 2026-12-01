# Đo gộp lượt 16: #1297 (tach-khoa-caterpillar), khoá Caterpillar C1.1 / C1.5 / C4.4 / C7.1 giữ dấu chấm

Phiên ĐO, 01/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo, tiêu chí, khuôn báo cáo như lượt 13 / 14. TSV top 30: `do-gop-luot-16-pr.tsv` (419 dòng đổi); TSV `all`: `do-gop-luot-16-all.tsv` (8.659 dòng đổi). Cờ `GENBID_STD_ENGINE` không đặt.

## Kết luận

**MERGE ĐƯỢC (về số đo)**, 0 chưa giải thích, 0 lượt lỗi. Sau ghép theo khoá bỏ dấu chấm: **0 điểm đổi, 0 dòng mới vào `all`**. Đổi duy nhất ngoài thứ tự hoà điểm là **18 dòng RA `all`, cả 18 là ba dòng rise-power n108 mà brief nêu** (C1.5 14, C15 LC6115F 3, C15 LC6114D 1), mỗi dòng bị loại bởi luật dung tích / xi lanh đúng với thông số thật của máy.

| | Kết quả |
|---|---|
| Gốc | `origin/main` **155604fa** lúc bắt đầu. Main nay là ada98bd4 (+#1299, +#1301): chỉ đổi đường cờ `GENBID_STD_ENGINE` / luồng `prep` của bot, bộ nhớ, test; không đụng `candidates` / `modelFacts` / `web/catalog.js` / `cn/` (đã xem diff), **KHÔNG đo lại**. `git merge-tree` main ada98bd4 + đầu PR: sạch, không xung đột |
| Cây đo | `tach-khoa-caterpillar` đầu **416dd3b1** (đúng đầu đã khoá); đã chứa main 155604fa nên đo thẳng đầu nhánh |
| Top 30, thô (không ghép) | 191 ra, 191 vào, 178 lượt khác nhau, phần lớn là đổi tên khoá |
| Top 30, SAU GHÉP | **50 lượt, 419 dòng đổi**: 17 ra, 17 vào, 385 đổi hạng; **0 đổi điểm** |
| `all`, thô | 574 ra, 556 vào, 366 lượt khác nhau |
| `all`, SAU GHÉP | **268 lượt, 8.659 dòng đổi**: **18 ra, 0 vào, 0 đổi điểm**, 8.641 đổi hạng |
| Ghép dòng | khoá bỏ mọi dấu chấm + (lần xuất hiện thứ n của khoá trong lượt); khoá đã gồm NCC, động cơ, đầu phát, chữ dòng. Ghép được **845.969 / 845.987** dòng `all` và **28.428 / 28.445** dòng top; trong đó **730 cặp đổi tên** (all 556, top 174): CATC4.4 192 + C4.4 50, CATC1.1 101 + C1.1 48, CATC7.1 126 + C7.1 64, CATC1.5 149 (từ CATC15). 0 cặp đổi tên ngoài 7 khoá Caterpillar. Dòng không ghép: đúng 18 (cùng 18 dòng ra), 0 dòng PR không có ở gốc |
| Đổi thứ tự hoà điểm | 250 lượt chỉ đổi thứ tự (4.455 dòng `all` đổi hạng, điểm không đổi; mọi dòng này có điểm bằng điểm một dòng Caterpillar trong lượt, 0 ngoại lệ); 4.186 dòng `all` chỉ dịch hạng vì dòng ra phía trên. Top: 33 lượt chỉ đổi thứ tự (cùng kiểm), 1 lượt đổi ở biên hạng 30 do hoà (IB2400110579#0) |
| Chưa giải thích | **0** (top và `all`; dòng top "vào" 16 dòng = hạng kế tiếp lấp chỗ dòng Caterpillar ra, đều đã ở `all` gốc cùng điểm) |
| `dropped` | +1 ở đúng 18 lượt (tổng +18, đúng bằng 18 dòng ra `all`), 0 lượt giảm; `rowflag` 0 lượt đổi |
| Lượt lỗi | 0 / 0 (996 lượt, 877 gói, 436 NCC) |
| `modelFacts` | 4.148 khoá gốc / 4.149 PR; chỉ 4 nhóm khoá khác: 3 khoá đổi tên (giá trị y hệt) + CATC15 tách đôi (xem dưới); mọi khoá khác y hệt từng giá trị |

## Ba dòng rise-power n108 (câu hỏi chính của brief)

| Dòng | Thông số thật theo nguồn | Trước (khoá chung CATC15) | Sau |
|---|---|---|---|
| "CAT C1.5" `DE13.5E3` LC1114D | 3 xi lanh, 1,5 L, dầu 6 L, 12,5–13,5 kVA | trộn với C15: cyl 3 + 6, disp 1,5 + 15,2, dầu 6 + 60 (cùng nguồn n108, hai giá trị) | khoá `CATC1.5`: cyl 3, disp 1,5, dầu 6 |
| "CAT C15" `C15` LC6114D | 6 xi lanh, 15,2 L, dầu 60 L, 455–500 kVA | như trên | khoá `CATC15`: cyl 6, disp 15,2, dầu 60 |
| "CAT C15" `C15` LC6115F | 6 xi lanh, 15,2 L, dầu 60 L, 500–550 kVA | như trên | như trên |

Thông số hiển thị đổi ở mức `modelFacts` (bảng trên); giao diện web không đo. Điểm: **0 dòng đổi điểm ở mọi lượt** (các dòng còn trong `all`: C1.5 77 lượt, LC6114D 30, LC6115F 33, điểm trước = sau). Trạng thái loại (`ruled`): đổi ở **18 lượt**, mỗi lượt đúng một dòng từ "còn trong `all`" sang "bị loại". Lý do chạy lại `candidates` ở cây PR cho đúng 18 lượt (không phải suy diễn):

| Lượt | Cỡ | Dòng | Hạng / điểm gốc | Luật loại ở PR |
|---|---|---|---|---|
| IB2200020589#0 | 12,5 kVA | C1.5 | 1 / 229 | dung tích 1,5 L < 2,5 L; 3 xi lanh < 4 |
| IB2200043097#0 | 12 | C1.5 | 16 / 225 | 1,5 L < 1,7 L; 3 < 4 xi lanh |
| IB2300048778#0 | 10 | C1.5 | 16 / 204 | 3 < 4 xi lanh |
| IB2300213223#0 | 10 | C1.5 | 16 / 204 | 3 < 4 xi lanh |
| IB2300254910#0 | 12,5 | C1.5 | 10 / 229 | 1,5 L < 2,27 L |
| IB2300255495#0 | 10,5 | C1.5 | 1 / 210 | 1,5 L < 2,156 L; 3 < 4 xi lanh |
| IB2400180911#0 | 12 | C1.5 | 19 / 225 | 1,5 L < 1,7 L; 3 < 4 xi lanh |
| IB2400182235#0 | 12,5 | C1.5 | 5 / 229 | 1,5 L < 2,3 L; 3 < 4 xi lanh |
| IB2400291063#0 | 12 | C1.5 | 17 / 225 | 1,5 L < 1,8 L |
| IB2400339967#0 | 10 | C1.5 | 1 / 204 | 1,5 L < 2,2 L; 3 < 4 xi lanh |
| IB2400513782#0 | 12,5 | C1.5 | 5 / 229 | 1,5 L < 1,8 L |
| IB2500118115#0 | 10 | C1.5 | 2 / 204 | 1,5 L < 2 L; 3 < 4 xi lanh |
| IB2500336823#0 | 12 | C1.5 | 17 / 225 | 1,5 L < 1,8 L |
| IB2500337925#0 | 12,5 | C1.5 | 22 / 229 | 3 < 4 xi lanh |
| IB2300288169#0 | 400 kVA | C15 LC6114D | 154 / 215 | dung tích tối đa: 15,2 L > 12,7 L |
| IB2200032133#0 | 500 kVA | C15 LC6115F | 37 / 229 | 15,2 L > 12,5 L |
| IB2400236068#0 | 500 kVA | C15 LC6115F | 37 / 229 | 15,2 L > 12,5 L |
| IB2300364915#0 | 500 kVA | C15 LC6115F | 121 / 229 | 15,2 L > 14,6 L |

(Trong 3 lượt 500 kVA, dòng LC6114D 455–500 kVA đã bị loại ở CẢ HAI cây vì công suất / dải; PR chỉ thêm lý do dung tích.)

**Chiều đổi đúng với máy thật: ĐÚNG 18 / 18.** C1.5 thật 1,5 L / 3 xi lanh nên không đạt HSMT đòi ≥ 1,7–2,5 L hoặc ≥ 4 xi lanh; C15 thật 15,2 L nên vượt trần dung tích 12,5–14,6 L. Trước đây khoá chung cho hai thông số xung đột trong cùng nguồn n108 nên các luật dung tích / xi lanh không loại được (suy từ `modelFacts`; không đọc lại hàm chọn giá trị). Ngoại lệ không bị loại: IB2400110579#0 (xem dưới), dòng C1.5 vẫn đủ điều kiện ở gói đó (không đòi dung tích / xi lanh), chỉ đổi hạng do hoà.

## Top 30

- **50 lượt đổi**, 0 đổi điểm:
  - **16 lượt**: 1 dòng Caterpillar ra (14 C1.5 + 2 C15 LC6115F: IB2200032133#0, IB2400236068#0) và đúng 1 dòng vào là hạng kế tiếp (đều ở hạng 29–30, trừ IB2500118115#0 vào hạng 5: dòng jet-power K2105D điểm 191 vốn bị hạn mức `choose` giữ ngoài top, nay lọt vì rise-power nhả chỗ). 16 / 16 dòng "vào" đã có trong `all` gốc, cùng điểm. Lượt: IB2200020589#0, IB2200032133#0, IB2200043097#0, IB2300048778#0, IB2300213223#0, IB2300254910#0, IB2300255495#0, IB2400180911#0, IB2400182235#0, IB2400236068#0, IB2400291063#0, IB2400339967#0, IB2400513782#0, IB2500118115#0, IB2500336823#0, IB2500337925#0.
  - **1 lượt hoà ở biên**: IB2400110579#0. Hạng 30 điểm 229: gốc có elitech-power WP23D25E200; PR thay bằng rise-power CATC1.5 (DE13.5E3), cũng 229. Cả hai đã ở `all` gốc cùng điểm (hạng 68 và 69); `all` đổi chỗ hai dòng: gốc elitech hạng 68, C1.5 hạng 69; PR C1.5 hạng 67, elitech hạng 69 (các dòng giữa dịch theo): hoà điểm, thứ tự hoà đổi vì khoá dòng C1.5 đổi tên.
  - **33 lượt chỉ đổi thứ tự** trong top (cùng tập dòng, dãy điểm giống hệt, dòng đổi chỗ đều có điểm bằng một dòng Caterpillar trong lượt).
- 5 dòng top có điểm khác điểm cùng khoá trong `all` (victory-generator LA188FG, 3 lượt+): có ở CẢ HAI cây y hệt, do khoá chữ dòng trùng nhau; không liên quan PR.

## Lệch so với kỳ vọng (không phải chưa giải thích)

1. Kỳ vọng nền "không dòng nào thật sự vào / ra `all`" **không đúng cho 18 dòng**, nhưng đây chính là hệ quả brief đã dặn kiểm ở ba dòng rise-power n108; 0 dòng nào ngoài ba dòng đó.
2. Thứ tự hoà điểm: mới kiểm được "điểm không đổi và điểm của dòng đổi chỗ trùng điểm một dòng Caterpillar"; chưa tái dựng hàm băm hoà điểm trong `candidates`.
3. Số lượt dòng C1.5 còn trong `all`: 77 / 91; LC6114D 30 / 31; LC6115F 33 / 36.

## Số liệu

| Cây | Commit | Giây | RAM đỉnh |
|---|---|---:|---:|
| gốc `main` | 155604fa | 3.677 | 3.115 MB |
| PR #1297 | 416dd3b1 | 3.657 | 2.640 MB |

Bidhist: MỘT bản cho cả hai cây, tải 01/12/2026 13:19:26 UTC (1.623 doc, 877 gói máy phát, 996 lượt, 436 NCC; ngoài repo). Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist <tệp>` (gốc) và `--bidhist <tệp>` (cây PR); hai tiến trình cùng lúc (chạy chậm hơn lượt 14 do 4 lõi dùng chung). Script phân tích (ghép, phân loại, chạy lại 18 lượt bằng `candidates`) ở ngoài repo, không commit.

## Cách phân loại

Mỗi lượt: dòng top / `all` của hai cây ghép theo khoá bỏ dấu chấm (kể cả lần xuất hiện thứ n của khoá). Cùng khoá: so điểm (đổi = 0), rồi hạng. Hạng đổi mà điểm không đổi: "dịch chuyển" nếu hạng sau = hạng trước trừ số dòng ra phía trên, còn lại "hoà điểm" (và kiểm điểm trùng một dòng Caterpillar trong lượt). Dòng chỉ có ở gốc: phải thuộc 7 khoá Caterpillar, rồi chạy lại `candidates` ở cây PR để lấy `ruled` + câu lý do. Dòng chỉ có ở PR: phải có trong `all` gốc cùng điểm. Kiểm riêng: mọi dòng `all` PR có ở `all` gốc cùng điểm (845.969 / 845.969), mọi dòng top PR có trong `all` gốc (28.445 / 28.445).
