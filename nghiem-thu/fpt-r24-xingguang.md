# fpt-r24-xingguang — nghiệm thu (16/12/2026, KHOAMINIPC)
- Việc 1 FPT R24 + Unregulated: PR NHÁP https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1796 (nhánh `fpt-r24`, worktree
  `wt-fpt-r24`), đầu nhánh f2d535a69caa52999742d5955c3d138f09672fbd. CI xanh trên đúng SHA đó (suppliers, spec-diff, web, server,
  to-may-loc, khong-cat-chu; run 49689697676).
- Đã nạp: n1002 FPT R24 G-Drive Data Sheet (6 mã R24M…A01 / A02), n1003 FPT Unregulated line-up bản 10/2026 (19 model; khác bản cũ
  n2001 ở 4 dòng CURSOR 13 = C13ETNP01.345A00 / .401A00 / .435A00 / .500A00). n2001 giữ nguyên (hôm nay 0 fact).
- `rows` ghép chữ poppler -bbox theo tung độ (script ngoài repo), soát từng dòng với ảnh trang pdftoppm; không gõ tay số.
- Bộ đọc: 2 mục mới đẩy vào mảng `MAKER_LISTS["fpt-industrial"]`; n1003 `catalog: false` (đường chung lấy "R24", "CURSOR 13" làm mã).
- Không đọc: tỉ số nén / kích thước / khối lượng của R24 (tờ ghi theo "NA 20kVA" / "TC 30/40 kVA", không theo mã), tiêu hao "≤ 250".
- modelFacts (stdKeys, MỌI fact, toàn cn/): 232.861 → 232.979; MẤT 0; THÊM 118 = n1002 42 + n1003 76. Kiểm độc lập (script
  riêng): 118 / 118 số nằm trong dòng, dòng có trong tệp nguồn. C13ETNP01.* + NEF45SM3.A82 không có fact (chưa NCC nào ghi).
- Danh mục fpt-industrial 27 → 33 bản ghi (6 mã R24 n1002, chỉ tên).
- Bản chuẩn: 11.736 = 11.736 doc; 17 doc động cơ đổi; THÊM 60 mục power_kwm (50 / 60 Hz, prime / standby, src n1002 / n1003);
  MẤT 0; `makers` / `makerKeys` = fpt-industrial / engPower ở 17 doc; `suppliers` thêm fpt-industrial ở 6 doc R24.
  Xi lanh / dung tích / bore của tờ KHÔNG vào bản chuẩn (chỉ vào modelFacts).
- TOP 30 (do-gop gốc b56bf40e ↔ nhánh f2d535a6, CÙNG bidhist `doc-cache\bidhist.json` 15/12 23:40Z, 1.133 lượt, 0 lỗi):
  32 lượt đổi; 14 dòng vào, 21 dòng ra, 31 dòng đổi điểm (+24 ×19, +32 ×8, +40 ×4 = 8 × số khoá fact mới). Chi tiết: `.tsv`.
  - 13 dòng RA rời hẳn `all` (∅): dòng R24 A02 / R38 / NEF67TM7.A200 / NEF45TM2A.A96 của voltgent, mecca nay có dung tích /
    xi lanh của tờ hãng → luật loại đúng: "dung tích 3.8 L < 4.5 L", "2.4 L < 3.9 L", "6.7 L < 9.726 L", "4.5 L < 4.7 L",
    "4 xi lanh < 6", "4 xi lanh, HSMT ghi 2" (lý do in ở `fpt-r24-xingguang-bo.txt`, chạy lại candidates đúng các lượt đó).
  - Dòng VÀO thay chỗ trống / dòng FPT R24 A01 lên điểm (sr-genset, genmac, cgm) đẩy dòng bằng / thấp điểm ra (rcg 4M08G10D3/5,
    acepow 4DW9235DYFD10W, yongcai Y4100D, dingbo TAD731GE): điểm dòng ra KHÔNG đổi.
  - 3 cặp đổi gián tiếp chưa truy từng bước (điểm cả hai bên không đổi, dòng vào điểm THẤP hơn dòng ra): cgm 4TNV98CTIYE (192) ra ↔
    4TNV98TGECS (83) vào (IB2400146806#0, IB2500512614#1); tecnogen 1103D33G3 / green-power KDI1903TCR ra ↔ tecnogen 3029TFU70 /
    green-power R24MSNS0131A01 vào (IB2500472394#0). Nghi do luật chia chỗ (B, trần mỗi NCC) khi dòng FPT cùng NCC lên điểm.
- Việc 2 xingguang-jiangsu "(M)": KHÔNG PR. Ba dòng n101 XG66S3, n102 XG138S3-6, n130 XG140S3-6 có ô "PDF" là CHỮ TRƠN, không
  link, trên cả ba trang (8z100/26.html, 100z300/27.html, cummins/18.html); trang 18 chỉ có 22 link PDF cho dòng XG-xxGF (không dòng
  nào "(M)"). Tìm Firecrawl không ra tờ khác. Không có tờ → không biết nghĩa "(M)", không thêm ngoại lệ. Bản lưu ba trang:
  `genbid-work\datasheet-hang\to-may\xingguang\` (HTML, ngoài repo). Trang 26 còn ghi "4BTA3.9-G2（M)" cho XG85S3-6 (60 Hz).
- Câu hỏi: `cau-hoi/fpt-r24-xingguang.md` (C1–C4, không chặn).
- Lưu ý quy trình: một lần dùng printf ghi script tạm (kiểm định dạng JSON), không phải mã repo.
- Worktree tạm `wt-fpt-r24-base` đã xoá; `wt-fpt-r24` giữ tới khi PR xong.
-
-
-
-

## Chi tiết
- Nguồn: e0d9bdc9.pdf = FPT_R24_G-Drive_Datasheet.pdf?rev=37cec540…, af5fa2e3.pdf = FPT_Unregulated_Lineup_.pdf?rev=169fe987…
  (theo `datasheet-hang\tai-lai-bc\_index.tsv`), tải 15/12/2026. Tệp nguồn `sources/fpt-industrial/1002.md`, `1003.md` (chữ hai
  trang + mục "Bảng lưu" như 1001.md; verify đòi dòng tiêu đề cột có trong tệp).
- Bộ đọc R24: dòng 19 ô (12 số + "88%" + "≤ | g/kWh" ×3), dòng trên và dưới đều là MỘT ô mã `R24M???nn.nnAnn` → số cho cả hai
  mã; ô 0 / 3 / 6 / 9 = stand-by 50, prime 50, stand-by 60, prime 60 (kWm net). R24MAFS01.23A01 / .23A02: stand-by = prime = 22 kWm
  (50 Hz) / 23 (60 Hz) như tờ in. Thông số nền: "Displacement [L] 2.4", "4 in line" (từ "4 in line / 2 per cyl."), "87 x 103".
- Bộ đọc Unregulated: 18 ô; cyl = ô 3 trước "/", disp = ô 2 ("12.9"); ô 5 / 8 / 11 / 14 chỉ đọc khi ô và ô +2 là số ("-" bỏ).
- Đo: `mf-fpt.mjs` (modelFacts stdKeys mọi NCC), `spec-standard.mjs --out` hai cây + so từng mục, `do-gop.mjs` hai cây tuần tự
  (gốc 393 phút; nhánh bị dừng giữa chừng một lần — exit 127, máy 100 % CPU do phiên khác — chạy tiếp từ tệp phần, 190 lượt lấy lại).
