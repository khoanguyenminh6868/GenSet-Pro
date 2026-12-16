# ncc-5-bdk — 5 NCC một cấu hình, NCC có dòng ghi đúng BĐK xếp trước (16/12/2026)

**Kết luận:** PR nháp #1827 (nhánh `claude/ncc-5-bdk`, SHA đầu `282fce7a542ef3c84174c44a0bfcb8ad7b3863d9`, trên main 81ac637c). Chưa merge.
- Trần NCC một cấu hình 3 → 5 (`MAX_CFG_SUPPLIERS`): prompt bước 3, `check`, `composeConfigs`, hai chỗ gộp NCC của `rankConfigs`.
- Thứ tự NCC do CODE (`orderCfgSuppliers` / `cfgSupKey`): (1) dòng bảng của NCC (`line`, có trong CSDL) ghi đúng model BĐK của
  cấu hình (`ctlOnLine`, so `CM.ctlKey`, bỏ đời MK), (2) các khoá `rankConfigs` đã có từ trước (chào BĐK `hasController`, dòng có
  trong CSDL, NCC dòng tổ máy, dòng ghi đầu phát), (3) thứ tự agent. Lũy đẳng: `check-idempotent` + test mới chạy check 3 lần.
- (a) "Chào BĐK" hiện có (`hasController`) tính theo DÒNG + TRANG của từng mục `controllers[]` hồ sơ (ctl-offer.mjs: dòng ghi
  model / tiêu đề bảng / trang một máy / câu "all models"), KHÔNG theo cả danh sách controllers. Phát hiện thêm: `rankConfigs` đã xếp
  NCC bằng code từ trước (khoá hasController → …), nên luật mới chỉ là khoá đứng đầu của cùng bộ xếp đó.
- Không đụng `candidates` / `modelFacts`.

**Số đo chính**
- check + rankConfigs chạy lại trên MỌI configmatch đã lưu (22 gói, 47 cấu hình), main ↔ nhánh, cùng `suppliers/cn`:
  cấu hình có NCC thứ 4–5: 0 (agent cũ ghi ≤ 3; chỉ lượt Gợi ý MỚI mới có thể ra 4–5); đổi NCC đứng đầu vì BĐK: 0; đổi thứ tự khác: 0.
  Chỉ 1 / 47 cấu hình có NCC mà dòng ghi BĐK (IB2600601812 HY4A140Z-D25, một NCC). → không có dòng đổi nào phải giải thích.
- Top 30 do-gop (990 gói, 1.129 lượt, bidhist tải 16/12/2026 10:31Z, 0 lượt lỗi): main 81ac637c ↔ nhánh 282fce7a: tệp kết quả
  GIỐNG TỪNG BYTE (0 dòng vào / ra / đổi điểm), đúng như dự kiến vì `candidates` / `modelFacts` không đổi.
  Trên top 30: 1.273 / 32.073 dòng (4,0 %) ghi một BĐK trong chính dòng, ở 644 / 1.129 lượt; nhóm động cơ có ≥ 4 NCC khác nhau
  trong top 30: 26 / 20.612 (luật B của candidates trải chỗ cho model khác) → cấu hình 4–5 NCC sẽ hiếm nếu agent chỉ lấy NCC từ top 30.
- Web: `web/test/ncc-5-bdk.spec.mjs` 5 NCC đúng thứ tự, `clipReport` 0 ô cắt chữ cả thẻ (ô cũ cùng hàng: tên, chip, nút Hồ sơ),
  1280 + 360 px. index.html không phải sửa (danh sách `ol.suplist` không có trần).

**Câu cần Khoa quyết:** C1 ở `cau-hoi/ncc-5-bdk.md` (cộng điểm dòng ghi BĐK đạt HSMT ở bước chọn 30 dòng ứng viên) — đề xuất:
chưa làm, đo trước.

**CI** trên 282fce7a: suppliers, web, khong-cat-chu, server, to-may-loc xanh (Supabase Preview skipped).

---

## Chi tiết

### Chỗ cắt 3 NCC đã đổi (mọi chỗ là danh sách NCC của một cấu hình)
- `config-prompt.md` bước 3 "at most 3" → 5; thêm câu: code xếp NCC có dòng ghi BĐK lên trước sau agent.
- `check`: `.slice(0, 3)` → đọc mọi NCC, xếp `orderCfgSuppliers`, cắt `MAX_CFG_SUPPLIERS`; lỗi dòng chỉ ghi cho NCC được giữ.
- `composeConfigs`: `cfgIds` và `order` (cùng danh sách, soát #1584 N3) `slice(0, 3)` → 5.
- `rankConfigs`: hai chỗ gộp NCC của cấu hình bị bỏ (`< 3`) → 5.
- KHÔNG đổi (không phải danh sách NCC cấu hình): `usedBy.by` / `ctlTwin` by (nhãn BĐK, dòng 5539 / 5682 / 5686 / 5713), `names`
  của câu phương án khác, `few`, các câu lỗi; Tìm NCC (`mergeFindIntoConfig` / `keepFound`) giữ cách thêm cũ (NCC `fromFind` vào
  cùng khoá xếp như trước).
- Test cũ: `config.test.mjs` (trần 3 → 5), `composed.test.mjs` (≤ 3 → ≤ 5). README + suppliers/CLAUDE.md (một mục).

### Bẫy gặp khi làm
- Chỉ để `rankConfigs` xếp thì check lần hai đổi chữ `controller.asked.by` / "NCC X, Y ghi …" (lấy theo thứ tự danh sách) → test lũy
  đẳng đỏ khi agent xếp khác code. Sửa: `check` xếp ngay sau vòng đọc NCC.
- `ctlOnLine` phải thuần (dòng + BĐK, không chỉ mục trang) để `rankConfigs` (không có chỉ mục) ra cùng thứ tự.

### Top 30
- main (worktree origin/main 81ac637c) 3.624 s, nhánh 3.459 s, cùng `--bidhist` (băm chung) + `cn` của main; `cmp` hai tệp kết quả:
  giống nhau. Không cần TSV dòng vào / ra (không có dòng nào).
- Chỉ số phụ trên top 30 của main (`do/top30.mjs`): 32.073 dòng, 32.051 tìm lại được chữ dòng; 1.273 dòng ghi BĐK (`controllersIn`
  có model) ở 644 lượt; 20.612 nhóm (lượt × động cơ), 26 nhóm có ≥ 4 NCC khác nhau (24 nhóm ≥ 6), mỗi nhóm ở một lượt khác nhau.
  Đây là cận dưới cho cấu hình ghép (composeConfigs đọc mọi dòng ứng viên, không chỉ 30 dòng).

### Cách đo
- configmatch: script tạm `ma/run.mjs` (không commit): đọc 22 doc configmatch + chữ HSMT (`hsmtTextOf`) qua web (chỉ đọc), check +
  rankConfigs với `suppliers/cn` của main cho cả hai cây; `ma/cmp.mjs` so thứ tự NCC từng cấu hình (khoá gói | cỡ | động cơ | đầu
  phát | BĐK). Danh sách 47 cấu hình trước / sau: `ncc-5-bdk.tsv` (dấu `*` = dòng ghi BĐK, `c` = hasController, `!` = unverified).
- top 30: `do-gop.mjs` cây main (worktree origin/main) và cây nhánh, chung `--bidhist` + `cn`; `do/top30.mjs` đếm dòng ghi BĐK và số
  NCC mỗi động cơ trên `top` của lượt main.

### Sửa sau soát #1827 (16/12/2026, SHA `3141a3be727074b07ecd6f75b847bd8c531113d4`)
- `ctlOnLine` chỉ còn so khoá `CM.ctlKey` của model `ctlNames` đọc từ dòng (bỏ đời MK), bỏ nhánh chuỗi con. Trên 160 dòng của
  `soat-1827-1828.tsv`: 155 false; 5 true vì dòng ghi đúng model (smartgen "HGM6110N/6120N without" cho HGM6110N, "HGM6110U/6120U"
  cho HGM6110U, comap / elcos "IG-NTC-BB", comap "InteliDrive DCU Marine"). Đổi lại: tên catalog.js không đọc ("AMF 20" trơ của
  long-gen, DynaGen "TG350" của aurora) không được lên — nghiêng về an toàn.
- Số đo cũ không đổi: candidates không đụng (top 30 giống từng byte); configmatch đã lưu chỉ 1 cấu hình có dòng ghi BĐK và là cấu hình một NCC.
