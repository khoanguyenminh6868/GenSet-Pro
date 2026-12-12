# Keypower OCR giai đoạn 2 — BÀN GIAO (12/12/2026 ~17:55 UTC, context phiên cũ 53 %)

**Việc dở (theo tin điều phối 17:51 UTC, làm đúng thứ tự):**
1. Worktree từ `origin/ocr/keypower-run` (đầu `471d93e905cbb8823e722680ebdf13458bb12d78`), gộp `origin/main` (≥ `3f4d6d19`, #1533). Xung đột
   chỉ ở mã (ngoài `ocr-data/`) → lấy bản main (`git checkout --theirs`); kiểm `git diff origin/main -- . ':!ocr-data'` rỗng. Commit
   kèm `[skip ci]` (không thì push chạy lượt OCR).
2. `node suppliers/ocr-sheets-run.mjs --ncc keypower --rejudge --out ocr-data/keypower`; so trước ↔ sau bằng `cmpjudge.mjs`
   (công cụ dưới). Kỳ vọng (đo bằng mã #1533 trên 198 tờ): chỉ p274 (bỏ prime "8900/1125"; nhận thêm oil 130 L, coolant 120 L,
   intake 1.15 m3/s), p101 (bỏ prime "220/250"), p781 (bỏ cả hai cột). Commit `[skip ci]`.
3. Soát mắt MỌI ô công suất (c1 + c2) của 133 tờ đã nhận lượt 1–3 + 3 ô mới p274; ghi TỪNG TỜ vào `nghiem-thu/keypower-giai-doan-2.tsv`
   (bảng mới: tờ | lượt | c1 nhận | c2 nhận | ảnh | khớp?). Ảnh: nhánh `tmp/keypower-crops-48992381254-1`, `-48995392804-1`,
   `-48996885975-1` (ảnh hàng công suất có cho tờ ngẫu nhiên / mẫu mới / eye; tờ khác KHÔNG có ảnh hàng công suất trong nhánh tmp →
   phải lấy ảnh khác, xem "Bẫy" dưới).
4. Xoá `ocr-data/keypower/_dung.json` (lượt 3), push → lượt 4. 4 tờ loại đúng (p1107, p681, p269, p729) giữ loại.
5. Mỗi lượt: soát `_cho-soat.json` + MỌI ô công suất của tờ mới nhận, rồi mới xoá `_cho-soat.json` / push. Gặp ô nhận sai → dừng, báo.
6. Song song (PR nhỏ riêng từ main, `nghiem-thu/soat-1532-1533.md` N1–N4): chốt kiểm thêm cột ESP của luật PRP > ESP, test vế kVA,
   tờ ghi hệ số công suất khác 0,8 hoặc 1 pha. Không phải chờ PR này để chạy tiếp.

**Trạng thái:** 3 / ~19 lượt (144 tờ đọc, 133 nhận, 11 loại, 6 trang không PDF). Lượt 1–2: 740 ô soát 0 sai; lượt 3: 1 sai (p274) → #1533.
Queue: 48 mốc + 920 mã (thứ tự trộn sha1), workflow MAX 50 / lượt, `concurrency` 1 lượt / nhánh.

**Công cụ** (`nghiem-thu/keypower/giai-doan-2-cong-cu/`, chép vào scratchpad, sửa đường dẫn `S=` / worktree `/home/user/wt-kprun`):
- `prep.sh <n>`: kéo nhánh, in tóm tắt gate mới nhất + `_dung`, tải ảnh tmp của lượt, ghép trang soát `r<n>/page*.png` (2 cột / trang,
  ô c1 / c2 cùng hàng gộp một ảnh) bằng `sheetrev.py <ảnh> <ocr-data/keypower> <_gate.json> <ra> 18`.
- `waitrun.sh <sha8>`: chờ run "Sheets PDF OCR" của commit xong (chạy nền).
- `cmpjudge.mjs <trước> <sau>`: so judge mọi tờ; `powchk.mjs <dir> <keypower.json>`: phép chéo công suất trên mọi tờ.
- Soát ảnh: giao agent con (Agent, general-purpose) xem đủ trang, trả danh sách lệch; tự xem lại ≥ 1 trang + mọi ô agent nêu.
  Lượt 1 tự xem 27 trang tốn ~40 k token context → dùng agent con.

**Bẫy:**
- Ảnh tmp chỉ có ô trong danh sách soát của lượt đó (gate xoá ảnh khác): đếm 17:55 UTC, chỉ 36 / 133 tờ đã nhận có ảnh hàng công
  suất trong 3 nhánh tmp → bước 3 BỊ CHẶN cho 97 tờ cho tới khi có ảnh. Soát lại công suất của tờ không có ảnh hàng công suất: không
  tải lại PDF trong container (cấm lưu PDF vào repo; tải trên máy / runner). Cách đề xuất: thêm mã trang vào lượt "chỉ ảnh công suất"
  KHÔNG có sẵn — phải hỏi điều phối (vd. workflow phụ cắt hàng công suất từ PDF của các tờ đã đọc, đẩy nhánh tmp).
- `send_message` về điều phối bị từ chối (elevated_session_untrusted_device): báo qua `trang-thai/keypower-giai-doan-2.md`.
- Proxy cấm xoá ref: nhánh `tmp/keypower-crops-*` (4 nhánh) cần xoá tay.
- Lỗi OCR thấy: 6 → 8 (kích thước / khối lượng: tự bỏ), 6 → E ở model (p228 loại oan), thừa chữ số đầu ô công suất (p274, nay #1533 bỏ).
