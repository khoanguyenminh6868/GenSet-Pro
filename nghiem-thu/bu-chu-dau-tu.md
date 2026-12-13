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

## Luật tên tệp: PR #1594

- https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1594, commit `99857e2c3989e1e3b6c5a20aa6681c0874c0dbfb`, nhánh `fix/hist-ten-tep`, worktree `wt-ten-tep`.
- Có tệp Chương V thì chọn y như cũ. Không có thì nhận YCKT, TCKT, Phần 2, Chương III, HSYC, yêu cầu báo giá; tối đa 3 tệp.
- Chặt hơn luật tạm:
  - bộ E-HSMT đủ chương thì bỏ Chương III;
  - bỏ "QĐPD HSYC" và ảnh scan không có tên;
  - gói đã có Chương V webform thì chỉ nhận tệp tên nói yêu cầu kỹ thuật.
- Đo khô 51 gói từng không chọn được tệp: 24 gói nay có tệp, 27 gói vẫn không.
- So với 19 gói đã có chữ nhờ luật tạm: 18 gói vẫn chọn tệp đã cho chữ. Gói đổi: IB2400014966 (Chương III → Phần 2). IB2600610867 bỏ thêm tệp quyết định.
- 145 gói khác có lưu tên tệp nguồn: 0 gói đổi.
- Chưa đo được: gói lấy chữ từ webform không lưu tên tệp đính kèm. Chưa đọc lại nội dung hai gói nêu trên.
- `bot/test`: 317 đạt, 0 lỗi, 1 bỏ qua.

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
- **Không có yêu cầu máy phát dùng được (3):** IB2400519152 (container), IB2400367999 (câu mẫu HSYC và dầu nhớt), IB2400272005 (chủ yếu UPS, vài dòng bảo dưỡng máy phát).

Các ca lẫn này do chữ trong HSYC, không phải do chọn sai tệp, nên #1594 không sửa được.
