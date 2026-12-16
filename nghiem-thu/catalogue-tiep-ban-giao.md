# catalogue-tiep — bàn giao việc tiếp (Khoa 16/12/2026 đáp C1–C7 "theo đề xuất"; điều phối giao C3 / C4 / C5)
Phiên catalogue-tiep dừng trước khi làm vì context ≥ 45 %. Ba việc, mỗi việc một PR nháp base main (chồng #1793 / #1795 nếu cần), không merge.

## Trạng thái PR (16/12 00:10 UTC, CI xanh cả ba, mergeable clean)
- #1793 saonon `catalogue-tiep/saonon` c2b31676 (base main). #1794 tide trang 1–2 `catalogue-tiep/tide-trang-1-2` 9ec978e4 (base main). #1795 senci `catalogue-tiep/senci` 47f8ca44 (base #1793).
- Mỗi lần base đổi: chỉ xung đột dòng `suppliers/CLAUDE.md` (giữ cả hai dòng).

## (1) C3 — tên tổ máy "S…CC" (saonon)
- Hiện tượng: dòng "| S250CC | 250 | 200 | 225 | 180 | NT855-GA | UCDI274J | …" (header `snHeader` của catalog-text.mjs) → `fromSupplier` ra bản ghi `genset: null` ("250CC" bị coi là dung tích). "S275CC6", "SC250CCF" đọc được. Thử nhanh: scratch `try.mjs` (đã chép `nghiem-thu/catalogue-tiep-script/try.mjs`: `node try.mjs '<JSON [header, row…]>' "<title>"`).
- Việc: tìm chỗ `web/catalog.js` đọc ô model tổ máy loại "…\d+cc" (gần các luật `disp` / dải cc); sửa hẹp (chỉ khi ô là cột model đầu dòng, có chữ trước số?) — so trước ↔ sau MỌI bản ghi (spec-diff `git:origin/main .`, theo nội dung), `quality --check`, top 30. Sau đó bỏ `SN_CC` trong `CATALOG_TEXT.saonon` (catalog-text.mjs) và chạy lại `node suppliers/catalog-text.mjs saonon --text <pdf-dot-3/text/saonon> --accessed 2026-12-16` → +23 dòng n5003 (CCEC 50 Hz). Cập nhật `catalogue-saonon.test.mjs` (số dòng [36, 57, 22, …] → n5003 45; test "S250CC" bỏ).

## (2) C4 — catalogue 2023 saonon (bản Nga)
- Tệp `20231220145229031` (nhánh `pdf-dot-3/tai`, `pdf-dot-3/text/saonon/20231220145229031.txt`, 74,5 k ký tự, 70 dòng "| S…"). Bảng hiện có: n2001–2078 (78 bảng một dòng, chữ `-layout`, cùng URL, chỉ đọc được kVA standby; tiêu đề kiểu "SC S30HC (50Hz 3Ph 400V Pf0.8)").
- Làm như #1785 genmac: mục `CATALOG_TEXT.saonon` thêm tệp này (tiêu đề cột tiếng Nga; dấu nhận nguyên văn), đọc `-table`; xoá bảng n2001–2078 CHỈ khi bản mới chứa trọn (cùng tổ máy + động cơ + tần số, mọi số cũ giống), `productLines[].src` / câu trích trỏ n mới. Rồi xét trùng với tờ 2019 n5001–5008 theo SỐ (27 tổ máy trùng động cơ + kVA standby: danh sách sinh bằng `snrec.mjs`). Nhớ C2: các bản in khác số → không chọn.

## (3) C5 — senci trang hai bảng 50 | 60 Hz
- PDF https://www.senci.com/uploads/202504287584.pdf (23 trang). Chữ: `pdf-dot-3/text/senci/202504287584.txt` dòng 126 ("| DCEC | 50Hz" + "| DCEC | 60Hz", trang 03–04), 287 (YUCHAI), 525 (SDEC). Dòng 22 ô = hai nửa 11 ô; nửa trái các dòng cuối kèm chú thích "1800RPM, frequency 60Hz" (dòng 193) → nghi trái = 60 Hz nhưng chưa chắc.
- Việc: workflow Actions tải PDF trên runner, render các trang đó (pdftoppm), in ảnh soát (base64 ra log như pdf-dot-3b, hoặc nhánh tạm `tmp/…`, không commit ảnh vào nhánh mã), xác định nửa nào tần số nào TỪ CHÍNH TRANG; chỉ khi chắc mới thêm mục `twin` (hoặc mục riêng mỗi nửa) vào `CATALOG_TEXT.senci`. Vẫn giữ `drop` xi lanh / `above` / `kwOnly`.

## Bẫy đã gặp
- do-gop: tối đa 2 lượt song song; RSS lên ~4,8 GB / lượt ở cuối; ~50 phút / lượt; `--bidhist` tệp tải một lần.
- Test toàn cục đổi theo dữ liệu mới: `to-dau-phat-so-pha` (đếm fact theo đầu phát NCC chào), `tach-mu-muon-so` (phiếu số đông của khoá động cơ) — chạy hai test này mỗi khi thêm catalogue.
- Script soát của phiên: `nghiem-thu/catalogue-tiep-script/` (snrec / screc / tdrec: so trước ↔ sau + soát mọi dòng với chữ PDF).
