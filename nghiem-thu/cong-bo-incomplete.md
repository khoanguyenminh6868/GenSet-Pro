# Cổng bản chuẩn bỏ NCC incomplete (Q1 / K4 của do-co-std-engine) — 07/12/2026

- **Kết luận:** xong. `stdForRun` (suppliers/std-engine.mjs) bỏ NCC `status: "incomplete"` khi so dấu web ↔ bản chuẩn. Với dữ liệu web
  thật hôm nay, cổng chuyển từ "đường cũ" sang `ok`. Luật K4 không nới (NCC đầy đủ lệch → cả lượt đường cũ).
- **PR nháp #1323**, nhánh `cong-bo-incomplete`, đầu nhánh `4cbe783f61ba23b19e80b9aa4f7b109262595330` (từ main a6a01959). KHÔNG merge.
- Tệp đổi: chỉ `suppliers/std-engine.mjs` (+ test `suppliers/std-engine.test.mjs`). Không đụng `config-bot.mjs`. std-engine.mjs không
  thuộc `READERS` → không lệch dấu mã đọc, không cần đăng lại bản chuẩn.
- **Cờ `GENBID_STD_ENGINE` mặc định tắt** → `stdRunOf` trả null, cổng không chạy: kết quả bot hiện nay KHÔNG đổi. Bật cờ thì lượt đi đường bản chuẩn.
- Test: 127/127 xanh (11 tệp std / stamp / readers). Gỡ bản sửa → 2 ca mới đỏ.
- Kiểm web thật (proxy, không token; 318 NCC, dấu `done` at 2026-12-03T03:55Z commit a6a01959):
  - main: đường cũ, "4 nhà cung cấp chưa vào bản chuẩn (hichai-power, kubota, starlight-power, yingtai-group: bản trên web khác bản trong git)".
  - nhánh: `reason: null`, `readers: []`, `stale: []` → dùng bản chuẩn (load thay bằng Map rỗng, không tải bản chuẩn thật).
- **Câu cho Khoa (không chặn):** `modelFacts` (config-bot.mjs:932) không lọc status. Hiện vô hại (xem chi tiết); nếu sau này có NCC
  incomplete là `engine_maker` / `controller_maker` thì đường cũ dùng tờ hãng của nó còn bản chuẩn thì không. Đề xuất: để nguyên, ghi
  nhận; khi cần thì lọc incomplete ở `modelFacts` trong một PR riêng (đụng config-bot.mjs, READERS → phải đăng lại bản chuẩn).

## Chi tiết

### Thay đổi
`const ids = new Set(suppliers.filter((s) => s?.status !== "incomplete").map((s) => s.id));` — `mine()` chỉ lấy dấu của NCC trong `ids`,
nên NCC incomplete không vào `stampCheck` (web/spec-std.js:535 chỉ duyệt NCC bên đọc đưa vào; NCC thừa trong dấu không bị báo). `suppliers`
trả về giữ nguyên (đủ NCC). Khoá nhớ `gateKeyOf` cũng không còn tính NCC incomplete (đúng: bản chuẩn không phụ thuộc chúng).

### Bằng chứng bot không dùng NCC incomplete cho Gợi ý
- web/catalog.js `builder` → `addSupplier`: `if (!s || s.status === "incomplete") return;` (dòng ~5336) — mọi mục danh mục
  (engines / alternators / controllers / gensets) mà `candidates` dùng; `unread` (dòng 5299) cũng bỏ.
- suppliers/spec-standard.mjs:732 `(suppliers || []).filter((s) => s && s.status !== "incomplete")` — bản chuẩn.
- suppliers/upload.mjs:25 không đăng incomplete; config-bot.mjs:3127 (GENBID_LOCAL_SUPPLIERS) và :7875 (`restoreWeb`) lọc incomplete.
- Ngoại lệ đã kiểm: `modelFacts` lặp mọi NCC, nhưng bảng có tiêu đề cột của NCC không phải `engine_maker` bị bỏ
  (`if (t.header?.length && s?.role !== "engine_maker") continue;`), bảng không tiêu đề chỉ dùng khi là tờ hãng / "Datasheet: ".
  4 bản ghi web: cả 4 `role: genset_oem`; hichai-power 16 bảng, kubota 1, starlight-power 4, yingtai-group 12 — tất cả có tiêu đề cột
  → không góp fact nào. `suppliersMd` chỉ in NCC có trong `shown` (từ danh mục) → không có chúng.

### Test thêm (suppliers/std-engine.test.mjs)
1. Lượt có SUPS + 4 NCC incomplete, dấu `ahead` 4 NCC đó → dùng bản chuẩn, note rỗng, không chờ, `suppliers` y nguyên. Cùng dữ liệu
   nhưng bản ghi không mang `incomplete` → vẫn đường cũ "4 nhà cung cấp chưa vào bản chuẩn…".
2. Có kubota incomplete + NCC đầy đủ `b` sửa sau dấu → thử lại 1 phút rồi đường cũ, câu chỉ nêu `b`; NCC đầy đủ `a` trong `ahead` → vẫn lệch.

### Cách kiểm web thật
Script ngoài repo (scratchpad): đọc `kind=docs&coll=supplier` (318 bản ghi, 4 incomplete), gọi `SE.stdForRun(all, io)` với io thật
(`specstd-meta`, `specstd-meta&head=1`, `stamps&coll=supplier`, `SE.readersOf()` của checkout nhánh), `load` trả Map rỗng, `retryMs: 0`.
Chạy cùng script với std-engine.mjs của main → đường cũ; của nhánh → `ok`. Chưa thử bot thật trên máy Windows.
