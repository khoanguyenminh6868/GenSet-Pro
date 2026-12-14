# ghep-dau-phat-2 — đầu phát ghép theo từng dòng (14/12/2026)

**Kết luận:** xong PR nháp #1697 (nhánh `fix/ghep-dau-phat-theo-dong`, gốc main sau #1690, đầu nhánh `b27a97a0`). Mỗi dòng ứng viên
không ghi đầu phát có danh sách riêng đủ công suất của CHÍNH dòng; dòng chỉ ghi kW quy đổi theo cosφ chỉ để chọn; dòng ngoài 30 dòng
có danh sách chung; gap cho dòng "40 kVA không nói mức"; CLAUDE.md ghi luật đầu phát tờ hãng ngoài danh sách được thay.

**IB2600626251 #6 DP024CAP** (aosif n104, prime 43 kVA): nay ghép **TAL 042 F** (Leroy-Somer, datasheet hãng leroy-somer-fuzhou [1016],
43 kVA ở cột liên tục H / 40 °C, 380 / 400 V). Danh sách riêng của dòng: TAL 042 F, TAL-A42-F, ECP30 3L4 C (trước: chỉ 3 ứng viên
40 kVA của danh sách chung). Check đầu phát của #6: 4 đạt (công suất, AVR, ổn định điện áp, cách điện), 4 chưa rõ, 1 cần xác nhận.

**Số đo** (prep của nhánh dựng lại `alt-fill.json`, rồi `check` + `rankConfigs` trên kết quả Gợi ý đã lưu; không AI, API chỉ đọc):
- Gói cờ bật: 2 / 22 (IB2600603983, IB2600626251), như #1690.
- 626251: so với #1690, 1 cấu hình thiếu đầu phát → 0. Ghi chú "7 ghép, 1 thiếu" → "8 ghép". Thứ tự: DP024CAP 6 → 4,
  QC4102D 4 → 5, QC4105D 5 → 6; #1–3, #7 (4TNV98 + TAL 042 E, thêm gap "dòng chào ghi 40 kVA, không nói prime hay standby"), #8 giữ.
- 603983: cấu hình giống #1690 từng byte (mọi dòng ≥ 750 kVA HSMT; dòng 800 kVA nhận LSA 49.3 L9 / L10 / ECO43 2S4 A).
- `alt-fill.json`: 626251 có 8 mục (trước 3), 603983 có 5; không mục trùng (lỗi trùng của bản đầu đã sửa, có test).
- Lũy đẳng: 3 lần check liên tiếp y nhau ở cả hai gói. Test suppliers + verify: xem trang-thai; CI theo PR #1697.

**Câu chờ Khoa:** xem `cau-hoi/ghep-dau-phat-2.md` (1 câu, không chặn).

---

## Chi tiết

### Thay đổi mã (#1697)
- `altFillOf`: target mang `need` = max(HSMT, `rowKvaNeed`), `kvaWhy`, `conv`, `cands` riêng (`pick(kva)`: cùng luật chỗ / thứ tự cũ, lọc
  `altFit` ở mức dòng; tờ hãng trên mức HSMT: `makerAt` = `makerAltsAt(use, need)` ở prep). `general` = danh sách ở mức HSMT. Tệp =
  hợp, mỗi mục một đầu phát + nguồn, `rows` { `altRowKey` (NCC|n|động cơ|tổ máy): thứ tự }. Có tệp khi dòng ngoài 30 dòng thiếu đầu phát.
- `altFillMd`: một dòng mỗi target "cần ≥ X kVA (lý do): Đi …", một dòng cho dòng ngoài 30 dòng; json không mang `rows`. `ALT_FILL_PROMPT`
  nói chọn ứng viên ghi cho đúng dòng.
- `rowKvaNeed`: chỉ kW + 3 pha → `CONV kva_from_kw` (cosφ spec `pf` của dòng, không thì 0,8), `conv`; 1 pha (`rowPhaseOf` / HSMT) → `skip`.
  `rated` (không nói mức) → gap. Dòng không ghi công suất nào → mức HSMT (như trước #1690).
- `altAuto`: thử `rows` của dòng trước rồi phần còn lại, luôn `altFit` ở mức của dòng; gap quy đổi kW / "không nói prime hay standby"
  trước gap altFillPut (giữ thứ tự khi chạy lại không tệp).
- Nhánh không viết lại lịch sử (force-push bị từ chối): merge `origin/main` (#1690 squash) vào nhánh, hunk xung đột lấy bản nhánh — đã so
  thay đổi của #1690 trên main giống từng dòng `8f62d5e0`; diff nhánh ↔ main chỉ 5 tệp của PR này.

### Cách đo / hạn chế
- Như `ghep-dau-phat.md`: script tạm (không commit), `composed` giữ bản lưu, không `web/` của lượt gốc; 603983 bản chuẩn không dùng
  được lúc đo (khác phiên bản `web/catalog.js`) → prep đường cũ.
- Agent thật chưa chạy với catalog.md mới (không gọi AI): số đo là bước `check` tự ghép, không phải lựa chọn của agent.
