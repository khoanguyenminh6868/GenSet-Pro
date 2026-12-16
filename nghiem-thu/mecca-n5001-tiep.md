# mecca-n5001-tiep: mecca-power n5001 C2 (mã "Model (new)") + C3 (mã bị bảng cắt đuôi) — 16/12/2026

**Kết luận:** xong. PR nháp **#1823** (nhánh `mecca-n5001-tiep`, đầu `2a6506c0`, base main `93c8cbb1`), không merge. CI trên `2a6506c0` xanh hết: suppliers, server, spec-diff, web, to-may-loc, khong-cat-chu.
- **C3:** ngoại lệ tường minh `MECCA_N5001_SUA` (`web/catalog.js`, `setmodel` + `pageTitle`) cho **68 dòng bảng**, kèm **77 dòng chữ PDF nguyên văn**. Bản ghi mang mã như in:
  - Deutz: "BF6M1013EC" → "BF6M1013EC G1", "BFM3" → "BFM3 G3";
  - Scania: "DC13" → "DC13 072A 02-11" / "DC13 507A 300";
  - Perkins: "E93TAG1" → "1706A － E93TAG1";
  - Cummins: "6KTAA25-G311" → "6KTAA25-G31.1";
  - Doosan: "DP158CD-1" → "DP158CD1".
  Không nới luật bộ đọc. `meccaTextFacts` so ô chữ PDF với mã như in.
- **Vẫn cần xác nhận, không chọn** (C3):
  - 6 dòng bảng Scania mà các dòng chữ PDF cùng model + công suất in HAI mã khác nhau: MC500S, MC535S, MC550S DC13; MC660S DC16; MC330S, MC360S DC09;
  - 8 dòng web ghi động cơ khác chữ PDF: QSM11-G6 ↔ KTA19-G2…, QSNT-G3, 4008-TAG2, BFM3T G2, BFM3C G1, TCD 8.0, TCD 8.7, SP344CC;
  - 6 động cơ mà các dòng ghi khác số: giữ như #1812.
- **C2:** dòng Yuchai đã ghép (mã "Engine Model" kiểm được) cho số cả mã cột "Model (new)" CÙNG dòng.
  - 72 dòng → 144 fact. Vào `modelFacts` 57 fact / 29 khoá danh mục; YCT16660-G31 chỉ thêm xi lanh vì dung tích đã có.
  - 12 / 41 khoá danh mục không nhận số vì dòng không ghép được (nhóm C4, giữ không đọc). Ô "/" không phải mã.
- **modelFacts** (mọi NCC): 222.544 → 222.755. **Mất 0**, thêm 211 (106 xi lanh, 105 dung tích, 86 khoá): C3 154 fact / 57 khoá, C2 57 fact / 29 khoá.
  - Script so độc lập: **211 / 211** số nằm đúng ô (xi lanh ô −3, dung tích ô −2 trước kích thước) của dòng nguồn nguyên văn.
  - C3: dòng có mã in đúng khoá, có đúng một dòng bảng cùng trang + model + 4 số công suất, mọi dòng cùng nhóm in một mã. C2: dòng đó đã đọc ở main.
- **Bản ghi mecca trước ↔ sau:** đúng 68 bản ghi n5001 đổi `model` / khoá (6KTAA25-G31.1, DP158CD1 giữ khoá, chỉ đổi chữ); mọi trường khác và mọi bản ghi khác y nguyên. spec-diff: 88.290 bản ghi, 68 đổi, 0 mất, 0 thêm, đảo vai 0 → 0, chuẩn hoá 0. `verify.mjs` 0 lỗi.
- **Bản chuẩn** (11.803 → 11.799 doc):
  - 31 doc động cơ chỉ đổi danh sách `suppliers`: mecca rời khoá cắt đuôi, vào khoá đầy đủ;
  - 5 doc khoá chỉ-mecca mất: BFM3, E93TAG1, E93TAG2, TCD12.1, TCD13.0;
  - 1 doc mới: DC13 507A 625;
  - doc tổ máy mecca: 1.615 → 1.581 cấu hình. 55 cấu hình cũ, 21 mới, 38 đổi `engine_model`; 34 cấu hình n5001 gộp vào cấu hình dòng web cùng tổ máy (vd MC176D@BF6M1013EC + MC176D@BF6M1013ECG1 → MC176D).
  - C2 không vào bản chuẩn (bản chuẩn không đọc fact `meccaTextFacts`, như #1812).
- **Top 30** (`do-gop.mjs`, bidhist 09:41:50Z, 990 gói, 1.129 lượt mỗi bên, 0 lỗi): **0 dòng chưa giải thích**.
  - Top 30 đổi ở **27 lượt**, 43 vào / 43 ra. Không lượt nào bớt dòng hay về 0.
  - `all` đổi ở 508 lượt: 2.178 ra, 1.530 vào, 402 đổi điểm.
    - 1.529 ra ↔ vào là CÙNG dòng mecca đổi khoá;
    - 649 dòng ra do luật có sẵn (lý do từng dòng ở TSV);
    - 402 đổi điểm đều của khoá có số n5001 mới (+16 / +8 = `eKeys`).
- **Sửa thêm ngoài brief** (do C3 gây ra): gỡ mục `MODEL_MAKES` "BFM3" → Deutz. Khoá BFM3 chỉ có từ dòng bảng cắt đuôi, test `model-makes` đỏ ở CI lần 1; danh sách 616 → 615. Danh mục / modelFacts y hệt bản đã đo.

**Câu cho Khoa** (`cau-hoi/mecca-n5001-tiep.md`, không chặn):
- C1: 6 dòng bảng Scania hai mã in. Đề xuất giữ cần xác nhận.
- C2: 12 mã "Model (new)" của dòng không ghép. Đề xuất giữ không đọc như C4.
- C3: tên như in "1706A － E93TAG1" (gạch toàn chiều rộng). Đề xuất giữ.

---

## Chi tiết

### SHA, cách đo, phép nào từ đâu
- Đo trên commit `66cf98b1` (commit đầu của PR). Commit sau `2a6506c0` chỉ gỡ mục `MODEL_MAKES` "BFM3" (khoá không còn) và sửa số của test: `modelFacts` + bản ghi mecca dựng lại y từng byte (tự chạy), nên số đo dùng được cho đầu nhánh.
- **CI** (`2a6506c0`):
  - suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49782788721/job/153370061846 (verify, `node --test suppliers/*.test.mjs`, `quality --check` vì `catalog.js` đổi);
  - spec-diff https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49782788655/job/153370062054;
  - server, web, to-may-loc, khong-cat-chu xanh.
- CI lần 1 (`66cf98b1`): suppliers đỏ đúng 1 test (`model-makes.test.mjs` "dữ liệu thật … BFM3: không có khoá"). Đã sửa ở `2a6506c0`.
- **Tự chạy** (script tạm ở scratchpad, không commit):
  - `modelFacts(build(cn), cn)` hai bên, mọi fact thành chuỗi để `comm`;
  - script so độc lập `ver.mjs` (tự tách dòng nguồn, không dùng `meccaTextRows`);
  - bản ghi mecca hai bên (khoá, n, model, tiêu đề, dòng, tổ máy, công suất);
  - `spec-diff.mjs git:origin/main .`;
  - `verify.mjs`;
  - `spec-standard.mjs --out` hai bên + so từng trường;
  - `do-gop.mjs` main `93c8cbb1` ↔ nhánh `66cf98b1`, cùng bidhist / cn;
  - probe lý do: bản sao `do-gop.mjs`, chỉ 127 lượt có dòng ra, in luật `ruled` của `candidates`.
- Không chạy `tab-to-may-so` (PR không đụng `to-may.js` / phần "Genset rows" của `spec-standard.mjs`).

### C3 — 68 mục (TSV phần `du-lieu`, loại "C3 sửa")
- Mỗi mục: [trang, dòng bảng nguyên văn, mã bảng, mã như in, [số dòng, dòng chữ PDF nguyên văn]…]. `pageTitle` khoá theo tiêu đề bảng (dòng bảng giống nhau ở trang khác không bị áp).
- Test `mecca-n5001-tiep.test.mjs` kiểm:
  - dòng bảng có đúng một lần ở đúng trang;
  - mỗi dòng chữ PDF đúng chữ ở đúng số dòng, cùng trang, cùng model + công suất;
  - ô mã = mã như in; mã như in mở / đóng bằng mã bảng (hay cùng khoá);
  - MỌI dòng chữ PDF cùng nhóm mà mã khớp mã bảng đều có trong mục (không bỏ sót dòng in mã khác);
  - bản ghi danh mục mang mã như in.
- Theo hãng: Scania 23 mục (DC13 15, DC16 5, DC09 3), Deutz 40, Cummins 2 (6KTAA25-G31.1, -G32.1), Perkins 2, Doosan 1.
- Khoá đổi theo NCC khác: "BF6M1013EC G1" là khoá của 23 NCC, "DC13 072A 02-11" của 14 NCC, "1706A-E93TAG1" của 38 NCC. Dòng mecca từ nay theo số / luật của các khoá đó (xem top 30).

### Cần xác nhận còn lại (TSV `du-lieu`, loại "cần xác nhận")
- **Hai mã in** (6 dòng bảng): bảng catalog-pdf gộp hai dòng chữ PDF khác mã thành một dòng bảng (cùng model + công suất):
  - MC500S: 3757 "DC13 072A 02-13" ↔ 3819 "DC13 072A 02-12";
  - MC535S: 4 mã 02-72…02-75;
  - MC550S: 02-14 / 507A 500 / 02-13;
  - MC660S DC16: 093A 02-53 / 078A 02-41;
  - MC330S DC09: 02-13 / 02-12;
  - MC360S DC09: 02-14 / 02-13.
  Không chọn.
- **Dòng web khác mã** (8): như #1812, thêm "TCD 8.0" (dòng 2346). Trước đây dòng này nằm trong nhóm "cần xác nhận" của MC275D BF6M1015C-LA; nay dòng 2360 của nhóm đó đã đọc nên dòng 2346 đi lượt dòng web và cũng ra "cần xác nhận".

### C2 (TSV `fact-them`, loại "C2 Model (new)")
- 29 khoá danh mục nhận số. YCV2.5…, YCD4.2N60, YCA4.8…, YCB6.9…, YCA7.3TAA245-G20, YCMK10…, YCMJ12…, YCT16…, YCTD20…, YCTH28…, YCC40…, YCTD40TA1500 / 1680, YCTD52TA2510, YCC105TA3300 / 4500 / 4900; YCT16660-G31 chỉ xi lanh.
- 12 khoá không nhận vì dòng không ghép (C4): YCD4.2T90-G20, YCMK10TAA285-G20, YCTD40TA1830 / 2000, YCTD52TA2270 / 2700, YCC80TA2700 / 3000, YCC105TA3000 / 3600 / 4000 / 4200.

### Top 30 (TSV phần `top30`, `all-ra-ly-do`)
- **Top 30 vào 43:**
  - 36 bị đẩy hạng (điểm y main);
  - 4 dòng động cơ có số mới: voltgent 6KTAA25-G32.1, byc YCTD40TA1500-G30 / YCTD20780-G31 / YCT16660-G31;
  - 3 dòng mecca đổi khoá: DC16 → DC16 078A 02-45 ×2, BFM3T → BFM3T G1.
- **Top 30 ra 43:**
  - 10 bị đẩy hạng;
  - 15 dòng có số mới: byc-power YC… 14, mpmc DC16 078A 02-45 1; đều bị loại theo luật ngưỡng xi lanh / dung tích;
  - 18 dòng mecca n5001: bị loại ở khoá mới theo luật có sẵn, hoặc còn trong `all` mà điểm thấp hơn.
- **`all` ra 649** (lý do từng dòng ở TSV):
  - 521 dòng mecca: khoá mới mang số của NCC khác (tỉ số nén, bố trí, dung tích) cùng số n5001 mới, nên luật loại có sẵn chạy:
    - compr 120;
    - cyl 77;
    - disp 39;
    - disp + cyl 36;
    - layout + compr 30;
    - layout 29;
    - maxDisp 28;
    - … (các tổ hợp khác ở TSV).
  - 128 dòng NCC khác, do số n5001 mới:
    - agg-fuzhou 82 (DC16 078A 02-45, DP158CD1: cyl / disp);
    - byc-power 39 (khoá C2 YCTD20… / YCT16…: cyl, maxDisp);
    - mpmc 7.
- **Đổi điểm của dòng mecca đổi khoá** (1.529 cặp): 239 cặp giữ điểm, 1.271 cặp lên điểm (khoá đầy đủ có nhiều khoá fact hơn), 19 cặp xuống điểm:
  - 14 dòng MC660S DC13 → DC13 507A 625: −44, vì khoá DC13 cũ có số của cgm-italia / powgen, khoá mới chỉ có số n5001;
  - 5 dòng BFM3 G3 / BF6M1013FC G3 / BF6M1015-LA GA: −196…−236, vì khoá mới mang điều tốc / nạp khí của NCC khác trái HSMT ("điều tốc Electronic, HSMT yêu cầu cơ khí", "nạp khí Naturally, HSMT yêu cầu tăng áp").
- Bị đẩy hạng = điểm y main; dòng khác vào / ra theo trần mỗi động cơ / NCC.

### Không làm
- C1 (Gov.), C4 (137 dòng không ghép).
- Không sửa `catalog-pdf.mjs`: ngoại lệ khớp dòng bảng nguyên văn nên còn hiệu lực khi chạy lại.
- Không thêm trường. Không merge.
