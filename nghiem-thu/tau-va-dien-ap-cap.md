XONG — tau-va-dien-ap-cap, 15/12/2026 (Khoa duyệt cau-hoi/sua-nho-1512-3.md C1, C2). 2 PR nháp, không merge. **Tóm tắt (30 dòng đầu)**
- **PR A — #1764** `claude/bo-trang-tau-mecca-walter` (base main cafd1f07), **SHA chốt `2fd646b2`**. Bỏ cả trang tổ máy tàu mecca-power n190
  ("CCS/IMO Marine Cummins…", CCFJ-20…CCFJ-1500) và walter-yangzhou n116 ("Cummins Marine-MARINE DIESEL GENSETS", CCFJ30JW…): đọc
  hết tệp nguồn, cả trang là máy tàu, không dòng máy trên bờ. Như #1730: mục nguồn, bảng cn/ (2 + 4) + specs/ (2 + 4), tệp nguồn,
  6 dòng TABLE_CAPTIONS; test doc-hz-gtl / web-dot-5-hz / crawl-dropped đổi ca trang đã bỏ; mecca-freq-532.json chỉ số bảng −2 (bảng ≥ 42).
- Bản ghi mất (so theo nội dung, bỏ `table`): **79** = mecca 26 (đều n190) + walter 53 (đều n116); thêm 0; 3 bản ghi walter n108 / n109
  chỉ đổi `also[].table`. NCC khác 0. `build()`: 11 khoá động cơ mất (chỉ có ở 2 trang), 12 khoá bớt mecca / walter; đầu phát / BĐK /
  tổ máy 0. verify 0 lỗi (438 bản ghi); quality --check đạt; spec-diff (CI) đảo vai 0 → 0, chuẩn hoá 0.
- **Top 30 PR A ↔ main cafd1f07** (cùng bidhist 06:47Z, 990 gói, 1.129 lượt, 0 lỗi): **11 lượt đổi tập** (+6 chỉ thứ tự), 27 dòng
  vào / ra, giải thích HẾT: 4 dòng ra là dòng của chính trang bỏ (walter B59CMII156G, B39CMII82G; mecca CCFJ-96, CCFJ-180);
  9 dòng ra vì −8 điểm (khoá động cơ bớt NCC: NT855DM, 6BTA59GM100, 6CT83GM115; taihai N855DM 94 → 86 vẫn vào); còn lại là dòng điểm
  y nguyên vào chỗ trống / bị đẩy ở hạng cuối; IB2500553750: bỏ CCFJ-180 trả một chỗ PER_SUPPLIER = 4 của mecca → MC220C (65) vào,
  dòng −150 ra. `all` đổi 618 lượt, `dropped` đổi 319 (dòng hai trang rời danh sách). Bảng từng dòng: tau-va-dien-ap-cap.tsv.
- **PR B — #1765** `claude/dien-ap-cap-uo-u`, **chồng trên #1717** (`claude/dien-ap-hsmt` @ 2d17a749, #1717 chưa merge; base PR =
  nhánh đó), **SHA chốt `b57ab650`**. `voltSideLine` = cáp Uo/U chuẩn (`VOLT_CABLE`: 0,6/1, 0,45/0,75, 3,6/6, 6/10, 8,7/15, 12/20,
  12,7/22, 18/30, 20/35 kV, kèm "(Um)") + dải "a kV–b kV" rộng (b > 1,2a; "kVA" không là kV): số KHÔNG thành điện áp cần nhưng
  VẪN vào phép kiểm xung đột. Bỏ hẳn dòng (thử đầu): 48 chữ đổi, lộ tụ bù 440 V, ATS 690 V, MCCB 380…415 V, cáp 450/750 V, 600 V, tua-bin 15,75 kV → bỏ cách đó.
- Quét MỌI chữ #1717 ↔ PR B: bidhist 990 chữ **0 đổi**; mọi lượt do-gop (1.129, theo cỡ) **0 lượt đổi** `hints.volt`; hsmttext
  1.990 khúc + 164 gói ghép: **16 chữ đổi, đều thành không chấm** — 4 chữ của câu C1 (IB2300238745_0, IB2500143055_0: 1.000 V;
  IB2400095756_0, IB2400129388_0: 3.000 V), 6 khúc cáp 0,6/1 kV khác (1.000 V), 2 khúc "máy biến điện áp 6,3-10,5kV" (10.500 V),
  2 khúc "lưới điện ngầm cấp điện áp từ 0,4 kV đến 22kV" (400 V của quy định EVNHCMC), 2 gói ghép. 118 dòng đổi, mọi dòng là cáp /
  dải kV, đều góp số → không góp; 0 dòng mới góp số. Không chữ nào lộ số thiết bị khác.
- **Top 30 PR B ↔ #1717** (cùng bidhist, 1.129 lượt, 0 lỗi): **0 lượt đổi** (top 30, thứ tự, `all`, `dropped`); tệp kết quả giống
  từng byte — đúng như dự kiến vì bidhist không có dòng cáp / dải kV nào quyết điện áp cần (chỉ đường bot đọc hsmttext đổi).
- CI xanh trên đúng SHA chốt: #1764 2fd646b2 suppliers …/actions/runs/49488782954, spec-diff …/49488782799, web + khong-cat-chu
  …/49488782953, server …/49488782783 · #1765 b57ab650 suppliers …/49484422506, server …/49484422518 (gốc https://github.com/khoanguyenminh6868/GenSet-Pro).
- **Câu cho Khoa** (`cau-hoi/tau-va-dien-ap-cap.md`, không chặn): C1 còn ~150 bảng "Marine / 船用" ở ~40 NCC — luật chung hay từng ca?
  C2 26 chữ hsmttext vẫn không chấm vì xung đột với cáp (19 trông như điện áp tổ máy thật) — có làm tiếp không?

---
## Chi tiết

### PR A — kiểm trước khi bỏ
- mecca n190: mô tả "reliable and efficient power source for marine vessels … IMO … CCS", ứng dụng "Cargo ships / Offshore Platforms /
  Sightseeing and passenger transport / Coast guard and patrol"; hai bảng "DCEC / CCEC Cummins Marine Diesel Generator Set 50HZ";
  mọi động cơ -GM / -D(M) / -D(M1/M2). Không bảng thứ ba.
- walter n116: "HOME > PRODUCTS > MARINE DIESEL GENSETS > Cummins Marine", mô tả "various types and sizes of vessels"; bảng 50 Hz
  (Dongfeng / C2 Emission / Chongqing Cummins) + 60 Hz, mọi mã CCFJ…JW, động cơ -GM / -DM / CMII…G. Không máy trên bờ.
- Khoá build() mất: B39CMII64G, B39CMII82G, B59CMII113G, B59CMII136G, B59CMII156G, L89CMII211G, L89CMII272G (walter); NT855D(M),
  KTA50D(M1), KTA50D(M2), QSK60D(M) (mecca). Bớt NCC: 4BTA39GM65, 6BT59GM100, 6BT59GM83, 6BTA59GM100, 6BTA59GM120, 6CT83GM115,
  6CTA83GM175, K19DM, K38DM, K50DM, N855DM, NT855DM.
- CI lần 1 (02e4d4b1) đỏ 2 test: crawl-dropped đọc sources/walter-yangzhou/116.md (đã xoá) và mecca-freq-532 trỏ chỉ số bảng cũ. Sửa
  ở 2fd646b2 (chỉ test + tệp căn cứ test; MECCA_FREQ khoá n + mã + công suất, không đổi) → top 30 đo trên 02e4d4b1 vẫn đúng.
- Main đã sang f432dad2 (#1755–#1760) trong lúc đo; PR A mergeable, không xung đột; số đo so với gốc của chính nhánh (cafd1f07).

### PR B
- Luật một chỗ: `voltSideLine` ở `voltNeedOf` (suppliers/config-bot.mjs); test `dien-ap-hsmt.test.mjs` +1 ca; bẫy ghi suppliers/CLAUDE.md (D4).
- "0,23/0,4 kV" (hệ của tổ máy ghi bằng kV) bị mẫu "x/0,4 kV" của #1717 chặn từ trước; quét mọi chữ: không chữ nào ghi như vậy.

### Phép kiểm
- Tự chạy (script ở scratchpad, không commit): dump fromSupplier + khoá build() mọi NCC; verify; quality --check; spec-diff; quét
  voltNeedOf / hintsOf mọi chữ bidhist + hsmttext; hints.volt mọi lượt do-gop; do-gop ×4 (main cafd1f07, PR A 02e4d4b1, #1717 2d17a749,
  PR B b57ab650) cùng một bidhist.
- Từ CI: link ở trên. Từ tác giả khác: không.
