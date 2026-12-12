# Keypower + trình cào: bàn giao (12/12/2026)

**Kết luận:** web Keypower đã tải đủ; đọc PDF ảnh bằng OCR tại chỗ là khả thi (~19 giây / tờ, 2 tờ song song) nhưng CHƯA được
nhận số nào: có lỗi cắt ô phải sửa trước. Chưa đổi dòng nào trong `cn/`, `specs/`, `sources/`.

- PR nháp 1478 (nhánh `fix/crawl-chia-luot`, commit 8c91e640), worktree `C:\Projects\GenSet Pro\wt-crawl-luot`. KHÔNG merge.
- Dữ liệu đã tải (máy Khoa, ngoài git): `C:\Projects\GenSet Pro\genbid-work\keypower\`: `cache\` 1.207 trang HTML (136 trang danh mục +
  1.071 trang máy) 78 MB; `trial\` 33 tờ PDF 113 MB; `scripts\` (chạy được khi đặt cạnh dữ liệu, đường dẫn trong vài script còn trỏ
  scratchpad); `machines.json` (966 máy đọc từ trang web), `trial-out.json` (kết quả thử, đủ 6 lượt đọc từng ô).
- OCR cần: Tesseract 5 + `eng.traineddata` bản "best" (máy Khoa: `C:\Projects\GenSet Pro\.genbid-tessdata-best`), poppler `pdftoppm`, Node.
  Không cần mạng: cloud chạy được nếu có tệp PDF.
- PDF còn lại chưa tải: ~900 tờ, ước 3 GB (trung bình 3,4 MB / tờ thử).

## Lượt thử 33 tờ (17 hãng; Mitsubishi một tờ, còn lại hai tờ 50 / 60 Hz)
Khớp hết model, kW / kVA hai mức, Hz, tiêu hao, động cơ với web: **18 / 33**. 15 tờ còn lại:

| Nhóm | Tờ |
|---|---|
| PDF khác web thật (6 lượt đọc giống nhau) | p1144 KPX-YC1875P: PDF 1350/1687.5 và 1500/1875, web 1500/1875 và 1600/2000. p307 KP-M3300S: PDF prime NA, web 520/650. p756 KPX-M2200S: PDF prime NA, web 660/825. p974 KPX-SN413P: PDF standby N/A, web 242/303 |
| Cắt mất chữ số đầu | p696, p549 (chắc); p629, p330 (rất có thể) |
| Đọc lẫn 6 / 8 / B, G / GB ở mã động cơ | p451, p196, p824, p789, p721; p756 |
| Cần nhìn ảnh | p310 KP-I25P và p762 KPX-I25P (bảng đọc ra 125P / 120P; lẫn I với 1, hoặc tờ ghi khác); p310 động cơ PDF JE493DB-02, web JJE493DB-02 |

Trường so được với web (33 tờ):

| Trường | Khớp web | Khác web | Trống |
|---|---|---|---|
| Model | 31 | 2 | 0 |
| kW / kVA (66 ô) | 60 | 4 | 2 |
| Hz | 33 | 0 | 0 |
| Tiêu hao 100 % | 33 | 0 | 0 |
| Mã động cơ | 22 | 6 | 5 |

Trường chỉ có ở PDF: CHƯA đo được đúng / sai, chỉ có số ô nhận / bỏ (chưa đối chiếu 2 tờ mỗi hãng bằng mắt; mới nhìn ô đã cắt
của một tờ, p1074). Nhận / 33: xi lanh, đường kính × hành trình, dung tích 25 (đã qua kiểm hình học); tỉ số nén 23; công suất động cơ
22 + 22; dầu 30; nước 24; nạp khí 24; điều tốc 24; tiêu hao 75 % 21, 50 % 20; cách điện 33; IP 0 (chỉ một trong sáu lượt đọc ra IP23).
Tờ ghi TBD / NA nhiều ở kích thước, khối lượng, bồn dầu.

## Bẫy đã thấy
1. **Cắt mất chữ số đầu**: vạch chia cột giá trị trang 2 của vài tờ lệch trái hơn khung `TEMPLATES`. Sáu lượt đọc đều ra cùng số sai, bỏ phiếu
   không bắt được; kiểm chéo bắt được tiêu hao / công suất / hình học, nhưng dầu, nước, số xi lanh trơ có thể lọt. Sửa: dò vạch
   chia của TỪNG tờ (đường sáng dọc trong hàng tiêu đề tối), rồi đo lại cả 33 tờ.
2. Tờ tự sai cũng có: p133 tiêu hao 75 % / 50 % in 90 / 90.4 L/h, lớn hơn 100 % (89.5). p451 tỉ số nén đọc ra "16:01" ở mọi lượt. p206 50 % đọc
   "46" (nhiều khả năng 4.6, mất dấu chấm). Luật bỏ trống đã bắt cả ba.
3. Luật "bản có vỏ không thấp hơn bản trần" quá chặt: 9 tờ bị bỏ chiều cao dù đọc đúng; nên bỏ luật này cho chiều cao.
4. Mã động cơ lẫn 6 / 8 / B: đề xuất coi là "chưa đọc được" và lấy dòng động cơ từ trang web của chính máy; chỉ khi chênh đúng ở cặp
   chữ dễ lẫn. Chênh kiểu G1 / G2 phải liệt kê.
5. Yanmar ghi "Rated output/Speed", "Continuous rating/Speed" thay Prime / Standby: để trống, đừng suy.
6. Trang web Keypower tự viết sai hãng ("Mitsubushi", "Kholer", "Khole"); trang danh mục viết đúng (MITSUBISHI, KOHLER).
7. Trang 3 của PDF (danh sách hãng BĐK chọn được) không đọc.

## Trang web Keypower
- Trang danh mục 50 / 60 Hz là bảng thật (Model, Prime, Standby, Engine, Fuel; tên trang ghi hãng + Hz), 8 máy / trang, 136 trang, **965 máy**
  phân biệt. Máy diesel có trong sitemap mà không ở danh mục: p202, p833, p835 (Deutz). Hai máy khí p1146, p1147 chưa lấy.
- Số máy theo danh mục (50 + 60 Hz): Cummins 126, Yuchai 110, Weichai 89, Baudouin 86, SDEC 79, Perkins 69, MTU 64, Scania 60, Deutz 54, Volvo 43,
  Fawde 43, Hyundai 39, Yanmar 34, Mitsubishi 27, Kubota 20, Kohler 14, Isuzu 8.
- Ba trang danh mục (c33_5, c34_5, c40_2) có máy đầu bảng ghi N.A nên `tablesOf` đẩy dòng máy đó vào tiêu đề: KP-C450S, KPX-C750S, KP-M713S.

## Còn lại
1. `ocr-sheets.mjs`: dò vạch chia, sửa luật ở bẫy 3 và 4, thêm lượt đọc IP; đo lại 33 tờ; đối chiếu mắt ≥ 2 tờ mỗi hãng; test.
2. Trình cào: test cho số tràn 10001+ / 20001+ và chốt chống lặp; bỏ `--max 150` ở `supplier-crawl.yml`; `merge-specs` ưu tiên PDF hơn
   trang web cho mọi NCC (chưa viết); test đầy đủ chạy ở CI (trên máy chưa chạy xong lần nào).
3. Tải ~900 PDF còn lại (trên máy, tuần tự), OCR, dựng dữ liệu Keypower, PR 2. 100 máy Yuchai cũ không được mất / đổi số.
4. `nghiem-thu/cao-thieu-ncc.md` (NCC khác cào thiếu + số tờ PDF): CHƯA làm.

Cùng ngân sách 40 trang trên 10 trang thật, hàng đợi mới ra ít dòng hơn ở 5 NCC (jiuan-power 640 → 206, wintpower 1124 → 547), nhiều hơn ở 4
NCC. Bỏ trần trang thì chỉ còn khác thứ tự, nhưng ai đặt `--max` nhỏ thì cần biết.
