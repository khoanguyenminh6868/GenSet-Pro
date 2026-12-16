---
name: config-suggest
description: "Gợi ý cấu hình + Tìm NCC (config-bot.mjs): luồng, xếp hạng, đánh giá thông số, ứng viên; xuất xứ ở config-suggest-xuat-xu, bộ phận ở config-suggest-bo-phan, nguồn tờ hãng ở nguon-datasheet-hang"
metadata:
  node_type: memory
  type: project
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-16T04:18:55.224Z
---

**Luồng:** web `configreq/<TBMT>` → `suppliers/config-bot.mjs run` (agent `claude -p` Opus theo `config-prompt.md`) → `check` kiểm bằng code → `configmatch/<TBMT>`. Code xếp sẵn 30 dòng ứng viên; mọi số / câu trích phải có nguyên văn trong nguồn, sai → "Đạt" thành "Chưa rõ". Yêu cầu theo bộ mã `suppliers/reqcodes.mjs` (cách thêm mã, lệnh, bẫy code: `suppliers/CLAUDE.md`). Xuất xứ / thương hiệu / nơi SX / đồng bộ hãng: [[config-suggest-xuat-xu]]. Đầu phát, BĐK, tần số, pha, nhiên liệu, mã động cơ: [[config-suggest-bo-phan]]. Nguồn tờ hãng: [[nguon-datasheet-hang]]. Ngoại lệ từng ca (nguyên văn): `genbid-work\dieu-phoi\nghiem-thu\quyet-dinh-khoa-goc-2026-12-07.md`.

## Xếp hạng, số cấu hình
- **Cấu hình KHÔNG ĐẠT bị bỏ khỏi danh sách (Khoa 13/12/2026: "từ này cấu hình nào không đạt thì không được đưa vào danh sách gợi ý nữa")**: có "không đạt" ở bất kỳ yêu cầu bắt buộc nào → không hiện (ghi đã bỏ cái nào, vì sao); "chưa rõ" vẫn giữ. Thay mọi luật cũ "không đạt thì xếp sau, vẫn hiện". Không còn cấu hình nào đạt → AI tự tìm MỘT cấu hình trên mạng (Khoa "có"), xét cả tỉ số nén.
- Vì không đạt là bị bỏ, các ca sau chấm "CHƯA RÕ", giữ cấu hình (Khoa 13/12/2026 "Làm 1 2 3 5"): BĐK có tên / hãng mà chưa có tờ chứng minh (chỉ khi KHÔNG có gì về BĐK mới không đạt); bộ điều tốc các nguồn ghi khác nhau; HSMT nêu đích danh model đầu phát mà cấu hình dùng đầu phát khác (riêng "Yêu cầu khác" Khoa tự gõ nêu model đầu phát thì KHÔNG ĐẠT, Khoa 13/12). Khoa KHÔNG cho chấm lại / đăng lại 22 lượt gợi ý cũ bằng code ("ko làm 4"): lượt cũ chỉ đổi khi Khoa bấm Gợi ý lại.
- Thứ tự các cấu hình còn lại: có NCC phù hợp → ít "chưa rõ" → yêu cầu tuỳ chọn (bồn dầu, kích thước, độ ồn) sau cùng. Chưa kiểm = chưa rõ. NCC chào đúng cả động cơ và BĐK lên đầu. Đại lý tại VN KHÔNG là tiêu chí; hàng từng trúng thầu chỉ là tiêu chí cuối.
- Tối đa 8 cấu hình (Khoa 17/11), 2 mỗi hãng động cơ; Perkins, Volvo Penta, Cummins, Mitsubishi chỉ 1; Baudouin 3 (Khoa 20/11 "Sửa lại luật để Baudouin được 3 cấu hình"). Doosan = Hyundai = Daewoo là MỘT nhóm hãng khi áp trần (21/11).
- Cùng động cơ mà khác đầu phát / BĐK (bản NCC chào + bản tài liệu hãng): giữ CẢ HAI, đứng liền, cặp tính một chỗ của trần (Khoa 20–21/11 "vì sao không thể giữ lại cả 2 cấu hình nếu phù hợp?").
- Cấu hình thiếu đầu phát / BĐK: Khoa HUỶ hẳn việc loại (17/11 "không cần làm nữa"); đừng đề xuất lại, kể cả xếp sau / phạt điểm. HSMT có yêu cầu BĐK mà cấu hình không ghi gì về BĐK → không đạt, bị bỏ.
- HSMT có từ đặc thù của một hãng động cơ (bảng `suppliers/engine-traits.json`, chỉ mục `part: engine` + `exclusive`) → chỉ gợi ý hãng đó, bỏ trần 2 cho hãng đó; "hoặc tương đương" → không lọc, chỉ cộng điểm; tên dòng máy (TNV, QSK60, NEF) KHÔNG là đặc thù; từ đặc thù ở yêu cầu BĐK (PowerCommand, EMCP) chỉ đề xuất BĐK đó (Khoa 18/11).
- Biến thể cùng động cơ chỉ gom hậu tố PHIÊN BẢN (BG, E2BG, CHN…), không gom hậu tố công suất (G3 / G4): thông số như nhau chiếm một cấu hình, khác thì giữ biến thể đạt (18/11).
- 7 chỉ tiêu Thảo Nguyên từng bị loại → cảnh báo trên cấu hình hạng 1–3, không đổi thứ hạng ([[quy-tac-luong]]). Nhãn "Công suất chưa xác nhận" trên đầu thẻ khi mục công suất chưa rõ (chỉ hiển thị). Web không in câu trích; có "Chép bảng câu hỏi" (RFQ); câu hỏi làm rõ HSMT chỉ ở tab Phân tích (Khoa 13/12).
- Gói nhiều cỡ máy: mỗi cỡ một agent (tối đa 4), ngưỡng đọc theo khối từng cỡ. Gói dịch vụ không tự Gợi ý.

## Đánh giá thông số
- Số trần trong HSMT = mức tối thiểu với thông số càng lớn càng tốt; đường kính / hành trình / kích thước khác số → chưa rõ. Datasheet đời khác → chưa rõ.
- Nguồn mâu thuẫn → "chưa rõ", KHÔNG lấy đa số; ngoại lệ: đúng một tờ hãng đúng mã → theo tờ hãng, trừ khi nguồn khác là NCC của chính cấu hình. Luật số đông (≥ 3 NCC và gấp ≥ 3 lần) chỉ cho dung tích / số xi lanh / hãng: [[supplier-db]].
- Khoa 10/12/2026 duyệt sửa (Codex review): R236 bore và số xi lanh lấy cùng một dòng; R229 chấm so cả số / đơn vị câu trích với câu HSMT, không chỉ "câu có trong nguồn"; R232 trang tier A nhiều model chỉ lấy câu ứng đúng model.
- "Chưa rõ" thuộc loại chọn khi đặt hàng / chứng từ → "Xác nhận khi đặt hàng" / "Cần chứng từ" (không bị phạt khi xếp hạng).
- HSMT tự ghi dung sai sau ngưỡng ("≥ 8,5 ± 0,5", "≥ 400 kVA ± 5 %") → tính dung sai vào ngưỡng, mọi ngưỡng (Khoa 21/11); chữ nghi là "+ 1 %" thì không hạ.
- Dung tích so CHẶT, không làm tròn (Khoa 22/11: "Dung tích phải đúng với yêu cầu hsmt"); so bằng số chính xác nhất của nhóm thắng (19/11). Tỉ số nén lệch 0,1 ở chữ số thập phân → loại (22/11); HSMT ghi số nguyên thì 14 ↔ 14,0 ↔ 14,1 ↔ 13,9 là một (`sameCompr`); số nguồn thấp hơn ngưỡng ≥ nhưng làm tròn thì bằng (14 ↔ 13,9) vẫn ĐẠT (Khoa 13/12 xác nhận).
- Tỉ số nén: không thoả yêu cầu HSMT (số trơ, ≥, ≤, khoảng) → KHÔNG ĐẠT (Khoa 13/12); số trơ so chính xác, bước chọn ứng viên LOẠI khi nguồn NCC ghi số khác (21–22/11, không cần tờ hãng). Phân tích cũng phải nêu riêng tỉ số nén và mọi yêu cầu vật liệu (Khoa 13/12). Số xi lanh ghi trơ = CHÍNH XÁC chỉ ở bước chọn ứng viên; bước chấm coi là tối thiểu (17/11).
- Khoa 15/12/2026 (#1774): HSMT có yêu cầu số xi lanh / tỉ số nén / điều tốc mà cấu hình KHÔNG có thông tin nào → KHÔNG ĐẠT (không còn "cần xác nhận"); chấm thêm TỐC ĐỘ động cơ bằng luật code (thiếu số tốc độ: chưa chốt); ca nguồn mâu thuẫn chưa đổi.
- Bố trí xi lanh HSMT nêu → loại dòng ghi kiểu kia; ô của chính dòng mà ≥ 2 NCC khác ghi ngược thì không dùng để loại (22/11); NCC ghi ngược tờ hãng: chỉ giữ dòng khi phía ghi ngược ĐÔNG HƠN phía khớp, hoà thì loại (23/11 "B").
- Cỡ máy HSMT không ghi mức → hiểu là prime; dòng chỉ ghi standby → prime = standby ÷ 1,1 (Khoa 22/11 "A"). Dải công suất ứng viên 100–140 % (120 % trên 30 kVA), cả cấu hình tìm trên internet.
- Quá tải 10 % / 1 h: đạt khi cột ghi Prime / PRP; Continuous (COP) ≠ PRP; quá tải standby giữ chưa rõ.
- Tiêu hao vượt mức HSMT → loại hẳn khỏi ứng viên, không dung sai, chỉ khi nguồn ghi rõ mức tải trùng; dòng không số dùng số tờ hãng động cơ, vượt thì loại, đạt không cộng điểm (22/11). Máy lớn hơn công suất HSMT so thẳng L/h, không quy tỉ lệ (21/11 "loại như hiện tại"). Số ĐỘNG CƠ theo tờ hãng bằng đúng ngưỡng → "đạt", ghi "số của động cơ theo tờ hãng, dung sai ±5 %" (21/11 "Giữ đạt"). HSMT ghi hai số kiểu MRQ / RQ: tiêu hao lấy RQ; công suất "≥ 12 (MRQ); ≥ 12,5 (RQ)" lấy 12 (21–22/11).
- Chấm từ tờ hãng (Khoa 21/11): nhiên liệu / tần số tổ máy được đạt từ tờ động cơ / đầu phát, ghi rõ nguồn; lưu operator manual BĐK vào nguồn, chỉ chức năng có sẵn mới đạt, tuỳ chọn → cần xác nhận; web hiện link PDF / trang gốc của hãng cho bộ phận chọn theo tài liệu hãng (ngoại lệ SHOW_SRC).
- Tờ hãng không ghi model gắn vào model theo tiêu đề tờ, phạm vi HẸP: tờ của chính hãng động cơ, tiêu đề đúng một mã, kiểm chéo toàn bộ fact mới trước merge (Khoa 21/11, 23/11 "làm tiếp").
- Check động cơ "chưa rõ" mà nguồn của cấu hình không ghi: bước chấm ĐƯỢC ghi số bản chuẩn của NCC KHÁC cùng model, kèm tên NCC, "theo NCC khác, cần xác nhận", KHÔNG BAO GIỜ tính đạt (Khoa 07/12 "làm 3", điều tra IB2600601829). **Why:** 6 / 134 mục chưa rõ của gói đó có số trong bản chuẩn mà Gợi ý không đọc. Khi XẾP HẠNG cấu hình, mục "theo NCC khác, cần xác nhận" tính như "chưa rõ" (Khoa 08/12 "ok").
- Bật cờ GENBID_STD_ENGINE KHÔNG giảm "chưa rõ" (cờ chỉ LOẠI ứng viên theo xi lanh / tỉ số nén / dung tích); nguồn "chưa rõ" lớn nhất là thiếu tờ hãng động cơ → cần bổ sung datasheet (Khoa 07/12 giao Codex + Gemini cào phụ).

## Ứng viên
- Hoà điểm phá bằng băm FNV-1a (NCC, động cơ, đầu phát) sau điểm và `gap` (Khoa 21/11 "A"; không xếp theo tên NCC, không giấu ưu tiên verified trong phá hoà); chi tiết: `suppliers/CLAUDE.md` mục thu-tu-hang.
- Luật B (Khoa 21/11 "Ok merge luật B đi"): giữ 5 dòng hạng 1–5 cũ, mỗi model giữ tối thiểu 2 NCC khác nhau trước khi nhường chỗ cho model mới, áp cả nhóm `CN_ROWS`. Luật A (+40 dòng có datasheet hãng) TẮT, Khoa chưa duyệt bật (`suppliers/CLAUDE.md`).
- Gợi ý lại KHÔNG giữ dòng ứng viên lượt trước; giữ kết quả Tìm NCC và cấu hình internet (trang lưu ở `genbid-work\config-web\`). Bắt lỗi đọc ngưỡng HSMT có hệ thống: `suppliers/hints-audit.mjs`.
- Tổ máy không mã động cơ KHÔNG nối vào Gợi ý (chỉ hiện ở hồ sơ NCC); không nối kiểu "trừ điểm" (21/11). Bảng dọc không ghi mã động cơ KHÔNG đọc, đừng hỏi lại; chặng 2 (model tổ máy ở tiêu đề trang) làm (21/11).
- **Tìm NCC:** CHỈ Claude; NCC mới trùng cấu hình có sẵn → gắn vào, không thì cấu hình mới; không chạy lại cả Gợi ý. Nút trên cấu hình: Xoá, Tìm nhà cung cấp.

## Khoa bảo bỏ, đừng hỏi lại
- Đầu phát mã TQ (S5L1D-H41); đưa giao hàng / MAF / giá vốn vào xếp hạng; xin datasheet từ đại lý; bổ sung bảng cho NCC chưa có dòng bảng; thử Sonnet thay Opus cho Phân tích / xếp gói; luật "chỉ loại khi nguồn hãng hoặc ≥ 2 nguồn"; ứng viên 30 → 50 dòng; nới luật tần số thứ hai; đổi thứ tự / trần CN_ROWS ↔ PER_SUPPLIER (19/11).
- Bỏ 16/11: "code điền sẵn check"; tải tay datasheet Perkins / Cummins -G2; chạy Đối chiếu HSDT một gói thật; chạy lại Gợi ý IB2600601812 + datasheet ComAp AMF9; tài liệu đầy đủ Deep Sea để lập bảng chức năng BĐK.
- Chưa chốt với Khoa: đại diện hãng tại VN / MAF, ISO / prototype có tính vào xếp hạng không; hàng trúng có nên đưa lên không.

## Ca kiểm IB2600603983 (Khoa 20/11)
Cấu hình đúng: Baudouin 6M31G825/5 + Leroy-Somer LSA 49.3 M8, AREP + AVR D350 (hoặc PMG + D350; ngắn mạch 300 % / 10 s) + DSE7320 MKII kèm DSE890 MKII. Phân tích: `genbid-work\dieu-phoi\dau-vao\ib2600603983\phan-tich.md`.
