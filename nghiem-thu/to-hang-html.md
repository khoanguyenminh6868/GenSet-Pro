# Nạp tờ hãng dạng trang HTML (agy lô 1–3) — PR #1378 (nháp)
- Đường mới: `node suppliers/maker-datasheets.mjs <id> --html <url> <tệp|-> …` cạnh đường PDF; nguồn = URL + tiêu đề trang + mọi dòng bảng "|" nguyên văn (`htmlToText`), ra `sources/<id>/1001+` + `datasheets/<id>.json`.
- Trang một model → bảng "Datasheet: <tiêu đề>" (modelFacts gắn đúng model); trang nhiều model → `tablesOf` như trang cào. Test `maker-pages.test.mjs`; bẫy ghi `suppliers/CLAUDE.md`.
- Nạp 37 trang: lister-petter 1001–1017, yuchai 1001–1012, weichai-power 1001–1005, kubota-japan 1001–1002, kofo 1001.
- Lô 3 (35 tài liệu): 30 nạp, 5 không nạp (ComAp 4 trang giới thiệu, dbmoteurs.fr trang đại lý). 151 dòng model: 87 nạp, 58 nạp tài liệu nhưng không gán model, 6 không nạp.
- Lô 2: 13 dòng nạp, 2 không gán, 15 không nạp (hnd-engine.com chưa xác minh hãng; weichai.com.vn chưa xác nhận; trang không bảng; wt-motor 0 dòng; yuchaidiesel rowspan), 10 hoãn (HD Hyundai 6, MHI 4), 14 đã có. Lô 1: 16 đã có, 10 không nạp.
- Hoãn HD Hyundai / MHI vì trùng tệp NCC với #1357 / #1365 / #1367: nạp bằng đường này sau khi chuỗi đó merge.
- Không chạy `merge-specs` cho yto / yuchai / kubota-japan (đã lệch sẵn trên main); bảng chèn thẳng vào `cn/`.
## Số đo (gốc main 72dcbd46 ↔ nhánh 5482a42e)
- verify 436 bản ghi 0 lỗi; one-source 0 lỗi; test `suppliers/*.test.mjs` 2472/2472.
- spec-diff: 65.312 → 65.334, 0 đổi, đảo vai 0; kofo +22 bản ghi; lister-petter 76 mất / 76 thêm là cùng bản ghi dời số bảng.
- modelFacts: 0 mất / đổi, +102 fact ở 26 động cơ (LP612G3 10, LP625EG3 9, LP665EG4 9, TR2 8, 22 động cơ Kofo × 2).
- Yuchai / Weichai / Kubota ra 0 fact: `catalog.js` chưa đọc bảng động cơ ngang Yuchai và bảng dòng máy Weichai; trang Kubota là D1105-E4B / D905-E2B, không gán D1105 / D905.
- Top 30 (do-gop, bidhist 26/11, 993 lượt): 951 giống hệt, 26 chỉ đổi thứ tự, 16 đổi tập.
  - Điểm đổi chỉ ở 11 động cơ có fact mới: Kofo +8 (2.003 dòng-lượt), Lister +64 (43 dòng-lượt).
  - 19 dòng Lister bị loại thêm vì tờ hãng cho số ngoài ngưỡng HSMT (TR2 1,546 L < 1,64 L; LP665EG4 6,5 L < 8,8 L; LP612G3 11,8 L < 13 L; LP625EG3 25,18 L > trần 19,6 L).
  - 16 lượt đổi tập: 12 do dòng Lister bị loại; 2 Kofo 4YT2320D vào; 1 TR2 vào; 1 (IB2500287209) đổi chỗ chia theo hãng.
- check-all (configmatch lưu trên máy, 18 kết quả / 21 lượt): gốc ↔ nhánh giống hệt từng byte.
- Danh sách từng dòng model: `to-hang-html.tsv` (231 dòng). Bảng 35 tài liệu lô 3 bên dưới.




## Bảng 35 tài liệu lô 3
| Tài liệu | Lô | Dòng model | Kết quả | Lý do / nơi nạp |
|---|---|---:|---|---|
| dbmoteurs.fr/document/manuel-dinstructions-pour-moteurs-volvo-penta-ta | agy-lo3 | 2 | không nạp 2 | không nạp: trang đại lý giới thiệu sách hướng dẫn, không có bảng |
| comap-control.com/products/controllers/single-gen-set-controllers/inte | agy-lo3 | 1 | không nạp 1 | không nạp: trang giới thiệu, không có bảng thông số |
| comap-control.com/products/controllers/paralleling-gen-set-controllers | agy-lo3 | 1 | không nạp 1 | không nạp: trang giới thiệu, không có bảng thông số |
| comap-control.com/products/controllers/paralleling-gen-set-controllers | agy-lo3 | 1 | không nạp 1 | không nạp: trang giới thiệu, không có bảng thông số |
| comap-control.com/products/switchgear-control-and-protections/ | agy-lo3 | 1 | không nạp 1 | không nạp: trang giới thiệu, không có bảng thông số |
| listerpetter.com/product/earth-max-lp1686eg1/ | agy-lo3 | 1 | nạp tài liệu, không gán model 1 | lister-petter n1001 |
| listerpetter.com/product/earth-max-lp1686eg2-2/ | agy-lo3 | 2 | nạp tài liệu, không gán model 2 | lister-petter n1002 |
| listerpetter.com/product/earth-max-lp20108eg1/ | agy-lo3 | 4 | nạp tài liệu, không gán model 4 | lister-petter n1003 |
| listerpetter.com/product/earth-max-lp20108eg2/ | agy-lo3 | 1 | nạp tài liệu, không gán model 1 | lister-petter n1004 |
| listerpetter.com/product/earth-max-lp20108eg4/ | agy-lo3 | 3 | nạp tài liệu, không gán model 3 | lister-petter n1005 |
| listerpetter.com/product/earth-max-lp20108eg5/ | agy-lo3 | 1 | nạp tài liệu, không gán model 1 | lister-petter n1006 |
| listerpetter.com/product/industrial-engine-sa315i2/ | agy-lo3 | 1 | nạp tài liệu, không gán model 1 | lister-petter n1007 |
| listerpetter.com/product/industrial-engine-sa423i2/ | agy-lo3 | 3 | nạp tài liệu, không gán model 3 | lister-petter n1008 |
| listerpetter.com/product/industrial-engine-sa432i1/ | agy-lo3 | 1 | nạp tài liệu, không gán model 1 | lister-petter n1009 |
| listerpetter.com/product/industrial-engine-sa432i3/ | agy-lo3 | 2 | nạp tài liệu, không gán model 2 | lister-petter n1010 |
| listerpetter.com/product/industrial-engine-sa435i1/ | agy-lo3 | 1 | nạp tài liệu, không gán model 1 | lister-petter n1011 |
| listerpetter.com/product/lp311evg1/ | agy-lo3 | 4 | nạp tài liệu, không gán model 4 | lister-petter n1012 |
| listerpetter.com/product/lp443g1/ | agy-lo3 | 14 | nạp tài liệu, không gán model 14 | lister-petter n1013 |
| listerpetter.com/product/lp612g3/ | agy-lo3 | 1 | nạp 1 | lister-petter n1014 |
| listerpetter.com/product/lp625eg3/ | agy-lo3 | 13 | nạp tài liệu, không gán model 12; nạp 1 | lister-petter n1015 |
| listerpetter.com/product/lp665eg4/ | agy-lo3 | 7 | nạp tài liệu, không gán model 6; nạp 1 | lister-petter n1016 |
| listerpetter.com/product/tr-generator-engines-tr2/ | agy-lo3 | 3 | nạp tài liệu, không gán model 2; nạp 1 | lister-petter n1017 |
| en-product.weichai.com/group/product/en/products/power-generation/gene | agy-lo3 | 1 | nạp 1 | weichai-power n1005 |
| yuchaiglobal.com/product/yca4-8-yc4a/ | agy-lo3 | 8 | nạp 8 | yuchai n1001 |
| yuchaiglobal.com/product/yca7-3-yc6a/ | agy-lo3 | 4 | nạp 4 | yuchai n1002 |
| yuchaiglobal.com/product/ycb6-9-yc6b/ | agy-lo3 | 2 | nạp 2 | yuchai n1003 |
| yuchaiglobal.com/product/ycc105-yc16vc/ | agy-lo3 | 13 | nạp 13 | yuchai n1004 |
| yuchaiglobal.com/product/ycc40-yc6c/ | agy-lo3 | 4 | nạp 4 | yuchai n1005 |
| yuchaiglobal.com/product/ycc80-yc12vc/ | agy-lo3 | 6 | nạp 6 | yuchai n1006 |
| yuchaiglobal.com/product/ycd4-2-yc4d/ | agy-lo3 | 6 | nạp 6 | yuchai n1007 |
| yuchaiglobal.com/product/ycmk10-ycmj12-yc6mk-yc6mj/ | agy-lo3 | 10 | nạp 10 | yuchai n1008 |
| yuchaiglobal.com/product/yct16-yctd20-yc6t-yc6td/ | agy-lo2, agy-lo3 | 7 | nạp 7 | yuchai n1009 |
| yuchaiglobal.com/product/yctd40-yc12vtd/ | agy-lo2, agy-lo3 | 12 | nạp 12 | yuchai n1010 |
| yuchaiglobal.com/product/yctd52-yc16vtd/ | agy-lo3 | 5 | nạp 5 | yuchai n1011 |
| yuchaiglobal.com/product/ycth28-yc6th/ | agy-lo3 | 9 | nạp 9 | yuchai n1012 |
