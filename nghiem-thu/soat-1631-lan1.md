# Soát độc lập PR #1631 — Tổ máy: khối "Thông số bộ điều khiển" (13/12/2026)

**KẾT LUẬN: KHÔNG ĐẠT** — PR #1631, nhánh `to-may-bdk`, đầu **2d9ead92** (đã soát đúng SHA này; gộp thử với origin/main 3f62f8f2 sạch).
Hai lỗi nặng phải sửa trước khi bỏ nháp; còn lại (GENERATION không đổi hành vi bot, dấu đang đăng / NCC sửa / khác mã đọc, 390 px, test) đều ĐẠT.
Số tác giả báo (1.296 dòng, 1.357 cặp dòng × model, 953 đời không ghi, 191 không nhận ra) tự chạy lại và KHỚP.

| # | Mức | Lỗi | Ca hôm nay |
|---|-----|-----|------------|
| 1 | NẶNG | Ô hai bộ mà bộ thứ hai không nhận ra: màn chỉ hiện bộ nhận ra, không nói "một trong hai" | 1 dòng thật: "DSE7320 / EMCP4.4" (jiuan-power, CDP350KVA) |
| 2 | NẶNG (tiềm ẩn) | `controllersIn` bỏ đuôi đời / hậu tố khi viết CÁCH chữ hoặc trong ngoặc → màn hiện datasheet của đời / hậu tố KHÁC nguồn ghi, lại còn ghi "không ghi đời" | 0 trong dữ liệu hôm nay (34 / 34 cặp chữ nguồn × model sạch), nhưng nhập đúng kiểu viết này là sai ngay |
| 3 | nhẹ | Chữ "đời" cho hậu tố HGM6120 → HGM6120N, HGM6110 → HGM6110N không đúng nghĩa (N là hậu tố biến thể); DSE6120 chỉ nói "đời có datasheet hãng" mà không nói hệ thống còn DSE6120 MKII (chưa có số) | 953 cặp (câu chung) |
| 4 | nhẹ | "Smartgen 6120" / "Deepsea 6120" (không có "HGM" / "DSE"): tiêu đề "Datasheet của SmartGen HGM6120N" không nói tiền tố HGM do hệ thống suy; chữ nguồn có trích ở câu dưới nên người đọc vẫn đối chiếu được | 349 + 1 dòng |

## 1. Chạy mọi dòng có ghi BĐK (mã đo riêng, không dùng khối vẽ của tác giả)
Nạp 438 NCC (`suppliers/cn`), `CAT.build` → `TM.indexOf` (48.577 dòng), mọi dòng có `controllers`: **1.296 dòng, 1.357 cặp (dòng × model)** — đúng số tác giả.
Rút còn **34 cặp (chữ nguồn × model nhận ra)** khác nhau (bảng đủ ở `soat-1631.tsv`): 8 đúng khoá model nguồn ghi (213 cặp dòng) · 23 đời / hậu tố NCC không ghi (953) · 3 không có doc (191).
Kiểm từng cặp chữ nguồn → model → doc hiện, VÀ mở thật từng chữ nguồn trên màn 1280 px (Playwright, đọc chữ khối):
- **Không có ca nào hiện datasheet của model khác chữ nguồn ghi, trong dữ liệu hôm nay.** DSE7320 → chỉ DSE7320 MKII (không MKIII); DSE6120 → chỉ MKIII; HGM6120 / 6110 → N; AMF25 → InteliLite 4 AMF25; DSE6020 / 7410 / 7420, SGC-420, InteliNano AMF 5, HGM6110N / 6120N đúng khoá. Không ca MKII / MK3 nào trong dữ liệu (0 chữ nguồn ghi MK).
- Thử 100 chữ tổng hợp qua cùng đường (`controllersIn` → `ctlDocCandidates` → `ctlDocsOf`): ghi đời đúng ("DSE7320 MKII", "MK2", "DSE6120 MK3"…) → đúng doc; ghi đời mà không có số ("DSE6120 MKII", "DSE7320 MKIII", "HGM6120NR", "InteliLite NT AMF25") → KHÔNG doc (đúng, không lấy đời khác); không đoán hãng ("RUIFEN6120", "FG100", "EMCP 4.4" → "chưa nhận ra"; riêng "SGC420" viết trơ cũng không nhận, nhưng "DEIF-SGC420" của dữ liệu thật thì nhận đúng).
- **Lỗi 2** tìm ra ở bước này. Khi chữ nguồn là hãng + số + đuôi CÁCH chữ, `controllersIn` cho model không đuôi rồi `GENERATION` chọn đời, màn lại nói "nguồn không ghi đời":
  "Deepsea 6120 MKII" / "Deepsea 6120 MK2" → hiện **DSE6120 MKIII** (nguồn ghi MKII) · "Deepsea 7320 MKIII" → hiện **DSE7320 MKII** · "DSE7320 (MKII)", "Deepsea 7320 (MK2)" → hiện MKII, ghi "không ghi đời" (sai, nguồn có ghi) ·
  "HGM 6120 U" / "HGM6120 U" / "Smartgen 6120 U" → hiện **HGM6120N** (nguồn ghi U; HGM6120U có doc riêng có số) · "HGM 6110 NR", "HGM6110 CAN" → HGM6110N.
  Viết liền ("HGM6120U", "DSE7320MKII") thì đúng. Đây là giới hạn có sẵn của `controllersIn` (ô lọc dùng chung), nhưng màn mới khẳng định "nguồn không ghi đời" và đưa số ra → thành số sai. Đề xuất: trong `ctlOf` (to-may.js), nếu sau chữ model nhận được còn đuôi `MK…` / 1–2 chữ cái hậu tố / ngoặc `(MK…)` mà `controllersIn` không nuốt, thì KHÔNG gán doc: ghi "nguồn ghi '<chữ>', đuôi '<đuôi>' chưa đọc được" như ca không nhận ra. Thêm ca test cho đúng các chữ trên.

## 2. Đời NCC không ghi + ô hai bộ + không nhận ra
Mở thật trên màn (28 chữ nguồn khác nhau có dòng thật):
- Đời không ghi: tiêu đề "Datasheet của Deep Sea DSE7320 MKII" + câu `Nhà cung cấp ghi "DSE7320", không ghi đời: số dưới đây là của đời DSE7320 MKII (đời có datasheet hãng trong hệ thống), cần hỏi lại NCC đời bộ điều khiển.` + liên kết trang bộ điều khiển; số trường khớp (DSE6120 MKIII 26, DSE7320 MKII 29, HGM6120N 18, HGM6110N 17). ĐẠT, trừ lỗi 3 (nhẹ).
- Ô hai bộ (HGM6110/DSE7320, DSE7320 / SmartGen, DSE7320 / ComAp AMF25, DSE6120 / HGM6120…): câu "một trong hai bộ điều khiển, theo nguồn (A hoặc B)" + hai khối; hãng không model ("SmartGen (không ghi model)") tính là một bộ. ĐẠT.
- Không nhận ra: "RUIFEN6120", "FG100" → "chưa nhận ra model bộ điều khiển; chưa có datasheet"; "Mebay 6120" → "hãng Mebay, không ghi model". Không đoán. ĐẠT.
- **Lỗi 1:** "DSE7320 / EMCP4.4" → `controllersIn` chỉ ra DSE7320 (EMCP4.4 không có trong `CONTROLLERS`) nên `names.length = 1`, màn hiện datasheet DSE7320 MKII như thể nguồn ghi DSE7320, KHÔNG nhắc EMCP4.4 và KHÔNG nói "một trong hai" (ảnh `soat-1631/pc-DSE7320_EMCP4_4.png`, `mb-…`). Tác giả đã biết (câu Khoa số 1, đề xuất "để nguyên") nhưng yêu cầu của Khoa là ô hai bộ phải nói một trong hai; hiện tại bộ thứ hai bị giấu. Đề xuất sửa (không cần thêm hãng): `ctlOf` tách chữ ô theo `/` `+` `,`; phần không nhận ra thành mục "EMCP4.4 (chưa nhận ra model)" cộng vào `names` → ra "một trong hai … (Deep Sea DSE7320 hoặc 'EMCP4.4', chưa nhận ra)". Test: thêm ca này vào `to-may-bdk.spec.mjs`.

## 3. GENERATION chuyển sang web/spec-std.js — hành vi bot KHÔNG đổi (ĐẠT)
- Thân bảng: cắt `comapCore` + `GENERATION` từ `suppliers/config-bot.mjs` của origin/main so từng dòng với `web/spec-std.js`: **giống nguyên văn** (6 luật).
- Hành vi: bảng cũ (cắt từ main) ↔ `STD.GENERATION` trên **231 khoá × 231 khoá = 53.361 cặp** (220 khoá danh mục + 11 khoá tổng hợp chưa có trong danh mục: MK2/3, InteliLite NT, IG-NT, IG500, InteliSys…): **0 lệch**, từng luật riêng cũng 0 lệch; 57 cặp thành đúng, chọn đời mỗi khoá 231 / 231 giống.
- `modelFacts(cat, 438 NCC)` bản cũ (merge-base 5cd9aef1) ↔ mới: **4.801 khoá, 113 khoá `controller:*`, băm JSON 0 lệch** (đây là chỗ `GENERATION` dùng ở dòng 1570; chỗ dòng 4410 cùng biểu thức).
- Chưa làm được: so "chọn bộ điều khiển" qua mọi lượt bidhist — KHÔNG có bidhist trong môi trường soát (dữ liệu hồ sơ nằm ngoài git). Phần này thay bằng hai phép so trên, vì `GENERATION` là hàm thuần.
- Test suppliers: `node --test suppliers/*.test.mjs web/test/spec-norm.test.mjs` trên 2d9ead92: **3.299 test, 3.297 qua, 0 lỗi, 2 bỏ qua**.

## 4. Doc đang đăng / NCC sửa / khác mã đọc / màn hình
- Đặt dấu bản chuẩn 5 kiểu rồi mở dòng "DSE7320 / SmartGen HGM6120": `writing` (đang đăng) và `readers` (khác mã đọc): cả hai bộ KHÔNG số (0 mục `.ctlsec`), có câu lý do; `changed` (deep-sea sửa sau lần đăng), `ahead`, `new`: bộ Deep Sea KHÔNG số + câu "vừa sửa trên web, bản chuẩn chưa tính tới", bộ SmartGen (NCC không đổi) vẫn hiện. Tải doc lỗi 503: test của tác giả có (qua). ĐẠT.
- Màn 1280: 28 chữ nguồn mở được, không tràn ngang. **390 px: 28 chữ nguồn, `scrollWidth − innerWidth ≤ 0` cả 28, không phần tử nào vượt mép.** Đã xem ảnh 1280 và 390 (`nghiem-thu/soat-1631/*.png`): khối đọc được, đời nói rõ. ĐẠT.
- Test web trên 2d9ead92: `to-may-bdk` 6 / 6; static + shim + investor 59 / 59.

## 5. Gộp thử với origin/main (3f62f8f2)
`git merge --no-commit origin/main` trên 2d9ead92: **tự gộp sạch, 0 xung đột** (index.html, config-bot.mjs, web/CLAUDE.md tự gộp; main thêm `ten-bdk-dung-may.spec.mjs` không đụng khối mới). Trên cây đã gộp: `node --check` config-bot ok; Playwright `to-may-bdk`, `ten-bdk-dung-may`, `tab-to-may`, `to-may-tach-dong-co`, `tang-toc-to-may`, `to-may-worker`, `spec-std-bdk`, `cot-thong-so-bdk`, `sup-gensets` **51 / 51 qua**; static 59 / 59; `suppliers/bdk-*`, `ten-bdk*`, `to-may-*` **58 / 58**. ĐẠT.

## Việc cần làm / không làm
- Sửa lỗi 1 và 2 (đều ở `ctlOf` / `gsCtlHtml`, test cùng chỗ), rồi soát lại hai ca; lỗi 3–4 sửa chữ câu cho đúng nghĩa, không chặn.
- Câu cho Khoa: không có câu mới. Câu 1 của tác giả (EMCP4.4) KHÔNG nên "để nguyên": đề xuất sửa như lỗi 1.
- PR B (`to-may-hien-ngay`) chưa soát theo brief.
- Nhánh PR không bị đụng; mã đo của phiên soát (`web/test/soat1631.spec.mjs`, các script `m1*.mjs`, `m3*.mjs`) nằm ở thư mục tạm, không commit.
