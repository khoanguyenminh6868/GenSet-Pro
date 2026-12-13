# Tỉ số nén và vật liệu (nen-vat-lieu, 13/12/2026)

Kết luận: PR B #1625 (Phân tích, prompt) và PR A #1627 (Gợi ý cấu hình) đã mở NHÁP, CI xanh. Chưa merge.
- PR A commit 1 `1d5bad6a` (bước chấm): mọi dạng yêu cầu (số trơ, ≥, >, ≤, <, khoảng, ±); mọi nguồn ngoài yêu cầu → not_met core;
  có nguồn thoả + nguồn không → unclear kèm đủ số; không nguồn → unclear; code tự thêm yêu cầu khi agent không ghi.
  Hàm chung mới `web/spec-std.js` `comprFit` / `comprVerdictOf` (cùng `roundCompat` của `comprOffOf`).
- PR A commit 2 `0a980e32` = PHƯƠNG ÁN ĐO bước chọn ứng viên (chờ quyết). Đầu nhánh PR A: `0a980e32`. PR B: `8b55c7bf`.
- #1584 chưa vào main (còn nháp lúc 08:40Z): chưa gộp.

Số đo bước chấm (315 lượt bidhist có dòng tỉ số nén; top 30 ứng viên của mỗi lượt làm cấu hình; check agent coi "chưa rõ"):
- Yêu cầu code đọc: ≥ 154, > 12, ≤ 14, < 2, khoảng 1, số trơ 80, không chấm 52 (39 nhiều cỡ dòng không gắn cỡ,
  9 chỉ "tham khảo", 2 mất dấu so sánh, 1 hai dòng khác nhau, 1 khoảng không rõ hai đầu).
- 8.878 cặp (lượt × NCC|động cơ), 1.669 đổi, TẤT CẢ unclear → not_met: ≥ 876, > 112, ≤ 115, < 9, khoảng 2, số trơ 555.
  Số trơ: nếu agent ghi yêu cầu sạch thì main đã cho 78 not_met; 477 cặp còn lại đổi vì nguồn ghi KHÁC NHAU mà đều ngoài
  số HSMT (luật cũ giữ unclear khi nguồn mâu thuẫn; brief: mọi nguồn ngoài yêu cầu → không đạt).
- Soát mọi dòng đổi bằng phép so độc lập (số chuỗi nguồn ↔ chữ yêu cầu): 1.652 / 1.669 khớp; 17 dòng là số trơ lệch < 1 %
  cùng độ chính xác (HSMT 14,6:1 ↔ nguồn 14.5; 16,6 ↔ 16.5; 13,5 ↔ 13.6) — luật làm tròn Khoa 20/11 coi là KHÁC số → không đạt.
- Gợi ý đã lưu (configmatch, 19 gói có chữ HSMT): 7 cấu hình đổi: IB2600626251 (≥ 19:1) 4BT3.9-G2, 4ZT3.2-G21 unclear → not_met;
  IB2600581977 (≥ 17:1, agent không ghi yêu cầu) code thêm yêu cầu: 3 met, 2 unclear. 43 cấu hình khác không đổi.

Phương án bước chọn ứng viên (commit 2), 1.129 lượt, 183 lượt có yêu cầu ≥ / ≤ / khoảng (lượt khác giống hệt theo cấu tạo):
top 30 đổi 129 lượt (1.154 dòng rời top 30), 154 lượt có dòng bị trừ, lượt còn 0 ứng viên: 0 (trước 0).

Câu cần quyết (đề xuất):
1. Giữ commit 2 (trừ điểm ≥ / ≤ / khoảng ở bước chọn ứng viên)? Đề xuất GIỮ: 0 lượt hết ứng viên, và với quyết định mới của Khoa
   (cấu hình không đạt bị bỏ khỏi danh sách) ứng viên không đạt tỉ số nén chỉ chiếm chỗ.
2. Số trơ HSMT lệch < 1 % cùng độ chính xác (14,6 ↔ 14,5): giữ "không đạt" theo luật làm tròn 20/11? Đề xuất giữ (17 cặp),
   hoặc Khoa cho nới thành "chưa rõ".
3. Tờ hãng (`makerSheetChecks` "to-hang") vẫn thắng khi nguồn mâu thuẫn (luật cfg-r4 B), không thành "chưa rõ" như brief
   "có nguồn thoả và có nguồn không". Đề xuất giữ luật tờ hãng.

PR C (Khoa 13/12/2026 qua điều phối: bỏ cấu hình không đạt khỏi danh sách, AI tìm thêm trên mạng): CHƯA làm, bàn giao ở
`nghiem-thu/nen-vat-lieu-ban-giao.md`. Phiên này không gửi được tin về điều phối (send_message bị từ chối: phiên cloud
không được nhắn vào phiên trên máy Khoa) nên báo qua tệp này.

---

## Chi tiết PR A
- `comprLines` thêm `strict` (>, < không kèm ≥ / tối thiểu) và `ends` (hai đầu khoảng: "17 ± 0,5", "16 - 18:1", "từ … đến",
  "≥ 13:1 và ≤ 18:1"); "16 - 18:1" trước đây đọc là số trơ 16 (đổi cả `hints.comprExact` ở các gói đó).
- `comprReqOfRun(hsmtText, sizing)`: một cỡ thì cả HSMT; nhiều cỡ chỉ `sizeTextOf(...).named`. Phần 3 của TSV liệt kê 72 lượt
  nhiều cỡ có dòng không gắn được cỡ (39 lượt vì vậy không có yêu cầu của code → cách cũ).
- `comprChecks(..., { comprReq })`; không có `comprReq` → `comprChecksExact` (y main). `makerSheetChecks` chấm cả yêu cầu
  `comprAuto`. Cấu hình internet: nguồn là số `offered` của check agent khi `sourceQuote` ghi đúng số đó.
- Xếp hạng: not_met core → `scoreOf` xếp sau (không đổi `rankConfigs`).
- Đổi `web/spec-std.js` → dấu `readers` bản chuẩn đổi: sau merge phải đăng lại bản chuẩn.
- Test: `node --test suppliers/*.test.mjs` 3.046 / 3.046 (commit 1), các test cand-* / std-* / regress-config 182 / 182 (commit 2),
  `web/test/*.test.mjs` 322 / 322.

## Chi tiết PR B
- `analysis-prompt.md`: mục "Compression ratio and materials": technicalSpecs mục riêng tỉ số nén (giữ dấu), mục riêng từng
  yêu cầu vật liệu (dây quấn, thân / nắp / piston / lót xi lanh, cáp và thanh cái, vỏ, bình dầu, khung bệ, két nước, ống xả,
  vỏ tủ, bu lông) với ví dụ NGUYÊN VĂN từ bidhist (script soát: mọi câu ví dụ có trong chữ HSMT; thân / piston không có ca
  thật nào nên không có ví dụ); highlights cho tỉ số nén cố định / khoảng hẹp và vật liệu bắt buộc, kèm việc cần chuẩn bị.
- `specs-prompt.md`: cùng hai luật technicalSpecs. Hình dạng JSON không đổi; test tĩnh mới `bot/test/prompt-ti-so-nen.test.mjs`.
- Soát nơi đọc technicalSpecs: web (bảng, `quoteNeedOf`, lite, investor), `catalog.js needsOf`, `bidprice.js costHints`,
  `config-bot withCode`, `named-genset`, `sync-pure`: không chỗ nào hỏng. Ảnh hưởng nên biết: thêm yêu cầu vật liệu → thêm
  check (thường chưa rõ) cho mọi cấu hình; `costHints` "ống xả" có thể hiện ở gói HSMT nêu vật liệu ống xả thành mục riêng;
  Chương V dài có thể chạm lần thử lại "tối đa 60 mục".

## Cách đo (script ở scratchpad phiên, không commit)
`do-nen.mjs` (main 4f453ac7 ↔ nhánh 1d5bad6a, cùng bidhist tải 08:11Z, GENBID_STD_ENGINE=0), `do-saved.mjs` (configmatch +
hsmttext), `do-cand.mjs` (cây 0a980e32, bản chuẩn dựng tại chỗ, hints có / bỏ `comprReq`). TSV: phần 1 mọi cặp đổi, phần 2
Gợi ý đã lưu, phần 3 nhiều cỡ, phần 4 lượt đổi top 30.
