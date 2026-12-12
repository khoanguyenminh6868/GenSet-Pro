# Keypower OCR giai đoạn 1: 33 tờ thử (12/12/2026)

**Kết luận:** bộ đọc mới đạt chuẩn trên lượt thử: **0 ô sai** trong 1.065 ô đã nhận, đối chiếu bằng mắt MỌI ô đã nhận của cả 35 tờ
(33 tờ thử, 17 hãng, + 2 tờ dư p1092, p803). Lỗi cắt mất chữ số đầu đã hết (p696 "20M33D2230E311", "2027/1800" đọc đủ).
Trường IP KHÔNG đạt (0 / 35) → để trống cả trường; web của chính máy có IP. Chưa đổi dữ liệu NCC nào.

- PR nháp **#1483** (nhánh `ocr/keypower-sheets`, commit 4d9f888a, từ `origin/main`): `ocr-sheets.mjs` + test + `ocr-keypower.mjs` +
  workflow `keypower-ocr.yml`. Thay `ocr-sheets.mjs` đang dở của #1478: ai merge sau giữ bản #1483. KHÔNG tự merge.
- Kết quả OCR (JSON đủ 6 lượt đọc từng ô, toạ độ ô, số web, phán quyết): nhánh **`ocr/keypower-run`** thư mục `ocr-data/keypower/`
  (commit a2790c6e). Chạy tiếp = thêm mã trang vào `queue.txt` rồi push nhánh đó (MAX 40 tờ / lượt, giãn 6 giây, ~12 s / tờ).
- Runner GitHub vào được web Keypower (thử 1 tờ trước, rồi 38 trang, không gặp 401 / 403 / CAPTCHA). 3 trang không có tờ PDF:
  p480, p481 (Hyundai 50 Hz), p801 (Kohler 60 Hz) → thay bằng p482, p802.
- Danh sách 33 tờ gốc không có trong git (`trial-out.json` ở máy Khoa): giữ 18 tờ bàn giao nêu tên, bù 15 tờ (mã nhỏ nhất mỗi hãng /
  Hz) cho đủ 2 tờ / hãng (Mitsubishi 1).

Số chính (35 tờ, bảng đủ ở `keypower-ocr-33-truong.tsv`, từng tờ ở `keypower-ocr-33.tsv`):
- Nhận đủ 35 / 35: tốc độ, điện áp, Hz, pha, hệ số công suất, chu trình, khởi động, kích từ, cách điện. Công suất 33 + 32 ô.
- Nhận 28–31: xi lanh, kiểu xếp, nạp khí, đường kính × hành trình, dung tích, tỉ số nén, điều tốc. Dầu 24, nước 21, tiêu hao ESP
  22 / 75 % 21 / 50 % 21; kích thước 17–24 mỗi ô (nhiều tờ ghi TBD / NA). Mã động cơ 16 (19 bỏ vì lẫn 6 / 8 / B hoặc khác web).
- Lượt đo trước khi thêm phép kiểm nét chữ: **6 ô sai** đủ phiếu (5 ô dầu "4.5 L" → "45L": p310, p703, p8, p81, p762; p549 "V" →
  "Vv"). Phép kiểm số nét chữ bắt cả 6 (và bỏ oan 4 ô đúng); lượt cuối giữ y nguyên mọi ô đúng còn lại, thêm 2 ô đúng (p451).
- Công suất PDF ↔ web (nhìn ảnh xác nhận): chỉ **p1144** khác trang máy: PDF 1350/1687.5 | 1500/1875, web 1500/1875 | 1600/2000.
  p307, p756 (PRP "NA") và p974 (ESP "N/A") GIỐNG trang máy; khác bàn giao vì số 520/650, 660/825, 242/303 là của trang DANH MỤC.
- Định danh khác web (nhìn ảnh): p762 tờ ghi model **KPX-I20P** (web KPX-I25P, công suất 20/25 | 22/27.5 giống nhau); p310 tờ ghi
  KP-I25P, động cơ JE493DB-02 (web viết "JJE493DB-02"). Đọc sai bị bỏ đúng: p149 "DCOS" (DC09), p249 / p703 "DS05" (D905), p333 "472.3G11".

Câu cần quyết:
1. p762: tờ ghi KPX-I20P cho trang KPX-I25P. Đề xuất: không nhận tờ cho máy này (định danh lệch), web giữ nguyên.
2. Trường IP: đề xuất lấy "Protection grade" của trang máy (theo luật web bù chỗ PDF không có), ghi nguồn web.
3. Nhánh ảnh tạm chưa xoá được (proxy cấm xoá ref): `tmp/keypower-crops-48945076678`, `-48946233451`, `-48946957995`,
   `-48947987658`, `-48948830969`. Chỉ chứa ảnh cắt khối bảng. Nhờ xoá trên GitHub.
4. Giai đoạn 2 (~900 tờ, ~23 lượt × 40 tờ) chờ điều phối nhắn.

## Cách đọc mới (ocr-sheets.mjs)
- `gridOf`: trong vùng mỗi khối, dải nền cùng tông (xám 239 / 221 xen kẽ; hàng tối 125 cho model) = một hàng; đường sáng hẹp ≤ 12
  điểm ảnh chạy suốt các dải = vạch chia; vạch giữa PRP | ESP chỉ kẻ ở hàng Power nên dò thêm theo từng hàng. Ô = vạch thật gần
  khung nhất (+2 điểm ảnh); khối có lưới mà không thấy vạch → bỏ. Vạch đo được: thường 0,2796 / 0,7575 khổ; p549 0,2595 / 0,7373 và
  trang 1 0,7821; p696 0,2661; p330 0,2679; p629 0,2712; tờ MTU 0,7194 / 0,7915.
- Nhãn tìm theo chữ trong từng dải (không theo số thứ tự hàng). Tờ thiếu hàng (p549 "Fuel system" thay "Speed governor") → trống.
- `inkTouches`: mực ở 2 cột / hàng sát mép ô → "ô bị cắt" → trống (test tái tạo đúng ca p696).
- Bỏ phiếu 6 lượt: nhận khi ≥ 3 lượt giống và không giá trị khác ≥ 2 lượt (chặt hơn bản cũ: hoà 3–3 thì bỏ).
- `glyphMismatch`: số nét chữ (vùng mực liền, ≥ 3 điểm ảnh) > số ký tự đọc → mất ký tự (dấu chấm); < ở chữ ≤ 3 ký tự → thêm chữ.
- `judge`: mã động cơ chỉ khác web ở 6 / 8 / B, G / GB → chưa đọc, web bù (bẫy 4); khác kiểu khác → liệt kê, bỏ. Model / Hz /
  tiêu hao 100 % khác web → bỏ. Công suất khác web → GIỮ theo PDF, đánh dấu `eye` (phải nhìn ảnh). Bỏ luật chiều cao (bẫy 3).
  Cột kích thước tờ ghi NA / TBD không kéo bỏ cột kia.

## IP
Mô hình eng "best" đọc "IP23" thành "P23" ở mọi cách thử: 6 lượt cũ, giãn ngang 1,4–2,2 lần ("P23", ",23", "IsP23"), chỉ cho phép
ký tự I P 0–9 + psm 6 (6 / 6 "P23"). Bản eng thường (máy cloud) đọc đúng "IP23" nhưng không phải bộ đọc đã chọn. Không suy "I".

## Đối chiếu bằng mắt
Ảnh: mỗi ô đã nhận cắt đúng toạ độ ô bộ đọc dùng, đặt cạnh giá trị nhận; xem 35 / 35 tờ (≥ 2 tờ mỗi hãng, mọi trường chỉ có ở PDF và
cả trường định danh lệch). Hạn chế: nhìn ở ½ độ phân giải 300 dpi; phông này 6 / 8 giống nhau, chưa thấy ca nghi ngờ nào.
Tờ tự ghi lạ nhưng đúng ảnh (giữ, không sửa): p330 "Tarbocharged", p1092 / p1144 dài container 14192, p249 / p703 cao trần 1170 >
có vỏ 750, p756 "Vertical in-line" cho máy 12V, p802 / p803 60 Hz điện áp 380~415.

## Giai đoạn 2 (chưa làm)
Xếp ~1.030 mã trang còn lại (`ocr-data/keypower/_sitemap.tsv`, lọc diesel) vào `queue.txt`; mỗi push 40 tờ (~10 phút). Dựng dữ liệu:
PDF trước, web bù; công suất `eye` phải nhìn ảnh; 100 máy Yuchai cũ không mất / đổi số nếu không do PDF.
