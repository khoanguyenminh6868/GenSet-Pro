---
name: config-suggest-xuat-xu
description: "Gợi ý cấu hình: xuất xứ, thương hiệu ↔ nơi sản xuất, nhóm G7 / G20 / EU / OECD, đồng bộ thương hiệu, HSMT nêu đích danh hãng (tách từ config-suggest 16/12/2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-16T04:18:07.309Z
---

Tách từ [[config-suggest]] (và hai dòng của [[config-suggest-bo-phan]]) ngày 16/12/2026. Bộ phận khác: [[config-suggest-bo-phan]]. Ngoại lệ từng ca: `genbid-work\dieu-phoi\nghiem-thu\quyet-dinh-khoa-goc-2026-12-07.md`.

## Nhóm nước, lọc NCC
- Web mặc định "Tất cả"; "Tất cả" và yêu cầu từ Sync thì đọc HSMT: thấy G7 / G20 → nhóm đó; chọn tay giữ nguyên. Nhóm g20 KHÔNG gồm Trung Quốc. HSMT cho phép EU cùng G7 / G20 → mở thêm EU (chỉ đọc từ HSMT).
- HSMT đòi G7 / G20 cho cả tổ máy → NCC ở nước thuộc nhóm; chỉ đòi ở bộ phận → lọc hãng bộ phận theo nhóm, NCC ở Trung Quốc. Không đòi → chỉ NCC Trung Quốc, động cơ hãng TQ đáp ứng ngang thì đứng trước. Loại NCC Việt Nam và tổ máy hãng / xuất xứ VN.
- G7 / G20 mà HSMT không nêu hãng → mỗi hãng giữ chỗ trong ứng viên. Baudouin tính G7 (Pháp). Deutz KHÔNG tính G7 / G20 / EU. Loại động cơ TQ sản xuất theo giấy phép.
- Khoa 15/12/2026: HSMT ghi "G7, OECD, NICs" hay "OECD/G20" = nhóm mở rộng, không lọc chặt G7; đòi hãng TỔ MÁY G7 thì xưởng TQ dùng động cơ G7 vẫn không nhận. Máy ngoài G7 ở gói này chấm "cần xác nhận" (chưa có danh sách OECD / NICs có nguồn).

## Codex review xuất xứ (Khoa 09–10/12/2026)
- Khoa 09/12 "làm hết như đề xuất": HSMT ghi "tổ máy G7 / động cơ G20" → tách đúng phạm vi từng phần (R230); đọc xuất xứ cả chương webform (R240); ngoại lệ NCC Trung Quốc chào động cơ ngoại phải chứng minh chính NCC đó chào động cơ (R244); dòng chào không kiểm được nguồn → không "Đạt" xuất xứ tổ máy (R250); "không đạt" mà câu trích không có trong nguồn → "Chưa rõ" (R249); HSMT ghi kVA + kW → lọc cả kW prime (R237). R246 để sau.
- Baudouin (09/12, R306): model Baudouin mà NCC ghi hãng "Weichai" / 潍柴博杜安 → KHÔNG "Đạt G7", để "cần xác nhận" (vẫn không loại); chỉ dòng ghi "Baudouin" mới tính G7.
- Khoa 10/12 duyệt sửa R230: dòng dưới mục tổ máy nêu "động cơ" / "đầu phát" thì luật thương hiệu / nhóm nước tính cho bộ phận đó, không cho NCC tổ máy (IB2500360458); dòng "Thương hiệu bộ điều khiển … G7" dưới mục tổ máy cũng tính cho BĐK (#1459). R265 GIỮ (chủ ý thiết kế). R236 / R229 / R232: [[config-suggest]].

## Thương hiệu ↔ nơi sản xuất
- Phân biệt THƯƠNG HIỆU và NƠI SẢN XUẤT (Khoa 16/11, áp cả động cơ, đầu phát, BĐK): HSMT đòi thương hiệu / "nhà sản xuất, nhãn hiệu G7, EU" → đạt theo thương hiệu nguồn ghi, ghi chú "nơi sản xuất cần CO" (Khoa 21/11). HSMT đòi NƠI SẢN XUẤT: dòng ghi nhà máy TQ (DCEC, CCEC, SME, Perkins China, MTU Yuchai, "Stamford (China)", 无锡斯坦福, 福州利莱森玛) → không đạt; ghi hàng nhập / nhà máy G7 → đạt; không ghi → giữ, "cần xác nhận nơi sản xuất". Dòng ghi rõ nhà máy TQ của hãng ngoại tính là sản xuất tại Trung Quốc.
- Nơi sản xuất mặc định: DSE Anh; DEIF Đan Mạch; Woodward easYgen Ba Lan; AvK Romania (EU); Datakom Thổ Nhĩ Kỳ; ComAp Séc (EU); Stamford / Leroy-Somer / Mecc Alte "có thể tính xuất xứ là G7" (Anh / Pháp / Ý) trừ dòng ghi rõ nhà máy TQ (Khoa 16/11).
- Nơi sản xuất đầu phát: Leroy-Somer trên tờ nhà máy Phúc Châu, Stamford trên tờ stamford-avk-china = Trung Quốc (20/11). Stamford S4–S7 (NCC chào hoặc chọn theo hãng) ở gói đòi NƠI SẢN XUẤT → "chưa rõ, cần NCC xác nhận CO"; gói chỉ đòi thương hiệu vẫn đạt (Khoa 21/11).
- Dòng NCC tự ghi nơi sản xuất ngoài nhóm (India, "PERKINS CHINA", "CUMMINS (CCEC CHINA)", ô riêng "CHINA" dưới cột đúng là nơi SX động cơ) → LOẠI ở gói G7 / EU kể cả gói chỉ đòi thương hiệu; 潍柴博杜安 / Weichai Baudouin không loại (chấm G7 theo R306 ở trên); gói G20 không loại dòng ghi nhà máy TQ; ô hai nơi ("UK/INDIA", "JAPAN OR CHINA") → giữ, "cần xác nhận nơi sản xuất" (Khoa 22/11). Chỉ chữ ở chính dòng, không suy từ mã; đừng đề xuất lại "giữ + cần xác nhận" cho India / nhà máy TQ.

## Đồng bộ thương hiệu
- Gói đòi đồng bộ thương hiệu (~6 %): code tự thêm yêu cầu, kiểm theo họ hãng (Stamford / PowerCommand = Cummins, Perkins / FG Wilson = Caterpillar, SDMO = Kohler); chỉ bộ phận câu đồng bộ nêu mới phải cùng hãng (không ghi động cơ thì không đòi; còn một bộ phận thì không đòi gì); NCC ngoài Trung Quốc ĐƯỢC vào danh sách (Khoa 22/11).
- Khoa 12/12/2026: HSMT ghi mỗi bộ phận một dòng: cùng đòi một điều thì GHÉP thành một yêu cầu; động cơ và đầu phát đòi khác nhau (vd. động cơ G7, đầu phát G20) thì TÁCH, mỗi bộ phận chấm theo yêu cầu của nó.
- Khoa 13/12/2026: "Máy phát điện và động cơ … đồng bộ cùng một hãng" và "nhà sản xuất tổ máy thiết kế, lắp ráp / lắp đặt đồng bộ" LÀ đòi đồng bộ; "thiết kế và bảo hành bởi 1 nhà sản xuất" thì KHÔNG. "sản xuất và bảo hành bởi một hãng duy nhất" LÀ đòi đồng bộ cả các bộ phận nêu tên; câu cho CHỌN một trong nhiều cách thì KHÔNG.
- Khoa 13/12/2026: câu chỉ đòi các bộ phận cùng hãng với nhau, KHÔNG nêu hãng tổ máy: xưởng TQ bán động cơ + đầu phát cùng hãng vẫn ĐẠT. Một dòng vừa thương hiệu G7 vừa xuất xứ ASEAN → chỉ lấy thương hiệu G7. Gói nhiều cỡ, hoặc nhiều phần cùng cỡ, đòi khác nhau thì đọc riêng từng cỡ / phần.

## HSMT nêu đích danh hãng / model tổ máy
- Tổ máy lắp ráp chỉ dùng động cơ hãng đó = "tương đương" + cảnh báo; thương hiệu cấp phép → "cần xác nhận"; bật `GENBID_NAMED_SELLER=1` mọi máy bot (chỉ có trang bên bán → giữ, "nguồn bên bán, chưa xác minh", tối đa "chưa rõ") (17/11).
