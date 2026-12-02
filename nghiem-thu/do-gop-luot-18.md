# Đo gộp lượt 18: #1303 (duong-kinh-hanh-trinh) sau sửa changchai, gốc = main c989c48c (đã có #1300 + #1302)

Phiên ĐO, 02/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, dòng nguồn trong `cn/`. Cách đo như lượt 17 (cùng bidhist 01/12/2026 22:18:27 UTC, 1.623 doc, 877 gói, 996 lượt, 436 NCC; cùng `suppliers/cn`; `GENBID_STD_ENGINE` không đặt). TSV top 30: `do-gop-luot-18-pr.tsv`; TSV `all`: `do-gop-luot-18-all.tsv`.

## Kết luận

**MERGE ĐƯỢC về số đo (nhánh #1303 đầu 2c0bae30):** 0 chưa giải thích, **0 dòng ra / vào SAI so với số nguồn** (561 ra, 0 vào), 0 lượt lỗi. Dòng changchai đã đúng nguồn. `node --test suppliers/*.test.mjs` trên nhánh đã gộp main: **2.265 test, 2.263 đạt, 0 đỏ**, 2 bỏ qua. spec-diff so main: 64.975 → 64.975 bản ghi, 1.239 đổi, 0 mất, 0 thêm, đảo vai 0 → 0.

| | Kết quả |
|---|---|
| Gốc | `origin/main` **c989c48c** (#1300 = 628b68ca, #1302 = c989c48c) |
| Nhánh | `duong-kinh-hanh-trinh` (#1303) **2c0bae30** = 6f33e082 + 19ca6622 (ngoại lệ changchai + sửa test nhóm 8) + gộp main c989c48c. Gộp main xung đột `web/catalog.js` ở `rowExceptions` (danh sách ngoại lệ gộp: `ROW_EXCEPTIONS, DISP_EXCEPTIONS, COT_CHEP_LECH, DONG_NGHI_SAI, CHANGCHAI_COT`; `applyRowException` giữ mọi act `dropmake`, `dropalt`, `fixspec`…) và `web/CLAUDE.md` (giữ cả hai); đã đẩy lên nhánh PR, vẫn nháp |
| Top 30 | **374 lượt** đổi: 182 ra, 181 vào, 600 đổi điểm, 1.519 chỉ đổi hạng |
| `all` | **836 lượt** đổi: **561 ra, 0 vào**, 23.731 đổi điểm, 412.675 chỉ đổi hạng |
| Chưa giải thích | **0** (top 30 và `all`) |
| `dropped` | đổi ở 106 lượt; ở mọi lượt Δ`dropped` = (dòng ra) − (dòng vào); `rowflag` 0 lượt đổi |
| `modelFacts` | so MỌI khoá: 540 khoá đổi, 1.637 fact (bore 942 thêm / 292 mất, cyl 258 thêm, oil 78 thêm, disp 67 thêm), 8 khoá thêm hẳn (R4108IZLD, K490D, R4108IZD, 6126A275DE, WT12D308, 1104A/C44TG2/1104DE44TAG1, K495D, R6108ZLD1): y hệt lượt 17 (liệt kê: `-modelfacts.tsv`). Đổi ở cấp danh mục: 554 khoá (`-danhmuc.tsv`) |

So với lượt 17 (C so với main cũ): `all` ra 547 → **561** (+14, toàn dòng changchai: nay số đúng nguồn nên ZN390 3 xi lanh / 1,813 L bị loại ở gói đòi nhiều xi lanh hơn hoặc dung tích lớn hơn), điểm 23.731 → 23.731 (đổi điểm không đổi con số), top 30 cùng số liệu (374 lượt, 182 / 181 / 600).

## Changchai

Khoá changchai đổi ở danh mục (số so từng ô của `sources/changchai/2002.md` và `2003.md`; main c989c48c đọc lệch một cột):

| Model (n) | main | nhánh | ô nguồn |
|---|---|---|---|
| ZN390 (2002) | cyl 4, bore 85×95, disp 2,156, dầu 6,2 | **cyl 3, bore 90×95, disp 1,813, dầu 3,5** | 3-90×95 / 1.813 / 3.5 |
| ZN485 (2002) | cyl 4, bore 90×100, disp 2,545, dầu 6,5 | **cyl 4, bore 85×95, disp 2,156, dầu 6,2** | 4-85×95 / 2.156 / 6.2 |
| 7N490B (2002) | cyl 4, bore 95×100, disp 2,834, dầu 7 | **cyl 4, bore bỏ, disp 2,545, dầu 6,5** | 4-90×100 / 2.545 / 6.5 |
| 4G33 (2003) | không bore / cyl | bore 95×115, cyl 4 (disp 3,26, dầu 9 giữ) | ô đầu của bảng |
| 4G33TC (2003) | bore 105×127, disp 4,4, dầu 10, cyl 4 | bỏ cả bốn | 6 model chỉ 2 / 3 ô |
| 4G33TCl (2003) | dầu 12 | bỏ dầu | như trên |
| 4L68 | không có số | không đổi | không có số đọc |

7N490B: số đúng "4-90×100" không viết lại được bằng `fixspec` (ô nguồn "4-95x100" chữ x thường, `spec-standard.test` đòi `from` nguyên văn trong bảng) nên đường kính × hành trình của 7N490B chỉ BỎ. Mọi số đã sửa nhất quán hình học (xi lanh × π/4 × bore² × hành trình = dung tích: 1,813 / 2,156 / 2,545).

**21 dòng changchai ra `all`, đúng nguồn 21 / 21** (`-changchai.tsv`): ZN390 (3 xi lanh < 4; 1,813 L < 1,95 L; HSMT ghi 2 xi lanh: 3 ≠ 2), ZN485 (dung tích 2,156 L < 2,197 / 2,5 / 2,54 L; 4 xi lanh, HSMT 3), 7N490B (2,545 L; 4 xi lanh, HSMT 2), 4G33 (4 xi lanh, HSMT 2): mọi số trong lý do bằng số của ô nguồn. **Dòng sai của lượt 17 (ZN390, IB2300026252#0, HSMT đòi đúng 3 xi lanh, nguồn 3) KHÔNG còn ra.** 19 dòng jet-power 2V100 (2 xi lanh < 3 / 4; nguồn "2-100×88") cũng đúng.

## Kiểm đúng số nguồn của 561 dòng ra

- 276 tổ hợp (NCC, động cơ, lý do): 260 khớp fact nguồn hoặc hình học nguồn (xi lanh × π/4 × bore² × hành trình, sai số ≤ 1 %); 16 tổ hợp không có fact `modelFacts` (số từ ô của chính dòng: changchai, jet-power 2V100) đối chiếu tay với nguồn: **17 / 17 số khớp**.
- Lệch kỳ vọng nêu ở lượt 17 (6126-42DE vẫn ra `all` ở các gói đòi dung tích cao, đúng số nguồn 9,73 L) vẫn như cũ.
- Cơ chế đổi điểm: 23.731 / 23.731 dòng đúng công thức +8 × Δ(số loại fact, tối đa 8). Top 30: 51 ra `all`, 128 đẩy khỏi top còn ở `all` cùng điểm, 3 ra vì đổi điểm; 49 lấp chỗ bằng dòng đã ở `all` gốc cùng điểm, 132 vào vì đổi điểm.

## Việc còn lại (không chặn merge)

- `current` / `noise` của engine changchai n2002 cũng đọc lệch một cột (số của tổ máy); chưa sửa, ghi ở `web/CLAUDE.md`.
- Chưa sửa bộ đọc chung bảng dọc hai ô nhãn; chỉ ngoại lệ tường minh (`CHANGCHAI_COT`).

## Cách đo

Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --bidhist <tệp>` cho hai cây song song (gốc 2307 s; nhánh 2.584 s). Phân loại, kiểm số và công thức như `do-gop-luot-17.md` (mục "Cách phân loại và kiểm"). Script ngoài repo; tệp kết quả thô không commit.
