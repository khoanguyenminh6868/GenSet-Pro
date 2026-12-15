# may-tau-phan-loai — phân loại "tàu" cho tổ máy / động cơ, lấy lại trang tàu đã bỏ, bộ lọc Loại + khối lọc Tổ máy 2 dòng

**Kết luận:** Khoa 15/12 đổi ý → KHÔNG bỏ trang tàu; thêm MỘT phân loại "tàu" theo chữ nguồn. PR A #1779 (dữ liệu + bộ đọc), PR B #1780 (web, chồng #1779). Cả hai NHÁP, chưa merge.
- **Phân loại:** trường mới `marine[]` của hồ sơ NCC (`{ n, quote, lines? }`, schema.json; verify.mjs kiểm câu trích có trong tệp nguồn + dấu hiệu tàu + dòng bảng). **184 mục / 40 NCC**: 170 trang nhóm (a) của quet-trang-tau (trừ huayuan n120), 10 trang lấy lại, 4 mục theo DÒNG (elitech n174 3 dòng EPM…-M; tecgen n473 / n689 / n737). catalog.js gắn `use: "marine"`: **1.364 dòng động cơ + 240 dòng đầu phát**; màn Tổ máy **1.253 dòng / 953 model tàu** (1 dòng lẫn: huayuan HY 200GF@6126ZLD4 ở n117 + n119).
- **Lấy lại 12 trang từng bỏ:** #1730 huayuan n103 / n104; #1764 mecca n190, walter n116; trong #1666 power-hf n132, tecgen n142 / n838; trong #1667 huayuan n119 / n121, weichai-hm n301 / n312 / n316 (từ git trước commit bỏ: mục nguồn, bảng cn/ + specs/, tệp nguồn, TABLE_CAPTIONS, ngoại lệ dòng). weichai-hm đọc đúng cột nhờ `LEAD_COL_DROP` (bỏ ô "Engine series"). Không lấy lại: tecgen n689 bản ghi KTA50-G15X ghép nhầm dòng máy tàu (lỗi đọc, #1666 M2).
- **So trước / sau MỌI bản ghi (bỏ chỉ số bảng):** danh mục 89.509 → 89.859, **+350 (đúng các trang lấy lại), 0 mất**; 11 bản ghi huayuan n117 nhận `also` n119 + hãng tên trang → 6126ZLD3 / 6126ZLD4 thành Weichai (C5). Bản chuẩn 11.512 → 11.720 doc: 10.614 y hệt, 208 mới, 331 chỉ thêm `application`, 505 chỉ đổi chỉ số bảng, 62 thêm giá trị từ trang lấy lại, 5 giá trị đổi cách viết / nơi SX, **0 giá trị mất**.
- **Gợi ý cấu hình (Khoa 15/12 qua điều phối):** dòng loại tàu KHÔNG là ứng viên trừ khi HSMT ghi rõ máy tàu — MỘT chỗ `marineOff(hints, u)` trong `candidates`; `hints.marine = marineOfHsmt(tên gói + chữ HSMT + Yêu cầu khác)`, nhận theo ngữ cảnh tổ máy ("máy phát điện thủy", "tổ máy phát điện tàu 1", "động cơ diesel thuỷ", "… hàng hải", "marine engine"); không nhận thủy điện / thủy tinh / Vũng Tàu / đăng kiểm / offshore. Bidhist: **16 / 990 gói** nhận là tàu, soát từng gói (`may-tau-phan-loai/goi-hsmt-tau.tsv`): cả 16 đúng là máy tàu (tàu cá, tàu hoa tiêu, ponton cẩu nổi, "loại máy thủy", IACS…). Không nhận: offshore 250 kVA (khung DNV giàn khoan), nhiên liệu cho máy trên tàu dầu khí.
- **Top 30** (do-gop cloud, cùng bidhist 2026-12-15T12:18:45Z, 990 gói / 1.129 lượt, 0 lỗi; main b06ac47c ↔ nhánh 0ee16c85): **983 lượt y hệt, 1 đổi thứ tự, 145 lượt đổi dòng** — 315 dòng TÀU ra (yongcai 114, uleengen 64, acepow 38, victory 20, zhengdian 20, elitech 10, ettes 9, hosem 9, kaihua 8, penlucky 7, haitai 7, mecca 6, yanfa 3…), 308 dòng trên bờ vào thay; 9 dòng trên bờ ra ở 9 lượt (vẫn trong danh sách ứng viên, hạng 11–31: chọn top theo nhóm đổi khi dòng tàu rời bể ứng viên). 16 gói tàu: top 30 không đổi. Chưa đo lại sau khi nhánh gộp main có #1770 / #1720 (đổi cách chọn ứng viên / bộ đọc supermaly) — điều phối đo lại nếu cần.
- **Web (PR B):** màn Tổ máy thêm ô "Loại: Máy phát điện (N) / Tàu (N)" (mặc định tất cả), khối lọc gọn **2 dòng** ở 1280 / 1440 / 1920 sáng / tối, không ô nào mất chữ (khong-cat-chu, cả duyệt MỌI lựa chọn ở tối); điện thoại giữ lưới 2 cột (chỉ "Sắp xếp" chiếm cả dòng cho vừa chữ). Màn Động cơ CHƯA hiện phân loại (tránh đụng PR #1773, C6). Ảnh trước / sau: `nghiem-thu/may-tau-phan-loai/`.
- **Kiểm:** verify.mjs 0 lỗi; CI #1779 (0ee16c85) xanh cả suppliers / web / khong-cat-chu / spec-diff / server; CI #1780 (4e052bf5) xanh web / khong-cat-chu / to-may-loc (job mới cho spec dữ liệu thật) / server. spec-diff báo "2.421 mất / 2.771 thêm" vì ghép theo VỊ TRÍ bảng (chèn bảng dịch chỉ số) — so theo nội dung: 0 mất, +350. Playwright cloud `loc-to-may-gon.spec.mjs` 9 / 9.

**Câu chờ Khoa** (`cau-hoi/may-tau-phan-loai.md`): C1 duyệt tên trường bản chuẩn `application` (genset + engine, chỉ ghi "marine") — chặn merge #1779, đề xuất duyệt; C3 mặc định ô Loại "tất cả" (đề xuất giữ); C4 8 trang chưa rõ + huayuan n120 giữ máy phát điện (đề xuất giữ); C5 6126ZLD3 / 4 thành Weichai qua tên trang n119 (đề xuất chấp nhận); C6 phân loại ở màn Động cơ (nay #1773 đã merge); C7 bộ đọc cột Rating / Frequency weichai-hm. C2 (máy tàu vào Gợi ý?) Khoa đã đáp: không, trừ HSMT ghi tàu — đã làm.

Tệp: `nghiem-thu/may-tau-phan-loai.tsv` (184 mục marine[]: NCC, n, trang / dòng, câu trích); thư mục `nghiem-thu/may-tau-phan-loai/`: `ban-ghi-tau.tsv` (1.604 bản ghi tàu), `ban-ghi-truoc-sau.tsv` (mọi bản ghi thêm / mất / đổi), `ban-chuan-truoc-sau.tsv` + `ban-chuan-gia-tri-doi.txt` (doc đổi và giá trị đổi), `top30-truoc-sau.tsv`, ảnh `truoc-*.png` / `sau-*.png`.

---

## Cách làm
1. **Điểm xuất phát:** `nghiem-thu/quet-trang-tau.tsv` (519 trang). Lấy nhóm (a) (147 tổ máy + 22 động cơ / đầu phát / BĐK + mecca n190 / walter n116 = 171 trang), câu căn cứ `cau_can_cu` của bản quét. Script tự viết (không dùng script của phiên quét) kiểm từng câu: có trong `sources/<id>/<n>.md` (chuẩn hoá như verify.mjs `norm`), có dấu hiệu tàu → 171 / 171 qua. Loại huayuan n120: trang nằm ở mục "Marine Generator Set" nhưng ghi "can be used as a land power station, backup power generator set" và Khoa từng giữ trang này (web đợt 6 C1) → không rõ, máy phát điện.
2. **Trang lấy lại:** tìm "tàu / marine / 船用 / ship / CCS" trong git log main + nhánh PR #1666 / #1667 + suppliers/CLAUDE.md + sổ. Bốn lần bỏ: d91e20b8 (#1730), 834736e5 (#1764), 8813787f + 6f50833e + d7bc8980 (commit trong PR #1666 / #1667, trang chưa từng vào main). #1764 revert sạch; còn lại chèn lại bằng script (mục nguồn, bảng cn/ + specs/ đúng vị trí tương đối, tệp nguồn) + chép tay ngoại lệ dòng của catalog.js (tecgen n142 `cyl`, n838 hai `nopower`, huayuan n119 / n121 `setlevel`). Câu trích tàu của các trang này đọc tay từ tệp nguồn (mục "Marine Generator Set", "船用", URL /marine-power/marine-generator-set/ của weichai-hm).
3. **Trang lẫn (nhóm c):** chỉ gắn theo DÒNG nguyên văn tự ghi tàu (elitech n174: "Yanmar Marine … IMO Tier II … Marine"; tecgen "Engine Brand: | Weichai Marine WP10CD200E220"). Hiện các dòng này chưa cho bản ghi nào (không mã động cơ / dòng nhãn rời) nên 0 bản ghi đổi; mục để sẵn khi bộ đọc đọc ra. hosem / tecgen trang từ khoá: không dòng bản ghi nào tự ghi tàu → không gắn.
4. **Không suy theo mã:** …-GM, -M, -DM, CD… không dùng; chỉ trang / dòng có chữ nguồn.

## Chi tiết so trước / sau
Main 9b383309 ↔ nhánh 661bca64, `build()` toàn bộ cn/, khoá nội dung mỗi bản ghi (bỏ `use` và chỉ số `table`, vì chèn bảng làm dịch chỉ số của mọi bảng sau):
| NCC | trang | bản ghi thêm |
|---|---|---|
| huayuan-weifang | n103 / n104 / n119 / n121 | 16 / 10 / 2 / 8 |
| mecca-power | n190 | 26 |
| walter-yangzhou | n116 | 53 |
| power-hf | n132 | 10 |
| tecgen-fujian | n142 / n838 | 1 / 2 |
| weichai-heavy-machinery | n301 / n312 / n316 | 19 / 186 / 17 |
| **cộng** | | **350** |
Đổi nội dung: 11 bản ghi huayuan n117 (dòng trùng nguyên văn n119: `mergeRepeats` giữ ở n117, thêm `also` n119; hãng "tên trang" Weichai của n119 → khoá 6126ZLD3 / 6126ZLD4 hãng None → Weichai). 0 bản ghi mất.

## Bẫy mới (đã ghi suppliers/CLAUDE.md)
- Chèn lại bảng vào cn/ làm dịch `table` của mọi bản ghi sau → so theo nội dung phải bỏ `table` / `tables`.
- weichai-hm n301 / n312 / n316: cột đầu "Engine series" trước "Set model" làm cả bảng lệch vai; `LEAD_COL_DROP` (danh sách tường minh) bỏ ô đầu trước khi đọc. Chưa đọc cột Rating (COP / PRP) và Frequency → công suất "không ghi loại", tần số trống (C7).
- Container cloud 15 GB: do-gop (~5,7 GB) + `node --test --test-concurrency=8` + Playwright 3 worker dữ liệu thật → hết RAM, máy khởi động lại. Chạy test suppliers concurrency 3, Playwright 1 worker khi đang đo.

## Top 30
- Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --bidhist <tệp chung>` (bidhist lưu ngoài repo), main b06ac47c và nhánh 0ee16c85 chạy cùng lúc (RAM đỉnh ~5,7 GB mỗi lượt). do-gop.mjs của nhánh truyền thêm `d.bidName` cho `hintsOf` (tham số 4; code cũ bỏ qua).
- `may-tau-phan-loai/top30-truoc-sau.tsv`: MỌI dòng vào / ra, cột `loai_dong` (tàu / bờ theo `use` của bản ghi khớp khoá dòng) và `loai_goi` (gói tàu theo marineOfHsmt). Đếm: ra tàu ở gói bờ 315; vào bờ ở gói bờ 290 + 18 khoá dòng không khớp được (dòng nhãn nhiều ô, đều NCC trên bờ); ra bờ 8 + 1 (hosem dòng nhãn) ở 9 lượt: IB2300005377, IB2300189145, IB2300319854, IB2300340114, IB2400152304, IB2400296884, IB2400298819, IB2400439995, IB2500403535 — các dòng này vẫn ở `all` (hạng 11–31), rời top vì phần chọn theo nhóm (mỗi hãng / NCC) xếp lại khi dòng tàu ra khỏi bể; không có dòng nào mất khỏi ứng viên ngoài dòng tàu.
- Lần đo đầu (main 9b383309, cờ giữ hành vi, chưa luật) bỏ dở khi điều phối chuyển lời Khoa; kết quả cuối là lần đo trên.
