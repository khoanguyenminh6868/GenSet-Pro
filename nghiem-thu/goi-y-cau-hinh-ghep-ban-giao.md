# Bàn giao: Gợi ý cấu hình ghép, PR 2 → PR 4 (08/12/2026 11:30Z, phiên con cloud, ngữ cảnh > 45 %)

**Tóm tắt**
- PR 1 #1362 ĐÃ MERGE (main f23fbbdb, đầu nhánh 61f2afd6). Cờ `GENBID_COMPOSED` mặc định TẮT.
- Việc tiếp (điều phối 11:25Z): PR 2, rồi PR 3, PR 4. Mỗi PR một nháp; báo xong thì điều phối soát riêng.
- Đặc tả: `nghiem-thu/goi-y-8-cau-hinh.md` (câu 1–7 Khoa đã duyệt). Soát PR 1: `soat-1362.md`, `soat-1362-lan2.md`.
- Báo cáo PR 1: `goi-y-cau-hinh-ghep.md` (+ .tsv). Script đo ở `goi-y-cau-hinh-ghep/`.

## Đã có trên main (PR 1)
Hàm trong `suppliers/config-bot.mjs`: `composeConfigs`, `composedCount`, `composedMd`, `COMPOSED_PROMPT`, `altFit`, `altReqsOf`,
`restoreComposed`, `lowestCtlRows`, `composedOn`.

prep:
- Cờ bật → `catalogMd({ compose })`.
- Ghi `composed.json`, mục catalog.md "Cấu hình ghép".
- Nối `COMPOSED_PROMPT` vào prompt.md khi lượt có cấu hình ghép.

`checkDir` → `check({ composed })`:
- `restoreComposed` đặt lại bộ phận, NCC; bỏ cấu hình ghép agent tự tạo; ghi problem khi agent bỏ sót.
- Cấu hình `composed` không bản sao BĐK, không `makerAltFix`, không bị cắt 8: hiện đứng SAU 8 cấu hình agent.

Test: `suppliers/composed.test.mjs`. Ghi chú bẫy: `suppliers/CLAUDE.md` mục "Cấu hình ghép dựng ở prep".

## PR 2 (việc kế, theo đặc tả 3(d) + câu 1, 6, 7)
- `check` không cắt `MAX_CONFIGS` trước `rankConfigs` khi cờ bật. Gộp cấu hình agent + ghép + bản sao, rồi `rankConfigs` xếp theo
  `scoreOf` và giữ 8.
- Câu 1 (a): cùng `scoreOf` thì NCC trọn bộ trước. Khoá phá hoà ngay sau `scoreOf`, trước luật mô-đun / hãng TQ / hàng trúng.
  - NCC trọn bộ = không bộ phận `fromMaker` / `src.kind: "maker"`, không `composed`.
- Câu 6 trần MỀM (điều phối 08/12): cấu hình vượt trần hãng vẫn giữ nếu cấu hình thay chỗ nó có thêm "không đạt". Áp chung cho ghép và NCC.
- Câu 7 số ghép động: đã ở prep (`composedCount`).
- N1 của soát: ước "NCC trọn bộ" chưa áp trần hãng. Ước sau trần, hoặc chốt theo trần mềm.
- N2 của soát: BĐK tờ hãng "thấp nhất" so bậc giữa các hãng khác thang (InteliLite 2 ↔ DSE4520 45). Chọn theo hãng trước rồi mới bậc:
  hãng của BĐK NCC chào, hoặc hãng nhiều NCC chào nhất.
- Thứ tự động cơ ghép theo số yêu cầu bản chuẩn đạt (đặc tả 3b.1; câu 1 của báo cáo PR 1, điều phối đồng ý để PR 2).
- Tóm tắt kết quả ghi số NCC trọn bộ / ghép, và câu "Không có model NCC nào đạt mọi yêu cầu bắt buộc" khi đúng.
- Cờ tắt phải y main từng byte.

## PR 3, PR 4 (đặc tả mục 5 bước 3–4 + hướng mới A / B / C của điều phối 08/12)
- PR 3:
  - A: bỏ `ctlTwinOf`.
  - B: `ctlLowTwinOf` → ghi chú trên thẻ "có BĐK rẻ hơn đủ truyền thông: X, cần xác nhận chức năng …", không chiếm suất. Kiểm Giá gợi
    ý có dùng nó không.
  - C: `makerAltFix` lên prep. Cấu hình NCC giữ đầu phát NCC chào + kết luận "không đạt theo tờ hãng"; bản sửa là cấu hình ghép.
- PR 4 (web `cfgResultHtml`):
  - chip "NCC chào trọn bộ" / "Cấu hình ghép";
  - dòng "Lệch HSMT: …";
  - câu "không có model NCC nào đạt";
  - kết quả cũ hiện như cũ.
- Trước khi bật cờ: việc riêng đọc số cực / tốc độ tờ đầu phát (Q2 / L5 của soát). Sau đó chạy thử agent trên máy Khoa:
  `goi-y-cau-hinh-ghep/chay-thu.mjs`, lệnh ở mục 6 `soat-1362.md`.

## Cách đo đã dùng (cloud)
- Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <repo> <repo>/suppliers/cn out.json --save-bidhist / --bidhist <tệp>`.
  - ~10 phút, 3 GB RAM. bidhist lưu NGOÀI repo.
- Cờ tắt:
  - `goi-y-cau-hinh-ghep/chk-off.mjs` (check + rankConfigs từng byte, 24 lượt configmatch);
  - `off-cmp.mjs` (prep mọi tệp, 25 lượt).
- Cờ bật:
  - `do-ghep.mjs` (prep thật, NCC cục bộ, analysis / HSMT qua proxy không token);
  - `same-row.mjs` (đầu phát trên dòng / tờ của chính động cơ, xét cả `u.lines`).
- configmatch qua proxy: `kind=stamps&coll=configmatch` rồi `kind=docs&coll=configmatch&ids=…`. Đặt `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0`.

## Bẫy đã gặp
- `check()` bỏ mọi cấu hình `ctlTwin` rồi sinh lại.
- `contKva` rơi về mọi điện áp khi tờ không có điện áp HSMT. Chỉ dùng được cho "below", không cho "ok".
- Gói nhiều cỡ: dòng công suất của Phân tích là của MỌI cỡ (`altReqsOf`).
- Đầu phát "trên dòng của động cơ" phải xét cả danh mục và tờ một tổ máy (`u.lines`).
- `send_message` từ phiên cloud này về điều phối bị từ chối (elevated_session_untrusted_device): báo qua `trang-thai/`.
