# Dữ liệu keypower từ lượt cào 77432608: PR dữ liệu nháp #1493 (12/12/2026)

**Kết luận:** PR nháp **#1493** (nhánh `data/keypower-trang-may`, từ main 264f8307, đầu **c6b7aed8**), CI xanh (suppliers, server). KHÔNG merge.
Chỉ trang máy `_pNNN.html`: 970 trang / 927 bản ghi (main 100 / 100). 100 bản ghi của main còn đủ, công suất / hãng / thông số y hệt: 0 mất.
- Lọc: bỏ 1.502 trang danh sách, 4 trang ESS `_p1148`–`_p1151`; 7 trang đèn / máy xúc đã bị `merge-specs` bỏ (OTHER) ngay ở lượt cào.
- **Lỗi rộng hơn brief:** khối "Related Products" (máy khác) có ở **67 trang máy**, không chỉ `_p1146` / `_p1147`: 65 trang ghi "N.A." ở prime
  hoặc standby → phần riêng "chưa đủ một tờ" → `tablesOf` giữ cả khối máy khác → ở 77432608 **48 bản ghi mang công suất của máy khác**
  (+ 2 tiêu hao): 24 máy chỉ có standby bị gán prime (20/25 ×14, vd KP-C687S lấy của KP-C25P; 520/650 ×8; 24/30 ×2), 24 máy chỉ có prime bị
  gán standby (572/715 ×8 của KP-M650P, 242/303 ×8, 720/900 ×7, 22/27.5 ×1). PR cắt dòng bảng ở dòng đầu tiên không phải nguyên một dòng
  của phần trước "Related Products"; mức "N.A." nay để trống. 6 trang brief nêu ra 17 bản ghi máy khác: bỏ. `tablesOf` CHƯA sửa (bẫy ghi
  ở `suppliers/CLAUDE.md`): cào lại keypower sẽ ra lại lỗi.
- Tần số: 927 / 927 khớp Hz của địa chỉ trang máy và dòng "Frequency:" ("50HZ" chữ hoa cũng khớp); không lấy Hz từ trang danh sách.
- Trống để trống: 42 không hãng (tên trang viết sai "mitsubushi" 27, "kholer" 14, gas 1), KPG-C500P không tổ máy, 43 trang MTU / Scania
  không ra bản ghi (mã động cơ có dấu cách: luật chung "thà thiếu").
- Kiểm: `verify` 440 hồ sơ 0 lỗi; `quality --check` không chỉ số nào xấu đi; spec-diff main ↔ nhánh 65.301 → 66.128, chỉ keypower, đảo vai
  0 → 0 (6 đổi / 94 mất của spec-diff là đánh số trang lại, so theo nội dung 0 mất). Soát nguồn: MỌI trường của 927 bản ghi (8.284 trường)
  có nguyên văn trong phần riêng của trang đã lưu; mẫu ngẫu nhiên 64 bản ghi (4 × 16 nhóm hãng, kể cả không hãng) kèm câu trích. Test 83/83.
- Top 30 do-gop (cùng code main, cùng bidhist 10:41Z: 875 gói, 995 lượt, 0 lỗi mỗi bên): **41 lượt đổi**, 954 y hệt. Mọi thay đổi là
  **keypower VÀO** (53 dòng), 48 dòng NCC khác bị đẩy ra, **0 dòng keypower ra**. Công suất: prime của mọi dòng vào = 1,0–1,4 × cỡ lượt.
  Hz: 37 khớp HSMT, 16 HSMT không ghi Hz (3 là máy 60 Hz), **0 lệch**. Xuất xứ: lượt G7 / G7+EU / G20 nhận Kubota, Mitsubishi, Yanmar,
  Kohler KDI và Baudouin 4M10G70/5 (mã đã có trong top 30 main của chính lượt đó, từ kaihua / koten): luật xuất xứ không đổi.

**Câu cần Khoa quyết:**
1. 4 mã chỉ có ở danh sách: chưa lấy. 3 mã có trang máy mà dòng "Model:" của chính trang ghi mã khác (KPX-YC69P → KPX-YC55P, KPX-C394P →
   KPX-C494P, KP-W400P → KP-W375P; cả KP-H913P → KP-H900P). Bản ghi theo dòng "Model:". Đề xuất: giữ như PR, không lấy trang danh sách.
2. Sửa `tablesOf` bỏ "Related Products" kể cả khi phần trên chưa đủ một tờ, trước lượt cào keypower sau? Đề xuất: CÓ, việc riêng, đo
   bằng `fromSupplier` trên mọi `specs/`.
3. Merge #1493? Đề xuất: có, sau khi điều phối soát.

## Chi tiết

### Cách làm (script phiên ở scratchpad, không commit)
1. `git checkout 77432608 -- suppliers/sources/keypower`; lọc `specs/keypower.json` của 77432608: giữ địa chỉ `_p\d+\.html$` (981), bỏ ESS
   (4); với mọi trang có dòng "Related Products" trong tệp nguồn, giữ các dòng bảng liên tiếp từ đầu mà mỗi dòng là NGUYÊN một dòng của chữ
   trước "Related Products" (67 trang bị cắt, phần `loc-trang`). 7 trang đèn / máy xúc không có tệp nguồn ở 77432608 (OTHER): bỏ.
2. `node suppliers/merge-specs.mjs keypower` (code main): 970 trang, 7.691 dòng; tệp nguồn không dùng bị xoá (971 tệp còn, kể cả n1).
3. `verify`, `quality --check`, `spec-diff git:264f8307 .`, test có đọc keypower (crawl-loi, crawl-queue, lech-cot-8/11, ocr-sheets,
   schema-keys, catalog-luu-ncc: 83 pass).
4. Bản ghi `fromSupplier` (qua `loadSide` của spec-diff) ba bên: main 100, nhánh 927, 77432608 nguyên khối 1.916.
5. do-gop: `do-gop.mjs <wt> <cn main> main.json --save-bidhist` và `<wt> <cn nhánh> new.json --bidhist` (bidhist ngoài repo).

### So với main (phần `so-main`)
100 / 100 bản ghi main khớp theo (tổ máy, động cơ, Hz) ở trang máy riêng của nhánh; 0 đổi công suất, hãng, thông số. Bản ghi main vốn lấy
từ 100 trang cũ (n101–200, có cả khối máy liên quan), nay mỗi máy có trang riêng.

### Phần cắt (phần `cat-khoi`)
So bản ghi trang máy 77432608 ↔ nhánh: 878 y hệt, 49 đổi (48 công suất bỏ số mượn + KPG-H313P có lại tổ máy / công suất của chính trang),
17 bỏ (máy khác trên 6 trang `_p1146`–`_p1151`), 0 thêm. 2 tiêu hao bỏ: KPX-W475S (trang "N.A", trước mượn 7.4), KP-M1375P (trước 140).

### Mã lệch (phần `ma-lech`), không hãng (`khong-hang`), không bản ghi (`khong-ban-ghi`)
Bản ghi lấy đúng chữ trang; không sửa mã theo tên trang, không suy hãng từ mã.

### Top 30 (phần `top30`)
Mỗi dòng: lượt, cỡ, Hz HSMT, xuất xứ HSMT, vào / ra, NCC, khoá dòng, và với keypower: tổ máy, công suất, Hz, trang nguồn, kết quả so Hz.
Ra: suneco-linyi 8, gb-power 5, uleengen 3, jet-power 3, rise-power / rcg-power / longkai-power / kaihua-genset / elitech-power /
comappower 2 mỗi NCC, còn lại 1. 5 lượt trước có < 30 dòng nên số vào > số ra.
