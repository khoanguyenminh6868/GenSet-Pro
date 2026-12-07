# Đo gộp lượt 24: PR #1324 (ctl-sheet-facts), gốc = merge-base e1c2d0ba

Phiên ĐO, 07/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model BĐK. Cách đo như lượt 21 / 22 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, `suppliers/cn` của hai cây giống nhau — `diff -rq` 0 khác biệt —, chung MỘT tệp bidhist tải 07/12/2026 13:48:24 UTC: 1.623 doc, 875 gói, 995 lượt, 436 NCC; `GENBID_STD_ENGINE` không đặt). Không sửa mã, không merge. TSV: `do-gop-luot-24-pr.tsv`, `do-gop-luot-24-all.tsv` (cả hai chỉ có dòng tiêu đề: 0 dòng đổi).

## Kết luận

**MERGE ĐƯỢC về số đo**: tệp kết quả gốc và PR GIỐNG NHAU TỪNG BYTE (sha256 `8e45df82…6201a` cả hai, 124.919.240 byte). Top 30 0 lượt đổi; `all` 0 lượt đổi; `dropped` / `rowflag` 0 lượt đổi; 0 lượt lỗi; 0 chưa giải thích.

| | Kết quả |
|---|---|
| SHA gốc | `e1c2d0babeff4aad8525483447dcc00ba07b6255` (merge-base của `origin/main` 9210f6b1 và nhánh); cây gốc KHÔNG gộp main mới |
| SHA đo | `6ab8c04a3e06449c0e357d32247d6b808533d3cf` (đầu `ctl-sheet-facts`, PR #1324) |
| **Top 30** | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 đổi hạng) |
| `all` | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 đổi hạng) |
| `dropped` / `rowflag` | 0 / 0 lượt đổi |
| Lượt lỗi / thiếu | 0 / 0 (995 lượt cả hai cây) |
| Chưa giải thích | **0** |

## Câu cần Khoa quyết

Không có. Lưu ý: số gói / lượt (875 / 995) ít hơn lượt 22 (877 / 996) vì bidhist tải lại hôm nay; gốc và PR dùng chung đúng một bản nên không ảnh hưởng so sánh.

Đo này KHÔNG kiểm phần PR thật sự đổi (fact BĐK theo model, mục 1): đó là việc của soát #1324 (so mọi (NCC, n, dòng, model) + bản chuẩn BĐK), không thuộc top 30.

## 1. Vì sao 0 đổi là đúng kỳ vọng

PR chỉ đổi `controllerSheetFacts` / `ctlNames` (`config-bot.mjs`), tức các fact `controller:<model>` của `modelFacts`. Trong `candidates`, fact BĐK chỉ dùng ở MỘT chỗ (`config-bot.mjs` ~2316 trên nhánh): +40 khi bộ điều khiển dòng ghi / NCC chào có `factsFor(...).length > 0` ("bộ điều khiển có datasheet hãng"). Fact động cơ / đầu phát không đổi.

Kiểm riêng (script tạm ngoài repo, `modelFacts` danh mục đầy đủ trên `cn` của từng cây):
- 21 khoá `controller:` đổi SỐ fact, không khoá nào về 0 hay từ 0: DSE6120MKIII 183→238, EASYGEN1700 202→203, EASYGEN1800 217→221, EASYGEN3100 143→144, **EASYGEN3200 1→145**, EASYGEN3500 149→151, HGM410 940→1231, HGM6110CAN 1180→1475, HGM6110N 1480→1482, HGM6110NC 1176→1471, HGM6110U 959→1050, HGM6110UC 974→1071, HGM6120CAN 1183→1478, HGM6120N 1180→1475, HGM6120NC 1180→1475, HGM6120U 960→1051, HGM6120UC 1081→1075, HGM7110N 1747→1706, HGM7120N 1284→1715, HGM9610 1791→2242, HGM9620 2261→2242. Tổng 87 khoá cả hai cây.
- 265 model BĐK mà NCC chào (`controllers`) hoặc dòng tổ máy ghi: **0 model đổi trạng thái `factsFor` > 0** (25 model đổi số fact nhưng vẫn > 0) → điểm +40 không đổi ở dòng nào → top 30 / `all` không thể đổi, khớp số đo.

Hệ quả của PR nằm ở bước sau `candidates` (`check`, bảng chức năng BĐK, `controllers.md`, `CM.compatModules` dùng `ctlKeys`), không nằm trong bộ đo top 30.

## Tiến trình

Hai lần đo chạy song song, 3.403 s (gốc) và 3.292 s (PR), RAM đỉnh 2,97 GB / 2,60 GB, 0 lượt lỗi. Không còn tiến trình nền. Script so sánh và script đếm fact là tệp tạm ngoài repo, không commit; bidhist lưu ngoài repo.
