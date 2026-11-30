# Bước 5 Q1: một nguồn, không lệch (dấu phiên bản chung) — phần mã

## Tóm tắt
(đang làm; tóm tắt cố định ghi khi xong)

## Kế hoạch chia bước (ghi TRƯỚC khi viết mã, 01/12/2026)

Gốc `origin/main` 73f41c24, nhánh `buoc-5-q1`, worktree `wt-b5-q1`. Thiết kế: `nghiem-thu/buoc-5-ke-hoach.md` mục 7.

PR này (Q1 phần 1, KHÔNG đổi `candidates` / `modelFacts`, không nối dấu vào lượt bot):
1. **Dấu phiên bản được sinh và đăng cùng bản chuẩn**: script mới `suppliers/spec-stamp.mjs` ghi dòng `spec_std` id
   `meta:current` (`part = "meta"`, không đổi schema): `{ state, commit, readers: sha256 từng tệp mã đọc, suppliers: { id: { u, h } },
   ahead, notOnWeb, docs, at }`. Workflow `supplier-publish.yml`: bước `Spec stamp (bắt đầu)` ĐẦU lượt ghi `state: "writing"`,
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
