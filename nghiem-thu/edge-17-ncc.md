# 17 NCC bị 403 / CAPTCHA đọc bằng trình duyệt Edge (13/12/2026)

**Kết luận:** Edge vào được 14 trong 17 NCC. Sáu NCC có số trên trang mà repo chưa có đã đưa vào PR: 166 trang nguồn mới. Ba NCC phải dừng. Các NCC còn lại hoặc repo đã đủ, hoặc số chỉ có ở PDF, hoặc là hãng động cơ / đầu phát chỉ khảo sát.

**PR (nháp, phiên này không merge):**
- #1579 fg-wilson, 82 trang, đầu nhánh `b00fe0f8`. Đã soát ĐẠT.
- #1586 stephill 14 + aurora 5 + bison 11 trang, đầu nhánh `d3507bc7`. Đã sửa hai điểm soát nêu.
- #1597 kigerpower 20 + traknus 34 trang, đầu nhánh `b4a2af79`. Chưa soát.

**Dừng:** winco (`robots.txt` ghi rõ `Claude-User` và `ClaudeBot` không được vào), cummins-inc và cummins-engines (Cloudflare chặn, kể cả `robots.txt`).

**Cần Khoa quyết**
1. Cho tải PDF? Danh sách ở `edge-17-ncc.tsv`: 96 tờ: fg-wilson 82, elcos 10, aurora 3, marathon 1. Chưa tải tờ nào. Đề xuất: fg-wilson trước, vì trang web không ghi đầu phát, tiêu hao dầu, kích thước, khối lượng.
2. Cho sửa bộ đọc `web/catalog.js` để lấy thêm số đã nằm sẵn trong các PR này? Xem mục "Bộ đọc chưa lấy được". Đề xuất: có, làm ở phiên riêng có đo top 30.
3. winco: bỏ hẳn, hay Khoa tự tải tờ thông số. Đề xuất: bỏ hẳn.

## Bảng 17 NCC

| NCC | Trang có số? | Model | Repo trước đó | Thiếu gì | Việc đã làm |
|---|---|---|---|---|---|
| fg-wilson | Có, đủ công suất và động cơ | ≈ 115 (Small 43, Medium 31, Large 16, India 8, cho thuê 17) | 8 model | Đầu phát, tiêu hao, kích thước, khối lượng: chỉ ở PDF | Thêm 82 trang. Chưa làm India và cho thuê |
| stephill | Có, bảng ngắn | 14 trang có ích | Trang dải máy | PDF nằm ở thư mục `robots.txt` cấm, không xin tải | Thêm 14 trang. Bốn trang máy dự phòng nhỏ, dải xăng, xuất khẩu chưa đọc |
| aurora-generators | Một nửa số trang | ≈ 35 | 12 tờ PDF | Kích thước và khối lượng trên trang là số giả | Thêm 5 model |
| bison-zhejiang | Có | 14 trang diesel mới | Có sẵn một phần | Vài ô hỏng | Thêm 11 trang |
| kigerpower | Có, đủ | 20 trang diesel mới | 11 trang | Đầu phát | Thêm 20 trang. Máy xăng (9) không làm |
| elcos | Không, chỉ ở PDF | Theo dải | Dải BF, DCP | Tất cả | 10 catalog PDF cần xin |
| lei-shing-hong | Có | 8 trang Perkins | Đủ cả 8 | Không | Không có gì để thêm |
| winco | Không đọc | — | — | — | Dừng |
| traknus | Có: động cơ, đầu phát, bộ điều khiển, công suất | 34 trang, 52 dòng model | 0 | Tiêu hao, kích thước, khối lượng | Thêm 34 trang. Bỏ trang PL1000P-SS |
| perkins | Có, đủ | 76 động cơ phát điện | ≈ 119 nguồn | Chưa đối chiếu từng model | Chỉ khảo sát |
| perkins-wuxi | Dùng chung trang Perkins | — | 11 trang | Như trên | Chỉ khảo sát |
| cummins-inc, cummins-engines | Không vào được | — | — | — | Dừng cả hai |
| yanmar | Trang YTG có 2 bảng: model, đầu phát, khối lượng | 7 máy nhỏ YTG5.0S–YTG15T | Đã có các model YTG | Chưa đối chiếu từng trường | Chỉ khảo sát |
| deutz-ag | Trang tổ máy không có bảng; công cụ tìm động cơ chưa xem | — | — | — | Chỉ khảo sát |
| honda-power | Không có bảng | ≈ 20 máy xăng xách tay | — | — | Không đáng làm |
| marathon-generators | Không, chỉ ở PDF | 11 dòng đầu phát | Bảng định mức 50 Hz | Bảng 60 Hz | 1 PDF cần xin |

traknus không có trong thứ tự bước 2 của điều phối. Tôi làm thêm vì đây là NCC bán tổ máy có bảng đầy đủ nhất trong nhóm mà repo chưa có model nào.

## Bộ đọc chưa lấy được (số đã có trong `specTables`)
- **traknus:** cột công suất đứng sau cột động cơ và đầu phát. `titledPowers` dừng ở cột động cơ nên bản ghi có động cơ và đầu phát nhưng `power` trống. Thử trên bản sao `catalog.js`: cho bảng này đi theo nhánh `mesinRow` (`ei: -1, ai: -1`) thì đọc đúng khi tiêu đề chỉ có Prime và Standby. Có thêm cột "Base Load" thì vẫn trống, phải xử lý riêng.
- **fg-wilson, stephill, kigerpower:** bảng không có dòng "Model" đúng kiểu bộ đọc cần. Bản ghi chỉ ra từ dòng sản phẩm: model, động cơ, công suất. Đường kính, hành trình, dung tích, khối lượng, độ ồn, bồn dầu có trong bảng mà chưa thành thông số.
- **fg-wilson:** 22 model hai tần số chỉ ra công suất prime 50 Hz. P26-3S không ra bản ghi vì ô động cơ trên trang sai.

## Số trang ghi sai, không đưa vào
- stephill: SSDP62 ghi 62.3 kVA / 38.0 kW. SSDP65V và SSDY50V khác tờ hãng đã có.
- aurora: AGi65P, AGi80P ghi cùng động cơ và đầu phát với AGi50P. Kích thước kiểu "99 × 99 × 99 cm".
- bison: bảng DG2500E–DG9000E có ô gộp; "Compression ratio 0.792361111"; hành trình "1118mm".
- kigerpower: KG8500SiE kích thước "84X620X890mm" và KG5000LE "740*500*63" (thiếu chữ số); KG8500SiE và KG9500SiE ghi động cơ hai xi lanh chữ V, khác trang khác của cùng họ động cơ, nên bỏ dòng Type.
- traknus: trang PL1000P-SS có bảng không tiêu đề cột, bỏ cả trang. PL300P ghi dự phòng 339 kVA / 220 kW, hệ số công suất 0,65: giữ nguyên văn trong bảng nguồn.

## Cách kiểm
- #1597: `verify` 440 bản ghi 0 lỗi; `quality --check` không chỉ số nào xấu đi; `tab-to-may-so` 0 lệch; `spec-diff` 0 bản ghi đổi, 10 mất, 134 thêm. 10 bản ghi "mất" là bản ghi kigerpower cũ bị dời vị trí bảng, có lại trong phần thêm. Bản ghi mới thật: 124 (kigerpower 20, traknus 104 = 52 động cơ + 52 đầu phát).
- #1586: `tab-to-may-so` 0 lệch, `spec-diff` 0 đổi (đo cùng kigerpower, trước lần sửa theo soát). Lần sửa chỉ đổi dữ liệu stephill và một ô bison; bản ghi stephill không đổi, bison n121 đọc thêm được đường kính × hành trình. CI của bản sửa đạt: `verify`, 2.966 test, `quality` không xấu đi.
- #1579: `tab-to-may-so` 0 lệch, CI đạt, soát độc lập ĐẠT.
- CI #1597 đạt: 2.961 test, 0 hỏng. Chưa đo top 30 cho #1597.
