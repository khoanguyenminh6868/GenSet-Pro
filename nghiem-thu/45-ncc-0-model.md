# 45 NCC genset_oem có bảng gốc mà 0 tổ máy (Khoa duyệt 13/12/2026) — PR #1539 (nháp), nhánh claude/45-ncc-0-model
SHA đầu nhánh: 66a0a21c2c15af1b1fcd3dea2dbe75a8186199bf (đã gộp origin/main 9bf8cc3c, có #1528) · bộ đọc ở bbc0fc1b · chỉ sửa web/catalog.js + test
KẾT LUẬN: đếm lại trên main mới nhất: cả 45 vẫn 0 tổ máy. Sửa bộ đọc cho 11 NCC → 484 dòng tổ máy; 34 NCC còn lại xếp loại có lý do.
  a đã sửa (11): gb-power 206, honny-dongguan 83, tesla-fujian 79, saudi-diesel 33, taylor-power 30, himoinsa-china 13, mase 12,
     hipower 11, himoinsa 9, geko 5, gillette 3. Hai lỗi chung: isCode loại "GB-P10" / "BS-YT94" (tưởng là tiêu chuẩn GB / BS) và
     "HGM550E" của Honny (tưởng là bộ điều khiển SmartGen). Còn lại: danh sách tường minh TITLE_GENSET (tên chỉ ở tiêu đề trang,
     test đòi tên là một dòng nguyên văn của tệp nguồn) và ENGINE_CELL_TABLES `comma` (taylor). Không số nào lấy từ tiêu đề.
  a chưa sửa (11): có model mà không mã động cơ / bố cục cần bộ đọc mới — haut, dianbida, grupel, kaichen, liyu, itc, generac,
     sevenpower, stemac, wagna, mtu-rolls-royce (lý do từng NCC ở .tsv).
  b (5): chữ nguồn / web có model, bảng lưu thiếu dòng — molong, kerui-gas, owell, atlas-copco, haitai (URL ở .tsv; KHÔNG tự cào).
  c (5): sản phẩm khác — bruno (tháp đèn), genpower-turkey (đầu phát), mwm (động cơ khí), mhi-china (tuabin khí GTCC), hiearns (động cơ rời).
  d (13): không model tổ máy ở bảng / chữ nguồn đã lưu; 5 trong đó còn bản ghi động cơ + công suất dùng được (usuper, huazhong,
     kc-generatorset, zhongdong, huaquan) → đề nghị GIỮ; 8 không còn dữ liệu dùng được.
ĐO (gốc = origin/main 9bf8cc3c): tab Tổ máy 43.423 → 43.907; NCC ngoài 11 NCC này: 43.423 dòng y hệt từng trường.
  spec-diff: 875 bản ghi đổi (chỉ `genset` + 235 kích thước Open/Soundproof gb-power đúng ô), 6 mất (đầu phát sai vai gillette),
  30 thêm (taylor), chỉ 11 NCC; đảo vai 0 → 0; soát tay 0. tab-to-may-so: mọi lệch 0. verify 0 lỗi; quality --check không xấu đi;
  test suppliers 2.832 (1 hỏng đã sửa: s9-cc-129 khoá 6 bản ghi sai vai); spec-norm 251/251.
  Top 30 Gợi ý (do-gop, 1.112 lượt, cùng bidhist): 1.111 y hệt; IB2500001551 (14 dòng ứng viên) thêm taylor TM25 (Isuzu 4LE2T,
  25 kW) hạng 11, không dòng nào bị đẩy.
VIỆC 2 (KHÔNG xoá gì): đề nghị xoá 10 NCC = 8 nhóm d không dữ liệu + 2 nhóm c (mhi-china, genpower-turkey): xem mục "Đề nghị xoá".
CÂU CẦN KHOA QUYẾT (cuối tệp): Q1 duyệt danh sách xoá; Q2 5 NCC d còn dữ liệu động cơ; Q3 đọc tổ máy không mã động cơ cho nhóm
  "a chưa sửa"; Q4 cào lại nhóm b; Q5 vai đúng cho nhóm c.




## Chi tiết sửa (web/catalog.js)
1. `isCode`: `^(gb|bs)\b(?!-[a-z])` — "GB" / "BS" + "-" + chữ là model của hãng. Quét mọi ô `cn/` bị luật tiền tố loại: chỉ gb-power
   (148 ô), tesla-fujian (101), bison-zhejiang (17: bison không đổi bản ghi nào). Tiền tố IP / Tier / Stage / EN / EPA… giữ luật cũ.
2. `isCode(c, { ctl: true })` chỉ cho ô ĐẦU khi tiêu đề có dòng mở bằng "机组型号" / "Genset model" (`GEN_TITLE`): honny n101–n103.
3. `TITLE_GENSET` + `titleGensets` (chạy cuối `readSupplier`): gán `genset` (+ `gensetFrom: "tiêu đề trang"`) cho bản ghi chưa tên.
   Căn cứ: himoinsa / himoinsa-china dòng "Model" / "HYW-13 T5 S5" của tệp nguồn; hipower "Model" / "HRVW-1375 T4F"; saudi dòng tiêu
   đề trang "PG220W" / "MGS0600R-C" (trang dòng máy n101–n105 không khớp); mase dòng đầu tờ "MPL 220 S-I"; geko "100015 ED-S/IEDA SS";
   gillette ô "| GENERATOR MODEL | GPE-75EH" (n102 / n104 tiêu đề "-3" khác ô → không tên; `dropAlt` bỏ 6 bản ghi đầu phát sai vai).
4. taylor: ENGINE_CELL_TABLES `comma`, n101 / n102 ("Fuel: Diesel"); ô kW không ghi mức → rated. n103 / n104 có ba tab Diesel /
   NG-LP / NG, bảng không ghi nhiên liệu: không đọc (Gợi ý coi dòng không nhiên liệu là diesel). TA45JD nằm trong tiêu đề bảng lưu.
Đối chiếu ô: mọi giá trị mới là ô của chính dòng (test `suppliers/45-ncc-0-model.test.mjs` so từng bản ghi gb / tesla / honny /
taylor với ô nguồn, và mọi tên TITLE_GENSET với dòng của tệp nguồn).

## Còn thiếu ở 11 NCC đã sửa
- himoinsa / himoinsa-china / hipower: công suất tổ máy (PRP / ESP) ở dòng không "|" của trang, bảng lưu không giữ → tổ máy chưa có
  công suất (có động cơ, đầu phát, thông số động cơ).
- saudi-diesel: "Standby Power: 303 / 327 kVA (50 / 60 Hz)" một ô hai tần số chưa đọc; trang MGS có công suất.
- tesla-fujian: 10 dòng "BS- Q 10" / "BS- YM 41" (ô có dấu cách) không là mã: không tên.
- gillette n106 EVTD-65EK: "KOHLER (KD440) 10 HP" không ra động cơ; công suất "PRIME KW" chưa đọc.

## Đề nghị xoá (Khoa quyết; điều phối trình; CHƯA xoá gì)
Chung cho cả 10: 0 lượt top 30 Gợi ý (do-gop 1.112 lượt); chỉ powgen có 1 bản ghi động cơ (câu tin "550kVA … Scania DC13") lọt danh sách
ứng viên ngoài top 30 ở 7 lượt; không có trong configmatch (22 doc) / findmatch (5) / bidprice (19) / bcdg (12) /
bidhist (1.630 doc) / one-source.json; supdeleted, supexcl, rowok: không mục nào. Báo giá (`quote`) API không mở coll này: chưa kiểm.
| NCC | đã xem | còn dữ liệu | đang dùng ở | xoá thì mất |
|---|---|---|---|---|
| abz-power | 1 brochure (2 tệp nguồn) | 1 câu "1440 kVA … MTU 12V4000" | specmatch abz-power; web/test fixtures seed.json + ba-viec-man-hinh.spec + price.spec | ca thử "0 tổ máy" của test web |
| meikangsi-sichuan | 1 đoạn giới thiệu | không | specmatch | — |
| powgen-argentina | 2 tin tức | 1 câu "550kVA … Scania DC13" | specmatch; ứng viên ngoài top 30 ở 7 lượt | 1 dòng ứng viên DC13 550 kVA |
| calsion-hefei | 2 trang tìm kiếm (dải kVA) | không | — | (có thể b: chưa cào trang sản phẩm) |
| leton-power | 10 trang dải công suất | 2 BĐK chỉ là tên hãng (ComAp, Deep Sea trong câu giới thiệu) | — | — |
| bertoli | 2 danh sách "Power: 22 KVA" | không | — | — |
| avs-aggregatebau | 13 bảng F-Serie theo kVA | 3 BĐK (ComAp IG1000, InteliVision 15 Touch) | specmatch | dòng BĐK IG1000 của avs |
| panda-power | 9 tờ không model / không mã động cơ | 3 BĐK chỉ tên hãng | — | — |
| mhi-china (c) | bảng GTCC tuabin khí + trang MGS-CN dải kW | không | — | — |
| genpower-turkey (c) | 1 bảng đầu phát GNP 160 S… (kVA-kW) | bảng đầu phát chưa đọc thành bản ghi | — | số đầu phát GNP (chưa dùng ở đâu) |
Các bước xoá (mỗi NCC; một PR dữ liệu, không đụng mã): (1) web: nút Xoá ở màn chi tiết NCC (`supdeleted/<id>`: web + mọi bot bỏ qua);
(2) repo: xoá `suppliers/cn/<id>.json`, `suppliers/specs/<id>.json`, `suppliers/drafts/<id>.json` (nếu có), `suppliers/sources/<id>/`,
mục của NCC trong `suppliers/unread-tables.json` / `spec-none.json`; giữ `discover-log.json` (để Tìm NCC không thêm lại) — hoặc đánh
dấu `spec-todo.mjs --mark <id> --why "…"`; abz-power: đổi ca thử của web/test (seed.json, ba-viec-man-hinh.spec, price.spec) sang NCC
khác TRƯỚC khi xoá; (3) `verify.mjs`, test suppliers + web, spec-diff (phải chỉ mất bản ghi của NCC xoá), tab-to-may-so.
Khôi phục: `git revert` commit xoá (hoặc `git checkout <sha>^ -- suppliers/cn/<id>.json suppliers/specs/<id>.json suppliers/sources/<id>`),
merge để workflow đăng lại; web: xoá doc `supdeleted/<id>`.

## Câu cần Khoa quyết
Q1. Duyệt xoá 10 NCC ở bảng trên? Đề xuất: xoá 8 nhóm d; mhi-china xoá; genpower-turkey giữ tới khi cào trang tổ máy (đầu phát GNP là dữ liệu thật).
Q2. 5 NCC không model tổ máy nhưng còn bản ghi động cơ + công suất: huaquan trong top 30 ở 85 lượt + configmatch IB2600626251,
    usuper là ứng viên (ngoài top 30) ở 284 lượt, huazhong 21 lượt, kc-generatorset / zhongdong 0 lượt: xoá theo câu "không đọc ra model thì xoá" sẽ mất các dòng Gợi ý đó. Đề xuất: GIỮ.
Q3. 11 NCC "a chưa sửa" (có model, không mã động cơ / bố cục mới): làm bộ đọc tổ máy không mã động cơ cho bảng cặp nhãn / tờ dọc /
    tiêu đề (mở rộng gensetsOf, đo top 30)? Đề xuất: có, việc riêng; stemac / liyu / sevenpower là máy khí: cần nhiên liệu theo bảng trước.
Q4. Cào lại 5 NCC nhóm b (URL ở .tsv) + calsion trang sản phẩm? Đề xuất: có (bot cào theo `ids`, không phải phiên này).
Q5. Nhóm c: đổi vai (genpower trang đầu phát, mwm engine_maker, bruno tháp đèn) hay giữ genset_oem? Đề xuất: giữ vai, ghi chú loại sản phẩm.
