# buoc-5-sua-a — sửa trước khi bật cờ GENBID_STD_ENGINE (soát #1299), 01/12/2026

- **KẾT LUẬN**: A1, A2, A4, A5, B1–B5 đã sửa + test; cờ vẫn MẶC ĐỊNH TẮT, cờ tắt giống main. PR nháp **#1305** (nhánh `buoc-5-sua-a`, đầu 99d37874). Không merge.
- **Cờ tắt = main**: `do-gop.mjs` mẫu 200 doc bidhist (seed 1299, LCG + Fisher–Yates trên id sắp xếp, từ `doc-cache\bidhist.json` chụp 14:57Z;
  101 gói / 110 lượt, 0 lượt lỗi), main 6d17a4fa ↔ nhánh, không đặt biến cờ: sha256 GIỐNG `5564bed7695c642a969bd8e002eb897d006b8cc995fde26b118a66344f403f07`.
  (Mẫu khác mẫu của phiên soát: tệp của họ không còn; cách chọn ở `scratchpad\mau.mjs`, bidhist mẫu ngoài repo, không commit.)
- **Test**: `suppliers/` std / stamp / cover-prep / spec-readers / cand-* / regress-config / check-idempotent (25 tệp) **252/252**; `web/api/test/*` **220/220**
  (`specstd*` 17/17). CI: xem trạng thái PR (chờ trong lượt; kết quả ghi ở `trang-thai/buoc-5-sua-a.md`).
- **A1 tái hiện**: thêm 2 test vào `std-engine.test.mjs`; trên mã CHƯA sửa: `not ok 20` (502 hai lần rồi tốt → gói 2/3 vẫn đường cũ), `not ok 21` (writing 20 phút
  rồi đăng xong → gói sau vẫn đường cũ); sau sửa: xanh. Sửa: `stdForRun` giữ Promise trong `memo.gates` lúc đang quyết (gói song song dùng chung), quyết xong
  `!r.std` (hoặc ném) thì xoá khoá; `memo.waitedMs` vẫn cộng dồn (gói 2 không chờ lại 20 phút).
- **A2**: `mergeFindIntoConfig` bỏ tham số `stdRun`; quyết `stdRunOf(all)` MỘT lần (khi có cấu hình mới cần đối chiếu), `all = withFound(suppliers, records)` =
  đúng danh sách truyền cho `checkNewConfigs`. `find` và lệnh `merge-find` không truyền quyết định cũ. Test dò mã `cover-prep` sửa theo (đòi `stdRunOf(all)` trước
  `checkNewConfigs`, không đường nào truyền `stdRun` cho `mergeFindIntoConfig`); test hành vi `std-truoc-bat` "A2": trước khi thêm → dùng được; thêm NCC `n` mới →
  đường cũ, ghi "n: mới trên web, chưa có trong bản chuẩn". Cờ tắt: `stdRunOf` trả null không I/O → y main.
- **A4**: `allDocs` ghi `updated_at` của từng bản ghi trả về vào WeakMap (`rememberStamp`; đầu ra không đổi); `stdOfRun` thật lấy `stamps` từ bản ghi lượt
  (`readStampOf`); chỉ khi có bản ghi chưa biết mới đọc `kind=stamps&coll=supplier` và chỉ lấy phần của id chưa biết. Test "A4" (máy chủ giả đếm lần gọi): web đã có
  a mới (U2) + bản chuẩn dựng từ a mới, lượt dùng a cũ (U1) → đường cũ "a: sửa sau lần đăng bản chuẩn", 0 lần đọc web; trước sửa cổng lấy U2 từ web nên "khớp".
  Giới hạn: `allDocs` rơi về đọc cả collection (`whole()`) thì không biết `updated_at` → vẫn đọc từ web như cũ (cách cũ).
- **A5**: `web/api/_sandbox.js botEnv` truyền `GENBID_STD_ENGINE` của Vercel khi có (không đặt = không truyền); `bot/sandbox/start-bot.sh` `export
  GENBID_STD_ENGINE="${GENBID_STD_ENGINE:-0}"` (không bị `unset` cùng bí mật); README sandbox ghi: bật ở Windows thì đặt cả biến Vercel. Chỉ sửa bản trong git;
  **điều phối cần**: không có tệp nào của `genbid-hsmt\` đổi (start-bot.sh nằm ở `bot/sandbox/`, sandbox tự kéo từ git), nên KHÔNG cần chép sang `genbid-hsmt\`.
  Test `wake.test.mjs` (botEnv + dò `start-bot.sh`); `bash -n` đạt.
- **B1** `waitGate` gắn chỗ lỗi `gate.what` = stamp / stamps / readers; câu: "không đọc được dấu phiên bản của bản chuẩn" / "…danh sách nhà cung cấp trên web để so
  với bản chuẩn" / "…mã đọc trên máy bot để so với bản chuẩn" (+ "(quá 30 giây…)"). **B2** chờ "writing" đo bằng `now()` từ lần đầu thấy writing (gồm thời gian
  đọc); test: mỗi lần đọc 30 s → dừng ≤ 20,5 phút đồng hồ (trước ~30). **B3** câu: "chờ N phút vẫn chưa xong (cả lượt bot đã chờ M phút, tối đa 20 phút mỗi lượt
  bot)" / "lượt bot này đã chờ N phút ở gói trước (tối đa 20 phút mỗi lượt bot) nên không chờ thêm"; phút làm tròn XUỐNG. **B4** `{ timeout: 10000 }` cho 2 test hạn
  + 2 test mới dùng máy chủ giả. **B5** test A1, A2, A4, B1, B2, A5.
- **CHƯA LÀM**: A3 (mhiet n105, nhánh `gan-theo-vi-tri-cot` của phiên khác; brief cấm), `web/catalog.js` không đụng. Không chạy `do-gop` đủ ~1.000 lượt (mẫu 110
  lượt; mã đổi không nằm trên đường `candidates`). Không chạy cờ bật trên dữ liệu thật / Supabase.
- **Câu cần Khoa quyết**: không có mới. (Bật cờ vẫn là quyết định của Khoa; khi bật phải đặt CẢ biến người dùng Windows lẫn biến Vercel `GENBID_STD_ENGINE=1`.)
- Ghi chú quy trình: phần test B1/B2 của `spec-stamp.test.mjs` được nối vào tệp bằng heredoc bash (trái PHIEN-CON "Sửa bằng Edit/Write"); nội dung đã kiểm chạy
  đúng (20/20), không có dấu gạch chéo ngược bị hỏng.

## Chi tiết

### Tệp đổi (12)
`suppliers/std-engine.mjs` (A1), `suppliers/stamp-gate.mjs` (B1–B3), `suppliers/config-bot.mjs` (A2, A4), `suppliers/CLAUDE.md` (bẫy), `web/api/_sandbox.js`,
`bot/sandbox/start-bot.sh`, `bot/sandbox/README.md` (A5); test: `std-engine`, `spec-stamp`, `std-truoc-bat`, `cover-prep`, `web/api/test/wake`.

### Lệnh kiểm
- `node --test suppliers/std-engine.test.mjs` trên mã chưa sửa (sau khi thêm test): `# pass 18 # fail 3` (19: câu B3 mới; 20, 21: A1).
- `node --test <25 tệp suppliers liên quan>`: `# tests 252 # pass 252 # fail 0`; `node --test web/api/test/specstd*.test.mjs`: 17/17; `web/api/test/*.test.mjs`: 220/220.
- `node suppliers/do-gop.mjs <main 6d17a4fa | nhánh> suppliers/cn out.json --bidhist mau.json` (cờ không đặt): cùng sha256 ở trên; meta 101 gói / 436 NCC / 110 lượt / 0 lỗi.

### Hành vi sau sửa (cờ bật)
| Ca | Trước | Sau |
| --- | --- | --- |
| Gói 1 đọc dấu lỗi thoáng qua, gói 2 cùng dữ liệu | dùng lại "đường cũ" của gói 1 tới hết lượt | quyết lại, dùng được nếu dấu đã đọc được |
| writing 20 phút ở gói 1, đăng xong sau đó | gói sau vẫn đường cũ, câu "chờ 20 phút vẫn chưa xong" | gói sau quyết lại, không chờ, dùng bản chuẩn |
| Gói song song cùng khoá đang chờ | một lần chờ | một lần chờ (giữ Promise lúc đang quyết) |
| Tìm NCC thêm NCC mới rồi đối chiếu cấu hình | dùng quyết định trước khi thêm (std với danh sách có NCC chưa vào bản chuẩn) | quyết lại → "new" → đường cũ (K4) |
| NCC được đăng lại giữa lúc lượt đọc và lúc quyết | so `updated_at` MỚI của web → có thể "khớp" với bản chuẩn mới | so `updated_at` của bản ghi lượt dùng → lệch → đường cũ |
| Bot sandbox | không mang cờ | mang cờ Vercel, mặc định tắt |
