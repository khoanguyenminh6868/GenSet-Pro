# may-tau-phan-loai — phân loại "tàu" cho tổ máy / động cơ, lấy lại trang tàu đã bỏ, bộ lọc Loại + khối lọc Tổ máy 2 dòng

**Kết luận:** Khoa 15/12 đổi ý → KHÔNG bỏ trang tàu; thêm MỘT phân loại "tàu" theo chữ nguồn. PR A #1779 (dữ liệu + bộ đọc, đầu 313b3bdb), PR B #1780 (web, chồng #1779, đầu cee08142). Cả hai NHÁP, CI xanh hết, chưa merge. Đã sửa theo soát độc lập #1779 (điều phối 15:44Z) và đáp `cau-hoi/soat-1779-1780.md` (16:47Z).
- **Phân loại:** trường `marine[]` của hồ sơ NCC (`{ n, quote, lines? }`, schema.json; verify.mjs kiểm câu trích có trong tệp nguồn + dấu hiệu tàu + dòng bảng). **188 mục**: 169 trang nhóm (a) của quet-trang-tau (trừ huayuan n120; bỏ rise-power n128), 10 trang lấy lại, mục theo DÒNG ở trang lẫn (elitech n174 3 dòng, tecgen n473 / n689 / n737, **hnd-henan n101 10 dòng** bảng 船用主机 / 船用电站), thêm sau soát: **wartsila n101**, **tongchai-nantong n2001 / n2002** (船检), **zichai n106** (0 bản ghi). catalog.js gắn `use: "marine"`: **1.388 dòng động cơ + 240 dòng đầu phát** (1.628 bản ghi); màn Tổ máy 1.253 dòng / 953 model tàu (không đổi: trang thêm chỉ là động cơ).
- **Giữ MÁY PHÁT ĐIỆN (trang không thật sự ghi bản tàu, C4 + soat-1779-1780 C1):** huayuan n120 ("land power station"), **jichai n101 / n102** (trang lẫn "marine engine" và phát điện — điều phối chốt), marathon n1001 (sách Mariner / Harsh Duty, dòng không tách họ), kingway n124 và interpower n2001 (chứng nhận DNV / BV của container / khung, không phải bản tàu), rise-power n128 (đầu phát Leroy-Somer dùng chung "marine industry, rental and telecommunications").
- **Lấy lại 12 trang từng bỏ:** #1730 huayuan n103 / n104; #1764 mecca n190, walter n116; trong #1666 power-hf n132, tecgen n142 / n838; trong #1667 huayuan n119 / n121, weichai-hm n301 / n312 / n316. weichai-hm đọc đúng cột nhờ `LEAD_COL_DROP`. Không lấy lại: tecgen n689 bản ghi KTA50-G15X ghép nhầm (lỗi đọc, #1666 M2).
- **So trước / sau MỌI bản ghi (main 21d9bec7 ↔ 313b3bdb, bỏ chỉ số bảng):** 89.580 → 89.930, **+350 (đúng các trang lấy lại), 0 mất**; 11 bản ghi huayuan n117 nhận `also` n119 + hãng tên trang (6126ZLD3 / 4 thành Weichai, C5). Bản chuẩn 11.521 → 11.729 doc: 10.611 y hệt, 208 mới, 343 chỉ thêm `application`, 505 chỉ đổi chỉ số bảng, 62 thêm giá trị từ trang lấy lại, 5 giá trị đổi cách viết / nơi SX, **0 giá trị mất**.
- **Gợi ý cấu hình:** dòng loại tàu KHÔNG là ứng viên trừ khi HSMT ghi rõ máy tàu — MỘT chỗ `marineOff(hints, u)` trong `candidates`; `hints.marine = marineOfHsmt(tên gói + chữ HSMT + Yêu cầu khác)`. **Lỗi chặn của soát đã sửa:** Tìm NCC → `checkNewConfigs` dựng lại `hintsOf` mà không có tên gói → nay `mergeFindIntoConfig` truyền `bidName` (thiếu thì đọc `configreq`), test chạy thật bước này + dò mọi lời gọi `hintsOf` của bot phải có tên gói. `MARINE_HSMT` thêm "tổ máy phát điện chuyên dùng cho tàu thuỷ" và động từ dùng ngay trước "tàu" ("do sử dụng trên tàu ngoài biển"); không tính tàu hoả / tàu điện / tàu bay. Bidhist: **19 / 990 gói** nhận là tàu (+IB2200044785, IB2300139360, IB2300165519 so với 16), soát từng gói: đều đúng máy tàu; quét lại toàn bộ không thêm gói sai (`may-tau-phan-loai/goi-hsmt-tau.tsv`).
- **Top 30** (do-gop cloud, cùng bidhist 2026-12-15T12:18:45Z, 990 gói / 1.129 lượt, 0 lỗi; **main 21d9bec7 ↔ nhánh 313b3bdb** — nhánh đã gộp 21d9bec7; main sau đó có #1771 bộ đọc nhãn ISO 8528, không đụng ứng viên, không đo): **984 lượt y hệt, 1 đổi thứ tự (IB2300315082), 144 lượt đổi dòng** — **315 dòng TÀU ra** ở gói trên bờ (yongcai 114, uleengen 61, acepow 38, zhengdian 20, victory 20, ettes 9, elitech 9, kaihua 8, hosem 8, penlucky 7, haitai 7, mecca 6, yanfa 3, walter 1…), 307 dòng trên bờ vào thay (287 khớp bản ghi bờ + 20 khoá dòng nhãn nhiều ô, đều NCC trên bờ); **8 dòng trên bờ ra ở 8 lượt** (IB2300005377, IB2300189145, IB2300319854, IB2300340114, IB2400296884, IB2400298819, IB2400439995, IB2500403535) — cả 8 vẫn trong danh sách ứng viên (`all`, hạng 11–188), rời top vì phần chọn theo nhóm (mỗi hãng / NCC) xếp lại khi dòng tàu ra khỏi bể; không dòng trên bờ nào mất khỏi ứng viên. **19 gói tàu: top 30 không đổi** (dòng tàu vẫn là ứng viên). Mọi dòng: `may-tau-phan-loai/top30-truoc-sau.tsv` (cột `loai_dong` tàu / bờ / ?, `loai_goi`).
- **Web (PR B):** màn Tổ máy thêm ô "Loại: Máy phát điện (N) / Tàu (N)" (mặc định tất cả), khối lọc gọn **2 dòng** ở 1280 / 1440 / 1920 sáng / tối, không ô nào mất chữ; điện thoại giữ lưới 2 cột. Màn Động cơ chưa hiện phân loại (C6, việc riêng). Ảnh trước / sau: `nghiem-thu/may-tau-phan-loai/`.
- **Kiểm:** verify.mjs 0 lỗi; `node --test suppliers/*.test.mjs` (206d8ef5) 3.707 qua / 0 hỏng, test máy tàu chạy lại sau mỗi sửa dữ liệu; CI #1779 313b3bdb xanh hết (suppliers / web / khong-cat-chu / spec-diff / server), CI #1780 cee08142 xanh hết (thêm to-may-loc). spec-diff "2.421 mất / 2.771 thêm" vì ghép theo VỊ TRÍ bảng — so theo nội dung 0 mất, +350.

**Câu Khoa** (`cau-hoi/may-tau-phan-loai.md`): C1 `application` — Khoa ĐÃ DUYỆT (qua điều phối 22:30 và trực tiếp trong phiên con); C2 đã đáp, đã làm; C3–C7 điều phối đáp theo đề xuất (C4 chỉnh: jichai giữ máy phát điện, hnd-henan theo dòng; C6 màn Động cơ và C7 bộ đọc Rating / Frequency weichai-hm làm việc riêng sau).

Tệp: `nghiem-thu/may-tau-phan-loai.tsv` (188 mục marine[]: NCC, n, trang / dòng (số dòng), câu trích); thư mục `nghiem-thu/may-tau-phan-loai/`: `ban-ghi-tau.tsv` (1.628 bản ghi tàu), `ban-ghi-truoc-sau.tsv`, `ban-chuan-truoc-sau.tsv` + `ban-chuan-gia-tri-doi.txt`, `top30-truoc-sau.tsv`, `goi-hsmt-tau.tsv` (19 gói: số TBMT + chữ nhận, không chép HSMT), ảnh `truoc-*.png` / `sau-*.png`.

---

## Cách làm
1. **Điểm xuất phát:** `nghiem-thu/quet-trang-tau.tsv` (519 trang). Nhóm (a) + câu căn cứ của bản quét; script tự viết kiểm từng câu có trong `sources/<id>/<n>.md` (chuẩn hoá như verify.mjs `norm`) và có dấu hiệu tàu. Loại huayuan n120 (trang ghi "can be used as a land power station").
2. **Trang lấy lại:** tìm trong git log main + nhánh PR #1666 / #1667 + suppliers/CLAUDE.md + sổ. #1764 revert sạch; còn lại chèn lại bằng script (mục nguồn, bảng cn/ + specs/, tệp nguồn) + chép tay ngoại lệ dòng (tecgen n142 `cyl`, n838 hai `nopower`, huayuan n119 / n121 `setlevel`).
3. **Trang lẫn:** chỉ gắn theo DÒNG nguyên văn của bảng tự ghi tàu (elitech n174, tecgen "Weichai Marine", hnd-henan n101 hai bảng 船用 — bảng 陆用电站 / 车用 cùng trang giữ máy phát điện, test kiểm).
4. **Soát 8 trang "chưa rõ" (C4) đọc lại tệp nguồn:** wartsila n101 "generating sets for all marine applications" → tàu; zichai n106 "marine motor set" → tàu (0 bản ghi); hnd-henan n101 → theo dòng; jichai n101 / n102 → máy phát điện (điều phối chốt: trang lẫn); marathon n1001, kingway n124, interpower n2001 → máy phát điện.
5. **Không suy theo mã:** …-GM, -M, -DM, CD… không dùng; chỉ trang / dòng có chữ nguồn.

## Chi tiết so trước / sau
Main 21d9bec7 ↔ nhánh 313b3bdb, `build()` toàn bộ cn/, khoá nội dung mỗi bản ghi (bỏ `use` và chỉ số `table`):
| NCC | trang | bản ghi thêm |
|---|---|---|
| huayuan-weifang | n103 / n104 / n119 / n121 | 16 / 10 / 2 / 8 |
| mecca-power | n190 | 26 |
| walter-yangzhou | n116 | 53 |
| power-hf | n132 | 10 |
| tecgen-fujian | n142 / n838 | 1 / 2 |
| weichai-heavy-machinery | n301 / n312 / n316 | 19 / 186 / 17 |
| **cộng** | | **350** |
Gắn tàu thêm không đổi nội dung bản ghi (chỉ `use`): wartsila n101 12, tongchai n2001 / n2002 1 / 1, hnd-henan n101 10. 0 bản ghi mất.

## Bẫy mới (đã ghi suppliers/CLAUDE.md)
- Mọi lời gọi `hintsOf` của bot phải truyền tên gói (gói tàu chỉ ghi ở tên gói); test dò mã.
- Chèn lại bảng vào cn/ làm dịch `table` của mọi bản ghi sau → so theo nội dung phải bỏ `table` / `tables`.
- weichai-hm n301 / n312 / n316: cột đầu "Engine series" làm cả bảng lệch vai; `LEAD_COL_DROP`. Chưa đọc cột Rating / Frequency (C7).
- Khoá dòng top 30 của do-gop là `NCC|khoá động cơ|khoá đầu phát|keyOf(dòng)`; bản ghi nhãn nhiều dòng (elitech EPS…-3M, hosem) có `lines.rows` thay `line` — ghép loại dòng phải dùng cả hai.
- Container cloud 15 GB: hai do-gop (~5,5 GB mỗi lượt) + test concurrency 3 vừa đủ; Playwright dữ liệu thật chạy 1 worker khi đang đo.

## Top 30
- Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --bidhist <tệp chung>` (bidhist lưu ngoài repo), main 21d9bec7 và nhánh chạy cùng lúc. Lượt nhánh chạy lại hai lần khi dữ liệu đổi giữa chừng (hnd-henan, rồi jichai); kết quả cuối là 313b3bdb.
- Lần đo trước (main b06ac47c ↔ 0ee16c85): 983 y hệt, 145 lượt đổi, 315 dòng tàu ra, 9 dòng bờ ra — lần này 8 dòng bờ ra (hosem dòng nhãn lần trước nay ghép được là tàu n104).
