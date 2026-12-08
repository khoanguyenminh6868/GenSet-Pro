# model-makes (phiên con cloud: MODEL_MAKES theo 3 câu Khoa duyệt 08/12 của gan-hang-2)
- 2026-12-08 UTC: XONG. PR NHÁP #1369 (nhánh model-makes, đầu 3c2a6f15), không merge.
- 619 model có hãng (động cơ 233, đầu phát 386; mức A + B). Mỗi mục kiểm lại trên sources/<id>/<n>.md, test model-makes.test.mjs. Bỏ 8 / 627 sau kiểm (STAFMORD ×4, "Honda or LT420", "Stamford/SURIRELLA" ×2, KSD 1403 TC đã có hãng).
- "(chưa rõ hãng)": động cơ 1.455 → 1.222, đầu phát 2.415 → 2.029. verify 0 lỗi; test suppliers 2.461 / 0 lỗi, web 238 / 0; quality không xấu đi.
- check-all 21 gói / 24 lượt: giống từng byte gốc ↔ nhánh. Top 30: 255 / 995 lượt đổi, 281 vào / 279 ra, đều đã giải thích (+60 "có hãng", G7 mới cho Caterpillar / Scania, dồn do trần).
- Nhãn riêng (康姆勒, RAYWIN, Kingway) hiện "(nhãn riêng của NCC)", tính như chưa rõ hãng ở Gợi ý; tên hãng mới không cho xuất xứ.
- Báo cáo: nghiem-thu/model-makes.md (+ model-makes.tsv, model-makes-top30.tsv).
- Chờ Khoa: (1) xuất xứ cho tên mới (Hatz, Wartsila, Jenbacher…) — đề xuất giữ không cho; (2) Easternlion có là nhãn riêng — đề xuất không; (3) LK224F ← Stamford — đề xuất giữ theo nguồn.
- Sau merge: đăng lại bản chuẩn (dấu readers đổi). Không việc bị chặn.
