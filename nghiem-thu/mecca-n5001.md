# mecca-n5001: đọc xi lanh / dung tích cả tờ catalog mecca-power n5001 vào modelFacts (16/12/2026)

**Kết luận:** PR nháp **#1812** (`mecca-n5001`, đầu `b1a0c245`, từ origin/main `1b9a4861`), không merge. CI `suppliers` + `server` xanh trên `b1a0c245`.
- `meccaTextRows` / `meccaTextFacts` đọc phần "Toàn bộ chữ của PDF" từ phải sang (khối lượng ← kích thước ← Gov. ← dung tích ← xi lanh). Chỉ ra fact `cyl` / `disp`.
  Mã động cơ KHÔNG đọc từ chữ PDF: lấy theo bản ghi catalog của dòng bảng đã kiểm n5001 (cùng trang, model, 4 số công suất, đúng chữ mã) hoặc của dòng web mecca.
- **Xi lanh** giữ chữ nguồn ("4L", "6/L", "12/V", "4L/TC", "6V/TCA"). spec-norm ra số + bố trí L / V cho 1.723 / 1.723 số. "/NA", "/TC", "/TCA" không đọc nghĩa. `catalog.js` không đổi.
- **Cột Gov. không đọc:** đã tìm cả 4.069 dòng, không có chú giải chữ viết tắt (trang 1–7 không có chữ). Fact "ECU" dòng 3138 (#1787) giữ nguyên.
- **Mã ghi khác** giữa dòng bảng / dòng web và chữ PDF (81 mục, 103 dòng chữ PDF) và **các dòng cùng động cơ ghi khác số** (6 mục) → cần xác nhận, không đọc, không chọn.
- 1.108 dòng chữ PDF có cột xi lanh (trang 8 G-Drive không có cột này):
  - **868 dòng đọc**: 669 theo bảng n5001, 199 theo dòng web;
  - 103 dòng cần xác nhận;
  - 137 dòng không ghép được dòng catalog nào nên không đọc.
- `modelFacts` (mọi NCC) main → nhánh: 218.825 → 220.548. **MẤT 0**, thêm 1.723 (862 xi lanh, 861 dung tích, 725 động cơ). Script so độc lập kiểm 1.723 / 1.723 số: số nằm đúng ô của dòng nguồn, dòng có ô mã của động cơ, dòng là dòng nguyên văn. Kết quả 0 lỗi.
- **Bản chuẩn** (11.764 doc): 3 doc động cơ đổi, chỉ trường `copy` của dung tích (6CTA8.3-G2, KTA50-G3, NTA855-G2A: `dispVoters` có sẵn gộp mecca với NCC cùng ô kích thước + dung tích); doc khác y từng byte.
- spec-diff: `catalog.js` / `spec-norm.js` / `conversions.js` không đổi, `build()` không đổi (0 bản ghi đổi). `verify.mjs` 439 bản ghi, 0 lỗi. Test mới `mecca-n5001.test.mjs` (6 ca).
- **Top 30** (`do-gop.mjs`, bidhist 16/12/2026 04:22Z, cùng `cn`, 1.129 lượt mỗi bên, 0 lượt lỗi). **0 dòng chưa giải thích.**
  - Top 30 đổi ở **56 lượt**: 102 vào (20 động cơ có số mới, 82 lên hạng, điểm không đổi) / 109 ra (86 động cơ có số mới, 23 bị đẩy hạng); 4 lượt bớt dòng, không lượt nào về 0.
  - `all` đổi ở 686 lượt: 2.670 dòng đổi điểm (2.115 dòng +16 = hai khoá mới, 555 dòng +8 = một khoá: luật `eKeys` 8 điểm mỗi khoá), 4 vào, **928 ra**. Mọi dòng đổi đều của động cơ có số n5001 mới.
  - 928 dòng ra đều do luật có sẵn đọc số mecca mới (probe `candidates` của nhánh, lý do từng dòng ở TSV):
    ngưỡng xi lanh 272, dung tích 234, cả hai 192; bố trí "xi lanh chữ V, HSMT yêu cầu thẳng hàng" 190 (mecca "10V" / "12V": 10V1600G10F, S12R-PTA, KTA38-G2E…); trần dung tích 40.
  - Nhiều nhất: 3TNV84TGGE 258 dòng / 32 lượt (mecca "3L/TC", 1.496 L ↔ HSMT ≥ 4 xi lanh / ≥ 1,7–2,5 L).

**Câu cần Khoa / điều phối** (đủ ở `cau-hoi/mecca-n5001.md`, không chặn):
- C1 Gov. "ECU" / "ECM" / "Elec" của n5001 (không chú giải) có đọc không? Đề xuất: giữ không đọc; nếu đọc thì làm việc riêng, quyết cả "ECU" ở trang web mecca.
- C2 Cột "Model (new)" trang Yuchai (41 khoá danh mục) có nhận số của dòng không? Đề xuất: nhận, làm việc riêng có đo.
- C3 81 mục / 103 dòng mã ghi khác (bảng catalog-pdf cắt đuôi mã: "BF6M1013EC G1" → "BF6M1013EC", "DC13 072A 02-11" → "DC13"). Đề xuất: việc riêng, sửa dòng bảng bằng ngoại lệ tường minh, có đo.
- C4 137 dòng không có dòng catalog nào. Đề xuất: giữ không đọc.

---

## Chi tiết

### SHA và cách đo
- origin/main `1b9a4861` (worktree tạm), nhánh `b1a0c245`. Code không đổi sau lần đo.
- Lấy từ CI (không chạy lại):
  - `suppliers` (verify + `node --test suppliers/*.test.mjs` + spec-norm test) xanh: https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49718804376/job/153157051718
  - `server` xanh: https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49718804389/job/153157051710
- Tự chạy (script tạm ngoài repo, không commit):
  - `modelFacts(build(cn), cn)` hai bên, mọi fact thành chuỗi `[khoá, key, NCC, n, line, label, value, rpm, sheet]` để so;
  - script so độc lập (tách dòng nguồn theo khoảng trắng, tự tìm ô kích thước, ô −3 = xi lanh, ô −2 = dung tích, dòng phải có ô `keyOf` = khoá động cơ);
  - `normFig` mọi fact mới;
  - `spec-standard.mjs --out` hai bên, `diff -r`;
  - `verify.mjs`;
  - `do-gop.mjs` hai bên cùng bidhist / cn. Lượt đầu bị dừng ở hạn 30 phút của tác vụ nền, lượt lại chạy từ đầu (dấu nhận dạng khác) và xong đủ 1.129 lượt mỗi bên;
  - probe: bản sao tạm của `do-gop.mjs` chỉ chạy 161 gói có dòng ra và in `ruled` + lý do. `all` của probe khớp lượt đo từng lượt.
- Không chạy `quality --check` (`catalog.js` / `spec-norm.js` không đổi; CI chỉ chặn PR sửa bộ đọc đó).

### Số thêm so với trước
- 118 cặp (động cơ, trường) trước đây không NCC nào có số; 1.268 cặp trước đây có số của NCC khác.
- 4 động cơ mà mecca đã có số khác ở trang web (18V2000G26F web 40.2 ↔ PDF 35.8; 16V2000G25 / G65 31.84 ↔ 31.8; 18V2000G65 35.82 ↔ 31.8): nay mecca ghi hai số, theo luật số đông có sẵn.
- 4 lượt top 30 bớt dòng: IB2400427929#3 30→29, IB2400470242#0 28→24, IB2500553750#0 29→28, IB2600438484#0 15→14.

### Bộ đọc
- Dòng tiêu đề có "Cylinder" + "Gov." / "GOV." gần nhất phía trên (cùng trang) là `head` của fact. Nhãn: "Cylinder" (xi lanh) và "L" (dung tích), như #1787.
- Trang có chữ "Model (new)" (17 trái / phải): ô mã là hai ô, ô đầu là "Engine Model". Không đọc mã "Model (new)" (câu C2).
- Ghép dòng bảng n5001: dòng chữ PDF ghi LTP kVA, LTP kW, PRP kVA, PRP kW = standby kVA, standby kW, prime kVA, prime kW của dòng bảng. Ô bảng phải là mã của chính bản ghi (`keyOf(ô) = e.key`): ô hai mã mà catalog tách thành hai bản ghi ("4Z2.3-G12/21", 16 dòng bảng) không cho số động cơ.
- Ghép dòng web mecca (lượt 2): `u.genset`, `u.power` (4 số), `u.model` = chữ ô mã của dòng chữ PDF, `keyOf(u.model) = e.key`, một khoá duy nhất.
- So giữa các dòng cùng động cơ: xi lanh theo chữ ("12L" ≠ "12V"), dung tích theo số ("14" = "14.0", mỗi fact giữ chữ của dòng nó).

### Cần xác nhận (TSV phần "dữ liệu", loại "cần xác nhận")
- Mã ghi khác dòng bảng n5001: 74 dòng bảng (96 dòng chữ PDF).
  - Deutz: "BF6M1013EC" ↔ "BF6M1013EC G1 / G2", "BFM3" ↔ "BFM3 G1/G2/G3", "BF6M1015C-LA" ↔ "… G1A", "TCD13.0" ↔ "TCD13.0 G1"…
  - Scania: "DC13" / "DC09" / "DC16" ↔ "DC13 072A 02-11"…
  - Perkins: "E93TAG1" ↔ "1706A － E93TAG1".
  - Cummins: "6KTAA25-G311" ↔ "6KTAA25-G31.1".
  - Doosan: "DP158CD-1" ↔ "DP158CD1".
- Mã ghi khác dòng web: 7 dòng (QSM11-G6 ↔ web KTA19-G2…, QSNT-G3 ↔ QSZ13-G7, "4008-TAG2" ↔ "4008TAG2A", "TCD 8.7" ↔ "P126TI-II", "SP344CC" ↔ "BF4M2012C G1", "BFM3T G2" ↔ "BFM3T", "BFM3C G1" ↔ "BFM3C").
- Các dòng cùng động cơ ghi khác số: 4006-23TAG2A / 3A dung tích 22.9 (dòng 1976 / 1978) ↔ 22.6 (2125 / 2127); 4012-46TWG2A / TWG3A / TAG2A xi lanh "12L" (1988–1992) ↔ "12V" (2131–2135); Cursor16TE1W dung tích 15.9 (3684) ↔ 12.9 (3722).

### Top 30
- TSV phần "top30": mọi dòng vào / ra top 30 và mọi dòng `all` đổi, kèm giải thích.
- TSV phần "all-ra": luật loại + lý do `candidates` của từng dòng ra.
- "Bị đẩy hạng" = điểm của dòng y như main, dòng của động cơ khác vào / ra theo trần mỗi động cơ / NCC.
