# Bước 5 Q1: một nguồn, không lệch (dấu phiên bản chung) — phần mã

## Tóm tắt (01/12/2026)
- Kết luận: PR NHÁP #1282 (commit 49c197d9, nhánh `buoc-5-q1`, gốc 73f41c24) làm phần 1 của thiết kế mục 7: dấu phiên bản được sinh và
  đăng cùng bản chuẩn, đọc được qua API (trang + bot), luật so DUY NHẤT `stampCheck` trong `web/spec-std.js`, trang KHÔNG trộn
  khi khác dấu, phần thuần của bot (kiểm `readers`, chờ 20 phút, danh sách NCC bỏ + câu ghi rõ) có test nhưng CHƯA nối vào lượt.
- `candidates` / `modelFacts` KHÔNG đổi: `config-bot.mjs` không sửa; tệp nó import có sửa là `web/spec-std.js` (chỉ THÊM hàm).
  So JSON `candidates` main 73f41c24 ↔ nhánh trên toàn `cn/` thật, 32 lượt (8 cỡ × 4 chữ HSMT: trơn, tỉ số nén 17,3, dung tích
  ≥ 5,9 + 6 xi lanh thẳng hàng, 60 Hz chữ V): 960 dòng top + mọi dòng bị loại, 6.465.242 byte, GIỐNG TỪNG BYTE. Không cần đo top 30.
- Test: `suppliers/spec-stamp.test.mjs` 12 / 12; `web/api/test/specstd` + `requests` 40 / 40; Playwright `spec-std.spec.mjs`
  + `cat-saved.spec.mjs` 22 / 22 (6 ca mới về dấu); `cand-*`, `spec-standard*`, `spec-std-compare`, `regress-config`, `config`:
  217 / 217; `verify.mjs`: 436 bản ghi, 0 lỗi.
- Egress: dấu ~45 KB (436 NCC × ~100 B); trang đọc thêm ~45 KB / lần mở phần + `meta=head` vài chục byte; workflow mỗi lượt đọc
  id + updated_at của NCC (~30 KB) + dấu cũ, tải `data` CHỈ NCC có updated_at khác dấu cũ (lần đầu ~10 MB, một lần).
  Trang băm 4 tệp `web/*` của chính nó (cùng URL thẻ script, thường lấy từ bộ đệm; Vercel, không Supabase).
- Cần làm sau merge: KHÔNG cần update-bot (không đổi tệp `bot/`, bot chưa dùng dấu). Lượt workflow đầu (merge này đổi
  `web/spec-std.js` nên tự chạy) ghi dấu đầu tiên; trước khi lượt đó xong, màn Thông số hiện đường cũ kèm dòng "chưa có dấu".
  Kiểm tay sau lượt đầu: log bước "Spec stamp" in số NCC khớp / ahead / chưa lên web; số ahead phải bằng số bản ghi Tìm NCC
  chưa merge (rủi ro 7.4: so `h` qua JSON khoá sắp xếp).
- Chờ Khoa (kèm đề xuất, chi tiết ở mục "Chờ Khoa"):
  1. Cùng dấu mà model không có số trong bản chuẩn: giữ đường cũ cho model đó (như nay) hay để trống? Đề xuất GIỮ tới khi bản
     chuẩn có số cc → L cho mọi model (dung tích model chỉ ghi cc sẽ mất số nếu để trống).
  2. Bot hết hạn chờ mà mã đọc khác (`readers`) hoặc dấu đang "writing": Q1-A chỉ nói về NCC. Đề xuất: lượt chạy bằng đường cũ
     (không dùng bản chuẩn) và ghi rõ "không dùng được bản chuẩn: …", KHÔNG dừng lượt. Code hiện trả `drop = null` + câu ghi
     rõ, để PR nối quyết.
  3. `READERS` chỉ gồm danh sách thiết kế + `web/spec-std.js`; tệp config-bot import gián tiếp (verify.mjs `norm`,
     row-flags-lib…) đổi thì bản chuẩn có thể đổi mà dấu không báo. Đề xuất: PR sau tính bao đóng import của
     `spec-standard.mjs` thay danh sách tay (và `paths` của workflow theo đó).

## Kế hoạch chia bước (ghi TRƯỚC khi viết mã, 01/12/2026)

Gốc `origin/main` 73f41c24, nhánh `buoc-5-q1`, worktree `wt-b5-q1`. Thiết kế: `nghiem-thu/buoc-5-ke-hoach.md` mục 7.

PR này (Q1 phần 1, KHÔNG đổi `candidates` / `modelFacts`, không nối dấu vào lượt bot):
1. **Dấu phiên bản được sinh và đăng cùng bản chuẩn**: script mới `suppliers/spec-stamp.mjs` ghi dòng `spec_std` id
   `meta:current` (`part = "meta"`, không đổi schema): `{ state, commit, readers: sha256 từng tệp mã đọc, suppliers: { id: { u, h } },
   ahead, notOnWeb, at }`. Workflow `supplier-publish.yml`: bước `Spec stamp (bắt đầu)` ĐẦU lượt ghi `state: "writing"`,
   bước `Spec stamp` SAU `Spec standard` (chỉ khi các bước trước thành công) ghi `state: "done"`. Bước lỗi → dấu ở "writing" → hai
   phía tự thấy lệch. `spec-standard.mjs` không đánh dấu `meta:*` là gone. CHƯA đăng lại bản ghi web ở sau git (vá đường 2): chỉ
   ghi vào `ahead` (PR sau).
2. **Đọc dấu qua API**: `GET /api/specstd?meta=1` (trang, token thành viên) và `?meta=head` (chỉ `state` + `at`, kiểm lại sau khi
   tải); `GET /api/requests?kind=specstd-meta` (bot, ingest token sẵn có).
3. **Luật so dấu DUY NHẤT** `stampCheck` + danh sách `READERS` (có `web/spec-std.js`) trong `web/spec-std.js` (hàm thuần; trang và
   bot dùng chung). Test: danh sách `paths` của workflow chứa đủ `READERS`.
4. **Web không trộn**: màn "Thông số" tải dấu, tải nhóm, đọc lại `meta=head`; khác dấu (NCC trên trang có `updated_at` khác dấu /
   nằm trong `ahead` / mã đọc `web/*` khác / dấu đang "writing" / không có dấu) → đường cũ cho CẢ màn + dòng ghi rõ lý do. Cùng
   dấu → như hôm nay (model không có số giữ đường cũ: CHƯA đổi thành "để trống", xem Chờ Khoa).
5. **Bot: phần thuần** `suppliers/stamp-gate.mjs`: băm `READERS` của checkout bot, `gateOf` (Q1-B kiểm chặt `readers`, Q1-A danh
   sách NCC phải bỏ), `waitGate` chờ tối đa 20 phút (Q1-C) rồi trả danh sách NCC bỏ + câu ghi rõ. Có test với `io` giả. CHƯA nối
   vào `prep` / `config-bot.mjs`: nối chỉ có nghĩa khi bot đọc số của bản chuẩn (PR sau), nối sớm chỉ làm lượt bỏ NCC vô cớ.

PR sau (không ở PR này):
- Q1 phần 2: nối `waitGate` vào `prep` (sau cờ TẮT mặc định), ghi "N NCC chưa vào bản chuẩn" vào kết quả trên web; bot đọc doc
  `spec_std` (`kind=specstd-stamps` / `kind=specstd&ids=`, bộ đệm theo hash, chỉ engine / alternator / controller ~12 MB lần đầu).
- Đăng lại bản ghi web ở sau git trong `Spec stamp` (vá đường 2 của 7.1).
- Chuyển từng luật `candidates` sang số của bản chuẩn (sau cờ TẮT, mỗi luật một PR, đo top 30).
- Phiếu của NCC loại trừ / xoá mềm (7.2 d).

Chứng minh "y hệt main": PR này không sửa `config-bot.mjs`; `config-bot.mjs` import `web/spec-std.js` (có sửa, chỉ THÊM hàm) →
chạy `suppliers/cand-*.test.mjs` + so JSON `candidates` main ↔ nhánh trên các gói mẫu của test.

## Đã làm (chi tiết)
- `web/spec-std.js`: `READERS` (13 tệp: danh sách mục 7.1 + `web/spec-std.js`), `WEB_READERS` (4 tệp web), `STAMP_ID`,
  `stampCheck(stamp, { suppliers, readers })` → `{ ok, reason: none | writing | readers | suppliers, readers, stale: [{ id, why:
  new | changed | ahead }] }`. Thời điểm so bằng `Date.parse` (µs của Postgres cắt về ms ở cả hai bên).
- `suppliers/spec-stamp.mjs`: `stampOf` (thuần), `webSuppliers` (tải tăng dần), `run("begin" | "done")`; `stable` chép 1 dòng
  từ spec-standard (import spec-standard sẽ nạp cả config-bot).
- `suppliers/stamp-gate.mjs`: `textHash` (CRLF → LF), `readersOf`, `gateOf`, `noteOf`, `waitGate` (chờ mỗi 60 s, tối đa 20 phút).
- Workflow: 2 bước mới; `paths` không đổi (đã có `web/spec-std.js`).
- API: `api/specstd.js ?meta=1|head` (token thành viên, RLS), `api/requests.js kind=specstd-meta[&head=1]` (ingest token).
- Trang: `shim.js genbidSpecStdMeta`, `genbidReaderHashes` (crypto.subtle); `index.html specStdOf` đọc dấu trước, kiểm `head`
  sau; `specStdCheck` (memo theo `catSig`, nên NCC đổi qua realtime lúc màn đang mở cũng chuyển sang đường cũ); `catStdNoteHtml`
  ở danh sách và chi tiết; `catGroups` khác dấu trả `e.specs`.
- Test mới: 7.5 (1)–(5) ở `spec-stamp.test.mjs` (đăng dở / bản chuẩn cũ = `changed`, Spec standard lỗi = `writing`, mã khác =
  `readers`, Tìm NCC chưa merge = `ahead` / `new`); (6) đăng lại và (7) NCC loại trừ: chưa làm (PR sau). Playwright 6 ca.
- Chưa kiểm: hàm băm của trình duyệt (`genbidReaderHashes`) so với `textHash` của Node trên Vercel thật: cùng thuật toán
  (sha256 UTF-8, CRLF → LF, 16 ký tự hex đầu); lượt chạy thật đầu tiên sẽ cho thấy (lệch → màn ghi "mã đọc của trang khác").
