**XONG (PR nháp #1750, chồng #1696)** — gop-nhan-dong-co: màn Động cơ gộp CÙNG một số hãng ghi "kWm" / "kW" net cùng mức thành một ô (Khoa 15/12/2026 đáp C2 soát #1696: "làm gộp nhãn luôn"). SHA chốt `798528af37ec605416001ee57cae1e277a8f317e`, CI xanh (suppliers / web / server).
PR #1750 nhánh `feat/gop-nhan-dong-co`, base `feat/perkins-com-87` (#1696 tại `7ea5de35`). Một commit mã `798528af`. KHÔNG đổi dữ liệu, bộ đọc, `web/spec-std.js` (dấu bản chuẩn), Gợi ý cấu hình, ô lọc, tab Tổ máy → không đo top 30 (không đổi cách chọn máy).
**Luật gộp** (`GenbidToMay.mkPowerMerge`, web/to-may.js; gọi ở `catEngSplit` của index.html; chỉ phần số HÃNG, nhóm công suất): hai ô cùng MỘT số (không khoảng, không hai số), cùng cờ một nguồn; mọi mục của hai ô cùng một mức prime hoặc standby (mức có ghi); ô "kW" đều ghi net; ô "kWm" không ghi gross; tần số / tốc độ không trái nhau (50 Hz ↔ 1500 rpm, 60 Hz ↔ 1800 rpm; mục không ghi cả hai không chặn). → MỘT ô "<số> kWm" in đậm, ghi chú: "cùng số, tờ hãng ghi: 41 kWm (liên tục (prime), 50 Hz); 41 kW (liên tục (prime), 1500 rpm, công suất net)" — giữ chữ của từng tờ. Còn lại để riêng như trước.
**Quét mọi động cơ** (script riêng, 963 động cơ có số hãng, 1.894 nhóm bản chuẩn + dòng "tờ hãng có ghi"): 227 ô gộp ở 92 động cơ, đều NCC hãng perkins (danh sách: `gop-nhan-dong-co.tsv`). So trước ↔ sau theo chữ: 4.829 → 4.602 ô; 0 chữ mất (mọi nhãn cũ còn là nhãn ô hoặc nằm trong ghi chú gộp), 0 chữ thêm, 0 ô gộp ngoài công suất.
**Cùng số mà để riêng (20 nhóm, liệt kê trong .tsv):**
- Công suất 8: 1706A-E93TAG1 304 (ô kWm không ghi mức; ô kW gross); 2206A-E13TAG2 349, 2206A-E13TAG5 349, 2206C-E13TAG2 349, 2206C-E13TAG3 349 (ô kW có cả prime lẫn standby, hoặc 50 + 60 Hz); 2206A-E13TAG3 349 (ô kWm 50 + 60 Hz); 4012-46TAG3A 1583 (1500 + 1800 rpm); 402D-05G 5 (ô kW có hai mức).
- Nước làm mát / dầu 9 (CHƯA gộp, C1): tờ perkins.com "| Total coolant capacity, litres (US gal) | 10.2 (2.7)" cạnh "10.2 litres" (1103A-33G / TG1 / TG2, 1104C-44TAG2 12.6, 2806A-E18TAG1A / TAG2 61; dầu 2206A-E13TAG5 / TAG6 40, 2806A-E18TAG1A 62). Trang không nhận nhãn dòng nguồn (API `KEEP_SUP` không có `raw` / `src`, bản chuẩn ghi chữ "10.2 (2.7)"): không biết số đầu là lít nếu không đổi bộ đọc → không đoán đơn vị, để riêng.
- Khác thật, không gộp: tốc độ KD188FAE / KD2V80 "3000 rpm" ↔ "3000 / 3600 rpm" (khác tập số); bore TCG2032 "260 × 320 mm" ↔ "260 × 320" (một ô không ghi đơn vị).
**Không cắt chữ** (bộ nhớ giao-dien-khong-mat-chu): spec mới `web/test/gop-nhan-dong-co.spec.mjs` mở 2806C-E18TAG3 (ghi chú gộp dài nhất: 235 ký tự) ở 360 / 375 / 768 / 1024 / 1366 / 1920 px và 1103A-33TG1 ở 360 px: mọi `.mkval` / dt / dd không tràn, không cắt "…", không ra ngoài ô, trang không cuộn ngang. 7 / 7 qua.
**Test (tự chạy trên `798528af`):** `suppliers/gop-nhan-dong-co.test.mjs` 4 / 4 (1103A-33TG1 thật + ca gộp / không gộp); suppliers + spec-norm 3.801 / 3.803 (2 bỏ qua, 0 hỏng); web/api 239 / 239; web/test node 73 / 73; spec-readers "tệp script / worker web/index.html" 1 / 1; Playwright toàn bộ 450 / 455 — 5 hỏng file-transfer ×3, lam-ro, web3 (như main trên cloud; CI web của #1696 xanh). `so-hang-con-thieu.spec.mjs` đổi sang 4 ô gộp (thay kỳ vọng nhãn riêng của sua-1696-b1).
**Câu hỏi:** `cau-hoi/gop-nhan-dong-co.md` — C1 (không chặn #1750): gộp "N (M)" dưới "litres (US gal)" với "N litres" cần bộ đọc tờ hãng ghi đơn vị từ nhãn dòng (đổi bản chuẩn, mục `ext` nên Gợi ý không đổi; soát bộ đọc trước ↔ sau) — đề xuất: làm PR riêng. C2 (không chặn): luật coi 50 Hz ↔ 1500 rpm, 60 Hz ↔ 1800 rpm là cùng điều kiện khi gộp — đề xuất: giữ (cả hai điều kiện vẫn hiện trong ghi chú).
**Thấy khi chạy (có từ trước, không sửa, ngoài phạm vi):** 360 px, tab Động cơ: khung lọc đang mở (`#catFilt.open`) đè lên dòng bảng (Playwright báo click bị chặn); spec bấm bằng `dispatchEvent`. Ghi ở web/CLAUDE.md.
**Phiên con không gửi được tin về điều phối:** `send_message` bị từ chối (elevated_session_untrusted_device); không lách, báo qua tệp này + trạng thái.

---
## Chi tiết

### Cách quét
- Script riêng ở scratchpad phiên (không commit): `standardOf` mọi `suppliers/cn/*.json` (438 NCC), mỗi doc động cơ có `makers`: mọi nhóm bản chuẩn động cơ (`GROUPS`, `part: engine`, không `add`) → `makerSplit` → `groupOf(..., { part: true })` như `catEngSplit`; nhóm công suất qua `mkPowerMerge` (bản sau) hoặc giá trị thẳng (bản trước). Khoá `makerKeys` không có nhóm bản chuẩn → `partSheetVals` (dòng "tờ hãng có ghi").
- So trước ↔ sau theo (khoá động cơ, nhóm, nhãn): mọi nhãn trước phải có ở sau là nhãn ô hoặc trong danh sách gộp `merged` → 0 mất; mọi nhãn ô sau không gộp phải có ở trước → 0 thêm.
- Quét phần số hãng; phần "Số liệu từ Nhà Cung Cấp" (khối gập) không đổi: số NCC ghi "kW" có thể là kWe của tổ máy, không cùng nghĩa với kWm.

### Vì sao luật đặt ở to-may.js
- `web/spec-std.js` thuộc `READERS` (băm vào dấu `meta:current`): sửa nó làm trang / bot thấy lệch dấu tới lượt đăng bản chuẩn sau. Luật gộp chỉ của màn hiện nên đặt ở `web/to-may.js` (không thuộc dấu), dùng lại `GenbidSpecStd.powerEntries` (có sẵn).
- `catEngSplit` vẫn kiểm "tách không mất số" bằng `catStdShown` trên nhóm CHƯA gộp (không đổi).

### Tệp đổi
- `web/to-may.js`: `mkPowerMerge` + dòng export riêng.
- `web/index.html` `catEngSplit`: nhóm `power` dùng `mkPowerMerge` cho `mkVals`.
- `suppliers/gop-nhan-dong-co.test.mjs`, `web/test/gop-nhan-dong-co.spec.mjs` (mới); `web/test/so-hang-con-thieu.spec.mjs` (4 ô gộp); `web/CLAUDE.md` (bẫy).
