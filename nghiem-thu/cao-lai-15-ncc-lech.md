# Cào lại 15 NCC — lấy bản cào mới, danh sách lệch (12/12/2026, Khoa: "không giữ trang cũ; chỗ lệch thì liệt kê")

**Kết luận:** 12 NCC lấy nội dung CÀO LẠI cho cả trang cũ lẫn trang mới (trang cùng URL giữ số n cũ). So MỌI bản ghi `fromSupplier`
cũ ↔ mới bằng script (7.287 bản ghi cũ của 15 NCC, theo URL + vai + tổ máy, không lấy mẫu): **web thật sự đổi số ở 4 NCC, rất ít**
(ettes 18 ô / 6 dòng bỏ, elitech 1, powerzoo 2, koten 1 trang). Phần lệch lớn là **bộ đọc đọc khác trên chữ trang không đổi** (koten bảng
gộp, camda mất Hz) và **3 NCC lượt mới không có dữ liệu dùng được** (powerpack, pingchang; camda ít dòng hơn): các chỗ đó GIỮ BẢN CŨ trong PR.
- +2.147 model (12 NCC; eastern-lion 0 vì mọi trang mới là bản /zh/). 0 model / tổ máy biến mất trong PR (3 trang có model biến mất: giữ bản cũ).
- Ngoại lệ tường minh: 0 mất chỗ bám (so ghi chú "ngoại lệ theo dòng" cũ ↔ mới). `MODEL_MAKES_LIST`: 17 mục trỏ lại (dòng còn NGUYÊN VĂN:
  yongcai n102 lệch 4 dòng; 4105ZLD elitech n126 → n10614 trang máy của chính model). 0 mục đổi chữ.
- AOKE-H55 / ZCDL-H55 (WP4D66E200 ghi 6.23 L, 4 × 105 × 130 = 4,50 L): đã vào danh mục, `dropspec` riêng dung tích + test (#1503, #1504).
- PR nháp, CI xanh, không merge (SHA ở `trang-thai/cao-lai-15-ncc-2.md`): #1511 base · #1500 koten · #1504 zhengchi / elitech / ettes /
  eastern-lion · #1503 acepow / bobig / aoke · #1506 powerzoo / yongcai / genlitec / jiuan. Top 30 do-gop (1.001 lượt, cùng bidhist với main):
  đổi tập 8 / 334 / 733 / 709 (#1500 / #1504 / #1503 / #1506), lượt đổi không có dòng NCC của PR 0 / 22 / 4 / 53.
- Danh sách đầy đủ: `cao-lai-15-ncc-lech.tsv` (10.475 dòng; 9.494 là dòng / trang lọc bỏ của bản mới, cột `loai` bắt đầu "lọc:").

**Câu cần Khoa quyết (kèm đề xuất):**
1. 8 chỗ "web đổi" đang giữ bản cũ vì đụng luật "model biến mất thì giữ": elitech D722 → D1105, powerzoo Y10P5 / Y13P5, koten n106
   KW50D5. Đề xuất: **nhận bản mới** (web nay ghi khác; bản cũ là số cũ của chính trang đó).
2. koten 19 trang + camda: chữ trang không đổi mà bộ đọc ra khác (mất Hz). Đề xuất: **giữ bản cũ**, mở việc sửa bộ đọc (bảng gộp tổ máy +
   động cơ của koten; dòng phân đoạn Hz của camda), xong thì lấy bản mới.
3. powerpack / pingchang (lượt mới không có dữ liệu dùng được) và 31 trang "đọc được, không ra bảng": đề xuất **giữ bản cũ**, việc riêng soát
   (powerpack: chạy bộ đọc bảng dọc trên chữ trang /products/…; pingchang: thử lượt Chromium).
4. acepow n112 APN-25: bản cũ ghi động cơ JE493ZDB-04 lấy từ khối "Related products" (máy khác). Đề xuất: **bỏ bản cũ**.

## Bảng lệch gom nhóm
| Nhóm lệch | NCC | Số | Trong PR | Đề xuất |
|---|---|--:|---|---|
| Số đổi trên web | ettes n105 (CHP Cummins khí): mã động cơ 4BTA3.9-G → 4BT3.9-G, KTA19-G → K19N-G1/G2, KTA38-G → K38N-G5…; engPower 350 → 343, 570 → 560; 6 tổ máy bỏ (EC-180/280/450N5, N6) | 18 ô + 6 | bản mới | nhận |
| Số đổi trên web | elitech n162 EPS8KBA-3S: D722 → D1105 (model D722 biến mất) | 1 | giữ bản cũ | nhận bản mới |
| Số đổi trên web | powerzoo n169 (Yanmar series): Y10P5 3TNV76 → 3TNV82A, Y13P5 bỏ (tổ máy biến mất) | 2 | giữ bản cũ | nhận bản mới |
| Số đổi trên web | koten n106: KW50D5 → KW45D5 (bản mới đã có ở n109 cùng URL) | 2 | giữ bản cũ | bỏ n106 cũ |
| Bộ đọc đọc khác, chữ trang y nguyên | koten 19 trang (102–141): bảng tổ máy + động cơ + tiêu hao nay gộp một bảng → 32 tổ máy mất Hz, 42 bản ghi động cơ riêng gộp vào tổ máy (thêm tiêu hao / bồn) | 242 | giữ bản cũ | sửa bộ đọc bảng gộp (việc riêng) rồi lấy bản mới |
| Bộ đọc đọc khác | camda (lượt `--force`, 838 dòng < 901): 210 bản ghi mất Hz 50 / 60, 1 mã động cơ 6LTAA8.9-G2 đọc thành 220SL | 212 | giữ bản cũ | sửa bộ đọc Hz dòng phân đoạn rồi cào lại |
| Lọc khối Related products | acepow n112 APN-25 (JE493ZDB-04 là của máy khác; tổ máy nay không còn mã động cơ) | 1 | giữ bản cũ | bỏ bản cũ |
| Lọc khối Related products | acepow n127 6BG1-ZL1: hãng YTO lấy từ dòng máy khác | 1 | bản mới | nhận |
| Trang lượt mới không ra bảng | bản ghi: powerzoo 14, koten 6, elitech 3 (trang: powerzoo 14, elitech 11, ettes 13 không ra bản ghi riêng) | 23 | giữ bản cũ | soát trang (lượt render) |
| Trang trùng URL (bản cũ thứ hai) | koten n108 / 109 / 118 / 125 / 145 | 4 | giữ bản cũ | bỏ khi duyệt (trùng nguyên dòng tự gộp) |
| Lượt mới không có dữ liệu | powerpack 126 (trang máy đọc ở /products/…, không lưu: hồ sơ dựng bằng bộ đọc bảng dọc) · pingchang 328 (69 trang đọc được, 0 bảng, 0 mã lỗi) | 454 | giữ bản cũ | việc riêng |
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

### Kiểm từng PR (sau khi gộp origin/main daf090a0)
- verify 0 lỗi, `node --test suppliers/*.test.mjs` 0 fail, `spec-diff --gate` đạt (đảo vai 0 → 0), `tab-to-may-so` 0 lệch, CI xanh.
- `quality --check` xấu đi chỉ do ô nguồn (bồn ghi giờ chạy, ô không ghi đơn vị): #1500 (PR dữ liệu, CI chỉ cảnh báo) không ghi baseline;
  #1503 / #1504 / #1506 sửa `catalog.js` nên CI chặn → `--write-baseline` (commit riêng). Merge lần lượt thì PR sau gộp main rồi sinh lại baseline.
- `spec-value-check` (chỉ báo) sai 59 ở main → #1500 59, #1504 132, #1503 133, #1506 67: gần hết là `engine.displacement` "hình học" ở
  dòng nguồn tự mâu thuẫn của trang MỚI (dung tích ≠ xi lanh × đường kính × hành trình), không ghi số thay.
- Top 30: đo trên code eea06049 (trước #1501, PR đó không đổi `cn/` nhưng có sửa `config-bot.mjs`): số top 30 ứng với code trước #1501.
