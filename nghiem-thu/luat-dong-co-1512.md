# luat-dong-co-1512 — Gợi ý cấu hình: tốc độ quay + "không thông tin → không đạt" (15/12/2026, sửa sau soát #1774)

**Kết luận:** PR nháp **#1774** (nhánh `claude/luat-dong-co-1512`, đầu **`57303bbb`**, đã gộp main `683bcf2b` = #1770 / #1773 / #1777).
Sửa theo soát `nghiem-thu/soat-1774.md` + quyết định điều phối (C1 = (a), C2 = có, C3 = luật làm tròn nén hiện có):
1. `noInfoOf` / `noInfoChecks`: TRƯỚC khi chấm "không nguồn nào → không đạt", `sourceTextInfo` quét chữ `suppliers/sources/**/*.md`: tệp nhắc
   ĐÚNG mã động cơ (mọi NCC, cả tờ một tổ máy của NCC khác) có dòng nhãn nén / điều tốc / xi lanh kèm giá trị, hoặc dòng có chính mã kèm
   giá trị → CÓ thông tin: giữ chưa rõ / cần xác nhận, ghi tệp:dòng (`textSrc`). Bắt **đủ 7 / 7** ca bỏ sót phần A của `soat-1774.tsv`.
2. Tốc độ (`speedChecks`), tầng số cực: nguồn = chính fact số cực (`poleSrc`, vd gfe-power [1067]), câu trích = dòng tổ máy (không nối chuỗi).
`candidates` / `modelFacts` không đổi. Việc (b) đọc 7 tờ chưa đọc: KHÔNG làm ở PR này (điều phối giao riêng).

**Số đo** — chấm lại `check` + `rankConfigs` trên **25 lượt** configmatch lưu (22 gói), main `683bcf2b` ↔ `57303bbb`:
- unclear → **not_met**: tỉ số nén **8**, điều tốc **6**, xi lanh **2**, tốc độ **0** (tốc độ: 3 → đạt, 1 chưa rõ do dòng ghi 1500 / 1800).
- Cấu hình còn **62 → 55** (lần 1 là 43); lượt về 0 cấu hình: **3 → 3** (không gói mới về 0; lần 1 thêm IB2600601829, IB2600626251).
- 7 cấu hình bị bỏ thêm, **đều trong danh sách "ĐÚNG" của soát**: FAWDE LG24X 4DW93-42D-YFD10W, Yuchai BY-YC33 YCV2.5T45-G20 (IB2600592684
  cỡ 30 kVA); FPT IV800 V20 TE2, Volvo Penta WET-620 TWD1645GE-B, Cummins VAT28-G6, MTU 12V2000G63 (IB2600603983); Hyundai DP024CAP (IB2600626251).
- Hết bỏ oan: FAWDE 4DX21-45D-YFD10W, DHY110KSE HY4A140Z-D25, Googol QTA20V-EG2950D / QTA16V-EG2660D giữ "chưa rõ / cần xác nhận" + tệp:dòng.
- **22 check** giữ chưa rõ nhờ chữ nguồn (phần B của `.tsv`), gồm 6 / 8 cấu hình IB2600626251 có nguồn nén 16–18 < 19 (Khoa tạm bỏ qua gói
  này: chưa rõ, không phải không đạt, vì chữ chưa đọc thành số) và 4TNV98 (genlitec n308 nhắc đúng "4TNV98" + nén 18.9:1 → giữ chưa rõ;
  soát coi là không đạt theo luật không gộp mã — câu C1 dưới).
- Chấm hai lần giống nhau ở cả 25 lượt. Quét chữ: dựng chỉ mục ~20 s / tiến trình (21.124 tệp), mỗi truy vấn nhớ đệm.
- Top 30 (`do-gop.mjs`, bidhist 15/12/2026 10:34Z): **990 gói / 1.129 lượt, main `683bcf2b` ↔ `57303bbb` giống từng byte**, 0 lỗi. CI #1774 xanh.
- Test: `luat-dong-co-1512.test.mjs` 13 ca (thêm: chữ nguồn tờ tổ máy NCC khác / ô gộp mã có dấu cách / catalog khoảng trắng; mã gần giống
  4TNV98-GGE, QTA20V-EG3330D không tính; nguồn số cực); `confirm.test.mjs`: 2506C-E15TAG1 có chữ nguồn xi lanh → chưa rõ.

**Câu cần Khoa quyết** (`cau-hoi/luat-dong-co-1512.md`):
- C6 Chữ nguồn chưa đọc mà số đã TRÁI yêu cầu (IB2600626251: nén 16 / 17 / 17,3 / 18 < 19; DM01VP 17,0 ≠ 18,0): hiện chỉ giữ chưa rõ.
  Có cho code đọc số từ dòng tìm được để chấm không đạt không? Đề xuất: không ở PR này (chữ chưa qua bộ đọc), để việc (b) đọc tờ.
- C7 Tệp nhắc đúng mã trơn trong câu chữ ("4TNV98" ở tờ genlitec của 4TNV98-GGE) cũng tính là có thông tin → chưa rõ. Giữ (an toàn: không
  bỏ cấu hình) hay đòi mã ở ô / dòng nhãn động cơ? Đề xuất: giữ.

---

## Chi tiết

### Thay đổi mã (#1774)
- Lần 1 (`895851ed`): `speedReqOf` / `speedSources` / `speedChecks` (`rule: "toc-do"`); `noInfoOf` / `noInfoChecks` / `noInfoRelease`
  (`rule: "khong-thong-tin"`); `config-prompt.md`; `suppliers/CLAUDE.md` mục "Luật động cơ ở bước chấm".
- Lần 2 (`405b99fb` gộp main, `57303bbb`): `sourceTextInfo` (nhãn `TEXT_LABEL` + giá trị `TEXT_VALUE`; dòng có chính mã `ROW_VALUE`: nén
  "x:1", điều tốc ECU / electronic / mechanical, xi lanh "6/L" / "L6" / "6 cyl"); khớp mã bằng ký tự chữ-số với dấu cách / gạch / chấm / "/"
  giữa ký tự, chữ-số hay "-chữ" / ".chữ" ngay sau mã thì là mã khác; tối đa 3 dòng bằng chứng. Check có sẵn: giữ trạng thái + câu "Code ghi:
  catalog chưa đọc … chữ nguồn có: tệp:dòng …; cần xác nhận (soát #1774)"; chưa có check: thêm check chưa rõ `rule: "nguon-chua-doc"`.
  `noInfoRelease` trả lại mọi check mang `noInfo` (lũy đẳng). `check` truyền `sourcesDir` của lượt (test hồi quy dùng thư mục đóng băng).
- Tầng số cực của tốc độ: `poleSrc { supplierId, n, line }`, ghi chú "dòng tổ máy uleengen [104] 50 Hz + đầu phát 4 cực (gfe-power [1067]: …)".

### Lần 1 (trước soát, giữ để đối chiếu)
Main `f587c6e9` ↔ `895851ed`: not_met mới nén 20 / điều tốc 14 / xi lanh 5; cấu hình 62 → 43; về 0: 3 → 5. Soát #1774 chỉ ra 18 / 37 lời "không
nguồn" sai (catalog chưa đọc ô gộp cả bảng, bảng hai cột nhãn, tờ khoảng trắng, tờ một tổ máy của NCC khác), bỏ oan 4 cấu hình.

### Danh sách — `luat-dong-co-1512.tsv`
- Phần **A** (20 dòng): mọi check đổi trạng thái main ↔ nhánh (lượt, cấu hình, động cơ, mục, yêu cầu, trước, sau, luật, ghi chú).
- Phần **B** (22 dòng): check xi lanh / nén / điều tốc giữ chưa rõ nhờ chữ nguồn, kèm tệp:dòng.

### Cách đo
Script tạm ở phiên (không commit): `configmatch` + `analysis` + chữ HSMT chụp 15/12/2026 qua `/api/requests` (chỉ đọc, ngoài repo);
`check(result, { hsmtText, suppliers: cn/, readWeb: () => null, origin, sized, sizing, sourcesDir: suppliers/sources })` + `rankConfigs`,
gói hai cỡ từng `sizes[i]`; `GENBID_SPEC_NORM=1`, `GENBID_STD_ENGINE=0`; chấm lần hai kiểm lũy đẳng. Top 30: `NODE_USE_ENV_PROXY=1 node
suppliers/do-gop.mjs`, cùng bidhist (`--bidhist`), cùng `cn`.

### Top 30 bản đủ
Main `683bcf2b` ↔ `57303bbb`, cùng bidhist (10:34Z), cùng `cn` (439 NCC): 990 gói / 1.129 lượt, tệp kết quả giống từng byte, 0 lượt lỗi
(chạy song song, RAM đỉnh 6,2 GB / 5,6 GB). CI #1774 trên `57303bbb`: `suppliers` ✓, `server` ✓.
