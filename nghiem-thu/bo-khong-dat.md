# bo-khong-dat — PR C: bỏ cấu hình không đạt khỏi Gợi ý cấu hình (13/12/2026)

**Kết luận:** xong PR nháp #1634 (nhánh `claude/bo-khong-dat`, base `claude/ti-so-nen-goi-y` = #1627 kèm commit phương án
`0a980e32`; SHA cuối `f03998ae` sau khi gộp nền #1627 đã có main + #1584). Cấu hình có not_met ở yêu cầu bắt buộc bị bỏ ở đầu
`rankConfigsOf` (mọi đường: check, Tìm NCC, merge-find, internet, ghép, từng cỡ); ghi `result.dropped` + ghi chú "Đã bỏ N…";
về 0 thì message nêu yêu cầu làm trượt; lệnh check bảo agent thử ứng viên khác rồi bước 4; web có khối gập "Đã bỏ".

**Số đo** (configmatch 22 lượt / 102 cấu hình, chấm lại `check` + `rankConfigs` bằng code, không gọi AI):
- Nền #1627 chấm lại: 93 cấu hình (9 rời vì luật cũ: trùng / trần). PR này: **51 còn, 42 bỏ**.
- **3 lượt về 0: IB2600581294, IB2600581977, IB2600595853** (điều phối đếm 581977, 595853, 613475: 613475 còn 3 vì chấm
  lại theo code hiện tại; 581294 mới về 0 vì đồng bộ thương hiệu nay ra not_met thay cho chưa rõ của bản lưu).
- Yêu cầu làm trượt (số cấu hình): Đồng bộ thương hiệu 18, Tỷ số nén 7, Bộ điều tốc 5, NO_CONTROLLER 4, Hãng động cơ 4,
  Dung tích xi lanh 3, Model đầu phát 2, RS485 2, Công suất đầu phát 2, khác 1 mỗi mục.
- Soát tay **53 not_met** của 42 cấu hình (`bo-khong-dat.tsv`): **47 đúng**, **1 oan do luật** (dòng 26), **2 do lượt đo**
  (dòng 25, 27: không có trang internet đã lưu nên BĐK của cấu hình internet chưa nguồn), **3 nghi** (13, 16, 19) nhưng các
  cấu hình đó vẫn trượt điểm khác nên kết quả bỏ không đổi.
- Test: suppliers 3.059 qua / 0 đỏ, verify 0 lỗi; hồi quy cập nhật có chủ ý (7 cấu hình có not_met rời, không thêm gì);
  web Playwright 379 qua, 5 test tải tệp đỏ cả trên nhánh gốc (sandbox), test mới `cfg-dropped.spec.mjs` 5/5.

**Câu cần quyết (kèm đề xuất):**
1. Xuất xứ "G7/ASIA hoặc tương đương" (IB2600594596 cỡ 400, KOHLER SDMO D440): code đọc thành G7 nên động cơ làm tại
   Trung Quốc là not_met → bị bỏ. Đề xuất: PR riêng sửa bộ đọc xuất xứ (ASIA / "hoặc tương đương" mở rộng nhóm). Chưa sửa ở PR này.
2. NO_CONTROLLER khi cấu hình CÓ tên BĐK nhưng chưa nguồn (Deutz SQHD275 DSE8610) hay chỉ có hãng BĐK (Mitsubishi MB-M900
   "Deep Sea"): hiện tính như không có BĐK → bỏ. Đề xuất: giữ (đúng luật Khoa 02/11 + quyết định mới), chỉ ghi chú; nếu muốn
   giữ cấu hình thì đổi thành "chưa rõ" cho ca có tên / hãng BĐK.
3. Bước ứng viên (`candidates`, `syncRowVerdict` "xếp sau, không loại") giữ nguyên để không đụng điểm top 30. Đề xuất: giữ;
   cấu hình agent dựng từ dòng trượt sẽ bị bỏ ở bước gợi ý, lệnh check đã bảo agent thay.

---

## Chi tiết

### Thay đổi mã (PR #1634)
- `suppliers/config-bot.mjs`: `notMetOf`, `dropNotMet`, `droppedText`, `DROP_NOTE`, `DROP_MSG`; gọi trong `rankConfigsOf` sau
  `noController`. `noteDropped` không ghi lý do "trùng / vượt trần" cho cấu hình bỏ vì không đạt. `clarifyOf` không đọc ghi
  chú "Đã bỏ…" (giữ lũy đẳng). Lệnh `check` in `droppedText`.
- `engine-traits.mjs filterOf`: BĐK nêu đích danh mang `equivalent`; `check` (5): BĐK hãng khác + "hoặc tương đương" → unclear.
- `config-prompt.md`: bước 2 (luật bỏ, thay ứng viên, hết thì bước 4), "truly fits", bước 4 (internet phải thoả tỉ số nén + mọi
  yêu cầu bắt buộc nguồn ghi), đồng bộ thương hiệu, BĐK nêu đích danh, tỉ số nén.
- `suppliers/CLAUDE.md`: mục "Bỏ cấu hình không đạt"; sửa câu "KHÔNG ĐẠT, xếp sau, vẫn hiện" của mục Đặc thù hãng (5).
- `web/index.html`: `cfgDroppedHtml` (khối `<details>` gập), lọc ghi chú DROP_NOTE khỏi "Lưu ý".

### Luật cũ bị thay (bước gợi ý)
| Luật | Trước | Nay |
|---|---|---|
| BĐK HSMT nêu đích danh (`TRAIT_CTL_ITEM`) | not_met, xếp sau, vẫn hiện | not_met → bỏ; "hoặc tương đương" → chưa rõ |
| Đồng bộ thương hiệu (`syncCheck`) | not_met, xếp cùng động cơ / BĐK | not_met → bỏ |
| Nhiên liệu (`fuelRule`) | not_met, xếp sau, vẫn hiện | bỏ |
| NO_CONTROLLER | not_met, xếp dưới cấu hình có BĐK | bỏ |
| Tỉ số nén (#1627) | not_met, xếp sau | bỏ |
| `keepEight` trần mềm (so số not_met) | cấu hình vượt trần thay cấu hình nhiều not_met hơn | chỉ còn vế "danh sách dưới 8" |
| `NO_WHOLE_NOTE` "đều có điểm không đạt" | có | không còn xảy ra (chỉ còn "không có cấu hình NCC trọn bộ nào") |
| `variantRule` bỏ bản có not_met động cơ | có | vô hiệu (đã bỏ trước) |
| "hoặc tương đương" tổ máy nêu đích danh (`NG.markNamed`), đặc thù hãng động cơ | đã là unclear / không lọc | giữ |
| not_met một nguồn / nguồn mâu thuẫn (`oneSourceChecks`, ⚠) | unclear | giữ, chạy trước bước bỏ |
| Ứng viên (`candidates`, `syncRowVerdict`, máy 60 Hz) | xếp sau, không loại | GIỮ (catalog.md là đầu vào agent) |
Cờ `GENBID_COMPOSED` tắt: `check` cắt 8 trước chấm nên không có cấu hình thay chỗ (cờ mặc định bật).

### Theo lượt (trước → sau, bỏ)
574589 5→4 (1) · 581294 8→0 (8) · 581977 5→0 (5) · 586587 6→6 · 592658 1→1 · 592684/30 6→5 (1) · 592684/500 2→2 ·
594596/300 6→1 (5) · 594596/400 2→1 (1) · 595853 1→0 (1) · 601812 6→6 · 601829 6→1 (2) · 602880 1→1 · 603983 8→8 ·
604739/250 2→2 · 604739/1000 2→1 (1) · 609805 3→1 (2) · 612866 5→1 (0; 4 rời do luật cũ) · 613475 5→3 (2) · 617747 6→2 (4) ·
620458 8→4 (2) · 626251 8→1 (7).

### Dòng không "đúng" trong bảng
- 13 Deutz SQHD275 (581977): NO_CONTROLLER dù có DSE8610 chưa nguồn; vẫn trượt đồng bộ → câu 2.
- 16 Volvo Penta V-385 (581977): "电压调整 ±5%" nhiều khả năng là dải chỉnh điện áp, không phải độ ổn định; vẫn trượt đồng bộ.
- 19 Hyundai HD-33V (592684/30): nguồn ghi AREP đặt được → nên "cần xác nhận"; vẫn trượt số xi lanh / dung tích.
- 25, 27 (594596/400 KOHLER, 595853 Cummins DPK-DC-550): cấu hình internet, lượt đo không có trang đã lưu (`readWeb` rỗng) nên BĐK
  chưa nguồn → NO_CONTROLLER; bản lưu không có not_met này. Trên máy bot (có `web/`) có thể khác: 595853 có thể không về 0.
- 26 (594596/400): oan do luật xuất xứ → câu 1.

### Cách đo
Script tạm ở phiên (không commit): tải `configmatch`, `supplier`, `hsmt` / `notice` / `hsmttext` qua `/api/requests`, dựng chữ HSMT
bằng `hsmtTextOf`, chạy `check(result, { hsmtText, suppliers, readWeb: () => null, origin, sized, sizing })` rồi `rankConfigs`
trên bản sao, cùng dữ liệu với nhánh nền #1627. Hạn chế: không có `composed.json` / `alt-fill.json` / `web/` của lượt gốc.
