# sdec-nap-not: nạp nốt dòng sdec.vn đúng mã SDEC (PR A, 17/12/2026)
- KẾT LUẬN: XONG, PR #1838 nháp (`sdec-nap-not`, đầu nhánh `f6b6fbffc42809f80d17425247ecb7f9e8c97568`, từ main `8a2db8e3`). Không merge.
- Việc (Khoa duyệt 17/12/2026, cau-hoi/soat-1830-1832 C2): ba bảng sdec.vn n1001–1003 nay = MỌI dòng 13 ô của tệp nguồn, theo thứ tự tệp, có mã ô động cơ là khoá danh mục hãng SDEC (`isEngineMakerOf`), trừ dòng "3000": n1001 6 → 34, n1002 4 → 25, n1003 4 → 10 dòng. +55 dòng (n1001 28, n1002 21, n1003 6), mỗi dòng là đoạn nguyên văn tệp nguồn (test so từng dòng).
- Không nạp (7 dòng): 3000 rpm 3Z1.1-G41, 3ZT1.1-G41; mã chưa có trong danh mục SC4H80D2, 4HTAA4.5-G31, 4HTAA4.5-G32, 6HTAA7.2-G31, 6HTAA7.2-G32. Không gán theo dải ("4Z3.2 (G41-G42)" ở bảng đầu trang). Không đổi mã đọc (`MAKER_LISTS.sdec` giữ nguyên).
- verify 0 lỗi. Test: CI test-suppliers xanh trên ĐÚNG SHA đầu nhánh (3.883 test, 0 hỏng, 2 bỏ qua; spec-norm 293 / 293; `quality --check` "không chỉ số nào xấu đi"; run 49949540502). Test mới `sdec-nap-not.test.mjs` 3 ca; `codex-nap-1612-sdec.test.mjs` sửa 1 ca (4Z3.2-G21 nay có số của CHÍNH dòng ghi mã đó).
- spec-diff mọi NCC (main ↔ nhánh, tự chạy): 88.492 → 88.492 bản ghi, 0 đổi / mất / thêm, đảo vai 0 → 0, chưa đọc được không đổi (bảng `catalog: false`).
- modelFacts toàn danh mục (tự chạy): mất 0, thêm 190 fact (95 engPrime + 95 engStandby) ở 54 động cơ SDEC (55 dòng; 4ZTAA4.1-G21 có ở cả trang Z lẫn H, cùng bốn số). Script riêng so từng fact với ô 5–8 của chính dòng nguồn (tách "|" tự viết): 190 / 190 khớp, 0 thiếu, 0 thừa, 0 NCC khác.
- Bản chuẩn (`spec-standard --out`, 11.774 doc, tự chạy): 0 doc mất / thêm; 68 doc đổi = 54 động cơ mới có `power_kwm` của sdec (+180 mục, 10 fact trùng số gộp vào mục có sẵn) + 14 động cơ #1830 chỉ đổi số dòng `src.row` (bảng dài ra, giá trị y nguyên); 0 giá trị mất.
- Top 30 (tự chạy `do-gop.mjs`, CÙNG bidhist 01:03:52Z + kho chữ HSMT 01:04:42Z, 990 gói, 439 NCC, 1.129 lượt, 0 lượt lỗi, kiểu bot): 968 lượt giống hệt, **0 lượt đổi top 30** (cả dòng lẫn điểm), 161 lượt chỉ `all` đổi, 0 lượt đổi dropped.
- Giải thích HẾT dòng đổi: 297 dòng (so theo đa tập khoá + điểm), 100 % là 2 động cơ: 4Z2.9-G410 208 dòng +8, SC9D280D2 89 dòng +16. Đúng dự đoán trước khi đo: điểm thông số `8 × min(số khoá fact, 8)` — 4Z2.9-G410 7 → 9 khoá (+8), SC9D280D2 5 → 7 (+16); 52 động cơ còn lại đã ≥ 8 khoá trước khi nạp nên 0 đổi. 16 dòng điểm mới ≥ điểm thấp nhất top 30 của lượt nhưng vẫn ngoài top (cả trước lẫn sau, trần dòng mỗi động cơ / NCC / hãng): top 30 y nguyên từng dòng, từng điểm.
- C3 (vì sao 14 mã #1830 không đổi Gợi ý ở lượt nào): `candidates` chỉ dùng công suất động cơ qua điểm thông số trên (khoá khác nhau, chặn ở 8); 14 động cơ đó trước #1830 đã có 8–13 khoá fact từ dòng NCC (bảng ở phần chi tiết) nên +engPrime / engStandby không đổi điểm. Công suất động cơ KHÔNG là luật loại ở `candidates`; chỉ `check` / `comboChecks` (cân công suất kWm × hiệu suất ↔ kWe, `kwmOf`, sau agent) đọc — do-gop không đo bước đó.
- Câu cần Khoa: không có (cau-hoi/sdec-nap-not.md).
- Danh sách: `sdec-nap-not.tsv` (A: 76 dòng 13 ô của ba trang + quyết định + số khoá fact trước → sau + đổi điểm; B: 190 fact; C: 297 dòng top / all).

## Chi tiết (30 dòng đầu ở trên là tóm tắt cố định)
### Cách làm, phép kiểm
- Quét: script tự viết đọc tệp nguồn `sources/sdec/1001–1003.md`, lấy mọi dòng `cellsOf` 13 ô, tra `keyOf(ô 4)` trong `C.build(mọi cn/)` và `isEngineMakerOf(e, sdec)`; 76 dòng: 14 đã có, 55 nạp, 2 dòng 3000, 5 mã chưa có. Ghi bảng bằng JSON.parse / stringify (định dạng tệp giữ: thụt 2 / 1 cách), chỉ `rows` của ba bảng đổi, `cn/` và `datasheets/` cùng nội dung.
- Bảo vệ của `MAKER_LISTS.sdec` (một cặp standby < prime trong bảng → bỏ cả bảng): 55 dòng mới không vi phạm (190 fact đọc ra đủ là bằng chứng).
- Dòng đặc biệt đã soát mắt: 4Z2.9-G420 ghi kVA 60 Hz "25 | 38" (ô tổ máy, không đọc) — số động cơ 22 / 24 / 26 / 29 đọc như ghi; 3Z1.1-G42 / 3ZT1.1-G42 không ghi "3000" nên nạp (10 / 11 / 12 / 13.2, 12.8 / 14.1 / 15.5 / 17); dòng chỉ 50 Hz (SC4H95D2 … SC9D340D2, "/" ở 60 Hz) chỉ ra fact 1500 rpm.
- Lấy từ CI: test + quality (run 49949540502, SHA f6b6fbff). Tự chạy: verify, spec-diff, modelFacts, bản chuẩn, top 30. Không có số của tác giả khác.
- Bẫy đo: lượt do-gop gốc đầu tiên bị OOM-kill khi chạy cùng spec-standard; chạy lại thì do-gop bỏ tệp phần vì băm bidhist tải trong bộ nhớ khác tệp đã lưu → chạy lại từ đầu bằng `--bidhist` / `--hsmt` như hai nhánh. Kết quả cuối: ba lượt cùng tệp bidhist / kho chữ. Lượt nhánh A ghi `commit` d4af2fc5 (trước khi sửa chữ commit; cây y hệt f6b6fbff).

### C3: số khoá fact của 14 động cơ #1830 (bỏ sdec.vn → có)
| động cơ | khoá | đổi điểm |
|---|---|--:|
| 4HT4.3-G22 | 9 → 11 | 0 |
| 4HTAA4.3-G21 | 11 → 13 | 0 |
| 4Z2.3-G12 / 4Z2.7-G12 / 4Z3.0-G12 | 13 → 14 (đã có engPrime từ NCC) | 0 |
| 4Z2.9-G430 | 8 → 10 | 0 |
| 4Z3.2-G11 | 12 → 14 | 0 |
| 4ZT3.5-G21 | 13 → 14 (đã có engPrime) | 0 |
| 6DTAA8.9-G21 / G23 / G33 | 11 → 13 | 0 |
| 6DTAA8.9-G31 | 9 → 11 | 0 |
| 6HTAA6.5-G22 | 11 → 13 | 0 |
| 6HTAA6.5-G31 | 9 → 11 | 0 |

### Việc tôi KHÔNG làm
- Không so với trang sống sdec.vn (cloud bị chặn như soát #1830); nguồn là tệp đã có trên main.
- Không nạp dòng mã chưa có trong danh mục (brief: chỉ mã đúng khoá danh mục). NCC chào các mã đó sau này thì nạp thêm dòng (ghi ở suppliers/CLAUDE.md).
