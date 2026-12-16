# html-o-gop — bộ đọc bảng HTML theo ô gộp + cnpcjichai (16/12/2026)

**Kết luận.** A xong: `htmlToText` (suppliers/crawl-specs.mjs, hàm mới `gridTables`) dựng lưới đầy đủ cho bảng HTML có
rowspan / colspan — ô rowspan chép lại chữ ở mọi hàng nó phủ, colspan ở mọi cột, đúng chữ ô gốc, không suy ra số. Đọc lại
8 trang jichai.com đang có (n101–n106, n111, n112; n105 tháp đèn chỉ ở `specs/`): "| L6190ZLC-1 | 750/1020 | 1200" nay đủ
12 ô, C6190ZLC 39.13 nằm đúng cột dung tích. B (cnpcjichai) KHÔNG nạp ở phiên này: có giá trị mới (tỉ số nén 14.5:1 / 14:1
của 22 model, 4 tổ máy 2400–3900GF…) nhưng có 12 ô khác số jichai.com cùng model → câu C1 chờ Khoa.

**PR.** #1818 (nháp, base main), nhánh `html-o-gop`, đầu nhánh `ef4340db202264e34c1fd9689d2775aca175ad3f` (rebase lên origin/main 9214a944). Không có PR B.

**Số liệu chính.**
- spec-diff MỌI NCC (gốc 2502a152 ↔ nhánh): 87.996 = 87.996 bản ghi, khác 65 — CHỈ jichai (7 bảng), chỉ cũ 0, chỉ mới 0,
  đảo vai 0 → 0, 0 giá trị cũ đổi / mất; thêm: cyl 59, bore 59, engPower 53, speed 55, disp 58, dims 48, weight 48, fuel 2,
  start 2 (mọi dòng con của khối rowspan nay có đủ ô). "Chưa đọc được" mọi lý do: y gốc. "Cần soát tay 204": đều là ô của bản
  ghi động cơ không có công suất tổ máy (không kiểm được, không phải sai); tự soát: mọi ô thêm là ô của chính dòng trong lưới mới.
- modelFacts (toàn bộ cn/, cùng mã, jichai cũ ↔ mới): fact jichai 38 → 218; mất HẲN 0 (7 fact disp "mất" chỉ vì chữ dòng
  đổi, cùng khoá + giá trị có lại ở dòng mới); thêm bore 59, cyl 59, disp 65, fuel 2, start 2. Giá trị sai đã sửa: 0 (main
  chưa từng đọc ô lệch của các dòng này — "tiêu hao = 39.13" là cách đọc của agy lô 5, không có trên main).
- Bản chuẩn (spec-standard --out, toàn bộ 11.764 doc, jichai cũ ↔ mới, cùng mã): doc chỉ cũ 0 / chỉ mới 0, doc đổi 63 (đều engine jichai), giá trị MẤT 0 — 3 dòng "mất" ở engine:8190ZLC (bore_stroke 190×210, inline, 8 xi lanh) có lại y giá trị, chỉ thêm jichai vào ids + maker:true; thêm 389 (cyl / layout / bore 57, disp 56, speed 55, kWm 53, hp 52, start 2). 6 cặp doc+trường có 2 giá trị mới (A12V190ZLC1, G12V190ZLC1: trang có hai model khác nhau "G12V190ZLC1" 1000 kW 1450 rpm và "G12V190ZLC-1" 750 kW 1200 rpm, khoá chuẩn hoá bỏ gạch nên gộp một doc — luật khoá có sẵn, không do PR này; tương tự A12V190ZLC1 / -1). Danh sách: `nghiem-thu/html-o-gop-ban-chuan.tsv`.
- verify 0 lỗi (439 bản ghi; one-source 236, 0 lỗi). Test mới `suppliers/html-o-gop.test.mjs` 10 / 10.
  Test liên quan (cao-lai-83, crawl, duong-kinh-hanh-trinh(-2), may-tau-phan-loai, mecca-specs, so-hang-tiep-c, tan-so-khoi-chua-chac, maker-pages, bang-ngang, spec-readers): pass hết (spec-readers fail 1 lần trong lô chạy chung do máy quá tải / timeout, chạy riêng 4 / 4).
- quality --check (sau rebase lên origin/main 9214a944, có #1810 ghi lại mốc bồn dầu): exit 0 "không chỉ số nào xấu đi quá ngưỡng". Trước rebase (gốc 2502a152) exit 1 "tank: thiếu enclosure" y hệt cả khi dùng jichai.json cũ → lỗi của main lúc đó, #1810 đã sửa.
- Bộ đọc mới trên MỌI tệp HTML có trên máy (2.586 tệp ở genbid-work + trang tải lượt này): 606 có ô gộp, chữ đổi 499,
  `tablesOf` đổi 403; dòng ngoài bảng đổi 0. Ghép được với 43 tệp nguồn đã lưu (trang hãng nạp bằng `--html`): 217 dòng sẽ
  khác NẾU đọc lại (183 đang ở bảng `cn/`), PR này không đọc lại → câu C2.

**Câu cần Khoa quyết** (đủ ở `cau-hoi/html-o-gop.md`): C1 nạp cnpcjichai thế nào (đề xuất: 3 trang tiếng Anh, bỏ 3 dòng
khác số, đo top 30); C2 tệp nguồn trang hãng đã nạp giữ nguyên tới khi nạp lại từng hãng (đề xuất giữ).

Top 30: KHÔNG đo trên máy (brief); jichai thêm fact bore / cyl / disp cho ~59 động cơ jichai → `candidates` đổi điểm (8 ×
số khoá fact) ở gói có động cơ jichai: phiên soát cloud đo.

---

## Chi tiết

### Luật dựng lưới (`gridTables`)
- Chỉ bảng TRONG CÙNG (không chứa `<table>`), chỉ bảng có rowspan / colspan ≥ 2: bảng khác ra y từng ký tự như cũ.
- rowspan chép chữ ô xuống mọi hàng nó phủ (cắt ở cuối bảng), colspan chép sang mọi cột; ô trống của lưới là ô rỗng.
- Viết MỘT lần (như cũ): (1) tiêu đề phần — ô có chữ duy nhất của hàng, phủ tới cột cuối ("| Perkins Series（60HZ）",
  kofo "| | Equip with Radiator …"), vì `tablesOf` đọc dòng một ô là đề mục; (2) nhãn hàng ở cột 0 colspan khi một hàng khác
  tách các cột đó thành nhãn nhóm rowspan + nhãn con (Yuchai "| Model |" trên "| Generator | PRP(kWe) |"), vì bộ đọc ngang
  lấy giá trị là n ô cuối và tên model là các ô sau ô đầu.
- Ô CHÉO nhau (ô của hàng này bắt đầu giữa một ô của hàng khác và vượt qua nó; cnpcjichai.com G12V190 / 8190 / Diesel Genset:
  tiêu đề "| A-2 | A-1 (colspan 2) | …" trên "| 500kw (colspan 2) | 600kw (colspan 2) | …"): không có cột để chép → để
  nguyên cả bảng như bộ đọc cũ.
- `<thead>` vẫn bị đọc như thẻ ô ("<th…") như trước: dòng đầu mở bằng ô rỗng (không sửa, đổi là đổi mọi trang có thead).

### jichai.com đọc lại (tải thẳng, 13 trang, 0 lượt Firecrawl)
Chữ ngoài bảng của 7 trang có tệp nguồn: y tệp cũ (0 dòng khác). Mọi dòng bảng cũ là dãy con theo thứ tự của dòng mới
(0 dòng lệch). n107–n110, n113: chữ y cũ (bảng không ô gộp). n105 (I Series Lighting Tower, chỉ ở `specs/`, bị `OTHER`
chặn ở cn/): dòng nhãn colspan "| Basic Model |" và nhãn nhóm "Dimensions" nay đúng lưới. Từng bản ghi / giá trị: phần
`1-spec-diff` của `html-o-gop.tsv` (384 dòng), fact: phần `2-modelFacts`.

### cnpcjichai.com (B)
8 trang tải thẳng (www 6, ru 1, tr 1; 0 lượt Firecrawl). So với dòng jichai.com cùng model (phần `4-cnpcjichai`, 375 ô):
như jichai.com 114, MỚI (jichai.com không có cột) 133, KHÁC 12, model không có trên jichai.com 36 (tổ máy 2400GF / 2800GF /
3200GF / 3900GF), ô không theo cột 80 (hai trang ô chéo). `pageSheets` chỉ ra bảng cho H12V190 / L6190 / A12V190 (www) và
trang tr.; thử thêm vào hồ sơ (không ghi): `fromSupplier` ra 13 bản ghi động cơ mới — gồm cả số khác jichai.com (9300 kg,
≤188 g/kWh) — `modelFacts` 0 fact thêm. Vì vậy không nạp khi chưa có quyết định C1.

### Bẫy mới (đã ghi suppliers/CLAUDE.md, mục to-hang-html bẫy 3)
Tệp nguồn đã lưu là chữ của bộ đọc cũ; đọc lại trang hãng đã nạp bằng `--html` sẽ ra dòng khác (Yuchai hàng tên thứ hai
"(YC4A140-D30)" thành "| Model | (YC4A140-D30) | …" do ô "Model" rowspan 2 → tên thứ hai không còn được `makerAcrossFacts`
nhận; hd-hyundai, baudouin tiêu đề nhiều tầng đủ cột).
