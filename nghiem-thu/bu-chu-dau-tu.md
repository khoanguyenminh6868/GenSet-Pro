# Chạy bù màn Chủ đầu tư (12–13/12/2026, máy KhoaMiniPC)

**Trạng thái:** lịch sử thầu và chữ yêu cầu xong. Thông tin chủ đầu tư ĐÃ DỪNG giữa chừng (một đơn vị bị tính nhầm là cá nhân). Luật tên tệp: PR nháp #1594, chờ soát.

| | Trước | Sau |
|---|---|---|
| Gói trong bidhist | 1.623 | 1.630 |
| Gói có kết quả | 1.519 | 1.532 |
| Gói máy phát có chữ yêu cầu | 1.181 | 1.424 |
| Gói còn thiếu chữ | 286 | 43 |

So từng gói sau mỗi lần ghi: 0 gói mất dữ liệu. 243 gói thêm chữ, 128 gói thêm công suất.

**Một gói đang sai trên web, do luật tạm:** IB2400014966 có chữ và công suất lấy từ Chương III tiêu chuẩn đánh giá (máy hàn 23 kW, máy cắt thép 5 kW…). Cần đọc lại từ "Phần 2.pdf" sau khi lượt chủ đầu tư xong. Vì vậy con số đúng hiện là 1.423 có chữ, 44 thiếu.

## Luật tên tệp: PR #1594 (bản sửa theo soat-1594)

- https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1594, commit `9016354ee75fdc02a94205459ead820fdcb8a734`, nhánh `fix/hist-ten-tep`.
- Bảng tên tệp trước / sau của mọi gói ở `genbid-work\bu-cdt\so-ten.tsv` trên máy KhoaMiniPC (không đưa lên git).

**Tên tệp, 1.600 danh sách tên thật** (1.549 gói trong bộ `hsmt` trên web + 51 gói liệt kê trên trang):

| | Số gói |
|---|---|
| Có tệp Chương V: chọn y như cũ | 1.330 |
| Có tệp Chương V mà đổi | **0** |
| Trước không chọn được, nay có tệp | 175 |
| Trước không, nay vẫn không | 95 |

**Chốt nội dung, 155 gói tên mở rộng đã có chữ trên web** (chữ thật): 103 gói có công suất giữ nguyên hoặc chỉ bớt số không phải của máy phát; 11 gói ra trống công suất; 41 gói vốn không có công suất.

- Số thật bị bỏ sót, để trống, không đoán (5 gói): IB2200058001 "Công suất: 151Kw" (động cơ); IB2600457659 "Công suất: 15,5 KW" và "32,1 KW" (động cơ lai); IB2500302333 "144/155kw" (scan hỏng); IB2400548089 "mức công suất 2000kW" và IB2400550289 "mức công suất 1.200kW" (công thức tính nhiên liệu).
- Số nhận nhầm còn sót: IB2300270603 4 kW (tủ rack); IB2300245556 và IB2300245748 0,5 kW (mô tơ 14 V) và 6,4 kW (mức tải thử).

**19 gói từng đọc bằng luật tạm, chữ gốc tải lại** (18 gói đọc xong; IB2400367999 là scan, OCR quá giờ, chưa có chữ gốc):

- 11 gói giữ nguyên mọi công suất.
- IB2600610867: còn 500 / 550 / 450 kVA, 360 / 400 / 441 kW; bỏ máy biến áp, máy cũ 143 kVA, máy khoan.
- IB2200026268: chỉ bỏ 3 kW mô tơ khởi động.
- Ra trống: IB2400014966 (Chương III chỉ có máy hàn, máy cắt; "Phần 2.pdf" cũng không có yêu cầu máy phát), IB2400519152 (container), IB2300093176 (linh kiện, 77 ký tự).
- IB2400272005: chỉ giữ 344 ký tự của phần bảo dưỡng máy phát, bỏ UPS. Tên "TCKT UPS", "KT UPS" nay không còn được chọn.
- IB2500062950: ra trống vì tên "C5" trơn không được nhận. Đọc thử "C5 + Banve_goi 9 may.rar" qua chốt nội dung thì giữ đủ 9/9 công suất, không lẫn số nào.

**Cái giá của việc bỏ "C5", "Phần 2", "TCKT" trơn:** trong 95 gói không chọn được tệp, khoảng 30 gói có tệp mang đúng các tên này (11 gói "Phần 2", 13 gói "C5…", 7 gói "TCKT"). Các gói đó đã có chữ từ đường khác; gói mới kiểu này sẽ để trống.

`node --test bot/test/*.test.mjs`: 327 đạt, 0 lỗi, 1 bỏ qua. Test mới dùng tên trong `soat-1594.tsv`, kịch bản A–F, K và chữ tự viết theo kiểu các gói đã đo (không chép HSMT).

### Sửa theo soát lần 2 (R1)

- Số của thiết bị phụ (tủ rack, quạt, đèn, camera, bơm nhiên liệu, tủ điện, mô tơ, tản nhiệt, tải thử) không thành công suất. Dòng không nhắc máy phát và không có nhãn "công suất": chỉ nhận số kVA, ô chỉ có số ngay sau nhãn, hoặc công suất động cơ theo vòng/phút.
- Số có nhãn công suất hoặc nằm trên dòng máy phát đứng đầu `kvas`, vì web lấy số đầu làm công suất gói.
- Nhận thêm "tổ / bộ / thiết bị phát điện", "generating set", "máy nổ". Số và đơn vị bị ngắt dòng ("500" | "KVA") được nối lại.
- Đo lại 155 + 19 gói so với `cb3413fb`: 165 gói y hệt. Bỏ: 4 kW tủ rack (IB2300270603), 0,5 kW (IB2300245556, IB2300245748). Thêm số thật: IB2500386455 (55, 60 kVA, 51, 56 kW). 5 gói chỉ đổi thứ tự. Không gói nào mất công suất của máy phát.
- Ba gói lẫn số lẻ: ở cả ba, số lẻ vốn đứng SAU công suất chính. Còn lại 6,4 kVA / kW (mức tải thử 75 %) ở IB2300245556 và IB2300245748, cũng đứng sau.
- 43 ca của người soát (`soat-1594-gen-ca.mjs`): 41 đúng. Hai ca còn lại ra trống, không ra số sai: "Nguồn điện dự phòng diesel" và công suất đứng trước dòng tên máy.
- 11 gói ra trống công suất, đã xem từng gói: số bị bỏ là của máy biến áp / thiết bị trạm (IB2600203764, IB2600433407, IB2500530402, IB2400306559, IB2500344109), bơm, quạt, trạm biến áp (IB2300027073), máy hàn (IB2500412991), load bank (IB2600443105), điện trở (IB2200074313), mức công suất trong công thức nhiên liệu (IB2400550289, IB2400548089).
- Gói có tệp Chương V: 1.330 gói, vẫn 0 đổi. Gói thật lớn nhất (5 MB chữ) chạy hết 1,1 giây.

## 43 gói còn thiếu chữ

- **25 gói:** HSMT chỉ đính quyết định, kế hoạch hoặc hợp đồng mẫu.
- **14 gói:** đọc được tệp, không có dòng yêu cầu máy phát: IB2200004363, IB2200031094, IB2300161914, IB2300281336, IB2300295227, IB2300352865, IB2300365638, IB2400022720, IB2400303541, IB2400307756, IB2400492045, IB2500021607, IB2500524334, IB2600041367.
- **2 gói scan đọc ra quá ít chữ:** IB2200057917, IB2500331541.
- **2 gói để lại:** IB2400533238 (xây bảo tàng, hàng trăm trang scan), IB2500093380 (scan, quá 12 phút).

Nhờ bản vá giải nén (#1556): IB2500075505, IB2600343070 từ trống thành có chữ; IB2300263053, IB2400142415 có thêm chữ.

## Thông tin chủ đầu tư: ĐÃ DỪNG sáng 13/12, theo điều kiện dừng của task

- Đã ghi 239 / 768 doc trên web. So với bản sao trước: mất 0, đổi 0. 0 lỗi trang, không bị chặn.
- 12 mã không lưu: 11 mã chưa rõ loại hình (idTypes và businessType đều null), **1 đơn vị bị tính nhầm là cá nhân**.
- Giá trị gây nhầm: idTypes = ",TAX_CODE" (thừa dấu phẩy), businessType = NON_BUSINESS_UNIT. `investorIsIndividual` so đúng bằng "TAX_CODE" nên coi là giấy tờ cá nhân. Chưa gặp cá nhân thật nào.
- Cần sửa: tách idTypes theo dấu phẩy, bỏ phần rỗng; mọi phần đều là TAX_CODE thì là đơn vị; có phần khác thì vẫn không lưu. Sau khi sửa, gỡ dấu "bỏ qua" của mã này rồi chạy tiếp phần còn lại (khoảng 2,5 giờ).

## Kiểm nội dung 18 gói đọc bằng luật tạm (không kể IB2400014966)

Đọc chữ config đang có trên web của từng gói. Không gói nào khác lẫn máy hàn, máy cắt.

- **Đúng yêu cầu máy phát (7):** IB2200012983, IB2200026268, IB2200054989, IB2300036798, IB2400167992, IB2400559944, IB2500062950.
- **Đúng máy phát, gói bảo trì / phụ tùng (4):** IB2200097633, IB2300023321, IB2200032463 (kèm nhiều câu mẫu HSYC), IB2300093176 (chỉ 77 ký tự).
- **Công suất đúng, chữ lẫn hàng khác (3):** IB2200052150 (đèn, UPS), IB2600604619 (bàn ghế, tủ), IB2600584005 (câu mẫu HSYC, có ví dụ máy điều hòa).
- **Công suất lẫn số sai (1):** IB2600610867. Đúng: 450/500 kVA, 360/400 kW (441 kW chưa rõ, không thấy trong phần chữ đã xem). Lẫn: 25, 50, 2000 kVA (định mức thay máy biến áp), 400 kVA (trạm biến áp), 143 kVA (máy cũ tháo ra), 550 kVA (chỗ khác trong HSYC), 1,5 kW.
- **Không có yêu cầu máy phát dùng được (3):** IB2400519152 (container), IB2400367999 (câu mẫu HSYC và dầu nhớt), IB2400272005 (chủ yếu UPS; đọc lại chữ gốc thấy có mục bảo dưỡng máy phát thật, 344 ký tự).

Các ca lẫn này do chữ trong HSYC, không phải do chọn sai tệp, nên #1594 không sửa được.
