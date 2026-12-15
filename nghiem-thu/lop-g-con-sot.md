# lop-g-con-sot — lớp ổn tần ISO 8528-5 của ĐỘNG CƠ, các dòng hãng còn sót sau #1778 (phiên con, 15/12/2026 UTC)

**Kết luận:** xong. PR nháp **#1790** (`feat/lop-g-con-sot`, đầu nhánh `9f1011d9`, base `main` e3de0764 — đã có #1778 a15add3c). CI xanh hết trên 9f1011d9 (suppliers, web, server, spec-diff, khong-cat-chu), gộp sạch. Không merge.
Điều phối duyệt 16/12 (cau-hoi `lop-g-dong-co` C4, `soat-1778` C1). Không đụng máy tàu (#1779 / #1780) hay luật động cơ.

**Đã đọc thêm (15 model động cơ, mỗi model 1 fact `govClass`):**
1. Perkins tờ một mã của perkins-sheets (`govRows`): 2506C-E15TAG1 n1014 G3, 2506C-E15TAG3 n1015 G3, 2506C-E15TAG4 n1088 G3 (TAG2 n1087 cùng câu, đã có G3 từ n1040 → trùng dòng, không thêm fact). 7 tờ khác có câu ở bảng cũ cùng mã (n1045 / 1049 / 1052 / 1055 / 1056 / 1062 / 1069) → không lặp. Tờ nhiều mã có câu: 0 / 87.
2. Perkins 4006 "| l Digital governing to ISO 8528-5 | Class G2 with" (dòng sau "| isochronous | capability", chữ tờ tách ô giả ở cột đơn mục "Fuel system"): 4006-23TAG2A n1093 (n1094 cùng dòng), 4006-23TAG3A n1095 (n1096), 4006-23TAG4 n1097 — G2. Dạng thứ tư của `GOV_CLASS_RE`, khớp ĐÚNG nguyên dòng.
3. Baudouin n2001 brochure "Engines for Genset", hàng "Governing Class" (dưới "Fuel system", cạnh "Governor method") theo thứ tự cột của hàng "Engine model" đứng trước: 9 model danh mục do Baudouin làm, tất cả G3 (12M33G1650/5, 16M33G1900/5, 16M33G2000/5, 16M33G2250/5, 20M33G2500/5, 12M55G2750/5, 16M55G3300/5, 16M55G3750/5, 16M55G4000/5). Đọc ra 19 cột (9 trang 1 + 10 trang 2); 8 mã trang 1 chưa có trong danh mục, 12M26D968E200 / 12M33D1210E200 là mã Weichai → không fact. Chốt: số ô = số model VÀ mọi ô cùng lớp (chữ -layout dồn mã trang 2, vị trí ký tự lệch cột 2 / 10 chỗ; mọi ô G3 nên cột không đổi kết quả). Hàng này KHÔNG ghi chữ "ISO 8528-5" — xem C2.

**Số liệu chính (tự chạy, script riêng; trước = main e3de0764, sau = 9f1011d9):**
- `modelFacts` (mặc định + `stdKeys`, 448.915 → 448.945 dòng): **+15 fact `govClass` mỗi chế độ, 0 đổi, 0 mất**.
- Bản chuẩn `spec-standard --out` (11.521 doc cả hai): **đúng 15 doc động cơ đổi**, chỉ ADD `fields.governing_class` (9 trường con) + `makerKeys` thêm `govClass` (xếp lại vị trí) + `hash`; 0 thay đổi khác. Tự đối chiếu 15 / 15: dòng `src` nguyên văn trong `sources/<ncc>/<n>.md`, lớp trong chữ = giá trị, model đúng tờ / đúng cột.
- `spec-diff`: 86.045 bản ghi, 0 đổi / mất / thêm; đảo vai 0; chuẩn hoá 0 (tự chạy và CI cùng kết quả).
- `verify.mjs` 0 lỗi; `quality --check`: không chỉ số nào xấu đi; `node --test suppliers/*.test.mjs` 3.727 test, 0 hỏng (tự chạy; CI suppliers run 49615788216 xanh).
- Top 30 `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs` (cloud, cùng bidhist 1.630 doc tải 17:59 UTC, 990 gói, 1.129 lượt, 0 lỗi): **main e3de0764 ↔ 9f1011d9 giống từng byte** (sha256 0104ad03…). Khoá `govClass` không vào điểm (GOV_CLASS_KEY); chỉ ghi chú ổn tần (`info`, do-gop không ghi) đổi ở dòng có 15 động cơ này.
- Quét lại MỌI dòng "8528" / "class G" / "Governing Class" trong `sources` + `cn` của 60 NCC `engine_maker`: 169 dòng riêng biệt — 9 đọc (7 câu `govClassOf`, 2 hàng bảng ngang Baudouin), 160 không đọc (lý do từng dòng trong `.tsv`).

**Câu hỏi** (`cau-hoi/lop-g-con-sot.md`, không chặn): C1 ba dạng chưa đọc (câu tiếp thị 2806J / 2806F, Baudouin n103 trang tổ máy, Volvo Penta "G3 governing class" tách dòng) — đề xuất không đọc. C2 Baudouin n2001 không ghi "ISO 8528-5" — đề xuất giữ (đã đọc).
Danh sách: `nghiem-thu/lop-g-con-sot.tsv` (loai = quet-cau 169 / fact-them 30 / ban-chuan 15).

## Chi tiết

### Mã
- `suppliers/perkins-sheets.mjs`: `govRows(full)` = đoạn `C.govClassOf(...).quote` của chữ tờ (pdfText, bỏ ký tự điều khiển \x07 và dấu đầu dòng "l\t"), mỗi đoạn một lần. Vòng chính: tờ `tables.size !== 1` có câu → in "!" (không gán); tờ một mã → câu nối SAU các dòng viết lại, trừ khi bảng cũ (không phải "— Perkins") cùng n + cùng mã đã có câu (`oldGov`, khoá theo câu: specKey đọc "Governing to …" là `gov`, dễ trùng "Governor type"). Câu KHÔNG vào mục "Theo từng mã" (đó là dòng viết lại).
- PDF không vào git nên không chạy lại script: dữ liệu thêm bằng script tạm gọi đúng `govRows` trên "Chữ đầy đủ của tờ" của `sources/perkins/<n>.md` (bản pdfText script đã ghi), cùng luật một mã / `oldGov`; kết quả cn = datasheets, 9 bảng × 1 dòng, chỉ thêm cuối mảng.
- `perkins-sheets.test`: test "mọi dòng có trong mục 'Theo từng mã'" nới ĐÚNG cho dòng câu: dòng phải là đoạn `govRows` của chữ tờ (bỏ mục "Theo từng mã") và `govClassOf` nhận. Test mới: đúng 9 bảng, đúng lớp, chỉ tờ một mã, n1045 không lặp, `govRows` bỏ câu tiếp thị.
- `web/catalog.js`: `GOV_CLASS_RE` thêm `/^\| l Digital governing to ISO 8528-5 \| Class (G[1-4]) with$/` (dòng cắt kiểu "| Governing to ISO 8528-5 class G2 with isochronous | capability" vẫn không, test #1778 giữ nguyên). `MAKER_LISTS.baudouin` mục thứ hai (head = hàng "Engine model" + mã \dM\d\d[DG]…, `catalog: false`; ghi chú unread 7 → 8 "tờ hãng đọc bằng MAKER_LISTS", bản ghi 0 → 0).
- Dữ liệu Baudouin: thêm vào bảng n2001 (bảng 99 của cn/baudouin.json) 3 dòng nguyên văn (nguồn dòng 112, 144, 188) thay vì bảng trang 2 mới: thêm bảng làm lệch số `table` của mọi bảng sau (đã ghi bẫy vào suppliers/CLAUDE.md).
- Test: `suppliers/lop-g-con-sot.test.mjs` (3 test), sửa đếm ở `lop-g-dong-co.test.mjs` (19 → 28 bảng cn, 15 → 24 datasheets, danh sách G3, 9 bảng "— Perkins").

### Quét "8528" / "class G" (60 NCC engine_maker, sources + cn)
- Đọc (9 dòng riêng biệt): Perkins "Governing to ISO 8528-5 class G2/G3 with isochronous capability" (4 biến thể dấu đầu dòng), "Electronic governing (conforms to Class G3 ISO 8528-5)" n115 / 116, "| l Digital governing … | Class G2 with" n1093–1097; Baudouin n1021 câu "Governor steady state speed stability … (ISO 8528-5 Class G3)2"; Baudouin n2001 hai hàng "Governing Class".
- Không đọc: 75 dòng công suất / điều kiện ISO 8528-1; 59 dòng nhắc ISO 8528 không có lớp G (Volvo Penta "speed governing in accordance with ISO 8528-5" mà lớp ở dòng khác, Deutz "According to ISO 8528-5.", HD Hyundai, Cummins AEB…); 9 hai lớp / dải lớp (Perkins 5000 Series "G2 and G3", MWM "G1, G2 & G3" 5 ngôn ngữ); 7 Volvo Penta cắt đôi "accordance with ISO 8528-5 G3." (C1 lop-g-dong-co đã đáp: không); 3 HD Hyundai "G3 Class(ISO 8528-5)" (đã đáp: không); 2 năng lực nhận tải (404J n106 / 1115); 2 câu tiếp thị 2806J n1021 / 2806F n1091; 2 Volvo Penta "G3 governing class" (n1001–1006); 1 Baudouin n103. Ba nhóm cuối: C1.

### Phép nào từ đâu
- Tự chạy: fact trước ↔ sau, bản chuẩn trước ↔ sau + đối chiếu nguồn, spec-diff, verify, quality --check, test toàn bộ suppliers, quét câu, top 30 hai bản.
- CI (9f1011d9): suppliers 49615788216, web / khong-cat-chu 49615788191, spec-diff 49615788193, server 49615788353 — xanh.
