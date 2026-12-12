# Khảo sát PDF / trang sản phẩm mọi NCC (Khoa 12/12/2026) — kết quả toàn bộ

**Kết luận.** Đọc lại web của 367 NCC (mọi NCC có website trừ keypower); xong cả 367 (aksa-power lỗi script 2 lần, xếp vào nhóm không làm được).
Ước bù được ≈ 230 nghìn ô thông số bắt buộc: ≈ 128 nghìn từ PDF (69 NCC), ≈ 102 nghìn chỉ từ trang web (93 NCC).
150 NCC đọc được nhưng không bù được gì; 55 NCC không đọc được (403 / CAPTCHA / robots / không kết nối).
PDF gần như toàn tờ có lớp chữ: chỉ ≈ 930 tờ (≈ 8 %) phải OCR, dồn ở 17 NCC. Mẫu bố cục là RIÊNG từng NCC
(chỉ 2 cặp NCC chung mẫu: baifa-power + kente-power, rehlko + rehlko-controls), nên chia đợt theo KIỂU nguồn, không theo mẫu.

**Số chính** ("ô" = số model thiếu trường × tỉ lệ model với tới được; là ƯỚC để xếp thứ tự, chưa đọc giá trị nào):

| Đợt | Kiểu | NCC | Ô ước | Tờ PDF | Phải OCR | Dung lượng | Thời gian đọc ước (1 máy) |
|---|---|---|---|---|---|---|---|
| 1 | PDF chữ, mỗi model một tờ, NCC lớn | 14 | 68.038 | 7.635 | 0 | 7,7 GB | ≈ 5,5 giờ |
| 2 | PDF chữ dạng catalogue / bảng nhiều model | 8 | 23.468 | 86 | 0 | 0,1 GB | vài phút tải; việc chính là bộ đọc bảng nhiều cột |
| 3 | PDF cần OCR (một phần / toàn bộ) | 17 | 31.289 | 2.098 | 929 | 2,9 GB | ≈ 37 giờ (≈ 5 giờ trên 8 máy) |
| 4 | PDF chữ, NCC nhỏ (< 1.000 ô) | 30 | 5.481 | 1.807 | 0 | 3,0 GB | ≈ 1 giờ |
| 5 | Chỉ trang web, ≥ 1.000 ô | 31 | 82.759 | – | – | – | ≈ 8 giờ |
| 6 | Chỉ trang web, NCC nhỏ | 62 | 18.845 | – | – | – | ≈ 15 giờ |
| – | Đọc được, không bù được | 150 | 0 | – | – | – | – |
| – | Không đọc được | 55 | – | – | – | – | – |

Ô nhiều nhất: pauway-tianjin 9.985, voltgent 9.324, lees-power 8.731, walter-yangzhou 7.152 (web), aosif 7.099, landtop-fuzhou 6.387.
Cào thiếu: tên PDF có mã mình chưa có (lees LSDS…, sanq SQP…, simpson SP…, fdk CG…, pauway PWGM…), lẫn mã động cơ, phải soát tay.
Bảng mỗi NCC một dòng: `khao-sat-pdf-ncc.tsv` (cột `dot`, `group`, `total`, `why`); thô: nhánh `khao-sat/pdf-ncc`, `khao-sat/ket-qua/`.
PR: không (nhánh khảo sát, không merge). Không đổi suppliers/, không lưu PDF vào repo.

**Câu hỏi cho Khoa (kèm đề xuất):**
1. Làm đợt 1 trước bằng GitHub Actions (container cloud không vào được web NCC), ≤ 8 máy cùng lúc? — Đề xuất: có; đợt 2 và 5 song song vì khác bộ đọc.
2. OCR đợt 3 bằng tesseract (chi_sim + eng) trên Actions, giá trị OCR gắn nguồn "pdf-ocr" để soát riêng? — Đề xuất: có, làm sau đợt 1.
3. 19 NCC chặn 403 / CAPTCHA (perkins, fg-wilson, cummins-inc, yanmar, deutz…): bỏ, hay cho bot Windows thử bằng trình duyệt thường
   (vẫn không lách, gặp CAPTCHA thì dừng)? — Đề xuất: bỏ ở đợt này, ghi nhận; phần lớn là hãng động cơ / đầu phát, ít model tổ máy.

## Không làm được và vì sao (55 NCC, 2.410 model)

- **HTTP 403 ngay trang đầu (16):** aurora-generators, bison-zhejiang, cummins-engines, cummins-inc, fg-wilson, honda-power, kigerpower,
  marathon-generators, pengpai-yangzhou, perkins, perkins-wuxi, stephill, traknus, winco, xinhengxin-fujian, yanmar.
- **CAPTCHA (3):** deutz-ag, elcos, lei-shing-hong. Dừng theo quy tắc, không lách.
- **robots.txt chặn cả site (2):** sr-genset, vpower-hk.
- **Không kết nối được / lỗi máy chủ (15):** depco-power, gb-power, hgi-generators, hnd-henan, juwei-zhenjiang, kangwo-guangdong, leton-power,
  quanchai, sdec, stemac, title-power-fuan, xingguang-jiangsu, zhongdong-jiangsu (không trả lời), world-power-fuzhou (503), changchai (405).
- **Chỉ đọc được trang chủ, không thấy link sản phẩm (18):** airman, aotesai-jiangsu, bertoli, cgen-alternator, epower-fuan, hanma-tech, hatz,
  jakson, john-deere-power, kerui-gas, leroy-somer-fuzhou, lingdong-hunan, pingchang-yangzhou, powerlink-shanghai, scania-engines, smartgen,
  wacker-neuson, weiman-fujian — trang dựng bằng JS hoặc link sang miền khác; tổng 157 model, đa số không phải nhà lắp tổ máy.
- **Lỗi script (1):** aksa-power: lỗi "Invalid string length" 2 lần (vết lỗi: `JSON.stringify` lúc ghi kết quả, dòng 352 của `khao-sat-pdf.mjs`; có lẽ kết quả quá lớn, chưa kiểm chứng). Muốn làm thì sửa script ghi kết quả gọn hơn rồi chạy lại riêng NCC này.

**Đọc được nhưng 0 ô (150 NCC, 1.730 model):** 87 NCC có trang sản phẩm nhưng không ghi trường mình thiếu hoặc model của mình không
có trên web (vd. yanan-power: 447 model lấy từ nguồn khác, 0 có trên site); 47 NCC không thấy trang sản phẩm tổ máy; 16 NCC bị
từ chối sớm (403: 10, 429: 4, CAPTCHA: 2).

**Chưa đọc hết (ảnh hưởng số ô, không phải chặn):** 61 NCC có ít nhất một lần bị từ chối giữa chừng (thường 403 riêng các tệp PDF), 49 NCC
còn trang chưa đọc vì hết giờ 100 phút / site hoặc địa chỉ có hơn 300 bộ lọc (caterpillar, fengmao-weifang, wintpower, kente-power,
dingbo, eastpower-genset…): số ô của các NCC này là cận dưới.

## Đề xuất chia đợt

1. **Đợt 1 — tờ PDF chữ, một model một tờ (14 NCC, 68 nghìn ô, ≈ 5,5 giờ):** pauway-tianjin, voltgent, aosif, landtop-fuzhou, fdk-energy,
   wintpower, kaihua-genset, westinpower, longkai-power, sanq-power, hosem-power, agg-power, superwatt-swt, powerzoo. Mỗi NCC một mẫu riêng
   (1–3 mẫu), nên bộ đọc dựa vào nhãn (`specKey` của web/catalog.js), không dựa vào vị trí; soát 3 tờ / NCC trước khi ghi.
2. **Đợt 2 — catalogue / bảng nhiều model (8 NCC, 23 nghìn ô, 86 tờ):** long-gen, mecca-power, cgm-italia, penlucky, uleengen, tecnogen,
   generatordieselchina, taihai-taizhou. Cần bộ đọc bảng nhiều cột (một cột một model) — viết riêng, tải thì nhanh.
3. **Đợt 3 — OCR (17 NCC, 31 nghìn ô, 929 tờ phải OCR trong 2.098):** lees-power, koten-power, baifa-power + kente-power (cùng mẫu), teksan,
   bobig-power, genmac, rcg-power, yingtai-jiangsu, keliang-fuan, sunny-weifang, lister-petter, saonon, slong-power, tide-power, senci, yto.
   Tờ có lớp chữ của cùng NCC đọc như đợt 1; chỉ tờ ảnh mới OCR.
4. **Đợt 4 — PDF chữ, NCC nhỏ (30 NCC, 5,5 nghìn ô, ≈ 1 giờ):** gộp vào cuối đợt 1 khi bộ đọc đã ổn (rehlko + rehlko-controls cùng mẫu).
5. **Đợt 5 — chỉ trang web, ≥ 1.000 ô (31 NCC, 83 nghìn ô, ≈ 8 giờ):** walter-yangzhou 7.152, comappower 5.103, victory-generator 4.996,
   ettes-power 4.788, jet-power 4.120, agestar 4.066, awt-aiweite, jianghao-genset, nenjo-generator, eastern-lion-fuan, previa-ningde, agg-fuzhou,
   waeta-fujian… Dùng lại bộ đọc trang của PR #1478 (bảng thông số trên trang), không cần PDF.
6. **Đợt 6 — chỉ trang web, NCC nhỏ (62 NCC, 19 nghìn ô, ≈ 15 giờ):** làm cuối, cùng bộ đọc đợt 5.

## Cách làm và giới hạn của số liệu

- Mỗi NCC: đọc trang chủ + trang tải về / catalogue, sitemap (kể cả sitemap trong robots.txt), rồi hàng đợi trang của PR #1478 (không sửa),
  tối đa 100 phút / site; hỏi 2 KB đầu link tải không đuôi .pdf (≤ 150 link) và dung lượng ≤ 300 PDF; tải 3 tờ mẫu, đọc bằng poppler
  (`pdfinfo`, `pdffonts`, `pdftotext -layout`): < 80 ký tự / trang hoặc không có font = ảnh, phải OCR.
- Lịch sự: tuân robots.txt (nhóm `*`), ≥ 1,5 s / yêu cầu / host, Crawl-delay (≤ 10 s), 429 thì giãn ×4; 3 lần từ chối thì dừng site.
- Ước giờ: giãn cách 1,5 s / yêu cầu như khảo sát, tải 1 MB/s, OCR 20 s / trang; trang web: max(số trang đã đọc, số model) × 1,5 s.
- "Ô ước" chỉ chứng minh tờ mẫu / trang có NHÃN trường, chưa đọc giá trị; trường suy theo 3 tờ mẫu cho cả NCC.
- "Mã chưa có" (`webNew` ô đầu bảng web, `pdfNew` tên tệp PDF) lẫn mã động cơ, đầu phát, mã băm: tổng 18 nghìn / 3,9 nghìn là cận trên rất thô.
- Mẫu bố cục = 12 khoá nhãn đầu tiên của tờ; so thêm theo Jaccard tập khoá ≥ 0,8 giữa các NCC: chỉ ra 2 cặp nêu trên.
- Lượt thử 10 NCC và các lỗi đã sửa: `nghiem-thu/khao-sat-pdf-ncc-thu-10.md`.
