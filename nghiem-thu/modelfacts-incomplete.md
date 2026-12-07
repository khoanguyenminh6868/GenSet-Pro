# modelFacts / Gợi ý bỏ NCC incomplete (đề xuất A soát #1323), 07/12/2026

**KẾT LUẬN: XONG, PR NHÁP #1330** (nhánh `modelfacts-incomplete`, mã e9b7c9e9, đầu acb685b1 = e9b7c9e9 + gộp main 9210f6b1, không xung đột). Không merge.
- Luật Khoa duyệt 07/12/2026: NCC `status: "incomplete"` = bot KHÔNG dùng. Sửa: hàm `usableSuppliers` (bỏ đúng `"incomplete"` chữ thường như
  `catalog.js addSupplier` / `std-engine.mjs`, giữ danh tính bản ghi) lọc ở đầu vào `modelFacts`, `candidates`, `catalogMd`, `check`,
  `makerAltsOf`, `keepFound`; `prep` dùng `use = usableSuppliers(all)` cho mọi chỗ dựng dữ liệu Gợi ý. NCC verified / partial / không ghi: y cũ.
- **Ca 7 / 8 có test** (`suppliers/modelfacts-incomplete.test.mjs`, 4 ca): X = engine_maker có tờ "Datasheet: QSK19-G4" số xi lanh 6, bản chuẩn
  (dựng từ git) còn số 6 + `ids` của X, HSMT "≥ 12 xi lanh". X đầy đủ: 3 dòng bị loại `cyl` (đường cũ lẫn bản chuẩn), y như trước. X incomplete:
  0 fact của X, giữ cả 3 dòng ở cả hai đường, kết quả = như không có X (kể cả truyền `facts` dựng sẵn như `prep`). Test chạy trên main: 2 ca đỏ.
- **ĐO TOP 30** (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, chung bidhist tải 07/12 13:05:16Z, 877 gói, 996 lượt, 436 NCC, cùng `cn`):
  gốc 04758fe9 ↔ nhánh e9b7c9e9. **Cờ `GENBID_STD_ENGINE=0`: 0 lượt đổi. Cờ `=1`: 0 lượt đổi.** Top 30, `all`, điểm, `dropped`, `rowflag`
  đều 0 đổi; 0 lượt lỗi; tệp kết quả gốc và nhánh GIỐNG TỪNG BYTE ở cả hai cờ (sha256 ở dưới). Đúng kỳ vọng: `do-gop` đọc `cn/` đã bỏ
  incomplete và `cn/` hôm nay không có NCC incomplete (4 NCC incomplete chỉ có trên web, 0 fact) → không dòng nào phải giải thích.
- **Dấu bản chuẩn: CẦN ĐĂNG LẠI sau merge.** `suppliers/config-bot.mjs` thuộc `READERS` (web/spec-std.js) → băm mã đọc đổi → bot / trang
  về đường cũ (lệch `readers`) tới khi đăng lại. `supplier-publish.yml` có `suppliers/config-bot.mjs` trong `paths` nên push main sẽ tự chạy.
  Nội dung bản chuẩn không đổi: `spec-standard.mjs` đã lọc incomplete trước khi gọi `modelFacts` / `sourceRatings`.
- Test toàn bộ trên e9b7c9e9: `node --test suppliers/*.test.mjs` 2.350 qua / 0 đỏ / 2 skip; `web/test/spec-norm.test.mjs` 207/207.
  CI #1330 xanh (suppliers, server) trên e9b7c9e9; sau gộp main (acb685b1) chạy lại 4 tệp test liên quan: 80/80, CI xanh trên acb685b1 (suppliers, server).
- Main đổi trong lúc làm (6 commit, #1319 #1322 #1326 #1327 #1331 #1334): KHÔNG commit nào đụng `config-bot.mjs`; gộp không xung đột. #1324
  (ctl-sheet-facts) và PR cờ mặc định bật chưa vào main lúc gộp: ai merge sau sẽ gộp `config-bot.mjs` (sửa của PR này nằm ở đầu các hàm, ít
  chồng). Số đo ở trên là trên gốc 04758fe9 (trước 6 commit đó), không đo lại trên main mới.
- **Câu cần Khoa quyết: không.** Đề xuất: điều phối merge #1330 khi vừa ý; sau merge kiểm lượt `supplier-publish` đăng lại dấu xong ("done").
- Chưa kiểm: lượt bot thật trên Windows; ca có NCC incomplete thật trong `cn/` (hôm nay không có).

---

## Chi tiết

### Danh sách chỗ đã rà trong `suppliers/config-bot.mjs`
| Chỗ | Nhận NCC từ | Trước | Sau |
|---|---|---|---|
| `modelFacts` | mọi nơi gọi (prep, catalogMd, candidates mặc định, check, spec-standard, do-gop, std-vote) | lặp MỌI NCC (lỗi ca 7 / 8) | lọc ở đầu |
| `candidates` | catalogMd, do-gop | `sup`, `rowsMap`, `engineSheetsOf`, … gồm incomplete | lọc ở đầu |
| `catalogMd` | prep, checkNewConfigs | `opts.suppliers` cho facts / tờ BĐK / tờ đầu phát / oneSource / mục NCC | lọc ở đầu |
| `check` | checkDir (answer, find-check, CLI check), mergeChecked, keepFound, restoreWeb | `CAT.build` lọc, nhưng `modelFacts`, `altKvaOf`, `sourceRatings`, `engineSheetsOf`, `ctlKinds`, `makerAltFix` thì không | lọc ở đầu |
| `makerAltsOf` | prep | tờ đầu phát hãng (leroy-somer-fuzhou, stamford-avk-china, mecc-alte) dù incomplete | lọc |
| `keepFound` | answer | giữ cấu hình Tìm NCC của NCC đã incomplete | lọc ở đầu |
| `prep` | answer, findPrep, CLI | `all` cho CAT.build / cnSuppliers / groupSuppliers / namedSuppliers / modelFacts / blockedRows / makerAltsOf / catalogMd | `use` (đã lọc) |
| `prep` `suppliers.json` | Tìm NCC (`findPrep` liệt kê "mọi NCC trong hệ thống"), checkDir | cả danh sách | GIỮ cả danh sách (để agent Tìm NCC không gợi ý lại NCC đã ẩn); `check` tự lọc |
| `checkNewConfigs` | mergeFindIntoConfig | `CAT.build` (lọc) + catalogMd + mergeChecked → check | đã phủ qua catalogMd / check |
| `stdRunOf` / `stdOfRun` (answer, find, mergeFindIntoConfig, prep) | allDocs không lọc | cổng #1323 đã bỏ incomplete khi so (`stdForRun` `ids`, `gateKeyOf`) | không đổi (chỉ quyết đường; số của X giờ không vào `inRun` vì facts đã lọc) |
| `addToCatalog` / `catalogRecords` / `sameSupplier` | answer | `existing` gồm incomplete | không đổi: cần biết id đã có để không đè / gộp nhầm (không phải dữ liệu Gợi ý) |
| `mergeFind` | mergeFindIntoConfig | chỉ NCC vừa tìm (`records`) | không đổi |
| `recordSearched`, `savePages`, `catalogPageOf`, `savedSrc` | answer | ghi nhớ tra không thấy / lưu trang internet | không đổi (không vào điểm / fact) |
| `restoreWeb` (CLI) | — | đã lọc từ trước | không đổi |
| `specPrep` / `specJob` (Tìm thông số) | — | không phải Gợi ý | không đổi |

### Đo
- Lệnh: `GENBID_STD_ENGINE=<0|1> NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs . suppliers/cn <out> --bidhist <bidhist>` ở worktree gốc
  04758fe9 và nhánh e9b7c9e9; `diff -rq` hai `suppliers/cn`: giống. Cờ 1: bản chuẩn dựng tại chỗ (`localSource`).
- Thời gian / RAM đỉnh: cờ 0 gốc 3.140 s / 2,4 GB, nhánh 3.512 s / 2,4 GB; cờ 1 gốc 1.138 s / 2,7 GB, nhánh 1.153 s / 2,8 GB (4 lượt song song).
- sha256 kết quả: cờ 0 cả hai `8c684cc2…0beb0be4`; cờ 1 cả hai `9703310b…3bd83af40f`. TSV: `modelfacts-incomplete.tsv` (0 dòng đổi).
- Script so (ngoài repo, không commit): so `top` / `topScore` / `all` / `dropped` / `rowflag` theo lượt.
