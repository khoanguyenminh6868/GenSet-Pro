# Tỉ số nén của 1104C-44TAG2 / TAG1 (khoá `1104C44TAG2`, `1104C44TAG1`), 30/11/2026

**Phạm vi:** việc KIỂM TRA CHỈ ĐỌC, không sửa mã, không mở PR mã. Đọc trên `origin/main` c41e3fd0 (ngoại lệ weiman-fujian 25/11 đã nằm trong `ROW_EXCEPTIONS`), toàn bộ `suppliers/cn/*.json` (436 tệp, bỏ `status: incomplete`), qua `CAT.build` / `CAT.fromSupplier` (`web/catalog.js`) + `SN.normalizeRecord` (`web/spec-norm.js`) + `modelFacts` / `comprFig` / `comprOff` / `sameCompr` / `roundCompat` / `majorityOf` / `majorityRound` của `suppliers/config-bot.mjs`. Không lấy mẫu: duyệt MỌI bản ghi `kind: engine` có khoá thuộc họ `1104C-44*` (236 bản ghi, 10 khoá), lọc ra các bản ghi có ô `compr`. Không đăng nhập, không tải gì từ internet.

## 1. Mọi giá trị tỉ số nén danh mục đang đọc

Chỉ có hai khoá mang ô tỉ số nén. Khoá `1104C44TAG3` KHÔNG tồn tại trong danh mục (`1104C44TG3` là mã TG3, khác động cơ, không có ô tỉ số nén). Các khoá gần khác (`1104C44TG2`, `TG3`, `G1`, `G2`, `TAG`, `TAG2★`, `TG`, `TG1`) không có ô tỉ số nén trong bảng NCC; riêng `1104C44TAG` (họ, xem mục 2) có 1 số từ tờ hãng.

Cột "bảng" = chỉ số bảng trong `specTables` của tệp `cn/<NCC>.json`; `n` = số nguồn, tệp `suppliers/sources/<NCC>/<n>.md`. "Đọc ra" = `normalizeRecord(...).num` (đơn vị trống, không `missing`) và `comprFig` cho cùng số. Cột "Chữ nguồn" đã đối chiếu với tệp `.md` (số dòng của tệp).

### 1104C44TAG2 (167 bản ghi, 9 bản ghi có tỉ số nén của 7 NCC)

| NCC | n | bảng | Chữ nguồn (tệp .md, dòng) | Đọc ra |
|---|---|---|---|---|
| depco-power | 2431 | 435 | `\| Cyle \| 4 Staoke \| Compression ratio \| 18.23:1` (137) | 18.23 |
| fdk-energy | 1086 | 94 | `\| Compression Ratio \| 18.23:1` (48) | 18.23 |
| genlitec | 1016 | 115 | `\| Compression Ratio \| 18.3:1` (75) | **18.3** |
| powerpack | 178 | 77 | `\| Compression Ratio \| \| 18,2 : 1` (67) | 18.2 |
| shanhua | 1018 | 58 | `\| 压缩比 Compression ratio \| 18.2:1` (70) | 18.2 |
| weiman-fujian | 111 | 12 | `\| WT-P110 \| 80 \| 100 \| 88 \| 110 \| 1104C-44TAG2 \| 90 \| 100 \| 205 \| 22.6 \| 4×105×127 \| 4.41 \| 18·2 :1 \| TC \| More data` (72) | 18.2 (ô "18·2 :1", NGOẠI LỆ Khoa 25/11: `fixspec` → "18.2 :1", bản ghi mang `fixed.from = "18·2 :1"`) |
| weiman-fujian | 111 | 13 | `\| WT-P124 \| 90 \| 113 \| 99 \| 124 \| 1104C-44TAG2 \| 102 \| 112 \| 218 \| 26.9 \| 4×105 x 127 \| 4.41 \| 18.2 :1 \| TC \| More data` (115) | 18.2 |
| westinpower | 1147 | 174 | `\| Compression ratio \| 18.2 : 1` (47) | 18.2 |
| westinpower | 1148 | 175 | `\| Compression ratio \| 18.2 : 1` (47) | 18.2 |
| westinpower | 1149 | 176 | `\| Compression ratio \| 18.2 : 1` (47) | 18.2 |

(westinpower 1147/1148/1149 là ba tờ datasheet TP110T / TP110L / TP110Z của cùng một NCC: tính MỘT nguồn NCC khi bỏ phiếu theo NCC. weiman-fujian 111 có hai bảng cùng một trang: một NCC.)

Tổng theo NCC: **18.2 = 4 NCC** (powerpack, shanhua, weiman-fujian, westinpower); **18.23 = 2 NCC** (depco-power, fdk-energy); **18.3 = 1 NCC** (genlitec n1016).

Tệp nguồn có đúng mã `1104C-44TAG2` trong cùng nguồn (đã grep): depco-power/2431 dòng 53, 67, 108; fdk-energy/1086 dòng 13, 30, 43; genlitec/1016 dòng 51 (`| Engine Model: | 1104C-44TAG2`); powerpack/178 dòng 61; shanhua/1018 dòng 43; weiman-fujian/111 dòng 72, 115; westinpower/1147 dòng 28, 42.

### 1104C44TAG1 (54 bản ghi, 3 bản ghi có tỉ số nén của 2 NCC)

| NCC | n | bảng | Chữ nguồn (tệp .md, dòng) | Đọc ra |
|---|---|---|---|---|
| depco-power | 2433 | 437 | `\| Cyle \| 4 Staoke \| Compression ratio \| 18.23:1` (137; mã `1104C-44TAG1` ở dòng 53, 67, 108) | 18.23 |
| weiman-fujian | 111 | 12 | `\| 64 \| 80 \| 70 \| 88 \| 1104C-44TAG1 \| 72 \| 79 \| 211 \| 18.6 \| 4×105×127 \| 4.41 \| 18·2 :1 \| TC \| More data` (71) | 18.2 (ô "18·2 :1", ngoại lệ Khoa 25/11 như trên) |
| weiman-fujian | 111 | 13 | `\| 72 \| 90 \| 79.2 \| 99 \| 1104C-44TAG1 \| 80 \| 89 \| 223 \| 22 \| 4×105 x 127 \| 4.41 \| 18.2:1 \| TC \| More data` (114) | 18.2 |

Theo NCC: 18.2 = 1 NCC (weiman-fujian), 18.23 = 1 NCC (depco-power). Không NCC nào ghi 18.3 cho TAG1.

Ghi chú về ngoại lệ weiman: `comprFig("18·2 :1")` = null (hai số 18 và 2), nên TRƯỚC ngoại lệ ô này là "giá trị không đọc được" và `comprOff` trả null ngay; sau ngoại lệ ô đọc là 18.2. Với TAG1 điều này đổi kết quả (luật tỉ số nén chạy được, mục 3). Với TAG2 ngoại lệ không đổi kết quả cuối vì genlitec 18.3 vẫn chặn.

## 2. Tờ hãng Perkins trong repo

Không có `suppliers/datasheets/perkins*.json` (thư mục `datasheets/` không có tệp nào tên Perkins). Có `suppliers/cn/perkins.json` (role `engine_maker`, 179 bảng) và `suppliers/cn/perkins-wuxi.json` (11 bảng); nguồn ở `suppliers/sources/perkins/` và `suppliers/sources/perkins-wuxi/`.

**Không có tờ Perkins nào ghi tỉ số nén RIÊNG cho `1104C-44TAG1` hay `1104C-44TAG2`.** Đã grep `1104C-44TAG1` / `1104C-44TAG2` trong cả hai thư mục nguồn và hai tệp JSON; chỉ ba tệp có hai mã này, đều KHÔNG chứa chữ "compression" / tỉ số:

- `sources/perkins/1005.md` (PDF Caterpillar, "1104C-44TAG1 Electric Power Engines (1500 rpm và 1800 rpm)"): chỉ công suất. Ví dụ dòng 8: `| 1104C-44TAG1 |  | Prime | 75 (101) | 72 (96) | 80 | 64`.
- `sources/perkins/5001.md` (perkins-power-selector.pdf): chỉ bảng công suất. Dòng 46: `| 1104C-44TAG1 | 72 | 79 | 64 | 80 | 71 | 89`; dòng 48: `| 1104C-44TAG2 | 90 | 100 | 81 | 101 | 90 | 112`; dòng 99: `| 1104C-44TAG2 | 102 | 112 | 92 | 114 | 101 | 127`.
- `cn/perkins.json` (hai bảng n1005, n5001 dựng từ hai tệp trên).

**Có tờ Perkins của HỌ "1104C-44TAG" (không phân TAG1 / TAG2)** ghi 18.2:1:

- `sources/perkins-wuxi/2008.md` (URL perkins.com …/1000002449.html, tiêu đề "1104C-44TAG Diesel Engines", "Product Specifications for 1104C-44TAG"), dòng 479 và 537: `| Compression Ratio | 18.2:1 18.2:1`. Đây là nguồn của fact duy nhất khoá `1104C44TAG` (`modelFacts`, NCC `perkins-wuxi`, `makerConst`, 18.2). Trong bảng: "Typical Electrical Output 80-126.5 kVA (64-101 kWe)", bore 105 mm, stroke 127 mm, 4.4 l (đọc từ tệp, không suy ra mã TAG1 / TAG2).
- `sources/perkins/113.md` và `sources/perkins/2007.md` (cùng trang 1000002449, truy cập khác ngày): cùng chữ "18.2:1" (dòng 479 / 537), NHƯNG bảng `n113` và `n2007` trong `cn/perkins.json` không giữ dòng Compression Ratio (đã lọc `compression` trong `rows`: rỗng), nên danh mục chỉ thấy số này qua `perkins-wuxi` n2008.
- Hai trang họ khác, KHÔNG phải TAG: `1104C-44TG` (`sources/perkins/112.md`, `perkins-wuxi/2009.md`): 18.2:1; `1104D-44TG` (`sources/perkins/114.md`): "18.2:1-19.3:1" (là động cơ 1104D, khác mã, không dùng được).

Các tờ họ này không nêu "TAG1" hay "TAG2" trong trang; việc coi tờ họ TAG là tờ của TAG1 / TAG2 là một nhận định của Khoa, tôi không suy ra.

## 3. Kết luận

**Căn cứ từng số của TAG2**

- **18.2** (và cách viết "18,2 : 1" của powerpack): 4 NCC trực tiếp ghi cho đúng mã `1104C-44TAG2` (powerpack, shanhua, weiman-fujian [ô thứ hai chính văn, ô thứ nhất qua ngoại lệ "18·2"], westinpower) + 2 NCC ghi 18.23 (depco, fdk) tương thích làm tròn với 18.2 → 6 NCC cùng nhóm. Tờ hãng: chỉ tờ HỌ 1104C-44TAG (perkins-wuxi n2008) ghi 18.2:1, không riêng TAG2.
- **18.23**: 2 NCC (depco-power, fdk-energy), một là trang bán hàng ghép, một là datasheet của chính NCC (fdk-energy n1086 tiêu đề "PERKINS MODEL:1104C-44TAG2"). Không tờ hãng.
- **18.3**: 1 NCC (genlitec n1016, "Datasheet: Download as PDF", dòng 75 `| Compression Ratio | 18.3:1`, cùng tờ ghi `Engine Model: 1104C-44TAG2`). Không tờ hãng ghi 18.3 cho bất kỳ mã `1104C-44*` nào (đã soát 18.x trong các tờ họ ở mục 2: toàn 18.2:1).

**Hai số có "cùng số đến độ làm tròn" không?** (chạy thật `config-bot.mjs`)

| cặp | `roundCompat` | `sameCompr` |
|---|---|---|
| 18.2 ↔ 18.23 | true (18.23 làm tròn 1 chữ số = 18.2, lệch 0,03 ≤ 1 %) | true |
| 18.2 ↔ 18.3 | false (cùng số chữ số thập phân, khác số) | false |
| 18.23 ↔ 18.3 | false (18.23 làm tròn = 18.2 ≠ 18.3) | false |

Vậy 18.3 KHÔNG cùng số với 18.2 / 18.23 theo luật hiện hành; 18.2 và 18.23 là cùng một nhóm.

**`majorityOf` / `comprChecks` / `comprOff` hiện xử lý mã này ra sao** (chạy hàm trên `facts.get("engine:1104C44TAG2")`, 8 fact `compr`, không fact `sheet`):

- `majorityOf` trên số thô theo NCC: `null` (18.2 có 4 NCC, 18.23 có 2 NCC, 4 < 3×2). `majorityRound` (gộp theo làm tròn): thắng 18.2, phiếu {18.2: 6, 18.3: 1}, nhóm [18.2, 18.23]. Lưu ý: `MAJ_KEYS = {cyl, disp}` (`config-bot.mjs` dòng 135): tỉ số nén KHÔNG đi theo số đông ở bước chọn ứng viên; hai hàm trên chỉ để nêu kết quả khi thử.
- `comprOff(facts, exact)`: **`null` với MỌI số HSMT trơ** thử (18.2, 18.23, 18.3, 18, 17.5, 19). Lý do: hai số 18.2 và 18.3 không `sameCompr` nên "nguồn mâu thuẫn" → rời `comprOff` (code ở `comprOff`: `vals.some(a => vals.some(b => !sameCompr(a, b)))` → `null`). Hệ quả: ở bước chọn ứng viên không có `-600` / `ruled: "compr"`.
- `comprChecks` gọi `comprOff` nên cũng không đổi: check tỉ số nén của mọi cấu hình dùng 1104C-44TAG2 giữ **"chưa rõ"** (không `not_met`, không `met`), kể cả HSMT trơ 17 hay 18.3.
- `makerSheetChecks` (so với tờ hãng): không áp, vì không có fact `sheet` / `makerConst` cho khoá `1104C44TAG2` (tờ họ nằm ở khoá `1104C44TAG`); luật cần tờ hãng của ĐÚNG mã.
- Kiểm trên số liệu thật nếu bỏ riêng ô genlitec 18.3: `comprOff(18.2)` → null (không loại), `comprOff(18.3)` → loại, tức luật sẽ chạy cho TAG2 như TAG1.

**Khoá 1104C44TAG1 hiện đã chạy luật** (3 fact: 18.23, 18.2, 18.2; mọi cặp `sameCompr`): `comprOff` null khi HSMT trơ 18.2 hoặc 18.23; loại / `not_met` khi HSMT trơ 18.3, 18, 17.5, 19. Đây là hệ quả của ngoại lệ weiman 25/11 (trước đó ô "18·2" không đọc được nên luật không áp).

**Khoá họ `1104C44TAG`** (chỉ 1 fact perkins-wuxi 18.2): `comprOff` loại khi HSMT trơ ≠ 18.2 (18.3, 18, 17.5, 19), null khi 18.2 / 18.23. Khoá này khác `1104C44TAG1` / `TAG2` trong danh mục, không tự áp cho hai mã kia.

## Các cách xử lý khả dĩ (KHÔNG chọn thay Khoa)

Khoa đã dặn: ca lẻ mâu thuẫn nguồn thì quyết ngoại lệ từng ca, không nới luật chung. Mọi cách dưới đây đều là ngoại lệ từng ca; không cách nào đụng `sameCompr` / `roundCompat`.

1. **Giữ nguyên (không làm gì).** TAG2 mãi "chưa rõ" với mọi HSMT trơ. Không loại oan cấu hình nào; cũng không bắt được cấu hình có động cơ TAG2 khi HSMT đòi một tỉ số nén khác hẳn (17, 16...). TAG1 vẫn chạy luật; TAG2 và TAG1 xử lý khác nhau dù cùng họ.
2. **Ngoại lệ bỏ riêng ô tỉ số nén của genlitec n1016** (`dropspec` `compr`, như các ca `bo-o-lech` / `ngoai-le-1006-182`, khớp theo NCC + n + mã + dòng nguyên văn nên tự hết hiệu lực khi nguồn đổi). Còn 18.2 / 18.23 (6 NCC) → `comprOff` chạy như TAG1: HSMT trơ 18.2 / 18.23 không loại; HSMT trơ 18.3 (hoặc số khác 18.2) bị loại `-600` ở bước chọn ứng viên và `not_met` ở bước chấm. Hệ quả: một cấu hình TAG2 có thể bị loại khi HSMT trơ 18.3, trong khi 1 NCC (genlitec) ghi 18.3 cho chính mã này; căn cứ để bỏ ô là "6 NCC khác + tờ hãng họ TAG ghi 18.2" chứ không phải lỗi hình thức của ô ("18.3" không phải sai dấu như "18·2").
3. **Ngoại lệ sửa số ô genlitec 18.3 → 18.2 (`fixspec`).** Cùng kết quả cuối như cách 2 nhưng ghi thành "sửa", khác với các ca `fixspec` hiện có (mất dấu chấm hoặc sai ký hiệu như "18·2"; ở đây "18.3" là số hợp lệ, không có hình học kiểm được cho tỉ số nén). Dễ bị đọc nhầm là nguồn ghi 18.2.
4. **Ngoại lệ gán tờ hãng họ `1104C-44TAG` (18.2:1, perkins-wuxi n2008) làm tờ hãng của TAG2** (và TAG1), bằng danh sách tường minh. Cơ chế gần nhất là `COMPR_SAME` (`config-bot.mjs` dòng 6257, hiện chỉ có `6M33G8D3/5` → `6M33G825/5`), nhưng `COMPR_SAME` chỉ GỘP THÊM fact của mã kia vào danh sách (thấy ở bước chọn ứng viên, dòng 2421), không ghi đè 18.3, nên một mình nó không đổi kết quả TAG2 (vẫn có 18.3 trong danh sách → `null`). Để tờ hãng thắng (`makerSheetChecks`, "mâu thuẫn mà đúng một tờ hãng → so chính xác") cần thêm đường tờ hãng mới cho TAG2 vì luật hiện nay đòi tờ nêu đúng một mã. Hệ quả: chấm theo tờ hãng 18.2, 18.3 của genlitec và mọi NCC khác số bị coi là sai; nhưng tờ họ không nêu "TAG2" và trang họ còn bao cả TAG1 (nhận định Khoa quyết, chưa có chữ trong tờ).
5. **Ngoại lệ cho cả họ 18.2 (cách 2 hoặc 4) kèm thêm vào `sameCompr` 18.2 ↔ 18.3 chỉ cho khoá này.** Trái lời dặn "không nới luật chung" nếu làm bằng luật; chỉ nêu để đủ: hệ quả là 18.2, 18.23, 18.3 đều "cùng số" nên mọi HSMT trơ 18.2 hay 18.3 đều không loại TAG2, và HSMT khác hẳn mới loại.
6. **Hỏi lại NCC / tải bản mới của genlitec n1016** (ngoài phạm vi kiểm tra này, không làm ở đây): xem tờ PDF gốc có ghi 18.3 hay 18.2 để biết là lỗi gõ của NCC hay số thật. Tôi không có dữ liệu để biết.

Các số liệu trên tái lập được bằng ba script tạm (không commit): nạp `cn/*.json` → `CAT.build` → `fromSupplier` / `normalizeRecord` / `modelFacts` → các hàm `config-bot.mjs`.
