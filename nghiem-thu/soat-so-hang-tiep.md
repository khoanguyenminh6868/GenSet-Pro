KẾT LUẬN: #1738 A ĐẠT 7839dd93e7fb277661c29ff1854649d8afe13300 | #1739 B ĐẠT 75882bbfbe6ef74f24315e5fb6bc5ab0bb7c00b7 | #1740 C ĐẠT e723e04489fbcda11c0fd9d1d4290f8fb37bed72 (chồng A: merge A trước) | #1742 E KHÔNG ĐẠT fccd02ae27acad80e06f9fc64e7c0d9b9c077e81
# Soát độc lập so-hang-tiep (A, B, C, E) — phiên con soat-so-hang-tiep, 15/12/2026

**Soát đúng 4 SHA ở dòng 1** (đã đối chiếu `gh api pulls`: đầu nhánh khớp). #1743 D không soát (chưa chốt). Nền gộp thử: `origin/main` 0d342c9f06f55ab8fba85d5629b72e1f71c26339 (#1747), mới hơn nền tác giả đo (506e993b / 646093a0) 4 PR.

## Tóm tắt
1. **A ĐẠT.** 115 số mới của tờ hãng (Perkins, Cummins, HD Hyundai, Mitsubishi), tự so từng số với chữ tờ: **0 lỗi** (dòng có trong tệp nguồn, ô chứa giá trị, mọi bảng của nguồn là tờ MỘT model đúng khoá, 600 ký tự đầu tệp nhắc model, đơn vị như nguồn). 4 điều Khoa duyệt 15/12 đúng từng ca: S12H-PTA n1003 KHÔNG có số xi lanh; 12 dòng "12/24 volt starter motor" đều nằm ngay dưới "Electrical equipment" (1104C-44TAG2 n1035 lấy 12 V, bỏ "24 volt" tuỳ chọn); "Combustion system" → hệ thống phun (28 mục); "1,500 RPM (50Hz) | 1,800 RPM (60Hz)" → tốc độ 1500 / 1800 rpm của hãng (16 mục, 8 model HD Hyundai).
2. **B ĐẠT.** Chỉ đổi `makers` / `makerKeys` của 5 doc (S6U-PTA, S6U2-PTA, S8U-PTA, S12U-PTA, S16U-PTA); `fields` từng byte như main; 5 dòng bảng Medium Speed và câu trích có nguyên văn trong n7001; công suất prime / standby 900 / 1000 / 1200 rpm của S12U-PTA khớp brochure (2182 / 2255, 2429 / 2518, 2576 / 2703 kWm).
3. **C ĐẠT (chồng A).** 813 số mới (Yuchai 393, Baudouin 396, Weichai 18, Perkins khí thải 6) tự so lại: cột model tính lại từ dòng tiêu đề + dòng bí danh, ô đúng cột và đúng số, Baudouin: model có trong bảng model của trang, nhãn trang chỉ MỘT giá trị, số xi lanh = tiền tố mã model; **0 lỗi**.
4. **E KHÔNG ĐẠT.** Gộp điều kiện làm **mất cặp mức công suất ↔ tốc độ** ở 5 model (và nhiều tần số / tốc độ ở 28 số): ví dụ TAD840GEB 194 kWm nguồn ghi "dự phòng, 1500 rpm, 50 Hz, net" và "liên tục, 1800 rpm, 60 Hz, net" → màn in "liên tục (prime), dự phòng (standby), 1500 rpm, 1800 rpm, 50 Hz, 60 Hz, công suất net" (chụp màn thật, bản trước giữ hai điều kiện riêng). Chi tiết dưới + tsv.
5. **Gợi ý cấu hình KHÔNG đổi (cả bốn PR và cả chuỗi): đo riêng, 6 bản (main, A, B, C, E, chuỗi) cùng băm** trên đầu vào `candidates`: `CAT.build` (8056d5d6b6f510a7), `modelFacts` stdKeys=false (891982641883b585) và =true (187e1c85998d6964), spec-norm trên 210.273 fact (5fd882b4063b7b09) và 343.605 spec của danh mục (1e5c409ee7e5e3e8), bản chuẩn bot thấy `std-engine` indexOf 6.953 model (02bf589688894efa) + otherOf 4.640 (b19f9aaf9cffd82b). Thử độ nhạy: chạy mã `noExt` CŨ trên dữ liệu mới thì 215 model đổi (cờ `maker` lọt tới bot) → băm bắt được thay đổi, và `extMaker` của A là bắt buộc. Không chạy top 30 cloud (đầu vào Gợi ý giống từng bit nên đầu ra giống); điều phối cần top 30 thì báo.
6. **Gộp thử main mới nhất:** A, B, E mỗi cái gộp sạch; C gộp sạch trên A; cả chuỗi A+C+B+E gộp sạch. **#1738 hiện KHÔNG xung đột** (GitHub: `mergeable_state` clean; git tự gộp được `suppliers/CLAUDE.md` và `web/spec-norm.js`), không có tệp xung đột để ghi; xung đột tác giả thấy là của nền cũ.
7. **Thứ tự triển khai (bắt buộc):** bot Windows phải chạy `std-engine.mjs` có `extMaker` (A) TRƯỚC khi đăng bản chuẩn mới; đăng trước thì 215 model đổi điểm Gợi ý. Merge A trước C (C có base A).
8. **Cần Khoa:** xem `cau-hoi/soat-so-hang-tiep.md` (C1 cách sửa E; C2, C3 không chặn).

## Số liệu so trước ↔ sau (tự chạy, dữ liệu thật 438 NCC, 11.132 doc, nền main 0d342c9f0)
| | doc đổi | mục mới | id hãng thêm vào mục cũ | mất | đổi thuộc tính ngoài cờ |
|---|---|---|---|---|---|
| A | 118 | 58 | 83 | 0 | 0 (212 mục đổi cờ `maker` / `ext` / `extMaker`) |
| B | 5 | 0 | 0 | 0 | 0 (chỉ `makers` / `makerKeys`) |
| E | 0 (chỉ mã web) | 0 | 0 | 0 | 0 |
| chuỗi A+C+B+E | 341 | 319 | 627 | 0 | 0 |
- 0 doc mất, 0 trường mất, 0 mục mất, 0 id mất. 0 NCC không phải `engine_maker` bị thêm id; mọi mục có cờ `maker` đều có NCC hãng trong `ids` (main 20.374 → chuỗi 21.228 mục cờ).
- Hai chiều: 928 bản ghi `audit` (ext) mới ↔ mục doc: mọi bản ghi có mục đúng giá trị (đọc lại số từ ô nguồn bằng script riêng); mọi (mục, id hãng) mới có bản ghi tương ứng (36 mục `cyl_layout` "inline" / "V" sinh từ cùng ô xi lanh, đúng: "vertical in-line" → inline, "12/60°V" → V).
- Lưu ý nhỏ (không chặn): S12R-PTAA2 có hai giá trị hệ thống phun của cùng hãng ("pump-line-nozzle (2x in-line pump)" của nguồn cũ, "direct injection" của n1005); 6 mục khí thải Perkins (404D…, 1104C) có `raw` lặp đôi chữ trang perkins.com ("… … …") nhưng màn không in raw (khí thải đọc theo thang / mức).

## Phép kiểm: CI / tác giả / tự chạy
- **Từ CI (ĐÚNG SHA, xanh, không chạy lại):** A: suppliers, web, api, server, spec-diff (0 bản ghi đổi, 0 thông số spec-norm đổi) https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49436914071 (+ .../49436914084, .../49436914111). B: suppliers, server .../runs/49432074991. C: suppliers, server .../runs/49438850293. E: suppliers, web, server .../runs/49441149775 (+ .../49441149787). Nền các lượt CI là main cũ hơn.
- **Từ tác giả (không dùng làm căn cứ ĐẠT):** số đo trong body PR.
- **Tự chạy trên chuỗi gộp main mới (3520bff27283bae94b7ae70d0aa5dcd8945a1bb3):** `verify.mjs` 438 bản ghi 0 lỗi; `node --test suppliers/*.test.mjs` 3.551 (3.549 qua, 0 hỏng, 2 bỏ qua); `web/test/spec-norm.test.mjs` 254 / 254; web static + shim + investor + loc-dong-co 70 / 70; Playwright 122 / 122 (13 tệp spec Động cơ / Tổ máy / bản chuẩn); `quality.mjs --check` không chỉ số nào xấu đi; `tab-to-may-so.mjs` trên bản chuẩn của chuỗi: 0 lệch (49.633 model tổ máy, 451.369 giá trị).
- **Script riêng (ngoài repo, scratchpad phiên):** dump `standardOf` main / A / B / E / chuỗi + audit; so doc; tự kiểm 928 số với tệp `suppliers/sources/<id>/<n>.md`; băm đầu vào Gợi ý; chạy `web/spec-std.js` main ↔ E trên 2.285 doc động cơ.

## Chi tiết E (KHÔNG ĐẠT)
- Chạy `makerSplit` + `groupOf("power")` của main và của E trên MỌI doc động cơ chuỗi (2.285 doc có công suất): 113 doc đổi, chỉ phần hãng (`mk`); phần NCC và bản đầy đủ như cũ. 1.477 số công suất của hãng không đổi; 278 số bị đổi chữ điều kiện: **107** gộp vào đúng một điều kiện có sẵn (đúng ý, an toàn), **143** hợp hai điều kiện khác loại, mỗi loại ≤ 1 giá trị ("1500 rpm, net" + "50 Hz" → "1500 rpm, 50 Hz, net"; không nguồn nào ghi đủ cả bốn loại cùng lúc nhưng không mâu thuẫn), **28** hợp có ≥ 2 giá trị cùng loại.
- Trong 28 ca đó, **10 mục / 8 model mất cặp** (số nguồn ghi hai tổ hợp, màn in tích của chúng): 2206CE13TAG2 349 kW, DP054CBK 179 kWm, S12HPTA 980 kWm, S16RPTAA2 1939 kWm, TAD840GEB 194 kWm (**mức công suất ↔ tốc độ mất cặp: 5 mục**, nặng nhất: người đọc không biết số này là "dự phòng ở 1500" hay "liên tục ở 1800"); TAD1345GEB 431 kWm, TAD842GE 261 / 287 kWm, 6M33G2D0/S 575 / 633 kWm (tốc độ ↔ tần số, cặp suy được 1500 ↔ 50, 1800 ↔ 60 nhưng vẫn in tích). 18 ca còn lại chỉ có MỘT loại nhiều giá trị ("50 Hz, 60 Hz"; "dự phòng, liên tục" cùng số): trung thực nhưng gộp.
- Cách sửa đề xuất: chỉ gộp khi hợp có TỐI ĐA MỘT giá trị mỗi loại (107 + 143 ca, đúng mục tiêu hết lặp chữ); hợp có ≥ 2 giá trị cùng loại thì giữ từng điều kiện riêng như main (28 ca). Danh sách 28 ca có trong tsv (cột kết quả).

## Tệp
- `nghiem-thu/soat-so-hang-tiep.tsv`: 961 dòng = 928 số mới (A 115, C 813) với dòng nguyên văn + giá trị doc, 5 doc B, 28 ca E.
- Không sửa mã, không đẩy nhánh PR, không merge, không commit mã vào repo; chỉ báo cáo + trạng thái + câu hỏi trên `dieu-phoi`.
