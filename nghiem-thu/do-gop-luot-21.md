# Đo gộp lượt 21: PR #1320 (k2-cap-tan-so), gốc = merge-base 077717e5

Phiên ĐO, 07/12/2026. Không chép chữ HSMT; chỉ mã gói, số liệu, tên model, tên NCC, ô nguồn `suppliers/cn`. Cách đo như lượt 20 (`NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`, cùng `suppliers/cn` của từng cây, chung MỘT tệp bidhist tải 07/12/2026 11:34:09 UTC: 877 gói, 996 lượt, 436 NCC; `GENBID_STD_ENGINE` không đặt). Không sửa mã, không merge. TSV: `do-gop-luot-21-pr.tsv` (top 30: chỉ có dòng tiêu đề, 0 dòng đổi), `do-gop-luot-21-all.tsv` (67 dòng VÀO của `all`).

## Kết luận

**MERGE ĐƯỢC về số đo**: top 30 0 lượt đổi; 0 chưa giải thích; 0 lượt lỗi; 0 dòng đổi điểm; 0 dòng RA.

**Lưu ý lệch kỳ vọng**: kỳ vọng "lấy lại các dòng genlitec DE2V920/1000, xinhengxin 192F, yongcai QC380D vào top 30" KHÔNG xảy ra. Các dòng đó quay lại ở `all` (đủ 4 NCC, kèm các model chị em), nhưng KHÔNG dòng nào chạm top 30 (xem "Vì sao"). Lượt 19 cũng đo "top 30: 0 lượt đổi" khi chúng mất (chúng mất ở `all`, hạng gốc ≥ 69), nên về top 30 hai chiều đều 0.

| | Kết quả |
|---|---|
| SHA gốc | `077717e5183a51431affe7200cef4c2af1ca21d7` (merge-base của `origin/main` a6a01959 và nhánh; main đã có #1316 và #1318 nhưng #1318 không đụng mã đo; cây gốc KHÔNG gộp main mới) |
| SHA đo | `c9978645e9b7df6eca484f880ed27c3f365bbbb5` (đầu `k2-cap-tan-so`, PR #1320) |
| **Top 30** | **0 lượt đổi** (0 ra, 0 vào, 0 đổi điểm, 0 đổi hạng trong top) trên 996 lượt |
| `all` | **19 lượt** đổi: 0 ra, **67 vào**, 0 đổi điểm; 6.326 dòng-lượt chỉ đổi hạng (dòng vào chen vào) |
| `dropped` | đổi ở **10 lượt**, đều tăng, tổng +20 dòng yongcai (mục 3) |
| `rowflag` | 0 lượt đổi |
| Chưa giải thích | **0** |

## Câu cần Khoa quyết

Không có. Đề xuất: không có gì chặn về số đo.

## Vì sao top 30 không đổi

Cả 67 dòng vào đều nằm ngoài top 30 của lượt đó: hạng PR nhỏ nhất 70 (xinhengxin 192F, IB2300371415#0, điểm -5), phần còn lại ≥ 74; ở 19 lượt, điểm dòng vào cao nhất đều THẤP hơn điểm hạng 30 của lượt (vd. IB2400152304#0: yongcai N485D 370 so với top cuối 396; IB2300003199#0: QC380D 183 so với 204). Danh sách `top` của cả 996 lượt y hệt gốc từng khoá, từng thứ tự và từng điểm.

## 1. 67 dòng VÀO `all`: 24 bản ghi động cơ đổi, giải thích bằng ô nguồn

Đã so catalog (`fromSupplier`) của cả 436 NCC giữa hai cây (64.970 bản ghi): đúng **24 bản ghi đổi**: 16 bản ghi có `power` null → số (genlitec 6, xinhengxin 2, yongcai 8; bảng dưới), cộng 5 cameo và 3 changchai (đoạn sau bảng); 0 bản ghi khác. Cơ chế **trực tiếp**: luật mới "cặp tần số 50 / 60 Hz" (K2) trong `web/catalog.js`, mỗi model của bảng `strict` lấy ô 50 Hz của cặp mình (từ dòng tần số, hoặc dòng tốc độ 1500 / 1800, 3000 / 3600 khi không có dòng tần số). Trước đó (#1313) các bản ghi này `power` = null nên không là ứng viên; nay có số, thành ứng viên.

| NCC · n | Model | Số cũ → mới | Ô nguồn (tệp `suppliers/sources`) | Dòng VÀO / lượt | Hạng PR (điểm) |
|---|---|---|---|---:|---|
| genlitec n166 / n168 | **DE2V920 (2V88)** | power null → rated 10,5 kW; speed → 3000 | `\| GENERATOR \| Frequency (Hz) \| 50 \| 60 \| 50 \| 60 \| 50 \| 60`, `\| Max. Output (KW) \| 10.5 \| 11.5 \| 11.5 \| 12.5 \| 15.5 \| 16.5`, `\| Speed (RPM) \| 3000 \| 3600 \| 3000 \| 3600 \| 3000 \| 3600` (cặp 1 ô 50 Hz = 10,5) | 6 / 3 | 314–725 (-16..10) |
| genlitec n166 / n168 | **DE2V1000 (2V92)** | null → 11,5 kW; speed 3000 | cùng bảng (cặp 2 ô 50 Hz = 11,5) | 8 / 4 | 323–736 (0..10) |
| genlitec n166 / n168 | DE2V1250 (2V95) | null → 15,5 kW; speed 3000 | cùng bảng (cặp 3 ô 50 Hz = 15,5; 16,5 là ô 60 Hz) | 16 / 8 | 557–1400 (-14..15) |
| xinhengxin n104 | **192F** | null → rated 6 kW | `\| Frequency (Hz) \| 50 \| 60 \| 50 \| 60`, `\| Rated output(KW) \| 6 \| 6.5 \| 7 \| 7.5` (cặp 1, ô 50 Hz = 6) | 5 / 5 | 70–244 (-5..12) |
| xinhengxin n104 | 195F | null → rated 7 kW | cùng bảng (cặp 2, ô 50 Hz = 7); dòng `Engine Speed (rpm) \| 3000 \| 3600 \| 3600 \| 3000` trái cặp nên KHÔNG đọc tốc độ (đúng thiết kế) | 6 / 6 | 74–276 (-25..15) |
| yongcai n135 / n143 | **QC380D** | null → standby 10 kW; speed 1500 | `\| Standby Power Output (kw) \| 10 \| 12 \| 11 \| 13.2 \| 14 \| 17 \| 17 \| 20`, `\| Rated Speed (r/min) \| 1500 \| 1800 \| 1500 \| 1800 \| 1500 \| 1800 \| 1500 \| 1800` (không có dòng tần số: cặp theo tốc độ) | 2 / 1 | 150–151 (183) |
| yongcai n135 / n143 | QC385D | null → 11 kW | cùng bảng (cặp 2: 11 / 13,2) | 4 / 2 | 217–289 (148..173) |
| yongcai n135 / n143 | QC480D | null → 14 kW | cùng bảng (cặp 3: 14 / 17) | 11 / 6 | 180–413 (146..167) |
| yongcai n135 / n143 | N485D | null → 17 kW | cùng bảng (cặp 4: 17 / 20) | 9 / 6 | 149–591 (159..370) |

Khớp kỳ vọng nêu trong brief: genlitec DE2V920 / DE2V1000, xinhengxin 192F, yongcai QC380D (số cũ ĐÚNG mà lượt 19 làm mất) đều quay lại, kèm các model chị em mà lượt 19 đã nêu là "ra đúng" vì số cũ lấy nhầm ô 60 Hz (DE2V1250, 195F, QC385D, QC480D, N485D): nay có số ĐÚNG theo ô 50 Hz (khác số cũ trước #1313, ví dụ DE2V1250 11,5 → 15,5, 195F 6,5 → 7, QC385D 12 → 11). Mỗi cặp lượt-model có 2 dòng khi có hai khoá (genlitec: tổ máy DG…E và DG…S; yongcai: hai bảng n135 / n143).

Các bản ghi cũng đổi nhưng KHÔNG đổi `all` (không phải trường vào điểm / bộ lọc ứng viên): cameo n124 (5 tổ máy: `fuel` null → ô 50 Hz, ví dụ CP1103FE ≤2.8), changchai n2002 (3: `current` 17.3 → 14.4, 23.1 → 17.3, 28.9 → 23.1, ZN390 / ZN485 / 7N490B, `fixspec` CHANGCHAI_COT, dòng `\| 额定电流A) \| 14.4 \| 17.3 \| 23.1 \| 28.9`).

## 2. Điểm: 0 dòng đổi

`all` 0 dòng đổi điểm (6.326 dòng chỉ đổi hạng do dòng vào chen vào). `topScore` của 996 lượt y hệt.

## 3. `dropped` tăng ở 10 lượt (+20 dòng, tất cả yongcai)

Chạy lại `candidates` ở cả hai cây cho 10 lượt, đối chiếu từng dòng theo khoá: 20 dòng yongcai (QC380D, QC385D, QC480D, N485D, hai bảng n135 / n143) thêm vào `dropped`, 0 dòng bị bớt, 0 dòng đổi lý do. Lý do: `band`, `cyl+band`, `cyl`, `phase`, `disp+band`, `disp+band+phase`, `band+phase`; tức các model yongcai có số nay thành ứng viên rồi bị luật cỡ / số xi lanh / pha loại như mọi dòng cùng loại. 9 trong 10 lượt có thêm dòng VÀO `all` cùng model (số khác nhau cho từng lượt vì lượt khác nhau có luật loại khác nhau); IB2200064629#0 chỉ tăng `dropped` (+2, N485D), 0 dòng VÀO.

## 4. 19 lượt đổi `all`

IB2200029929#1, IB2300003199#0, IB2300032777#0 / #1, IB2300076217#0, IB2300106309#1, IB2300111427#0 / #1, IB2300232318#0, IB2300363458#0, IB2300363623#0, IB2300371415#0, IB2300379454#0, IB2400152304#0, IB2400213775#0, IB2400232266#0, IB2500152724#0, IB2500266050#0, IB2600457659#0. Chi tiết từng dòng (khoá, hạng, điểm) ở `do-gop-luot-21-all.tsv`.

## Tiến trình
Hai lần đo chạy song song, mỗi lần ~42 phút, 0 lượt lỗi; thêm 2 lần chạy lại 10 lượt `dropped` đã xong. Test `suppliers/k2-cap-tan-so.test.mjs` ở cây PR: 8 / 8 pass (chỉ để xác nhận chữ nguồn). Không còn tiến trình nền.
