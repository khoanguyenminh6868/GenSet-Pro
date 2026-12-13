# Tên BĐK theo tờ chứng minh + "NCC chào" phải đúng máy + thứ tự BĐK ghép (Khoa quyết 13/12/2026) — PR #1584 (nháp), nhánh ten-bdk-dung-may
ĐẦU MÃ CUỐI: b8926b66a66fdd6f44b6f4ec667d881775ed4d36 (gộp origin/main 08968fc1). Test suppliers 3.012 / 3.012 xanh; CI b8926b66 xanh (suppliers, web, server). Không merge.
Bản trước (1dbba20b, 03:50 UTC) đã bị soát KHÔNG ĐẠT (trang-thai/soat-1584.md); tệp này thay toàn bộ báo cáo cũ.

KẾT LUẬN
- Điểm ứng viên y main (quyết định 04:51Z): top 30 của 1.126 lượt (988 gói), 0 lượt đổi thành viên, 0 đổi thứ tự, 0 đổi điểm so với main 08968fc1.
  Chỉ chữ lý do BĐK đổi (1.107 lượt / 25.664 dòng): "NCC có dùng X, chưa rõ cho máy này" thay "NCC có hồ sơ X" khi mục hồ sơ không phải của đúng máy.
- Cấu hình ghép: danh sách động cơ y main (2.408 → 2.408 cấu hình, 0 thêm / 0 mất, cùng động cơ từng lượt). 605 cấu hình đổi BĐK / nguồn BĐK, mọi dòng có lý do (mục 3).
- Giữ đủ phần đã duyệt: nhãn chào / có dùng, tên chính theo tờ hãng, không lấy BĐK của máy khác làm "NCC chào", luật BĐK chứng minh nhiều chức năng nhất,
  "NCC X chào Y cho máy này (không chọn: …)", noteDropped lý do thật, sửa koten / stone, sửa N3 của soát.
- IB2600603983: cấu hình ghép 6M31G825/5 + LSA 49.3 M8 + DSE7320 MKII (tờ hãng), không còn DSE7420. Hạng THẬT trên dữ liệu hiện có = 3 (lý do: mục 5). Không chỉnh luật để ép hạng 1.

## 1. Mã (commit từ 1dbba20b tới b8926b66)
- dbd9c5e7 `composeConfigs`: thứ tự BĐK (Khoa "ok đồng ý" 13/12/2026, điều phối chuyển lúc 07:35 VN): trong các bộ qua mọi điều kiện cứng (đủ truyền thông, loại HSMT đòi,
  hãng / model / xuất xứ, đồng bộ thương hiệu), bộ datasheet chứng minh NHIỀU chức năng HSMT nêu nhất (ít "chưa rõ" nhất, `ctlFuncsNamed` / `ctlProofOf`, cùng từ khoá
  CTL_WORDS của ctl-lookup / check; nhóm truyền thông chấm riêng; "đồng bộ" chỉ khi HSMT đòi hoà); ngang nhau mới tới bộ NCC chào cho máy này, rồi "thấp nhất đủ" và tiêu chí cũ.
  Bộ hoà đồng bộ khi HSMT không đòi hoà luôn xếp sau. NCC có dòng của động cơ chào bộ khác cho máy này → ghi "NCC X chào Y cho máy này (không chọn: <lý do>)" + gap
  "…; code chọn Z.". `noteDropped`: lý do thật cho từng cấu hình bỏ (ngoài 8 theo điểm kèm số không đạt / chưa rõ của nó và của cấu hình thứ 8; vượt trần mỗi hãng;
  trùng động cơ + đầu phát [+ BĐK]; ngoài 8 của danh sách khi cờ tắt); không còn câu chung mặc định.
- 712e0245 `ctl-offer.mjs` (soát #1584): trang một tổ máy bán hai bản 50 / 60 Hz (`hzPair`: hai tên tổ máy, mỗi tên đúng một tần số, 50 và 60) và trang sản phẩm có
  tiêu đề nêu đúng một mức kW / kVA, không dải (`productOf`, trang nêu ≤ số động cơ đọc + 2) là trang của đúng máy. Rà MỌI NCC (so-offer, mọi cặp dòng × mục hồ sơ):
  69 cặp đổi câu chung → trang (koten-power 34, bobig-power 23, acepow-fuan 7, stone-power 4, wintpower 1), đọc tay đủ 69: đều là trang một máy
  (`ten-bdk-dung-may-offer.tsv`). Trang nhiều máy không bị nới: bảng giá PDF genmac (756 cặp lúc đầu) chặn bằng điều kiện số động cơ; tiêu đề dải của bobig chặn bằng luật dải.
- 5a23d08f `candidates`: điểm BĐK (+50 / +40 / +200 / −300 và mọi lọc / thứ tự liên quan) tính trên mọi mục hồ sơ y main; đúng máy chỉ quyết chữ lý do.
- b8926b66 soát N3: "NCC X có dùng …" và gap "(NCC có lắp cho tổ máy này không)" chỉ hỏi NCC CỦA cấu hình (≤ 3, như `supList`). Trước: cả NCC của lượt
  không có dòng động cơ đó (đo trên 5a23d08f: 272 / 2.408 cấu hình, 103 lượt, vd IB2200062073#1 4M08G8D3/5 hỏi acepow-fuan khi NCC cấu hình là rcg-power / voltgent / awt-aiweite).
- d3da1ef8, c6a24d27, 40317e57: suppliers/CLAUDE.md (thứ tự BĐK ghép, lý do bỏ, hzPair / productOf, điểm y main, N3) + đổi tên test hạng.
- 2d8854a1, b26d0ae1: gộp origin/main.

## 2. Test
- Mới `suppliers/thu-tu-bdk-ghep.test.mjs` (9): IB2600603983 dữ liệu thật 8 NCC (voltgent, weichai-power, weichai-heavy-machinery, acepow-fuan, deep-sea-electronics,
  comap, smartgen, leroy-somer-fuzhou; HSMT tự viết + NEED / CTL_NEED đóng băng, không mạng) ra 6M31G825/5 + LSA 49.3 M8 + DSE7320 MKII tờ hãng, không DSE7420, ghi
  "NCC voltgent chào DSE6120 cho máy này (không chọn: đạt 4/7 …)", không hỏi NCC ngoài cấu hình (test FAIL trên main: main ra DSE7420); thứ tự (chứng minh nhiều hơn thắng
  bộ chào; ngang → bộ chào; bộ hoà sau / được khi HSMT đòi hoà); `ctlFuncsNamed`; điểm ước → hạng 1 và thêm một "không đạt" → sau mọi cấu hình 0 không đạt; noteDropped
  (đúng câu "ngoài 8 cấu hình theo điểm: 0 không đạt, 38 chưa rõ; cấu hình thứ 8 giữ lại, Cummins QSK19-G33: 0 không đạt, 27 chưa rõ."; trùng; trần hãng); N3.
- `ten-bdk-dung-may.test.mjs`: + soát #1584 (koten [157] trang 50 / 60 Hz, stone [107] 6ZTAA13-G4 = trang; KTA19-G3, bobig [113], genmac [2007] vẫn câu chung);
  candidates khoá điểm y main (+40 có datasheet) và chữ "có dùng".
- `cand-disp-c.test.mjs` về lại +50 như main (chữ "NCC có dùng SmartGen HGM6120, chưa rõ cho máy này"); `cand-sync.test.mjs` về y origin/main.
- `composed.test.mjs`: hai test của PR này sửa theo N3 (cấu hình của b / E1 không hỏi a / genmac) và "có dùng" chỉ cho bộ được chọn.
- Toàn bộ suppliers 3.012 / 3.012 xanh trên b8926b66; CI b8926b66 suppliers / web / server xanh.

## 3. Số đo (main 08968fc1 ↔ nhánh; cùng cn / sources / bidhist; không gọi API tốn tiền, không ghi web)
Cây đo nhánh là 5a23d08f (= b8926b66 trừ N3; 40317e57 chỉ test / CLAUDE.md). Phần N3 đo riêng trên b8926b66 (cuối mục).
- Top 30: 1.126 lượt, 0 lỗi; đổi thành viên 0, thứ tự 0, điểm 0. Chỉ chữ lý do BĐK: 1.107 lượt / 25.664 dòng.
- Cấu hình ghép (catalogMd({ compose }) như prep): 2.408 → 2.408, 0 thêm / mất (động cơ y main). 605 đổi (`ten-bdk-dung-may-ghep.tsv`, mọi dòng: trước / sau / lý do / gap):
  - 297 bộ NCC cũ không chào cho máy này (câu chung / trang máy khác) → tờ hãng chứng minh nhiều chức năng nhất (vd IB2200001635#0 6BT5.9-G1: DSE4520 bobig → DSE4320 tờ hãng);
  - 174 bỏ tầng askBy (NCC khác của lượt, không có dòng động cơ) → tờ hãng; 26 cùng model, bỏ askBy → tờ hãng; 41 cùng model, chữ NCC không cho máy này → tờ hãng;
  - 36 tờ hãng → tờ hãng khác chứng minh nhiều chức năng hơn (vd IB2300035759#0 C1.1: DSE4320 → DSE7320 MKII);
  - 19 bộ NCC cũ không cho máy này → NCC khác chào đúng máy (vd IB2300002060#0 NT855-GA: DSE4520 generatordieselchina → DSE7320 stone-power);
  - 7 NCC cũ chào đúng máy nhưng bộ đó kém (vd IB2300065310#0 16M33G2250/5: voltgent DSE7420 đạt ít truyền thông hơn → DSE7320 MKII tờ hãng, ghi "NCC voltgent chào DSE7420 … (không chọn: …)");
  - 4 cùng model đổi NCC chào cho máy này; 1 cùng NCC, bộ khác chứng minh nhiều hơn (IB2400367041#0 QSZ13-G3 bobig DSE4520 → DSE7320).
  Ghi chú "không chọn" trên các cấu hình đó: 121 "không có datasheet hãng để chấm", 28 "đạt a/b truyền thông", 41 "chứng minh ít chức năng hơn", 8 "tờ không ghi loại, HSMT đòi AMF",
  1 "bộ hoà đồng bộ, HSMT không đòi hoà".
- 22 Gợi ý đã lưu (73 cấu hình) chạy lại check + rankConfigs trên b8926b66 ↔ main: 0 đổi hạng, 0 lỗi; 22 đổi tên BĐK theo tờ, 41 có dòng phụ "có dùng", 33 đổi chip NCC
  (`ten-bdk-dung-may-luu.tsv`).
- N3 trên b8926b66 (mọi gói có câu "có dùng": 154 gói, 189 lượt, 592 cấu hình, 0 lỗi): động cơ / đầu phát / BĐK / nguồn / NCC y hệt cây 5a23d08f ở 592 / 592;
  274 chỉ đổi chữ lý do / gap; còn hỏi NCC ngoài cấu hình: 0 (trước 272). `ten-bdk-dung-may-ghep.tsv` ghi chữ lý do của cây 5a23d08f, nên một số dòng còn câu "NCC X có dùng" mà N3 đã bỏ.

## 4. Đọc tay
- 69 cặp ctl-offer đổi (mục 1): đúng hết (trang một máy). Mẫu mỗi nhóm của 605 cấu hình ghép: đúng luật (vd IB2200046063#1 403A-15G2: DSE4520 của bobig là câu chung,
  thay bằng DSE7320 MKII tờ hãng 17/17; ghi chú "eastern-lion-fuan chào HGM6120 cho máy này (không chọn: không có datasheet hãng để chấm)").

## 5. IB2600603983: vì sao test ra hạng 1 mà phát lại của soát ra hạng 3
- Test `thu-tu-bdk-ghep` dùng VECTOR ĐIỂM ƯỚC dựng tay (số không đạt / chưa rõ như lượt 12/12, không có tiêu chí kích thước), nên chỉ khoá: "cấu hình 0 không đạt, ít chưa rõ
  thì đứng đầu" và "thêm một không đạt thì xuống sau mọi cấu hình 0 không đạt". Tên test đã ghi rõ là điểm ước (40317e57), không khẳng định hạng thật.
- Phát lại của soát dùng kết quả check thật của gói: tổ máy 6M31G825/5 rộng 2.130 mm > 2.000 mm HSMT đòi → một "không đạt" nhóm 1 → `scoreOf` xếp sau hai cấu hình
  0 không đạt → hạng 3. Đúng luật hiện hành; không chỉnh luật để ép hạng 1.
- Hạng thật trên dữ liệu hiện có: 3 (cấu hình vào 8, tên BĐK DSE7320 MKII, 8 / 8 cấu hình tên chính theo tờ). Gói này không có trong tập đo top 30 / ghép (bộ lọc lịch sử
  của do-ctl bỏ nó), nên kết luận dựa trên test dữ liệu thật + phát lại của soát; không chạy lượt Gợi ý thật (tốn tiền).

## CÂU CẦN KHOA QUYẾT (đề xuất in đậm)
Q1. IB2600603983 hạng 3 vì rộng 2.130 > 2.000 mm. (a) **giữ như luật (không đạt kích thước xếp sau)**; (b) Khoa xác nhận HSMT cho phép lệch kích thước thì sửa dữ liệu HSMT / luật riêng.
Q2. Trang riêng của máy ghi DANH SÁCH lựa chọn (bobig [111] "HGM6120U, DSE7320, DSE6020, AMF20, AMF25"): hiện mọi bộ trong danh sách là "chào" (soát đề xuất (b) câu chung
    khi ≥ 2 bộ). (a) giữ "chào"; (b) **câu chung khi dòng nêu ≥ 2 bộ (theo soát)** — chưa làm, chờ quyết.
Q3. Điểm "có dùng" ở candidates: nay y main (+50 / +40 cho mọi mục hồ sơ, theo quyết định 04:51Z). Soát đề xuất mức nhỏ hơn cho "có dùng"; chỉ đổi khi Khoa quyết.

## 6. Tệp
`ten-bdk-dung-may-ghep.tsv` (605 cấu hình ghép đổi), `ten-bdk-dung-may-offer.tsv` (69 cặp ctl-offer đổi do 712e0245), `ten-bdk-dung-may-luu.tsv` (22 Gợi ý đã lưu),
`ten-bdk-dung-may.tsv` (phân loại cặp của bản 1dbba20b, giữ để tham chiếu; 69 cặp trong -offer.tsv đã đổi). Bỏ `ten-bdk-dung-may-top30.tsv` (top 30 nay 0 đổi).
Script đo ở phiên (không commit): do-ctl.mjs, so-top.mjs, so-ghep2.mjs, ghep-why.mjs, n3-count.mjs, n3-cmp.mjs, so-offer.mjs, recheck.mjs, so-rc.mjs. Cây đo có
`officialOfSource` nhớ kết quả trong web-memo.mjs (tạm, không commit; chỉ để nhanh).
