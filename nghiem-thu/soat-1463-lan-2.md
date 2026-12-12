KHÔNG ĐẠT — soát độc lập lần 2 PR nháp #1463 (`claude/codex-sua-d-tan-so-50`), SHA đã soát **2478903f68e0e2e02185a20e557bd8383a4c4b8c** (gộp main **30ac73b5**)

Phiên soát độc lập, 12/12/2026. Không sửa PR, không merge. Quyết định Khoa 10/12: gói không nêu tần số = 50 Hz; máy 60 Hz không bị loại, chỉ xếp sau máy 50 Hz / 50-60 Hz / không ghi tần số.

## Kết luận: **KHÔNG ĐẠT, chỉ vì một điểm (N1)**. Mọi điểm khác đạt
| Mục | Kết quả |
|---|---|
| 1. Diff, khoá | 2 tệp (+87/-7). Không còn trừ điểm. Có cờ `silent60` trên dòng; `late` đứng đầu MỌI lần xếp có thể gặp dòng 60 Hz: `rowOrder` (nên cả `rows`, các hãng của MAKE_ROWS, dòng bị thay của `keep`), `order` của Đồng bộ, dòng trong một hãng của MAKE_ROWS, `out` cuối (đứng trước cả hạng ghim luật B). `pick` / luật B không xếp lại. Không đổi gì khác |
| Điểm, `all`, `dropped` (989 lượt không thuộc 6 gói) | **Giống hệt main**: 0 lượt khác tập `all`, 0 dòng khác điểm, 0 lượt khác `dropped` / `rowflag`, **0 dòng âm mới** (lần 1: +7.765). 855 lượt nêu tần số (không thuộc 6 gói): `top`, `all` giống từng byte |
| composeConfigs trước / sau (140 lượt) | Tập dòng đủ điều kiện ghép (`ok`: không `ruled`, điểm ≥ 0) **giống hệt** ở 134 lượt không nêu ⇒ không dòng nào rơi khỏi cấu hình ghép. Kết quả ghép đổi ở 109 / 134 lượt vì thứ tự động cơ đổi (động cơ có dòng 60 Hz xếp sau). Cấu hình dùng động cơ chỉ có dòng 60 Hz: main 2, nhánh **0**. Số cấu hình: 133 lượt giữ nguyên, 1 lượt thêm 1. Có 3 lượt mà động cơ không có dòng 60 Hz nào rời cấu hình ghép; cả 3 đều giải thích được (mục 3) |
| 2. Top 30, do-gop | Chạy main 30ac73b5 và nhánh 2478903f, cùng bidhist (1.623 doc, tải 06:51Z), NODE_USE_ENV_PROXY=1: 995 lượt, 875 gói, 440 NCC, 0 / 0 lỗi. **127 lượt đổi top** = 123 lượt không nêu tần số + 4 trong 6 gói. **0 lượt nêu tần số đổi** (ngoài 6 gói) |
| 123 lượt không nêu | Đúng bằng số lượt có ≥1 dòng 60 Hz trong top main (11 lượt không có thì không đổi). 636 dòng ra: 551 là dòng 60 Hz, 85 dòng không-60 ra vì chỗ được chia lại (trần hãng / NCC / luật B / chỗ CN); lượt nào cũng có ≥1 dòng 60 Hz rời top. 636 dòng vào: **0 dòng 60 Hz**. Top nhánh: **0 dòng `silent60` đứng trước dòng không-60** (lần 1: 8). Chỉ còn 1 dòng 60 Hz trong top (IB2400391446#0, top chỉ có 8 dòng, nó ở hạng cuối) |
| 6 gói đổi freq null → 50 | IB2200067764 "Tần số ≥ 50 (Hz)", IB2400440704 "50 (Hz)", IB2400484488 / IB2600192365 "50 ± 0,5 Hz", IB2500472394 / IB2500472655 "(50 ± 0,2) Hz": cả 6 đều ghi 50 Hz, đã đối chiếu chữ HSMT. Mỗi gói chỉ có một chữ tần số đó, không gói nào có 60 Hz. Nay chạy luật 50 Hz có sẵn: 497 dòng rời `all` (469 dòng 60 Hz, 28 dòng không ghi tần số do luật mã / tờ hãng). 4 gói đổi top (15 dòng ra: 14 dòng bị loại vì tần số, 1 dòng genmac ra vì chỗ chia lại); IB2400440704, IB2500472394 không đổi top |
| 3. Regex | Chạy trên 1.185 doc có chữ. `freqOfHsmt` / `hints.freq` chỉ đổi ở đúng 6 gói trên. Cách viết tách số khỏi "Hz" chỉ gặp các dạng 50 (Hz), 50 ± 0,5 / 0,1 / 2% Hz, (50 ± 0,2) Hz, 50Hz) (16 doc; 10 doc kia đã là 50 Hz từ trước). 0 dạng 60 tách số. "Tần số: 150 Hz" (IB2200028736, IB2600321165: tần số kích từ) vẫn coi là không nêu (lookbehind chặn đúng). 50/60 Hz: test 5 xanh |
| 4. Các ca | IB2200094981: sanq KTA19G3 (60 Hz) rời hạng 1. Top nhánh 0 dòng 60 Hz (main có 6), hạng 1 là stone-power KTA19G3A (285, không ghi tần số). IB2300067107: 4 dòng 60 Hz ra, 0 còn. IB2400116021: 3 dòng 60 Hz ra (hạng 10, 16, 18), 0 còn, 5 hạng đầu giữ nguyên. IB2600603983: bidhist có doc nhưng **không có `config.text`** ⇒ không đo được |
| 5. Test | Nhánh: `node --test suppliers/*.test.mjs` cho **2.662 test, 2.660 đạt, 0 lỗi** (2 bỏ qua). Test mới chạy trên main: 3/5 **đỏ vì AssertionError** (thứ hạng: `c-none` ≠ `a-60`; hạng ghim / Đồng bộ; `freqOfHsmt("Tần số ≥ 50 (Hz)")` null ≠ 50). Không lỗi vì thiếu export. 2 test xanh cả trên main: đó là test chặn hồi quy (điểm / tập giữ nguyên; HSMT ghi 60 hoặc 50/60) |
| CI | Đầu 2478903f: `suppliers`, `server`, Vercel đều xanh; Supabase bỏ qua |

## N1 (lý do KHÔNG ĐẠT): máy Baudouin mã đuôi "/6" là 60 Hz nhưng không bị xếp sau
- `silent60 = hints.freqSilent && (hzOfRow(u) || hzOfName(u)) === 60` không xét `hzOfCode(e)`. Thế nhưng `freqVerdict` của chính code coi mã đuôi "/6" là bản 60 Hz (kind `code`: "87 / 87 mã đọc được tốc độ khớp đuôi") và **loại** những dòng này khi HSMT ghi 50 Hz.
- Đo bằng cách chạy lại 134 lượt không nêu như gói ghi "50 Hz" (`freq: 50`). Mọi dòng mà luật 50 Hz có sẵn loại, trừ một nhóm, đều đã được nhánh đánh `silent60`. Nhóm bị sót: **1.519 dòng** longkai-power mã Baudouin "/6" (vd 12M33G1100/6, 6M16G200/6, 4M06G33/6), dropped với lý do `freq`, ô không ghi Hz. Các loại khác, kể cả tờ hãng chỉ một tần số, không sót dòng nào.
- Trong top nhánh có **28 dòng ở 27 lượt**, và 27 dòng đứng trước ≥1 dòng không-60. Ví dụ IB2400470041#0 có dòng ở hạng 15 với 14 dòng không-60 đứng sau; IB2300014304#0 có 12M33G1100/6 ở hạng 19 với 11 dòng đứng sau. Danh sách đủ ở bảng D của `.tsv`. Như vậy kỳ vọng "0 dòng 60 Hz đứng trước dòng không-60" chưa đạt, nếu tính 60 Hz theo luật mã của code.
- Đề xuất cho tác giả: `(hzOfRow(u) || hzOfName(u) || hzOfCode(e)) === 60` (ô dòng vẫn được ưu tiên, giống thứ tự của `freqVerdict`). Thêm test một dòng "xxM..G../6" không ô Hz, rồi đo lại do-gop. Kỳ vọng thêm khoảng 27 lượt đổi top, chỉ ở các lượt có dòng longkai /6.

## Câu cần Khoa quyết: không. N1 là việc của tác giả (quyết định 10/12 đã rõ: máy 60 Hz xếp sau)

## Chi tiết
### 1. Mã
Đọc toàn bộ diff. `FREQ_SPLIT` đổi "50 (Hz)" / "50 ± x Hz" / "(50 ± x) Hz" / "50 +/- x% Hz" thành "50 Hz" trước khi `freqOfHsmt` và `freqSilentOf` đọc. Lookbehind `(?<![\d.,])` chặn "150 Hz" và "1,50 Hz". `freqSilentOf` cho kết quả là không nêu khi không có 50/60 Hz nào và không có cặp `FREQ_PAIR` nào kèm Hz. `hintsOf` chỉ thêm `freqSilent: true` khi không nêu. `candidates` chỉ thêm `why` và cờ, không đụng `score` / `ruled`.

### 2. Top 30
- Lệnh chạy: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist|--bidhist <tệp>`. Main chạy 769 s, RAM đỉnh 2.357 MB; nhánh chạy 813 s, 3.073 MB. `cn` của hai cây giống nhau (`diff -r`).
- Đo phụ, script tạm không commit, chạy cùng cây và cùng bidhist: 140 lượt (134 không nêu + 6 gói). Mỗi lượt ghi top / `all` / `dropped` kèm tần số từng dòng (`hzOfRow || hzOfName`), cờ `silent60` và `composeConfigs`. Tham số ghép: `need` lấy từ `makerAltsOf(cap)`, Hz mặc định 50 (bidhist không có dòng Phân tích), `RT = sourceRatings`, `engineUses`, `sync`. Đây là bản xấp xỉ đường prep, không có `ctlRows` / `ctlNeed`.
- Kiểm thêm: hai cây cho ra cùng 134 lượt không nêu (lần 1 có 140; nay 6 lượt chuyển sang 50 Hz), và không lượt không nêu nào có `freq`.

### 3. Cấu hình ghép: 3 lượt mà động cơ không-60 rời cấu hình
IB2300171891#0 và IB2300200126#0: WP2.3D25E200 rời, YD380D vào. IB2500573995#0: 904J-E36TAG3 rời, 1103A-33TG1 vào. Cơ chế giống nhau: ở main, dòng 60 Hz kèm đầu phát của YD380D / 1103A-33TG1 nằm trong top 30, nên động cơ được tính là "đã có dòng ghi đầu phát" (`altRow`). Ở nhánh, dòng đó xếp sau và rời top, dòng không-60 không ghi đầu phát vào top, nên động cơ vào nhóm dựng trước (`fixNoAlt`). Số cấu hình có hạn (2 và 5) nên động cơ cuối danh sách rời. Đây là hệ quả đúng hướng của việc xếp sau, không phải dòng bị loại. Còn lại 45 cấu hình đổi đầu phát / thứ tự NCC của cùng động cơ: NCC có dòng không-60 được xếp lên trước.

### 4. Tệp
`soat-1463-lan-2.tsv` có các bảng:
- A: mọi dòng ra / vào / đổi hạng top của 127 lượt, kèm hz và lời giải thích.
- B: 140 lượt (số dòng 60 Hz, ra / vào, vi phạm thứ tự, ghép / `ok` / `dropped` có giống không).
- C: mọi cấu hình ghép ra / vào.
- D: 28 dòng của N1.
- E: regex (6 gói đổi, dạng chữ tách số, chữ "x50 Hz"). Chỉ có số thông báo, khoá dòng NCC, điểm và dạng chữ tần số; không có chữ HSMT.

### 5. Lưu ý (không chặn)
- Còn từ lần 1, PR không đổi: IB2600321165 ghi "Tốc độ: 1800 vòng/phút" (60 Hz ngầm), cùng IB2200028736 (máy phát chính đầu máy, tần số kích từ 150 Hz), vẫn coi là không nêu ⇒ dòng 60 Hz xếp sau. Không đo được tác động riêng.
- Một dòng hai cột 50 Hz | 60 Hz trong catalog ra hai `u` có cùng khoá dòng `rowKey`, nên so theo khoá gộp chúng làm một. Đếm vi phạm thứ tự đã dùng cờ của từng phần tử top nên không bị ảnh hưởng.
