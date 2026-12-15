# tach-dieu-kien: hai PR nháp (C1 cau-hoi/sua-1742, C3 cau-hoi/soat-1741), 15/12/2026

**Kết luận.** PR 1 #1759 tách điều kiện cho dễ đọc: một số mà các tờ ghi với nhiều bộ điều kiện thì mỗi bộ in một dòng. Chỉ đổi chữ trên màn. PR 2 #1758: kiểm tay cho thấy cả hai ô dính số đã đọc ĐÚNG, nên không đổi dữ liệu, chỉ thêm test chốt. Cả hai chưa merge.

**PR 1 #1759** `feat/tach-dieu-kien`, đầu nhánh `9a9b755f6b744cdeb3017336b2905bce1128a1e3` (đã gộp main a9da1744, có #1742), CI xanh
- Màn Thông số động cơ: một số có từ 2 bộ điều kiện thì mỗi bộ một dòng (có dấu "•", thụt treo), các phần trong bộ nối " · ". TAD840GE-B 194 kWm in thành "dự phòng (standby) · 1500 rpm · 50 Hz · công suất net", xuống dòng "liên tục (prime) · 1800 rpm · 60 Hz · công suất net".
- Áp ở phần số hãng, khối "Số liệu từ Nhà Cung Cấp" (kèm số NCC từng bộ) và bản đầy đủ. Ô chỉ có một bộ thì giữ trong ngoặc như cũ.
- Quét 7.103 doc động cơ sau khi gộp #1742: **2.156 ô đổi ở 799 động cơ** (phần hãng 33, phần NCC 518, bản đầy đủ 1.605). Trước #1742 là 2.427 ô, phần hãng 304. Nối lại các phần thì ra đúng chữ cũ: không mất, không thêm chữ.
- Không sửa `web/spec-std.js` (tệp này thuộc READERS). Bản chuẩn, Gợi ý, ô lọc và tab Tổ máy không đổi, nên không cần đo top 30.
- Playwright từ 360 đến 1920 px, sáng và tối: không ô nào bị cắt chữ, trang không cuộn ngang. Ảnh trước / sau ở `nghiem-thu/tach-dieu-kien/`.
- Tương tác với PR khác: #1742 đã merge và đã gộp vào nhánh. Spec `so-hang-tiep-e.spec.mjs` của #1742 có chữ mong đợi cũ (nối phẩy) ở TAD840GE-B 194 và DP054CBK 179, nên đã đổi sang dòng điều kiện, vẫn kiểm giữ cặp và không in tích. #1750 (chưa merge) sửa CÙNG dòng `mkVals` nên sẽ xung đột chữ. Khi gộp, giá trị không gộp của `mkPowerMerge` dùng `mkNote` của PR này.

**PR 2 #1758** `feat/o-dinh-so`, đầu nhánh `97940f1ab62600c73d69ab8683cdea198ca5d3da`
- 6BT5.9G2 "961500" (fdk-energy n1007) đọc là **96 kW prime @1500: ĐÚNG**. Căn cứ: cùng tờ ghi standby 106/1500 và tổ máy 80 / 88 kW. Cặp 96 / 106 kW @1500 cho cùng tổ máy 80 / 88 kW còn có ở keypower n1579 và jinlongteng n101 JDC110.
- 8M33D975E310 "8901500" (fdk-energy n1274) đọc là **890 kW prime @1500: ĐÚNG**. Căn cứ: cùng tờ ghi standby 975/1500 và tổ máy 800 / 880 kW. mamopower.com (đọc 15/12/2026) có dòng "TYB1100 | 800 | 1000 | 880 | 1100 | 8M33D975E310 | 890" dưới cột "Engine PRIME POWER (KW)".
- Cả hai ô đã đọc qua `POWER_CELL_FIX` có sẵn (Khoa duyệt 14/12): giữ nguyên.
- Quét mọi ô của 438 NCC: ngoài hai ô trên chỉ có power-hf n102 "22/-331500", và không bản ghi nào đọc ô này. Không đổi dữ liệu, không cần đo top 30.
- **Bị chặn:** không đọc lại được tờ PDF sống vì chính sách mạng của phiên từ chối `fdkenergy.com` (403 ở proxy). Không lách. Căn cứ dùng bản lưu `suppliers/sources/fdk-energy/1007.md` và `1274.md` (lấy 12/12/2026).

**Câu cho Khoa** (`cau-hoi/tach-dieu-kien.md`, không chặn PR nào):
- C1: ô chỉ có MỘT bộ điều kiện vẫn nối bằng ", " trong ngoặc, nên cạnh ô nhiều bộ (dùng " · ") trông không đồng bộ. Có đổi cả ô một bộ sang " · " không? Đề xuất: giữ như brief (chỉ ô nhiều bộ), đổi sau nếu Khoa muốn.
- C2: brief ví dụ rút "công suất net" thành "net". PR giữ "công suất net" theo "giữ nguyên chữ từng tờ". Có rút không? Đề xuất: giữ.

**Nguồn của số liệu:** CI chạy trên đúng SHA đầu nhánh (xem trang-thai). Quét và ảnh do tôi tự chạy (script ở ngoài nhánh). Playwright chạy cục bộ trên cloud.

---

## Chi tiết PR 1

### Cách làm
- `GenbidToMay.condLines(labels)` (to-may.js) là hàm thuần. Dưới hai bộ thì trả `null`, từ hai bộ thì trả `[chuỗi]`. Hàm tách theo ", ": các phần của `powerCond` là mức (RATING_VI), "N rpm", "N Hz", "công suất net/gross", không phần nào có dấu phẩy.
- index.html: `mkNote` dựng `{ note: "điều kiện:", lines }`. Còn `catStdCondItems`, `catCondLines` và `catCondLinesHtml` dùng trong `catStdValueHtml`. CSS dùng `.mkconds`.
- Trước khi sửa, đã kiểm #1742 / #1750 trên main mới nhất (`ee30311a`): cả hai còn mở, chưa merge.

### Số ô theo số bộ
| Chỗ | 2 bộ | 3 | 4 | 5 | 6 | Tổng |
|---|---|---|---|---|---|---|
| Phần hãng (sau #1742) | 27 | 3 | 3 | | | 33 |
| Phần NCC | 364 | 120 | 32 | 2 | | 518 |
| Bản đầy đủ | 1.137 | 378 | 79 | 10 | 1 | 1.605 |

Ô dài nhất ở phần hãng là 6M33G2D0/S 633 kWm (4 bộ, có trong spec). Ô dài nhất ở bản đầy đủ là 2206CE13TAG2 349 kW (5 bộ). Danh sách đủ ở `tach-dieu-kien.tsv` (cột `pr` = "PR1 #1759").

### Test
- `suppliers/tach-dieu-kien.test.mjs` (3 ca, chạy cục bộ, kết quả 3 / 3).
- `web/test/tach-dieu-kien.spec.mjs` (18 ca). Cập nhật `spec-std.spec.mjs` (ca "20 HP" hai bộ) và `so-hang-tiep-e.spec.mjs` (của #1742).
- Kết quả: CI job `web` và `khong-cat-chu` xanh trên 9a9b755f. Lần trước, CI trên 1c58235e đỏ 10 ca so-hang-tiep-e (chữ mong đợi cũ); lần chạy cục bộ đó tôi đọc nhầm tóm tắt nên đã không thấy.
- Test node liên quan: 35 / 35 và 70 / 70. `verify.mjs`: 0 lỗi.

### Ảnh (`nghiem-thu/tach-dieu-kien/`)
Có `truoc-*` (main ee30311a) và `sau-*` (8f2510a4) cho TAD840GE-B ở 360 / 768 / 1920 px, dark / light, tỉ lệ điểm ảnh 2.

## Chi tiết PR 2
- Cách quét (script ngoài nhánh): mọi dòng của `specTables`, ô có "<1–4 số><1500|1800|3000|3600>" không có dấu ngăn, ở dòng có nhãn tốc độ hoặc ở bảng có cột rpm. Quét thêm mọi spec `engPower` / `speed` của `fromSupplier`.
- Có 23 lượt khớp:
  - fdk n1007 / n1274 (ô bảng và spec), power-hf n102.
  - Còn lại là khối lượng 11500 / 13000 / 13600 / 21800 / 31500 kg ở bảng có cột rpm: chuangyuan, comler, jet-power, jichai, jinlongteng, keliang, xinzhengfa, yingtai. Đây không phải ô dính số.
- Test chốt `suppliers/o-dinh-so.test.mjs` chỉ xét nhãn ở hai ô đầu của dòng. "Electronic speed controller" ở giữa dòng máy sdec n2006 không tính là nhãn.
- Ghi chú: 6BT5.9G2 có hai cặp số khác nhau theo tờ: 86 / 92 kW (FDK-CD85, tổ máy 68 / 75) và 96 / 106 kW (FDK-CD110, tổ máy 80 / 88). Cả hai cặp do nguồn ghi, là hai mức chỉnh khác nhau của cùng mã. Không gộp, không chọn.
