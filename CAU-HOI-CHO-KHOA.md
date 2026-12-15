# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (12)
- loc-dong-co-cs · C1 | không chặn | Bộ lọc tab Động cơ: luật 14/12 "chỉ còn 3 dòng" (lưới 8 cột) cắt chữ 115–185 lựa chọn mỗi bề rộng; để không mất chữ (15/12), hàng nay tự xuống dòng theo độ dài chữ đang chọn: 1280–1920 px thường 4 dòng (+ dòng đếm), điện thoại vùng lọc tự cuộn. Giữ cách này (bỏ luật 3 dòng)? | Đề xuất: giữ (không mất chữ ưu tiên hơn số dòng); test 1280 nay kiểm "tối đa 4 dòng".
- loc-dong-co-cs · C2 | không chặn | Tờ Lister Petter ghi "Stage II" / "Stage III" (không kèm EU): bản chuẩn chỉ giữ {thang: null, mức} nên ô lọc ra "Mức II (không rõ thang)", còn cùng chữ ở dòng NCC ra "Stage II (không rõ thang)" — hai giá trị cho một cách ghi. Cho bản chuẩn giữ chữ "Tier" / "Stage" khi không có thang (không gán thang)? | Đề xuất: có, PR riêng (spec-standard + bảng mã), đo lại 4 động cơ.
- loc-dong-co-cs · C3 | không chặn | Mục tờ hãng có ghi mà KHÔNG NCC nào ghi (chi tiết đã thêm dòng số của tờ): khí thải nay theo tờ, nhưng làm mát (15 động cơ), nạp khí (13), khởi động (4) ô lọc vẫn chưa theo tờ. Làm cho đủ? | Đề xuất: có, PR nhỏ cùng cách của khí thải, đo bằng loc-dong-co-so.mjs.
- so-hang-tiep · C1 | chặn: #1743 | Bộ đọc dung tích nước làm mát / dầu (D) đổi số "NCC khác cùng model" mà Gợi ý cấu hình đọc ở 1.935 động cơ (trước là chữ "10.2 L" nên bỏ qua; nay là số lít so được với HSMT, check có thể ghi "khớp yêu cầu HSMT; cần NCC của cấu hình xác nhận"). Thứ tự cấu hình theo lý không đổi. Có nhận thay đổi ghi chú này không? | Đề xuất: nhận, sau khi điều phối đo top 30 trên nhánh #1743.
- so-hang-tiep · C2 | không chặn | Tờ Mitsubishi S12H-PTA (n1003) ghi "Cylinder configuration | 16/60°V" nhưng 150 x 175 mm và 37.11 l là 12 xi lanh (tờ tự mâu thuẫn). A bỏ số xi lanh của tờ này (luật hình học sẵn có). Giữ bỏ, hay hiện "16" như nguồn ghi? | Đề xuất: giữ bỏ.
- so-hang-tiep · C3 | không chặn | 6 tờ Cummins ghi dung tích "50.3 litre (3067 in.3)": spec-norm đọc "in.3" thành số 3 nên A không đọc. Sửa bộ đọc dung tích chung (đụng Gợi ý, cần đo top 30) ở một PR riêng không? | Đề xuất: có, PR riêng.
- so-hang-tiep · C4 | không chặn | Perkins chỉ ghi "12 volt starter motor and 12 volt 65 amp alternator" (dưới "Electrical equipment"); A ghi 12 V vào "Điện áp hệ thống điện" (như nhãn "Starting voltage" của catalog). Được không? | Đề xuất: được.
- so-hang-tiep · C5 | không chặn | "Combustion system | Direct injection" (Perkins, Mitsubishi) được A ghi vào "Hệ thống phun nhiên liệu" (chữ "Direct injection" đúng mẫu hệ thống phun của catalog). Được không? | Đề xuất: được.
- so-hang-tiep · C6 | không chặn | HD Hyundai chỉ ghi tốc độ ở dòng tiêu đề bảng công suất "| 1,500 RPM (50Hz) | 1,800 RPM (60Hz)"; A ghi 1500 / 1800 rpm là tốc độ của hãng. Được không? | Đề xuất: được.
- soat-1666-1667-1717-sua · C1 | không chặn | tecgen n795 (mã R6105ZD) bị bỏ hãng Ricardo theo luật bỏ cả lớp trang danh sách, trong khi chính sản phẩm ghi "Weifang Ricardo Generator"; n826 R6105AZD cũng bị bỏ Ricardo (đúng theo mã, sản phẩm không ghi hãng). Có khôi phục hai hãng này bằng ngoại lệ tường minh không? | đề xuất: khôi phục n795 (có chữ trên sản phẩm), để n826 như hiện tại.
- sua-nho-1512-2 · C6 | chặn: #1737 | Base `sua-ncc-1512/a` của #1737 vừa gộp main (33e37b23) nên #1737 xung đột ở `suppliers/CLAUDE.md` (chỉ dòng ghi chú fg-wilson); SHA chốt e8a2f43c đã ngừng đẩy. Cho phiên con gộp base, gỡ xung đột và đo lại top 30 PR 5 không? | Đề xuất: gộp sau khi #1713 vào main (đổi base PR 5 sang main một lần, đo lại một lần).
- sua-nho-1512-2 · C7 | chặn: #1730 #1737 | Main nhận #1713 (21b9f249) nên #1730 xung đột với main, chỉ ở `suppliers/CLAUDE.md` (web/catalog.js tự gộp được); #1737 nay đổi base sang main được. Cho phiên con gộp main vào cả hai, gỡ xung đột ghi chú, chạy lại verify / test và đo lại top 30 (mỗi PR một SHA chốt mới) không? | Đề xuất: có, làm một lượt cho cả hai.

## Đã hỏi, chờ Khoa đáp (0)
- (không có)

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (2)
- nghiem-thu/soat-1666-1667-1717-sua.md
- trang-thai/soat-1666-1667-1717-sua.md
