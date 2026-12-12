# keypower-ocr
- 12/12/2026 ~10:05 UTC. XONG giai đoạn 1 mở rộng (mục 1–5 của bàn giao), DỪNG chờ điều phối soát. Chưa chạy ~900 tờ còn lại.
- PR #1483 (nhánh `ocr/keypower-sheets`, 3ea96a09) ĐÃ MERGE lúc 10:31 UTC (chủ repo merge, phiên này không merge). Kết quả `ocr/keypower-run` 0d8a7af9 (48 JSON).
- Báo cáo `nghiem-thu/keypower-ocr-33-lan-2.md` (+ `-truong.tsv`, `.tsv`, `-dong-co-repo.tsv`).
- 33 tờ gốc: 32 nhận (p762 không nhận), 1.469 ô + 11 câu cố định / tờ + IP từ web. Soát mắt mọi ô mới: 0 số sai. Có 3 ô chữ sai, đã thêm luật, bản cuối 0.
- Khung tờ theo NCC: `suppliers/sheet-templates/<ncc>.json`; workflow chung `sheets-ocr.yml` (nhánh `ocr/<ncc>-run`).
- Chờ quyết: hãng động cơ lưu VIẾT HOA (OCR không giữ chắc hoa / thường); ký hiệu ≤ ≥ ± theo hình nét; p492 PRP động cơ hãng 556 ↔ tờ 540.
- Bị chặn: xoá 12 nhánh `tmp/keypower-crops-*` (proxy cấm xoá ref): 48945076678, 48946233451, 48946957995, 48947987658, 48948830969, 48951329255, 48953186607, 48954419688, 48954736456, 48954748266, 48957579563, 48957819122.
