# Câu hỏi chờ Khoa

Tệp do `cong-cu/cau-hoi.mjs` gộp từ `cau-hoi/*.md`, đừng sửa tay.

## Chưa hỏi Khoa (0)
- (không có)

## Đã hỏi, chờ Khoa đáp (10)
- anh-to-goc-1512 · T1 | không chặn | Lees LSP88S3-E (n1467) / LSP200S3-E (n1556): ảnh tờ gốc in standby 88 kVA / 64 kW, prime 80 kVA / 70.4 kW (và 200 / 144, 180 / 160): hãng in đảo hai số kW, không phải bộ đọc lệch. Nạp kVA, bỏ trống kW? | Nạp kVA cả hai mức, bỏ trống kW (ngoại lệ hai tờ). Thay câu C3 của lees-a5.
- anh-to-goc-1512 · T2 | không chặn | fg-wilson P400-3 (tờ tiếng Tây Ban Nha, 350 / 400 kVA khớp web) và P500-3_SA (tờ 450 / 500, web P500-3 455 / 500) | Nạp P400-3 đọc tay một tờ; P500-3_SA nạp thành tổ máy riêng đúng tên trên tờ, không đụng P500-3.
- man-dong-co-2 · C1 | không chặn | Dung tích 55 động cơ không ra bản chuẩn vì ô không đơn vị: honny-dongguan n101/n102 tiêu đề "排量 (A)" (46 máy), jlmech-wuhan n102/n104 tiêu đề "Displacement" không đơn vị (9 máy). Có thêm ngoại lệ đơn vị tường minh theo bảng không? | Đề xuất: không (trang không ghi L; "A" là chữ nguồn), giữ đường cũ hiện nguyên văn.
- man-dong-co-2 · C2 | không chặn | Dung tích 16 động cơ powerpack ("lt | 30,561") / himoinsa ("1,642 L") không đọc vì dấu phẩy (luật 30/11/2026). Có cho ngoại lệ tường minh theo NCC khi cả tờ dùng phẩy thập phân không? | Đề xuất: PR riêng, đo tờ từng NCC + top 30 (dung tích bỏ phiếu ở Gợi ý cấu hình).
- man-dong-co-2 · C3 | không chặn | Tỉ số nén voltgent "16.8±1:1" (4 động cơ 4D3x) bản chuẩn đọc ra 1. Sửa bộ đọc thành 16,8 (ghi ±1 nguyên văn)? | Đề xuất: có, PR riêng kèm đo top 30 (tỉ số nén là luật loại của Gợi ý).
- man-dong-co-2 · C4 | không chặn: #1709 | Hai ngoại lệ ô dính số fdk-energy n1007 "961500" → 96/1500 kW, n1274 "8901500" → 890/1500 kW, căn cứ chính tờ (nhãn KW/RPM, dòng standby "…/1500", "Rated speed 1500 rpm"); số 96 / 890 không in riêng ở chỗ khác của tờ. Khoa xác nhận? | Đề xuất: giữ (tách duy nhất khớp tốc độ tờ ghi); không thì bỏ hai ca, ô hiện nguyên văn theo luật mới.
- soat-1695 · C1 | không chặn | InteliLite NT AMF20: manual ComAp ghi bộ này KHÔNG có "quá dòng theo thời gian" (chỉ có phần ngắn mạch) và dòng InteliLite NT AMF20 / IL-NT-AMF20-023 mang từ khoá `overcurrent` + `prot_overcurrent` với trạng thái "không có" → lá HSMT "bảo vệ quá dòng" của InteliLite NT AMF20 bị chấm KHÔNG ĐẠT (lá chưa rõ) hoặc hạ đạt → cần xác nhận, dù bộ có bảo vệ ngắn mạch (dòng IL-NT-AMF20-013 "có sẵn"). Có tính "ngắn mạch" là đáp ứng "quá dòng" của HSMT không? | Đề xuất: không tính hộ; gỡ hai từ khoá `overcurrent` / `prot_overcurrent` khỏi dòng 023 (giữ dòng và ghi chú), lá "quá dòng" của NT AMF20 thành chưa rõ → cần NCC xác nhận (không "không đạt" khi chưa rõ HSMT hỏi loại nào).
- soat-1695 · C2 | không chặn | Mã đặt hàng ComAp NCC ghi nguyên "IG-NTC GC", "IG-NTC-GC", "IG-NTC-BB" được code chuẩn hoá thành InteliGen NTC GC / InteliGen NTC BaseBox (`ctlModelOf`) nên nhận kết luận manual của đời đó (đo bằng hàm; chưa chạy cả `check` trên một cấu hình thật). Báo cáo tác giả xếp hai mã này cùng nhóm tên không đời "không nhận kết luận đời nào", còn đường datasheet cũ (`factsFor` theo tên thô) vẫn gắn `version` "cần hỏi đời" cho hai mã này. Có muốn hai mã này nhận kết luận manual như tên đầy đủ không? | Đề xuất: giữ (mã đặt hàng chỉ ứng một đời; PR 1 đã cho đúng tờ), nhưng tác giả ghi lại cho đúng trong báo cáo / CLAUDE.md; nếu Khoa muốn "cần xác nhận đời" thì cho tên thô đi qua `ctlGen` như AMF25.
- to-hang-4-dong-co · C1 | chặn: không chặn | Trang hãng SDEC xếp 4Z3.0-G12 vào hàng "Mechanical Frequency" (G21 vào hàng "Electronic") nhưng không có câu nào ghi riêng loại điều tốc của G12: tính là cơ khí theo tờ hãng không? | Đề xuất: đồng ý, ghi rõ là đọc từ cách xếp bảng
- web-dot-6 · W3 | không chặn | Nhãn mức công suất lạ sửa bằng act mới `setlevel` (ngoại lệ tường minh từng dòng, không đổi bộ đọc chung): superwatt "Standy Power" 67 + tecgen n568 4 → standby; huayuan "主要功率" 28 → prime; meao n104 4 dòng có số ở cột 备用功率 (主用 ghi NA) 8 → standby. Có muốn sửa bộ đọc chung nhận "Standy" / "主要功率" (việc riêng, phải đo top 30) không? | Không cần ngay; ghi bẫy, sửa bộ đọc khi gặp NCC thứ hai.

## Báo cáo có câu hỏi mới hoặc đã đổi, chưa đưa vào sổ (0)
- (không có)
