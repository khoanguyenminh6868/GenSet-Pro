# comap-nap-manual: PR 1 tách đời ComAp (14/12/2026); PR 2 nạp kết luận manual: đang làm

## Kết luận PR 1 (#1684, nháp, `fix/comap-tach-doi`, đầu nhánh 1d310669, đã gộp main 8ecd1221)
- Mỗi đời một khoá: InteliGen 500 ↔ 500 G2, InteliGen 200 ↔ InteliGen4 200, InteliGen NTC GC ↔ NTC BaseBox. Tên đầy đủ "InteliGen 500 G2", "InteliGen4 200", "IG-NTC GC", "InteliGen NTC BaseBox" ra đúng tờ (comap 1008, 1009, 1005, 1007). Lỗi cũ lộ ra khi đo: doc "InteliGen 500" trên main chỉ mang số của tờ 500 G2 (42 giá trị), không số nào của tờ 1022.
- Tên trơn: "InteliGen NTC" / "IG-NTC" → GC và BaseBox, cần xác nhận; "InteliGen4" → InteliGen4 200, cần xác nhận; "InteliGen 500" trơn không lấy 500 G2; "InteliGen 200" không lấy InteliGen4 200 (chưa có tờ: 0 dòng).
- AMF25 / AMF20 / "InteliLite AMF25" không ghi đời: không chọn đời nào, kể cả khi chỉ InteliLite 4 có datasheet. Bot: đạt / không đạt về chức năng BĐK → "cần xác nhận" (`ctlGen`, tính như chưa rõ); không đổi tên BĐK theo tờ; không lấy doc bản chuẩn. Trang Danh mục / Tổ máy: liệt kê như nhiều đời, câu nêu ba đời.
- Bộ tra BĐK: thêm chữ ComAp (history log, run hours, Ishort, water temp, 3 ph Gen current, RS 485, monochromatic / TFT, OFF-MAN-AUT, Chrg…), bỏ dòng phủ định. Sửa thêm `lowestCtlRows`: tên trơn ComAp nhiều đời chấm mỗi tờ một dòng (trước gộp dòng mọi đời dưới tên tờ đầu); hãng khác giữ như main (điều phối 14/12).

## Số liệu chính (main e905f0d4 ↔ PR 1)
| Phép | Kết quả |
|---|---|
| CI c584f073, c230af48, 8d1ee391 (verify, trọn bộ test suppliers, quality, web, spec-diff) | xanh; 1d310669 đang chạy |
| verify / quality --check (tự chạy) | 438 bản ghi 0 lỗi / không chỉ số nào xấu đi |
| Bản chuẩn BĐK, mọi giá trị | chỉ khoá ComAp đổi; 131/132 giá trị cũ chuyển nguyên sang khoá mới, 1 là tên model; 51 giá trị mới (tờ 1022, 1007 trước bị che) |
| Top 30 do-gop (990 gói, 1.129 lượt) | giống từng byte, 0 lượt lỗi |
| Bộ thấp nhất đủ (1.426 gói có chữ HSMT, 264 gói nêu truyền thông) | main 8ecd1221 ↔ 1d310669: Deep Sea 0, SmartGen 0 gói đổi; ComAp 16 đổi bộ, 2 đổi mô-đun, 177 đổi chức năng chưa rõ, 39 đổi dòng phụ |
| Màn Danh mục BĐK + Tổ máy | Playwright `danh-muc-bdk-doi`, `to-may-bdk`: đạt (ảnh AMF25 trong phần chi tiết) |

## Câu cần Khoa quyết
1. Bản InteliLite AMF25 / AMF20 SW 1.9 (không số 4) cần TÊN khoá riêng khác "InteliLite AMF25" khi nạp (không thì thành tờ của chính model, trộn đời). Đề xuất: "InteliLite AMF25 (SW 1.9)", chỉ là nhãn nội bộ; NCC ghi "InteliLite AMF25" vẫn "cần xác nhận đời".
2. InteliGen NT GC / NT BaseBox vẫn chung khoá (ngoài phạm vi brief). Đề xuất: tách cùng kiểu khi có manual NT.
3. Mã đặt hàng NCC ghi nguyên ("IG-NTC GC", "IG-NTC-BB") vẫn "cần xác nhận" theo luật tên tắt bdk-ds-4. Đề xuất: giữ.

## Chưa làm
- PR 2 `feat/comap-manual-ket-luan`: chưa bắt đầu mã; chờ quyết 3 điểm ở "Bàn giao PR 2" (cuối tệp), đề xuất giao phiên mới.

---

## Chi tiết PR 1

### Bộ đọc đổi gì
| Chỗ | Đổi |
|---|---|
| `web/catalog.js` CONTROLLERS ComAp | luật riêng InteliGen 500 G2 / InteliGen4 200 / InteliGen NTC GC / NTC BaseBox ĐỨNG TRƯỚC luật chung; mã đặt hàng IG-NTC GC / IG-NTC-BB |
| `suppliers/datasheets/comap.json`, `cn/comap.json` | tiêu đề 1005 "Datasheet: InteliGen NTC GC", 1007 "… BaseBox" (mã đặt hàng in trên tờ); `controllers[]` của comap chạy lại `controllers.mjs comap` (thêm InteliGen 500 từ 1022, 500 G2, NTC GC, NTC BaseBox, InteliGen4 200; thứ tự sắp lại). Chỉ hồ sơ comap: chạy lại hàng loạt lệch 134 hồ sơ |
| `web/spec-std.js` GENERATION, CTL_MANY_GEN | luật tên trơn ở trên; danh sách ba đời của AMF25 / AMF20 |
| `config-bot.mjs` | `ctlNameApply`, `ctlStdApply`, `ctlGenChecks` / `ctlGenRelease` (lũy đẳng), `scoreOf`, `openItemsOf`; `CTL_WORDS`, `CTL_NEG`; `lowestCtlRows` mỗi tờ một dòng |
| `web/index.html` | `catCtlGenStd` / `catCtlGensHtml` / `gsCtlModelHtml`: `many` → liệt kê |

### Từ khoá chữ ComAp bộ đọc chưa nhận (mục 3, 4 của manual-comap.md)
| Chức năng | Chữ thêm | Trên datasheet hiện có |
|---|---|---|
| nhật ký | history log(s), event-based / event driven … history, history … records | 10 khoá ComAp có dòng mới ("Detailed history log with up to 350 records"…) |
| màn hình | monochromatic, TFT, colour display — trừ dòng có external / InteliVision / display unit / StarterKit (màn ngoài) | 8 khoá ComAp; InteliGen 1000 KHÔNG nhận (màn ngoài) |
| ngắn mạch | Ishort, short current | chưa dòng nào trên datasheet (chờ manual PR 2) |
| nhiệt độ nước | water temp | đổi dòng gợi ý 22 model SmartGen ("Metal fixing clips … high temperature environment" → "data (such as water temperature …)") |
| giờ chạy | run hours / run-hours | DSE3110: đổi dòng gợi ý |
| dòng điện ba pha | 3 ph / Gen … current | DKG307 / 309, DSE5510: đổi dòng gợi ý |
| RS485 / RS232 | có khoảng trắng ("RS 485") | — |
| chế độ | OFF-MAN, MAN-AUT(O) | — |
| lỗi sạc | Chrg… | — |
| câu phủ định | dòng "not supported / not available / unsupported" không là dòng chức năng | GC400: dòng mục lục "… Not available for GC315" → "| Controller | USB | RS232 | RS485" |
Ma trận 119 khoá BĐK có dòng × 36 mục `CTL_WORDS` (4.284 ô): 18 ô mới có dòng (đều ComAp), 33 ô đổi DÒNG gợi ý (vẫn có dòng; không đổi số đếm). Danh sách: TSV phép `tu-khoa-ctlLineFor`.

### Bộ thấp nhất đủ (lowestCtlRows, mọi model BĐK × 1.426 gói)
- Đo lại sau gộp main: main 8ecd1221 ↔ nhánh 1d310669. Deep Sea, SmartGen: 0 gói đổi (dòng lẫn bộ chọn). Lượt trước (tách tờ mọi hãng) đổi 48 gói SmartGen HGM9510N → HGM9510; điều phối 14/12 yêu cầu PR ComAp không đổi hãng khác → tách tờ chỉ áp ComAp, test giữ HGM9510N.
- Việc riêng đề xuất (chưa làm): hãng khác cùng lỗi trộn đời. HGM9510 trơn chấm dòng HGM9510 + HGM9510N dưới tên HGM9510N: tách riêng thì HGM9510N chỉ đạt 4/5 ở 7 gói (vd. IB2400113937, IB2400115378, IB2400440994) mà main ghi 5/5; Deep Sea tách thì không đổi bộ chọn.
- ComAp: 234 gói đổi dòng, 195 đổi bộ chọn hay chức năng của bộ chọn. 177 chỉ đổi chức năng chưa rõ (thêm chứng minh màn hình, nhật ký của InteliNano AMF5, InteliLite 4 AMF25 / MRS16; bớt ở InteliGen NT / NTC BaseBox, xem dưới). 16 đổi bộ: InteliGen NT → InteliGen NTC BaseBox (14) / 500 G2 (2), vì dòng "InteliGen NT" trước là InteliGen trơn gộp mọi đời (nay NT chỉ dòng của NT, mất ắc quy / sạc / dừng khẩn / sự kiện vốn của tờ khác; cùng số truyền thông, bộ khác đứng trước). 2 đổi mô-đun: NT 1/1 → NT 1/1 + InternetBridge-NT (cùng lý do). 39 chỉ đổi dòng phụ.
- Chấm yêu cầu BĐK theo luật mới AMF25 / AMF20: không đổi bộ thấp nhất đủ (chấm theo tờ), chỉ đổi check của cấu hình có BĐK NCC ghi AMF25 / AMF20 (19 dòng bảng của NCC: AMF25 11, AMF20 8) → "cần xác nhận đời". Chưa chạy lại lượt bot thật (agent, tốn tiền).

### Top 30
`do-gop.mjs` main e905f0d4 và nhánh (cây làm việc c584f073), cùng bidhist tải 14/12 11:40Z (1.630 doc, 990 gói): `main.json` = `pr1.json` từng byte, 1.129 lượt, 0 lỗi. `candidates` không đọc phần BĐK đổi.

### Màn hình
- Danh mục BĐK, AMF25: "ComAp có 3 đời AMF25 khác chức năng (InteliLite AMF25 (SW 1.9, không có số 4); InteliLite 4 AMF25; InteliLite NT AMF25); nhà cung cấp ghi AMF25, không ghi đời: cần hỏi lại NCC đời nào, không lấy số của đời khác." + mục gập "Số của datasheet InteliLite 4 AMF25"; ô tóm tắt không chọn đời.
- Tổ máy: cùng câu (gsCtlModelHtml); spec `to-may-bdk` đạt.

### Đã kiểm gì, lấy từ đâu
- SHA soát: c584f073 (CI xanh), c230af48 (CI xanh: https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49285676327) (sửa lowestCtlRows, test tự chạy: comap-keys, thu-tu-bdk-ghep, composed, ctl-amf, bdk-ghep-dieu-kien).
- Tự chạy: verify, quality --check, Playwright 2 spec, bản chuẩn BĐK (script tự viết so theo nội dung), ma trận từ khoá, bộ thấp nhất đủ, top 30.
- Script đo ở scratchpad phiên cloud (không commit): `ctl-std-dump.mjs`, `cmp-std*.mjs`, `ctl-words-matrix.mjs`, `low-all.mjs`, `cmp-low.mjs`.

## Bàn giao PR 2 (`feat/comap-manual-ket-luan`, chồng #1684)
Đầu vào: `nghiem-thu/manual-comap-ket-luan.json` (1.706 dòng, 16 model, 15 quyển; trường id, model, sw, muc, chuc_nang, hsmt, ansi, tu_khoa, trang_thai, mo_dun, so_lieu, ghi_chu, manual, trang). Trạng thái: có sẵn 1.446, cần mô-đun 127, tuỳ cấu hình 107, không thấy trong manual 13, không có 9, cần dongle 4.

Điều phối đã chốt (14/12/2026, tin 11:35Z và 12:47Z):
1. "tuỳ cấu hình" như Options → "cần xác nhận", tính chưa rõ, không tự đạt, không trượt. ECU "tuỳ cấu hình" = chỉ khi động cơ có ECU. Hoà đồng bộ InteliLite 4 AMF25 "tuỳ cấu hình" không đạt yêu cầu hoà.
2. Năm dòng ghi_chu "Chưa chắc" (AMF8 / AMF9 công suất ngược, InteliGen 500 Modbus TCP + SNMP, NTC GC màn hình): "cần xác nhận".
3. 21 chỗ trái datasheet: KHÔNG đưa mau-thuan.md lên (có câu nguyên văn ComAp); ghép theo model + chức năng từ bảng "Manual trái datasheet trong repo" của manual-comap.md; riêng InteliGen 500 Modbus TCP / SNMP giữ "cần xác nhận".
4. Khoá "InteliLite AMF25 (SW 1.9)" / "InteliLite AMF20 (SW 1.9)": đồng ý, nhãn nội bộ.
5. Một chức năng nhiều dòng (bảo vệ, cảnh báo, đo, ngõ vào): gộp theo hsmt / tu_khoa; dòng "có sẵn" không che dòng "cần mô-đun" của cổng khác. `tu_khoa` dạng `ctl_words:<từ>` = chức năng chưa có khoá chuẩn.
6. NT GC / NT BaseBox, mã đặt hàng: giữ như PR 1.

Hướng làm đề xuất (chưa làm):
- Nguồn mới trong `cn/comap.json`: mục `manualFindings[]` (hoặc bảng `specTables` n 7001+ có `kind: "manual-conclusion"`), mỗi dòng: model, chức năng, trạng thái, `manual` + `trang`, chữ là lời kết luận của mình ("Kết luận đọc từ manual InteliGen 1000 Global Guide 4.1.0, trang 8: có sẵn"). Không đặt vào `quote`.
- `verify.mjs`: nhánh riêng cho loại này (bắt buộc manual + trang, cấm trường `quote`, trạng thái trong danh sách đóng); luật trích nguyên văn của mọi nguồn khác giữ nguyên.
- Chấm: có sẵn → đạt (chạm đất tuỳ đấu dây: đạt + ghi chú; áp dầu / nhiệt nước / nhiên liệu: đạt); cần mô-đun → như `ctlOption`; cần dongle → cần xác nhận; không có → không đạt; không thấy trong manual → như chưa có thông tin. Nối vào `ctl-module.mjs` (`ctlOptions`) và `controllers-features.mjs` (bản chuẩn).
- Sửa `comap-keys.test.mjs`: dòng chốt InteliLite NT AMF20 / AMF25 có 0 dòng (mục 7 của manual-comap.md).
- Đo lại như PR 1: bản chuẩn BĐK, bộ thấp nhất đủ (`low-all.mjs`), top 30 (`do-gop.mjs`), màn Danh mục / Tổ máy.
