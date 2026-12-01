# Bước 5 (2): Gợi ý cấu hình đọc bản chuẩn theo quyết định K1–K4 (Khoa 01/12/2026)

- PR NHÁP #1290, nhánh `buoc-5-goi-y-doc-chuan`, đầu 8fc16de0 (đo trên 3299e109: cùng mã, 8fc16de0 chỉ thêm 2 dòng SKIP của test);
  đã gộp main ae8f5e26 (#1289, giữ cả `unread` / `MAKER_EXCLUDE` lẫn phần mới). CI xanh (CI / test-api / test-web). Không merge.
- **Cờ TẮT = main TỪNG BYTE**: `do-gop` 996 lượt / 877 gói / 436 NCC, 125.478.235 byte, sha256 bd1ce753… giống hệt main ae8f5e26; JSON
  `candidates` ĐẦY ĐỦ (top + all + dropped, kể cả `why` / `src` / `ruled`) 40 lượt (1/25): 45.019.403 byte, sha256 cacc6ae3… giống.
- **Doc bản chuẩn**: bỏ 3 khoá mới (`copy`, `geoBad`, `geoOk`) thì 9.851 / 9.851 doc giống main (kể cả băm tính lại). Tăng 39.911
  byte trên 49,3 MB (0,08 %; 489 doc động cơ có khoá mới). Phần bot tải (3 trường, 6.314 doc): 1.530.029 → 1.569.940 byte (+2,6 %).
- **Cờ BẬT** (bản chuẩn dựng tại chỗ cùng commit, cùng bidhist 01/12 04:07Z): 133 / 996 lượt đổi; `all` **1.115** dòng đổi (trước
  K1/K2: 11.568): 1.053 ra, 62 vào, 0 đổi điểm, 42 model. Top 30: 71 lượt; **139 ra / 136 vào** (trước: 705 / 690), 1.058 đổi hạng.
- **C1, C2, C3, C4, C5 = 0** (luật loại nay là MỘT bản cho cả hai đường; nhóm chép bảng + cờ hình học đọc từ doc).
- **Chưa giải thích: 0** (`all` và top 30). Mọi dòng đổi quy về cơ chế bằng phản thực tế (đổi từng phần dữ liệu cũ → mới tới khi
  quyết định lật). Theo cơ chế (dòng `all` | top 30 ra / vào):
  - C7 ô không so được (BLOCK) — MỘT NCC jlmech-wuhan (tiêu đề hai tầng, ô 8,9 / 7,26 L không gắn đơn vị): 454 | 34 ra (SC9D340D2 243)
  - D1 bảng nhãn / tờ nhiều model theo cột: 475 | 55 ra, 8 vào (kanpor-fuan 190, yongcai-elecmama 193, koten 29, acepow 27, mingbang 16,
    mhiet 7, jet-power / cameo 7, zc-power 3, xinhengxin / changchai / bison 1)
  - D5 (MỚI tách, cùng họ D1) tờ dọc MỘT model của powerpack mà `modelFacts` không tìm được dòng ("| Displacement | lt | 4,15"): 155 | 38 ra
    (N4105ZDS 80, N4105ZLDS 25, NEF67TM7S502 12, CURSOR87TE4S550 10, R24MSFS0140A01 10, R24MSFS0131A01 9, R38MSNS0166A02 4, …)
  - C6 số nguồn ghi thắng số tính từ đường kính × hành trình: 31 VÀO | 2 vào (F4L912 29, F3L912 2)
  - Hệ quả (lượt có dòng gốc đổi): top 30 12 ra, 126 vào, 1.058 đổi hạng.
- **Câu chờ Khoa** (đề xuất in đậm):
  - Q1 (D5, 155 dòng, ngoài dự kiến về tên nhưng cùng cơ chế D1): bản chuẩn có số của tờ dọc powerpack (Kofo N4105ZDS 4,15 L ghi
    thẳng trong nguồn; 4 xi lanh 105 mm) mà Gợi ý cũ không thấy, nên các dòng NCC KHÁC cùng model (không tự ghi dung tích) bị loại ở
    HSMT "≥ 4,5 L". Theo nguồn bên bản chuẩn đúng. **Đề xuất: chấp nhận như D1 (K3).**
  - Q2 (C7 tăng 17 → 454 dòng, vẫn một NCC): Khoa đã chấp nhận C7 (K3), không sửa. Báo để biết: số tăng vì trước K1 các dòng này đã
    bị loại bởi C3 / C4; nay chỉ còn ô jlmech (8,9 L "không so được") chặn luật "mọi số dưới ngưỡng". Mọi số đọc được đều < ngưỡng
    (SC9D340D2 8,8–8,9 L ↔ HSMT ≥ 19 L) nên bên bản chuẩn đúng. **Đề xuất: giữ như K3**; muốn y đường cũ thì một dòng (`READ_DISP`
    trả BLOCK cho mục có số mà không phải lít).
- Điều kiện bật cờ thật + cách tắt: mục D. TSV: `buoc-5-goi-y-doc-chuan-2.tsv` (43 model × cơ chế), `-2-dong.tsv` (1.115 dòng `all`),
  `-2-top.tsv` (1.333 dòng top 30).

## A. Mã (sau cờ, mặc định TẮT)

### K1 — luật một bản ở `web/spec-std.js`
- Chuyển NGUYÊN luật của đường cũ sang `web/spec-std.js`: `majorityOf` (≥ 3 phiếu, gấp 3 lần mỗi số khác + phiếu BLOCK; `tally`
  của catalog.js truyền vào), `majorityRound` (gộp làm tròn), `majExact` (= `dispExact`), `geoKeep` (luật hình học 24/11), `voteOf`
  (hình học → người bỏ phiếu → số đông), `lowOf` (dưới tối thiểu: số đông, không có thì MỌI số dưới ngưỡng và không BLOCK),
  `overOf` (trần × 1,005), `exactOff` (cylExact), `comprOffOf` (tỉ số nén: mọi số là một số đến độ làm tròn, khác HSMT).
- `config-bot.mjs`: `majorityOf` / `majorityRound` / `geoKeep` / `comprOff` và luật trong `candidates` (below, maxDisp, cylExact,
  compr) GỌI các hàm đó cho CẢ đường cũ (chứng minh: cờ tắt giống main từng byte). Không còn bản luật nào trong `config-bot` /
  `std-engine` (test `std-vote.test.mjs` dò chữ). Màn Thông số KHÔNG đổi (không gọi các hàm này).
- Đường bản chuẩn: `stdVotes(items, read, keep)` dựng lá phiếu từ `ids` của doc (mỗi id một phiếu, số đọc bằng bộ lọc của màn
  Thông số: xi lanh nguyên 1–40, dung tích chỉ mục lít không thiếu ghi chú, tỉ số nén 4–30), `keep` = NCC của lá phiếu đường cũ
  ở lượt (facts + dòng của nhóm xuất xứ) để bản chuẩn (dựng trên mọi NCC) không thêm phiếu của NCC ngoài nhóm. Bỏ giá trị one-source
  trước. Model / nhóm không có số → đường cũ (như cũ); ô của chính dòng (cylExact) vẫn trước; `COMPR_SAME` đường cũ.

### K2 — bản chuẩn ghi nhóm chép bảng + cờ hình học
- `spec-standard.mjs`: mục `displacement` của doc động cơ ghi `copy` = các nhóm NCC chép chung bảng mẫu (≥ 2 NCC) từ CHÍNH
  `dispVoters` (qua `engineDispVoters` mới của config-bot: cùng bộ đọc `candidates` dùng; `candidates` gọi cùng hàm). Mục
  `cylinders` / `displacement` của động cơ có CẢ dòng tự khớp lẫn tự mâu thuẫn ghi `geoBad` (NCC mà mọi dòng góp số đó tự mâu thuẫn)
  và `geoOk` (NCC có dòng tự khớp ghi số đó), từ CHÍNH `geoRows` / `useGeo`. Bên đọc áp đúng `geoKeep` (chỉ khi các số mâu thuẫn).
- Đếm: 497 mục có `copy`, 58 `geoBad`, 103 `geoOk` (489 doc). `web/api/specstd.js` / `requests.js` chỉ trả 3 khoá khi `vote=1`
  (bot xin `sup=1&vote=1`; trang không xin). Bộ đệm bot đổi khoá (`…|vote`) để không dùng bản đệm cũ thiếu cờ.
- Không có tệp mới trên đường tính bản chuẩn (chỉ dùng thêm hàm của `config-bot.mjs`, đã ở READERS). `std-engine.mjs` /
  `stamp-gate.mjs` (bên ĐỌC) vào `SKIP` của `spec-readers.test.mjs` kèm lý do; test chạy thật xác nhận dựng bản chuẩn không gọi chúng.

### K4
- Bỏ hẳn lựa chọn `drop` / `GENBID_STD_STALE` (không còn ai dùng): hết 20 phút mà dấu lệch, kể cả chỉ lệch vài NCC → cả lượt
  đường cũ, đủ NCC, không trộn, câu "… N nhà cung cấp chưa vào bản chuẩn (…); chờ 20 phút vẫn lệch" vào ghi chú lượt.
  `stamp-gate.mjs` giữ `gateOf.drop` / `noteOf` (luật so dấu, test spec-stamp) nhưng bot không dùng.

### Kiểm
- `node --test suppliers/cand-*.test.mjs suppliers/spec-stamp.test.mjs suppliers/spec-readers.test.mjs suppliers/spec-standard*.test.mjs
  suppliers/std-engine.test.mjs suppliers/std-vote.test.mjs suppliers/cover-prep.test.mjs suppliers/config.test.mjs web/api/test/*.test.mjs
  web/test/static.test.mjs`: 431 / 431 (cùng các bộ cand-*, geo-vote, compr-exact, row-flags, tach-mu-muon-so: 247 / 247). CI cả bộ
  `suppliers/*.test.mjs` xanh. `node suppliers/verify.mjs`: 436 bản ghi, 0 lỗi; one-source 236, 0 lỗi.
- Test mới `std-vote.test.mjs` (so luật cũ ↔ mới trên MỌI model của `cn/`, origin all, cấp động cơ): 6.518 so sánh cùng quyết định,
  97 khác do DỮ LIỆU (NCC / số khác 59, fact không có số — chỉ dòng / bảng nhãn nhiều model 28 (tỉ số nén), BLOCK 6 + 1, khác số
  tỉ số nén 3), **0 ca cùng dữ liệu mà khác quyết định** (test đỏ nếu có). `std-engine.test.mjs` 18 ca (số đông, bằng phiếu, làm
  tròn, nhóm chép bảng, hình học, lọc NCC theo lượt, K4, nguồn trang + bộ đệm).

## B. Cách đo
- Một bidhist tải 01/12/2026 04:07:03Z (1.623 doc, 877 gói, 996 lượt; ngoài repo). `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs`
  cho: main ae8f5e26 (2.979 s), nhánh cờ tắt (2.943 s), nhánh cờ bật `GENBID_STD_ENGINE=1` (683 s). JSON đầy đủ: script ngoài repo
  chạy `candidates` mỗi 25 lượt một lượt trên main và nhánh (cờ tắt), so cả tệp.
- Phân loại: bản sao chẩn đoán của nhánh (ngoài repo, không commit) chạy cờ bật và, ở mỗi chỗ luật dùng bản chuẩn, tính THÊM quyết
  định đường cũ trên cùng dòng; ghi lá phiếu hai bên (NCC, số, cờ hình học, người bỏ phiếu) khi quyết định khác. Đầu ra của bản sao
  y lượt cờ bật (996 / 996 lượt). Mỗi dòng `all` đổi được gắn với bản ghi chẩn đoán của chính dòng đó (NCC | động cơ | chữ dòng);
  cơ chế = bước đầu tiên làm quyết định lật khi đổi dần lá phiếu cũ → mới: C6 (cũ tính từ đường kính × hành trình) → C7 (bỏ BLOCK)
  → D1 (thêm NCC chỉ bản chuẩn có từ bảng nhiều model) → D5 (thêm NCC chỉ bản chuẩn có, nguồn khác) → D2 (bỏ NCC chỉ đường cũ có)
  → D3 (cùng NCC, số khác) → D4 (cờ hình học / nhóm chép bảng khác). Không bước nào lật = chưa giải thích (0). D2 / D3 / D4 không
  xuất hiện. Dòng top 30 không tự đổi mà lượt có dòng gốc đổi = hệ quả.

## C. Theo cơ chế (chi tiết ở TSV)

### C7 — ô không so được, một NCC (454 dòng, 34 ra khỏi top 30)
8 model trong `all`: SC9D340D2 243, YC6A245L-D21 62, YC6TD780L-D20 43, YC6B205L-D20 41, YC6TD840L-D20 29, YC4D90Z-D20 17,
YC6C1020-D31 17, YC2115ZD 2. jlmech-wuhan n102 / n104 … bảng tiêu đề hai tầng ("| … | Displacement | Lube oil | … " trên "| … | mm | L | L | …"): ô dung tích
(SC9D340D2 "8.9", YC6A245L-D21 "7.26") có số nhưng lớp chuẩn hoá không gắn được đơn vị → đường cũ coi là phiếu CHỐNG (BLOCK), và luật
"mọi số dưới ngưỡng" (không có số đông) không chạy khi có BLOCK. Bản chuẩn không xếp mục thiếu đơn vị vào số lít → bỏ ô đó → luật
chạy. Ví dụ SC9D340D2: 8,82 × 15 NCC, 8,9 × 4, 8,8 × 2 (không số đông vì nhóm chép bảng + 8,9 ×4), HSMT ≥ 19 L / ≤ 6,8 L: mọi số
đọc được đều trượt → loại. Đúng theo nguồn (chính jlmech cũng ghi 8,9). Trước K1/K2 phần lớn các dòng này đã bị loại bởi C3 / C4
nên C7 chỉ đếm 17 dòng.

### D1 — bảng nhãn / tờ nhiều model theo cột (475 dòng; 55 ra, 8 vào top 30)
Như báo cáo trước: `catalog.js` gắn số theo cột cho từng model, bản chuẩn lấy; `modelFacts` chỉ lấy bảng nhãn có ĐÚNG một model,
nên số đó chỉ bỏ phiếu cho chính dòng của NCC đó ở đường cũ. Lớn nhất: N485D 90 (yongcai 2,156 L ↔ HSMT 2,5), NTA855-GA 69
(kanpor n102 15:1 ↔ 17:1), QC480D 55, QC385D 48, F2L912 48 (trần), KTA50-G9 32 (13,9 ↔ 13,5:1), 404D-22G1 29 (koten 2,21 L), 2V88 16.
VÀO: CA4DF2-12D 14 (acepow cột 16,1 ↔ cũ 17,5 một nguồn: mâu thuẫn → giữ), 6BTAA5.9-G12 10, S6R-PTA 7 (mhiet thêm số → hết "mọi
số quá trần"). Khoa đã chấp nhận (K3).

### D5 — tờ dọc một model của powerpack (155 dòng; 38 ra)
powerpack (bộ đọc bảng dọc riêng, #1063) ghi "| Displacement | lt | 4,15": `catalog.js` ghép ô đơn vị vào giá trị nên
`modelFacts` không tìm được dòng chứa đúng chữ → không vào facts; bản chuẩn có (`rawJoined`). Ở các lượt này đường cũ KHÔNG có số nào
cho model (lá phiếu rỗng → giữ), bản chuẩn có một số → "mọi số dưới ngưỡng". N4105ZDS 4,15 L (HSMT ≥ 4,5 / 4,33), CURSOR87TE4S550
8,7 L (≥ 9,726 / 11,05), NEF67TM7S502 6,7 L, R24MSFS… 2,4 L. Theo nguồn bên bản chuẩn đúng (số ghi thẳng trên tờ). Câu Q1.

### C6 — số ghi thắng số tính (31 dòng VÀO; 2 vào top 30)
F4L912: cũ tính 100 × 120 × 4 = 3,77 L < 3,8 → loại; bản chuẩn có 4,086 L (kanpor n115 / n118) → không loại. F3L912 2 dòng tương tự.
Như báo cáo trước (K3).

### Không còn: C1–C5
Tỉ số nén (C1), bằng phiếu (C2), ngưỡng số đông (C3), chép bảng (C4), hình học (C5) đều 0 dòng: luật + cờ nay trùng đường cũ.

## D. Bật cờ thật trên bot

### Điều kiện
1. Khoa chấp nhận D5 (Q1) và con số C7 (Q2) trên nền K3; merge PR này (cờ vẫn TẮT, không cần update-bot: bot đọc `suppliers/` của
   checkout `main`; `web/api` deploy khi merge main, cần cho `vote=1`).
2. Workflow `supplier-publish.yml` chạy ít nhất một lượt SAU merge (vì `spec-standard.mjs` / `web/spec-std.js` / `config-bot.mjs`
   đổi, `paths` bắt): bản chuẩn trên Supabase có `copy` / `geoBad` / `geoOk`, dấu `meta:current` ở `done` với `READERS` mới.
3. Checkout chính `C:\Projects\GenSet Pro\GenSet-Pro` ở đúng `main` đó (lệch mã → `READERS` khác → đường cũ + ghi rõ, không dừng).
4. Thử MỘT gói: trong một phiên PowerShell `$env:GENBID_STD_ENGINE = "1"` rồi chạy lượt Gợi ý của gói đó; so `catalog.md` /
   `meta.json` (`std: true`, không `stdNote`) với lượt cờ tắt cùng gói; xem `doc-cache\specstd-engine.json` đã tạo (lần đầu tải
   ~1,6 MB, sau đó chỉ tải lại khi dấu đổi).
5. Không gọi Supabase thật ở phiên này: đường `/api/requests?kind=specstd…&vote=1` và dấu chỉ test bằng nguồn giả.

### Bật / tắt
- Bật cho mọi lượt: `setx GENBID_STD_ENGINE 1` trên máy bot (biến người dùng; lượt `config-bot.mjs run` mới đọc khi khởi động,
  lượt đang chạy giữ giá trị cũ). Muốn cố định cho máy mới thì thêm vào `bot/Install-GenBidBot.ps1` + `bot/SETUP-CLAUDE.md` (theo
  CLAUDE.md gốc: thay đổi bot lên GitHub cùng phiên) — PR này KHÔNG sửa `bot/`.
- Tắt lại: `setx GENBID_STD_ENGINE 0` (hoặc xoá biến) → lượt sau y main, không sửa mã. Không còn biến `GENBID_STD_STALE`.
- Khi bật, lượt có thể chờ tối đa 20 phút nếu workflow đang đăng bản chuẩn; hết hạn vẫn lệch → đường cũ + câu ghi chú, không dừng.
- `check` (`comprChecks`, `makerSheetChecks`) vẫn chấm từ `modelFacts` (chưa đọc bản chuẩn).
