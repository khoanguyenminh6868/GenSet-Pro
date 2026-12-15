---
name: config-suggest-bo-phan
description: "Gợi ý cấu hình theo bộ phận: đầu phát chọn theo datasheet hãng, BĐK + mô-đun truyền thông, mã động cơ trùng, tần số, số pha, nhiên liệu (Khoa 19–24/11/2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-15T09:13:59.257Z
---

Tách từ [[config-suggest]] ngày 07/12/2026. Ngoại lệ từng ca (nguyên văn): `genbid-work\dieu-phoi\nghiem-thu\quyet-dinh-khoa-goc-2026-12-07.md`.

## Đầu phát chọn theo datasheet hãng (Khoa 20/11, `nghiem-thu\dau-phat-hang-de-xuat.md`)
- "miễn sao đạt yêu cầu của hsmt thì cứ gợi ý": không cần NCC ghi đầu phát cùng dòng tổ máy. NCC ghi đầu phát KHÔNG đạt → thay bằng đầu phát hãng đạt, ghi NCC chào gì và vì sao không đạt; NCC ghi mà hệ thống không có số → giữ, chỉ thay khi chứng minh không đạt.
- Gợi ý 8 cấu hình (cờ GENBID_COMPOSED, Khoa 09/12): dòng NCC không ghi đầu phát → "chỉ cần BẤT CỨ đầu phát nào đáp ứng yêu cầu HSMT thì ghép vào" (Khoa 09/12 sau khi PR 3c đo 0 / 17 điền vì luật "biết chính xác" quá chặt: 16 ca không có nguồn cùng NCC). Không cần nguồn cùng NCC; đầu phát phải đạt yêu cầu đầu phát HSMT (do agent chấm, không điền sau check); ghi rõ là đầu phát ghép, NCC chưa ghi; không bịa. BĐK ghép (Khoa 13/12 "ok đồng ý", thay luật 09/12): chọn bộ CHỨNG MINH được nhiều chức năng HSMT nhất; NCC chào đúng máy chỉ ưu tiên khi ngang nhau, khác thì vẫn ghi "NCC X chào bộ Y".
- Cờ GENBID_COMPOSED BẬT từ 09/12/2026 (Khoa "bật cờ GENBID_COMPOSED đi", PR #1450): mặc định bật trong mã, chỉ "0" là tắt. Khoa bảo chạy Gợi ý lại IB2600603983, IB2600601829, IB2600620458 bằng cờ bật nhưng rồi "khoan, hết hạn mức" → CHỜ Khoa báo có hạn mức rồi mới gửi (script gửi configreq qua ingest có sẵn, xem sổ).
- So kVA ở cột chạy liên tục (Continuous, cấp H / 125 K / 40 °C, đúng tần số, 3 pha), không dùng Standby. Không phạt điểm cấu hình dùng đầu phát chọn theo datasheet hãng. Kết quả ghi rõ "đầu phát chọn theo datasheet hãng, NCC chưa chào" ([[khong-viet-au]]).
- HSMT nêu đích danh hãng đầu phát: "Nếu không ghi tương đương thì chỉ chọn hãng đó"; có "tương đương" → hãng khác xếp sau. Nêu model kèm "hoặc tương đương" mà code chọn model khác đạt → check Model đạt.
- Nơi sản xuất đầu phát: Leroy-Somer trên tờ nhà máy Phúc Châu, Stamford trên tờ stamford-avk-china = Trung Quốc (20/11). Stamford S4–S7 (NCC chào hoặc chọn theo hãng) ở gói đòi NƠI SẢN XUẤT → "chưa rõ, cần NCC xác nhận CO"; gói chỉ đòi thương hiệu vẫn đạt (Khoa 21/11).
- Suy giảm theo nhiệt độ (45 °C ↔ tờ 40 °C): tìm hệ số của hãng, không có thì "chưa rõ"; bảng suy giảm TAL "040…049" KHÔNG áp cho TAL-A (21/11).
- Bổ sung dữ liệu Mecc Alte (ECO / NPE) + Stamford trên 750 kVA bằng Firecrawl; Marathon để lại.

## Điều tốc (Khoa 14/12/2026, #1698)
- Common rail / EUI / EUP mà ô điều tốc trống = điện tử, màn hình không ghi "suy ra"; GAC / 电控 / ECU = điện tử ở mọi bước. Bơm cơ KHÔNG suy ra cơ khí.
- Một NCC ghi cả hai loại cho cùng mã = "cần xác nhận", 0 điểm. Các NCC trái nhau thì theo tờ hãng đúng mã. Perkins 1103A / 1104A = "cơ khí, tuỳ chọn điện tử".
- Khoa 15/12: loại điều tốc lấy theo DÒNG CHÀO của NCC, trừ NCC mà mỗi trang chỉ ghi một loại. 2806C-E18TAG1A = điện tử; 4Z3.0-G12, 4BTAA3.3-G14 = cơ khí.

## Điện áp, chia chỗ (Khoa 15/12/2026)
- Bản khớp điện áp HSMT +5, lệch −5, áp cho MỌI NCC; nhóm cố định {380, 400, 415, 416}, {220, 230, 240}, 440 riêng (Khoa 15/12, thay "lệch ≤ 10 %"); một dòng HSMT nêu hai mức khác nhóm ("400 & 440 VAC") thì không chấm. HSMT một pha mà dòng chỉ ghi "400/230 V", không rõ pha: 0 điểm (#1717).
- HSMT ghi "G7, OECD, NICs" hay "OECD/G20" = nhóm mở rộng, không lọc chặt G7; đòi hãng TỔ MÁY G7 thì xưởng TQ dùng động cơ G7 vẫn không nhận. Máy ngoài G7 ở gói này chấm "cần xác nhận" (chưa có danh sách OECD / NICs có nguồn).
- Đầu phát phải đủ công suất ở MỌI điện áp HSMT nêu, không chỉ một điện áp.
- Chia chỗ (#1703): dòng lặp cùng NCC nhường NCC khác, nhưng máy ĐẠT tỉ số nén thì không nhường.

## Ghép đầu phát khi dòng NCC không ghi (Khoa 14/12/2026, #1690 / #1697)
- Code tự điền khi AI bỏ trống, kể cả dòng ngoài 30; đầu phát phải đủ công suất của CHÍNH dòng. Dòng 3 pha chỉ ghi kW: kVA = kW / 0,8 CHỈ để chọn, không lưu / hiện như số nguồn. "40 kVA" không nói mức: đầu phát từ 40 kVA.

## Bộ điều khiển + mô-đun truyền thông (Khoa 20–21/11, `nghiem-thu\bdk-mo-dun-de-xuat.md`)
- Chấm và xếp theo cặp tốt nhất; cặp khác không có "không đạt" hiện dòng "Phương án khác đạt tương đương" trong cùng cấu hình, không chiếm chỗ.
- Cổng Ethernet của mô-đun (DSE890 MKII) ĐƯỢC tính đạt mục "Ethernet" của HSMT, ghi chú nằm trên mô-đun (20/11 "có", thay câu trước); RS232 / RS485 / USB / BMS chỉ từ BĐK, TRỪ ComAp khi manual của chính bộ nêu tên mô-đun cắm (14/12: đạt, ghi chú nằm trên mô-đun); 4G / Internet / GSM / SMS / giám sát từ xa tính theo mô-đun.
- "BMS" trơ → đạt khi nguồn ghi BMS / building management, hoặc Modbus / BACnet / SNMP kèm "BMS qua Modbus/SNMP, cần NCC xác nhận" (vào RFQ). Mục "Cổng kết nối với hệ thống kiểm soát từ xa" không nêu chức năng → đạt khi có RS485 / Modbus, Ethernet, hoặc ghép mô-đun 4G (21/11).
- Chức năng nhờ mô-đun hệ thống tự thêm là đạt (`viaModule`), nhãn "Mô-đun chọn theo tài liệu hãng, NCC chưa chào" + dòng RFQ chào kèm mô-đun. Code kiểm chữ chức năng con trong câu trích (sửa chấm lỏng). Lưu datasheet BĐK DEIF, Woodward, Datakom, SICES.
- Đưa BĐK theo datasheet hãng mà NCC chưa chào vào, ghi "NCC chưa chào"; bộ chính = bộ thấp nhất đủ yêu cầu (hạ cả bộ hoà đồng bộ khi HSMT không đòi hoà); bộ NCC chào đạt dưới nửa mục truyền thông thì không sinh bản NCC chào; làm cả chiều ngược (Khoa 20–21/11). Agent chọn bộ chính và chấm lại (#1009).
- Bản "bộ NCC chào": GIỮ luật cũ (đúng loại HSMT đòi + ≥ nửa mục truyền thông); Khoa 21/11 rút lại điều kiện "chỉ sinh khi đã chấm được" ("nếu không sẽ mất DSE7420"): đừng đề xuất lại khi chưa có manual bộ NCC chào.
- Bản sao "BĐK NCC chào" (ctlTwin): luật chấm BĐK mới (việc C, `nghiem-thu\ctl-hsmt-de-xuat.md` câu 9) chấm LUÔN các nhóm ngoài truyền thông, không đổi cách sinh bản sao (Khoa 07/12 "làm 2"). NCC ghi model không đời (DSE7320 trơn) → chấm bằng doc đời có số (MKII) nhưng chỉ "cần xác nhận đời", không đạt.
- **Tên BĐK + "NCC chào" (Khoa 13/12/2026 "sửa cả 2 điểm, áp cho mọi gói"):** (1) tên chính LUÔN là model có tờ chứng minh (DSE7320 MKII); chữ NCC ghi xuống dòng phụ "NCC X ghi DSE7320, cần hỏi đời"; model có tờ riêng đúng đời (DSE4520) giữ theo tờ của nó. (2) Chỉ là "NCC chào" khi dòng / trang của ĐÚNG máy đó ghi; câu về máy khác không tính, câu chung của NCC → "có dùng, chưa rõ cho máy này". **Why:** IB2600603983 top 1 lấy DSE7320 từ câu nói về máy MTU 2000 kW của generatordieselchina.
- **Cấu hình ghép (Khoa 13/12/2026 "ok đồng ý"):** chọn BĐK CHỨNG MINH được nhiều chức năng HSMT nhất. HSMT không đòi gì về hãng tổ máy thì xưởng TQ vẫn được. Luật "đúng máy" chỉ đổi CÁCH GHI, không đổi điểm ứng viên (điều phối quyết ở #1584: đưa vào điểm thì top 8 chỉ còn giống 48 / 1.132 lượt); không chỉnh luật để ép một máy lên hạng 1.
- **Mục đích cấu hình tạo thêm (Khoa 08/12):** để có cấu hình ĐÚNG NHẤT với HSMT. Kết quả Gợi ý (Khoa 08/12, sửa lại ý "3 ghép + 5 NCC"): 8 cấu hình ĐÚNG NHẤT với HSMT, KHÔNG bắt buộc là model có sẵn của NCC (ghép từ datasheet động cơ + đầu phát + BĐK được); có model NCC sẵn thì tốt (ưu tiên khi ngang nhau). Đặc tả `nghiem-thu/goi-y-8-cau-hinh.md`; Khoa 08/12 duyệt câu 1–5 như đề xuất: (1) cùng mức đúng HSMT thì NCC trọn bộ đứng trước + chip; (2) bằng chứng động cơ đủ công suất = có dòng NCC dùng động cơ đó ở cỡ máy của gói (không quy đổi kWm × hiệu suất); (3) cấu hình ghép ghi "chưa NCC nào chào trọn bộ" + ≤ 3 NCC có dòng cùng động cơ để hỏi chào; (4) ghép dựng ở prep cho agent chính chấm, bản sao / đổi bộ phận sau check → agent nhỏ chấm mục mở, scoreOf bỏ mục "chưa chấm"; (5) khối lượng / kích thước / độ ồn tổ máy ghép = "cần NCC xác nhận". Câu 6–7 (Khoa 08/12 ok đề xuất tối ưu): (6) trần hãng / động cơ MỀM, áp chung ghép + NCC — cấu hình vượt trần vẫn giữ nếu cấu hình thay chỗ nó có thêm "không đạt", và danh sách dưới 8 (không ai thay chỗ) thì GIỮ cấu hình vượt trần (Khoa 08/12, #1372); (7) số cấu hình ghép ĐỘNG: đã có ≥ 8 cấu hình NCC trọn bộ 0 "không đạt" (ước từ ứng viên) thì dựng 2, thiếu thì dựng bù tới tối đa 8, mỗi cấu hình một động cơ khác, chỉ động cơ có bằng chứng công suất; đo thời gian thật 2–3 gói trên máy Khoa trước khi chốt mức tối đa. Khoa 08/12 duyệt BỎ cấu hình tạo sau check (không dùng agent nhỏ chấm lại): bỏ bản sao "BĐK NCC chào" (ctlTwinOf) — ghép ưu tiên BĐK NCC chào thay; "BĐK thấp nhất đủ" (ctlLowTwinOf) → ghi chú trên thẻ, không chiếm suất; makerAltFix đưa lên prep — cấu hình NCC giữ đầu phát NCC chào + "không đạt theo tờ hãng", bản sửa là cấu hình ghép. Mọi cấu hình trong 8 do agent chính chấm.
- ATS: chỉ đòi bộ AMF (DSE7320 / 7420, bỏ 7310 / 7410) khi HSMT nói rõ BỘ ĐIỀU KHIỂN MÁY PHÁT phải giám sát lưới / điều khiển ATS; tủ ATS riêng hay gói bảo trì thì không (Khoa 20/11 "ATS: 1"). Luật ATS chỉ kiểm LOẠI bộ.
- HSMT nêu đích danh BĐK mà cấu hình không có → không đạt (18/11); từ 13/12 bị bỏ khỏi danh sách, xem [[config-suggest]].

## Mã động cơ trùng (Khoa 20/11, `nghiem-thu\ma-dong-co-trung-de-xuat.md`)
- Ô hai mã "X (Y)" / "X / Y" → TÁCH hai bản ghi, dòng NCC tính cho cả hai mã ("gộp đi, cần rà soát lại tất cả các dòng nào giống nhau của tất cả các nhà cung cấp"). Ngoại lệ: ô hai mã khác dung tích kiểu "TAD1650GE(1345GE)" và ô "A 或 B" → không cho bản ghi động cơ, giữ đầu phát (21/11 "A").
- Perkins đuôi " L" và Cummins đuôi "(M)" để riêng; "Derate" / "Switchable" gộp vào mã gốc; đọc "India" / "UK" trong ô động cơ làm nơi sản xuất (làm sau). Lớp không cần hỏi (công suất / tên hãng / nơi SX dính mã, khác mỗi ngoặc) sửa thẳng ở `web/catalog.js`.
- Dấu `^` Baudouin / Weichai: tách khoá riêng; `candidates` mượn số xi lanh / dung tích / đường kính của khoá sinh đôi CHỈ ĐỂ LOẠI, tần số tính chung, điểm không mượn (Khoa 21/11 "M").

## Tần số, số pha
- Động cơ chỉ có dòng tần số kia (Baudouin "/6" = 60 Hz) → loại khi HSMT đòi tần số còn lại. Chỉ LOẠI khi chính dòng ghi tần số trái gói, hoặc mã / tờ hãng trong repo cho thấy trái gói; dòng không ghi mà NCC khác chỉ có 60 Hz → GIỮ, "cần xác nhận tần số" (24/11). Bảng hai tần số không cho tần số. Mọi dòng bị loại có why nêu căn cứ.
- KHÔNG đối xứng (Khoa 24/11 "ok loại"): gói 60 Hz thì dòng không tự ghi tần số mà động cơ chỉ có dòng 50 Hz vẫn LOẠI.
- Mã Baudouin có "^" (ESP): gói đòi prime thì loại, gói dự phòng giữ; "áp cho mọi mã" có "^" (Khoa 23/11). Weichai E200 / E201 KHÔNG mã hoá thành quy ước tần số (24/11). NCC ghi tần số trái tờ hãng: giữ dòng, "cần xác nhận tần số", danh sách tường minh, chưa làm luật chung (23/11).
- Một pha (Khoa 24/11): đọc "một pha" từ tiêu đề bảng của chính dòng; gói đòi ba pha thì loại, không ghi pha thì "cần xác nhận số pha"; không suy pha từ điện áp / công suất. Gói đòi một pha: loại dòng có căn cứ ba pha, còn lại "cần xác nhận". Đuôi "-1P" / tên trang "Single Phase" là căn cứ dự phòng khi dòng không có thông tin pha khác ("nếu không kiếm được thông tin ở đâu… thì cứ tính có"); ca cỡ máy lớn bất thường / tên trang tự mâu thuẫn thì nêu riêng cho Khoa.
- Tờ đầu phát theo số pha (Khoa 09/12, #1387): tờ 3 pha không dùng cho tổ máy 1 pha và ngược lại. Tờ ghi CẢ HAI số pha (Leroy-Somer TAL / LSA in chung bản 3 pha + "dedicated single-phase"; genlitec, kwise) → đặc tính khung (cách điện, IP, overspeed, kích từ) dùng cho mọi tổ máy; công suất lấy đúng cột 3 ph. / 1 ph. theo tổ máy; THD ("between phases") và điều chỉnh áp chỉ dùng cho tổ máy 3 pha (tờ không ghi đề mục pha cũng coi là 3 pha); vreg phần "Dedicated single-phase" KHÔNG dùng cho tổ máy 1 pha (Khoa 09/12).
- Ổn áp / ổn tần (Khoa 15/12, nghiem-thu/on-ap-on-tan.md): số của chính dòng / tờ tổ máy thắng; không có thì ổn áp lấy tờ đầu phát kèm AVR (nhiều AVR mà HSMT chặt hơn số lỏng nhất, hoặc tờ tổ máy chặt hơn mọi AVR → "cần xác nhận AVR"), ổn tần lấy lớp G tờ động cơ kèm ghi chú; hai nguồn khác lớp → "cần xác nhận"; `freg` thuộc tổ máy. Chưa chấm điểm ổn tần (droop ±5 % ≠ dải ổn định). Nhận nhãn ISO "Steady-state voltage deviation", "Governing Class ISO 8528 Gx" sau khi xong luật trên.
- Đơn vị / tần số đọc theo tiêu đề của chính bảng con, không suy ngược đơn vị từ độ lớn số (23/11). Luật "prime = 0,8 × standby là đặt nhầm" không áp khi cả hai cột tự ghi đơn vị; mã đầu phát tiền tố hãng này dưới cột hãng khác → hãng "cần xác nhận"; dòng không có model tổ máy vẫn làm ứng viên (23/11).

## Nhiên liệu
- Catalog có trường nhiên liệu (chỉ ghi khi bảng hoặc tên trang ghi rõ; không đủ dấu hiệu thì để trống); Gợi ý có bước kiểm nhiên liệu; HSMT không nêu nhiên liệu → gói diesel, loại khí / xăng / xăng + LPG (Khoa 20/11). Luật đọc mới nhất (01/12): [[chuan-hoa-datasheet]].
