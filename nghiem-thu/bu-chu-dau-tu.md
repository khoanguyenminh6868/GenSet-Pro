# Chạy bù màn Chủ đầu tư (12–13/12/2026, máy KhoaMiniPC)

**Trạng thái (13/12/2026): XONG HẾT.** #1556, #1594, #1595, #1607, #1608 đã merge và có trên genbid-hsmt; 5 gói sai đã dọn.

| | Trước | Sau |
|---|---|---|
| Gói trong bidhist | 1.623 | 1.630 |
| Gói có kết quả | 1.519 | 1.532 |
| Gói máy phát có chữ yêu cầu | 1.181 | 1.422 |
| Gói còn thiếu chữ | 286 | 45 |

So từng gói sau mỗi lần ghi: 0 gói mất dữ liệu. 243 gói thêm chữ, 128 gói thêm công suất.

**Dọn 5 gói sai (13/12).** Số "Sau" ở bảng đã trừ hai gói bỏ chữ.

| Gói | Chữ | Công suất trước | Công suất sau |
|---|---|---|---|
| IB2400014966 | 404 → 0 | 23 / 5 / 1,7 / 1,5 / 1 kW (máy thi công) | không |
| IB2400519152 (mua container) | 1.826 → 0 | không | không |
| IB2600610867 | 5.969 → 954 | 12 số, lẫn máy biến áp, máy cũ | 500 / 450 kVA, 360 / 400 kW |
| IB2400367999 | 732 → 91 | không | không |
| IB2400272005 | 1.184 → 344 | không | không |

- IB2600610867 là gói MUA máy mới, nên giữ phần yêu cầu máy phát. Bỏ 441 kW (công suất cực đại của động cơ) và 550 kVA (HSYC có một câu ghi 550, trái với thông số 500).
- IB2400367999: chỉ còn hai dòng "Thay nhớt động cơ". Tệp gốc là scan, chưa đối chiếu được hai dòng này là của máy phát hay máy nén khí.
- IB2400014966 và IB2400519152 có dấu config.unreadable để Sync không đọc lại.
- Các trường khác của 5 gói: y nguyên. Đệm .genbid-histcfg.json trên KhoaMiniPC cũng đã sửa 5 gói này, nếu không thì chữ sai có thể quay lại.
- Sao lưu (KhoaMiniPC, ngoài git): genbid-work\bu-cdt\bidhist-5goi-truoc-don.json, histcfg-truoc-don5.json.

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

## Thông tin chủ đầu tư: XONG 13/12 12:31

- 768 mã: lưu 699 đơn vị, không lưu 69 mã "chưa rõ" (trang để trống cả giấy tờ lẫn loại hình). 0 cá nhân xác định được, 0 mã không có trên trang, còn 0.
- 699 doc đều có tên; 435 có điện thoại, 250 có website. 69 doc có giấy tờ TAX_CODE nhưng trang không ghi loại hình (lưu theo quyết định của điều phối).
- So với bản sao lúc có 508 doc: mất 0, đổi 0. Không bị chặn lần nào.
- Danh sách mã chưa rõ: genbid-work\bu-cdt\chua-ro.txt trên KhoaMiniPC, chỉ có mã, không đưa lên git.
- Hai lỗi gặp giữa chừng: idTypes ",TAX_CODE" bị tính là cá nhân (#1595); lệnh chờ hết giờ làm sập lượt 8 (#1607).

## Kiểm nội dung 18 gói đọc bằng luật tạm (không kể IB2400014966)

Đọc chữ config đang có trên web của từng gói. Không gói nào khác lẫn máy hàn, máy cắt.

- **Đúng yêu cầu máy phát (7):** IB2200012983, IB2200026268, IB2200054989, IB2300036798, IB2400167992, IB2400559944, IB2500062950.
- **Đúng máy phát, gói bảo trì / phụ tùng (4):** IB2200097633, IB2300023321, IB2200032463 (kèm nhiều câu mẫu HSYC), IB2300093176 (chỉ 77 ký tự).
- **Công suất đúng, chữ lẫn hàng khác (3):** IB2200052150 (đèn, UPS), IB2600604619 (bàn ghế, tủ), IB2600584005 (câu mẫu HSYC, có ví dụ máy điều hòa).
- **Công suất lẫn số sai (1):** IB2600610867. Đúng: 450/500 kVA, 360/400 kW (441 kW chưa rõ, không thấy trong phần chữ đã xem). Lẫn: 25, 50, 2000 kVA (định mức thay máy biến áp), 400 kVA (trạm biến áp), 143 kVA (máy cũ tháo ra), 550 kVA (chỗ khác trong HSYC), 1,5 kW.
- **Không có yêu cầu máy phát dùng được (3):** IB2400519152 (container), IB2400367999 (câu mẫu HSYC và dầu nhớt), IB2400272005 (chủ yếu UPS; đọc lại chữ gốc thấy có mục bảo dưỡng máy phát thật, 344 ký tự).

Các ca lẫn này do chữ trong HSYC, không phải do chọn sai tệp, nên #1594 không sửa được.
