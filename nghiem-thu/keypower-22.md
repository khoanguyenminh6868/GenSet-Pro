# keypower-22 việc A–D (PR #1712 nháp, đầu 3bc8eb94) — XONG, CI xanh, chờ soát (15/12/2026 theo giờ điều phối; UTC 14/12 ~20:40)

**Kết luận:** làm xong A–D + việc soát #1706 (`^0\/O`) trong #1712; #1707 đã merge nên nhánh đã gộp `origin/main` 55b90194, diff với main = đúng phần #1712.
- **A.** Ngoại lệ tường minh `KP_TEN_TRANG_SAI` (web/catalog.js): tên tổ máy của bảng trang lấy theo tiêu đề, khoá n + ô Model + tiêu đề nguyên văn, bảng nguồn giữ ô Model gốc. 4 trang: n718 p223 KP-W375P→KP-W400P, n10006 p524 KPX-C494P→KPX-C394P, n395 p497 KP-H900P→KP-H913P (cấu hình DP222CC; p500 KP-H913P DP222CCK là cấu hình thứ hai), n528 p492 KPH625P→KP-H625P (thêm khi quét). Tờ p223 / p524 / p497 thôi `alias`, nạp vào model đã sửa (n1817 / n1822 / n1821).
- **Quét 970 trang keypower:** 7 trang tiêu đề ≠ ô "Model:" (`keypower-22-ten-trang.tsv`): 4 sửa (trên); p1113 CHỈ LIỆT KÊ (tiêu đề KPX-YC69P + 55/69 khớp, ô Model KPX-YC55P, nhưng tờ in động cơ YC4D80Z-D20 ≠ trang YC4D100Z-D20 → chưa rõ); p1146 / p1147 (máy khí) không có ô Model → không phải lệch. 19 tờ alias còn lại: trang không lệch tiêu đề.
- **B.** p178 → tổ máy MỚI KP-D70P (n1832): model "KP-D70P", động cơ "BF4M2012C G1" (hai người đọc trùng từ lượt trước, K248 / K808), 4 ô công suất PRP 48/60 · ESP 52/65 (người 1: tôi; người 2: agent con chỉ xem tấm ghép mã ngẫu nhiên Q833 lẫn 4 ô tờ khác; trùng; = OCR 6/6). Ô model mang `newModel` (Khoa 15/12/2026), tệp nguồn ghi "tên KP-D70P (70) không khớp 60 kVA… tờ in vậy". KP-D73P giữ nguyên.
- **C.** p1113, p395, p394, p401 không nạp (test kiểm).
- **D.** Luật 0/O so trang bỏ qua dấu cách (chỉ dấu cách): p840 n1833 "BF6M1013FC G2", p841 n1834 "BF6M1013FC G3" (bản đọc cmpE E186 / E994, lượt 49332243948-1).
- **Soát #1706:** `eyeCells` đòi luật 0/O ở ĐẦU chuỗi (`^0\/O`), test ca âm (chuỗi "I/l cùng điều kiện như 0/O" bị từ chối). 294 / 294 ô 0/O đúng dạng → dữ liệu và báo cáo nạp y hệt.

**Số liệu (main 55b90194 ↔ 3bc8eb94):** bản ghi keypower 1.736 → 1.761, 0 mất, 4 bản ghi trang chỉ đổi `genset`, +25 tờ (19 alias + 3 tờ trang sửa tên + n1832–1834). Bảng / nguồn cũ không đổi ngoài 3 tờ đổi tên. `verify` 0 lỗi; `tab-to-may-so` 0 lệch 10 / 10 (tự chạy); test keypower-22 / ocr-sheet-load / keypower-207 / keypower-voltgent / cong-suat-ghi-sai đạt; CI xanh 3bc8eb94 (suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49365537704).
**Top 30 (tự đo, 1.129 lượt, cùng bidhist 1.630 doc tải 18:32 UTC):** 1.126 y nguyên, 2 chỉ đổi thứ tự (IB2200032133#0, IB2600478079#0), 1 đổi tập (IB2300087393#0: vào penlucky PLW500/B83 điểm 285→313 thứ 30; ra penlucky PLW440/B8 287, bị đẩy, vẫn qua lọc). "all": +233 dòng keypower, 0 dòng mất. Mọi dòng đổi: dòng NCC khác dùng động cơ WP13D440E311 / WP13D510E311 tăng điểm vì tờ mới n1824 (KPX-W475S, 16 thông số) / n1825–1826 (KPX-W525S / W550S, 18 thông số) bổ sung thông số động cơ (trước chỉ 1–2). Chi tiết `keypower-22-top30.tsv`.

**Câu cho Khoa** (`cau-hoi/keypower-22.md`): C1 p1113 tên trang (đề xuất sửa tên theo tiêu đề, KHÔNG nạp tờ); C2 xác nhận p492 (đã sửa theo luật quét, chỉ khác gạch nối, khoá catalog không đổi).
**Ghi chú quy trình:** hai lần sửa tệp test / CLAUDE.md không bằng Edit (một lần python thay chuỗi trong `ocr-sheet-load.test.mjs`, một lần `git merge-file` + cp để gỡ xung đột `suppliers/CLAUDE.md`); kết quả đã kiểm (diff với main đúng phần #1712, test đạt).
Ảnh: nhánh tạm `tmp/keypower-crops-power-49332675218-1` (chờ xoá tay). Không gọi API OCR.

## Chi tiết
### Đổi tên model (mọi bản ghi đổi)
| n | trang | trước | sau | loại |
|---|---|---|---|---|
| 718 | p223 | KP-W375P | KP-W400P | bảng trang |
| 1817 | p223 | KP-W375P | KP-W400P | tờ (tiêu đề "Datasheet: …", dòng GENERATOR MODEL) |
| 10006 | p524 | KPX-C494P | KPX-C394P | bảng trang |
| 1822 | p524 | KPX-C494P | KPX-C394P | tờ |
| 395 | p497 | KP-H900P | KP-H913P | bảng trang |
| 1821 | p497 | KP-H900P | KP-H913P | tờ |
| 528 | p492 | KPH625P | KP-H625P | bảng trang |
Bẫy: KP-W375P là máy thật khác (p222 n759 / n1089, WP13D385E200, 300/375) — trước PR KP-W375P có 2 cấu hình lẫn; nay một.

### Tờ mới so với main
n1810–1831 (22, phần đã có ở #1712 trước), n1832 p178 KP-D70P, n1833 p840 KPX-D200P, n1834 p841 KPX-D228P. Mọi dòng bảng có trong tệp nguồn; mọi giá trị (trừ ô động cơ soát mắt) có trong phiếu OCR của tờ.

### Mã
- `web/catalog.js`: `KP_TEN_TRANG_SAI` (+ `pageTitle` trong lọc `rowExceptions`), xuất `C.KP_TEN_TRANG_SAI`.
- `suppliers/ocr-sheet-load.mjs`: `pageRow`; `newModel` (kiểm hai người trùng + ngày Khoa); `rescue` so cổng với model đã sửa / tờ (tổ máy mới bỏ so tiêu hao của máy trang); luật 0/O bỏ dấu cách; `^0\/O`.
- `suppliers/ocr-eye-keypower.json`: bỏ alias p223 / p524 / p497; +p178 (engine, model newModel), +p840 / p841 engine.
- Test: `keypower-22.test.mjs` (viết lại A–D), `ocr-sheet-load.test.mjs` (số đếm + ca âm).
