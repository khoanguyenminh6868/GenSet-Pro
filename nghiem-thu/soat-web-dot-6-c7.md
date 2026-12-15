ĐẠT (kèm 2 điểm nên sửa trước merge #1720, không chặn) — soát độc lập chuỗi PR nháp web đợt 6, 15/12/2026 ~09:30 UTC. Không sửa mã, không đẩy PR, không merge.
SHA đã soát (git ls-remote, KHỚP brief): #1701 `feat/web-dot-6-bo-cuc-moi` 53fee2b66b0b38d58b4d95a8632428c4db285391 · #1720 `feat/web-dot-6-supermaly-61` 13c74b8495cbbc858b22831dcd75bb6191e29106 · #1732 `feat/web-dot-6-supermaly-cong-suat` 4a9621c93488681961c248d06ae582b28c620839.
origin/main lúc soát = 0d20f2ee (đã tiến ~20 PR so với gốc tác giả đo 7fe62402; có đổi catalog.js, spec-standard.mjs, config-bot.mjs, verify.mjs) → soát trên bản GỘP THỬ cục bộ #1732 + main 0d20f2ee (gộp sạch, không xung đột, KHÔNG đẩy) = f5745fa3; so với main 0d20f2ee. Kết quả không phụ thuộc cách gộp: base 7fe62402 ↔ #1732 cho đúng số liệu y hệt.
1. Bản ghi (tự viết script, mọi NCC, 85.981 → 86.071; khoá theo nội dung, bỏ chỉ số bảng): 85.822 giống từng byte; MẤT 12 (C1: weichai-hm n120/n121, mã tổ máy làm mã động cơ, mã động cơ làm đầu phát; mỗi mã cũ có đúng vai ở n334/n335); THÊM 102 (= 70 của #1701 + 32 của #1720; brief ghi "+100", số đúng là 102); ĐỔI 147 = 25 chỉ đổi hãng (C4: "tên trang" → trống, đều ở khối tổ máy liên quan, 0 giá trị khác đổi) + 19 bỏ công suất (C6, đúng 19, xem tsv) + 39 chỉ thêm dấu `rowOnly` (C7) + 64 bản ghi welland n101 chỉ đổi chỉ số dòng tham chiếu chéo `also` sang n104 (n104 thay bản cào mới). NCC khác 0 đổi. Giá trị ô (specs) đổi: 0 — cả 147 bản ghi cùng khoá + giá trị, chỉ khác `rowOnly` / hãng / công suất / `lines`.
   Kiểm chữ: 814 giá trị (model, tổ máy, ô, công suất) của 102 bản ghi thêm đều có nguyên văn trong tệp nguồn của đúng trang; 2 giá trị còn lại là hãng suy từ chữ (SDEC "tên trang" cho DP126LB n203 — có từ trước, ngoài phạm vi; Leroy-Somer từ tiền tố LSA welland n104).
   C6: 19/19 công suất bị bỏ đúng là dòng "Power:" đứng SAU "Model:" của động cơ (881,25 / 636,25 / 79,1 kVA); công suất tổ máy cùng khối (800 / 625 / 75 kVA) KHÔNG được đọc thay (bản ghi để trống) — xem C3.
   C7: kiểm riêng bằng chữ nguồn (không dùng logic của tác giả): với mọi bản ghi supermaly có khối "Model:" (777 ô), `rowOnly` = đúng khi ô KHÔNG nằm dưới dòng "Model:" của chính bộ phận; 777/777 khớp, 0 lệch. 6 khối n113 (bảng nhiều cột, không có "Model:") và n111 đọc như cũ — xem C2.
2. modelFacts chuỗi ↔ main: 5.509 → 5.517 khoá; khác 10 fact đúng như tác giả (8 `disp` 97 / 129,5 L weichai-hm n334/n335 do C1; DP180LB nén 15:1 + khởi động n109; dòng chữ disp DP180LB thu hẹp). 0 fact `vreg` / `freg` của tổ máy supermaly trên đầu phát. Bản chuẩn doc (spec-standard, tự dựng): 11.523 → 11.520 doc; 12 doc rác mất (C1), 9 doc thêm (8 động cơ WH25 + UC274FS), 26 doc đổi — mọi đổi là thêm phiếu supermaly (nén / dung tích đếm thêm 1 NCC, `starting` thêm 14 mục) NGOẠI TRỪ 2 mục dung tích sai 1.000 lần (C1 dưới).
3. Top 30 TỰ ĐO (do-gop.mjs, bidhist tải 15/12 07:59Z: 990 gói, 1.129 lượt, chung một tệp cho cả hai bên; main 0d20f2ee ↔ gộp f5745fa3): 14 lượt đổi tập, 0 chỉ đổi thứ tự, 1.115 giống hệt, 0 lỗi, 0 điểm đổi trong toàn bộ danh sách `all`. 14 ra = weichai-hm bản ghi lệch cột C1 (điểm 120–130); 14 vào = dòng vốn đã có ở `all` với CÙNG điểm (kangwo, wudong, penlucky, rise-power, haifeng, vantek, rcg ×2, mecca, longkai, comappower, xinzhengfa, cgm-italia…) lấp chỗ; 2 cặp supermaly SN400GFK DP126LB/HC434FS cùng dòng cùng điểm (254, 464), chỉ đổi khoá vì dòng chữ lưu trong bản ghi đổi. Không dòng vào nào do điểm NCC khác tăng. TRÙNG số tác giả (14 / 0 / 14 / 14 / 2 cặp). Chi tiết: soat-web-dot-6-c7-top30.tsv.
4. Phép kiểm khác: verify.mjs trên bản gộp 0 lỗi (tự chạy); quality --check đạt trên main và bản gộp (tự chạy); spec-diff main ↔ bản gộp --gate thoát 0, đảo vai 0 → 0 (tự chạy); 53 test (web-dot-6-* ×4, welland-cot-esp, fuel-p1-p2, dung-tich-in3, so-hang-tiep-a, o-dinh-so, to-may-thong-so-bo-phan) pass trên bản gộp (tự chạy). CI (lấy từ GitHub, KHÔNG chạy lại): suppliers / web / server / spec-diff / khong-cat-chu xanh trên đúng 3 SHA — #1701 run job 152324750656, #1720 job 152354000399, #1732 job 152354064708 (success lúc soát, run 49489995898). Bộ test đầy đủ KHÔNG chạy trên bản gộp (CI xanh trên từng SHA, gộp với main mới chưa có CI).
Phát hiện (không chặn): C1 DỮ LIỆU — supermaly n171 / n183 (4008TAG1A "Displacement:30,561L") và n186 (4006-23TAG2A "22,921L") vào bản chuẩn doc động cơ là 30561 L / 22921 L (lớn 1.000 lần; 14–15 NCC khác ghi 30,561 / 22,921 L); "30,561 L" của powerpack được đọc đúng nhờ chứng cứ dấu phẩy thập phân của bảng, trang supermaly không có. Chỉ là mục lẻ 1 NCC, không đổi người thắng, không vào modelFacts / điểm. C2 PHẠM VI C7 — n111 (23 hàng) và n113 (6 hàng) supermaly vẫn gán kích thước / khối lượng / độ ồn của TỔ MÁY vào fact động cơ / đầu phát (không điểm nào dùng các khoá này). C3 — C6 để công suất trống thay vì đọc "Power：" của chính khối tổ máy liên quan.
Câu chờ Khoa: cau-hoi/soat-web-dot-6-c7.md (C1–C3, đều không chặn). Việc tự chạy / lấy của tác giả / lấy từ CI: bảng ở phần dưới.

## Chi tiết

### Ai chạy gì
| Phép | Nguồn |
|---|---|
| So mọi bản ghi, kiểm chữ nguồn, kiểm C7, modelFacts, bản chuẩn doc, top 30 | TỰ CHẠY (script ở scratchpad, không dùng script của tác giả) |
| verify, quality --check, spec-diff --gate, 53 test | TỰ CHẠY trên bản gộp f5745fa3 |
| suppliers / web / server / spec-diff / khong-cat-chu trên 3 SHA | CI (job 152324750656, 152354000399, 152354064708) |
| Số liệu tác giả (−12 / +102 / 25 / 19 / 14 lượt) | đối chiếu với số tự đo ở trên, trùng |

### Bản ghi đổi (tsv: soat-web-dot-6-c7-ban-ghi.tsv, 261 dòng)
BO(C1) 12 · THEM 102 · DOI(C4) 25 · DOI(C6) 19 · DOI(C7) 39 · DOI(welland-also) 64. Các bản ghi C6 có 17 / 19 đồng thời mất hãng "tên trang" (khối liên quan, C4).

### C1 chi tiết (dung tích 1.000×)
Nguồn: suppliers/sources/supermaly/171.md:185 "| Displacement:30,561L | Bore*Stroke: 160mm*190mm", 183.md, 186.md:185 "Displacement:22,921L". Bản chuẩn: engine:4008TAG1A displacement có mục value 30561 unit L (1 NCC) cạnh 30.561 (15 NCC); engine:400623TAG2A có 22921 (1 NCC) cạnh 22.921 (14 NCC). Cách xử lý đã có tiền lệ: ngoại lệ tường minh bỏ riêng ô khi mâu thuẫn MỌI nguồn (Khoa 14/12 C2, "11.6L" n176 / n188 ở #1720). Đề xuất: bỏ riêng 3 ô này (ngoại lệ theo dòng) — không sửa bộ đọc dấu phẩy (không đoán thập phân).

### C2 chi tiết
n111: bảng "Genset Model | … | Overall Size (mm) | Gross Weight (kg)" — fact động cơ YSAD380D… nhận dims / weight của tổ máy; n113: bảng 6 tổ máy theo cột, engine nhận dims / noise. Catalog gắn khoá phạm vi "genset" vào cả động cơ / đầu phát (hành vi chung mọi NCC, có từ trước). Khoá chấm điểm (`gov`, `asp`, `insul`, `ip`, `excit`, `vreg`, nén) không bị ảnh hưởng.

### Không làm
spec-diff báo "tự kiểm: cần soát tay 83" và "chuẩn hoá: 63 thông số đổi": KHÔNG soát từng ca (các ca đổi của chuỗi đã so riêng bằng script tự viết: 0 giá trị ô đổi).
Không đo top 30 trên đầu #1732 NGUYÊN (không gộp main): kết quả tác giả (đo trên gộp 7fe62402) và của tôi (gộp 0d20f2ee) trùng nên không cần.
