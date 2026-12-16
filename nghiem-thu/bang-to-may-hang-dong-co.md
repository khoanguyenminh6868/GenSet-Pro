# bang-to-may-hang-dong-co — bảng tổ máy của hãng động cơ không đọc ô đầu làm động cơ (C1 soat-googol-dong-co)

PR #1817 (nháp, base main) — nhánh `fix/bang-to-may-hang-dong-co`, đầu nhánh `4b4e819ffee900a34c44eec944c2518dc3ca61c2`, gốc `e3f1e5e8` (origin/main lúc làm).
1. KẾT LUẬN: ĐÃ SỬA đúng phạm vi brief. `web/catalog.js` `engineTable` thêm `setHeader`: một dòng tiêu đề có, NGOÀI ô đầu, một ô `ENGINE_LBL` và một ô `altTitle` khác → bảng tổ máy. Chỉ googol (n119 / n123 / n124) và wudong-wuxi (n105, hai bảng) đổi; zichai không đụng.
2. `fromSupplier` mọi NCC (439, so nguyên JSON từng bản ghi, không lấy mẫu): 88.118 → 88.170. googol −10 / +20, wudong-wuxi −42 / +84, 437 NCC khác 0 đổi — đúng số soát ước.
3. Giá trị mới (script tự viết, 104 / 104 bản ghi): `model`, `genset` (= ô đầu), `other`, mọi spec là ô nguyên văn của dòng nguồn; công suất đúng cột theo nhãn (googol "Standby (kW / kVA)" ô 1, "Prime" ô 2; wudong 常用功率 = prime KVA / kW ô 1–2, 备用功率 = standby ô 3–4). 0 lỗi, trừ 1 ca đúng luật có sẵn: WDE1500 nguồn ghi 备用 "1650 | 320" (kW / kVA ngoài 0,5–1,2) → mức standby bỏ, giữ prime 1500 kVA / 1200 kW (không đoán số).
4. `build()`: engines 7.341 → 7.302 (−49 khoá mã tổ máy GPDG… ×10, WD… / WDE… ×39; +10 khoá QTA12/16/20VEG…C; 42 khoá WD…TAD / TWD có thêm dòng nguồn); alternators 3.949 → 3.973 (+24 khoá WD274K … WD734J; 10 khoá GP…-4P thêm dòng googol); gensets 978, controllers 223 không đổi.
5. `modelFacts`: 5.816 khoá trước = sau, 0 khoá đổi (bản ghi mới chỉ mang kích thước / khối lượng cấp tổ máy).
6. Bản chuẩn (`spec-standard.mjs --out`, hai cây): 11.765 → 11.751 doc. −49 doc động cơ mã tổ máy; +10 doc động cơ QTA…C, +24 doc đầu phát WD…, +1 doc `genset-wudong-wuxi` (42 khoá tổ máy); 5 doc đổi: `genset-googol` (9 tên GPDG tách `@QTA…C` / `@QTA…D`, thêm GPDG4125E), 4 doc thêm NCC (GP3500-4P, GP3750-4P thêm googol; WD145TAD33L, WD287TAD61L thêm wudong-wuxi). catalog.js nằm trong READERS → PHẢI đăng lại bản chuẩn sau merge.
7. Tab Tổ máy (`tab-to-may-so --std`, tự chạy cả hai cây): 54.041 → 54.093 dòng (+52), 42.524 → 42.564 model, 252 → 253 NCC; 0 lệch mọi loại ở cả gốc lẫn nhánh.
8. Top 30 (`do-gop.mjs`, TỰ ĐO, cùng bidhist tải 06:40 UTC, cùng cn; gốc e3f1e5e8, nhánh 4b4e819f; 990 gói / 1.129 lượt, 0 lượt lỗi): 33 lượt đổi, 82 dòng vào / 82 ra, 0 dòng đổi đầu phát, 359 dòng chỉ đổi hạng.
   - Vào: 81 = dòng của chính bảng đã sửa (googol 19 dòng QTA…C, wudong-wuxi 62 dòng WD…TAD / TWD) có động cơ + công suất đúng nay mới thành ứng viên. 1 = bdadl-shanghai KTA38GA (điểm 140 ↔ 140, không đổi) thay 6KTAA25G34 (120 ↔ 120) cùng NCC trong lượt IB2500372309#0: đổi chỗ giữa hai dòng cùng NCC, cùng hãng Cummins khi 4 dòng wudong vào trước (cách chọn có trần hãng / luật B; chưa lần từng bước `pick`); dữ liệu và điểm hai dòng không đổi.
   - Ra: 82 / 82 dòng vẫn có trong danh sách ứng viên sau sửa (`all`), chỉ bị đẩy khỏi 30 bởi dòng mới; 0 dòng mất hẳn. Không dòng sai cũ (động cơ = mã tổ máy) nào từng nằm trong top 30 gốc.
9. Test: mới `suppliers/bang-to-may-hang-dong-co.test.mjs` 5 / 5 qua (trên gốc trượt 4 / 5); `node --test suppliers/*.test.mjs` 3.785 ca 0 trượt; `verify.mjs` 0 lỗi; `quality.mjs --check` không chỉ số nào xấu đi (tự chạy). CI PR #1817 trên 4b4e819f: 7 / 7 xanh (suppliers, web, server, spec-diff, to-may-loc, khong-cat-chu, Vercel; Supabase skipped).
10. Bẫy ghi vào `web/CLAUDE.md`: đừng dùng `engTitle` cho điều kiện này ("Engine (Output Power)" có chữ power → `MOVING`).
11. Câu chờ Khoa: không. Việc sau merge: đăng lại bản chuẩn (READERS). zichai n107–n109 vẫn là việc riêng (C2 soat-googol-dong-co).
12. Danh sách đầy đủ: `bang-to-may-hang-dong-co.tsv` (bản ghi mất / thêm, khoá build, doc bản chuẩn, mọi dòng top 30 vào / ra).

## 1. Sửa
`web/catalog.js` (fromSupplier, trước `engineTable`):
```
const setHeader = (t.header || []).map(cellsOf).some((h) => {
  const e = h.findIndex((x, i) => i > 0 && ENGINE_LBL.test(x));
  return e > 0 && h.some((x, i) => i > 0 && i !== e && altTitle(x));
});
const engineTable = layoutRole(s) === "engine_maker" && !setHeader && …(như cũ)
```
Tiêu đề khớp: googol "| Model | Standby (kW / kVA) | Prime (kW/kVA) | Engine (Output Power) | Alternator | …" (n119, n123; n124 "Prime ( (kW/kVA)"), wudong-wuxi "| 型号 | 常用功率 | 备用功率 | 发动机 | 发电机 | 敞开式 | 静音型". Bảng một động cơ (baudouin "Model | Rated Power …", weichai cột "Weichai Engine Model" không cột đầu phát) không khớp → vẫn `engineTable` (test ca 4, và toàn danh mục 437 NCC 0 đổi).

## 2. Cách so (script tự viết ở thư mục tạm, không commit)
- `dump.mjs <cây> <out>`: `fromSupplier(s, [])` mọi tệp `suppliers/cn` (JSON từng bản ghi) + `build()` (NCC không `incomplete`) theo khoá. `cmp.mjs`: so đa tập từng NCC + từng khoá build.
- `verify-new.mjs`: mỗi bản ghi mới: `cells(line)` chứa `model`, `cells[0] === genset`, `other` là ô, mỗi spec là ô; power so với ô theo nhãn tiêu đề (mục 3 tóm tắt).
- `facts.mjs`: `modelFacts(build(list), list)` hai cây, so JSON từng khoá.
- `std-cmp.mjs`: `spec-standard.mjs --out` hai cây, so từng tệp doc + trường đổi.
- `tab-to-may-so.mjs --std <out>` hai cây.
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <cây>/suppliers/cn <out> --save-bidhist / --bidhist` (bidhist ngoài repo); `top-cmp.mjs` khoá dòng bỏ trường đầu phát (suppliers/CLAUDE.md); `top-explain.mjs` tra dòng vào có phải dòng của bảng sửa, dòng ra còn trong `all` không.

## 3. Bản ghi đổi (tóm; đủ ở .tsv)
- googol mất: động cơ GPDG3300E, GPDG3438E, GPDG3575E, GPDG3750E, GPDG4125E (n119), GPDG2063E, GPDG2250E (n123), GPDG2500E, GPDG2750E, GPDG3000E (n124). Thêm: động cơ QTA20V-EG2950C / 3100C / 3200C / 3330C / 3600C, QTA12V-EG1850C / 1990C, QTA16V-EG2220C / 2440C / 2660C + đầu phát GP…-4P cùng dòng; vd. GPDG3300E: standby 2640 kW / 3300 kVA, prime 2400 / 3000; dims 7250×2900×3300, weight 20500 (chuyển từ bản ghi sai sang bản ghi động cơ thật, giá trị y nguyên).
- wudong-wuxi mất: 42 động cơ WD250 … WD1375, WDE563 … WDE2750 (39 khoá; WDE1000, WDE750, WDE800 có ở cả hai bảng n105 với động cơ khác nhau). Thêm: 42 động cơ (WD129TAD23 … WD360TAD120, WD287E3TAD50 … WD708E3TWD241) + 42 đầu phát; vd. WD250: WD129TAD23 / WD274K, prime 250 kVA / 200 kW, standby 275 / 220, dims 3200×1100×1800.
- Bản chuẩn: tab Tổ máy googol nay có hai cấu hình cho 9 tên GPDG (động cơ đuôi D từ n103–n106 nhãn rated / standby, đuôi C từ n119–n124 nhãn prime / standby) — đúng mô hình "NCC + model + động cơ".

## 4. Phép kiểm và nguồn số
- Tự chạy: mọi mục 2–9 của tóm tắt (fromSupplier, build, modelFacts, spec-standard, tab-to-may-so, top 30, test, verify, quality).
- Lấy từ CI: lượt chạy PR #1817 trên 4b4e819f (suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49740072455, web / to-may-loc / khong-cat-chu run 49740072824, server 49740072667, spec-diff 49740072463): xanh.
- Lấy từ tác giả soát (soat-googol-dong-co): không dùng số nào; số của phiên này khớp ước của soát (−10 / +20, −42 / +84, 437 NCC 0 đổi, engines −49 +10, alternators +24).
