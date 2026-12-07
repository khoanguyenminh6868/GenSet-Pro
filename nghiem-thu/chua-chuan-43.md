# Chưa chuẩn 95 → 52 (P1, A3, I1) + tecgen n127 standby kVA — PR nháp #1322
- **Kết luận: XONG, đúng số kỳ vọng; chờ soát độc lập + đo top 30.** PR nháp #1322 (https://github.com/khoanguyenminh6868/GenSet-Pro/pull/1322),
  nhánh `chua-chuan-43` đầu **`b61fdbfdee1dcbc589e5d45dd1c19bcb8b579c58`**, từ main `077717e5` (KHÔNG từ nhánh #1320: hai PR không đụng cùng dòng —
  #1320 sửa `fromLabelTable` + `CHANGCHAI_COT` + bẫy dòng 122 của `web/CLAUDE.md`; #1322 thêm khối sau `SUA_GIA_TRI_SAI_67`, act trong
  `applyRowException`, dòng cuối `web/CLAUDE.md`). Không merge.
- **spec-value-check** (main 077717e5 ↔ nhánh): 340.742 → 340.738 giá trị; **chưa chuẩn 95 → 52** (−41 power_kwm xinhengxin n105, −1 aspiration
  longkai n1124, −1 insulation senci n113); **sai 53 → 51** (−2 genset.power tecgen TG41YD / TG41YDS); 0 vi phạm mới, 0 cần xác nhận.
- **Mọi giá trị khác 0 đổi**: so bản chuẩn (`spec-standard --out`, 9.830 doc, từng mục của mọi trường): 44 doc đổi = 41 động cơ xinhengxin + senci
  SC314G300D7 + WP2.3D33E200 + genset tecgen. Tổng giá trị giảm 4 vì 4 mục sau khi chuẩn trùng mục của NCC khác nên GỘP (suppliers + 1), không mất số:
  KTA19G2 448 kWm (hosem), KTA38G9 1220 (bobig), 6BTAA5.9-G12 140 (eastern-lion), WP2.3D33E200 turbo (shanhua). Danh mục (`fromSupplier` +
  `gensetsOf` mọi bản ghi): 4 bản ghi đổi (tecgen TG41YD / TG41YDS × động cơ + đầu phát, chỉ standby kVA 34 → bỏ), 0 mất, 0 thêm; spec-diff đảo vai 0.
- **Cách làm** (đúng như Khoa duyệt):
  - P1: `UNIT_TABLE_EXCEPTIONS` + `unitTableOf` (`suppliers/spec-standard.mjs`): NCC xinhengxin-fujian + n105 + nhãn "Engine Power" + HAI dòng tiêu đề
    nguyên văn (`| Model | OUTPUT POWER | Frequency (HZ) | Engine Model | Engine Power | Cylinder No. | Open type | Soundproof type`,
    `| (KW) | (mm/kg) | (mm/kg)`) → ô đơn vị kW, luật `ngoai-le-don-vi-bang`. Lớp bản chuẩn: config-bot không đọc, `catalog.js` không đổi vì P1. Không luật chung.
  - A3: `same.turbo` thêm đúng chuỗi "Supercharged non-intercooled" (`spec-fields.json`; không thêm trường, không "Supercharged" trơn).
  - I1: `chu-class` nhận `([A-Z])\s*级` (vẫn qua `enumMatches`: chữ phải là cấp có trong danh sách; "Z 级", "一级" không).
  - tecgen: act mới `droppowerunit` (`web/catalog.js`, khối `CHUA_CHUAN_43`, NCC + n127 + genset + dòng `| Standby Power | 28kW / 34kVA | 33kW / 34kVA`):
    bỏ standby kVA khi = 34, giữ standby 33 kW + prime 30 kW / 38 kVA; TG34YD / TG34YDS (28 kW / 34 kVA) không đổi; không chép 41 của n130.
- **Test**: `node --test suppliers/*.test.mjs` 2.331, 0 fail sau khi sửa 2 test cũ khẳng định "Supercharged non-intercooled" chưa chuẩn
  (`chuan-hoa-329.test.mjs`, `spec-enum-quy.test.mjs`; thêm khẳng định "Supercharged" trơn vẫn null); test mới `suppliers/chua-chuan-43.test.mjs` 6 / 6
  (ca âm: NCC / n / nhãn / thiếu dòng "(KW)" / `unitMissing` → không áp; tecgen nguồn đổi 41 → đọc như cũ); `web/test` 238 / 0; verify 0 lỗi;
  quality --check không xấu đi. CI #1322 xanh (server, suppliers, web, spec-diff) trên đầu nhánh.
- **Ảnh hưởng điểm**: P1 / A3 / I1 chỉ ở bản chuẩn (`candidates` / `modelFacts` không đọc). tecgen đổi `power` của bản ghi danh mục (đường cũ) →
  có thể đổi dòng gói ~30–40 kVA dùng Y4105D / TGI184S30 của tecgen (mất standby kVA) — điều phối đo top 30.
- **Câu cần Khoa**: không có câu mới. (Còn để lại theo chua-chuan-95: P2 beidou 17, P3 ettes 4, P4 hanyang 1, G1 legapower 26, G2 1, A1 aosif 2, A2 1 = 52.)
- TSV: `chua-chuan-43.tsv` (98 dòng: mọi mục bản chuẩn mất / thêm + 4 giá trị danh mục, có lý do từng dòng).

## Danh sách 43 + 2
| Nhóm | Số | NCC n | Trước → sau |
|---|--:|---|---|
| P1 power_kwm | 41 | xinhengxin-fujian n105 b4 | figure (thiếu đơn vị) → kWm, cùng số nguồn (26, 33, 36, 44, 66, 90, 110 … 1560) |
| A3 aspiration | 1 | longkai-power n1124 WP2.3D33E200 | "Supercharged non-intercooled" (chưa chuẩn) → turbo (gộp với turbo của shanhua n1005) |
| I1 insulation | 1 | senci-jiangsu n113 SC314G300D7 | "H 级" → H |
| tecgen power | 2 | tecgen-fujian n127 TG41YD / TG41YDS | standby 33 kW / 34 kVA (sai: < prime 38 kVA) → standby 33 kW |

## Cách đo (script ở scratchpad phiên, không commit)
`spec-value-check --out` hai cây, so `violations.jsonl` theo (mức, phần, trường, khoá, NCC, giá trị, luật, nguồn) dạng đa tập; `spec-standard --out` hai cây,
`stddiff.mjs` so từng mục mọi trường mọi doc (đa tập); `dump.mjs` / `diff.mjs` cho danh mục; spec-diff của repo.
