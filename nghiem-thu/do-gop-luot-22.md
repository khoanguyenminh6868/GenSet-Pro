# Đo gộp lượt 22: PR #1322 (chua-chuan-43), gốc = merge-base 077717e5

Phiên ĐO, 07/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên NCC, ô nguồn `suppliers/cn`. Cách đo như lượt 20 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng `suppliers/cn` của hai cây — `diff -rq` 0 khác biệt —, chung MỘT tệp bidhist tải 07/12/2026 11:34:19 UTC: 1.623 doc, 877 gói, 996 lượt, 436 NCC; `GENBID_STD_ENGINE` không đặt). Không sửa mã, không merge. TSV: `do-gop-luot-22-pr.tsv` (top 30: chỉ có dòng tiêu đề, 0 dòng đổi), `do-gop-luot-22-all.tsv` (cũng 0 dòng đổi).

## Kết luận

**MERGE ĐƯỢC về số đo**: top 30 0 lượt đổi; `all` 0 lượt đổi; 0 chưa giải thích; 0 lượt lỗi; 0 dòng đổi điểm.

| | Kết quả |
|---|---|
| SHA gốc | `077717e5183a51431affe7200cef4c2af1ca21d7` (merge-base của `origin/main` a6a01959 và nhánh); cây gốc KHÔNG gộp main mới |
| SHA đo | `b61fdbfdee1dcbc589e5d45dd1c19bcb8b579c58` (đầu `chua-chuan-43`, PR #1322) |
| **Top 30** | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 đổi hạng) |
| `all` | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 đổi hạng) |
| `dropped` | đổi ở **10 lượt**, mỗi lượt giảm 2 (mục 1) |
| `rowflag` | 0 lượt đổi |
| Lượt lỗi / thiếu | 0 / 0 (996 lượt cả hai cây) |
| Chưa giải thích | **0** |

## Câu cần Khoa quyết

Không có. Đề xuất: không có gì chặn về số đo. Lưu ý kỳ vọng ban đầu "xinhengxin n105 có thêm công suất kW 41 giá trị" KHÔNG hiện ở bộ đo này (mục 2): đúng với cách thiết kế, không phải lỗi.

## 1. `dropped` giảm 2 ở 10 lượt: tecgen n127 TG41YD / TG41YDS (cơ chế trực tiếp: `droppowerunit`, `CHUA_CHUAN_43` trong `web/catalog.js`)

Mười lượt: IB2300119789#0 (407→405), IB2300177056#0 (326→324), IB2300225452#0 (440→438), IB2300229145#0 (210→208), IB2300232850#1 (677→675), IB2300301452#0 (675→673), IB2400023840#1 (236→234), IB2400024056#0 (686→684), IB2400479497#0 (220→218), IB2500031588#0 (238→236). Chạy lại `candidates` ở cả hai cây cho 10 lượt này, đối chiếu từng dòng `dropped` theo khoá: chênh lệch DUY NHẤT là 2 dòng cùng khoá `tecgen-fujian|Y4105D|||RATECURRENT(A)|566|694|PRIMEPOWER|25K…` (mỗi lượt đúng 2 dòng, lý do loại `band`) có ở gốc, không còn ở PR. 0 dòng khác đổi, 0 dòng đổi lý do.

Ô nguồn (`tecgen-fujian` n127, `cn/tecgen-fujian.json` dòng 967): `| Standby Power | 28kW / 34kVA | 33kW / 34kVA` — cột TG41YD / TG41YDS ghi standby 33 kW / **34 kVA** (nhỏ hơn prime 30 kW / 38 kVA của cùng cột). Ngoại lệ tường minh Khoa duyệt 03/12/2026: bỏ riêng standby kVA 34 của hai model này (giữ standby 33 kW, prime 30 kW / 38 kVA). TG34YD / TG34YDS (28 kW / 34 kVA) không khớp ngoại lệ.

Vì sao `dropped` giảm mà `all` không đổi: ở gốc, standby 34 kVA nằm trong dải công suất của HSMT nên dòng qua cổng đầu `near` (`config-bot.mjs` ~2154), rồi bị loại `band` vì prime (38 kVA) ngoài dải (`dropped`). Sau khi bỏ 34 kVA, không còn mức nào của dòng trong dải ở các lượt này → không qua cổng đầu → không còn bị đếm vào `dropped`, cũng không vào `all`. (Đây là suy ra từ mã + số đo `dropped`; không in dải của từng lượt.) Số dòng `tecgen-fujian|Y41…` trong `all`, cộng cả 996 lượt: gốc 435, PR 435 — không đổi.

## 2. Các ca khác của PR: không đổi top 30 / `all` / `dropped`

| Ca | Ảnh hưởng đo được |
|---|---|
| xinhengxin n105: đơn vị cột "Engine Power" = kW (`UNIT_TABLE_EXCEPTIONS`, `spec-standard.mjs`, nguồn dòng đơn vị `\| (KW) \| (mm/kg) \| (mm/kg)`) | 0. Nằm ở đường bản chuẩn (`spec-standard.mjs`, màn Thông số); `candidates` chỉ đọc bản chuẩn khi `GENBID_STD_ENGINE=1`, cờ mặc định tắt và không đặt trong lượt đo → các giá trị công suất kW mới KHÔNG vào điểm Gợi ý cấu hình. Số giá trị thêm (41) thuộc kiểm của bản chuẩn, không đo ở đây. |
| Cách điện "H 级" → H (`chu-class`) | 0 (cùng lý do: đường bản chuẩn) |
| Nạp khí "Supercharged non-intercooled" → turbo (`spec-fields.json`) | 0 |
| tecgen n127 standby kVA 34 | `dropped` −2 ở 10 lượt (mục 1) |

## Tiến trình
Hai lần đo chạy song song, mỗi lần ~55 phút (3.302 s gốc, 3.358 s PR), 0 lượt lỗi; một lần chạy lại 10 gói (13 lượt) cả hai cây để lấy khoá dòng `dropped`. Không còn tiến trình nền. Script so sánh là tệp tạm ngoài repo, không commit.
