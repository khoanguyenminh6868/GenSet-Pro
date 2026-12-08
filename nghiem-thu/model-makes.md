# MODEL_MAKES: hãng có nguồn ngoài bảng cho model "(chưa rõ hãng)" (phiên con cloud, 08/12/2026)

**Kết luận:** PR nháp #1369 (nhánh `model-makes`, đầu nhánh 3c2a6f15). Đã làm đủ ba câu Khoa duyệt 08/12 của `nghiem-thu/gan-hang-2.md`:
danh sách tường minh `MODEL_MAKES` trong `web/catalog.js`, đặt cạnh `SHEET_MAKE`, gồm **619 model** (động cơ 233, đầu phát 386).
Mỗi mục được kiểm lại trên tệp nguồn, không dựa vào tsv. Mức C và 33 model mâu thuẫn để ngoài.
- Mỗi mục ghi: [phần, model, hãng, NCC, n, số dòng, mức A/B, câu trích nguyên văn, cờ nhãn riêng]. Test đối chiếu từng câu trích với đúng dòng trong `sources/<id>/<n>.md`.
- Chỉ áp khi khoá chưa có hãng; ghi `via: "nguồn ngoài bảng"`. Không đè hãng đã có: đã đo, 0 khoá đang có hãng bị đổi.
- Từ 627 mục của báo cáo cũ, bỏ 8 sau khi kiểm lại:
  - 4 mục "STAFMORD …" của gb-power: chữ Stamford chỉ có ở dòng "Alternator Model | UCI224E", tức của mã khác.
  - LT420 ← Honda: nguồn ghi "Honda or LT420".
  - 184J / 274K ← Stamford: nguồn ghi "Stamford/SURIRELLA …".
  - KSD 1403 TC: khoá đã có hãng Kohler trên main.
- Nhãn riêng của NCC (câu 2), đúng ba cặp: comler-power 康姆勒 (40 model), voltgent RAYWIN (12), kingway-power Kingway (4).
  - Ở web và danh mục hiện là "康姆勒 (nhãn riêng của NCC)".
  - Không cho xuất xứ. Ở Gợi ý cấu hình tính như chưa rõ hãng: không cộng 60 điểm, chung nhóm "?" của trần mỗi hãng, không chỗ MAKE_ROWS, không vào luật B.
- Không gộp tên viết khác (câu 3): 无锡动力, Kaipu, Huafeng giữ riêng, không gộp vào Wudong / Kaixun / Weichai.
- Tên hãng mới (Yunnei, Xinchai, Kaipu, Nianfeng, Hatz, Wartsila, Jenbacher…) KHÔNG thêm vào ENGINE_BRANDS / ALT_BRANDS (thêm thì đổi cách đọc mọi bảng).
  - Các tên này không cho xuất xứ: `originOf` / `groupOf` / `brandOf` / `madeOf` y như khi chưa có hãng (không đoán Trung Quốc hay nước ngoài).
  - Tên đã có trong danh sách hãng (Stamford, Leroy-Somer, Scania, FPT, MWM, Honda, Caterpillar…) cho xuất xứ như mọi hãng.

**Số đo**
| Đo | Kết quả |
|---|---|
| "(chưa rõ hãng)" trong `build()` toàn `cn/` | động cơ 1.455 → **1.222** (−233); đầu phát 2.415 → **2.029** (−386) |
| verify.mjs | 436 bản ghi, **0 lỗi**; one-source 0 lỗi (28 "lưu ý: danh mục chưa rõ hãng của khoá LSA462L9" hết, vì khoá nay có Leroy-Somer) |
| test | suppliers 2.461 / 0 lỗi (2 bỏ qua); web node 238 / 0 lỗi; spec-norm 207 / 0; `quality.mjs --check` không xấu đi |
| check-all (configmatch 21 gói / 24 lượt, tải 08/12 10:29Z) | bản chuẩn BĐK, TSV, JSON của `ctl-hsmt-c/check-all.mjs` **giống từng byte**; thêm: mọi lá check mọi phần (4.934 lá, 90 cấu hình) + hạng + điểm giống từng byte |
| top 30 (`do-gop.mjs`, 875 gói / 995 lượt, cùng bidhist 10:29Z) | **255 lượt đổi**; 281 dòng vào / 279 dòng ra (cả hai bên 0 lượt lỗi) — giải thích ở dưới, đủ từng dòng trong `model-makes-top30.tsv` |
| cờ `maker` bản chuẩn (`isPartMaker`) | 0 khoá đổi (đã sửa để hãng ghi đúng tên tiếng Trung của chính NCC vẫn là "hãng của NCC") |

**Câu cần Khoa quyết (đề xuất kèm theo):**
1. Xuất xứ của tên hãng mới. Hiện tên mới không cho xuất xứ.
   - Đề xuất: giữ như vậy. Nếu Khoa muốn, mở PR riêng thêm các tên nước ngoài vào ENGINE_COUNTRY / FOREIGN_ENGINE, mỗi tên kèm nguồn nước: Hatz DE, Wartsila FI, Jenbacher AT, VM Motori IT, JCB GB, Briggs & Stratton US.
2. Easternlion (87 đầu phát, eastern-lion-fuan vai `alternator_maker`) hiện tính là hãng thật, không phải nhãn riêng.
   - Khoa 20/11 đã coi đầu phát EL là "tự gắn nhãn" (`OWN_BRAND_ALTS`). Đề xuất: giữ là hãng thật, vì NCC đúng vai hãng đầu phát.
   - Khoa muốn coi là nhãn riêng thì chỉ cần thêm cờ cho mục.
3. longkai-power LK224F ← Stamford: nguồn ghi "| STAMFORD | LK224F", nhưng LK… là tiền tố mã của chính longkai. Đề xuất: giữ theo nguồn; Khoa thấy sai thì bỏ mục.

---

## Cách làm
1. Lấy 627 mục mức A + B của `gan-hang-2.tsv`: động cơ A 153 / B 82, đầu phát A 151 / B 241. Với từng mục, tìm LẠI dòng trên tệp nguồn của từng NCC nguồn, không dùng số dòng hay câu trích của tsv.
   - Có mã: 1–4 từ liền nhau trong cùng ô cho đúng khoá `keyOf`, hoặc chuỗi mã không dính chữ Latin / số hai bên ("发动机型号：KM292FE").
   - Mức A: hãng cùng dòng (dòng không có hãng khác cùng phần). Hoặc ô cột "发动机品牌 / 油机品牌 / 柴油机品牌 / Engine Brand" có nhãn ở tiêu đề phía trên. Hoặc dòng nhãn "制造商 / Manufacturer / Brand" trong ±3 dòng (tờ shanhua, winco, green-power "REHLKO" dưới "Brand and model").
   - Mức B: NCC đúng vai `engine_maker` / `alternator_maker` và tên hãng là tên / nhãn của chính NCC. Hoặc ô tiêu đề cột cùng chỉ số (long-gen "Stamford").
   - Bỏ dòng URL / Accessed / From và dòng `<title>` của trang (mức tên trang).
2. Ghép kết quả vào `MODEL_MAKES_LIST` bằng script, sau đó đọc lướt từng câu trích mức A: bỏ LT420, 184J, 274K.
3. Áp ở `finish()` của `build()`: sau `makeException` / `keptMakes`, chỉ khi `kept.makes` rỗng. Đầu phát khoá theo NCC (`nenjo-generator|HJI…`) chỉ nhận mục của chính NCC đó.

## Dòng đổi ở top 30 (đủ trong `model-makes-top30.tsv`: lượt, chiều, hạng / điểm cũ ↔ mới, NCC, khoá, hãng trước → sau, lý do)
- **Vào 281:**
  - 265 dòng của khoá vừa có hãng. Lý do là `candidates` cộng 60 điểm "có hãng" (`config-bot.mjs` `realMake`). Có thêm 300 khi HSMT nêu hãng (FPT 6 dòng) và 80 cho đầu phát hãng HSMT nêu (Leroy-Somer 3).
    - Theo hãng: Xinchai 175, Yunnei 48 (8 dòng kèm đầu phát Easternlion), Yangdong 9, 无锡动力 7, FPT 10, Ricardo 3, Kaipu 2, Kubota 1, Leroy-Somer 3.
    - Caterpillar C7.1 (4) và Scania DC09 / DC16 (3) mới vào tập ứng viên của gói G7 / G7EU, vì xuất xứ nay là "khác" (trước đó là null).
  - 16 dòng không đổi điểm được kéo lên do chọn tuần tự có trần (4 dòng mỗi NCC, 2 mỗi động cơ, trần mỗi hãng, nhóm "?", luật B).
    - Ví dụ IB2300307974: wintpower WD129D11 (无锡动力, 173 → 233) chiếm chỗ của wintpower 1106A70TG1, nên sanq 1106A70TG1 lên hạng 5.
- **Ra 279:** đều bị đẩy, điểm giữ nguyên. Trong đó 5 dòng có đầu phát vừa có hãng (Easternlion 3, Werna 2): hãng đầu phát không cộng điểm, trừ khi HSMT nêu hãng.
- **Đổi chỗ trong top 30:** 2.257 dòng. 90 dòng đổi điểm, cùng các nhóm +60 / +80 / +360 ở trên (Kubota 31, Yunnei 26, Xinchai 25, Baudouin 3…). Số còn lại chỉ dời hạng.
- Nhãn riêng (RAYWIN, 康姆勒): 0 dòng đổi sau khi tính như chưa rõ hãng. Bản đo trước sửa có 6 dòng RAYWIN vào nhờ thoát trần nhóm "?", và 1 dòng rời gói G7 vì `groupOf` đọc tên hãng không lọc. Cả hai đã sửa.
- Xuất xứ đổi trong danh mục (`measure`):
  - 3M78 rời G7, vì nguồn yongcai ghi "3M78 Changchai"; trước đó G7 là nhờ mẫu mã.
  - Vào nhóm: Scania DC09 / DC16 (G7EU), Honda, Caterpillar C7.1, MWM ×4.
  - Deutz BF6M1015LA / BF6L914 / BFM3 (NO_GROUP) không vào nhóm.

## Bẫy
- `groupOf` đọc `e.makes` thẳng, không qua `entryMakes`: nếu không lọc `origin: false` thì tên mới bị `cnMade` coi là Trung Quốc và rời G7. Chỗ nào đọc tên hãng để ra nước đều phải lọc.
- `isPartMaker` so tên hãng với `names.en` / brands / id, không so `names.zh`. Hãng "hãng tự SX" ghi bằng đúng tên tiếng Trung của NCC (长松, 河柴) sẽ mất cờ `maker` của 21 khoá; đã thêm so đúng `names.zh`.
- Script kiểm lấy dòng URL đầu tệp hoặc dòng `<title>` làm "dòng nguồn" (jenbacher.com "J316 | … | Jenbacher"): phải bỏ, đó là mức tên trang.
- Test `catalog-luu-ncc` khoá danh sách `let` của module: `modelMakes` được thêm vào (bảng tra dựng lười từ hằng, chỉ `finish` gọi).

Script / dữ liệu đo (ở phiên, không commit): `verify.mjs` (kiểm nguồn), `splice.mjs`, `measure.mjs` (build gốc ↔ nhánh), `so.mjs` (top 30), `leafdump.mjs` (mọi lá check).
