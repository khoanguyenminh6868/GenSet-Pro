# ghep-dau-phat-2 — đầu phát ghép theo từng dòng (14/12/2026)

## Sửa theo soát (soát-1697, phiên tiếp quản, 14/12/2026)
**Kết luận:** xong 6 mục trong chính PR #1697 (nháp), đầu nhánh **`2105531d`** (đã gộp main `9e28380b`, không xung đột). Câu chờ Khoa: `cau-hoi/ghep-dau-phat-sua.md` (C1, không chặn).
1. **Lỗi chặn:** đầu phát AI đặt (từ `alt-fill.json`) nay qua `altCandFit` ở mức của CHÍNH dòng (max HSMT, `rowKvaNeed`), Hz / pha / điện áp HSMT, như đầu phát code chọn; dưới mức → problem + gap "code gỡ …", `altAuto` chọn lại; không ứng viên → trống + lý do, check đầu phát AI → "chưa rõ".
2. **Không dung sai 0,5 kVA** (đầu phát ghép theo dòng, `altFit strict`): ≥ mức cần, số NHỎ NHẤT ở điện áp HSMT (→ C1). Luật chung giữ (#3 YCD4V22D-55 / #6 QC4105D của 626251 vẫn TAL 042 E vì dòng NCC tự ghi đầu phát).
3. **cosφ dòng** chỉ nhận khi ≤ 0,8 (0,85 / 1 → 0,8; 0,75 → 0,75). 4. **Dòng không ghi công suất:** mức HSMT + gap "dòng chào không ghi công suất, code chọn theo mức HSMT: cần NCC xác nhận" (cả khi AI đặt).
5. **noteDropped:** cấu hình code điền / gỡ đầu phát so theo tổ máy + động cơ (một đổi một) → hết "Code đã bỏ Yanmar 4TNV98 / Hyundai DP024CAP".
6. **altAuto** thử thêm tờ hãng `makerAlts` ở mức của chính dòng (lúc check) sau `alt-fill.json`, không cần dòng khác trong 30.
Khoa duyệt: dòng chỉ ghi dự phòng → ≥ số dự phòng, không chia 1,1 (test: standby 46 → cần 46, chọn đầu phát 50).

**Đo** (`run-pack.mjs` của soát: prep API chỉ đọc + check trên kết quả Gợi ý đã lưu 3 lần + check∘check; `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0` cả hai cây; main `9e28380b` ↔ nhánh `2105531d`):
- **626251:** #4 DP024CAP → **LSA 42.3 M7** (45 kVA ≥ 43); #7 4TNV98 (40 kVA không ghi mức) → **LSA 42.3 S5** (40 kVA ở 380 và 400 V) thay TAL 042 E (39,5 ở 380 V) + gap "không nói prime hay standby"; #1–3, #5, #6, #8 như main (chỉ `rank`). Ghi chú "Code đã bỏ Yanmar 4TNV98" và câu thêm vào `summary` hết. 3 lần y nhau; check∘check **y nhau** (main lệch thứ tự ghi chú vì ghi chú giả).
- **603983:** `result.checked.json` **y main từng byte**; check∘check lệch y như main (thứ tự ghi chú, `byCode` ở 2 check — có sẵn ở main).
- **Top 30:** phần "## Ứng viên" của catalog.md y từng byte main ↔ nhánh, cả hai gói. PR không đụng `candidates` / `modelFacts`.
- **Cờ tắt (`GENBID_COMPOSED=0`), 626251:** `result.checked.json` và `catalog.md` **y main từng byte**; không có `alt-fill.json`.
- **Mục 6 trên dữ liệu thật** (`indep6.mjs`): `alt-fill.json` chỉ giữ ứng viên ≤ 40 kVA → DP024CAP vẫn nhận **TAL 042 F** (43 kVA, `leroy-somer-fuzhou` [1016], code tìm lúc check); lũy đẳng.
- **Mục 1 trên dữ liệu thật** (`agentpick6.mjs`): AI đặt TAL 042 E → gỡ ("tờ hãng 39,5 kVA < 43 kVA cần"), ghép TAL 042 F; AI đặt LSA 42.3 S5 → gỡ ("40 < 43"), ghép TAL 042 F; AI đặt TAL 042 G (47,5) → giữ. Không ghi chú "Code đã bỏ".
- **Test:** `node --test suppliers/*.test.mjs` 3406 qua / 0 đỏ / 2 bỏ qua trên `2105531d`; trong đó `sua-1697.test.mjs` 9 / 9 (ca dương + âm mỗi mục, lũy đẳng, cờ tắt). `ghep-dau-phat-bo-trong.test.mjs` sửa theo luật mới (TAL 042 E nay dưới 40; cosφ 0,9 → 0,8). CI: theo PR #1697 trên `2105531d`.
- Script đo (không commit nhánh mã): `dau-vao/ghep-dau-phat-sua/` (`indep6.mjs`, `agentpick6.mjs`; `run-pack.mjs`, `diffcfg0.mjs`, `idem.mjs` là của soát).
- Lưu ý cách làm: hai lần sửa mã (dời `altMakerCand`, sửa 7 chỗ test) bằng script python thay vì Edit, trái PHIEN-CON; đã đọc lại diff và test xanh.

---

**Kết luận:** xong PR nháp #1697 (nhánh `fix/ghep-dau-phat-theo-dong`, gốc main sau #1690, đầu nhánh `b27a97a0`). Mỗi dòng ứng viên
không ghi đầu phát có danh sách riêng đủ công suất của CHÍNH dòng; dòng chỉ ghi kW quy đổi theo cosφ chỉ để chọn; dòng ngoài 30 dòng
có danh sách chung; gap cho dòng "40 kVA không nói mức"; CLAUDE.md ghi luật đầu phát tờ hãng ngoài danh sách được thay.

**IB2600626251 #6 DP024CAP** (aosif n104, prime 43 kVA): nay ghép **TAL 042 F** (Leroy-Somer, datasheet hãng leroy-somer-fuzhou [1016],
43 kVA ở cột liên tục H / 40 °C, 380 / 400 V). Danh sách riêng của dòng: TAL 042 F, TAL-A42-F, ECP30 3L4 C (trước: chỉ 3 ứng viên
40 kVA của danh sách chung). Check đầu phát của #6: 4 đạt (công suất, AVR, ổn định điện áp, cách điện), 4 chưa rõ, 1 cần xác nhận.

**Số đo** (prep của nhánh dựng lại `alt-fill.json`, rồi `check` + `rankConfigs` trên kết quả Gợi ý đã lưu; không AI, API chỉ đọc):
- Gói cờ bật: 2 / 22 (IB2600603983, IB2600626251), như #1690.
- 626251: so với #1690, 1 cấu hình thiếu đầu phát → 0. Ghi chú "7 ghép, 1 thiếu" → "8 ghép". Thứ tự: DP024CAP 6 → 4,
  QC4102D 4 → 5, QC4105D 5 → 6; #1–3, #7 (4TNV98 + TAL 042 E, thêm gap "dòng chào ghi 40 kVA, không nói prime hay standby"), #8 giữ.
- 603983: cấu hình giống #1690 từng byte (mọi dòng ≥ 750 kVA HSMT; dòng 800 kVA nhận LSA 49.3 L9 / L10 / ECO43 2S4 A).
- `alt-fill.json`: 626251 có 8 mục (trước 3), 603983 có 5; không mục trùng (lỗi trùng của bản đầu đã sửa, có test).
- Lũy đẳng: 3 lần check liên tiếp y nhau ở cả hai gói. Test suppliers + verify: xem trang-thai; CI theo PR #1697.

**Câu chờ Khoa:** xem `cau-hoi/ghep-dau-phat-2.md` (1 câu, không chặn).

---

## Chi tiết

### Thay đổi mã (#1697)
- `altFillOf`: target mang `need` = max(HSMT, `rowKvaNeed`), `kvaWhy`, `conv`, `cands` riêng (`pick(kva)`: cùng luật chỗ / thứ tự cũ, lọc
  `altFit` ở mức dòng; tờ hãng trên mức HSMT: `makerAt` = `makerAltsAt(use, need)` ở prep). `general` = danh sách ở mức HSMT. Tệp =
  hợp, mỗi mục một đầu phát + nguồn, `rows` { `altRowKey` (NCC|n|động cơ|tổ máy): thứ tự }. Có tệp khi dòng ngoài 30 dòng thiếu đầu phát.
- `altFillMd`: một dòng mỗi target "cần ≥ X kVA (lý do): Đi …", một dòng cho dòng ngoài 30 dòng; json không mang `rows`. `ALT_FILL_PROMPT`
  nói chọn ứng viên ghi cho đúng dòng.
- `rowKvaNeed`: chỉ kW + 3 pha → `CONV kva_from_kw` (cosφ spec `pf` của dòng, không thì 0,8), `conv`; 1 pha (`rowPhaseOf` / HSMT) → `skip`.
  `rated` (không nói mức) → gap. Dòng không ghi công suất nào → mức HSMT (như trước #1690).
- `altAuto`: thử `rows` của dòng trước rồi phần còn lại, luôn `altFit` ở mức của dòng; gap quy đổi kW / "không nói prime hay standby"
  trước gap altFillPut (giữ thứ tự khi chạy lại không tệp).
- Nhánh không viết lại lịch sử (force-push bị từ chối): merge `origin/main` (#1690 squash) vào nhánh, hunk xung đột lấy bản nhánh — đã so
  thay đổi của #1690 trên main giống từng dòng `8f62d5e0`; diff nhánh ↔ main chỉ 5 tệp của PR này.

### Cách đo / hạn chế
- Như `ghep-dau-phat.md`: script tạm (không commit), `composed` giữ bản lưu, không `web/` của lượt gốc; 603983 bản chuẩn không dùng
  được lúc đo (khác phiên bản `web/catalog.js`) → prep đường cũ.
- Agent thật chưa chạy với catalog.md mới (không gọi AI): số đo là bước `check` tự ghép, không phải lựa chọn của agent.
