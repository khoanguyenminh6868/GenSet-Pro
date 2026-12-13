# PDF đợt 1a — aosif, landtop-fuzhou (+ bàn giao fdk-energy, wintpower, westinpower, longkai-power) (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- Việc: đọc tờ PDF một tổ máy (có lớp chữ) của 6 NCC theo thứ tự; xong 2 / 6 rồi BÀN GIAO (bộ nhớ phiên gần 45 %).
- Tải + tách chữ cả 6 NCC trên Actions: nhánh `pdf-dot-1/tai-1a` (run 49036074886, 4 máy, 2 s / tệp, robots.txt; 0 lần 401/403/429/CAPTCHA).
  aosif 391/391 · landtop 149/490 (341 × 404) · fdk 393/394 (1 × 404) · wintpower 273/274 (1 không phải PDF) · westinpower 167/167 · longkai 211/212 (1 × 404).
- **aosif: 0 tờ nạp, KHÔNG mở PR.** 117 tờ là ảnh (< 200 ký tự, cần OCR — đợt 3); 273 tờ chữ KHÔNG in tên tổ máy (chỉ "General Performance Data" + công suất + động cơ; tên ở ảnh), không gắn theo động cơ + công suất được (công suất tờ ≠ web, vd 4B3.9-G11 tờ 20 kVA/16 kW ↔ web AC24 20/17); 1 tờ in "Model AC2200" nhưng động cơ KTA50-G16B ↔ web QSK50-G16B* → chờ luật "cấu hình riêng". 134 bảng tờ aosif cũ (bản ghi động cơ không tổ máy) giữ nguyên.
- **landtop-fuzhou: PR nháp #1581** `pdf-dot-1a/landtop` 12e5154822a4a7169587452a19c9e599bc38d846 (gộp main 3fa6e855, #1544 + #1546 + #1552 đã vào main), KHÔNG merge.
  - Nạp 78 tờ. Kiểm bằng mã riêng: 2.758 giá trị / 145 bản ghi, mọi giá trị là ô ngay sau đúng ô nhãn trong chữ tờ → 0 sai.
  - spec-diff 0 đổi / 0 mất / 145 thêm; đảo vai 0; chuẩn hoá 0. tab-to-may-so 0 lệch. verify 0 lỗi. quality --check qua. Test suppliers 2.929 đạt (+2 bỏ qua; 1 lỗi do tôi xoá nhầm tệp nguồn khi thử, đã khôi phục, chạy lại đạt) · web/test 322 đạt.
  - Độ phủ (bản chuẩn, doc tổ máy landtop): 6 → 14 trường; model 679 → 679 (không tách doc); tần số / điện áp / pha / PF 0 → 78, dòng điện 77, khối lượng 78, môi trường 78, BĐK 60, mã động cơ 647 → 656. Giá trị NCC khác mất / đổi: 0.
  - Top 30 (do-gop, gốc = đầu #1552, cùng bidhist 988 gói / 1.126 lượt): 115 lượt đổi; 7 dòng landtop, 209 dòng động cơ có tờ landtop, 83 bị đẩy khỏi hạng 30, 41 lấp chỗ, 10 dòng điểm không đổi (đổi do trần chọn NCC / động cơ), 710 chỉ đổi chỗ → 0 dòng đổi điểm không nguyên nhân.
  - Bỏ theo kiểm chéo (số trái luật của chính tờ): 3. Khác web (chỉ liệt kê): LTP22R công suất.
  - Chờ luật Khoa đã chốt (do phiên "PDF đợt 1: bổ sung theo câu 8" làm, CHƯA vào main — không tự viết bản thứ hai): 43 tờ động cơ khác web (cấu hình riêng), 11 tờ model chưa có web.
- Hạ tầng chung sửa trong #1581 (nhỏ): `webFit` so mã in ở chữ dòng web khi ô động cơ web không đọc thành mã; `sheetRecords` không bỏ dung tích có `unitCell`; script tải đặt tên chữ trùng tên tệp `<tên>__<sha1 URL 8 hex>`.
- Bảng chi tiết: `nghiem-thu/pdf-dot-1a.tsv` (ncc, loai, n, to_may, chi_tiet, nguon) — 545 dòng (aosif 391, landtop 154).
- Câu cần Khoa quyết:
  1. aosif 273 tờ không in tên tổ máy: gắn theo trang sản phẩm (link PDF cạnh model, phải tải HTML trên Actions) hay bỏ? Đề xuất: thử tải 25 trang sản phẩm trên Actions xem link có theo từng dòng model không, rồi mới quyết.
  2. landtop kích thước ghi ba ô Length / Width / Height: ghép "L×W×H mm" không? Đề xuất: chưa (không phải ô nguyên văn).
- Việc còn lại (bàn giao, phần 3): fdk-energy → wintpower → westinpower → longkai-power; chữ đã tách sẵn ở `pdf-dot-1/tai-1a`.

## 1. Cách làm (dùng lại cho 4 NCC còn lại)
- Chữ: `git fetch origin pdf-dot-1/tai-1a`; `pdf-dot-1/text/<id>/_index.tsv` (url, HTTP, byte, sha256, trang, ký tự, TÊN TỆP CHỮ). Tên tệp trùng giữa các link (westinpower `TP1100(127 220V)/TP1100LS.pdf` ↔ `TP1100(220 380V)/TP1100LS.pdf`; landtop `/spa/`, `/fra/`; longkai cùng tệp ở 3 CDN; fdk 2021 ↔ 2026) có đuôi `__<8 hex>`. `sheetText` tìm chữ theo TÊN TỆP của URL → dựng thư mục cache riêng: chép `<cột 7>.txt` thành `<tên tệp URL>.txt`, chỉ dòng HTTP 200, hai tờ 200 cùng tên thì tách lượt riêng.
- Chạy: `node suppliers/sheet-datasheets.mjs <id> --urls <urls.tsv> --text-cache <cache> --accessed 2026-12-12 --log <log.json>` → chèn bảng tờ vào `cn/<id>.json` (bảng `{n,title,header,rows}` + nguồn `{n,url,accessedAt,tier:"A",quote:[rows[0]],file}`); `datasheets/<id>.json` và `sources/<id>/<n>.md` do script ghi.
- BẪY khi chạy thử lại: đừng `rm -rf suppliers/sources/<id>` (có tệp nguồn trang web n < 1001 trong git); dùng `git checkout -- suppliers/sources/<id>` + `git clean -fd`.
- BẪY `keepOld` (fdk / westinpower / longkai đã có bảng tờ cũ 199 / 148 / 162 tờ, có bản ghi tổ máy): mọi URL đưa vào `--urls` thì bảng cũ của URL đó BỊ THAY dù tờ mới không nạp → chạy hai lượt: lượt 1 lấy danh sách tờ nạp được, lượt 2 `--urls` = tờ nạp được (+ URL chưa có bảng cũ); spec-diff phải 0 mất (voltgent #1546 từng mất 50 bảng "[EN]").
- Đo: spec-diff `git:origin/pdf-dot-1/kaihua .`; `spec-standard --out` cả gốc và nhánh rồi so doc (model không tách, NCC khác 0 mất); top 30 `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <code>/suppliers/cn <out> --save-bidhist / --bidhist` (thiếu biến này ra 401). bidhist ngoài repo.
- BẪY shell: `cd X && (a) & (b) & wait` chỉ đổi thư mục cho (a) — (b) chạy ở checkout chính.

## 2. landtop-fuzhou (#1581)
- Mẫu một: "Web: www.landtop.cn …" / "| LTP-154R | Generator" / "Specification". Trang 2 hai cột Engine / Alternator đan dòng: chỉ đọc nhãn có một lần. Đơn vị ở nhãn → `unitCell`. Khối lượng ở dòng "Open type" / "Silent type" (kiểm tiêu đề Length / Width / Height / Weight). Không đọc: kích thước (ba ô), tiêu hao g/kWh, bồn "About 8 hours", ô nạp khí bị cắt.
- 15 tờ không đúng mẫu: 11 tờ đầu phát rời (LTP184 …, "TECHNICAL DATA SHEET" nhiều model), 4 tờ khác.
- 43 "cấu hình riêng": KOFO / Yuchai mã mới ↔ Ricardo / mã cũ trên web (vd LTP165R 6RT80-132D ↔ R6105IZLD), mã kèm xuất xứ "(UK)" / "(India)" hay ghi chú "(QC58/67E)", LTP14P / LTP22P bản 403D / 404D (web ghi 403A / 404A "无锡").

## 3. Bàn giao 4 NCC còn lại (chưa làm, chữ đã có)
- **fdk-energy** (393 tờ, nhánh mã `pdf-dot-1a/fdk` đã tạo từ #1552, CHƯA sửa gì): mẫu "GuangDong FuDianKang Power …" / "DATA SHEET" / "DIESEL GENERATOR 800KW" / "MODEL#FDK-CC1000/H1" + "| Genset Model | FDK-CC1000/H1" (231 + 47 tờ) và mẫu chữ hoa "GUANGDONG FUDIANKANG DIESEL GENSET" (≈ 110 tờ). Hai cột đan dòng ("| CHINA CCEC | Displacement | 37.8L"). Web ghi "CD23/H1 CONTACT" (tên tổ máy kèm "CONTACT", không có "FDK-"): kiểm `gensetKeyOf` trước. NAMING: tên tệp "CC1000-H1-KTA38-G2A-1.pdf" (không có "FDK-"). 199 bảng tờ cũ "Datasheet: Download" đã có bản ghi tổ máy → bẫy `keepOld` ở trên.
- **wintpower** (273 tờ): nhiều mẫu — "WT-C… Technical Data sheet" (24), "| WT-SC… | …KVA" (24), "WT-YD…" (17), "WT-R…" (21), "WT-I…", "WT…E - Technical Data Sheet"; còn tờ hãng Perkins và hướng dẫn DKG (bỏ). xpdf báo "Unknown character collection 'Adobe-GB1'": chữ Hán của vài tờ có thể mất. 15 bảng tờ cũ (không có bản ghi).
- **westinpower** (167 tờ): một mẫu "Excellent Power Solution" / "| TX…T | …Hz POWERED BY MTU SERIES" / "TECHNI…"; tên tệp trùng theo điện áp (12 cặp) → tách lượt. 148 bảng tờ cũ có bản ghi → bẫy `keepOld`.
- **longkai-power** (211 tờ): "| POWER YOUR FUTURE | <mã động cơ>" / "| <hãng> Generator | Prime Power: …"; cùng tệp ở 3 CDN (46 tên trùng, nội dung có lẽ giống — so sha256 ở `_index.tsv`). 162 bảng tờ cũ có bản ghi → bẫy `keepOld`.
- Ba luật Khoa chốt 13/12 (nạp model chưa có web; khác động cơ → cấu hình riêng; "基本功率" trống) và đọc thêm brand / made_in / genset_type / load_step / ISO 8528: CHỜ phiên "PDF đợt 1: bổ sung theo câu 8" vào main; tới đó chỉ ghi danh sách tờ chờ (loại `cho-*` trong tsv).
