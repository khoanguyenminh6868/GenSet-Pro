KẾT LUẬN (đối chiếu lô 5 / 6 trên máy Windows, 16/12/2026, C3 + C2 của cau-hoi/soat-1802-1803-1804.md): 43 / 43 tờ KHỚP bản gốc hãng, 0 lệch, 0 không tải được.
Phạm vi: 46 tệp nguồn mới của #1802 (35, nhánh agy-nap/lo5-dong-co đầu 80e706543538f9b1cbc623dd96d4e842216eab3d), #1803 (10, agy-nap/lo5-stamford đầu 579174b1c7a13c468f3835183f8bf20ada87af4e), #1804 (1, đã merge main f0452b9ba) trừ 3 tờ phiên soát đã đối chiếu (Stamford n1100, Cummins n1012, SmartGen n1015) = 43 tờ. Cummins n1011 phiên soát cũng đã xem, ở đây làm lại vì C2 đòi kiểm chữ "8.8 litre".
Nhánh dong-co đã tiến từ 067e9e53 (SHA soát) lên 80e70654 (gộp main); 35 tệp nguồn / cn / datasheets của lô không đổi giữa hai SHA.
Tải: 40 tờ `curl -L` thường (không -k, UA mặc định) HTTP 200; 3 tờ www.cummins.com (n1018 NT855-G6, n1019 QSX15-G9, n1020 QSK50-G6) curl 403 → Firecrawl REST v2.
Firecrawl: 7 lượt gọi, 3 credit. formats ["file"] REST không nhận (HTTP 400, 1 lượt, 0 credit) → dùng ["rawBase64"] (đúng byte PDF gốc, mở bằng %PDF-). Khoá 1 trả 402 (3 lượt, 0 credit) → khoá 2 `.firecrawl-key-2` 200 cả 3 tờ (1 credit / tờ, statusCode 200, application/pdf). Không skipTlsVerification, không đăng nhập / CAPTCHA / biểu mẫu.
Rút chữ như bộ nạp: PDF `pdftotext -table -enc UTF-8` (xpdf 4.06) + `pdfText` (chép đúng hàm của crawl-datasheets.mjs); HTML `htmlToText` của crawl-specs.mjs (origin/main). Brief ghi -layout nhưng bộ nạp dùng -table; -layout lệch cột theo hàng (n1011: "Bore mm | 8.8 litre (543 in.3)") nên không dùng để so.
Phép so (script riêng ở scratchpad, không dùng script tác giả), mỗi tờ:
  (a) mọi dòng bảng "| …" của sources/<hãng>/<n>.md: 3.041 / 3.041 có NGUYÊN DÒNG trong chữ rút từ bản gốc (0 chỉ khớp liền chữ, 0 thiếu).
  (a2) mọi dòng chữ khác của tệp nguồn (trừ URL / Accessed / tiêu đề #): 2.331 / 2.331 có trong bản gốc.
  (b) mọi số của 177 fact (value, rpm, kW; = 1.070 fact lô − 884 SmartGen n1015 − 5 n1012 − 4 n1100, lấy từ tsv soát) có trong tập số của bản gốc: 0 thiếu (so token số chặt, không so chuỗi con).
  (c) 477 dòng bảng đã nạp (specTables cn/ + datasheets/ cùng n): 0 thiếu. (d) 43 câu trích sources[].quote: 0 thiếu. URL ở tệp nguồn = sources[].url = datasheets url: 43 / 43.
C2 QSL9-G5 (n1011, https://mart.cummins.com/imagelibrary/data/assetfiles/0070373.pdf, curl 200, 306.165 byte): bản gốc in đúng "| Displacement litre | 8.8 litre (543 in.3)" (-table dòng 69). Cùng tờ: Bore 114 mm, Stroke 145 mm, 6 xi lanh → 8,88 L; 543 in³ = 8,898 L. Tờ hãng tự mâu thuẫn, không phải lỗi nạp. Theo đề xuất Khoa duyệt: giữ chữ hãng, ghi bẫy (21) vào suppliers/CLAUDE.md: PR #1815 nháp, nhánh doi-chieu-lo5, đầu 3d137f9350f2bb32902d0bea828ce08a01f5a0b4 (từ main 612468969 sau #1802), chỉ tài liệu; kèm (22) ghi nhận mạng bên dưới.
Ghi nhận mạng máy này (khác bẫy (17) của #1802): mart.cummins.com curl 200 nhưng www.cummins.com curl 403; yanmarengines.com curl 200 (6 / 6 tờ, bẫy (17) nói 403 cả curl — có lẽ là yanmar.com, khác tên miền).
Bản gốc + chữ rút: C:\Projects\GenSet Pro\genbid-work\doi-chieu-lo5-1612\ (135 tệp, 52 MB, không commit): <hãng>-<n>.pdf / .html / .txt, .curl (bản tải thô), .fc.json / .fc.pdf (Firecrawl).
Tsv: nghiem-thu/doi-chieu-lo5.tsv (43 dòng: URL, cách tải, HTTP, số dòng / fact / trích và số thiếu từng phép, kết quả, lượt / credit Firecrawl).
Câu hỏi: cau-hoi/doi-chieu-lo5.md.














## Chi tiết

| Hãng | Tờ (n) | Cách tải | Kết quả |
|---|---|---|---|
| baudouin | 7008 | curl 200 PDF | khớp (0 dòng bảng, 100 dòng chữ) |
| cummins-engines | 1011, 1016, 1017 | curl 200 PDF (mart.cummins.com) | khớp |
| cummins-engines | 1018, 1019, 1020 | curl 403 → Firecrawl rawBase64 khoá 2, 200 PDF | khớp |
| john-deere-power | 1003 | curl 200 PDF | khớp |
| mitsubishi-engines | 1012, 1014, 1015 | curl 200 PDF (hubspotusercontent10.net) | khớp |
| perkins | 1126, 1128, 1130, 1133, 1135, 1136, 1139, 1140, 1142 | curl 200 PDF (scene7 Caterpillar) | khớp |
| ricardo-weifang | 1001, 1002 | curl 200 HTML | khớp |
| weichai-power | 1006, 1007, 1008, 1009, 1014 | curl 200 HTML | khớp (trang tải hôm nay, tệp nguồn ghi Accessed 14–15/12) |
| yanmar | 1003–1006 PDF, 1007–1008 HTML | curl 200 | khớp |
| yuchai | 1024 | curl 200 HTML | khớp |
| stamford-avk-china | 1101–1109 | curl 200 PDF | khớp |

Không làm: không sửa dữ liệu / mã (không có lệch). Không đối chiếu lại n1100 / n1012 / n1015 (phiên soát đã làm). Không đánh giá lại S1 (PI144x một pha) — ngoài phạm vi; chữ 3 tờ n1101–1103 khớp bản gốc.
