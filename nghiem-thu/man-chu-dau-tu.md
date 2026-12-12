# Màn Chủ đầu tư — nghiệm thu (12/12/2026, cập nhật sau soát #1488)

**Kết luận:** màn Chủ đầu tư riêng, ngang hàng màn Nhà thầu. PR nháp **#1488**, nhánh `claude/man-chu-dau-tu`, SHA cuối **`9ab7ae73`** (đã gộp origin/main), chưa merge.
- **Soát #1488 (KHÔNG ĐẠT vì B1) đã sửa:**
  - B1: giá trúng / giá gói và đ/kVA chỉ tính phần lĩnh vực Hàng hoá thật sự mua máy phát.
  - Các mục không chặn 1, 2, 4, 5, 6, 7 đã sửa; mục 3 giữ như thiết kế (xem dưới).
- **Gợi ý giá không đổi:** luật B1 nằm riêng trong `web/investor.js`. `web/bidprice.js` chỉ khác main ở chỗ xuất thêm `lockSigns`, không sửa `kvaOf` / `setsOf`.
- **đ/kVA sau sửa** (bidhist thật, 1.573 gói):
  - 465 phần; trung vị chung **7,2 triệu/kVA**; 5–95 %: 2,1–16,5 triệu; thấp nhất 1,16 triệu, cao nhất 73,4 triệu.
  - Chỉ 2 phần cao hơn 5 lần trung vị, cả hai là giá thật của nguồn (giải thích ở dưới).
  - Không chủ đầu tư nào có cao nhất / thấp nhất chênh quá 10 lần. Bảng từng phần ở `man-chu-dau-tu.tsv`.
- **8 chủ đầu tư bản soát nêu** nay đều hợp lý:
  - Viettel: 35 phần, trung vị 5,9 triệu, 2,7–12,5 triệu (trước: cao nhất 6,4 tỷ/kVA).
  - Bộ Tư lệnh 86, Cục Xăng dầu/TCHC/BQP: 0 phần (toàn xây lắp / ống thép + máy phát).
  - Cục Cảnh sát quản lý tạm giữ: 1 phần, dưới ngưỡng nên không hiện trung vị.
  - Tiền Giang 3,7–14,2 triệu; Long An 5,0–13,9 triệu; VNPT Cần Thơ 4,6–14,0 triệu.
- **Đối chiếu độc lập** 10 chủ đầu tư: 110 / 110 ô khớp (trung vị giá trúng / giá gói tính lại theo luật mới).
- **Test:**
  - hàm thuần 13 / 13 (thêm ca âm B1: xây lắp, hỗn hợp, máy điều hoà, ống thép, kVA chỉ ở tóm tắt HSMT; ca dương phụ kiện);
  - Playwright màn mới 11 / 11; các spec Back / mobile / smoke 87 / 87;
  - đủ bộ trên máy cloud 283 qua, 5 đỏ là tải tệp / PDF, cũng đỏ trên main cùng máy (CI xanh lần trước).
  - CI của SHA mới: xem `trang-thai/man-chu-dau-tu.md`.
- **Bản xem trước Vercel:** không có (Ignored Build Step, chỉ `main` được deploy).
- **Câu của Khoa** (điều phối chuyển 12/12/2026):
  - không gộp mã z…, ngưỡng 3 phần, ô tìm gập trên điện thoại: giữ như đang làm;
  - gói đã xoá: không hiện;
  - địa chỉ chủ đầu tư: Khoa đã duyệt nhưng là việc RIÊNG sau khi PR này merge, chưa làm ở đây;
  - còn chờ: có đọc Phân tích của gói đang mở cho mục yêu cầu kỹ thuật không (đề xuất: làm sau nếu cần, dùng bản rút gọn đã tải).

## B1: luật mới cho giá (chỉ ở màn này)
- Phần vào thống kê giá trúng / giá gói khi đủ cả bốn điều kiện:
  - lĩnh vực của gói là Hàng hoá (bidhist `field` = HH);
  - tên là gói máy phát và phần là mua sắm (`bidKind` supply);
  - giá trúng trong 30–102 % giá gói;
  - hàng trúng không có dòng nào khác tổ máy / phụ kiện của nó (`otherGoods`).
- Dòng được coi là tổ máy / phụ kiện khi:
  - có chữ máy phát / tổ máy / ATS / chuyển nguồn ở bất kỳ đâu;
  - hoặc MỞ ĐẦU (sau "Cung cấp / Lắp đặt / Hệ thống") bằng chữ phụ kiện: tủ, cáp, vỏ cách âm, bồn / thùng dầu, ống khói / xả, ắc quy, giảm thanh, lắp đặt, vận chuyển, thử tải, đào tạo…
  - Dòng không tên mà có giá là chưa rõ, nên cả phần không tính.
  - Xét cả dòng thì "Máy điều hoà … nối ống gió" và "Ống thép đen đúc" lọt, nên chỉ xét chữ mở đầu.
  - `\b` của JS không coi "ỏ", "ủ" là chữ ("vỏ cách âm" từng bị coi là hàng khác), nên ranh giới chữ viết bằng `(?![\p{L}\p{N}])`.
- đ/kVA thêm:
  - số máy phải đọc từ dòng hàng trúng (`setsOf`), không mặc định 1 máy. Phần "máy phát 12 kVA giao tại kho" trúng 76,8 tỷ không có dòng hàng nên trước ra 6,4 tỷ/kVA;
  - kVA lấy từ dòng tổ máy rồi tên phần / gói, KHÔNG lấy cỡ lớn nhất của bản tóm tắt HSMT (IB2300177056: 5 máy 1 pha 40,9 triệu / máy, tóm tắt ghi 58 kVA nên trước ra 0,7 triệu/kVA);
  - bỏ dung sai sau "±" trước khi đọc ("7±0,5KVA" là 7 kVA).
- Không cắt số bằng trần nào. Ngưỡng ≥ 3 phần giữ nguyên.
- Bảng Lịch sử gói ghi lý do cho phần có giá trúng mà không tính. Số phần theo lý do:
  - không phải mua sắm (sửa chữa, di dời…) 126;
  - xây lắp 196; phi tư vấn 264; tư vấn 8; hỗn hợp 18;
  - có hàng khác máy phát 197;
  - đ/kVA riêng: hàng trúng không ghi số máy 118.
- Chữ giải thích trên màn đã sửa theo; bỏ câu "như Gợi ý giá".

### Ngoại lai còn lại (so trung vị chung 7,2 triệu/kVA)
- Trên 5 lần (2 phần):
  - IB2300363458 "Mua sắm tổ máy phát điện tàu", 73,4 triệu/kVA: 8 máy phát TÀU (4 × 40 kW, 4 × 13,5 kW), giá trúng 19,6 tỷ. Giá thật của máy phát tàu theo dòng hàng.
  - IB2500509398 Công ty Kỹ thuật Quản lý bay, 43,2 triệu/kVA: 2 máy 1 pha OPK25 (liên tục 22 / dự phòng 25 kVA), 776,5 triệu / máy theo dòng hàng.
- Dưới 1/5 (3 phần), đều là số nguồn ghi:
  - IB2200049404: một máy ≥ 400 kVA "đã qua sử dụng", 465 triệu;
  - IB2300285436: máy 200 kVA, 249 triệu;
  - IB2500394492: "hệ thống … tổng công suất 1600 kVA" 2,246 tỷ; mã V825G5 gợi ý cỡ khác nhưng không suy ra.

## Sửa không chặn
1. Lý do: nhóm "Không xét tiếp vì giá / xếp hạng" nhận thêm nhiều cách viết.
   - Các cách viết: "Không đánh giá", "Không xét", "không phải giá (chào) thấp nhất", "giá … cao hơn / chưa / không / kém cạnh tranh / vượt giá", "quy trình 02", "XH n".
   - Câu nói thẳng trượt kỹ thuật ("Không xếp hạng (do không đáp ứng yêu cầu kỹ thuật…)") vẫn là kỹ thuật.
   - Nhóm "khác": 794 → 357 lượt. Phần còn lại phần lớn là "Không đáp ứng yêu cầu của E-HSMT", "Theo BCĐG đính kèm" (không nói lý do).
2. Gói người dùng đã xoá (`state.deleted`) không hiện. Ví dụ Viettel IB2600513216 trước đó vẫn được đếm.
3. (Giữ như thiết kế) số "(3)" ở Hàng trúng là số dòng tổ máy, "114 lượt" ở Lý do là số lượt; bấm ra các phần chứa chúng. Chữ trên màn đã ghi "số dòng tổ máy" / "lượt".
4. "Toàn quốc" / "Cả nước" không phải tỉnh: không vào ô lọc, không hiện ở Tỉnh / thành.
5. Phụ đề banner: "Gói đã mời và giá trúng" (23 ký tự).
6. `#cdt/100%` gõ tay: không còn `URIError` (`decodeHash`, cả `invOfUrl` của index.html); màn báo "không có gói máy phát nào của chủ đầu tư "100%"".
7. Ô KPI trên điện thoại: chữ 15 px, không ngắt dòng, vừa ô (ảnh `chi-tiet-dien-thoai-light.png`).

## Có gì trên màn (không đổi so với bản đầu)
- **Danh sách:** tìm không dấu (tên, MST), lọc tỉnh, sắp xếp. Mỗi dòng có số gói, đang mở, tổng giá gói, gói gần nhất, nhà thầu / phần.
- **Chi tiết:**
  - tên / MST / mã đơn vị muasamcong / tỉnh / bên mời thầu; địa chỉ ghi "không có";
  - gói đang mở / sắp đóng;
  - giá trúng so giá gói, đ/kVA;
  - mức cạnh tranh; nhà thầu đã dự (dấu hiệu theo `lockSigns`, ghi rõ là thống kê mô tả);
  - hàng trúng theo hãng; yêu cầu kỹ thuật hay gặp; lý do; công ty mình;
  - hình thức / lĩnh vực; theo năm; lịch sử gói.
- Mỗi số bấm được, lọc bảng Lịch sử gói ra đúng gói / phần nguồn.
- **Gộp tên:** chỉ theo khoá tên (`invKeyOf`) hoặc cùng MST. Mã z… chỉ là gợi ý nghi trùng.

## Chỗ chưa có dữ liệu
- **Địa chỉ, MST cho 366 / 773 nhóm chỉ có mã z…:** trang thông tin đơn vị trên muasamcong. Việc riêng sau khi PR này merge (Khoa đã duyệt); cần collection mới.
- **Tỉnh:** trống ở nguồn với 31 nhóm.
- **Chữ yêu cầu kỹ thuật:** chỉ 651 / 773 nhóm có.
- **Hàng trúng:** nhiều phần không có dòng tổ máy; 118 phần có giá trúng không ghi số máy nên không có đ/kVA.

## Kiểm
- **Đối chiếu độc lập** (script ở phiên, không commit): 10 chủ đầu tư × 11 số, 110 / 110 khớp.
  - 10 chủ đầu tư: Viettel, Điện lực Gò Vấp, Vietsovpetro, 2 một gói, 2 tên dài, 2 nhiều phần, Nội Bài gộp theo MST.
  - Luật "hàng khác" lấy từ `otherGoods`; phần đó được soát bằng danh sách lý do trong `.tsv`.
  - Bản soát của điều phối đã so toàn bộ 792 nhóm × 13 số; các số đó không đổi trừ phần giá (B1).
- **Ảnh** (dữ liệu BỊA, không ghi chú nội bộ / giá dự định) ở `man-chu-dau-tu-anh/`: danh sách và chi tiết, máy tính và điện thoại, tối và sáng.
