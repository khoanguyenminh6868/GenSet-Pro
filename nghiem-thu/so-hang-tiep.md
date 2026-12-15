# so-hang-tiep — số của hãng còn thiếu (nối #1725; Khoa hỏi vì sao 1103A-33TG1 thiếu số của hãng)

**Kết luận:** 5 PR NHÁP, không merge. A #1738 và B #1739 CI XANH, chốt SHA (dưới); C, D, E cũng CI XANH, chốt SHA (bảng dưới).
| PR | nhánh | SHA chốt / đầu | việc | Gợi ý |
|---|---|---|---|---|
| **#1738 A** | feat/so-hang-tiep-a | **7839dd93e7fb277661c29ff1854649d8afe13300** (CI xanh: suppliers, web, api, server, spec-diff) | dòng tệp nguồn tờ hãng mà bảng bỏ | không đổi (băm 890d306b) |
| **#1739 B** | feat/so-hang-tiep-b | **75882bbfbe6ef74f24315e5fb6bc5ab0bb7c00b7** (CI xanh: suppliers, server) | 5 động cơ Mitsubishi n7001 là động cơ của hãng | không đổi (makers chỉ màn dùng) |
| **#1740 C** | feat/so-hang-tiep-c (base = nhánh A) | **e723e04489fbcda11c0fd9d1d4290f8fb37bed72** (CI xanh: suppliers, server) | bảng nhiều model / trang series Yuchai, Weichai, Baudouin | không đổi (băm 890d306b) |
| **#1743 D** | feat/so-hang-tiep-d | **dcabb434c1d5d994ac52dc140c2cd64f69c29c79** (CI xanh: suppliers, web, server, spec-diff; sửa Playwright mong '10,2 L') | dung tích nước làm mát / dầu trong spec-norm | otherOf đổi 1.935 động cơ (ghi chú dung tích); **top 30 0 khác** (990 gói, 1.129 lượt) |
| **#1742 E** | feat/so-hang-tiep-e | **fccd02ae27acad80e06f9fc64e7c0d9b9c077e81** (CI xanh: suppliers, web, server) | một số hãng hai nguồn khác điều kiện: in một lần | không đổi (bot không gọi) |
**1103A-33TG1 sau A:** số xi lanh 3, dầu "7.9 litres", điện áp 12 VDC, hệ thống phun Direct Injection in "số của hãng Perkins" (trước: "Không có thông tin chính thức"); sau D nước làm mát "10,2 L" (trước "10.2 litres … chữ nguồn, chưa đọc ra số"). Ảnh `so-hang-tiep/A-1103A33TG1-1366.png`, `-375.png`, chữ `A-1103A33TG1-chu.txt`. Còn "Không có thông tin chính thức": điều tốc (tờ chỉ ghi Woodward ở "Optional equipment"), khí thải, khởi động, khí xả — tờ n1032 không ghi dạng nhãn | giá trị.
**A — đếm thẳng từ `suppliers/sources/`** (script riêng: mọi tờ "Datasheet:" một-model của NCC hãng, dòng "nhãn | giá trị" + nhãn vỡ hai hàng + "volt starter motor"): mục hãng có ghi mà doc chưa có số hãng **130 → 21** (còn: 6 dung tích Cummins "(… in.3)" — C3; 4 tờ họ model 4008TAG1A/2A; S12H-PTA tự mâu thuẫn — C2; 1 ô bị cắt "air charge-air cooler (integrated in"; 9 dòng đếm nhầm là tốc độ). 115 số mới kiểm hết với chữ nguồn: 0 lỗi; 59 mục mới + 82 mục cũ thêm id hãng; 0 mất.
**B:** S6U-PTA, S6U2-PTA, S8U-PTA, S12U-PTA, S16U-PTA nay `makers` = mitsubishi-engines (OWN_ENGINE theo model, 5 dòng nguyên văn bảng Medium Speed); 5 doc đổi, 11.127 giống. Quét cùng lớp: chỉ còn cameo-power / hanma-tech (Khoa đã chốt không căn cứ) và Baudouin 12M33G14N0/6 (giữ).
**C:** 1.207 mục để lại (khử trùng tsv cũ): **708 nay in đậm** (Yuchai 393, Baudouin 291, Weichai 18, Perkins khí thải 6), 499 còn (perkins-wuxi / hanma / jichai / quanchai để riêng; zichai / baudouin / googol bảng danh mục lệch cột; trang perkins.com chữ in đôi). 813 số kiểm lại vị trí cột / hàng / trang + tệp nguồn: 0 lỗi; 261 mục mới + 544 mục cũ thêm id; 95 doc thêm `makers`.
**D:** 0 NCC mất khỏi (doc, trường); 6.537 mục đổi cách ghi (3.244 chữ → số lít; 2.165 thiếu đơn vị → L theo nhãn / ô đơn vị); 14.561 ô kiểm: 0 lỗi; khoảng / gallon / hai số giữ nguyên văn.
**E:** số hãng có ≥ 2 điều kiện trên màn **275 → 0**; 1104C-44TAG1 "80 kW (…; điều kiện: liên tục (prime), 1800 rpm, 60 Hz, công suất net)". Playwright 12 spec màn Động cơ / Tổ máy / lọc 106 / 106.
**Chung:** 0 số NCC bị gắn cờ hãng (mọi id thêm là NCC `engine_maker`; phần NCC của mục vẫn ở "Số liệu từ NCC"); màn 375: 0 phần tử tràn (1103A-33TG1, S12R-PTA, QSB7-G5, DP126CAK, S12U-PTA, YC6MK420L-D20, 6M21G440/5).
**Câu hỏi:** `cau-hoi/so-hang-tiep.md` C1–C6 (C1 chặn #1743; còn lại không chặn).
**Quy trình:** force-push nhánh A sau rebase bị từ chối quyền → không lách: đặt lại nhánh về đầu đã đẩy, gộp `origin/main` bằng merge commit (cây giống hệt bản đã đo, `git diff` rỗng). Không có id phiên điều phối trong brief nên không gửi tin. Ba lần dùng python thay chuỗi (một ở test A, hai ở script soát tạm) và heredoc cho script tạm ngoài repo — PHIEN-CON cấm cho mã; mã commit chỉ sửa bằng Edit / Write.
**Thứ tự triển khai:** A trước C (C chồng A). Bot Windows phải chạy `std-engine.mjs` có `extMaker` (A) TRƯỚC khi bản chuẩn A / C được đăng, nếu không cờ `maker` của mục cũ lọt vào engineStd (xi lanh / dung tích) của Gợi ý.

---

## Chi tiết

### A — `makerSourceUses` (spec-standard.mjs)
- Nguyên nhân: `maker-datasheets.mjs` (`makerSheet`) chỉ giữ dòng có ô khớp `SPEC[key].ok` của catalog → "| Number of cylinders | 3 vertical in-line" ("3 v" không khớp), "| Starting voltage | 24-volt", nhãn vỡ hai hàng, "Combustion system" (catalog không biết nhãn) không bao giờ vào bảng `specTables` → modelFacts / makerSheetUses không thấy.
- Luật: NCC `engine_maker`; mọi bảng của nguồn n là "Datasheet:" không tiêu đề cột ghi đúng một model (`makerSourceIndex`; tờ họ model "4008TAG1A/2A" bỏ, "| DP086CE | 50/60Hz" không phải họ model — `familyTitle`); dòng hai ô chưa có trong bảng; khoá cyl / disp / oil / coolant / elecv / fuelsys / chargeA (+ dòng "| 1,500 RPM (50Hz) | 1,800 RPM (60Hz)" HD Hyundai); kiểm riêng từng khoá; khoá có hai giá trị khác nhau trong tờ thì bỏ; "12 volt starter motor" chỉ ≤ 2 hàng dưới "Electrical equipment"; xi lanh bỏ khi tờ tự mâu thuẫn hình học (SN.selfCheck); "50.3 litre (3067 in.3)" không đọc.
- Bag riêng `ext`, `src.table` null (dòng không thuộc bảng nào). `extMaker`: mục cũ của NCC nhận id hãng qua ext có cờ `maker` chỉ nhờ ext → `noExt` bỏ cờ (không thì engineStd đưa cờ tới bot: lần đo đầu 25 động cơ lệch `maker`, đã sửa). API `KEEP_SUP` mang `extMaker`. Đổi phụ: 124 mục công suất cũ của #1725 nay mang `extMaker` (chỉ thuộc tính).
- spec-norm `elecv` nhận "24-volt", ", negative ground": trên 230.061 bản ghi / ô danh mục chỉ 1 khác (ô huali-shandong "24 V, negative ground", không là dòng catalog).
- Số mới (A trong `so-hang-tiep.tsv`, cột `muc` = A): xi lanh 26, hệ thống phun 28, điện áp 20 (8 nhãn, 12 dòng văn xuôi), dòng sạc 16, tốc độ 16, dung tích 5, dầu 4. Còn lại: `so-hang-tiep-a-con-lai.tsv`.

### B — OWN_ENGINE theo model
- `ownEngine` nhận căn cứ theo `models` (số của 5 model tới từ brochure n7001 qua makerPowerItems, không qua e.uses). Câu trích "The Mitsubishi diesel and gas engine line up for power generation" + 5 dòng bảng; test kiểm nguyên văn và dòng mở bằng đúng mã. Ảnh `B-S12UPTA-1366.png`.

### C — `makerFactUses`
- Đọc lại ĐÚNG fact modelFacts (không bộ đọc mới). Bẫy: fact bảng ngang Yuchai có `sheet: true`; bí danh hai dòng tiêu đề / chung ô ("YCB6.9TAA180-G20 (YC6B180L-D20)"); Weichai "Engine Model"; `u.line` null để `nextCellOf` không ghép ô model khác.
- Kiểm (C trong `so-hang-tiep.tsv`): bảng ngang — tự tìm cột có tên / bí danh = model trong mọi dòng tiêu đề, đếm từ phải, ô chứa số; bảng dòng máy — hàng có ô model, cột nhãn chứa số; trang series — trang liệt kê model, tiêu đề series là tiền tố mã; dòng có trong tệp nguồn. 813 / 813 đạt.
- Còn lại theo mục: `so-hang-tiep-con-lai.tsv` (cột `sau`: "nay in đậm" / "còn lại").

### D — spec-norm `capacity`
- Chi tiết từng mục đổi: `so-hang-tiep-d.tsv` (trước → sau, id NCC). Gợi ý: `otherOf` coolant_capacity đổi ở 1.114 động cơ, oil_capacity 1.872 (tổng 1.935 động cơ khác nhau); engineStd 0 khác; danh mục + modelFacts cùng băm. `stdOtherChecks` chạy SAU khi chọn cấu hình; check `stdOther` vẫn tính như chưa rõ trong khoá xếp hạng → thứ tự theo lý không đổi.

### E — gộp điều kiện
- `makerSplit` thêm `mkPart` cho mục phần hãng; `powerOf` gộp điều kiện khi mọi mục của số là phần hãng (`condUnion`). Không sửa `web/index.html` (phiên khác đang làm ô lọc). `loc-dong-co.js` lấy khoá theo nhãn số, không theo điều kiện.

### Top 30 của #1743 (D) — Khoa duyệt C1 15/12, đo trên cloud
- `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <cn> <out.json>`: gốc main 646093a0 (`--save-bidhist`, bidhist tải 2026-12-15T02:34:48Z, lưu ngoài repo) ↔ nhánh dcabb434 (`--bidhist` cùng tệp), cùng `cn` của 646093a0. 990 gói, 438 NCC, 1.129 lượt, 0 lượt lỗi cả hai bên.
- Kết quả: `base.json` và `d.json` **giống từng byte** → 0 dòng vào / ra top 30, không có dòng nào cần giải thích. Đúng như lý: `candidates` không đọc coolant / oil của bản chuẩn; `otherOf` chỉ vào `stdOtherChecks` sau khi chọn (ghi chú check dung tích), và khoá xếp hạng tính `stdOther` như chưa rõ.
- Lưu ý sửa: trước đây PR #1743 và câu C1 ghi "không đo được top 30 ở phiên này (không có HSMT)" — sai; `do-gop.mjs` đọc bidhist qua web trên cloud.
### Việc còn lại
- C3 (Khoa duyệt 15/12): sửa bộ đọc dung tích xi lanh chung của spec-norm để "50.3 litre (3067 in.3)" (6 tờ Cummins n1001–1004, n1006, n1007) ra 50.3 L, PR riêng, đo top 30 bằng `do-gop.mjs` (dung tích là trường Gợi ý dùng). Chưa làm — giao phiên mới (context phiên này đã dài).

### Phép kiểm và nơi chạy
- Tự chạy (script tạm, không commit): dump bản chuẩn 438 NCC (main 506e993b → 646093a0 sau khi main tiến), so theo nội dung (mục / id / thuộc tính / thứ tự / makers), băm Gợi ý (`std-engine` indexOf + otherOf qua `rowOf` sup, JSON), băm `CAT.build` + `modelFacts`, spec-norm trên mọi bản ghi + ô, census nguồn (A), kiểm số mới (A, C, D), khảo sát điều kiện (E), Playwright chụp màn dữ liệu thật.
- Test tự chạy: A — suppliers 3.511 / 3.514 lần đầu (1 hỏng: raw phải có trong bảng nó trỏ → `src.table` null; chạy lại 22 / 22), api 239, spec-norm 251, web static 70, verify 0 lỗi, quality --check đạt. C — suppliers 3.516 / 3.518 (2 skip). D — suppliers 3.518 / 3.523 (3 ca so-hang-con-thieu mong chữ "10.2 litres" → sửa, 13 / 13), spec-norm 265 / 265, verify 0, quality đạt. E — Playwright 106 / 106, static 45 / 45.
- CI: A https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49436914071 (suppliers), 49436914084 (web), 49436914083 (api), 49436913997 (server), 49436914111 (spec-diff); B 49432074991 (suppliers), 49432075044 (server).
