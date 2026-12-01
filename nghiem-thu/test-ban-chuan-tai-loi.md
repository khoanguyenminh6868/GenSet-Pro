# Test các ca tải lỗi của bản chuẩn (spec_std) — nhánh `test-ban-chuan-tai-loi`, PR NHÁP #1296

**Kết luận:** 38 ca mới (19 Playwright màn Thông số, 9 node cho `shim.js` thật, 8 node cho API) xanh; 11 ca Playwright ĐỎ trên `index.html` gốc → tìm 2 lỗi thật, sửa trong PR (~6 dòng, không đụng file cấm). Không gọi Supabase thật.
Kiểm: `static.test.mjs`, 446 test node (api + web), 112 ca Playwright (spec-std, spec-std-loi, cat-saved, cat-sync, misc, smoke, back-link, sup-gensets) xanh `--trace off`.

| Đường lỗi | Test | Kết quả |
|---|---|---|
| `/api/specstd` 500 / 502 / 401 / 403 (nhóm) | spec-std-loi (4 ca), shim-specstd | màn đường cũ + dòng "Không tải được bản chuẩn…" (trước PR: KHÔNG có dòng) |
| Mạng đứt / JSON hỏng (shim ném) | shim-specstd, spec-std-loi "không có bản chuẩn nào" | shim ném; màn đường cũ + dòng lý do |
| Hết giờ / treo | spec-std-loi "tải treo" | màn đường cũ, dùng được (lọc, mở chi tiết), không dòng, không nhãn |
| Mảng rỗng | shim-specstd, api, spec-std-loi | không phải lỗi; mọi model đường cũ (quyết định chủ dự án), không dòng |
| Không có dấu (null) / writing / readers / suppliers | đã có trong spec-std.spec (không lặp) | xanh |
| Dấu lạ: chuỗi, mảng, `{}` | spec-std-loi (3 ca) | **LỖI 2** (dưới), nay "Chưa có bản chuẩn." |
| Đọc lại phần đầu dấu trả null | spec-std-loi | "đang được đăng lại" (đúng) |
| NCC đổi (`u` khác) / `ahead` | spec-std-loi (2 ca) | câu nêu số NCC lệch, đúng |
| `genbidReaderHashes` lỗi | spec-std.spec (có sẵn) + shim-specstd (404, mạng, băm đúng, CRLF) | xanh |
| Model không doc / doc thiếu trường | spec-std.spec (có) + spec-std-loi "thiếu trường" | nhóm thiếu giữ cũ, nhóm có theo chuẩn, không nhãn sai |
| Cùng dấu, model không có số | spec-std.spec (có) | xanh |
| Tải một phần (nhóm 1 / 2 / cuối lỗi) | spec-std-loi (3 ca) + shim (trang 2 lỗi) | không trộn: MỌI model đường cũ, không đọc lại dấu đầu; không treo |
| Lần mở sau thử lại không | spec-std-loi "tải lại trang" | cùng lần mở KHÔNG tự thử lại (`specStd[part]="error"`, câu dặn tải lại trang); sau reload thử lại và hiện bản chuẩn |
| 401 / 403 API | api/specstd-loi: không token / sai dạng → 401 trước khi gọi Supabase; Supabase 401 → 401; 403 / 5xx → 502 `read N`; RLS chặn → `[]`; bot `?kind=specstd-meta` lỗi → 502 (không thành null) | xanh; thân lỗi không lộ khoá |

## Lỗi thật tìm thấy (đã sửa trong PR, `web/index.html`)
1. **Tải nhóm lỗi im lặng:** `specStdErr` chỉ được đặt khi lỗi ở dấu; lỗi tải nhóm (API 5xx / 401 / mạng) → màn về đường cũ không dòng nào, trái yêu cầu "hiện đúng lý do". Nay `specStdErr[part] ||= "load"` + câu riêng.
2. **Dấu không phải object:** `moved` so `head.at !== meta.at`; với dấu là chuỗi / mảng, `meta.at` là hàm của `String` / `Array` nên luôn "khác" → câu sai "đang đăng lại" thay vì "Chưa có bản chuẩn". Chỉ xảy ra khi API trả thân lạ (hiếm); thêm kiểm `[object Object]`.

## Chưa test được / ghi nhận (không sửa)
- **Hết giờ thật:** `shim.js` không đặt timeout cho fetch; treo thì màn giữ đường cũ vô thời hạn, KHÔNG dòng lý do (test khoá hành vi này). Đặt timeout là quyết định thiết kế → câu cho Khoa: thêm `AbortSignal.timeout` (đề xuất 30 s, rồi coi như lỗi tải → có dòng)? Đề xuất: làm.
- 403 từ Supabase API trả 502 (không phân biệt 401 / 403 ở trang; màn nói chung "lỗi mạng hoặc phiên đăng nhập"). Đủ dùng.
- Test màn dùng `fake-shim.js` (không chạy `shim.js` thật trong trình duyệt); phần HTTP → ném được phủ bởi `shim-specstd.test.mjs` (vm, Supabase giả).
