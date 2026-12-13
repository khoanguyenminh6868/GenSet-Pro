# fdk-ghep-ten — fdk ghép tên tờ ↔ web, tờ 2026 của cặp 2021 ↔ 2026, winco n1003 xăng (Khoa duyệt 13/12/2026)
**XONG, chờ soát.** PR nháp **#1656** `data/fdk-ghep-ten`, đầu **`4471b74d661a0ec386ebabfe8e2570f84e9769c2`** (từ main b3e66bb2 = #1619 đã vào). CI xanh (suppliers, spec-diff, web, server), không xung đột. Không merge.
Danh sách đủ ở `fdk-ghep-ten.tsv` (cột 1 = phần: `ghep-ten`, `to-2021-2026`, `22-to-cu-moi`, `top30`, `chay-lai-ngoai-pham-vi`).
(b) Ghép tên — `web/catalog.js` `fdkSetNames` (chỉ fdk-energy, cuối `fromSupplier`): tờ "FDK-X/Y" lấy tên dòng web khi bỏ "FDK-", "/" là "-" (cả hai bên) ra
  cùng chữ + số VÀ dòng web tên đó có động cơ của tờ (`keyOf`). Tên in trên tờ giữ ở `sheetGenset`, tiêu đề bảng không đổi.
  - **272 tờ ghép** (251 tờ #1619 + 21 / 22 tờ 2026 mới). Tab Tổ máy fdk: 838 → 573 model (858 → 586 dòng).
  - **13 tờ cùng chữ nhưng khác động cơ → KHÔNG ghép** (giữ tên tờ, note): n1050 CC275 NT855-GA ↔ web NTA855GA; n1202 M2500 S16R-PTAW-C ↔ web
    S16R2-PTAWC; n1286 / 1287 / 1288 CC275 (MTA11-G2 / G2A / NTA855-G1) ↔ NTA855GA; n1289 CC350 NTA855-G2 ↔ NTA855G1B; n1299 / 1325 CC1375 / CG1375
    QSK38-G5 ↔ KTA50G3; n1307 CC688/H2 KTAA19-G5 ↔ QSK19G4; n1308 CC750/H2 KTAA19-G6A ↔ QSK19G8; n1320 CG550 QSX15-G8 ↔ KTA19G4; n1323 CG1100 QST30-G4 ↔
    KTA38G5; n1324 CG1250 QSK38-G2 ↔ KTA38G9. Hai tên web cùng chữ: 0 ca.
  - Trong 272 cặp: công suất tờ ≠ dòng web 20 tờ (vd Y1100V1/V2 prime 1000/800 ↔ web 1100/880; SC688–SC825 tờ chỉ standby; CC1000/H2 prime 906/725 ↔
    910/720); đầu phát khác ở ít nhất một dòng web 174 tờ (web n103 ghi "NIANFENG NFS…", tờ + web n108 "NF…"; web n102 S4L1D-E41 ↔ tờ HCI444ES). Chỉ đổi
    TÊN: `oneSetRows` vẫn chỉ gộp khi một bên không ghi đầu phát / công suất không mâu thuẫn → các cặp này vẫn hai dòng Gợi ý.
(b) Tờ 2021 ↔ 2026 — `sheet-datasheets.mjs`: hai tờ cùng tổ máy + động cơ ở `fdkenergy.com/wp-content/uploads/2021/` và `/2026/` cùng tên tệp (2026 có thể
  thêm "-1") → bản 2026. **22 tờ nạp** (n giữ theo URL 2026: thay bảng "Datasheet: Download" cũ, nguồn tier A, câu trích = dòng đầu).
  - **Cặp thứ 23 CC250-H1 NT855-GA: KHÔNG nạp** — bản kia là `fudiankang.com/cdn/shop/files/CC250-H1_NT855GA.pdf`, không phải bản 2026 (mẫu tờ cũ "GUANGDONG
    FUDIANKANG DIESEL GENSET", ISO9001:2008; bản 2021 mẫu mới). Bảng cũ n1049 giữ.
  - Số CHỈ bản 2021 có (mất vì lấy 2026): **3** — CG250 QSL9-G2 dầu "26.5 L"; M750 S6R2-PTA-C "≤±1%" (vreg) và "Single bearing, Brushless," (excit).
    Hai bản khác số 116 ô (kích thước / khối lượng 64, đầu phát 18, hãng "Cummins" → "Cummins INDIA" 10, công suất 10: vd CC1500 2021 ghi prime
    1100 kVA / 1375 kW (đảo), 2026 1375 / 1100). Chỉ 2026 có: 20 ô.
  - So bảng cũ ("Datasheet: Download") ↔ bảng 2026 của 22 n: mất ĐÚNG 22 số `power.rated.kW` (= "Friction Energy Output", bỏ như #1619); 20 `engPower`
    thêm số standby; 101 giá trị thêm; 0 số khác mất (so theo khoá, bỏ vai động cơ / đầu phát vì bộ đọc cũ gán chéo vai).
  - Lượt chạy lại bộ đọc bằng mã hôm nay còn đổi tờ NGOÀI phạm vi — KHÔNG nạp, liệt kê (`chay-lai-ngoai-pham-vi`): 9 tờ đã nạp thêm dòng "| Engine
    Manufacturer | Cummins" (n1034 / 1042 / 1043 / 1044 / 1048 / 1324 / 1327 / 1328 / 1332: dữ liệu #1619 chưa chạy lại sau sửa soát #1619 mục 4); bảng tờ cũ
    n1026 / 1041 / 1049 / 1097 / 1099 bị thay; n1200 / 1201 mất (URL fudiankang không có trong `links/fdk-energy.tsv`); 1 URL 2025/04 SC69V1 không có chữ.
(c) winco n1003 (BRIGGS & STRATTON / VANGUARD 3564) vào `WINCO_GASOLINE`; bản ghi ENGINE_LINES của tờ nhận xăng mức K. GC160 n1001 / n1002 trống.
Kiểm: spec-diff main ↔ nhánh: 78.203 → 78.203, khác 502 (chỉ `genset`), chỉ cũ / chỉ mới 44 (22 tờ đọc lại), **NCC khác 0 đổi**, đảo vai 0 → 0, chuẩn hoá
  0; fuel 1 (winco ∅ → gasoline/K). verify 0 lỗi; `quality --check` đạt; tab-to-may-so 0 lệch cả 10 mục; test suppliers 3.217: 3.215 đạt, 0 hỏng,
  2 bỏ qua; web/test node (static, investor, spec-norm) 285 / 285; cfg-kind-web 2 / 2. Playwright không chạy tại chỗ (CI web xanh).
Top 30 (do-gop tuần tự, cùng bidhist 13/12 16:06Z, 990 gói / 1.129 lượt, 0 lượt lỗi; gốc 482a406b = cây main b3e66bb2): **1.070 y hệt, 59 lượt đổi,
  0 dòng chưa giải thích.** Ra / vào: dòng fdk 49 / 51 (tờ 22 mới vào 36, dòng tờ cũ đọc lại ra 20, dòng web fdk ra 42 cùng điểm = chỗ của NCC bị dòng
  tờ cùng tổ máy chiếm, dòng web QSL9 +8 điểm); dòng NCC khác có động cơ / đầu phát của 22 tờ: ra 16, vào 26 (QSL9-G2 / G3 / G5 +8 điểm, NT855GA / NTA855G1A
  cùng điểm); bị đẩy / lấp chỗ cùng điểm 22; đổi chỗ có nguyên nhân 107, chỉ đổi chỗ 329.
CÂU CẦN KHOA QUYẾT (đề xuất trong ngoặc):
 1. CC250-H1 NT855-GA: bản fudiankang.com ↔ bản 2021 fdkenergy.com không thuộc luật "2021 ↔ 2026" (đề xuất: giữ không nạp; nếu muốn, nạp bản 2021 vì là mẫu mới).
 2. n1202 "S16R-PTAW-C" (tờ) ↔ web "S16R2-PTAW-C", n1050 "NT855-GA" ↔ web "NTA855GA": có thể là gõ sai một bên (đề xuất: giữ không ghép, luật đòi cùng động cơ).
 3. 9 tờ #1619 cần chạy lại để có dòng "Engine Manufacturer" (đề xuất: PR riêng nhỏ).

## Chi tiết
- Mã: `web/catalog.js` — `FDK_SET`, `fdkSetNames(s, list, note)` (dòng web = bảng không có tiêu đề "Datasheet:"; n1026 "Datasheet: Download" cũng ghi
  "FDK-CG700/H1"); `fromSupplier` trả `sheetConfigs(s, fdkSetNames(s, done, note), note)`; nhiên liệu winco ở vòng fuel (`wincoGasoline` cho bản ghi động cơ
  không phải tờ winco). `suppliers/sheet-datasheets.mjs` — luật năm 2021 / 2026 trong vòng chọn `fit`. Test `suppliers/fdk-ghep-ten.test.mjs` (5 ca: ghép,
  khác động cơ, chỉ fdk + hai tên web, 22 tờ + nguồn nguyên văn, winco n1003 / GC160 / đổi chữ hết hiệu lực); `pdf-dot-1a-fdk.test.mjs` 310 → 332 tờ.
  Bẫy ghi ở `suppliers/CLAUDE.md` (mục fdk-ghep-ten).
- Cách làm: chạy `sheet-datasheets.mjs fdk-energy --urls <390 URL "to-may" của links/fdk-energy.tsv> --text-cache <tai-1a text>`; so `datasheets/` theo URL;
  khôi phục mọi tệp từ git rồi CHỈ thay 22 bảng (datasheets + cn + sources, thụt lề gốc); 2 note mới "không đúng dạng": engPower "NO AVAILABLE" (n1027) /
  "Not available" (n1072) của tờ 2026.
- Top 30: `top30` trong tsv (luot, loai, dong, hang_cu, hang_moi, diem_cu, diem_moi, ly_do), bỏ dòng "chỉ đổi chỗ (cùng điểm)".
- Script tạm ở scratchpad (không commit): recdiff.cjs, pairs.cjs, rec22.cjs, y2021.mjs, dscmp.cjs, apply22.py, top-cmp.mjs.
