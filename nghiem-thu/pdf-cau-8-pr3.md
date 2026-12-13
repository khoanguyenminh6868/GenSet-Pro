# PDF câu 8 PR 3 — voltgent "Industrial Range" + ô nạp khí cắt kiểu khác (13/12/2026)

**Kết luận**: xong, PR nháp **#1618** (`pdf-cau-8/pr3`, SHA cuối `a3a9d464`, base main `7a9743c7` = sau #1582). Không merge.
- (a) Bộ đọc mới `voltgentIR` cho 42 tờ "Industrial Range" (Stage V, "…-S5"), dấu nhận riêng (dòng 1 tên tổ máy + "Industrial Range | Powered by …" đầu mọi trang; tiêu đề `…-S5`, mẫu cũ loại `-S5`). 42 tờ vào `cn/voltgent.json` n 1552–1593: 38 cùng model + động cơ web, 4 khác động cơ web → cấu hình riêng (quyết định (b)).
- (b) `CUT_JOIN_LINES` +100 ô voltgent ("Turbocharger and" + "intercooled" 36, "Turbocharged with" + "air(-)to(-)air intercooled" 31, …): 162 → 262. Quét mọi tờ: 240 ô cắt, 138 cũ còn khớp, 102 chưa có → 100 thêm, 2 chờ Khoa.

**Số đo** (so `origin/main` 7a9743c7, mọi bản ghi / giá trị, không lấy mẫu):
- spec-diff: 75.379 → 75.421 bản ghi; khác 0, chỉ cũ 0, chỉ mới 42 (đều voltgent n1552–1593). **NCC khác: 0 bản ghi đổi.** "Dòng máy có mã nhưng không dựng được bản ghi" 792 → 862: +70 là dòng kích thước "| <tổ máy> | Open/Silent set | …" của 35 tờ mới (ghi chú `silentRows`; khối lượng / bồn của dòng đó vẫn đọc).
- Bản chuẩn (spec-standard --out hai cây, mọi doc): 10.483 → 10.487 doc; 130 đổi + 4 thêm, 0 mất = 43 doc của tờ mới (genset:voltgent + 42 động cơ) + 91 doc động cơ chỉ đổi `aspiration`; **0 doc đổi vì lý do khác**. Nạp khí theo NCC: voltgent 133 cặp doc/NCC đổi (ô cắt → `turbo_aftercooled`); NCC khác 14 (westinpower, 14 doc MTU): giá trị GIỮ `turbo_aftercooled`, chỉ chữ đại diện của mục gộp đổi sang chữ voltgent (voltgent nay cùng giá trị).
- Soát 42 tờ bằng mã riêng (bảng nhãn viết lại từ chữ tờ, so hai chiều): **1.437 giá trị khớp, 0 sai, 0 thừa**; 339 tờ ghi mà bản ghi không có, đều có lý do: 294 thông số đầu phát (tờ không ghi model đầu phát → không bản ghi đầu phát, như mẫu cũ), 42 ắc quy (không đọc, xem dưới), 3 mức công suất tờ ghi sai (luật chung bỏ).
- verify 0 lỗi · `quality --check` đạt · `tab-to-may-so` 0 lệch mọi mục · test 3.364: 3.362 đạt, 0 lỗi, 2 bỏ qua.
- Top 30 (990 gói, 1.129 lượt, cùng một bidhist): 934 lượt y nguyên, 195 đổi. 489 dòng vào / ra: 75 dòng tờ S5 mới vào; 80 dòng ra vì bị loại (dung tích / xi lanh / tỉ số nén của tờ S5 trái HSMT); 84 dòng vào vì điểm tăng (khoá động cơ có thêm số từ tờ S5); 250 dòng điểm không đổi, chỉ bị đẩy vào / ra. 1.841 dòng đổi hạng trong top: 73 điểm đổi (khoá có tờ S5), 1.768 điểm giữ. **Mọi dòng điểm đổi / bị loại đều có khoá động cơ được tờ S5 bổ sung số; 0 dòng đổi điểm vì nạp khí.** Từng dòng: `pdf-cau-8-pr3.tsv`.

**Câu cần Khoa quyết** (kèm đề xuất):
1. Hai ô nạp khí cắt chưa nạp: n1130 (VC100-6) "Turbochanger&" + "Aftercooler" (tờ gõ sai chữ đầu), n1230 (VMS2500-5) "Turbo-Charged," + "Aircooler". Đề xuất: **thêm cả hai** vào `CUT_JOIN_LINES` như ngoại lệ tường minh ghi ngày Khoa duyệt (phần sau nêu rõ làm mát khí nạp).
2. Ô "Total coolant capacity (L) | 1(engine only)" của 6 tờ Yanmar (VYM8 … VYM48): đang giữ nguyên chữ, không đơn vị → bản chuẩn "chưa chuẩn". Đề xuất: **giữ như vậy** (không tách số khỏi chữ của ô).
3. Ắc quy "Recommended battery (Ah) | 60" (42 tờ): không đọc vì trường bản chuẩn là chữ, "60" mất "Ah" của nhãn. Đề xuất: **giữ không đọc** tới khi trường ắc quy nhận đơn vị theo nhãn.

---

## Chi tiết

### Bộ đọc `voltgentIR` (web/catalog.js)
Đọc: công suất 2 mức, tần số, PF, pha, điện áp chuẩn, tốc độ; Engine brand / Engine model (phải = "Diesel Engine"); kiểu, điều tốc, nạp khí (ô cắt giữ như chữ cho CUT_JOIN_LINES), xi lanh, đường kính × hành trình, dung tích, làm mát, tỉ số nén, tiêu hao 100 / 75 / 50 % PRP, gió nạp / gió làm mát, khí xả (nhiệt độ, lưu lượng, áp ngược), công suất khởi động, điện áp phụ, dầu, nước làm mát — đơn vị chỉ ở nhãn → `unitCell`, giá trị là số in trên tờ; "Stage V"; khối lượng + bồn bản trần / vỏ và loại máy ("Open set" / "Silent set", cột Constructure) từ dòng kích thước mang ĐÚNG tên tổ máy; "InteliLite AMF 25" khi có dòng "The InteliLite AMF 25 offers:".
Không đọc: kích thước ba ô A / B / C (không có ô "L × W × H" để giữ nguyên văn, như landtop), ắc quy, "Available Voltages", "Injection type", "Lube oil consumption", "Air Filter", "Number of Batteries", "Winding Connections", "Coupling", "Coating", tiêu hao ESP (không khoá), PF đầu phát, câu "Terms of use".
Bẫy (đã ghi `suppliers/CLAUDE.md`): VYM8-5-S5 in dòng kích thước của VYM20-5-S5 → không đọc; VYM40-5-S5 chỉ có đề mục "Control Module-AMF 25" → không gán BĐK; bản ghi tờ và dòng web cùng tên tổ máy là hai bản ghi.

### Số tờ trái luật bị bỏ (luật chung, không sửa)
VS550-5-S5 "Prime Power (kW) | 4000" > standby 440 → để trống cả hai mức; VS600-5-S5 prime 550 kVA / 360 kW không khớp một tổ máy → bỏ prime; VR9-5-S5 bản vỏ 780 kg / 9 kVA = 87 kg/kVA → bỏ khối lượng bản vỏ.

### 4 tờ khác động cơ web (cấu hình riêng, quyết định (b))
VR20-5-S5 3M18TG5/5 (web 3M18TG7/5) · VSC250-5-S5 6HTAA7.2-G5E5 (web 6DTAA8.9-G5E1) · VYM10-5-S5 3TNM80F-NGGE (web 3TNV80F-NGGE) · VYM14-5-S5 3TNM88F-UGGE (web 3TNV88F-UGGE). Không gộp mã gần giống.

### Tệp `.tsv` (cột `phan`)
`to-s5-nap` (42 tờ: n, URL, tổ máy, động cơ, lý do nhận) · `to-s5-tho-thieu` (339 giá trị tờ ghi mà bản ghi không có) · `to-s5-ghi-chu` (ghi chú bộ đọc của 42 tờ) · `nap-khi-ban-chuan` (doc / NCC / giá trị trước → sau) · `top30-vao-ra` (lượt, vào/ra, hạng, NCC, gốc, nhánh, lý do, chi tiết loại, dòng) · `top30-doi-hang`.

### Cách đo
Cây gốc `wt-base` = origin/main 7a9743c7; chữ tờ từ `pdf-dot-1/tai` (không tải lại); `sheet-datasheets.mjs voltgent --urls <2.407 link> --text-cache … --accessed 2026-12-12` → 593 tờ (551 cũ y nguyên từng byte + 42); chèn bảng theo n. Top 30: `do-gop.mjs` hai cây, cùng bidhist tải 13/12/2026 07:15Z (lưu ngoài repo); lý do từng dòng: tính lại `candidates` các lượt đổi ở cả hai cây (điểm / luật loại / chữ lý do).
