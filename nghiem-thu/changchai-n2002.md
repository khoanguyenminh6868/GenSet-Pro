# changchai n2002: công suất + tổ máy lệch cột (Q1 soát #1320) — XONG, PR nháp #1333
- **Kết luận**: lỗi do BỘ ĐỌC (không phải trang nguồn). Không sửa bộ đọc chung được (nới luật đổi 772 dòng-bản ghi ở 5 NCC mà tên tổ máy
  vẫn không xếp được) → ngoại lệ tường minh trong `CHANGCHAI_COT`. PR **#1333** nhánh `changchai-n2002`, đầu `9110a5d1`, gốc `e1c2d0ba`. Không merge.
- **Sửa**: `nopower` ZN390 / ZN485 / 7N490B (bỏ công suất lệch, KHÔNG ghi số thay: không NCC khác ghi các mã này, changchai là hãng);
  tên tổ máy gán theo kVA bằng act mới `setgenset` (Khoa 07/12/2026 qua điều phối "gán ngoại lệ cho ca này"); `dropspec` điện áp ZN390.
- **So mọi bản ghi** (`fromSupplier` + `gensetsOf`, 436 NCC): 66.670 → 66.672; **chỉ changchai n2002 đổi** (4 bản ghi → 6: thêm bản ghi
  thứ hai cho cột hai tên CC15MS, CC20MS). 0 NCC / bảng khác đổi. spec-diff CI: 4 đổi, 2 thêm, 1 bảng 1 NCC — khớp.
- **Bản chuẩn** (`spec-standard.mjs --out`, 9.830 doc mỗi cây): chỉ doc `genset-changchai` đổi: CC12M, CC25M thêm; CC15M / CC15MS / CC20M /
  CC20MS nay đúng động cơ + dòng điện của cột (CC12M ZN390 14,4 A; CC15M/MS ZN485 17,3 A; CC20M/MS 7N490B 23,1 A; CC25M 4L68), bỏ công
  suất lệch, bỏ điện áp 230. Hết "lệch nội bộ" soát #1320 nêu (dòng điện nay cùng cột với tên tổ máy).
- **Đo top 30** (`do-gop.mjs`, cùng bidhist 07/12 13:19:35Z, 875 gói, 995 lượt, 0 lỗi, cùng `cn`): **top 30 0 lượt đổi** (0 ra / vào / điểm / hạng).
  `all`: 59 lượt, 83 dòng RA, 0 vào — toàn bộ changchai n2002 (7N490B 41, ZN485 27, ZN390 15): hết công suất nên không còn là ứng viên.
  `dropped`: 31 lượt giảm (38 dòng) — chạy lại 30 gói / 40 lượt cả hai cây lấy khoá: 38 / 38 là changchai n2002 (lý do cũ cyl / disp / band), 0 thêm.
  `rowflag` 0 đổi. **0 dòng chưa giải thích.**
- **Test**: `node --test suppliers/*.test.mjs` 2.360: 2.358 pass, 0 fail, 2 skip (`changchai-cot` 6 / 6, 2 test mới); `web/test` 238 / 238;
  verify 436 bản ghi 0 lỗi, one-source 236 / 0. CI PR (server, suppliers, web, spec-diff) xanh trên `9110a5d1`; mergeable.
- **Câu cần Khoa**: (1) Lời "gán ngoại lệ cho ca này" tôi nhận qua điều phối (không thấy trực tiếp) — đã làm theo; Khoa xác nhận khi duyệt PR.
  (2) Công suất để TRỐNG theo luật "chỉ ≥ 2 NCC khác mới fixspec". Nếu Khoa muốn ghi số cột của chính model (12 / 13 kVA, 10 / 11 kW cho
  CC12M…, như các `fixspec` xi lanh / dòng điện cũ của bảng này) thì phải duyệt riêng; đề xuất: GIỮ TRỐNG (đúng luật).
- spec-diff báo "8 giá trị không tự xác nhận được": các bản ghi n2002 nay không còn công suất nên dòng điện / ồn không đối chiếu được — đúng kỳ vọng.

## Nguyên nhân
Bảng `常柴M系列多缸柴油发电机组` (sources changchai 2002): khung cột lấy từ dòng tổ máy `| 机组型号 | CC12M | CC15M | CC15MS | CC20M | CC20MS | CC25M`
(6 mã), nhưng mọi dòng số liệu có 4 ô (một ô / động cơ). Bảng không `strict`, `W` = null (< 60 % dòng có ≥ 2 ô), nên ô thứ i rơi vào cột tổ máy
thứ i; dòng động cơ `| 发动机 | 柴油机型号 | ZN390 | ZN485 | 7N490B | 4L68` có HAI ô nhãn nên lệch phải một cột. ZN390 (cột CC15M) nhận ô thứ 2
của mọi dòng một nhãn: standby 18 kVA, rated 12 kW, dòng điện 17,3, điện áp "230" (nửa sau ô gộp "400/230" bị tách `| 400/ | 230`).
Dòng hai ô nhãn (`| 发电机 | 额定容量(Kw) | 10/11 | …`) thì đúng cột → `other` giữ nguyên.

Thử sửa bộ đọc chung (scratchpad, không commit): hạ ngưỡng `wjoin` 60 % → 40 % → 772 dòng-bản ghi đổi ở changchai, genlitec, lees, longkai,
xinhengxin; n2002 vẫn gán 7N490B → CC15MS, 4L68 → CC20M (6 tên / 4 cột). Bỏ hướng này.

## Đối chiếu tên tổ máy ↔ kVA (cột của động cơ)
| Cột | Động cơ | 额定功率(Kva) | 备用功率(Kva) | 额定功率(Kw) | 备用功率(Kw) | Tên trước (lệch) | Tên sau | Khớp kVA |
|---|---|---|---|---|---|---|---|---|
| 1 | ZN390 | 12 | 13 | 10 | 11 | CC15M | CC12M | 12 = 12 |
| 2 | ZN485 | 15 | 18 | 12 | 13 | CC15MS | CC15M, CC15MS | 15 = 15 |
| 3 | 7N490B | 20 | 22 | 16 | 18 | CC20M | CC20M, CC20MS | 20 = 20 |
| 4 | 4L68 | 25 | 28 | 20 | 22 | CC20MS | CC25M | 25 = 25 |
Dòng điện `| 额定电流A) | 14.4 | 17.3 | 23.1 | 28.9` = kW rated ÷ (√3 × 0,4) của cùng cột (10 / 12 / 16 / 20 kW) — xác nhận thứ tự cột.
Dòng khối lượng có 8 ô (390 | 685 | 420 | 705 | …: hở / cách âm từng cột) — không đọc, không đổi.

## Giá trị đổi (chi tiết từng dòng: `changchai-n2002.tsv`, 129 dòng: 8 giá trị bản ghi, 83 dòng `all`, 38 dòng `dropped`)
| Model | Trường | main | nhánh |
|---|---|---|---|
| ZN390 | power / genset / voltage | standby 18 kVA, rated 12 kW / CC15M / 230 | null / CC12M / (bỏ) |
| ZN485 | power / genset | standby 18 kW / 22 kVA, rated 16 kW / CC15MS | null / CC15M + CC15MS |
| 7N490B | power / genset | standby 22 kW / 28 kVA, rated 20 kW / CC20M | null / CC20M + CC20MS |
| 4L68 | genset | CC20MS | CC25M |
Số khác (xi lanh, bore, dung tích, dầu, dòng điện, ồn, `other`) giữ y main.

## Mã
`web/catalog.js`: `CHANGCHAI_COT` thêm 3 `nopower`, 4 `setgenset` (khớp NCC + n + model + dòng nguyên văn; chỉ gán khi tên đọc được đúng `from`),
1 `dropspec`; `applyRowException` thêm act `setgenset` (trả mảng, mỗi tên một bản ghi); `rowExceptions` nhận mảng. Test `suppliers/changchai-cot.test.mjs`
(+2: dòng nguồn còn y chữ, 6 bản ghi tên ↔ cột, cùng số cho hai tên; ca âm tên đọc khác `from` → giữ). Bẫy ghi `web/CLAUDE.md`.

## Cách đo (script ở scratchpad, không commit)
`dump.mjs` / `diff.mjs` (mọi bản ghi), `spec-standard.mjs --out` cả hai cây + `diff -rq`, `do-gop.mjs` gốc `e1c2d0ba` (merge-base; main nay `9210f6b1`)
và nhánh `9110a5d1` chung bidhist; bản sao do-gop ghi khoá dòng `dropped` cho 30 gói có `dropped` đổi. Lần đo nhánh đầu tiên (đầu cũ `e878598a`,
`dropgenset`) đã dừng khi đổi sang `setgenset`, không dùng.
