---
name: config-suggest
description: "Gợi ý cấu hình + Tìm NCC (config-bot.mjs): luồng, xếp hạng, xuất xứ / nơi sản xuất, đánh giá thông số, ứng viên, nguồn datasheet hãng; bộ phận ở config-suggest-bo-phan"
metadata:
  node_type: memory
  type: project
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-09T22:57:04.453Z
---

**Luồng:** web `configreq/<TBMT>` → `suppliers/config-bot.mjs run` (agent `claude -p` Opus theo `config-prompt.md`) → `check` kiểm bằng code → `configmatch/<TBMT>`. Code xếp sẵn 30 dòng ứng viên; mọi số / câu trích phải có nguyên văn trong nguồn, sai → "Đạt" thành "Chưa rõ". Yêu cầu theo bộ mã `suppliers/reqcodes.mjs` (thêm mã: dòng `R(...)` đúng thứ tự + test, tăng `REQ_VERSION`). Cách thử, lệnh, bẫy code: `suppliers/CLAUDE.md`. Đầu phát, BĐK, tần số, pha, nhiên liệu, mã động cơ: [[config-suggest-bo-phan]]. Ngoại lệ từng ca (nguyên văn): `genbid-work\dieu-phoi\nghiem-thu\quyet-dinh-khoa-goc-2026-12-07.md`.

## Xếp hạng, số cấu hình
- Thứ tự: số "không đạt" ở động cơ + BĐK (đếm từng chức năng) → không đạt ở đầu phát + tổ máy → có NCC phù hợp → "chưa rõ" → yêu cầu tuỳ chọn (bồn dầu, kích thước, độ ồn) sau cùng. Chưa kiểm = chưa rõ. NCC chào đúng cả động cơ và BĐK lên đầu. Đại lý tại VN KHÔNG là tiêu chí; hàng từng trúng thầu chỉ là tiêu chí cuối.
- Tối đa 8 cấu hình (Khoa 17/11), 2 mỗi hãng động cơ; Perkins, Volvo Penta, Cummins, Mitsubishi chỉ 1; Baudouin 3 (Khoa 20/11 "Sửa lại luật để Baudouin được 3 cấu hình"). Doosan = Hyundai = Daewoo là MỘT nhóm hãng khi áp trần (21/11).
- Cùng động cơ mà khác đầu phát / BĐK (bản NCC chào + bản tài liệu hãng): giữ CẢ HAI, đứng liền, cặp tính một chỗ của trần (Khoa 20–21/11 "vì sao không thể giữ lại cả 2 cấu hình nếu phù hợp?").
- Cấu hình thiếu đầu phát / BĐK: Khoa HUỶ hẳn việc loại (17/11 "không cần làm nữa"); đừng đề xuất lại, kể cả xếp sau / phạt điểm. HSMT có yêu cầu BĐK mà cấu hình không có BĐK → không đạt.
- HSMT có từ đặc thù của một hãng động cơ (bảng `suppliers/engine-traits.json`, chỉ mục `part: engine` + `exclusive`) → chỉ gợi ý hãng đó, bỏ trần 2 cho hãng đó; "hoặc tương đương" → không lọc, chỉ cộng điểm; tên dòng máy (TNV, QSK60, NEF) KHÔNG là đặc thù; từ đặc thù ở yêu cầu BĐK (PowerCommand, EMCP) chỉ đề xuất BĐK đó (Khoa 18/11).
- Biến thể cùng động cơ chỉ gom hậu tố PHIÊN BẢN (BG, E2BG, CHN…), không gom hậu tố công suất (G3 / G4): thông số như nhau chiếm một cấu hình, khác thì giữ biến thể đạt (18/11).
- 7 chỉ tiêu Thảo Nguyên từng bị loại → cảnh báo trên cấu hình hạng 1–3, không đổi thứ hạng ([[quy-tac-luong]]). Nhãn "Công suất chưa xác nhận" trên đầu thẻ khi mục công suất chưa rõ (chỉ hiển thị). Web không in câu trích; có "Chép bảng câu hỏi" (RFQ); câu hỏi làm rõ HSMT chỉ ở tab Phân tích (Khoa 13/12).
- Gói nhiều cỡ máy: mỗi cỡ một agent (tối đa 4), ngưỡng đọc theo khối từng cỡ. Gói dịch vụ không tự Gợi ý.

## Xuất xứ, thương hiệu, nơi sản xuất
- Web mặc định "Tất cả"; "Tất cả" và yêu cầu từ Sync thì đọc HSMT: thấy G7 / G20 → nhóm đó; chọn tay giữ nguyên. Nhóm g20 KHÔNG gồm Trung Quốc. HSMT cho phép EU cùng G7 / G20 → mở thêm EU (chỉ đọc từ HSMT).
- HSMT đòi G7 / G20 cho cả tổ máy → NCC ở nước thuộc nhóm; chỉ đòi ở bộ phận → lọc hãng bộ phận theo nhóm, NCC ở Trung Quốc. Không đòi → chỉ NCC Trung Quốc, động cơ hãng TQ đáp ứng ngang thì đứng trước. Loại NCC Việt Nam và tổ máy hãng / xuất xứ VN.
- Codex review (Khoa 09/12 "làm hết như đề xuất"): HSMT ghi "tổ máy G7 / động cơ G20" → tách đúng phạm vi từng phần (R230); đọc xuất xứ cả chương webform (R240); ngoại lệ NCC Trung Quốc chào động cơ ngoại phải chứng minh chính NCC đó chào động cơ (R244); dòng chào không kiểm được nguồn → không "Đạt" xuất xứ tổ máy (R250); "không đạt" mà câu trích không có trong nguồn → "Chưa rõ" (R249); HSMT ghi kVA + kW → lọc cả kW prime (R237); model Baudouin NCC ghi hãng "Weichai" / 潍柴博杜安 → KHÔNG "Đạt G7", để "cần xác nhận" (vẫn không loại); chỉ ghi "Baudouin" mới G7 (R306). R246 để sau. Khoa 10/12/2026 duyệt SỬA: R236 (bore và số xi lanh lấy cùng một dòng), R229 (chấm so cả số / đơn vị câu trích với câu HSMT, không chỉ "câu có trong nguồn"), R232 (trang tier A nhiều model chỉ lấy câu ứng đúng model), R230 (dòng dưới mục tổ máy nêu "động cơ" / "đầu phát" thì luật thương hiệu / nhóm nước tính cho bộ phận đó, không cho NCC tổ máy; IB2500360458); dòng "Thương hiệu bộ điều khiển … G7" dưới mục tổ máy cũng tính cho BĐK (#1459); R265 GIỮ (chủ ý thiết kế). Khoa 10/12: gói KHÔNG nêu tần số → xếp THẤP máy 60 Hz (mặc định VN 50 Hz), không loại.
- G7 / G20 mà HSMT không nêu hãng → mỗi hãng giữ chỗ trong ứng viên. Baudouin tính G7 (Pháp). Deutz KHÔNG tính G7 / G20 / EU. Loại động cơ TQ sản xuất theo giấy phép.
- Phân biệt THƯƠNG HIỆU và NƠI SẢN XUẤT (Khoa 16/11, áp cả động cơ, đầu phát, BĐK): HSMT đòi thương hiệu / "nhà sản xuất, nhãn hiệu G7, EU" → đạt theo thương hiệu nguồn ghi, ghi chú "nơi sản xuất cần CO" (Khoa 21/11). HSMT đòi NƠI SẢN XUẤT: dòng ghi nhà máy TQ (DCEC, CCEC, SME, Perkins China, MTU Yuchai, "Stamford (China)", 无锡斯坦福, 福州利莱森玛) → không đạt; ghi hàng nhập / nhà máy G7 → đạt; không ghi → giữ, "cần xác nhận nơi sản xuất". Dòng ghi rõ nhà máy TQ của hãng ngoại tính là sản xuất tại Trung Quốc.
- Nơi sản xuất mặc định: DSE Anh; DEIF Đan Mạch; Woodward easYgen Ba Lan; AvK Romania (EU); Datakom Thổ Nhĩ Kỳ; ComAp Séc (EU); Stamford / Leroy-Somer / Mecc Alte "có thể tính xuất xứ là G7" (Anh / Pháp / Ý) trừ dòng ghi rõ nhà máy TQ (Khoa 16/11).
- Dòng NCC tự ghi nơi sản xuất ngoài nhóm (India, "PERKINS CHINA", "CUMMINS (CCEC CHINA)", ô riêng "CHINA" dưới cột đúng là nơi SX động cơ) → LOẠI ở gói G7 / EU kể cả gói chỉ đòi thương hiệu; 潍柴博杜安 / Weichai Baudouin không loại (Khoa 09/12: nhưng ở bước chấm xuất xứ, model Baudouin mà NCC ghi hãng "Weichai" / 潍柴博杜安 KHÔNG tính "Đạt G7", để "cần xác nhận"; chỉ dòng ghi "Baudouin" mới tính G7; việc R306); gói G20 không loại dòng ghi nhà máy TQ; ô hai nơi ("UK/INDIA", "JAPAN OR CHINA") → giữ, "cần xác nhận nơi sản xuất" (Khoa 22/11). Chỉ chữ ở chính dòng, không suy từ mã; đừng đề xuất lại "giữ + cần xác nhận" cho India / nhà máy TQ.
- Gói đòi đồng bộ thương hiệu (~6 %): code tự thêm yêu cầu, kiểm theo họ hãng (Stamford / PowerCommand = Cummins, Perkins / FG Wilson = Caterpillar, SDMO = Kohler); chỉ bộ phận câu đồng bộ nêu mới phải cùng hãng (không ghi động cơ thì không đòi; còn một bộ phận thì không đòi gì); NCC ngoài Trung Quốc ĐƯỢC vào danh sách (Khoa 22/11). HSMT ghi mỗi bộ phận một dòng: cùng đòi một điều thì GHÉP thành một yêu cầu; động cơ và đầu phát đòi khác nhau (vd. động cơ G7, đầu phát G20) thì TÁCH, mỗi bộ phận chấm theo yêu cầu của nó (Khoa 12/12/2026). "Máy phát điện và động cơ … đồng bộ cùng một hãng" và "nhà sản xuất tổ máy thiết kế, lắp ráp / lắp đặt đồng bộ" LÀ đòi đồng bộ; "thiết kế và bảo hành bởi 1 nhà sản xuất" thì KHÔNG (Khoa 13/12/2026). "sản xuất và bảo hành bởi một hãng duy nhất" LÀ đòi đồng bộ cả các bộ phận nêu tên; câu cho CHỌN một trong nhiều cách thì KHÔNG. Câu chỉ đòi các bộ phận cùng hãng với nhau, KHÔNG nêu hãng tổ máy: xưởng TQ bán động cơ + đầu phát cùng hãng vẫn ĐẠT. Một dòng vừa thương hiệu G7 vừa xuất xứ ASEAN → chỉ lấy thương hiệu G7. Gói nhiều cỡ, hoặc nhiều phần cùng cỡ, đòi khác nhau thì đọc riêng từng cỡ / phần (Khoa 13/12/2026).
- HSMT nêu đích danh hãng / model tổ máy: tổ máy lắp ráp chỉ dùng động cơ hãng đó = "tương đương" + cảnh báo; thương hiệu cấp phép → "cần xác nhận"; bật `GENBID_NAMED_SELLER=1` mọi máy bot (chỉ có trang bên bán → giữ, "nguồn bên bán, chưa xác minh", tối đa "chưa rõ") (17/11).

## Đánh giá thông số
- Số trần trong HSMT = mức tối thiểu với thông số càng lớn càng tốt; đường kính / hành trình / kích thước khác số → chưa rõ. Datasheet đời khác → chưa rõ.
- Nguồn mâu thuẫn → "chưa rõ", KHÔNG lấy đa số; ngoại lệ: đúng một tờ hãng đúng mã → theo tờ hãng, trừ khi nguồn khác là NCC của chính cấu hình. Luật số đông (≥ 3 NCC và gấp ≥ 3 lần) chỉ cho dung tích / số xi lanh / hãng: [[supplier-db]].
- "Chưa rõ" thuộc loại chọn khi đặt hàng / chứng từ → "Xác nhận khi đặt hàng" / "Cần chứng từ" (không bị phạt khi xếp hạng).
- HSMT tự ghi dung sai sau ngưỡng ("≥ 8,5 ± 0,5", "≥ 400 kVA ± 5 %") → tính dung sai vào ngưỡng, mọi ngưỡng (Khoa 21/11); chữ nghi là "+ 1 %" thì không hạ.
- Dung tích so CHẶT, không làm tròn (Khoa 22/11: "Dung tích phải đúng với yêu cầu hsmt"); so bằng số chính xác nhất của nhóm thắng (19/11). Tỉ số nén lệch 0,1 ở chữ số thập phân → loại (22/11); HSMT ghi số nguyên thì 14 ↔ 14,0 ↔ 14,1 ↔ 13,9 là một (`sameCompr`).
- Tỉ số nén HSMT ghi trơ: bước chấm so số chính xác (#981); bước chọn ứng viên LOẠI khi nguồn NCC / bên lắp máy ghi số khác (Khoa 21–22/11 "có loại", không cần tờ hãng). Số xi lanh ghi trơ = CHÍNH XÁC chỉ ở bước chọn ứng viên ("nếu HSMT ghi rõ 6 thì nên loại 12"); bước chấm vẫn coi là tối thiểu (17/11).
- Bố trí xi lanh HSMT nêu → loại dòng ghi kiểu kia; ô của chính dòng mà ≥ 2 NCC khác ghi ngược thì không dùng để loại (22/11); NCC ghi ngược tờ hãng: chỉ giữ dòng khi phía ghi ngược ĐÔNG HƠN phía khớp, hoà thì loại (23/11 "B").
- Cỡ máy HSMT không ghi mức → hiểu là prime; dòng chỉ ghi standby → prime = standby ÷ 1,1 (Khoa 22/11 "A"). Dải công suất ứng viên 100–140 % (120 % trên 30 kVA), cả cấu hình tìm trên internet.
- Quá tải 10 % / 1 h: đạt khi cột ghi Prime / PRP; Continuous (COP) ≠ PRP; quá tải standby giữ chưa rõ.
- Tiêu hao vượt mức HSMT → loại hẳn khỏi ứng viên, không dung sai, chỉ khi nguồn ghi rõ mức tải trùng; dòng không số dùng số tờ hãng động cơ, vượt thì loại, đạt không cộng điểm (22/11). Máy lớn hơn công suất HSMT so thẳng L/h, không quy tỉ lệ (21/11 "loại như hiện tại"). Số ĐỘNG CƠ theo tờ hãng bằng đúng ngưỡng → "đạt", ghi "số của động cơ theo tờ hãng, dung sai ±5 %" (21/11 "Giữ đạt"). HSMT ghi hai số kiểu MRQ / RQ: tiêu hao lấy RQ; công suất "≥ 12 (MRQ); ≥ 12,5 (RQ)" lấy 12 (21–22/11).
- Chấm từ tờ hãng (Khoa 21/11): nhiên liệu / tần số tổ máy được đạt từ tờ động cơ / đầu phát, ghi rõ nguồn; lưu operator manual BĐK vào nguồn, chỉ chức năng có sẵn mới đạt, tuỳ chọn → cần xác nhận; web hiện link PDF / trang gốc của hãng cho bộ phận chọn theo tài liệu hãng (ngoại lệ SHOW_SRC).
- Tờ hãng không ghi model gắn vào model theo tiêu đề tờ, phạm vi HẸP: tờ của chính hãng động cơ, tiêu đề đúng một mã, kiểm chéo toàn bộ fact mới trước merge (Khoa 21/11, 23/11 "làm tiếp").
- Check động cơ "chưa rõ" mà nguồn của cấu hình không ghi: bước chấm ĐƯỢC ghi số bản chuẩn của NCC KHÁC cùng model, kèm tên NCC, "theo NCC khác, cần xác nhận", KHÔNG BAO GIỜ tính đạt (Khoa 07/12 "làm 3", điều tra IB2600601829). **Why:** 6 / 134 mục chưa rõ của gói đó có số trong bản chuẩn mà Gợi ý không đọc. Khi XẾP HẠNG cấu hình, mục "theo NCC khác, cần xác nhận" tính như "chưa rõ" (Khoa 08/12 "ok").
- Bật cờ GENBID_STD_ENGINE KHÔNG giảm "chưa rõ" (cờ chỉ LOẠI ứng viên theo xi lanh / tỉ số nén / dung tích); nguồn "chưa rõ" lớn nhất là thiếu tờ hãng động cơ → cần bổ sung datasheet (Khoa 07/12 giao Codex + Gemini cào phụ).

## Ứng viên
- Hoà điểm: điểm → `gap` cỡ máy → băm FNV-1a (NCC, động cơ, đầu phát) (Khoa 21/11 "A"; không xếp theo tên NCC, không giấu ưu tiên verified trong phá hoà).
- Luật B (Khoa 21/11 "Ok merge luật B đi"): giữ 5 dòng hạng 1–5 cũ, mỗi model giữ tối thiểu 2 NCC khác nhau trước khi nhường chỗ cho model mới, áp cả nhóm `CN_ROWS`. Luật A (+40 cho dòng có datasheet hãng) TẮT mặc định (`GENBID_CAND_A=1`).
- Gợi ý lại KHÔNG giữ dòng ứng viên lượt trước; giữ kết quả Tìm NCC và cấu hình internet (trang lưu ở `genbid-work\config-web\`). Bắt lỗi đọc ngưỡng HSMT có hệ thống: `suppliers/hints-audit.mjs`.
- Tổ máy không mã động cơ KHÔNG nối vào Gợi ý (chỉ hiện ở hồ sơ NCC); không nối kiểu "trừ điểm" (21/11). Bảng dọc không ghi mã động cơ KHÔNG đọc, đừng hỏi lại; chặng 2 (model tổ máy ở tiêu đề trang) làm (21/11).
- Đầu phát tự gắn nhãn NCC (eastern-lion EL, `OWN_BRAND_ALTS`): không +40 "tra được đầu phát"; HSMT nêu đích danh vẫn +80 (20/11).
- **Tìm NCC:** CHỈ Claude; NCC mới trùng cấu hình có sẵn → gắn vào, không thì cấu hình mới; không chạy lại cả Gợi ý. Nút trên cấu hình: Xoá, Tìm nhà cung cấp.

## Khoa bảo bỏ, đừng hỏi lại
- Đầu phát mã TQ (S5L1D-H41); đưa giao hàng / MAF / giá vốn vào xếp hạng; xin datasheet từ đại lý; bổ sung bảng cho NCC chưa có dòng bảng; thử Sonnet thay Opus cho Phân tích / xếp gói; luật "chỉ loại khi nguồn hãng hoặc ≥ 2 nguồn"; ứng viên 30 → 50 dòng; nới luật tần số thứ hai; đổi thứ tự / trần CN_ROWS ↔ PER_SUPPLIER (19/11).
- Bỏ 16/11: "code điền sẵn check"; tải tay datasheet Perkins / Cummins -G2; chạy Đối chiếu HSDT một gói thật; chạy lại Gợi ý IB2600601812 + datasheet ComAp AMF9; tài liệu đầy đủ Deep Sea để lập bảng chức năng BĐK.
- Chưa chốt với Khoa: đại diện hãng tại VN / MAF, ISO / prototype có tính vào xếp hạng không; hàng trúng có nên đưa lên không.

## Ca kiểm IB2600603983 (Khoa 20/11)
Cấu hình đúng: Baudouin 6M31G825/5 + Leroy-Somer LSA 49.3 M8, AREP + AVR D350 (hoặc PMG + D350; ngắn mạch 300 % / 10 s) + DSE7320 MKII kèm DSE890 MKII. Phân tích: `genbid-work\dieu-phoi\dau-vao\ib2600603983\phan-tich.md`.

## Nguồn datasheet hãng
- Wintpower: wintpower.com/uploads/<model>.pdf. Stamford: stamford-avk.com/alternators/stamford/<frame> (HCI4xx đời mới ≠ HCI444), Ratings Book Ed4. Leroy-Somer: leroy-somer.com/documentation_pdf/6608–6613_en.pdf (TAL); LSA ở moen.nidec.com. Baudouin: baudouin.com.
- Deep Sea: <trang model>/downloads/datasheet (manual 403 → Khoa tải tay vào `C:\Projects\GenSet Pro\Datasheets\`). SmartGen: smartgen.cn/yun/data/download/<tên>_en.pdf. ComAp: /productfile/<id>. Nguồn chính hãng: sdeciepower.com (SDEC), cn.yuchaiie.com (Yuchai).
- Cummins: mart.cummins.com; cummins.com và perkins.com trả 403 → không lách, hỏi Khoa. Không có datasheet theo model: Jet-Power, Bobig, Acepow, Nianfeng. Kho "đã tìm không ra": `genbid-work\web-memo\negative.json` (90 ngày).
