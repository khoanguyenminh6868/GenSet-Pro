# buoc-5-sua-n — sửa N1–N6 của soát #1305 trước khi bật cờ GENBID_STD_ENGINE, 01–02/12/2026

- **KẾT LUẬN**: N1–N6 đã sửa + test; cờ vẫn MẶC ĐỊNH TẮT, cờ tắt giống main. PR nháp **#1306** (nhánh `buoc-5-sua-n`, đầu 50d5ff26), CI xanh
  (suppliers, server, bot, Vercel). Không merge, không bật cờ.
- **Cờ tắt = main**: `do-gop.mjs` cùng mẫu 200 doc bidhist của buoc-5-sua-a (`mau.json`, chụp 14:57Z 01/12; 101 gói / 436 NCC / 110 lượt / 0 lỗi),
  main 440913c3 ↔ nhánh 50d5ff26, không đặt biến cờ: sha256 GIỐNG `5564bed7695c642a969bd8e002eb897d006b8cc995fde26b118a66344f403f07` (trùng số của #1305).
- **Test cục bộ**: `suppliers/*.test.mjs` 2197/2197; `web/api/test/*` 220/220; `bot/test/*` 183/183.
- **Đỏ trước / xanh sau** (test mới chạy trên `std-engine.mjs` + `stamp-gate.mjs` của main): N1 đỏ (chờ 300 s thay 60 s), N2 đỏ (gói 2 xong phút 30
  thay 20), N3 đỏ (vẫn dùng bản chuẩn); trên nhánh xanh.
- **N1**: `runMemo().retried` = khoá dữ liệu đã thử lại 1 phút trong lượt mà vẫn không dùng được; gói sau cùng khoá đọc dấu MỘT lần, không ngủ.
  5 gói nối tiếp: 1 phút, 6 lần đọc (trước 5 phút, 10 lần). Câu gói sau: "…đã kiểm lại ở gói trước trong lượt bot này, vẫn lệch". "writing" vẫn chờ.
  Dấu khớp lại giữa lượt (cùng dữ liệu) → gói sau dùng bản chuẩn.
- **N2**: ngân sách chờ tính theo đồng hồ trên hợp các khoảng chờ (`busy` / `since` / `waitedMs` trong memo; `waitGate` nhận `budget`, đọc lại phần
  còn MỖI vòng). Gói 2 bắt đầu phút 10 chỉ chờ tới phút 20; memo = 20 phút. Câu "cả lượt bot đã chờ M phút" lấy M từ đồng hồ chung, chỉ in khi M lớn
  hơn số phút của chính gói → không còn "40 phút (tối đa 20)". Chữ "ở gói trước" (ca hết ngân sách) đổi thành "ở gói khác" (gói kia có thể đang chờ song song).
- **N3**: NCC của lượt không có trong `kind=stamps` → mục `updated_at: null` → lệch, why `nostamp`, câu "không có trong danh sách nhà cung cấp trên web,
  không biết bản chuẩn đã tính chưa" (không viết "mới trên web" vì không đúng). Hệ quả như "new": cả lượt đường cũ (K4).
- **N4**: test mới khoá M6 (bản ghi qua `allDocs` với máy chủ giả có `kind=docs&ids`), M5 (biết một phần → chỉ NCC chưa biết lấy dấu web), M12
  (làm tròn xuống). Chạy đột biến: M5, M6, M12 đều làm test đỏ.
- **N5**: `mergeFindIntoConfig`: `stdRun.note` (đường cũ) vào `result.notes` của cỡ máy trước khi đối chiếu; khoá bằng test dò mã (`cover-prep`), chưa có
  test hành vi (hàm gọi web + agent).
- **N6**: README sandbox: đổi biến Vercel chỉ có hiệu lực sau deploy kế tiếp (commit mới đụng `web/`); bot sandbox đang chạy giữ cờ cũ tới lần khởi động sau.
- **Không đụng**: `web/catalog.js`, `suppliers/spec-standard.mjs`, `web/spec-std.js`, tệp màn Thông số; không tệp nào của `genbid-hsmt\` đổi.
- **Câu cần Khoa quyết**: không có mới (bật cờ vẫn là quyết định của Khoa; khi bật đặt CẢ biến Windows lẫn biến Vercel).
- Ghi chú quy trình: đột biến thử tạm bằng Edit rồi chép lại bản gốc từ scratchpad; không commit.

## Chi tiết

### Tệp đổi (8)
`suppliers/std-engine.mjs` (N1, N2, N3), `suppliers/stamp-gate.mjs` (N2 `waitGate` budget + `noteOf` totalMs, N3 `gateOf` nostamp), `suppliers/config-bot.mjs`
(N5), `bot/sandbox/README.md` (N6); test: `std-engine.test.mjs` (N1, N2 với đồng hồ ảo cho gói song song, N3; sửa 2 regex "gói khác"),
`spec-stamp.test.mjs` (M12), `std-truoc-bat.test.mjs` (M5, M6; máy chủ giả thêm `kind=docs&ids`), `cover-prep.test.mjs` (N5).

### Lệnh kiểm
- `node --test --test-name-pattern="^N[123]" suppliers/std-engine.test.mjs` trên mã main: `# pass 0 # fail 3`.
- `node --test suppliers/*.test.mjs` 2197/2197; `web/api/test/*.test.mjs` 220/220; `bot/test/*.test.mjs` 183/183.
- `node suppliers/do-gop.mjs <main 440913c3 | nhánh> suppliers/cn out.json --bidhist mau.json --fresh` (không đặt cờ): cùng sha256 ở trên.

### Chưa kiểm được
Supabase / web thật; cờ bật trên dữ liệu thật; sandbox thật; N5 chạy trọn (agent).
