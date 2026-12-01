# Bước 5: Gợi ý cấu hình đọc xi lanh / tỉ số nén / dung tích từ bản chuẩn (cờ `GENBID_STD_ENGINE`)

- PR NHÁP #1290, nhánh `buoc-5-goi-y-doc-chuan`, đầu 124a99d1 (gốc `origin/main` e2a30df8). Không merge. CI: không check đỏ.
- **Cờ TẮT (mặc định) = main TỪNG BYTE**: `do-gop` 996 lượt / 877 gói / 436 NCC: 125.498.761 byte giống (sha256 4623fbf3…); JSON
  `candidates` ĐẦY ĐỦ (top + all + dropped, kể cả `why` / `src`) 40 lượt trên `cn/` thật: 24.803.204 byte giống. Test liên quan
  qua hết (std-engine 14, cover-prep 36, API requests 34, cand-* / spec-*); `verify.mjs` 436 bản ghi 0 lỗi.
- **Cờ BẬT** (bản chuẩn dựng tại chỗ, cùng commit): 224 / 996 lượt có dòng gốc đổi; `all` 11.568 dòng đổi (ra 11.488, vào 31,
  đổi điểm 49 = model HSMT nêu −600), 169 model. Top 30: 152 lượt; 705 ra, 690 vào, 2.340 đổi hạng (hệ quả: 2.340 + 685 + 29).
- **Chưa giải thích: 0** (all và top 30). Theo cơ chế (dòng-nhóm trong `all` | ra khỏi top 30 trực tiếp):
  - C1 tỉ số nén: cũ chỉ loại khi MỌI nguồn một số, bản chuẩn lấy số nhiều NCC nhất: 7.493 | 301 (45 model)
  - C2 bằng phiếu: bản chuẩn giữ cả các số, mọi số trượt → loại (cũ: nguồn mâu thuẫn → giữ): 1.875 | 136 (43 model)
  - C3 ngưỡng số đông (cũ ≥ 3 NCC và gấp 3 lần; bản chuẩn: nhiều NCC nhất): 717 | 68 ra + 5 vào (34 model)
  - D1 bản chuẩn có NCC mà dữ kiện bot không có (bảng nhãn nhiều model): 649 | 98 (39 model)
  - C4 NCC chép chung bảng mẫu (cũ một phiếu `dispVoters`, bản chuẩn đếm từng NCC): 646 | 48 (24 model)
  - C5 hình học (cũ bỏ phiếu dòng tự mâu thuẫn `geoKeep`): 214 | 23 (3 model)
  - C6 cũ tính dung tích từ đường kính × hành trình, bản chuẩn có số nguồn ghi: 29 | 0 (F4L912, dòng VÀO lại)
  - C7 ô không so được (BLOCK) cũ tính phiếu chống: 17 | 2 (YC6C1020-D31)
- **Kết luận**: bật cờ như hiện nay thì Gợi ý loại thêm ~11.500 dòng, ~80 % do tỉ số nén (C1 + C2) — trái luật Khoa chốt
  21/11 ("nguồn mâu thuẫn thì giữ dòng"). KHÔNG nên bật cho tới khi Khoa quyết K1–K2.
- **Câu chờ Khoa** (đề xuất in đậm):
  - K1 (C1, C2, C3): bot lấy SỐ từ bản chuẩn nhưng dùng luật loại nào? (a) như màn Thông số: số nhiều NCC nhất, bằng phiếu
    giữ cả (đổi như trên); **(b) giữ luật đã chốt (xi lanh / dung tích: ≥ 3 NCC và gấp 3 lần; tỉ số nén: mọi giá trị một số
    đến độ làm tròn) áp lên giá trị + `ids` của bản chuẩn, hàm dùng chung đặt ở `web/spec-std.js`** (dữ liệu vẫn một nguồn).
  - K2 (C4, C5): "NCC chép bảng mẫu = một phiếu" (19/11) và "dòng tự mâu thuẫn hình học rời lá phiếu" (24/11) bản chuẩn chưa
    có: **(a) bản chuẩn ghi thêm nhóm NCC chép bảng + cờ hình học cho từng giá trị (sửa `spec-standard.mjs`, phiên khác), web
    và bot cùng dùng**; (b) bot tự lọc `ids` bằng dòng của nó.
  - K3 (D1, C6, C7): **chấp nhận** — bản chuẩn đọc đúng chữ nguồn (bảng nhãn nhiều model theo cột; số nguồn ghi thắng số tính).
  - K4 (B): ca CHỈ lệch NCC hết 20 phút: Q1-A (30/11 ~15:45Z) nói chạy không có NCC đó, câu 30/11 ~22:20Z nói "dấu vẫn lệch →
    chạy đường cũ". **Mặc định `GENBID_STD_STALE=old` (đường cũ cả lượt, không bỏ NCC, không trộn)**; `drop` = Q1-A.
- TSV: `buoc-5-goi-y-doc-chuan.tsv` (190 dòng model × nhóm × cơ chế), `-dong.tsv` (mọi dòng-nhóm đổi của `all`, 11.640).

## A. Mã (sau cờ, mặc định TẮT)
- `GENBID_STD_ENGINE=1` bật (biến môi trường; `prep` đọc `SE.stdEngineOn()`; `do-gop.mjs` cũng đọc). `candidates({ std })`: không
  truyền / `null` thì y main (chứng minh ở trên).
- Luật chọn số từ doc: `suppliers/std-engine.mjs` gọi ĐÚNG `cylOf` / `comprOf` / `dispOf` (→ `numsOf`, `roundJoin`, `exactOf`) của
  `web/spec-std.js`; riêng bot bỏ giá trị `origin: "one-source"` trước (one-source-4: không vào candidates). So ngưỡng với MỌI
  giá trị đứng đầu (bằng phiếu: loại khi mọi số trượt); nhóm gộp làm tròn so bằng `exactOf` (min: số nhỏ, max: số lớn, như
  `dispExact`). Tỉ số nén so bằng `sameCompr` với cả các cách ghi đã gộp.
- Model / nhóm không có số trong bản chuẩn → riêng nhóm đó giữ đường cũ (Khoa 30/11). Ô của chính dòng (`cylExact`) vẫn trước.
  Mã `COMPR_SAME` giữ đường cũ (bản chuẩn không biết hai mã là một).
- Lớp nguồn: `localSource(suppliers)` (dựng tại chỗ bằng `spec-standard.mjs` cùng checkout, import ĐỘNG vì spec-standard import
  config-bot); `remoteSource(get)` đọc `/api/requests?kind=specstd&part=engine&fields=cylinders,compression,displacement&sup=1`
  (MỚI ở `web/api/requests.js`, ingest token, dùng lại `queryOf` / `rowOf` của `api/specstd.js`), trang 1000 dòng, bộ đệm
  `doc-cache/specstd-engine.json` theo `commit|at` của dấu. Chỉ test với nguồn giả (cloud không gọi Supabase).

## B. Dấu phiên bản trong lượt (cờ BẬT)
- `prep` → `stdOfRun` → `SE.stdForRun` → `stamp-gate.waitGate` (chờ tối đa 20 phút, mỗi phút đọc lại dấu, danh sách NCC
  `kind=stamps&coll=supplier` (chỉ NCC lượt dùng), mã đọc `readersOf`). Khớp → tải bản chuẩn → đọc lại đầu dấu (`head=1`): đổi
  trong lúc tải → đường cũ.
- Hết hạn mà writing / mã đọc khác / không dấu / đọc lỗi / tải lỗi → ĐƯỜNG CŨ + câu "Không dùng được bản chuẩn, lượt này chạy
  đường cũ: …" ghi vào `meta.json` (`stdNote`) → ghi chú kết quả lượt (cạnh "Văn bản HSMT có thể thiếu"). Không dừng lượt, không
  ném lỗi. `GENBID_LOCAL_SUPPLIERS` dựng tại chỗ, không chờ.
- Ca chỉ lệch NCC: `GENBID_STD_STALE` = `old` (mặc định, đường cũ cả lượt + câu ghi N NCC) | `drop` (bỏ riêng NCC đó, dùng bản
  chuẩn, câu của `noteOf`). Test: `std-engine.test.mjs` (14), `cover-prep.test.mjs` (2 ca prep cờ tắt / bật).

## C. Đo cờ BẬT
Cách: `do-gop.mjs` (như `do-gop-luot-11.md`), một bản bidhist tải 01/12/2026 00:13:08 UTC (1.623 doc, 877 gói, 996 lượt; ngoài
repo). Gốc main e2a30df8 (1.535 s); nhánh cờ bật 8636f45b (config-bot / std-engine giống đầu PR; 863 s, nhanh hơn vì bỏ số
đông). Phân loại: tính lại từng lượt có đổi bằng mã nhánh + móc chẩn đoán ở đường cũ (bản sao, không commit), so luật loại
(`ruled`) cũ ↔ mới theo dòng; với mỗi (dòng, nhóm) đổi, áp LUẬT MỚI lên chính dữ kiện cũ: ra cùng kết quả mới → đổi do LUẬT
(C*), khác → đổi do DỮ LIỆU (D*, so tập NCC hai bên). Dòng top 30 không tự đổi mà lượt có dòng gốc đổi = hệ quả. Mọi lượt
tính lại khớp tệp đo (0 cảnh báo).

### C1. Tỉ số nén: nhất trí ↔ nhiều NCC nhất (7.493 dòng-nhóm, 45 model, 301 ra khỏi top 30)
Ví dụ (HSMT ghi trơ): NT855-GA cũ 15:1 ×6 NCC, 14.5:1 ×1 (mâu thuẫn → giữ) ↔ bản chuẩn 15 đứng đầu → loại ở "17:1"; 4BTA3.9-G2
17.3 ×4, 16.5 ×3, 17.5 ×2, 18 ×2; NTA855-G1A 14.5 ×5, 14 ×2; 4BT3.9-G2 18 ×5, 16.5 ×2, 17.3 ×1; KTA19-G4 13.9 ×6, 14.5 ×1, 17 ×1;
6BT5.9-G2 17.3 ×6, 17.5 ×2 (HSMT 17.5 → loại). Theo nguồn: KHÔNG model nào trong nhóm có tờ hãng (`maker`) trong `cn/`; chỉ là
bảng của NCC lắp ráp ghi khác nhau → không có căn cứ bên nào đúng. Luật cũ là quyết định Khoa 21/11 (`comprOff`). Đề xuất: không
chấp nhận; K1 (b).

### C2. Bằng phiếu (1.875; 43 model; 136 ra)
KTAA19-G5 13.5 ×3, 13.9 ×3 (HSMT 16.7 → cả hai trượt → loại); BF4M2012 18.4 ×2, 19 ×2; 4B3.9-G1 16.5 / 17.3 / 18 mỗi số ×2;
6KTAA25-G311 14.5 / 16; WP6D152E200 17 / 18; dung tích + trần 76 dòng. Nguồn mâu thuẫn đúng nghĩa; luật cũ giữ dòng. Đề xuất K1 (b).

### C3. Ngưỡng số đông (717; 34 model; 68 ra, 5 vào)
KTA50-G9 xi lanh 16 ×7, 12 ×3 (cũ: 6 < 3 × 3 nên không số đông; HSMT "12 xi lanh" → mới loại); YC4A205-D32 4 ×2, 6 ×1 (HSMT 6
trơ); TCD8.0 7.8 ×2, 11.906 ×1 (HSMT ≥ 9,726); 4M06G35/5 {2.29, 2.3} ×2 (≥ 2,3: số chính xác nhất 2.29 → loại; cũ: 2 NCC chưa
đủ ≥ 3); 4M06G50/5 2.3 ×2, 4.08 ×1. 5 dòng VÀO: cũ "mọi nguồn dưới ngưỡng" mà bản chuẩn có giá trị đầu đạt. Không tờ hãng. Theo
nguồn, giá trị đứng đầu của bản chuẩn thường hợp lý nhưng ít NCC (2–3); luật ≥ 3 / gấp 3 là Khoa 16/11 để không loại theo
một-hai bảng. Đề xuất K1 (b).

### C4. NCC chép chung bảng mẫu (646; 24 model; 48 ra)
SC9D340D2 8.82 ×15 (+ 8.8 ×2), 8.9 ×4: cũ gộp các NCC cùng ô kích thước + cùng số thành MỘT phiếu (`dispVoters`, Khoa 19/11)
nên không còn số đông; bản chuẩn đếm 16 NCC → ≥ 11,051 loại, ≤ 6,8 loại. YC6A245L-D21 7.25 ×5 / {7.255, 7.26} ×4; S6R-PTA
{24.5, 24.51} ×3, 6 ×2; TAD1344GE 12.78 ×6, 12.13 ×4; S12A2-PTA2 12 ×2, 33.93 ×1. Luật này sinh ra vì lỗi chép lại từng thắng
(MTU 1600 ×6, TAD1341GE). Bản chuẩn chưa biết nhóm chép bảng. Đề xuất K2 (a).

### C5. Hình học (214; 3 model; 23 ra)
WP4.1D100E200: 4.5 ×3, {4.08, 4.087, 4.1} ×4, 6.75 ×1; cũ bỏ phiếu của 1 dòng tự mâu thuẫn (xi lanh × bore² × hành trình lệch
> 5 %) → không số đông; bản chuẩn {4.087} ×4 đứng đầu → ≥ 4,4 / 5,9 loại. YM6H4L-D {8.82, 8.822} ×2, 11.596 ×1; S12H-PTA (trần,
1 dòng). Luật Khoa 24/11. Đề xuất K2 (a).

### C6. Tính từ đường kính × hành trình (29; F4L912; dòng VÀO lại)
Cũ: dòng không có dung tích của chính nó → tính từ đường kính × hành trình nguồn ghi (100×120 ×4 = 3,77 < 3,8 → loại); bản
chuẩn có số 4.086 L của kanpor-fuan n115 / n118 ("| 缸径*行程 | mm*mm | 102×125 |" "| 排量 | L | 4.086 |" cột F4L912) → không
loại. Số nguồn ghi thẳng thắng số tính (đúng luật "không suy ra"); riêng dòng kanpor ghi F4L912 102×125 khác các NCC khác ghi
100×120: đáng đưa vào bộ kiểm giá trị (không sửa ở đây). Đề xuất chấp nhận (K3).

### C7. BLOCK (17; YC6C1020-D31 trần ≤ 15,2; 2 ra)
{39.58, 39.584} ×7, {39.85, 39.854} ×3 + 1 ô không so được: cũ tính ô đó là phiếu chống → không số đông → không loại; bản chuẩn
bỏ ô đó → 39,584 > 15,2 → loại. Đúng theo nguồn (mọi số đọc được đều ~39,6 L). Đề xuất chấp nhận.

### D1. Bản chuẩn có thêm nguồn (649; 39 model; 98 ra)
NCC chỉ bản chuẩn có (đếm dòng-nhóm): kanpor-fuan 228, yongcai-elecmama 193, powerpack 156, koten-power 29, mingbang-mbkl 17,
acepow-fuan 13, jet-power 7, cameo-power 7, zc-power 3, xinhengxin-fujian 2, yangdong / changchai / bison-zhejiang 1. Cơ chế:
bảng NHÃN nhiều model (một cột một model): `catalog.js` gắn số theo cột vào `u.specs` của từng model, `spec-standard` lấy hết;
`modelFacts` của bot chỉ lấy bảng nhãn khi bảng có ĐÚNG một model (`single`), nên các số này chỉ vào lá phiếu của chính dòng đó.
Soát nguồn: kanpor-fuan n102 "| 压缩比 | | 16:1 | 16:1 | 15:1 | 14:1 | 15:1" thẳng cột với "| 动力型号 | | 6LTAA8.9-G2 | 6LTAA8.9-G3 |
NTA855-GA | NTA855-G1A | MTAA11-G3" (NTA855-GA = 15:1 đúng chữ nguồn); n115 / n118 như C6; N485D 2.156 L (yongcai), N4105ZDS
4.15 L (powerpack) — chỉ soát các mẫu này, danh sách đủ ở TSV. Đề xuất chấp nhận (K3); nếu Khoa muốn giữ thận trọng cũ thì bản
chuẩn cần cờ "bảng nhãn nhiều model" (sửa bản chuẩn).

## D. Thiết kế phần còn lại (chỉ viết, CHƯA làm)

### D1. Các trường Gợi ý cấu hình đang dùng để LOẠI / CHẤM ĐIỂM và bản chuẩn đã có chưa

`candidates` (loại = `ruled`, −600; điểm = cộng / trừ) và `check` (chấm đạt / không đạt). Cột "bản chuẩn" là trường của
`spec-fields.json`; "dòng" = số của DÒNG NCC (tổ máy), không chuyển sang doc động cơ được (giới hạn đã biết, bước 5 Q-plan).

| Thứ tự đề xuất | Luật / điểm của Gợi ý | Đọc từ đâu hôm nay | Trường bản chuẩn | Ghi chú |
|---|---|---|---|---|
| (xong ở PR này, sau cờ) | `cyl` (tối thiểu, `cylExact`), `disp` (tối thiểu), `maxDisp`, `compr` (trơ) | `majorityOf` / `majorityRound` / `comprOff` trên `modelFacts` | engine `cylinders`, `displacement`, `compression` | ô của chính dòng (cylExact) giữ trước |
| 1 | `layout` (bố trí xi lanh: ô của dòng, ≥ 2 NCC cho động cơ) | `layoutOf` ô dòng + đếm NCC | engine `cyl_layout` (có `ids`) | luật "≥ 2 NCC khác" đếm được bằng `ids`; ô của chính dòng vẫn trước |
| 2 | `freq` (động cơ chỉ một tần số, `MAKER_ONE_HZ`, tờ hãng một tốc độ) | `hzOfRow`, `engineSheetsOf`, danh sách tường minh | engine `speed` (+ genset `frequency` theo dòng) | phần theo dòng giữ; phần "động cơ chỉ ghi một tần số" đọc `speed` có `ids` |
| 3 | điểm `8 × số loại thông số động cơ` (`eKeys`, tối đa 8) | khoá của `modelFacts` | mọi trường engine | đổi điểm mọi dòng → đo riêng, rủi ro thứ hạng lớn |
| 4 | `check`: `makerSheetChecks` / `comprChecks` / `engineSheetChecks` (tỉ số nén, dung tích, xi lanh, điều tốc, nạp khí, làm mát khí nạp, hệ thống phun) | `modelFacts` (`sheet`) + `engineSheetsOf` | engine `compression` … `fuel_system` với cờ `maker` (Q2) | `maker: true` của bản chuẩn thay `sheet` của facts; cần hỏi Khoa: "đúng một tờ hãng" = một mục `maker`? |
| 5 | đầu phát: `makerAlts` / `altAttrChecks` (kVA cấp H, cách điện, kích từ, AVR, ±%, 300 %) | `sourceRatings` (tệp nguồn) | alternator `ratings`, `insulation`, `excitation`, `avr`, `voltage_regulation`, `short_circuit` | bản chuẩn đã đọc cùng `ratings.mjs` → chuyển được, cần đo |
| 6 | BĐK: `ctl-module` (truyền thông, AMF / sync, bậc) | `controllerSheetFacts` + `ctlKinds` | controller `kind`, `rs485`, `ethernet`, `modbus_*`, `cellular_sms`… | bản chuẩn có 29 trường chức năng (PR G); `ctlKinds` chưa có trường tương đương đủ (cột `kind`) |
| — (không chuyển) | `prime` / `band` / `fuel` (tiêu hao) / `phase` / `made` / `esp` / `trait` / hãng (`keptMakes`) | dòng NCC, chữ dòng, danh sách tường minh | genset theo NCC, không theo model | số của dòng: Gợi ý vẫn đọc dòng (giới hạn đã biết) |

Mỗi bước: một PR, sau cùng cờ `GENBID_STD_ENGINE` (hoặc cờ con theo nhóm nếu Khoa muốn bật từng nhóm), cờ tắt phải giống main
từng byte, cờ bật đo top 30 + `all` mọi lượt và giải thích mọi dòng đổi như báo cáo này.

### D2. Điều kiện để BẬT cờ thật trên bot
1. Khoa quyết các câu ở đầu báo cáo (đặc biệt C1–C4: dùng luật loại nào trên số của bản chuẩn) và PR theo quyết định đó đo
   lại: mọi dòng đổi được giải thích + Khoa chấp nhận từng nhóm cơ chế.
2. Đường thật đã chạy được với Supabase thật: `/api/requests?kind=specstd` + `kind=specstd-meta` (PR này chỉ test với nguồn
   giả), dấu `meta:current` ở trạng thái `done` sau ít nhất một lượt workflow, `READERS` của checkout bot khớp dấu (bot phải chạy
   đúng commit đã dựng bản chuẩn: Q1-B).
3. Một lượt thử trên máy bot với cờ bật cho MỘT gói (`GENBID_STD_ENGINE=1` chỉ trong phiên PowerShell đó), so `catalog.md` /
   `meta.json` với lượt cờ tắt cùng gói.
4. Egress: lần đầu ~vài MB (doc động cơ × 3 trường, kể cả `raw` / `src` vì PostgREST không cắt khoá con), sau đó đọc bộ đệm
   `doc-cache/specstd-engine.json` theo `commit|at` của dấu: chỉ tải lại khi workflow đăng bản chuẩn mới.

Ai bật / ở đâu / tắt lại: Khoa (hoặc phiên điều phối khi Khoa nói "bật") đặt biến người dùng `GENBID_STD_ENGINE=1` trên máy bot
(Windows: `setx GENBID_STD_ENGINE 1`, hoặc thêm vào `bot/Install-GenBidBot.ps1` + `SETUP-CLAUDE.md` để mọi máy giống nhau).
Mỗi lượt `config-bot.mjs run` là tiến trình node mới nên đọc biến lúc khởi động (lượt đang chạy giữ giá trị cũ). Tắt lại:
`setx GENBID_STD_ENGINE 0` (hoặc xoá biến) → lượt sau đi đường cũ y main, không cần sửa mã. Ca chỉ lệch NCC: `GENBID_STD_STALE`
(`old` mặc định / `drop`).

### D3. Bot Windows cần cập nhật gì
- Khi PR này merge với cờ TẮT: KHÔNG cần update-bot (bot đọc `suppliers/` từ checkout `main`; không đổi tệp `bot/`).
- Khi bật: (a) đặt biến như D2 (sửa `bot/Install-GenBidBot.ps1` nếu muốn cố định, theo CLAUDE.md: mọi thay đổi bot lên GitHub);
  (b) thư mục `genbid-work\doc-cache\` đã có (allDocs dùng), bộ đệm bản chuẩn ghi cạnh đó, không cần tạo; (c) checkout chính
  `C:\Projects\GenSet Pro\GenSet-Pro` phải ở đúng `main` đã dựng bản chuẩn (Q1-B; lệch mã → đường cũ + ghi rõ, không dừng);
  (d) lượt có thể chờ tới 20 phút khi workflow đang đăng bản chuẩn: lịch Gợi ý / hàng đợi không cần đổi vì lượt không dừng,
  nhưng nên biết thời gian một lượt có thể dài thêm.
- `check` (`checkDir`, chạy lại `check --dir .` của agent) CHƯA đọc bản chuẩn: phần chấm vẫn từ `modelFacts` (D1 bước 4).
