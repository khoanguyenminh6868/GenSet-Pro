# Tăng tốc tab Tổ máy (Danh mục → Thông số cấu hình) — nghiệm thu 2026-12-12
KẾT LUẬN: gõ ô tìm / công suất hết khựng, kết quả giống từng dòng như cũ. PR NHÁP #1545, nhánh `tang-toc-to-may`,
đầu nhánh b294a08d4b095f760816acdd3efb81ecc44782fb (từ origin/main 58c2405, đã có #1528 #1530 #1531). Chỉ sửa `web/`.
Lần mở đầu: phần lớn là dựng danh mục trong worker (không đổi ở PR này); hai việc lớn hơn ghi đề xuất bên dưới, chưa làm.

SỐ CHÍNH (Chromium 1243, CPU trang giảm 4 lần bằng CDP, 440 NCC `suppliers/cn` = 43.423 dòng / 33.712 model; ms; 2 lượt mỗi bên)
| việc | trước (origin/main) | sau (PR #1545) |
|---|---|---|
| gõ "6btaa" cách 300 ms, tác vụ dài từng phím | 891–895 · 252–343 · 224–293 · 231–241 · 236–242 | 141–183 · 73 · ba phím sau < 50 (24–29) |
| gõ nhanh cách 60 ms (5 phím) | 5 lần vẽ: 1.110 · 312 · 259 · 224 · 225 | 1 lần vẽ: 254–323 |
| điện thoại 390, gõ "6btaa" cách 300 ms | 1.018 · 324 · 288 · 226 · 223 | 118 · 56 · 69 (còn lại < 50) |
| xoá ô tìm (về đủ 43.423 dòng) | 1.222–1.736 | 109–143 |
| đổi kiểu sắp | 147–232 mỗi lần | lần đầu mỗi kiểu 82–270, lần sau chỉ lọc |
| vẽ danh sách lần đầu (`renderGsList`) | 1.171–1.396 | 410–499 |
| mở lần đầu (chưa có bản lưu) tới khi danh sách hiện | 16.581–17.096 | 16.024–17.015 |
| F5 (đọc bản lưu) tới khi danh sách hiện | 6.158–6.282 | 5.917–5.953 |

PHẦN NẶNG NHẤT CỦA LẦN MỞ ĐẦU: `GenbidCatalog.build` trong worker 8,2–8,8 s (thời gian THẬT ở máy này: CDP không giảm CPU
của worker, "Operation is only supported for pages, not workers"; máy bot đo 26/11 ~25 s) — 52 % tổng 16,5 s. Kế đó trên luồng
trang: nhận danh mục từ worker 1,3–1,7 s, `indexOf` (dựng chỉ mục tổ máy) 1,5–2,3 s, đọc IndexedDB khi F5 1,5–1,7 s.

KIỂM: so Node trước ↔ sau 7.171 ca (4.320 tổ hợp bộ lọc × kiểu sắp, 214 chữ tìm gõ dần / xoá dần × 3 kiểu sắp, đổi tên NCC),
0 lệch thứ tự id / số đếm (`tang-toc-to-may.tsv`); `indexOf` giống hệt. Playwright 341 xanh, 5 ca tải tệp hỏng như origin/main
(môi trường); ca mới `web/test/tang-toc-to-may.spec.mjs` 6/6 (máy tính + điện thoại 390), trên origin/main ca gõ nhanh đỏ (vẽ 8 lần).

CÂU CẦN KHOA QUYẾT (chi tiết + ước lượng ở mục 5, cuối tệp):
Q1. Dựng chỉ mục tổ máy trong worker, lưu cùng danh mục (−1,5–2 s mỗi lần mở trên máy chậm, bản lưu +31 %)? Đề xuất: CÓ, PR riêng.
Q2. Thu gọn bản lưu danh mục 60 MB (−1,5 s F5, −1,3 s lần đầu, ước 2–3 ngày, đụng mọi màn Danh mục)? Đề xuất: để sau Q1.
Q3. "Xem thêm" giữ nút (hiện 60 dòng, +100 mỗi lần bấm, vẽ 60 dòng ~4 ms) hay tự thêm khi cuộn tới cuối? Đề xuất: giữ nút.

---

## 1. Đã sửa (PR #1545)
- `web/to-may.js` `lister(rows)` (gắn vào `GenbidToMay` bằng dòng `Object.assign` riêng): danh sách đang hiện
  = `sortRows(rows.filter((r) => matches(r, f)), sort, supName)` nhưng
  (a) nhớ bản đã sắp mỗi kiểu (lọc giữ thứ tự + sort ổn định ⇒ lọc bản đã sắp = sắp bản đã lọc); kiểu "sup" kèm tên các NCC lúc sắp;
  (b) chữ thường của model / động cơ / đầu phát mỗi dòng nối bằng NUL (`includes` trên chuỗi nối = `some` từng ô khi chữ tìm không có NUL; có NUL thì xét từng ô);
  (c) chữ mới chứa chữ cũ, bộ lọc khác như cũ ⇒ lọc lại kết quả cũ; không bộ lọc khác ⇒ không gọi `matches`.
  `list.warm(from, n)`: tính trước chữ tìm theo mẻ.
- `sortRows`: `low(r, "kva")`, `low(r, "kw")` và tên NCC tính một lần mỗi dòng (trước: mỗi lần so, ~1,3 triệu lần cho 43.423 dòng).
  Vẫn `localeCompare(…, "vi")` (thử `Intl.Collator` dùng lại: không nhanh hơn ở V8). Node: theo công suất 345–403 → 71–94 ms; NCC 80–88 → 23–37.
- `web/index.html`: `gsMemo.list` / `counts` / `facets` (số thanh tab, ô chọn tính một lần mỗi danh mục); ô `#gsQ`, `#gsPower` vẽ sau
  `GS_TYPE_WAIT` 150 ms không gõ (`gsListSoon`, chỉ khi danh sách còn trên màn: `!catView.open`), ô chọn vẽ ngay; `gsWarm()` tính chữ tìm
  theo mẻ 2.000 dòng mỗi tác vụ sau khi danh sách hiện (đo: không tác vụ nào > 50 ms trong 2 s sau khi hiện).
- Không đổi: dữ liệu, khoá, số đếm, chữ trên màn, bản lưu IndexedDB, giao thức worker; không tải thêm gì.
- "Chỉ vẽ dòng đang thấy, thêm dần": đã có sẵn từ trước (60 dòng + nút "Xem thêm" 100 dòng; `listHtml` 60 dòng 4 ms ở Node) nên không đổi (Q3).
- `web/CLAUDE.md`: luật thêm điều kiện lọc phải thêm vào `restKey` / `none` của `lister`; bẫy CDP không giảm CPU worker; bẫy test điện thoại (ô lọc mở sẵn, bấm `#catFiltTg` là đóng).

## 2. Đo lần mở đầu (máy tính 1366, CPU trang ÷4; mốc ms từ lúc tải trang; server thử với đủ 440 NCC, fake-shim)
| giai đoạn | trước lượt 1 / 2 | sau lượt 1 / 2 | chạy ở |
|---|---|---|---|
| tải trang + tải 21,4 MB NCC (cục bộ: fetch 468–751 ms) + snapshot, tới lúc hỏi bản lưu | ~1.650–1.830 | ~1.650–1.780 | trang |
| hỏi bản lưu (chưa có) `catRestore` | 285 / 165 | 166 / 150 | trang |
| gửi NCC cho worker (structured clone) | 247 / 212 | 227 / 275 | trang |
| `build()` | 8.665 / 8.246 | 8.300 / 8.799 | worker (thời gian thật) |
| nước TH / nơi SX (`origin`) | 627 / 607 | 642 / 632 | worker |
| gửi danh mục về (clone) | 412 / 348 | 367 / 395 | worker |
| nhận danh mục (giải clone) + `catTake` | 1.430 / 1.295 | 1.679 / 1.718 | trang |
| `indexOf` (`gsIndex`) | 1.943 / 1.902 | 1.983 / 2.257 | trang |
| số thanh tab + ô chọn (`facetsOf`, `countsOf`) + HTML khung | ~390 / ~410 | ~350 / ~350 | trang |
| vẽ danh sách (`renderGsList`: lọc + sắp + 60 dòng) | 1.213 / 1.396 | 479 / 410 | trang |
| TỔNG tới khi danh sách hiện | 17.096 / 16.581 | 16.024 / 17.015 | |
| lưu IndexedDB (sau khi hiện, không chặn) | 803 / 702 | 767 / 885 | worker |

F5 (có bản lưu): đọc IndexedDB (`catRestore`, 60 MB v8) 1.538 / 1.598 → 1.744 / 1.634; `indexOf` 1.475 / 1.595 → 1.945 / 1.780 (nhiễu,
mã không đổi); vẽ danh sách 1.238 / 1.171 → 499 / 471; tổng 6.158 / 6.282 → 5.953 / 5.917.

Tải trên web thật: KHÔNG đo (đo là tải ~21 MB NCC + các collection khác từ Supabase, tốn egress); cục bộ fetch 21,4 MB mất 0,5–0,75 s.
Lần đầu trên máy mới / sau khi xoá dữ liệu trình duyệt mới tải; sau đó NCC đọc từ IndexedDB "genbid-docs" + catchUp phần đổi.
Ước trên máy người dùng: dựng ~25 s (đo máy bot 26/11) + tải (mạng) + phần luồng trang ~5–6 s × độ chậm của máy ⇒ khớp 40–60 s.

## 3. Gõ, sắp, xoá (sau khi danh sách hiện; tác vụ dài > 50 ms, ms)
| ca | trước | sau |
|---|---|---|
| "6btaa", 300 ms/phím, lượt 1 | 895, 343, 293, 231, 242 | 141, 73 |
| "6btaa", 300 ms/phím, lượt 2 | 891, 252, 224, 241, 236 | 183, 73 |
| "6btaa", 60 ms/phím | 1.110, 312, 259, 224, 225 | 323 / 254 (một lần vẽ) |
| điện thoại 390, 300 ms/phím | 1.018, 324, 288, 226, 223 | 118, 56, 69 |
| đổi sắp model / NCC / công suất | 196–201 / 196 / 147–232 | 131–193 / 182–270 / 97 (lần đầu) |
| xoá ô tìm | 1.357 / 1.222 / 1.736 | 143 / 109 / 122 |
Thời gian `renderGsList` mỗi phím sau (mốc trong trang): 850, 297, 250, 190, 194 → 141, 74, 24, 25, 27.

## 4. Cách kiểm giống kết quả
- Node, đủ 43.423 dòng (`build()` 440 NCC): `sortRows(rows.filter(matches))` của origin/main ↔ `lister` mới; 4.320 tổ hợp
  (NCC 4 × hãng 4 × tần số 3 × công suất 5 ["", 100, 500, "12,5", 0] × đơn vị 2 × mức 3 × kiểu sắp 3, thứ tự xáo); 214 chữ tìm (đoạn
  ngẫu nhiên của model / động cơ / đầu phát, hoa / thường, dấu cách hai đầu, chữ không khớp, chữ Việt / Hán, "\u0000") gõ dần từng ký
  tự rồi xoá dần × 3 kiểu sắp; đổi tên NCC giữa chừng. So chuỗi id theo thứ tự + `countText` dài / ngắn: 7.171 ca, 0 lệch.
  Từng ca ở `tang-toc-to-may.tsv` (md5 thứ tự cũ = mới). `indexOf` cũ = mới (JSON).
- Playwright (`web/test/tang-toc-to-may.spec.mjs`, dữ liệu mẫu + 3 NCC thật = 1.178 dòng): gõ nhanh 1 lần vẽ, kết quả = Node; gõ rồi đổi
  sắp ngay, hẹn sau không vẽ chữ cũ; gõ rồi mở ngay một dòng: chi tiết không bị đè, "← Danh sách" ra kết quả chữ đã gõ; mọi ô chọn × 3
  kiểu sắp + công suất + Xoá lọc = Node; "Xem thêm" + cuộn, mở dòng 71, về bằng nút và Back: bộ lọc, danh sách, chỗ cuộn như trước.

## 5. Đề xuất chưa làm (câu cho Khoa)
Q1. Chỉ mục tổ máy (`indexOf`) dựng trong worker, gửi và lưu CÙNG danh mục (một structured clone giữ chung `uses`).
  - Được: bỏ 1,5–2,3 s luồng trang mỗi lần mở / F5 (CPU ÷4). Mất: bản lưu 60,3 → 78,9 MB (+31 %), đọc / nhận thêm ~0,4–0,5 s (đo v8 ở
    Node) ⇒ lợi ròng ~1,3 s mỗi lần mở. Phải: `importScripts("/to-may.js")` trong worker, băm `to-may.js` vào khoá `catStore`, giữ trang
    cũ chạy được (trang cũ không đọc trường mới), `tab-to-may-so.mjs` chạy lại. Ước 1 PR, ~1 ngày. Đề xuất: CÓ.
Q2. Thu gọn bản lưu danh mục (60 MB v8: `uses` của mọi dòng lặp lại chữ dòng nguồn, thông số): F5 đọc 1,5–1,7 s, nhận từ worker
  1,3–1,7 s. Ước giảm một nửa nếu tách phần chỉ chi tiết cần (dòng nguyên văn, thông số từng dòng) ra đọc khi mở; đụng mọi màn Danh mục,
  hồ sơ NCC, Gợi ý (đọc `uses`), ước 2–3 ngày + đo lại mọi màn. Đề xuất: để sau Q1, cần đo trên web thật trước.
Q3. Danh sách vẫn 60 dòng + nút "Xem thêm (N dòng)" (+100 mỗi lần): đã chỉ vẽ phần đang thấy; tự thêm khi cuộn tới cuối là đổi hành vi
  màn hình. Đề xuất: giữ nút.
(Không đề xuất: tăng tốc `build()` — đã thử nhớ kết quả 5 hàm chuỗi 01/12/2026, không giảm ngoài nhiễu; bản đọc từng NCC đã có.)
