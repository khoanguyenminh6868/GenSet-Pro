# K2 cặp tần số 50 / 60 Hz + dòng điện changchai n2002 — PR nháp #1320
- **Kết luận: XONG, chờ soát độc lập + đo top 30.** PR nháp #1320 (https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1320), nhánh `k2-cap-tan-so`
  đầu **`c9978645e9b7df6eca484f880ed27c3f365bbbb5`**, từ main `077717e5`. CI xanh (server, suppliers, web, spec-diff) trên đầu nhánh; GitHub báo mergeable
  với main `a6a01959` (#1318). Không merge.
- **Luật K2** (`fromLabelTable`, chỉ bảng `strict`): dòng tần số ghi HAI ô mỗi model (50 | 60 …) — hoặc, không có dòng tần số, dòng tốc độ định mức
  (1500 | 1800, 3000 | 3600) — và MỌI cặp đúng dạng → dòng có đúng 2 ô mỗi model, nhãn gắn tần số (power / output / speed / current / consum /
  功率 / 转速 / 电流 / 油耗) cho mỗi model **ô 50 Hz của cặp mình**. Ô 60 Hz không đọc, `freq` bản ghi giữ như cũ. Dòng tốc độ trái cặp (xinhengxin n104
  "3000 | 3600 | 3600 | 3000") không đọc + note. Cặp sai dạng ở dòng tần số → bảng như trước (không đọc).
- **changchai n2002**: `fixspec` `current` trong `CHANGCHAI_COT`: ZN390 17.3 → 14.4, ZN485 23.1 → 17.3, 7N490B 28.9 → 23.1 (ô chính cột model;
  14,4 / 17,3 / 23,1 / 28,9 = kW 10 / 12 / 16 / 20 ÷ (√3 × 0,4), cùng thứ tự dòng "额定功率((Kw)"). `noise` "86 ≤69" giống nhau ở cả 4 ô → 0 đổi.
  4L68 không thêm (như CHANGCHAI_COT).
- **So MỌI bản ghi** (`fromSupplier` + `gensetsOf` + note, 436 NCC, main 077717e5 ↔ nhánh): 66.670 → 66.670; **24 bản ghi / 38 giá trị đổi
  (35 K2 + 3 dòng điện), 0 mất, 0 thêm**; `gensetsOf` 0 đổi. spec-diff 64.970 → 64.970, 24 đổi, đảo vai 0 → 0. Từng giá trị + ô nguồn:
  `k2-cap-tan-so.tsv` (38 dòng, 0 dòng thiếu lý do).
- **21 dòng-lượt "trước đúng nay mất" của đo lượt 19: lấy lại đủ** — DE2V920 10,5, DE2V1000 11,5 (genlitec n166 / n168), 192F 6 (xinhengxin), QC380D
  standby 10 (yongcai n135 / n143): số y trước #1313. Các model còn lại trước #1313 mang số SAI (ô của model khác), nay mang ô 50 Hz của chính mình:
  DE2V1250 15,5; 195F 7; QC385D 11; QC480D 14; N485D 17 → **có thể thêm dòng vào `all` / đổi điểm** ở gói 5–20 kVA (điều phối đo).
- **Test**: `node --test suppliers/*.test.mjs` 2.333 / 0 fail (sửa 1 test cũ `config-accuracy`: 192F / 195F nay 6 / 7 kW theo K2); test mới
  `suppliers/k2-cap-tan-so.test.mjs` 8 / 8 (kèm ca âm: một cặp tần số sai → không ghép); `web/test` 238 / 0; verify 0 lỗi; quality --check không xấu đi.
- **Câu cần Khoa quyết** (đề xuất in đậm):
  - (Q1) changchai n2002: CÔNG SUẤT và model tổ máy của 4 bản ghi cũng lệch một cột (ZN390 mang standby 18 kVA / rated 12 kW = cột 2; nguồn cột 1
    là 12 / 13 kVA, 10 / 11 kW; 4L68 không công suất). Ngoài phạm vi brief, chưa sửa; spec-diff "tự kiểm" vì vậy không xác nhận được dòng điện đã sửa
    (so với công suất lệch). Đề xuất: **giao PR riêng `nopower` (hoặc sửa công suất theo cột) cho 4 bản ghi n2002, đo top 30** (đụng `candidates`).
  - (Q2) K2 chỉ lấy ô 50 Hz, không đặt `freq` = 50 cho bản ghi và không tạo bản ghi 60 Hz. Đề xuất: **giữ** (gói thầu VN 50 Hz; như trước #1313).
- Không có việc bị chặn.

## Chi tiết theo bảng (main → nhánh)
| NCC n | đổi | ô nguồn |
|---|---|---|
| genlitec 166 / 168 (b65 / b66) | rated kW 10,5 / 11,5 / 15,5; speed 3000 ×3 (mỗi bảng: 6 giá trị) | `Max. Output (KW) \| 10.5 \| 11.5 \| 11.5 \| 12.5 \| 15.5 \| 16.5`, dòng tần số `\| GENERATOR \| Frequency (Hz) \| 50 \| 60 …` |
| xinhengxin 104 | rated kW 192F 6, 195F 7; speed KHÔNG đọc (trái cặp) | `Rated output(KW) \| 6 \| 6.5 \| 7 \| 7.5` |
| yongcai 135 / 143 (b34 / b35) | standby kW 10 / 11 / 14 / 17; speed 1500 ×4 (mỗi bảng: 8) | `Standby Power Output (kw) \| 10 \| 12 \| 11 \| 13.2 \| 14 \| 17 \| 17 \| 20`, cặp theo `Rated Speed (r/min)` |
| cameo 124 | fuel ≤2.8 / ≤3.5 / ≤3.8 / ≤4.0 / ≤5.1 (5 model, thêm) | `Fuel consumption (L/h) \| ≤2.8 \| ≤3.1 \| …` dưới `Frequency \| 50 \| 60 …` |
| changchai 2002 | current 14.4 / 17.3 / 23.1 | `额定电流A) \| 14.4 \| 17.3 \| 23.1 \| 28.9` |
| cameo 122, slong 102 | 0 giá trị (chỉ note K2: bảng không có bản ghi động cơ / tổ máy nhận số) | |

- Note "không xếp được vào cột model" 333 → 308 (−25), note K2 mới: 24 "lấy ô 50 Hz" + 1 "dòng tốc độ trái cặp"; ngoại lệ theo dòng 935 → 938 (3 fixspec n2002).
- Bẫy (đã ghi `web/CLAUDE.md`): (1) dòng tần số genlitec có ô nhãn thừa "GENERATOR" mà `rjoin` không bỏ → `pairCells` bỏ ≤ 2 ô chữ đầu; (2) yongcai
  n135 b34 có khối động cơ thứ hai (QC490D…) dưới cùng dòng model đầu: dòng cặp khối hai cũng xếp lên cột QC380D… nhưng dòng đầu thắng nên 0 đổi
  (như mọi dòng đủ cột khối hai trước luật này); (3) bison n113 5 ô / 3 model vẫn không đọc; (4) "Max. Output" đọc làm `rated` và thắng "Rated Output"
  (luật cũ, y trước #1313).
- Không đụng: ngoại lệ ô gộp K1, K3 (yongcai n145), bảng không `strict`.

## Cách đo (script ở scratchpad phiên, không commit)
`dump.mjs` (fromSupplier + gensetsOf + note mọi NCC, mỗi cây), `diff.mjs` (khoá NCC | n | bảng | loại | model | tổ máy | other + số thứ tự trùng, so từng
trường / từng spec), `mktsv.mjs` (TSV + ô nguồn). spec-diff, quality --check chạy bằng script của repo.
