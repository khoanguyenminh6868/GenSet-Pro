# Quyết định NCC Khoa duyệt 13/12/2026 — hai PR nháp #1573 (số liệu), #1574 (xoá 2 NCC)
**KẾT LUẬN: xong cả hai PR, KHÔNG merge. Đo đủ, mọi dòng đổi có lý do. Một việc chưa làm được: bruno-generators chưa đổi vai (schema không có vai "tháp đèn") — cần quyết.**
- **#1573** nhánh `claude/quyet-13-12-so-lieu`, đầu `b3612e345eacda6c0c44f40202cf6ef6666666d1` (gốc origin/main 8d4f928b).
  - kaihua n122 HC-65GF-60: `nopower` (chữ nguồn giữ). Bốn tổ máy tên lạ khác không đụng.
  - pingchang n140 "KH420-14" → KH420-1-4 (mục tường minh `ALT_CELL_LIST` + `ALT_OTHER_SUP_CELLS`; `keyOf` vốn đã chung khoá, chỉ đổi chữ).
  - kingway n117 KGD250B: khí, `FUEL_PAGES` mức B (`117.md` dòng 83 "| Fuel | Biogas"). Thay quyết định 20–22/11.
  - taylor TM25 / TM50 / TM80: `POWER_DOUBT`; dải kW 4LE2T 20–25 → 20–22, KDI2504TCR 32–50 → 32–40, KDI3404TCR 47,2–80 → 47,2–52,8.
  - mwm, hiearns-changzhou → `engine_maker`. BẪY: vai `engine_maker` bật luật bố cục bảng, mwm ra 104 động cơ rác ("P5)", "60 Hz"…) → `LAYOUT_ROLE` (chỉ mwm) giữ cách đọc bảng cũ: 0 bản ghi thêm / mất. genpower-turkey, mhi-china giữ.
  - Đo: spec-diff 4 đổi (2 kaihua công suất → trống, 2 pingchang mã), 0 mất / 0 thêm, fuel 2 bản ghi → gas/B, đảo vai 0; `build()`: 4 động cơ + 1 đầu phát đổi (đúng các mục trên); row-flags 178 → 181 (+3 doubt); tab-to-may-so lệch 0 (47.415); verify 0 lỗi; quality không xấu; test suppliers 2.926 (0 hỏng).
  - **Top 30** (do-gop, cùng bidhist 12/12 23:14 UTC, 1.126 lượt): 1.125 y hệt; IB2500001551#0 bỏ TM25 hạng 11 (4 dòng sau lên một hạng, điểm y). Ngoài top 30: KGD250B rời 52 / 53 lượt, HC-65GF-60 rời 11, TM25 rời 1.
- **#1574** nhánh `claude/xoa-2-ncc`, đầu `4a59523d2442d99705ca95d0dea59ad9b832bb5a`: xoá meikangsi-sichuan + panda-power (cn, specs, drafts, sources, 10 mục unread-tables; discover-log thêm `skip`).
  - Đo: spec-diff 0 / 0 / 0; `build()` chỉ 3 BĐK chỉ-tên-hãng bớt panda; tab-to-may lệch 0; verify 0; test 2.921 (0 hỏng); **top 30 1.126 / 1.126 y hệt** (cả danh sách ứng viên).
- Playwright web (#1573): 345 qua, 7 hỏng — cùng các ca tải / xem tệp hỏng y vậy trên origin/main ở máy cloud (tên tệp tải về "download"), không do PR.

## Câu cần quyết (kèm đề xuất)
1. bruno-generators (tháp đèn): schema `role` chỉ có genset_oem / engine_maker / alternator_maker / controller_maker / distributor. Chọn:
   a. Thêm vai mới `other` ("Sản phẩm khác") vào `schema.json` + `verify.mjs` + nhãn `SUP_ROLE` của index.html; config-bot coi như không phải genset_oem (không vào "cả hệ một NCC"). **Đề xuất a**, PR nhỏ riêng, đo top 30.
   b. Giữ genset_oem, ghi chú loại sản phẩm (cách Q5 cũ).
2. Lượt IB2400614433#1 (gói máy CHẠY XĂNG) vẫn nhận KGD250B (khí) làm ứng viên ngoài top 30: luật `fuelOff` sẵn có cho dòng khí qua gói không diesel. Đề xuất: ghi nhận, không sửa trong việc này.

## Phần trên web / Firestore cho điều phối (KHÔNG tự làm)
1. Trước hoặc ngay khi merge #1574: mở màn chi tiết NCC meikangsi-sichuan → bấm **Xoá** (ghi `supdeleted/meikangsi-sichuan`); làm y vậy cho panda-power. Lý do: `supplier-publish.yml` chỉ đăng tệp thêm / sửa (`--diff-filter=AM`), doc `supplier/<id>` vẫn còn; NCC không xoá mềm mà không có ở git → `spec-stamp` ghi vào `ahead` → màn Thông số đi đường cũ.
2. Trước bước 1: kiểm `specmatch/meikangsi-sichuan` (phiên 45-ncc ghi có doc này; phiên này không đọc được Firestore). Không ai dùng thì để nguyên hoặc xoá theo quyết định của Khoa.
3. `spec-todo`: KHÔNG cần đánh dấu (`spec-todo.mjs` đọc từ `cn/`, hai NCC đã không còn).
4. Sau merge #1573: workflow tự đăng lại mwm / hiearns / kaihua / pingchang / kingway / taylor và bản chuẩn (`web/catalog.js` đổi → dấu `readers` đổi). Superadmin thấy ba dòng taylor mới ở "Dòng nghi sai".

## Chi tiết
- Dòng đổi top 30: `quyet-13-12-ncc.tsv` (5 dòng, một lượt). Lý do: TM25 mang `powerDoubt` → row-flags `doubt` mức drop → không là ứng viên; bốn dòng còn lại chỉ lên hạng, điểm không đổi.
- mwm trước `LAYOUT_ROLE`: spec-diff +104 bản ghi động cơ ở 20 bảng (model là chú thích "P5)", "R+5)", nhãn "Elektrische Leistung7)", "60 Hz", "dm3", "min-1"); bốn chỗ: `hasEngineCol`, `engineTable`, `engineModel` (bảng nhãn), luật G bảng đầu phát. Bẫy ghi ở `web/CLAUDE.md` (#1573) và quy trình xoá ở `suppliers/CLAUDE.md` (#1574).
- unread: #1573 "bảng đầu phát của hãng động cơ" 1 → 4 (3 bảng đầu phát của hiearns không đọc như động cơ; trước cũng không ra bản ghi); #1574 bảng không cho bản ghi 4.496 → 4.486.
- bidhist + kết quả đo ở scratchpad phiên (chữ HSMT, không commit). send_message về điều phối bị chặn: báo qua tệp này + `trang-thai/quyet-13-12-ncc.md`.
