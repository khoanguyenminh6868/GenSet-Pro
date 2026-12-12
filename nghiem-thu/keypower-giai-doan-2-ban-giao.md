# Keypower OCR giai đoạn 2 — BÀN GIAO lần 2 (12/12/2026 ~23:10 UTC)

Phiên trước làm từ lượt 4 tới lượt 9 (bàn giao lần 1 đã xong hết 6 bước). Bàn giao vì context phiên dài, không vì bị chặn.

**Đang chạy:** lượt 10 (run 49036350839, nhánh `ocr/keypower-run` đầu `bc2d6917`). Lượt xong → làm "Mỗi lượt" dưới.

**Mỗi lượt (luật điều phối 12/12 21:46, khỏi chờ điều phối):**
1. `bash prep.sh <n>` (công cụ ở `nghiem-thu/keypower/giai-doan-2-cong-cu/`, chép vào scratchpad, sửa `S=` đầu tệp, giữ `N=$1`;
   worktree `/home/user/wt-kprun` từ `origin/ocr/keypower-run`, cần `sheetrev.py` cạnh `prep.sh`). In tóm tắt gate + `_dung` / `_cho-soat`, ghép trang `r<n>/`.
2. Giao agent con (general-purpose) soát trang 1..cuối (prompt mẫu: so chữ đỏ ↔ ảnh từng chữ số; c1 = PRP, c2 = ESP; "∅" không phải sai; báo ô lệch,
   ô công suất ∅ + chữ in, nhãn đỏ bị cắt). Tự xem trang 0 và kiểm theo dữ liệu MỌI ô agent nói không thấy đủ nhãn (`judge.keep.power`).
   Từ lượt 4 gate đã đưa MỌI ô công suất của tờ nhận vào danh sách soát (#1541).
3. 0 ô sai và lượt không dừng → xoá `_cho-soat.json`, commit, push (= lượt kế).
   Lượt dừng (`_dung.json`) CHỈ vì tỉ lệ đọc thấp / nhãn lạ mà 0 sai và tờ loại ≤ 15 % → ghi nguyên nhân vào báo cáo, xử kiểu câu 4 / 5
   (nhãn lạ là hàng thật → `gate.knownLabels`; ô không có số đọc được → `cellStats`; KHÔNG nhận số, KHÔNG nới ngưỡng; PR nháp từ main,
   gộp vào nhánh chạy `[skip ci]`, `--rejudge`, sinh lại `groups` của mốc nếu đổi `cellStats` — xem `suppliers/CLAUDE.md`), xoá `_dung.json`, chạy tiếp.
   Dừng chỉ vì loại 10–15 % (0 sai) → xoá `_dung.json`, chạy tiếp.
   DỪNG VÀ CHỜ điều phối khi: có ô sai, loại > 15 %, 401 / 403 / 429, hoặc phải đổi luật nhận số.
4. Lỗi ConnectTimeout www.keypower.com (đã gặp 3 lần): chờ 30 phút, `gh api -X POST repos/khoanguyenminh6868/genset-pro/actions/runs/<id>/rerun-failed-jobs`, tối đa 3 lần.
5. Sau mỗi lượt: thêm dòng `.tsv`, cập nhật `trang-thai/keypower-giai-doan-2.md` (≤ 10 dòng), báo cáo `.md` nếu có quyết định mới.

**PR:** #1541 MERGE (`63546756`), #1554 MERGE (`7eb7917c`, 22:48Z); main đã gộp vào nhánh chạy (`0ca0d3d3`, `[skip ci]`), mã nhánh chạy = main. PR sau: gộp main vào nhánh chạy `[skip ci]`, kiểm `git diff origin/main -- . ':!ocr-data'` rỗng.

**Nợ (cuối đợt, một lần):** thêm vào khung tờ các hàng nước động cơ (`coolantcapacityengine`), nhiệt độ khí xả (`exhaustgastemperature`), tốc độ piston
(`pistonspeed`), và cách lưu công suất đề nhiều máy đề ("2x10", "6/5.5"); đổi khung → đo lại cả tờ + sinh lại mốc.

**Bẫy mới:**
- `prep.sh`: dòng đầu phải là `S=…; N=$1` (sửa `S` bằng sed từng làm mất `N`, ảnh rơi vào `r/` thay vì `r<n>/`).
- Sửa `keypower.json` bằng python: chuỗi `gateNote` KHÔNG được chứa dấu nháy kép (hỏng JSON) — dùng backtick.
- Nhãn đỏ dài ở `sheetrev.py` đè cột phải → agent không thấy c2: luôn kiểm c2 theo dữ liệu.
- Lỗi OCR lặp: model 6 → E (oan, mất tờ, không sinh số), công suất "8900/1125" (luật 0,8 bỏ đúng), kích thước 6 → 8 (tự bỏ "chỉ đọc được một cột").
- `send_message` về điều phối bị từ chối (elevated_session_untrusted_device): chỉ báo qua tệp; điều phối nhắn vào được.
- Nhánh cần xoá tay: `tmp/keypower-crops-*` (mọi lượt), `tmp/keypower-crops-power-*`, `ocr/keypower-powercrops`.

**Số liệu:** 9 / ~19 lượt xong, 421 tờ đọc, 392 nhận; mọi lượt 0 ô sai sau #1533. Chi tiết từng lượt: `keypower-giai-doan-2.tsv`.
