# modelFacts / Gợi ý bỏ NCC incomplete (đề xuất A soát #1323), 07/12/2026 — vòng 2 (sửa S1 của soát #1330)

**KẾT LUẬN: XONG VÒNG 2, PR NHÁP #1330** (nhánh `modelfacts-incomplete`, đầu 6c2f96dd = sửa S1 + gộp main fd86da63 có #1324, không xung đột). Không merge.
- **S1 đã sửa** (soát #1330, `nghiem-thu/soat-1330.md`): cờ `GENBID_STD_ENGINE` bật, bản chuẩn có mục dung tích mà MỌI `ids` ngoài lượt
  (`inRun`: NCC incomplete / ngoài nhóm xuất xứ) thì `candidates` từng TẮT luật dung tích tính từ bore × stroke × xi lanh (`calcL`) → giữ dòng
  thiếu dung tích. Nay `!sx?.disp` → `!(sx?.disp && stdAll("disp").all.length)` (bản sửa 1 dòng của soát): phiếu rỗng = như không có số = như cờ tắt.
- Test `suppliers/modelfacts-incomplete.test.mjs` 4 → 8 ca: + S1 (Y verified 159 × 159 mm × 6 = 18,9 L, X incomplete 25 L chỉ trong bản chuẩn,
  HSMT ≥ 20 L: cờ tắt loại 3 dòng, cờ bật nay cũng loại 3; X verified giữ), + 3 ca biên của soát (partial vẫn dùng; `ids` lẫn [X incomplete,
  Y verified] → phiếu Y vẫn loại; NCC tổ máy incomplete không vào candidates). Trên mã vòng 1: S1 đỏ. 3 ca biên còn lại của soát (`keepFound`,
  `check`, `makerAltsOf`) KHÔNG thêm: cần dựng kết quả lượt / tờ đầu phát thật; soát đã chạy chúng xanh trên nhánh.
- Nhỏ của soát cũng sửa: `usableSuppliers` trả lại CHÍNH mảng khi không có NCC incomplete (`normRowsOf` nhớ theo danh tính mảng).
- **ĐO TOP 30 cờ `GENBID_STD_ENGINE=1`** (do-gop, chung bidhist tải 07/12 16:01:42Z, 875 gói, 995 lượt, 436 NCC, cùng `cn`): gốc main
  fd86da63 ↔ nhánh 6c2f96dd: **0 lượt đổi** (top 30, `all`, điểm, `dropped`, `rowflag`), 0 lượt lỗi, tệp kết quả GIỐNG TỪNG BYTE (sha256
  `7cddce04935e086e…` cả hai). Không có dòng phải giải thích. Lý do 0: bản chuẩn dựng tại chỗ từ cùng `cn/` (0 NCC incomplete), và `inRun` gồm
  NCC của facts động cơ (facts dựng trên CẢ danh mục, không theo nhóm xuất xứ) nên ở bộ đo này không lượt nào có ngưỡng dung tích mà mục dung tích
  bản chuẩn có phiếu rỗng (suy ra từ kết quả 0 đổi + mã; không đếm riêng số ca phiếu rỗng).
- Vòng 1 (giữ nguyên): `usableSuppliers` lọc ở `modelFacts`, `candidates`, `catalogMd`, `check`, `makerAltsOf`, `keepFound`, `prep` (`use`);
  đo cờ 0 / 1 gốc 04758fe9 ↔ e9b7c9e9: 0 đổi, giống từng byte (chi tiết dưới).
- Test toàn bộ trên 6c2f96dd: `node --test suppliers/*.test.mjs` 2.383 qua / 0 đỏ / 2 bỏ qua; `web/test/spec-norm.test.mjs` 207/207. CI xanh trên 6c2f96dd (suppliers, server).
- **Dấu bản chuẩn: CẦN ĐĂNG LẠI sau merge** (`config-bot.mjs` thuộc `READERS`; `supplier-publish.yml` tự chạy khi push main đổi tệp này).
  Nội dung bản chuẩn không đổi (`spec-standard.mjs` lọc incomplete trước `modelFacts`; `candidates` không dựng bản chuẩn).
- **Câu cần Khoa quyết: không** (điều phối đã chọn (a) của soát #1330: thêm S1 vào #1330). Đề xuất: điều phối soát lại rồi merge.
- Chưa kiểm: lượt bot thật trên Windows; ca có NCC incomplete thật trong `cn/` (hôm nay không có) — bộ đo top 30 không chạm nhánh mã mới.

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

### Đo vòng 1 (gốc 04758fe9 ↔ e9b7c9e9)
- Lệnh: `GENBID_STD_ENGINE=<0|1> NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs . suppliers/cn <out> --bidhist <bidhist>` ở worktree gốc
  04758fe9 và nhánh e9b7c9e9; `diff -rq` hai `suppliers/cn`: giống. Cờ 1: bản chuẩn dựng tại chỗ (`localSource`).
- Thời gian / RAM đỉnh: cờ 0 gốc 3.140 s / 2,4 GB, nhánh 3.512 s / 2,4 GB; cờ 1 gốc 1.138 s / 2,7 GB, nhánh 1.153 s / 2,8 GB (4 lượt song song).
- sha256 kết quả: cờ 0 cả hai `8c684cc2…0beb0be4`; cờ 1 cả hai `9703310b…3bd83af40f`. TSV: `modelfacts-incomplete.tsv` (0 dòng đổi).
- Script so (ngoài repo, không commit): so `top` / `topScore` / `all` / `dropped` / `rowflag` theo lượt.

### Đo vòng 2 (S1)
- Lệnh: `GENBID_STD_ENGINE=1 NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs . suppliers/cn <out> [--save-bidhist|--bidhist] <bidhist>` ở worktree
  gốc fd86da63 (origin/main) và nhánh 6c2f96dd; `diff -rq` hai `suppliers/cn`: giống. 762 s / 755 s, chạy song song.
- `candidates` đổi đúng một biểu thức (`calcL` chỉ tắt khi `stdAll("disp").all.length > 0`); `sdMax`, `sdCyl`, `sdC` (dòng 2377 / 2392 / 2493)
  dùng phiếu đã lọc, phiếu rỗng thì không loại dòng — đã giống cờ tắt khi không có fact (soát #1330 đã rà).
