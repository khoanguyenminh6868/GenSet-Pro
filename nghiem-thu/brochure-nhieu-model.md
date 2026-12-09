# Nghiệm thu: brochure nhiều model (PR nháp #1418, Khoa 09/12/2026 giao)

Tóm tắt
- Nhánh brochure-nhieu-model 62da4a49, gộp main 2257be40. PR nháp #1418, chưa merge.
- Bộ đọc mới `suppliers/brochure-ratings.mjs` (`brochureRatings`): mỗi số gắn đúng hàng (model) + cột (mức, tốc độ, Hz) của chính bảng.
  Bố cục A (Baudouin / Perkins), B (Mitsubishi cặp kWm / kVA + rpm + Hz), C (HD 2025 ô "Standby / Prime / Continuous").
- Nạp 11 brochure chính hãng, nguồn 7001+, chỉ nguồn + tệp chữ `pdftotext -table` thô (KHÔNG specTables → danh mục / bản chuẩn không đổi):
  baudouin 7001–7007, hd-hyundai-infracore 7001–7002, perkins 7001, mitsubishi-engines 7001. Chỉ `sourceRatings` (`RT.eng`) đọc.
- Chốt chặn: `maker-datasheets` đường PDF thường từ chối tờ có ≥ 2 model ("dùng --brochure").
- Việc nhỏ: `makerConstCells` nhận "| Bore mm |" / "| Stroke mm |"; thêm dòng Stroke nguyên văn QSK50-G7 (n1005), QSK60-G6 (n1008).
- Sửa theo soát #1418 (Khoa chốt N1–N3): L1 −13 prime Mitsubishi cột "91% Load" (standby vẫn đọc); N1 −33 prime HD 7001 bảng Regulated
  (Stationary) "for reference only" (20 mã đuôi K / S); N2 −2 prime mã "^" ở 7003 (bỏ theo dấu của mã, mọi tờ); N3 "4M06GT20/5a" → "/5" (3 mã).
  So mọi bản ghi trước ↔ sau (br-ab): 1.130 → 1.082, chỉ đúng các số trên đổi (0 số khác đổi).
- Đếm bù công suất (RT.eng nhánh ↔ modelFacts + RT.eng gốc): 337 động cơ có số brochure; 316 trước chưa có số nào (243 có NCC chào,
  73 chỉ có trong tờ hãng); 21 đã có số: 0 cặp cùng mức / tốc độ lệch > 3 %.
- Đo:
  - verify: 440 bản ghi, 0 lỗi; one-source.json 236 bản ghi, 0 lỗi.
  - spec-diff git:2257be40 ↔ nhánh: 65.334 → 65.334 bản ghi, 0 đổi / mất / thêm; đảo vai 0 → 0.
  - test: brochure-ratings 12/12; spec-readers, spec-stamp, to-hang-b, to-hang-ban-chuan, maker-pages, ratings, sheet-formats, doc-dung-tich 81/81.
  - top 30 do-gop (bidhist genbid-work\doc-cache, 874 gói / 993 lượt), gốc 2257be40 ↔ nhánh: tệp kết quả GIỐNG HỆT từng byte → 0 lượt đổi
    hạng 1, 0 dòng đổi. Lý do: công suất brochure chỉ vào RT.eng (kwmOf, one-source-rules, makerCtx), `candidates` không đọc RT.eng.
- Lỗi đã tự bắt trước soát: khoá rác "5^", "6^", "5A" (keysOfModel tách "/6^") → một hàng một khoá `CAT.keyOf(model)`.
- Chưa nạp / chưa đọc (ghi ở suppliers/CLAUDE.md): Cummins 0057734 / 0058419 (tên model không trên hàng), Baudouin 60 Hz card (mất dòng
  mức), tờ RPM đứng đầu hàng, tờ DCP, FPT (bảng tiếng Ý), MTU (mục từng mức), Scania, Deutz, Kohler, HD leaflet hai cột trang,
  Mitsubishi 1485 / 2970 rpm, 25 trang HTML (việc bộ đọc HTML), brochure ĐẦU PHÁT (Stamford / Mecc / LS: chỉ chốt chặn).
- Không nạp (không phải hãng): weichai.com.vn, dbmoteurs.fr, volspec.co.uk, mtu-allison.com.ar.

Chi tiết
- Luật bỏ của bộ đọc: COP / DCP; cột mức tải "N% Load"; hàng Switchable / Derate; prime mã "^"; prime bảng dưới câu "Prime/Continuous power
  rating for reference only"; model hai hàng khác số cùng mức / tốc độ (6M21G460/6 tờ 7001); cột sai thứ tự (kWm ≤ kWe, kVA < kWe,
  ESP < PRP: bắt lỗi gõ của tờ 16M33G1900/5 "199" kVA, 16M33G2000/5 ESP "100"); rpm ↔ Hz không khớp.
- Mọi dòng tiêu đề (dòng mức, dòng đơn vị, dòng có chữ mức) đóng bảng phía trên: hàng bảng Tier II Mitsubishi từng rơi vào bảng trên (L1).
- Script đo (ngoài repo, scratchpad phiên): br-ab.mjs (so bản ghi), eng-dump.mjs + count-new.mjs (đếm bù), do-gop.mjs của repo.
