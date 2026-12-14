# Keypower-207: soát mắt ô động cơ 207 tờ + p799 + cứu 27 tờ cổng loại oan — PR nháp #1706 (A) và #1707 (B), 14/12/2026

**Kết luận: XONG, chờ merge (KHÔNG merge).** Không gọi API OCR, không tốn tiền. Không PDF / ảnh nào vào nhánh PR.
- **PR A #1706** (`data/keypower-207`, đầu `03981526`, base main `f7b34c49`): **+204 tờ** (n1576–1779) = 203 tờ cổng nhận chỉ vướng ô động cơ + p799 (ngoại lệ tường minh "6KTAA25-G321" ↔ "6KTAA25-G32.1", Khoa 14/12/2026, chỉ tờ này). Luật I/l mới (như 0/O, chỉ keypower): 4 ô (p387 p483 p486 p1001). CI xanh (suppliers run 49341471772, server).
- **PR B #1707** (`code/keypower-model-soat-mat`, đầu `5e876c01`, CHỨA #1706 — merge A trước): **+30 tờ** (n1780–1809) = 27 tờ cổng loại oan vì ô model (ô model soát mắt thay chữ OCR, chạy lại cổng) + 3 tờ cấu hình riêng `<model>@<động cơ>` (p410 KP-450P@CA6DM3J-46DG33, p489 KP-H460P@P158LC, p496 KP-H800P@DP222CB). CI xanh (run 49345294473) sau khi sửa 1 test (`cong-suat-ghi-sai`: KP-B600P nay lấy ô tờ p455 — tờ in ĐÚNG số đã sửa 480/600 · 528/660).
- **Không nạp:** p394 (tờ in "44DW92-35D" ≠ trang "4DW92-35D"), p840 / p841 (có 0, chỉ khác trang ở dấu cách → luật 0/O đòi từng ký tự), p538 (không có ô engine để cắt), p401 ("CA6DF2D - 14D": bộ đọc catalog ra 0 bản ghi; bù 0 ô), p395 (cấu hình KP-30P@4DX21-45D đã có tờ n1313; p395 chỉ thêm bồn 80 ↔ 90 L), p280 p568 p269 p729 (0/O, theo brief).
- **Ảnh + hai người đọc:** `sheets-power-crops` lượt `49332243948-1` (206 tờ, ô engine) và `49332675218-1` (51 tờ cổng loại, chạy trên ref nhánh B vì cần cắt tờ cổng loại). Người 1 = phiên này, người 2 = agent con chỉ mở tấm ảnh ghép đã đổi mã ngẫu nhiên, không thấy trang / OCR. **206 / 206 và 141 / 141 ô trùng từng ký tự.** Ở 206 ô động cơ: 203 = trang từng ký tự (139 cần luật 0/O, 4 luật I/l).
- **Kiểm trước ↔ sau (tự viết script, theo nội dung):** A: 1.545 bảng cũ 0 đổi / 0 mất, nguồn cũ 0 / 0; bản ghi keypower 1.502 → 1.706: 0 mất, +204. B (so A): 1.749 bảng 0 / 0; 1.706 → 1.736: 0 mất, +30. Mọi bản ghi mới: model + động cơ + Hz = trang (trừ p799 ngoại lệ và 3 cấu hình riêng = động cơ tờ in). `verify` 0 lỗi; `tab-to-may-so` 0 lệch 10 / 10 (cả A và B); test liên quan đạt.
- **Top 30** (`do-gop`, bidhist tải 14/12 16:57Z, 990 gói, 1.129 lượt, 0 lỗi; main `f7b34c49` ↔ A `03981526` ↔ B `a45c799d`):
  - A ↔ main: 1.118 lượt y hệt, 5 chỉ đổi thứ tự, **6 lượt đổi tập**: 9 dòng vào (1 keypower), 9 ra (8 bị đẩy, **1 bị loại**: sr-genset 6DTAA8.9-G23 ở IB2300163186#3). `all`: +3.285 dòng keypower, **0 dòng NCC khác được mở loại**, **−13 dòng NCC khác bị loại mới** (comappower / yanan MTU 16V4000G84F và 12V4000G74F, sr-genset 6DTAA8.9-G23) và −1 dòng keypower (KPM2500S, IB2300162912#1).
  - B ↔ A: 1.124 y hệt, 3 thứ tự, **2 lượt đổi tập**: 4 vào / 4 ra (đều bị đẩy, 0 bị loại); `all` +475 dòng keypower, 0 mất.
  - Như #1647: dòng bị loại mới là do thông số chỉ tờ keypower mới ghi trên cùng khoá động cơ (một nguồn), chưa tra từng trường (C8).
- **Câu cần Khoa** (`cau-hoi/keypower-207.md`, đều không chặn): C1 nạp 22 tờ "cùng máy, khác tên" (việc 1); C2 p178 / p1113 không nạp; C3 p395; C4 luật 0/O bỏ dấu cách (p840 / p841); C5 p394; C6 p401; C7 ba trang có vẻ sai tên; C8 13 dòng NCC khác bị loại mới.
- Việc 1 (24 tờ khác model): `nghiem-thu/keypower-23-khac-model.md` + `.tsv`.
- Tệp: `keypower-207.tsv` (từng ô: việc, tờ, hai người đọc, trang, luật, ảnh, kết quả, n, URL), `keypower-207-top30.tsv` (dòng vào / ra / mất).
- Nhánh tạm chờ xoá tay (proxy cấm xoá ref): `tmp/keypower-crops-power-49332243948-1`, `tmp/keypower-crops-power-49332675218-1`.

## Chi tiết
### Mã
- PR A `ocr-sheet-load.mjs`: `eyeCells` — ô có I / l phải mang `rule` I/l; `exception { page, approved }` phải có ngày Khoa duyệt; `decide(sheet, web, exc)` coi mã tờ = mã trang chỉ khi cả hai đúng từng ký tự; ngày soát mắt theo từng ô (`date`); kiểm khớp trang từng ký tự áp cho 0 / O và I / l.
- PR B: `ocr-power-crops.mjs` cắt cả tờ cổng loại nêu tên trong `--ids`; `ocr-sheet-load.mjs` `rescuedIds` + `rescue` (ô model soát mắt phải = model trang từng ký tự, rồi `judge`); ô `config { approved }` cho cấu hình riêng; tệp nguồn ghi "ô model SOÁT MẮT … chạy lại cổng" / "CẤU HÌNH RIÊNG". Test mới `keypower-207.test.mjs`. `judge` hôm nay tái tạo đúng 909 / 909 kết quả cổng đã lưu (kiểm trước khi dùng).
- Ghi luật / bẫy: `suppliers/CLAUDE.md` (mục tờ OCR keypower).
### Ghi chú tờ
- 7 / 27 tờ cứu có công suất tờ khác trang (p126 p127 p455 p816 p989–p991): giữ theo luật Khoa 12/12 (PDF, đánh dấu `eye`), như tờ cổng nhận khác.
- p455 KP-B600P: tờ in 480/600 · 528/660 = đúng số `cong-suat-ghi-sai` đã sửa cho trang n847 (nguồn thứ hai xác nhận sửa).
- Bẫy mới: tờ cổng nhận ra 0 bản ghi vì bộ đọc catalog không nhận mã (p401) → test "mỗi tờ một bản ghi" đỏ; tờ in động cơ của cấu hình đã có tờ khác (p395) thì nhập chung cấu hình đó.
### Phép kiểm
- Tự chạy: so trước ↔ sau theo nội dung (script tạm), so bản ghi mới với trang, verify, tab-to-may-so, test liên quan, top 30. Từ CI: suppliers + server (link ở trên).
