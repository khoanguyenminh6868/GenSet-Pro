# buoc-5-3viec: ba việc Khoa duyệt 30/11/2026 (viết 01/12/2026)

## Tóm tắt
1. **Kết luận:** cả ba việc đã làm xong, mỗi việc một commit, một PR NHÁP https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1289 (nhánh `buoc-5-3viec`). Chưa merge, chưa `gh pr ready`.
2. **CI của PR:** xem mục "CI" bên dưới.
3. **Không đổi** `web/catalog.js`, `suppliers/config-bot.mjs`, `bot/` (diff so `origin/main...HEAD` = 0 byte) → `candidates` không đổi.
4. **Việc A** (`5304d390`): màn chi tiết nhóm dung tích thêm dòng "còn N nguồn … chưa tính". 2.733 model: 0 số đổi; 80 model có dòng (57 model / 60 nguồn thiếu đơn vị; 23 model / 23 nguồn số chưa đọc chắc được). N khớp 2.733 / 2.733 với phép đếm độc lập.
5. Doc: bỏ `unread` + `hash` thì 9.851 / 9.851 giống hệt; 42 doc động cơ đổi; +1.721 byte (49.384.477 → 49.386.198).
6. **Việc B** (`991cbc40`): bỏ `maker` + `hash` thì 9.851 / 9.851 giống hệt; thêm cờ đúng **1.650** giá trị (đầu phát 1.474, động cơ 176, BĐK 0), mất 0; 104 doc đổi; +21.450 byte. Khớp con số 1.650 đã nêu.
7. **Việc C** (`6c94e26a`): test mới `suppliers/spec-readers.test.mjs` (4 test) tự tính bao đóng import, tệp trang nạp, và chạy thật; tệp trên đường tính thiếu ở `READERS` → đỏ.
8. **Khác brief:** `web/bidprice.js` CÓ trên đường tính (`isEngineMakerOf` → `supplierFamily` → `familyOf`) → đã thêm vào `READERS` + `paths` của `supplier-publish.yml`.
9. Test cục bộ (head `6c94e26a`): spec-* 66/66; web api + static 219/219; cand-* 120/120; 72/72 test liên quan; `verify.mjs` 436 bản ghi 0 lỗi; Playwright spec-std (Edge) 14/14.
10. **Chưa kiểm:** Supabase thật, egress thật, top 30 (không đụng `candidates`).
11. **Sau merge:** dấu phiên bản lệch (READERS đổi) → màn Thông số ở đường cũ tới khi workflow đăng lại.
12.
13. ## Câu cần Khoa quyết (đề xuất)
14. **Q1** Chữ cho nguồn "22,921 L": hai câu riêng ("không rõ đơn vị" / "chưa đọc chắc được") hay một câu? Đề xuất **giữ hai câu** (nguồn này có ghi đơn vị L).
15. **Q2** `bidprice.js` trong `READERS` làm mỗi lần sửa Gợi ý giá phải đăng lại bản chuẩn. Đề xuất **giữ ở PR này**, PR sau tách `familyOf` ra tệp nhỏ.
16. **Q3** 3 model nguồn ghi hãng mâu thuẫn (2110D, 490D, K4100ZD; 9 giá trị) cũng có cờ vì `make` rỗng. Đề xuất **giữ** theo đúng luật đã duyệt.

## CI

Đọc lúc khoảng 00:30Z ngày 01/12/2026, head `6c94e26a`: **4 qua, 0 đỏ, 1 bỏ qua, 2 còn đang chạy (`web`, `suppliers`)**. Đã qua: `api`, `server`, Vercel (Ignored Build Step), Vercel Preview Comments. Kết quả hai job còn lại lúc đó CHƯA biết; job `suppliers` chạy cả `spec-readers.test.mjs` (test chạy thật chậm), lần đầu trên Linux, cần xem cả thời gian.

Lần đọc cuối trước khi dừng phiên: **5 qua, 0 đỏ, 1 job còn đang chạy** (một trong `web` / `suppliers`; công cụ không nêu tên). Cần đọc lại trước khi merge.

## Việc A: chi tiết
- Mã: `spec-standard.mjs` (`UNREAD_FIELDS`, `Bag.skip` / `unread`, `doc.unread.displacement`), `spec-std.js` (`dispLeftOf`, `dispLeftText`, `groupOf` trả `note`), `api/specstd.js` (cột `unread` chỉ khi `sup=1`), `index.html` (gộp `unread` giữa các lượt tải, in dòng), `spec-std-compare.mjs` (2 cột TSV mới).
- So cũ ↔ mới (`--group disp`): cột 1–14 giống hệt trên 2.733 model (khớp 2.050, gộp 489, bằng phiếu 105, đầu khác 15, mất / thêm 0, chỉ đường cũ 74).
- 60 nguồn thiếu đơn vị: jlmech-wuhan, tellhow-power. 23 nguồn chưa đọc chắc: powerpack ("22,921 L": phẩy + 3 chữ số).
- Ngoài màn (không có số lít nên giữ đường cũ, không có dòng): 19 model số mơ hồ, 55 model chỉ thiếu đơn vị.
- Danh sách 80 model kèm chữ nguồn: `buoc-5-3viec.tsv`.

## Việc B: chi tiết
- Mã: `isPartMaker` của `spec-standard.mjs`: vai đúng loại doc và `make` rỗng → có cờ; `make` có hãng thì như cũ (`isEngineMakerOf`). `ids`, gộp bắc cầu không đổi; `specstd.js` và màn không đổi hành vi.
- Theo NCC hãng: leroy-somer-fuzhou 860, mecc-alte 313, stamford-avk-china 301, cameo-power 57, power-hf 35, yunnei-power 30, hanma-tech 20, shengdong-dongying 12, weichai-power 10, ricardo-weifang 9, changsong-weifang 3 (cộng 1.650).
- Kích thước: alternator 5.540.289 → 5.559.451; engine 7.553.798 → 7.556.086; tổng 49.386.198 → 49.407.648. 104 doc đổi (67 engine, 37 alternator).
- 20 ví dụ ở mô tả PR; đủ 1.650 giá trị: `buoc-5-3viec-maker.tsv`.
- JFG1500-6/6300 (shengdong-dongying, speed) trông như mã máy phát: CHƯA KIỂM.

## Việc C: chi tiết
- Kiểm 1: bao đóng import của `spec-standard.mjs` ⊂ `READERS` ∪ `SKIP` (16 tệp, mỗi tệp một lý do) ∪ `DATA_SKIP` (4 tệp .json); mục bỏ qua thừa hoặc trùng `READERS` → đỏ.
- Kiểm 2: script / worker `web/index.html` nạp ⊂ `READERS` ∪ `PAGE_SKIP` (busy.js, shim.js, catalog-worker.js).
- Kiểm 3: dựng bản chuẩn thật trên `cn/` với precise coverage; mọi tệp repo có hàm được gọi phải ở `READERS`.
- Chọn danh sách bỏ qua tường minh thay vì thêm hàng loạt vào `READERS` (dấu không đổi khi sửa tệp không liên quan).
- Trước khi thêm `bidprice.js`, kiểm 1–3 đỏ đúng tệp đó. `familyOf` được gọi khoảng 2.800 lần khi dựng. `bidprice.js` có 34 commit từ 01/11 (config-bot 200, catalog 119). Nội dung `bidprice.js` không sửa.
- Giới hạn: không thấy hằng số lấy từ tệp bỏ qua (không gọi hàm) hay tên tệp ghép bằng biến.
- Kiểm 3 chậm (một lần đo ~354 s trên máy này).

## Chưa làm / chưa kiểm
- Không đo top 30. Không thử Supabase thật. Egress thêm cột `u_displacement` mỗi dòng khi tải nhóm dung tích (ước vài chục KB / lượt, chưa đo).
- Dòng "chưa tính" chỉ ở màn chi tiết.
- Playwright toàn bộ không chạy cục bộ (CI chạy).
- `stamp-gate.mjs` phía bot vẫn chưa nối.
- Số "việc 14 / 15" của brief không tìm thấy trong sổ (đã grep `so-dieu-phoi.md`, `chi-tiet-viec-mo.md`).
- Gốc nhánh e2a30df8; `main` đã thêm #1287 (tóm tắt lượt bot), #1288 (bộ nhớ) sau đó; PR báo MERGEABLE.
