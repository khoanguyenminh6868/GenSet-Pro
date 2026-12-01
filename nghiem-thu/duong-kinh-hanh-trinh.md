# Nghiệm thu: đường kính × hành trình ghi riêng (duong-kinh-hanh-trinh)

- Kết luận: luật chung `boreStroke` (web/catalog.js) ghép đường kính + hành trình ghi ở HAI cột kề nhau ("缸径 | 行程", "BORE (mm) | STROKE (mm)", "Bore | Storke", "Cylinders bore,mm | Piston stroke,mm") và HAI dòng nhãn liền nhau ("| Bore | mm | 90" + "| Stroke | mm | 105", nhiều cột thì từng cột) thành MỘT spec `bore` "d × s" như bảng một ô. Xong, chưa mở PR.
- Nhánh `duong-kinh-hanh-trinh`, đầu nhánh **f7d4569a** (đã gộp origin/main 155604fa = có #1294, #1290, #1296; gộp không xung đột; mọi số dưới đo lại trên main 155604fa, y hệt lần đo trên 86ae259a), đã push, CHƯA PR (còn #1295 / #1297 cùng sửa catalog.js).
- Bản ghi đổi (spec-diff git:origin/main ↔ nhánh, MỌI bản ghi): **872 / 65.000** (724 động cơ + 148 đầu phát mang chung số của dòng), 76 bảng, **19 NCC**; chỉ khoá `bore` đổi, đảo vai 0 → 0.
  - **511** bản ghi ∅ → có số (honny 168, zhengdian 147 gồm cả hoàn tất, victory 122, frs 65, wintpower 45, kente 44...).
  - **361** bản ghi trước chỉ có số đường kính ("170") nay thành cặp "170 × 220": số đường kính GIỮ NGUYÊN, chỉ thêm hành trình.
  - Giá trị cũ bị đổi / mất: **0** (script so từng bản ghi, không lấy mẫu: ngoài khoá `bore` mọi trường y gốc, chỉ khác thứ tự spec ở 28 dòng zhengdian n102).
- Hình học (π/4 × d² × s × z so dung tích của CHÍNH dòng), 724 bản ghi động cơ: khớp ≤ 5 % **315**, lệch > 5 % **7**, thiếu xi lanh / dung tích lít **402**. 7 dòng lệch đều là nguồn ghi sai (không bỏ, chỉ báo; mục 4).
- `build()`: 461 khoá động cơ đổi phiếu `bore`; **93** khoá lần đầu có đường kính × hành trình; `win` (đếm theo CHỮ) mới 10 khoá, MẤT 33 khoá (KTA38-G5 "159*159"… vì nhóm chữ "159 × 159" lớn lên; bẫy đếm theo chữ đã ghi ở CLAUDE.md); `candidates` đếm theo SỐ nên không theo `win` này.
- Cờ hình học `geoKeep` (config-bot): 243 khoá có thêm dòng kiểm được, nhưng luật chỉ chạy khi có cả dòng tốt lẫn dòng xấu → đổi thật ở **5 khoá**: YC6TD780L-D20 (5/2 → 6/2), 6135AZD1 (1/1 → 2/1), TBD226B-6D5 (0/1 → 1/1), PTAA20V-EG1345 / EG1480 (0/0 → 1/1, chỉ honny ghi). Dung tích tính từ d × s × z (`calcL`, khi không nguồn nào ghi dung tích): 152 → 159 khoá (+12M33D1450E310, QXK60-G3, QXK60-G4, L12V200ZLT-2, L20V190ZLT-2, MKWY490D, YC6TD840L-D31).
- Thử `candidates` 6 gói giả (550 kVA ≥ 14 L; 1500 kVA ≥ 40 L ≥ 16 xl; 100 kVA 6 xl ≥ 6 L; 30 kVA ≥ 2 L; 250 kVA ≥ 12 L; 700 kVA ≥ 29 L): top 30, điểm, `dropped` **giống hệt** main. KHÔNG đo toàn bộ.
- **Kỳ vọng đo top 30**: đổi rất ít; chỉ có thể ở gói mà (a) một trong 5 khoá `geoKeep` trên có số xi lanh / dung tích mâu thuẫn ở biên ngưỡng, hoặc (b) gói có "dung tích ≥ X" và ứng viên là 7 khoá `calcL` mới (có thể bị `ruled: disp` −600 nếu d × s × z < X). Không đổi luật điểm nào khác.
- Kiểm: `verify.mjs` 0 lỗi (436 hồ sơ); `quality --check` đạt sau khi cập nhật RIÊNG mục `bore` của baseline (mâu thuẫn đủ đơn vị 36 → 54, thiếu đơn vị 20,8 → 23 %: số mới đúng chữ nguồn, nguồn ghi khác nhau / không ghi đơn vị — mục 5); `spec-standard-check` 0 lỗi (rawNotInLine 0); sau gộp main: `node --test suppliers/*.test.mjs` 2.165 / 2.167 đạt (2 skip), `web/test` + `bot/test` 421 / 421. CHƯA chạy: CI (chưa PR), Playwright web.
- Test mới `suppliers/duong-kinh-hanh-trinh.test.mjs` (7 test, dòng thật + ca âm); sửa `dung-tich-cot-nham.test.mjs` (ca bdadl / fukangsi n129 / n2009 trước khoá "chỉ ô đường kính" = bẫy (2) chưa sửa của PR đó; nay là cặp).
- **Câu cần Khoa quyết** (đề xuất kèm theo):
  1. Lượt đi theo tiêu đề vẫn DỪNG ở cột đường kính (như cũ). Cho đi tiếp sẽ thêm dung tích 70, dầu 78, nước 78, kích thước 30, xi lanh 1, tốc độ 2 (7 NCC: victory, honny, frs, wintpower, kente, jichai, zhengdian). → Đề xuất: việc riêng, soát từng giá trị rồi mới mở.
  2. Inch trơn "Bore and Stroke: 5.67 x 6.5 in" (hipower, 19 bảng / 38 bản ghi): conversions.js chưa có in → mm. → Đề xuất: thêm công thức `mm_from_in` (1 in = 25,4 mm, định nghĩa) + spec-norm đổi; cần Khoa duyệt.
  3. Ô hai đơn vị "87.0 x 92.4 (3.43 x 3.64)" dưới "mm (in.)" (kubota 14), "110 mm / 132 mm (4,33in / 5,20in)" (agco 1): → Đề xuất: đọc phần mm như nguồn ghi, không quy đổi.
  4. Ô "xi lanh-đường kính×hành trình" ("3-90×95", "12×135×150"; changchai, cameo, jet, rise, huayuan, xinhengxin ~70 ô): → Đề xuất: đọc khi nhãn ghi đúng thứ tự ba thành phần.
  5. victory n114 (khối đã `DISP_285_TABLES` N2 bỏ dung tích): dòng WP4D100E200 / WP12D317E200 ghi 6 xi lanh 105 × 120 (số của động cơ khác), nay có `bore`. → Đề xuất: thêm `bore` vào dropspec của cùng khối.
- Báo cáo đầy đủ: mục dưới; TSV: `duong-kinh-hanh-trinh.tsv` (872 bản ghi đổi + hình học), `-build.tsv` (461 khoá), `-dang.tsv` (429 bảng theo dạng ghi). Script đo: `dau-vao/duong-kinh-hanh-trinh/`.

---

## 1. Điều tra dạng ghi trên TOÀN `suppliers/cn` (436 hồ sơ, mọi bảng)

Dòng có nhãn đường kính / hành trình (Anh, Trung, Việt, khác): `survey.mjs` (theo dòng), `survey2.mjs` (giá trị ô của nhãn một ô), `forms.mjs` (theo bảng, cũ ↔ mới).

| Dạng | Bảng / NCC | Bộ đọc main | Nhánh |
|---|---|---|---|
| Một ô, nhãn "Bore × Stroke" / "缸径*行程" / "Bore/Stroke" / "孔径x行程" (dòng: 1.820 + 172 không "\|", tiêu đề cột: 282 bảng / 50 NCC) | ~1.900 bảng / 73+50 NCC | đọc (8.073 spec) | như cũ |
| Giá trị một ô không nhận: 204 / 2.249 ô | | | |
| · "xi lanh-d×s" ("3-90×95", "2-88*72", "12×135×150", "4-102-118") | ~70 ô / 6 NCC | không | không (câu 4) |
| · d×s mm + inch trong ngoặc (kubota "mm (in.)", agco, gfe) | ~19 ô / 3 NCC | không | không (câu 3) |
| · inch trơn (hipower "5.67 x 6.5 in") | 19 ô / 1 NCC | không | không (câu 2) |
| · ô vỡ / ô khác lọt (camda "Compression Ratio", liangdi, leton "130*163/127*165...", ronsun "(Typical)", gfe "......", aosif "114 \| mm × 145", westinpower "84 \| mm ×100 mm") | ~95 ô | không | không (ngoài phạm vi: nhiều số / bố cục ô vỡ) |
| Hai cột tiêu đề kề nhau "缸径 \| 行程", "BORE \| STROKE", "Bore \| Storke" | 51 bảng / 14 NCC, 922 bản ghi | 0 cặp (chỉ ô đường kính hoặc dừng) | **807 cặp** |
| Hai dòng nhãn liền nhau, một cột | 249 bảng / 14 NCC | 125 cặp (powerpack: luật cũ "Bore"/"Stroke" trơn của tờ dọc) | 186 cặp |
| Hai dòng nhãn liền nhau, nhiều cột | 45 bảng / 8 NCC | 0 | 4 (koten n139); yangdong n109 7 số ↔ 4 số: không ghép |
| Hai dòng không liền (PDF hai cột xen dòng) | 25 bảng / 4 NCC | 0 | 0 (hosem n1001, koten n1028: cố ý không ghép) |
| Tờ "nhãn：giá trị" không "\|" (hechai, hengke, hengtong) và tờ hai đơn vị "4.1 in 105 mm" (cat-tianjin, fg-wilson, perkins-wuxi) | ~59 bảng | cả tờ không ra thông số nào | như cũ (không phải lỗi riêng của đường kính) |
| Tiêu đề gộp "缸径/行程 (mm)" + hai ô con dưới | 0 bảng tìm được | — | — |

Nhãn âm tìm được trong cn/: "4 Stroke", "四冲程", "Engine Type \| 4-stroke diesel", "Intake Stroke (mm)" (gtl n105). Không có "Bore" của ống xả / hành trình bơm trong cn/: test dùng nhãn dựng (ghi rõ).

## 2. Luật (web/catalog.js)

- `boreOnly(nhãn)`: có bore / 缸径 / cylinder diameter, KHÔNG có chữ hành trình, không ratio / 比 / pipe / exhaust / 管 / bearing / valve / pump, không inch / cm.
- `strokeOnly(nhãn)`: stroke / storke / strock / stoke / 行程 / 冲程, KHÔNG chữ đường kính, không số kỳ (2 / 4 / two / four / 二 / 四 / 数 / no. of / cycle), không intake / exhaust / compress / power / pump / inject / valve / 进气 / 泵…, không inch / cm.
- `boreStroke(nhãn d, ô d, nhãn s, ô s)`: hai ô đều MỘT số 2–3 chữ số, có thể kèm "mm"; cả hai 50–400; giá trị "d × s" (+ " mm" khi một trong hai ô / ô đơn vị ghi mm), nhãn "nhãn d × nhãn s" (spec-norm đọc thứ tự + đơn vị từ nhãn), `joinedCells` = hai ô nguyên văn. Không thoả → như cũ.
- Ba chỗ gọi: `lined` (tiêu đề cùng độ rộng dòng; cột hành trình ngay sau cột đường kính), `walkedSpecs` (gặp nhãn đường kính hoặc hành trình từ phía nào cũng được; ô bạn không được là ô động cơ / đầu phát; sau đó DỪNG như cũ), `fromLabelTable` (dòng hành trình NGAY dưới dòng đường kính, số giá trị bằng nhau, mọi cột ghép được hoặc không cột nào).
- `suppliers/spec-standard.mjs`: `sp.joinedCells` → `rawJoined` (kiểm từng số có trong bảng, như ô ghép của tờ dọc).
- Đơn vị: không đoán. Ô / nhãn / ô đơn vị ghi mm → mm; không ghi ở đâu (honny "缸径 | 行程", sanq, kente / wintpower đơn vị ở dòng tiêu đề thứ ba) → spec-norm `missing: unit` y như bảng một ô không ghi đơn vị (343 / 872 bản ghi). Inch: không đọc (câu 2, 3).

## 3. Kiểm trên mọi bản ghi

- `node suppliers/spec-diff.mjs git:origin/main .`: 65.000 → 65.000, khác 872, chỉ cũ 0, chỉ mới 0, `{"bore đổi":361,"bore thêm":511}`, đảo vai 0 → 0, "Chưa đọc được" không đổi dòng nào.
- `check.mjs` (so từng bản ghi, specs không kể thứ tự): 361 "hoàn tất" (số đường kính cũ = số đầu của cặp mới), 511 "thêm", 0 khác.
- Lần thử đầu cho lượt đi đi tiếp sau cặp: +70 dung tích, +78 dầu, +78 nước, +30 kích thước, +1 xi lanh, +2 tốc độ → đã chặn (câu 1).

## 4. Hình học dòng mới (lệch > 5 %, nguồn ghi; không bỏ)

| NCC | n | model | d × s | xi lanh | ghi (L) | tính (L) | lệch |
|---|---|---|---|---|---|---|---|
| honny-dongguan | 102 | PTAA20V-EG1345 | 135 × 145 | 16 | 42 | 33,21 | 20,9 % |
| honny-dongguan | 102 | PTAA20V-EG1480 | 134 × 145 | 16 | 42 | 32,72 | 22,1 % |
| zhengdian-zhengzhou | 102 | SC5D160D | 114 × 135 | 4 | 8.27 | 5,51 | 33,4 % (6 xi lanh mới ra 8,27) |
| zhengdian-zhengzhou | 102 | 6135JZD | 135 × 140 | 6 | 12.88 | 12,02 | 6,6 % (135 × 150 ra 12,88) |
| zhengdian-zhengzhou | 106 | NT6135ZLDU2 | 135 × 168 | 6 | 16 | 14,43 | 9,8 % |
| zhengdian-zhengzhou | 106 | T6138ZLDU | 138 × 168 | 6 | 16 | 15,08 | 5,8 % |
| zhengdian-zhengzhou | 109 | TAD940GE | 120 × 130 | 6 | 9.36 | 8,82 | 5,8 % |

(+2 bản ghi đầu phát honny cùng dòng.) Các dòng này nay `SN.selfCheck` = xấu → spec-value-check / quality coi là dòng tự mâu thuẫn; `geoKeep` chỉ tác động khi khoá có cả dòng tốt (mục 6).

## 5. `build()` và quality

- 461 khoá đổi phiếu `bore` (`-build.tsv`): 93 khoá lần đầu có; 325 chỉ thêm phiếu; 10 khoá có `win` mới (S6R-PTA, S12R-PTA, S16R-PTA…: 170 × 180 / 170 × 220 nay ≥ 3 NCC), 33 khoá MẤT `win` chữ vì cách viết "×" tách phiếu khỏi "*" (`tally` đếm theo chữ). Không khoá nào đổi `win` sang số khác.
- quality "mâu thuẫn hằng số", bore đủ đơn vị 37 → 54 model: số mới đúng chữ nguồn, lộ mâu thuẫn NCC sẵn có: zhengdian ghi 135 × 155 / 138 × 158 cho 12V135 / T12V138 (xinzhengfa, taihai ghi 135 × 150), victory n114 105 × 120 cho WP4D / WP12D (câu 5), jianghao / sanq chép số YC6C 200 × 210 cho YC6TD840L-D20, bdadl / fukangsi S6R-PTA 170 × 220 ↔ jianghao 170 × 180… Baseline: chỉ sửa khoá `bore` (n 8.474 → 9.096, unit 20,8 → 23, stroke 5,1 → 1,1; conflicts 36 / 53 → 54 / 78); chạy `--write-baseline` nguyên bộ sẽ đổi 60+ khoá khác (baseline main đã cũ) nên KHÔNG dùng.

## 6. Tác động `candidates` (config-bot)

- Đường kính × hành trình đi vào `candidates` ở hai chỗ: `calcL` (dung tích = π/4·d²·s·z khi KHÔNG nguồn nào ghi dung tích, cần d, s đơn vị mm và xi lanh; so `hints.minDisp` → `ruled: disp` −600) và `geoKeep` (dòng tự mâu thuẫn rời lá phiếu xi lanh / dung tích khi khoá có cả dòng tốt và dòng xấu).
- `calcL`: 152 → 159 khoá (7 khoá mới ở trên). `geoKeep`: 5 khoá đổi trạng thái (YC6TD780L-D20, 6135AZD1, TBD226B-6D5, PTAA20V-EG1345, PTAA20V-EG1480); 238 khoá khác chỉ thêm dòng tốt khi chưa có dòng xấu → không tác dụng.
- `cand.mjs` chạy `candidates` trên main ↔ nhánh, 6 gói giả (đầu báo cáo): top 30, điểm, dropped giống hệt.
- Kỳ vọng lượt đo top 30 của điều phối: số lượt đổi rất nhỏ, chỉ ở gói chạm 12 khoá kể trên; nếu đổi khác ngoài các khoá này thì là lỗi, báo lại.

## 7. Chưa làm / bị chặn

- Chưa PR (theo brief). Chưa chạy CI, Playwright. Không bị chặn quyền.
- Script đo (`dau-vao/duong-kinh-hanh-trinh/`) dùng đường dẫn tuyệt đối của phiên cloud (`/home/user/GenSet-Pro`); đổi đường dẫn khi chạy lại.
