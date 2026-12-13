# Tên BĐK theo tờ chứng minh + "NCC chào" phải đúng máy (Khoa quyết 13/12/2026) — PR #1584 (nháp), nhánh ten-bdk-dung-may
SHA đầu nhánh: 1dbba20b (đã gộp origin/main 76ea02c7; test suppliers 2.984 / 2.984 xanh trên bản gộp) · số đo trên gốc 9d60dd9c ↔ nhánh trước gộp · CI xem mục 2
KẾT LUẬN: hai luật đã làm cho MỌI gói; IB2600603983 đúng 5 ca brief (test mới 9 + web 2, xanh).
(1) Tên chính = model có datasheet hãng (`check` `ctlNameApply`, cả "Deepsea 7320", "Smartgen 6120", "DSE6120MK3"; DSE4520 tờ riêng giữ), chữ NCC ghi → dòng phụ "NCC X ghi
    DSE7320, cần hỏi đời"; luật chấm vẫn chạy trên chữ NCC ghi (`ctlNameRestore`) nên "cần hỏi đời" giữ, chạy lại check ra đúng từng byte. Áp agent / ghép / ctlTwin.
(2) "NCC chào" chỉ khi dòng / trang riêng / câu cả dãy của ĐÚNG máy ghi (`suppliers/ctl-offer.mjs`), còn lại "NCC X có dùng …, chưa rõ cho máy này, cần hỏi": điểm,
    catalog.md, hasController, offeredMain/usedBy, phương án khác, bản sao, ghép (bỏ tầng askBy), RFQ, web. IB2600603983: #1 máy khác, #3 fudiankang [2009] trang riêng = chào,
    #6 kaihua / #7 rise-power câu chung; 8 / 8 cấu hình tên chính DSE7320 MKII.
SỐ ĐO (gốc 9d60dd9c ↔ nhánh, cùng cn / sources / bidhist 1.630 doc; không gọi API tốn tiền, không ghi web):
- Top 30: 1.126 lượt (988 gói), 1.106 lượt có dòng đổi, 48.270 dòng đổi (vào 17.453 / ra 17.459 / đổi điểm 7.912 / đổi thứ tự 5.446).
  MỌI dòng có giải thích, 0 "xem tay": nguyên nhân duy nhất là điểm BĐK chỉ còn cho bộ chào đúng máy (+50 / +40 datasheet / +200 hãng HSMT nêu /
  −300 xuất xứ BĐK ngoài nhóm). Trước: mọi mục hồ sơ cộng cho MỌI dòng của NCC → ~15 / 30 dòng mỗi lượt thay chỗ.
- Cặp (dòng top 30, mục BĐK hồ sơ) khác nhau: 20.251. Trước đều là "chào". Sau: dòng 400, trang riêng 394 (vẫn chào);
  câu chung 15.333, máy khác 4.124 (19.457 chuyển). Theo lần xuất hiện trong các lượt: câu chung 102.324, máy khác 22.702.
- Cấu hình ghép (catalogMd({ compose }) như prep, 870 gói có Phân tích): 992 lượt dựng, 2.401 → 2.407 cấu hình; 813 lượt đổi, 3.365 cấu hình đổi, MỌI dòng có giải thích.
  Nguồn BĐK: trước NCC chào 385 + askBy 193 + tờ hãng 64; sau NCC chào cho máy này 41 + tờ hãng 605 (+ 1.761 không BĐK đủ chức năng, như trước 1.759).
  2.452 = động cơ vào / ra danh sách ghép (danh sách đọc 30 dòng ứng viên, đã đổi); 142 bỏ askBy → tờ hãng; 124 câu không cho máy này → tờ hãng; 337 đổi thứ tự NCC.
- 22 Gợi ý đã lưu (73 cấu hình) chạy lại check + rankConfigs: 0 đổi hạng, 22 đổi tên BĐK, 41 có dòng phụ "có dùng", 33 đổi chip NCC; 0 lỗi (kết quả cũ không vỡ).
- 6 lượt hồi quy (fixtures/runs): chỉ đổi tên BĐK (thứ hạng / số đạt y cũ), ảnh chụp cập nhật có chủ ý.
- Đọc tay 86 cặp (mục 3): 5 lỗi đã sửa trong PR; sau sửa 0 cặp đúng máy bị loại oan, 4 cặp danh sách lựa chọn → Q1.
CÂU CẦN KHOA QUYẾT (đề xuất in đậm):
Q1. Trang riêng của máy ghi DANH SÁCH lựa chọn ("Control Panel: Deepsea / ComAp / Harsen / Smartgen 6110", "Smartgen, Deepsea, Comap AMF20, AMF25",
    bảng tuỳ chọn "Nano Plus | AMF20 | AMF25") → hiện tính "chào" từng bộ trong danh sách. (a) **giữ "chào" (trang của đúng máy ghi; RFQ vẫn hỏi đời / lắp)**;
    (b) coi là câu chung khi dòng nêu ≥ 2 bộ.
Q2. Thứ tự hãng BĐK của cấu hình ghép: vế 1 (hãng mà NCC có dòng động cơ chào CHO MÁY ĐÓ) đã theo luật mới; vế 2 (hãng nhiều NCC của lượt có DÙNG) giữ như cũ.
    (a) **giữ vế 2 làm phá hoà (không ghi là "chào")**; (b) bỏ, chỉ theo tên hãng.
Q3. Top 30 đổi rất nhiều (mỗi lượt ~15 / 30 dòng) vì điểm BĐK nay chỉ cho bộ đúng máy — làm đúng quyết định 13/12 (luật 2 áp cho điểm). Không hỏi lại luật;
    chỉ báo để điều phối / Khoa biết trước khi merge: **merge như PR** hay đo thêm chất lượng 8 cấu hình trên vài gói thật trước.

---

## 1. Mã (PR #1584)
- `suppliers/ctl-offer.mjs` (MỚI, hàm thuần): `ctlOfferIndex({ built, sup, sourcesDir })` → `classify(row, entry)` / `forRow(row)`: `row` (dòng / `u.lines` ghi model,
  kể cả tên ngắn "PC 1.2" trên chính dòng), `range` (header bảng, tiêu đề bảng KHÔNG nêu một máy, câu "All / every / each … models", 所有 / 全部 / 均配, "tất cả / mọi"),
  `page` (trang của dòng có MỘT máy: một động cơ + ≤ 1 tên tổ máy trong catalog, trang nêu < 8 mã động cơ; dòng không nêu máy khác; hoặc mục hồ sơ đọc từ chính trang đó),
  `other` (trang một máy khác, câu nêu mã máy / động cơ khác), `general` (còn lại). Đọc dòng trang từ `sources/<id>/<n>.md` + dòng bảng đã lưu; khớp theo
  `controllersIn` hoặc chữ NCC ghi (`text`, ≥ 5 ký tự). Nhớ theo trang (một lần / trang).
- `config-bot.mjs`: `ctlOffersOf` (một chỉ mục / danh sách NCC); `candidates` (`offers` / `ctlUsed` / `ctlAll`); catalog.md; `check` (`hasController`, `ctlUse`,
  `ctlAs`, `controller.used`, `ctlSrcOffer`, `offersMain` / `usedBy`, `ctlCands` tầng 2, `ctlTwinOf`, `ctlNameRestore` / `ctlNameApply`, alias MK2 / MK3);
  `composeConfigs` (`offersOn`, `ctlMakeOrder(…, forEngine)`, bỏ tầng askBy, dòng NCC chào làm dòng của NCC trong `suppliers`); `wholeSupplier`; `rfqOf`.
- `config-prompt.md`: agent chỉ ghi "NCC chào" khi bộ đúng máy; câu chung ghi "có dùng"; code đặt tên theo tờ.
- Web `index.html`: `cfgCtlSubHtml` (dòng phụ `.cfgctlsub`), chip `.cfgused`, chip fromMaker "NCC có dùng, chưa rõ cho máy này", NCC đề xuất "có dùng …", phương án khác
  `usedBy`, `cfgKind` (bản sao `wholeSupplier`). 360 px: test `web/test/ten-bdk-dung-may.spec.mjs` (dòng phụ dưới tên, không tràn ngang).
- CLAUDE.md: `suppliers/CLAUDE.md` mục mới "Tên BĐK + NCC chào đúng máy" + sửa chỗ luật cũ (Hai bản BĐK, BĐK ghép, đời model); `web/CLAUDE.md` mục thẻ BĐK.

## 2. Test
Mới: `suppliers/ten-bdk-dung-may.test.mjs` (9: phân loại 4 NCC thật, candidates, cấu hình 1 / 3 / 6 / 7, DSE4520 tờ riêng, không tờ + restore, web kết quả cũ),
`web/test/ten-bdk-dung-may.spec.mjs` (2). Test cũ sửa vì khoá luật đã bị thay (lý do ghi trong mã):
- `ctl-twin.test.mjs`: voltgent thật ghi DSE7420 ở dòng Perkins P900-1 (máy khác) → bản thử thêm DSE7420 vào dòng VB825-5; bản sao "Deepsea 7320" mang tên DSE7320 MKII
  (+ `asked`); THÊM test dữ liệu thật: không sinh bản, không offeredMain.
- `composed.test.mjs`: N2 (dòng E1 ghi DSE6120); test 13 (mục [3001] là câu chung → tờ hãng + "có dùng"; ca dòng QSB5-G3 ghi bộ → chào);
  "PR 3b N2" (askBy) và "PR 4 R3" (câu bậc cao hơn) THAY bằng hai test luật mới (restoreComposed vẫn giữ askBy của kết quả cũ).
- `bdk-ghep-dieu-kien.test.mjs` (đời model: dòng của máy ghi bộ; + ca câu chung), `cand-disp-c.test.mjs` (+50 "NCC có hồ sơ" → 0 điểm "có dùng"),
  `cand-sync.test.mjs` (dòng xưởng lắp ráp ghi DSE7320), `config-accuracy.test.mjs` (offeredMain → usedBy; + ca header bảng ghi bộ),
  `ctl-req.test.mjs` (lọc theo `asked.model`), `cfg-kind-web.test.mjs` (+ ca `used`), `spec-readers.test.mjs` (xếp loại ctl-offer.mjs),
  `fixtures/runs/*.expected.json` (6 lượt hồi quy: chỉ tên BĐK đổi, vd "Deepsea 6120" → DSE6120 MKIII, HGM6110 → HGM6110N).
CI: suppliers xanh, server xanh. web: lượt cuối 1 test `mobile.spec.mjs:21` (danh sách gói, không đụng PR) đỏ, máy cloud 10/10 xanh, lượt trước cùng mã xanh → ngẫu nhiên.
Trên main còn `requests.spec.mjs:46` (bộ chọn Xuất xứ một dòng, #1576) đỏ ở CI #1576 trước khi merge; PR này không sửa.

## 3. Đọc tay (86 cặp)
- 14 "câu chung" nằm ngay trên trang của dòng (mỗi NCC một ca): 10 đúng (danh sách / tuỳ chọn / dòng đặc tả trang nhiều máy không nói cả dãy — "không đủ căn cứ");
  4 sai đã sửa: cummins-china-investment [2001] (dòng PDF "C150D5B … PC 1.2" của chính máy; tên ngắn), cat-tianjin [2001] DE65E0 "GCCP 控制面板" (trang một máy,
  catalog.js không đọc GCCP), ade-power [2004] C550D5 "PowerCommand 2.2" (catalog đọc cùng máy hai lần), ade-power [2152] / [2155] (trang riêng [2004] cấp oan cho máy khác cùng QSZ13-G10).
- 40 "máy khác" (mỗi NCC một ca: ade-power, airman, aksa, allam, aosif, cat-tianjin, cps, denyo, dingbo, eastern-lion, elcos, electra-molins, energy-gruppi, fdk-energy,
  fudiankang, generatordieselchina, hosem, huali, jcb, kaichen, kingway, lance, lepron, longkai, mahindra, powerco, powerlink, senci, shanhua, sinogen, stephill,
  sunkings, superwatt, tecgen, voltgent, westinpower, wintpower, yihua…): 40 / 40 đúng là câu của trang / dòng máy khác hoặc câu chung.
- 22 "chào" (trang riêng / cả dãy): 17 đúng; 4 là danh sách lựa chọn trên trang riêng (Q1); 1 sai đã sửa (stone-power [107] tiêu đề trang một máy 450 kVA).
- 10 ca dò lỗi (IB2600603983 cấu hình 1 / 3 / 6 / 7, generatordieselchina [104] / [115], bobig dòng "Weichai 800KW … with DSE6120" ở trang máy khác…).

## 4. Cấu hình ghép
Mọi cấu hình đổi, ghép gốc ↔ nhánh theo động cơ (`ten-bdk-dung-may-ghep.tsv`):
- 1.229 động cơ vào + 1.223 ra danh sách ghép, 182 chỉ đổi số G: `composeConfigs` chọn / xếp động cơ theo 30 dòng ứng viên (`fixFirst`, `fixNoAlt`, `altRow`,
  `composedCount`) — 30 dòng đổi theo điểm BĐK nên tập động cơ đổi theo.
- 142 bỏ tầng "NCC khác của lượt chào" (askBy) → tờ hãng (+ câu "NCC X có dùng …, chưa rõ cho máy này" khi có); 124 NCC có dòng động cơ ghi BĐK trong câu không
  cho máy này → tờ hãng; 7 NCC khác có dòng động cơ chào cho máy này thay NCC ghi câu chung (vd IB2400183459 2506C-E15TAG2: bobig DSE4520 → tide-power DSE6120);
  1 thứ tự hãng đổi (vế 1 `ctlMakeOrder` chỉ đếm bộ chào cho máy đó: IB2400482562 4M06G6D0/S InteliGen 4 → DSE7510).
- 337 chỉ đổi thứ tự NCC (NCC chào cho máy này lên đầu / dòng NCC đó làm dòng của cấu hình).
- 34 đổi đầu phát: `altPoolOf` xếp kVA rồi thứ tự dòng ứng viên, thứ tự dòng đổi theo điểm (cùng mức kVA đầu phát khác lên trước); không phải luật BĐK.
- 31 chỉ đổi số "bỏ N bộ" trong câu lý do (bảng "thấp nhất đủ" lấy BĐK có datasheet của 30 dòng); 30 câu "chào" → "chào cho máy này"; 25 thêm câu "có dùng".

## 5. Tệp
`ten-bdk-dung-may.tsv` (cặp NCC + BĐK: ncc, n, dòng, động cơ, bộ, loại, n bằng chứng, câu, số lượt), `ten-bdk-dung-may-top30.tsv` (mọi dòng top 30 đổi + giải thích),
`ten-bdk-dung-may-ghep.tsv` (mọi cấu hình ghép đổi + giải thích), `ten-bdk-dung-may-luu.tsv` (22 Gợi ý đã lưu). Script đo ở phiên (không commit): do-ctl.mjs
(top 30 như do-gop + catalogMd({ compose }) như prep), so-ctl.mjs, cap.mjs, recheck.mjs. Phần ghép chạy trên bản sao cây có `officialOfSource` nhớ kết quả (chỉ để nhanh, đã
so 3 lượt: đầu ra y hệt).
