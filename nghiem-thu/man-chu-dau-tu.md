# Màn Chủ đầu tư — nghiệm thu (12/12/2026)

**Kết luận:** đã làm màn Chủ đầu tư riêng, ngang hàng màn Nhà thầu. PR nháp **#1488**, nhánh `claude/man-chu-dau-tu`, commit đầu nhánh `333434f`, chưa merge.
- Mã màn ở `web/investor.js`. `index.html` chỉ sửa phần nối vào, không đụng Danh mục / Nhà cung cấp.
- Số liệu đối chiếu độc lập trên lịch sử thầu thật: **10 chủ đầu tư, 110 / 110 ô khớp** (`man-chu-dau-tu.tsv`).
- Test hàm thuần 9 / 9 qua; Playwright màn mới 10 / 10 qua (máy tính + điện thoại, tối + sáng); test cũ của ngăn kéo đã đổi theo màn mới và qua.
- Toàn bộ Playwright trên máy cloud: 283 qua, 5 đỏ. 5 ca đỏ là tải tệp / PDF và đỏ y hệt trên `origin/main` ở cùng máy (lỗi môi trường); CI của PR là kết luận cuối.
- Bản xem trước Vercel: **không có**. Lượt `genset-pro-4lihxstrc-…vercel.app` bị huỷ (Ignored Build Step; chỉ `main` được deploy, `web/CLAUDE.md`).

**Có gì trên màn**
- Nút "Chủ đầu tư" trên thanh. `/#chu-dau-tu` mở danh sách; `/#cdt/<tên>` mở một chủ đầu tư (link cũ của ngăn kéo vẫn chạy).
- Bấm tên chủ đầu tư ở chi tiết gói thì sang màn này. Back và tải lại trang về đúng màn.
- Danh sách: tìm không dấu (tên, MST), lọc tỉnh, sắp xếp (số gói, đang mở, tổng giá gói, gói gần nhất, nhà thầu / phần, tên).
- Chi tiết: mọi số bấm được, bảng "Lịch sử gói" lọc ra đúng các gói / phần nguồn của số đó.

**Số liệu dữ liệu thật** (bidhist 12/12/2026, 1.573 gói máy phát): 773 chủ đầu tư.
- Số gói: 486 chỉ có 1 gói, 134 có 2 gói, 153 từ 3 gói.
- Đủ 3 phần để hiện trung vị: giá trúng / giá gói 82 chủ đầu tư; đ/kVA 64; mức cạnh tranh 159.

**Câu cần Khoa quyết** (kèm đề xuất):
1. Mã "z…" của muasamcong: 9 mã dùng chung cho nhiều chi nhánh khác nhau (Vietcombank Bình Tây / Sài Gòn Chợ Lớn). Hiện KHÔNG gộp, chỉ hiện gợi ý "có thể cùng chủ đầu tư" (18 nhóm). **Đề xuất: giữ như vậy.**
2. Địa chỉ chủ đầu tư: nguồn không có. 366 / 773 nhóm chỉ có mã z…, không có MST. **Đề xuất:** bot đọc trang thông tin đơn vị trên muasamcong, lưu vào collection mới `investor/<mã>`. Đây là bảng mới nên chưa làm, cần Khoa duyệt.
3. Ngưỡng tối thiểu để hiện trung vị / tỉ lệ đang là 3 phần, cùng ngưỡng với "Đối thủ" của Giá gợi ý. **Đề xuất: giữ 3.**
4. Yêu cầu kỹ thuật hiện chỉ đọc từ gói đã đóng (chữ Chương V do bot tóm tắt + cột xuất xứ yêu cầu), chưa đọc Phân tích của gói đang mở. **Đề xuất:** thêm sau nếu Khoa cần; dùng bản Phân tích rút gọn đã tải, không tải thêm.
5. Trên điện thoại, ô tìm gập sau nút "Tìm kiếm / lọc" như màn Nhà thầu. **Đề xuất: giữ**, hoặc mở sẵn như màn Nhà cung cấp nếu Khoa muốn.

## Chi tiết một chủ đầu tư (từng mục, nguồn)
| Mục | Nguồn | Ghi chú |
|---|---|---|
| Các cách viết tên, mã, tỉnh, bên mời thầu | bidhist `investorName`, `investorCode`, `location`, `procuringEntityName`; gói của trang | MST = mã 10 / 10-3 số; mã z… ghi riêng "mã đơn vị muasamcong". Tỉnh = phần "Tỉnh / Thành phố / TP." của địa điểm |
| Địa chỉ | — | Ghi rõ "dữ liệu đã lấy không có địa chỉ" |
| 5 ô đầu | gói của trang + bidhist | Gói máy phát, đang mở (sắp đóng ≤ 7 ngày), tổng giá gói (ghi số gói có giá), gói gần nhất (ngày đăng), nhà thầu / phần |
| Gói đang mở | danh sách gói của trang (`allTenders`, chưa đóng, không huỷ) | Ngày đóng, thời gian còn lại, giá gói, hình thức. Không cảnh báo thủ tục |
| Giá trúng so giá gói, đ/kVA | phần mua sắm máy phát (`bidKind` supply), giá trúng 30–102 % giá gói | Đúng luật `compRows` / Gợi ý giá; đ/kVA = giá trúng ÷ (kVA × số máy, `setsOf` / `unitsOf`). Dưới 3 phần: chỉ liệt kê từng giá trị kèm câu "chỉ có N phần" |
| Mức cạnh tranh | số nhà thầu mỗi phần đã mở thầu | Nhóm 1 / 2–3 / 4–5 / ≥6 (`NB_LABELS`); % chỉ hiện khi ≥ 3 phần |
| Nhà thầu đã dự | bidders theo MST (`taxKey`) | Trúng / lượt dự, link sang màn Nhà thầu. Dấu hiệu theo đúng luật `lockSigns` của Cạnh tranh dự báo (nay `bidprice.js` xuất thêm hàm này), ghi "thống kê mô tả, không phải kết luận" kèm tỉ lệ đo trên toàn lịch sử (`lockStats`) |
| Hàng trúng | dòng tổ máy của hàng trúng (`wonSetRow`) | Hãng / nhãn hiệu, động cơ / đầu phát / BĐK đọc từ ô cấu hình (`partsIn`, như màn Nhà thầu), xuất xứ; dòng không ghi thì "nguồn không ghi" |
| Yêu cầu kỹ thuật hay gặp | bidhist `config.text` (Chương V do bot tóm tắt) + `goods.reqOrigin` | G7, châu Âu / EU, nêu Trung Quốc, nêu xuất xứ Việt Nam, đồng bộ thương hiệu (`brandSyncOf`), hãng nêu tên (`profileOf`, kể cả "hoặc tương đương"); mẫu số = số gói có chữ |
| Lý do không trúng / bị loại | `bidders[].reason` | Xếp nhóm theo chữ (xếp hạng / kỹ thuật / năng lực / hợp lệ / khác), chữ nguồn trong mục gập |
| Công ty mình | MST 4101623015 | Đã dự / trúng / không trúng / chưa có kết quả |
| Hình thức, lĩnh vực; theo năm | `bidForm`, `field`, năm đăng | Số gói + tổng giá gói mỗi năm |
| Lịch sử gói | mỗi phần một dòng | kVA, giá gói, giá trúng (% , đ/kVA), số nhà thầu, nhà thầu trúng, hàng trúng; link gói (mở chi tiết) và link muasamcong |

## Chỗ chưa có dữ liệu, đề xuất lấy ở đâu
- **Địa chỉ, MST cho 366 nhóm chỉ có mã z…**: trang thông tin đơn vị của muasamcong. Cần collection mới; chưa làm (câu 2).
- **Tỉnh**: 31 / 773 nhóm có địa điểm trống ở nguồn.
- **Chữ yêu cầu kỹ thuật**: 651 / 773 nhóm có ít nhất một gói có chữ; gói đóng trước khi bot đọc HSMT thì không có.
- **Hàng trúng**: nhiều phần không có dòng tổ máy, hoặc dòng không ghi động cơ / đầu phát. `bidprice.js` đo 10/11/2026: 5 % dòng ghi model động cơ, 15 % ghi hãng động cơ.
- **Dự toán so giá gói**: bidhist có `estimate` nhưng hầu hết trống, chưa đưa lên màn.

## Gộp tên (không suy ra)
- Gộp CHỈ theo khoá tên đã có (`invKeyOf`: bỏ dấu, hoa thường, dấu câu) hoặc cùng MST. Đo được 23 nhóm có nhiều cách viết.
- Ví dụ gộp: Viễn thông Kiên Giang ~ Viễn thông An Giang (cùng MST 5616000959); Petrolimex Hải Phòng ~ Công ty Xăng dầu khu vực III (cùng MST).
- Gợi ý nghi trùng chỉ hai loại:
  - cùng mã z…;
  - tên chỉ khác chữ viết tắt (CP / TNHH / MTV…) hoặc chữ "tỉnh / thành phố / số".
- Đã thử và BỎ luật "một tên là tên kia thêm vài chữ": nó ra cả MobiFone miền Bắc ↔ miền Trung, Kho bạc Nhà nước ↔ Kho bạc Nhà nước Hà Giang.

## Kiểm
- Đối chiếu độc lập (script ở phiên, không commit): tự gom theo tên + MST và tự tính từ bidhist thô, rồi so với `GenbidInvestor.build / detail`.
  - Chọn 10 chủ đầu tư: 3 nhiều gói (Viettel 37, Điện lực Gò Vấp 27, Vietsovpetro 25), 2 một gói, 2 tên dài, 2 nhiều phần, 1 gộp theo MST (Nội Bài).
  - 11 số mỗi chủ đầu tư: số gói, tổng giá gói, số gói có giá, gói gần nhất, số phần đã mở thầu, nhà thầu / phần, số phần có tỉ lệ, trung vị giá trúng / giá gói, số phần nhà thầu đứng đầu trúng, số phần công ty mình dự, số cách viết tên.
  - Kết quả 110 / 110 khớp, chi tiết ở `man-chu-dau-tu.tsv`. Lần chạy đầu lệch 1 ô: tên có khoảng trắng đầu dòng; màn hình cắt khoảng trắng nên coi là một tên, đúng ý.
- Test: `web/test/investor.test.mjs` (9), `web/test/investor.spec.mjs` (10), cập nhật back-link / back-forward / mobile / smoke / static. Không lỗi console (fixtures kiểm mọi ca).
- Hiệu năng trên dữ liệu thật (node): dựng chỉ mục 773 nhóm ~0,2 s; chi tiết nhóm lớn nhất ~70 ms.

## Ảnh (dữ liệu BỊA, không ghi chú nội bộ / giá dự định)
`man-chu-dau-tu-anh/`:
- `danh-sach-may-tinh-dark.png`, `chi-tiet-may-tinh-dark-day-du.png` (cả trang), `chi-tiet-may-tinh-light.png`;
- `danh-sach-dien-thoai-dark.png`, `chi-tiet-dien-thoai-light.png`, `chi-tiet-dien-thoai-dark-day-du.png`.
