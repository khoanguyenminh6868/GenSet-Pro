# Cào lại 15 NCC — lấy bản cào mới, danh sách lệch (12/12/2026, Khoa: "không giữ trang cũ; chỗ lệch thì liệt kê")

**Kết luận:** 12 NCC lấy nội dung CÀO LẠI cho cả trang cũ lẫn trang mới (trang cùng URL giữ số n cũ). So MỌI bản ghi `fromSupplier`
cũ ↔ mới bằng script (7.287 bản ghi cũ của 15 NCC, theo URL + vai + tổ máy, không lấy mẫu): **web thật sự đổi số ở 4 NCC, rất ít**
(ettes 18 ô / 6 dòng bỏ, elitech 1, powerzoo 2, koten 1 trang). Phần lệch lớn là **bộ đọc đọc khác trên chữ trang không đổi** (koten bảng
gộp, camda mất Hz) và **3 NCC lượt mới không có dữ liệu dùng được** (powerpack, pingchang; camda ít dòng hơn): các chỗ đó GIỮ BẢN CŨ trong PR.
- +2.147 model (12 NCC; eastern-lion 0 vì mọi trang mới là bản /zh/). Theo quyết định của Khoa, PR nhận bản mới ở 4 trang có model / tổ máy cũ biến mất (elitech n162, powerzoo n169, koten n106, acepow n112).
- Ngoại lệ tường minh: 0 mất chỗ bám (so ghi chú "ngoại lệ theo dòng" cũ ↔ mới). `MODEL_MAKES_LIST`: 17 mục trỏ lại (dòng còn NGUYÊN VĂN:
  yongcai n102 lệch 4 dòng; 4105ZLD elitech n126 → n10614 trang máy của chính model). 0 mục đổi chữ.
- AOKE-H55 / ZCDL-H55 (WP4D66E200 ghi 6.23 L, 4 × 105 × 130 = 4,50 L): đã vào danh mục, `dropspec` riêng dung tích + test (#1503, #1504).
- PR nháp, CI xanh, không merge (SHA ở `trang-thai/cao-lai-15-ncc-2.md`): #1511 base · #1500 koten · #1504 zhengchi / elitech / ettes /
  eastern-lion · #1503 acepow / bobig / aoke · #1506 powerzoo / yongcai / genlitec / jiuan. Top 30 do-gop (1.001 lượt, cùng bidhist với main):
  đổi tập 2 / 349 / 732 / 708 (#1500 / #1504 / #1503 / #1506), lượt đổi không có dòng NCC của PR 0 / 36 / 4 / 53 (main 3684b314 ↔ nhánh cuối).
- Danh sách đầy đủ: `cao-lai-15-ncc-lech.tsv` (10.503 dòng; 9.494 là dòng / trang lọc bỏ của bản mới, cột `loai` bắt đầu "lọc:").

**Đã áp (Khoa 12–13/12/2026, điều phối 12/12/2026 sau soát `soat-cao-lai-15-ncc.md`) — không còn câu chờ trong chuỗi này:**
1. Nhận bản mới: koten n106, elitech n162 (D1105), powerzoo n169, acepow n112 (bỏ JE493ZDB-04 của khối Related); test `cao-lai-ban-moi-<ncc>`.
   elitech n162 làm mục kubota-japan D722 của `V_SECOND_ENGINE` hết NCC khác cùng mã → ca tường minh trong test `buoc-3-to-doc`.
2. koten n108 / n145 (trang trùng URL) bỏ hẳn, n107 lấy bản mới; 2 test `bo-doc-4-ncc` sang n107 (số y nguyên).
3. elitech giữ n1001 (/technical-data-center/, ở `datasheets/`), không đổi sang n203.
4. Hz theo dòng "Frequency" của bảng (act mới `setfreq`, từng ca): genlitec n433 / 465 / 481 / 493 / 504, acepow n250.
5. acepow n181 / n231: 6 bản ghi CA6 (6 xi lanh) bỏ dung tích, tỉ số nén, đường kính × hành trình chép từ cột 4DX23-65D (Khoa 13/12/2026;
   điều phối nêu 5 dòng, n231 APX-125 cùng cột n181 APX-125 nên có thêm mục). Tiêu hao 7 / ≤7 L/h và kích thước 2480x9300x1400 KHÔNG phải số
   của cột 4 xi lanh (4DX ghi 11 L/h, 1950x860x1330) nên giữ, liệt kê. 147 dòng hình học zhengchi / aoke: để nguyên.
6. Không làm ở đây: ettes EC-150N5, elitech EPS125IZA-3S (PR dữ liệu sau).
7. Giữ bản cũ: koten 18 trang, camda, powerpack, pingchang, 31 trang lượt mới không ra bảng (PR dữ liệu sau lấy bản mới).
8. 11 lượt top 30 soát chưa giải thích: xem mục "Top 30: 11 lượt" cuối tệp.
Nhánh thử `thu-cao/*` GIỮ.

## Bảng lệch gom nhóm
| Nhóm lệch | NCC | Số | Trong PR | Đề xuất |
|---|---|--:|---|---|
| Số đổi trên web | ettes n105 (CHP Cummins khí): mã động cơ 4BTA3.9-G → 4BT3.9-G, KTA19-G → K19N-G1/G2, KTA38-G → K38N-G5…; engPower 350 → 343, 570 → 560; 6 tổ máy bỏ (EC-180/280/450N5, N6) | 18 ô + 6 | bản mới | nhận |
| Số đổi trên web | elitech n162 EPS8KBA-3S: D722 → D1105 (model D722 biến mất) | 1 | bản mới | Khoa: nhận |
| Số đổi trên web | powerzoo n169 (Yanmar series): Y10P5 3TNV76 → 3TNV82A, Y13P5 bỏ (tổ máy biến mất) | 2 | bản mới | Khoa: nhận |
| Số đổi trên web | koten n106: KW50D5 → KW45D5 (bản mới đã có ở n109 cùng URL) | 4 | bản mới | Khoa: nhận |
| Bộ đọc đọc khác, chữ trang y nguyên | koten 18 trang (102–141, trừ n106 / n107): bảng tổ máy + động cơ + tiêu hao nay gộp một bảng → 32 tổ máy mất Hz, 42 bản ghi động cơ riêng gộp vào tổ máy (thêm tiêu hao / bồn) | 242 | giữ bản cũ | Khoa: giữ; sửa bộ đọc ở phiên khác |
| Bộ đọc đọc khác | camda (lượt `--force`, 838 dòng < 901): 210 bản ghi mất Hz 50 / 60, 1 mã động cơ 6LTAA8.9-G2 đọc thành 220SL | 212 | giữ bản cũ | Khoa: giữ; sửa bộ đọc ở phiên khác |
| Lọc khối Related products | acepow n112 APN-25 (JE493ZDB-04 là của máy khác; tổ máy nay không còn mã động cơ) | 1 | bản mới | Khoa: nhận |
| Lọc khối Related products | acepow n127 6BG1-ZL1: hãng YTO lấy từ dòng máy khác | 1 | bản mới | nhận |
| Trang lượt mới không ra bảng | bản ghi: powerzoo 14, koten 4, elitech 3 (trang: powerzoo 14, elitech 11, ettes 13 không ra bản ghi riêng) | 21 | giữ bản cũ | Khoa: giữ |
| Trang trùng URL (bản cũ thứ hai) | koten n108 / n145 bỏ hẳn; n109 / 118 / 125 trùng nguyên dòng tự gộp | – | bỏ | điều phối: bỏ |
| Lượt mới không có dữ liệu | powerpack 126 (trang máy đọc ở /products/…, không lưu: hồ sơ dựng bằng bộ đọc bảng dọc) · pingchang 328 (69 trang đọc được, 0 bảng, 0 mã lỗi) | 454 | giữ bản cũ | Khoa: giữ |
| Bản ghi trùng | yongcai n134 = n132 (YCM8YD) | 2 | bản mới | nhận |
| Lọc bản mới | bỏ dòng sau đề mục Related / Other products (elitech 8.994, yongcai 109, acepow 88), ô "HÃNG 50HZ" bobig 248, trang /zh/ eastern-lion 51, elitech /solutions/ 2, yongcai xe nâng 1, acepow máy khí 1 | 9.494 | bỏ | như phiên trước |


## Chi tiết

### Cách làm (script ở scratchpad phiên, không commit)
- Nguồn: nhánh `thu-cao/15ncc-g1..g4` (4 lượt Actions sáng 12/12) + `thu-cao/15ncc-camda` (run 48978289200, `--force` cho camda; 105 trang
  đọc, 838 dòng, 1 × 404 không phải trang cũ). Không cào lại NCC nào khác; 0 × 401 / 403 / 429 / CAPTCHA.
- `build.mjs`: trang cùng `urlKey` với trang ở main giữ số n cũ (nội dung + tệp mới), trang mới số sau số lớn nhất; trang số cũ xếp trước
  trong `specs/` (bảng trùng nguyên dòng vẫn thuộc trang cũ); trang mà `merge-specs` của lượt cào đã xoá tệp: dùng tệp cũ khi mọi dòng mới
  có nguyên văn trong tệp cũ, không thì bỏ (bảng có ở trang khác); trang cũ lượt mới không có → giữ bản cũ; rồi `merge-specs <id>`,
  bỏ câu trích cũ không còn trong tệp mới.
- `compare.mjs`: ghép bản ghi cũ ↔ mới theo URL + vai + tổ máy (không tổ máy thì model); so model, công suất, Hz, đầu phát lắp kèm, hãng,
  mọi thông số. "Bộ đọc đọc khác" = mọi dòng chứng cứ của bản ghi cũ còn nguyên văn trong tệp mới; còn lại "số đổi trên web".
- Ghi chú ngoại lệ: so `notes` của `fromSupplier` (lý do "ngoại lệ theo dòng" …) cũ ↔ mới cho 12 NCC: 0 mất, 3 thêm (AOKE / ZCDL).

### Theo NCC (bản ghi cũ → mới trong PR; model)
| NCC | PR | bản ghi | model | lệch so với main |
|---|---|--:|--:|---|
| koten-power | #1500 | 566 → 644 | 333 → 348 | 0 (19 + 5 trang giữ bản cũ) |
| powerpack | #1500 | 126 | 126 | giữ cũ (lượt mới không lưu trang máy) |
| zhengchi-power | #1504 | 617 → 951 | 491 → 662 | 0; + ZCDL-H55 |
| elitech-power | #1504 | 492 → 1.489 | 271 → 683 | 0 (n162 giữ cũ) |
| ettes-power | #1504 | 463 → 675 | 251 → 304 | 8 đổi + 6 bỏ (n105, web đổi) |
| eastern-lion-fuan | #1504 | 2.176 | 475 | 0 (trang cũ đọc lại y nguyên; 51 trang /zh/ bỏ) |
| pingchang-yangzhou | #1504 | 328 | 229 | giữ cũ (0 bảng) |
| acepow-fuan | #1503 | 918 → 1.462 | 270 → 413 | 1 (n127 hãng YTO của máy khác bỏ; n112 giữ cũ) |
| bobig-power | #1503 | 429 → 1.571 | 244 → 462 | 0 |
| aoke-yangzhou | #1503 | 175 → 495 | 148 → 301 | 0; + AOKE-H55 |
| camda-generator | #1503 | 482 | 219 | giữ cũ (bản mới 606 bản ghi, 212 lệch bộ đọc) |
| powerzoo | #1506 | 104 → 1.130 | 77 → 659 | 0 (n169 giữ cũ) |
| yongcai-elecmama | #1506 | 212 → 844 | 133 → 287 | 2 bản ghi trùng gộp |
| genlitec | #1506 | 142 → 877 | 84 → 326 | 0 |
| jiuan-power | #1506 | 57 → 71 | 41 → 45 | 0 |

### Kiểm từng PR (nhánh cuối, đã gộp origin/main 58c24056)
- verify 0 lỗi, `node --test suppliers/*.test.mjs` 0 fail (2.852 / 2.855 / 2.859 / 2.854), `spec-diff --gate` đạt (đảo vai 0 → 0), `tab-to-may-so` 0 lệch, CI xanh.
- `quality --check` xấu đi chỉ do ô nguồn (bồn ghi giờ chạy, ô không ghi đơn vị): #1500 (PR dữ liệu, CI chỉ cảnh báo) không ghi baseline;
  #1503 / #1504 / #1506 sửa `catalog.js` nên CI chặn → `--write-baseline` (commit riêng). Merge lần lượt thì PR sau gộp main rồi sinh lại baseline.
- `spec-value-check` (chỉ báo) sai 59 ở main → #1500 59, #1504 132, #1503 133, #1506 67: gần hết là `engine.displacement` "hình học" ở
  dòng nguồn tự mâu thuẫn của trang MỚI (dung tích ≠ xi lanh × đường kính × hành trình), không ghi số thay.
- Top 30: đo trên code main 3684b314 (sau #1511, #1524); main sau đó (đến 58c24056) không đổi `catalog.js` / `config-bot.mjs` / `cn/`.

### Top 30: 11 lượt soát chưa giải thích (đo lại: bidhist 13:29:33Z, code main 3684b314 / nhánh PR cuối; `candidates` chạy riêng từng lượt)
| Lượt | PR | Dòng đổi | Nguyên nhân |
|---|---|---|---|
| IB2400208175#0 | #1504 | cgm-italia 12M26G2D0/S (1000B) VÀO, 75 điểm | elitech dòng mới `\| EPS1100WC-3S \| Baudouin 12M26 \| …` tạo khoá động cơ "12M26" (tên họ). Fact tờ họ Baudouin (n119 "12M26 - Baudouin PowerKit", n1005 "Cylinders: 12") nay gắn vào khoá "12M26" thay vì 12M26G2D0/S → dòng cgm không còn số xi lanh nên không bị loại "12 xi lanh, HSMT ghi 8". Ở main: DROP ["cyl"]. **Đề xuất**: ô "Baudouin 12M26" là tên họ, không phải mã động cơ: bỏ bản ghi đó (PR dữ liệu sau / Khoa quyết). |
| IB2300080302#0, IB2400446772#0, IB2500249901#0, IB2500400828#0 | #1504 | không đổi tập ở lần đo này | soát đo trên main 3bcb7a25 (bidhist 1.630 doc, 943 gói); soát ghi cgm 12M26G2D0/S −24 điểm ở 5 lượt; lần đo này 4 lượt giống hệt main (khác bidhist / code), nên nguyên nhân ở 4 lượt này CHƯA đo trực tiếp — rất có thể cùng cơ chế khoá "12M26" ở dòng trên (fact xi lanh / dung tích của tờ họ Baudouin đổi chủ), chưa kiểm. |
| IB2200004914#0 | #1503 | cat-tianjin C7.1 RA (122 → loại) | aoke dòng mới `\| DE150E0 \| … \| C7.1 \| L6 \| 105×135 \| 6 \|` (và DE165E0) cho bản chuẩn C7.1 dung tích 6 L → dòng cat-tianjin bị loại "6 L > 5.89 L HSMT cho phép". Ô "6" của aoke tự mâu thuẫn hình học (6 × 105 × 135 = 7,01 L; cùng bảng DE200E0 ghi 7) — thuộc 147 dòng hình học để nguyên. |
| IB2500553750#0 | #1503 | cat-tianjin C7.1 RA; rise-power NT855GA VÀO (điểm 216 không đổi, lên vì chỗ trống) | như trên: "dung tích 6 L < 9.726 L HSMT yêu cầu (bản chuẩn)". |
| IB2300204696#0 | #1503 | taihai-taizhou 6135AD3 RA (95 → loại) | aoke dòng mới `\| AOKE-S110 \| … \| 6135AD-3 \| 6 \| 105 x 124 \| 4 \|` (khoá 6135AD3) cho bản chuẩn dung tích 4 L → "4 L < 7.7 L HSMT yêu cầu". Dòng aoke tự mâu thuẫn (6 × 105 × 124 = 6,44 L, ghi 4) — liệt kê, chờ Khoa. |
| IB2400317224#0, IB2500460613#0 | #1503 | caterpillar C1.1 RA (69 / 75 → loại) | aoke dòng mới `\| DE9.5E3 \| … \| C1.1 \| L3 \| 77×81 \| 1.1 \|` cho bản chuẩn C1.1 dung tích 1.1 L (đúng hình học) → "1.1 L < 1.6 / 1.8 L HSMT yêu cầu": loại ĐÚNG (trước đó khoá chưa có số dung tích nên không xét). |
| IB2400111485#0 | #1506 | uleengen YC6MK330C RA (405 → loại); uleengen BF6M1015CLA VÀO (345, chỗ trống) | yongcai dòng mới `… \| YC6MK330C \| 240-264kw \| 6 \| 10.338 \|` cho bản chuẩn 6 xi lanh → "6 xi lanh < 12 HSMT yêu cầu": loại ĐÚNG (YC6MK330C 6 xi lanh). |
