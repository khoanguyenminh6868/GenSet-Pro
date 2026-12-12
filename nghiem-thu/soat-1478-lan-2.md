ĐẠT — PR #1478 lần 2 (`fix/crawl-chia-luot`, đầu ed99765ff3b8a9f43c854c5e4df574d1f31402d7), soát độc lập 12/12/2026

**Kết luận:** phần mã đạt để merge (không đổi dữ liệu, test + CI xanh). Hai việc KHÔNG chặn merge mã nhưng chặn dùng kết quả cào:
(1) keypower lần 2 đọc 5.000 trang vì ~1.850 trang danh sách / trang SEO "_sp" có bảng ăn hết chốt, thiếu ~140 trang máy (không phải
lỗi chống lặp); (2) `crawl-datasheets` khi dừng giữa chừng vẫn có thể mất tờ cũ lẻ (luật cũ của main, chưa sửa).

- Mục 1: `preferSheet` rời hẳn. `web/catalog.js` so main chỉ thêm `isPageNo` / `isSheetNo` (+ xuất trong `api`) và `sheetFormatOf`
  dùng `isSheetNo`. spec-diff toàn bộ (main 9098c523 ↔ ed99765f): 65.301 → 65.301, khác 0, đảo vai 0, chuẩn hoá 0, gensetsOf 0.
  Đường Gợi ý: `config-bot.mjs` `makerAlts` đổi `n >= 1001 && n < 2000` → `CAT.isSheetNo(n)`; hai điều kiện bằng nhau với mọi số
  nguyên < 20001. Mọi `n` trong `suppliers/cn` (specTables + sources) và mọi tệp `sources/*/<n>.md`: lớn nhất 7007, 0 số ≥ 20001
  → tập đầu vào `makerAlts` không đổi, top 30 không đổi; không cần chạy lại do-gop.
- Mục 2 (thử lại / dừng sớm): đạt, có 1 nhược điểm nhỏ (N3). `crawl-specs`: mọi nhánh lỗi (trang đầu không trả lời, 429, 20 lần liền,
  hết giờ, 401 / 403) chỉ dừng hỏi; trang chưa hỏi + trang hỏng vào `carryOver` → bảng cũ giữ. 401 / 403 / 429 không hỏi lại (thử lại
  chỉ cho lỗi kết nối và chỉ khi site chưa trả lời lần nào). Site chậm / nhiều trang hỏng rải rác: một trang trả lời (kể cả 404 / 500)
  đặt lại bộ đếm, nên không dừng oan. Lượt đỏ khi 0 trang: bước kiểm chạy SAU commit, crawl đã ghi lại đủ bảng cũ (test site giả ngắt
  mọi kết nối: 100 trang cũ giữ).
- Mục 3: xem N1. Không phải lỗi chống lặp: 2.778 địa chỉ có bảng đều khác nhau (cả theo chữ thường, bỏ www), 0 query, 933 trang máy
  `_pNNN.html` với 933 mã khác nhau, không mã nào hai địa chỉ.
- Mục 4: test trên ed99765f: suppliers 2.689 (2.687 pass, 2 skip, 0 fail); bot 229 (228 + 1 skip); web static + shim + cfg-kind 35 pass;
  `verify.mjs` 0 lỗi. CI ed99765f: suppliers, web, server, spec-diff xanh.

**Câu cần Khoa quyết:**
1. Merge mã PR #1478? Đề xuất: **có** (nháp → điều phối chuyển sẵn sàng); KHÔNG dùng dữ liệu commit 61bd8f6a của nhánh thử.
2. Sửa thứ tự cào cho site có trang SEO / danh sách (N1) trước khi cào lại keypower? Đề xuất: có, PR riêng nhỏ: trang máy (`_p\d+.html`,
   có mã model) trước trang danh sách / phân trang / "_sp"; trang mà mọi dòng bảng đã có ở trang khác thì không lưu. Chưa nâng PAGE_GUARD.

## Chi tiết

### N1 — keypower 5.000 trang (run 48946209507 lần 2, commit 61bd8f6a `specs/keypower.json`)
- 2.893 bảng / 2.778 địa chỉ có bảng / 20.599 dòng nhưng chỉ 3.778 dòng khác nhau. Theo dạng địa chỉ:
  | dạng | trang có bảng | dòng |
  |---|--:|--:|
  | trang máy `…_pNNN.html` | 933 | 10.627 |
  | trang SEO "<từ khoá>_sp" (vd `300kw-yuchai-diesel-generator_sp`) | 1.084 | 2.985 |
  | phân trang SEO `_sp_N` | 184 | 1.394 |
  | danh mục + phân trang `…_cN_N`, `…_brN_N`, `…_cN` | ~610 | ~2.962 + |
  | `products_N` | 122 | 972 |
  Trang không phải trang máy: 1.845 trang có bảng, 9.972 dòng (981 dòng khác nhau) — đều là dòng danh sách
  "| | KPX-YC375P | 300/375 | 330/412.5 | YC6MJ515L-D22 | 84.4 | View Models" lặp lại máy đã có trang riêng. Còn ~2.212 trang đọc
  không có bảng (không lưu, không biết địa chỉ).
- Bàn giao keypower (máy Khoa): 1.207 trang = 136 trang danh mục + 1.071 trang máy, 966 máy. Actions đọc 933 trang máy → thiếu ~138
  trang máy (nằm trong 149 link "CÒN" hoặc chưa thấy link).
- Nguyên nhân: keypower sinh hàng nghìn trang từ khoá SEO "_sp" và phân trang; địa chỉ có "300kw" / "kva" khớp `STRONG` nên được xếp
  hạng 0 như trang máy, mỗi trang là một đường dẫn riêng (không có "?…" nên `QUERY_GUARD` không áp). `urlKey` / hàng đợi làm đúng việc
  của chúng; chốt `PAGE_GUARD` 5.000 đã báo đúng "chạm chốt 5000 trang". Lỗi là thứ tự ưu tiên + lưu trang danh sách trùng, không phải
  lặp địa chỉ.
- Không chặn merge mã (PR không đổi dữ liệu; nhánh thử không PR). Chặn: dùng 61bd8f6a làm dữ liệu (trùng dòng danh sách, thiếu máy).

### N2 — crawl-datasheets: dừng giữa chừng có thể mất tờ cũ lẻ (luật cũ, không do PR)
`crawl-datasheets.mjs` chỉ giữ bản cũ khi tổng dòng mới < cũ (`rows < oldRows || !rows`); không có `carryOver` như `crawl-specs`. Khi
site dừng sớm / hết giờ / chạm 3.000 link mà tờ mới đủ bù số dòng, mọi tệp 1001+ bị xoá rồi ghi lại → tờ cũ không đọc lại được mất.
main y hệt (trước là trần 40 link). Đề xuất (PR sau): không ghi khi `ended` / `left` / `pagesLeft` / `failed` khác 0 (trừ `--force`), hoặc
giữ tờ cũ chưa đọc lại như `carryOver`. `crawl-datasheets` không chạy trong `supplier-crawl.yml`.

### N3 — nhỏ
- "Trang đầu không trả lời → dừng site" xét trang ĐẦU TIÊN của `starts` (nguồn n < 101 cùng host đứng trước trang chủ), không phải riêng
  trang chủ: một trang nguồn cũ treo sẽ dừng cả site dù trang chủ trả lời. Đề xuất: chỉ dừng khi mọi trang bắt đầu đều không trả lời.
  Bảng cũ vẫn giữ nên không mất dữ liệu.
- Bước "Check every supplier named read pages": NCC không có tệp pass nào (bước cào hỏng trước khi ghi) thì `continue` im lặng.
- Thêm: một lần sửa `config-bot.mjs` / `volvo-penta.mjs` bằng heredoc python (phiên tự khai); đã soát diff: đúng 2 dòng + 1 import.

### Cách đo (script phiên, không commit)
spec-diff `wt-main ↔ wt-ed99765f`; quét max `n` của `suppliers/cn` + tên tệp `sources`; phân loại địa chỉ của `specs/keypower.json` ở
`origin/crawl/thu-trinh-cao-1478` (61bd8f6a).
