# Bước 5 — việc trước khi bật cờ GENBID_STD_ENGINE (01/12/2026)

- PR NHÁP #1299, nhánh `buoc-5-truoc-khi-bat`, đầu 0eace628 (đã gộp main 155604fa: #1294, #1296), CI xanh. Không merge.
  Cờ KHÔNG bật ở đâu; không sửa `web/catalog.js`. `verify.mjs` 436 bản ghi 0 lỗi; test liên quan 452 / 452.
- **1. Cổng**: chỉ CHỜ (≤ 20 phút) khi dấu `writing` của lượt đăng đang chạy; mọi lý do khác → đường cũ sau MỘT lần thử lại 1 phút (bảng mục A).
  Nhớ kết quả trong lượt bot (khoá = NCC + updated_at + mã đọc); gói / cỡ song song chung một lần chờ, ngân sách 20 phút cho cả tiến trình.
- **2. Một gói một quyết định**: `stdRunOf` gọi MỘT lần ở `answer` / `find` / `merge-find` → `prep` (mọi cỡ) + `checkNewConfigs` (trước luôn đường cũ).
- **3. Ghi chú**: câu tiếng Việt theo lý do, chữ kỹ thuật chỉ ở log; mỗi yêu cầu dấu / bản chuẩn 30 s (`api(q, { timeoutMs })`), quá hạn → đường cũ.
- **4. Test**: từng lý do cổng, nhớ kết quả, gói nhiều cỡ, `checkNewConfigs`, hạn thật, số đông 6 ↔ 2 / 5 ↔ 2 / 9 ↔ 3 hai đường, snapshot cờ tắt.
- **5a. mhiet n105**: ô "Unit" ở dòng "Model" đếm thành cột + ô "Litre" không có trong `UNIT_CELL` → dòng dung tích gán theo THỨ TỰ ô đã lọc, lệch
  một cột. Quét vị trí 2.451 nhóm bảng cột: lệch thật chỉ mhiet n105 (6 giá trị) và mwm n1040 (1 khối lượng). Đề xuất: gán theo VỊ TRÍ (mục C).
- **5b. C6**: mô tả + 2 phương án ở mục D. Phương án 2 đúng chữ ("doc có cờ hình học xấu") đổi **0 dòng** (dòng kanpor không có xi lanh / đơn vị
  đường kính nên không có cờ); muốn lấy lại 31 dòng C6 phải là luật khác (mục D).
- **6. Đo trên main mới nhất 155604fa (có #1293, #1294, #1296)**, nhánh 0eace628, bidhist 01/12 09:34Z (877 gói, 996 lượt, 436 NCC):
  - Cờ TẮT = main TỪNG BYTE: 125.354.811 byte, sha256 `60cd35630fe5c56fb409540616996a4ecdc084507e0fa0046884c6c34c6f55b1` cả hai.
  - Cờ BẬT: 133 / 996 lượt đổi; `all` **1.115** dòng (1.053 ra, 62 vào, 0 đổi điểm); top 30: 71 lượt, **139 ra / 136 vào**, 1.064 đổi hạng.
  - Theo cơ chế (`all` | top 30): C7 454 ra | 34 ra; D1 444 ra + 31 vào | 55 ra + 8 vào; D5 155 ra | 38 ra; C6 31 vào | 2 vào; hệ quả top 30 12 ra / 126
    vào. **Chưa giải thích: 0** (lá phiếu tái dựng khớp 2.789 / 2.789 quyết định). Giống báo cáo trước (1.115 / 139 / 136).
- **Model bản chuẩn SAI, đường cũ đúng** (đối chiếu số với `cn/` cho 34 cặp NCC × model của D1 / D5: 31 khớp nguồn):
  - SAI: **mhiet S6R-PTA** dung tích 18,56 (nguồn 24,51) → 7 dòng `all` VÀO, 1 dòng top 30 vào; cùng bảng S6A3-PTA 14,60 (nguồn 18,56),
    S12A2-PTA 24,51 (nguồn 33,92), S6B3-PTA mất dung tích 14,60 (hai model này chưa đổi dòng nào ở bidhist này).
  - Không chắc: changchai 4G33 tỉ số nén 18,5 (ô gộp "| 压缩比 | 18.5" chung 6 model, bộ đọc gán cột đầu; 1 dòng ra); bison B5186F(E) 19 (dòng
    tỉ số nén của khối sản phẩm khác, 6 ô ↔ 4 model; 1 dòng ra).
- **Điều kiện còn lại để bật cờ**: (1) Khoa trả lời Q1–Q3; (2) sửa `catalog.js` cho mhiet n105 (hoặc ngoại lệ tường minh) TRƯỚC khi bật, vì đó là
  số sai thật đi vào Gợi ý; (3) merge #1299 rồi workflow `supplier-publish` chạy ≥ 1 lượt (dấu `done` với READERS mới); (4) checkout bot ở main đó;
  (5) thử MỘT gói với `$env:GENBID_STD_ENGINE = "1"` (xem `meta.json` `std: true`, không `stdNote`); (6) chưa thử với Supabase / web thật.
- **Câu cần Khoa quyết** (đề xuất in đậm):
  - Q1 mhiet n105: **sửa `catalog.js` gán theo vị trí cột (PR riêng, đo lại mọi bảng cột) trước khi bật cờ**; hoặc ngoại lệ tường minh bỏ dung tích bảng đó.
  - Q2 C6 (F4L912 / F3L912, 31 dòng vào): **giữ như K3** (phương án 2 đúng chữ đổi 0 dòng); hoặc luật mới ở mục D (31 dòng trở lại đường cũ).
  - Q3 4G33 (ô gộp) / B5186F(E) (khối khác), mỗi số 1 dòng: **ghi vào cùng PR sửa bộ đọc ở Q1 (không đọc ô gộp / dòng khác số ô)**; hoặc chấp nhận.

## A. Bảng lý do cổng → hành vi (`stamp-gate.mjs` `waitGate`, test `spec-stamp.test.mjs`)

| Lý do | Tự hết? (theo mã) | Hành vi |
| --- | --- | --- |
| `writing`, `at` ≤ 30 phút | Có: workflow đặt `writing` ở bước đầu, `done` ở bước cuối; 40 lượt gần nhất chạy 2–5 phút | Chờ, đọc lại mỗi phút, tối đa 20 phút (ngân sách cả lượt bot); khớp thì dùng bản chuẩn; hết hạn → đường cũ "… chờ 20 phút vẫn chưa xong" |
| `writing`, `at` > 30 phút | Không: lượt đăng dừng giữa chừng (vd. lượt bị huỷ 45537452562 ngày 25/11) | Thử lại 1 lần sau 1 phút → đường cũ "lần đăng bản chuẩn gần nhất dừng giữa chừng (bắt đầu …)" |
| `readers` | Không trong lượt: checkout bot không tự kéo main; hoặc main vừa merge mà workflow chưa tới bước đầu | Thử lại 1 lần (phủ ca workflow sắp chạy: lần sau thấy `writing` thì chờ) → đường cũ "máy bot và bản chuẩn khác phiên bản mã (tệp…)" |
| `none` | Không | Thử lại 1 lần → đường cũ "chưa có bản chuẩn" |
| `reader-empty` | Không | Thử lại 1 lần → đường cũ "không so được mã đọc hoặc danh sách nhà cung cấp…" |
| `error` (lỗi / quá 30 s) | Không chắc (máy chủ / mạng) | Thử lại 1 lần → đường cũ "không đọc được dấu phiên bản của bản chuẩn [(quá 30 giây không trả lời)]" |
| `suppliers` new / changed / ahead, dấu `done` | Không trong 20 phút: bản ghi Tìm NCC đăng web trước, PR chờ CI → merge → workflow; PR kẹt thì không bao giờ | Thử lại 1 lần → cả lượt đường cũ, đủ NCC (K4) "N nhà cung cấp chưa vào bản chuẩn (id: lý do); không có lượt đăng bản chuẩn nào đang chạy…" |
| Tải bản chuẩn lỗi / quá 30 s | — | Đường cũ "không tải được bản chuẩn từ web [(quá 30 giây không trả lời)]" (chi tiết ở log) |
| Dấu đổi trong lúc tải | — | Đường cũ "bản chuẩn được đăng lại trong lúc máy bot đang tải" |

Nhớ trong lượt (`SE.runMemo`): cùng khoá dữ liệu → cùng Promise (không chờ / tải lại); khoá khác (NCC đổi `updated_at`) → kiểm lại; tổng thời gian
chờ `writing` của tiến trình ≤ 20 phút ("lượt bot này đã chờ đủ 20 phút ở gói trước nên không chờ thêm").

## B. Mã (PR #1299)
- `stamp-gate.mjs`: `waitGate` (lý do → chờ / thử lại), `RETRY_MS`, `STUCK_MS`, `stuckOf`, `isTimeout`, `noteOf(g, x)` (câu theo lý do; tham số
  mới tuỳ chọn, câu cũ giữ nguyên).
- `std-engine.mjs`: `runMemo`, `gateKeyOf`, `stdForRun({ memo, retryMs, timeoutS })`, ghi chú tiếng Việt, `io.log` cho chữ kỹ thuật.
- `config-bot.mjs`: `api(q, { timeoutMs })`; `STD_TIMEOUT_MS`; `STD_MEMO`; `stdRunOf`; `prep` nhận `io.stdRun`; `answer` / `find` / `merge-find`
  quyết một lần; `mergeFindIntoConfig` / `checkNewConfigs` nhận `stdRun` (+ `io.hsmtTextOf` / `io.catalogMd` để test). Cờ tắt: `stdRunOf` trả null,
  không gọi mạng, `prep` / `checkNewConfigs` không đổi (đo từng byte ở mục E).
- Rà mọi chỗ gọi `candidates` / `catalogMd` / `prep`: chỉ `catalogMd` (prep, checkNewConfigs), `prep` (answer, findPrep, lệnh `prep` tay),
  `do-gop.mjs` (đo). Không file nào khác gọi (bidprice-bot dùng `BP.candidates` khác hàm). Test dò mã khoá số chỗ gọi `catalogMd`.

## C. Mục 5a — mhiet n105 (bảng 13) và phạm vi
- Nguồn: dòng "| Model | Unit | SEP475 | SEP570 | SEP730 | SEP1000", "| Engine Model Name | | S6B3-PTA | S6A3-PTA | S6R-PTA | S12A2-PTA",
  "| Displacement | Litre | 14.60 | 18.56 | 24.51 | 33.92" (số liệu của nhà cung cấp, không phải chữ HSMT).
- Cơ chế (`fromLabelTable`, `web/catalog.js` ~882–1040): M = số ô khác rỗng sau nhãn của dòng "Model" = 5 (ĐẾM cả "Unit"). Dòng model động cơ bỏ ô
  trống → 4 mã ở chỉ số 0–3. Dòng số lọc `v && !UNIT_CELL` rồi chỉ dùng khi đủ M ô: "kW", "mm", "kg" có trong `UNIT_CELL` → còn 4 ô ≠ 5 → dòng
  công suất / đường kính / khối lượng đi đường khác (đúng cột); "Litre" KHÔNG có trong `UNIT_CELL` → 5 ô = M → đọc, chỉ số 0 = "Litre" (không là số),
  1 = 14.60 → S6A3-PTA … Model tổ máy (dòng "Model" cũng còn "Unit") lệch y vậy: S6A3-PTA nhận SEP475, S6R-PTA SEP570, S12A2-PTA SEP730.
- Phạm vi (script so số đã gán với VỊ TRÍ ô thô của model, chỉ khi dòng số và dòng model cùng số ô; 2.451 nhóm bản ghi của bảng nhiều model):
  lệch thật **mhiet n105** (6 giá trị) và **mwm n1040** (V12 K1 khối lượng 11,700 ↔ vị trí cột 11,200; tờ hai bố cục "TCG 2020" một ô / hai ô:
  không chắc). Báo động giả đã soát tay: acepow n134 / n146, huachai-deutz (tờ hai / ba cặp "nhãn | giá trị" mỗi dòng: vị trí cột không có nghĩa);
  20 model ghi ở ≥ 2 cột cùng dòng (kanpor "F3L912 | F3L912") không xét được theo vị trí. TSV `-lech-cot.tsv`.
- Đề xuất sửa (PR riêng sau, sửa `catalog.js`): gán theo vị trí ô của dòng model (không lọc ô trống), coi ô "Unit / Units / 单位" của dòng model là
  cột đơn vị và bỏ đúng vị trí đó ở mọi dòng; ô gộp một giá trị cho mọi cột (changchai "| 压缩比 | 18.5") và dòng khác số ô (bison n1002) thì không
  gán. Đo: spec-diff + so mọi bản ghi bảng cột trước / sau.

## D. Mục 5b — C6 (F4L912 / F3L912)
- Cơ chế: `candidates`, `dl = below("disp") ?? (!sx?.disp && minDisp && calcL < minDisp ? calcL : null)`. Đường cũ: dòng không có fact dung tích thì
  tính `calcL` = π/4 × đường kính² × hành trình × xi lanh từ fact của dòng / động cơ; cờ bật mà doc có số dung tích (`sx.disp`) thì TẮT hẳn `calcL`,
  chỉ xét số của doc.
- Doc (dựng tại chỗ): F4L912 dung tích 4,086 L chỉ của kanpor-fuan; xi lanh 4 (haifeng, taihai, xinhengxin); đường kính × hành trình "100 × 120" mm
  (haifeng, taihai) và "102 × 125" (kanpor, thiếu đơn vị). 102 × 125 × 4 = 4,086 khớp chính dòng kanpor; 100 × 120 × 4 = 3,77 < 3,8 của HSMT.
  F3L912: dung tích 2,828 và 3,77 (cả hai của kanpor n118, hai cột cùng tên F3L912; cột sau 3 xi lanh 100 × 120 mà 3,77). Dòng kanpor KHÔNG có cờ
  hình học (xi lanh "缸数 | QTY …" không đọc vì ô "QTY" không có trong `UNIT_CELL` → dòng dư một ô bị bỏ; đường kính thiếu đơn vị).
- Phương án 1 (giữ K3): 31 dòng `all` vào, 2 dòng top 30 vào (F4L912 29, F3L912 2), như hiện tại.
- Phương án 2 đúng chữ (doc có `geoBad` thì vẫn dùng số tính): **0 dòng đổi** (không mục nào có cờ).
- Biến thể nếu Khoa muốn lấy lại C6: "số dung tích của doc chỉ do NCC mà dòng của chính nó không kiểm được hình học (thiếu xi lanh / đơn vị) và
  số tính từ đường kính × hành trình × xi lanh do NCC KHÁC ghi lệch > 5 % → dùng số tính" → 31 dòng trở lại đường cũ (đúng bằng C6). Là luật mới,
  chưa viết. Đề xuất: giữ K3.

## E. Mục 6 — đo (chi tiết)
- Bốn lượt `do-gop` cùng bidhist (09:34Z, ngoài repo), cùng `cn/`: main 155604fa (3.210 s), nhánh 0eace628 cờ tắt (3.154 s), cờ bật (814 s), bản
  chẩn đoán cờ bật (ngoài repo, ghi thêm lá phiếu hai bên ở mỗi chỗ luật dùng bản chuẩn; đầu ra sha256 `0681a05b…` = lượt cờ bật).
- Lần đo đầu trên main 18fce841 (nhánh c5522527) cho CÙNG mọi số cờ bật ↔ cờ tắt (1.115 / 139 / 136, cùng từng nhóm); cờ tắt = main sha256
  `aa615112…`. #1294 (nhiên liệu) đổi đầu ra main nhưng không đổi phần chênh do cờ.
- Phân loại mỗi dòng `all` đổi theo bản ghi chẩn đoán của CHÍNH dòng đó (NCC | động cơ | chữ dòng), đổi dần lá phiếu cũ → mới tới khi quyết định
  lật: C6 (đường cũ tính từ hình học) → C7 (bỏ phiếu BLOCK) → D1 (thêm NCC chỉ bản chuẩn có, trừ powerpack) → D5 (thêm powerpack) → D2 (bỏ NCC chỉ
  đường cũ có) → D3 (số khác) → D4 (người bỏ phiếu / hình học). D2–D4: 0. Dòng top 30 không tự đổi mà lượt có dòng gốc đổi = hệ quả.
- C7: 8 model, MỘT NCC jlmech-wuhan (SC9D340D2 243, YC6A245L-D21 62, YC6TD780L-D20 43, YC6B205L-D20 41, YC6TD840L-D20 29, YC4D90Z-D20 17,
  YC6C1020-D31 17, YC2115ZD 2). D5: powerpack 8 model (N4105ZDS 80, N4105ZLDS 25, NEF67TM7S502 12, CURSOR87TE4S550 10, …).
- D1 đối chiếu nguồn (TSV `-d1.tsv`): 34 cặp NCC × model × trường; khớp 31 (yongcai QC385D / QC480D / N485D khớp cả hình học; mingbang 2V88 0,87
  L = 870 cc ở đúng cột tổ máy MB12000E, script không định vị được, soát tay); SAI 1 (mhiet S6R-PTA); không chắc 2 (changchai 4G33, bison B5186F(E)).
  Ba cặp yongcai script báo "chỗ khác ghi khác" là dòng của khối khác cùng bảng (soát tay: khớp).
- TSV: `buoc-5-truoc-khi-bat.tsv` (43 model × cơ chế: số dòng all ra / vào, lượt, top 30, NCC + số bản chuẩn thêm), `-dong.tsv` (1.115 dòng `all`),
  `-top.tsv` (275 dòng top 30), `-d1.tsv`, `-lech-cot.tsv`.

## F. Chưa thử
- Không gọi Supabase / web thật: `/api/requests?kind=specstd…&vote=1`, dấu `meta:current` thật và hạn 30 s với máy chủ thật chưa chạy; chỉ thử bằng
  nguồn giả và máy chủ giả tại chỗ (`std-truoc-bat.test.mjs`).
- `answer` / `find` không có test chạy trọn (gọi agent): test dò mã khoá chỗ gọi + test `prep` / `checkNewConfigs` / `stdOfRun` riêng.
