# do-gop đo bằng chữ HSMT của bot thật (C3 soat-1779-1780)

**Kết luận**: `do-gop.mjs` nay dựng chữ HSMT như bot thật (`hsmtTextOf` + "Yêu cầu khác"); `--text bidhist` giữ kiểu cũ để so với số đo trước.
Đổi kiểu chữ làm khác **810 / 1.129 lượt top 30 (~72 %) ở 663 / 903 gói**. Mọi lượt đổi đều ở gói có chữ hsmttext; gói lấy lại chữ bidhist: 0 đổi.
Lý do của mọi lượt đổi là chữ HSMT khác (chữ bot dài gấp ~2–6 lần, có thêm chương / thông báo mời thầu): `hintsOf` / `syncOfRun` / `originOfHsmt` ra khác.
Ca tàu IB2200044785: luật tàu (#1779) **bắt được ở CẢ HAI kiểu** (tên gói nằm trong `hintsOf`), top 30 y nhau; 15 gói có luật tàu, cả 15 bắt ở cả hai kiểu → #1779 không làm lệch đo cũ.

- PR: #1783 (nháp) https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1783 — head 0ace4e7f (đã gộp main b998b331 có #1779).
- Đo: cặp 1 trên main 3ef7c636 (trước #1779), cặp 2 trên main b998b331 (sau #1779); mã do-gop của nhánh; cùng `bidhist` (tải 2026-12-15T17:11Z, 1.630 doc) và cùng kho chữ HSMT (17:12Z: hsmt 970, hsmttext 1.143, notice 0, configmatch 0) tải một lần, chạy tuần tự.
- Cặp 1: 1.129 lượt mỗi kiểu, 0 lỗi; mới 3.454 s / RAM 5,55 GB, cũ 2.870 s / 5,48 GB. Đổi 811 (đổi tập 710, thứ tự 30, điểm top 19, cả ba 52); dòng ra 9.692 / vào 9.340.
- Cặp 2: 1.129 lượt, 0 lỗi; mới 3.440 s / 5,70 GB, cũ 3.403 s / 5,34 GB. Đổi 810 (đổi tập 708, thứ tự 31, điểm top 18, cả ba 53); dòng ra 9.677 / vào 9.324.
- Nguồn chữ kiểu mới: 964 gói hsmttext; 26 gói lấy lại chữ bidhist (20 không có doc hsmt, 6 hsmt `textChunks` = 0); "Yêu cầu khác" 0 gói (kho chưa có `configmatch.result.extra`).
- Đầu vào khác hay gặp nhất (cặp 2, số lượt): hints.volt 623, wants 600, comprReq 282, minPrime 208, maxFuel 172, minCyl 171, phase 167, madeRule 152, sync 143, maxFuel75 131, freq 130, compr 129, engineMakes 119, cylLayout 114, minDisp 110; origin 47, basis 44, gs 59, partsOnly 41. "Không rõ vì sao" 0, "chỉ câu trích khác" 0.
- hints.marine: 4 lượt (cặp 2) chỉ khác câu trích, cùng có / không — không lượt nào đổi vì luật tàu.

## Cách đo
- Kiểu mới: `node suppliers/do-gop.mjs <wt> <wt>/suppliers/cn out.json --bidhist bidhist.json --hsmt hsmt.json` (mặc định `--text bot`); kiểu cũ thêm `--text bidhist`.
- So: script phiên (không commit) dựng lại đầu vào của từng lượt ở hai chữ (runs, hints, origin, basis, sync, partsOnly, gs) và ghi trường khác; giá trị đã lọc bỏ câu trích / chữ HSMT.
- Danh sách: `do-gop-hsmttext.tsv` (cột `cap` = cặp; lượt, loại, số dòng ra / vào, nguồn chữ, độ dài chữ cũ / mới, đầu vào khác), `do-gop-hsmttext-tau.tsv` (15 gói có luật tàu).
- Kiểm: `node --test suppliers/do-gop-hsmttext.test.mjs suppliers/do-gop-resume.test.mjs` 14 / 14 (tự chạy, trước + sau gộp main). CI trên 0ace4e7f: suppliers, server xanh (vd. https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49599585375).
- Chưa kiểm: `--text bidhist` ra y từng byte do-gop cũ trên dữ liệu thật (chỉ đọc mã + test stub; hai kiểu ra y nhau ở 26 gói cùng chữ là dấu hiệu gián tiếp).

## Giới hạn còn lại (ghi ở suppliers/CLAUDE.md)
- Danh sách gói, `kvas`, ngữ cảnh `sizesOf` vẫn từ bidhist ở cả hai kiểu; bot thật lấy cỡ máy từ Phân tích (`sizesFor`): chưa theo.
- Số đo top 30 cũ (`do-gop-luot-*`) là kiểu bidhist: so với số mới phải chạy `--text bidhist`.

## Câu hỏi cho Khoa
- C1: cho do-gop lấy cỡ máy như bot (`sizesFor` từ Phân tích) không? Đề xuất: việc riêng, đo như lượt này.
- C2: mặc định `--text bot` (số mới không so thẳng với lượt cũ). Đề xuất: giữ, ghi kiểu chữ trong meta (đã có `meta.chu`).
