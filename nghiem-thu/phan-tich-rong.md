# Phân tích rỗng (IB2600601829): soát #1284 + sửa lỗ hổng (01/12/2026)

**TÓM TẮT**
- **#1284 ĐẠT cho đúng ca IB2600601829** (bản bọc lớp): bot gỡ lớp khi đăng, web gỡ lớp bản ghi cũ ở `analysisOf`, bản rút gọn
  `_lite` (lite.js + view SQL) giữ nguyên lớp trong (bản bọc không có `result.technicalSpecs` ở cấp trên nên không bị cắt), Sync gửi
  Gợi ý cấu hình cho bản bọc lớp. Test của #1284 chạy thật: qua (bot 10/10 ở `phan-tich-boc.test.mjs`; web `phan-tich-boc.spec` trong lượt Playwright 36/37, không ca nào của nó trượt).
- **Lỗ hổng tìm được (mức CAO, đã sửa ở PR nháp #1286):** #1284 chỉ báo lỗi khi `result.json` không có KHOÁ nào của bản phân tích.
  Bản đúng dạng mà mọi mục trống (`keyInfo` toàn `null`, mảng rỗng, hoặc chỉ có `summary`) vẫn được đăng "Đã phân tích" với
  0 mục, y như triệu chứng Khoa thấy; lưới `missedAuto` coi bản đó là xong nên không gửi lại; web hiện "Đã phân tích … Thông số (0)".
- **#1286 (nháp, nhánh `phan-tich-rong`, commit 22a98231):** `analysisEmpty` (sync-pure.js) định nghĩa rỗng chặt (không giá trị
  keyInfo, không số công suất ở generatorSets, mọi danh sách không mục có chữ; chỉ có summary cũng là rỗng) → `analysisreq.error`
  "Kết quả không hợp lệ: bản phân tích rỗng…", giữ bản cũ. `missedAuto`: bản rỗng đã đăng (cả bọc lớp) đủ 3 giờ → gửi lại
  Phân tích, vẫn tối đa 2 lần / gói / máy (không vòng lặp tốn hạn mức). Web: bản rỗng = trạng thái lỗi, tab Phân tích hiện lý do +
  "Phân tích lại", danh sách nhãn "Lỗi phân tích" + Retry, cột Công Suất "Phân tích lỗi" thay "Chưa rõ".
- **Kiểm:** bot 178/178, web api + static 218/218, Playwright (Edge) 36/37 lần đầu (ca `requests.spec.mjs:30` mốc 3 giây trượt khi
  chạy song song, chạy riêng 3/3 qua). CI PR: bot, web, server qua; bot-ps / bot-ps-win TRƯỢT 1 test mỗi job
  (`GenBid-Bot.RunLog.Tests.ps1` của #1284: "mỗi lượt con gửi tóm tắt botrun/", "chỉ giữ 30 lượt gần nhất"), y hệt lượt CI của
  nhánh #1284 trước khi merge → lỗi CÓ SẴN trên main, không do #1286; cần phiên riêng sửa test / `Send-RunLog`.
- **Nguyên nhân gốc, mức chứng minh:** ĐÃ CHỨNG MINH bằng dữ liệu thật (không chỉ suy từ mã), theo đính chính của
  `goi-IB2600601829-khong-phan-tich.md`: log sandbox `bot-2026-11.log` dòng 563–577 (lượt ai chạy 20:37:12Z → xong 1007 s, "không gửi
  Gợi ý cấu hình tự động (Phân tích không nêu công suất máy phát)", đã gửi analysis + analysisreq 20:54:12Z) và bản ghi web
  `analysis/IB2600601829.result` mang khoá `by, notes, result, status, analyzedAt, highlights, generatorSets` (keyInfo ở `result.result`).
  Phiên này KHÔNG tự đọc lại log / bản ghi (không vào sandbox, không đăng nhập); chỉ xác nhận mã của #1284 khớp đúng dạng đó.
  Không tái hiện bước rút chữ: không còn nghi nguyên nhân khác (Chương V có lớp chữ theo đính chính, agent đã đọc ra keyInfo).
- **Cột "Chưa rõ" trong khi Tổng quan có "đọc từ tệp HSMT": CHƯA giải thích được.** Hai chỗ gọi CÙNG `capacityOf(t)`; số "đọc từ
  tệp HSMT" là `capScan.found` (quét trên máy trình duyệt, `scanCapacities` chạy sau khi tải `hsmt` và vẽ lại danh sách khi xong).
  Suy đoán: danh sách được xem trước khi lượt quét xong. Sau #1284, công suất lấy từ bản phân tích đã gỡ lớp (đứng trước `capScan`
  trong `capacityOf`) nên hai chỗ ra cùng số. Không cần sửa thêm.
- **Việc Khoa / điều phối làm cho IB2600601829 (em KHÔNG làm):**
  1. Mở gói trên web, tab Phân tích: từ khi #1284 lên web (main tự deploy) phải thấy nội dung + công suất. Nếu vẫn 0 mục thì bản
     trong là rỗng thật → sau #1286 web báo lỗi, bấm "Phân tích lại".
  2. Gợi ý cấu hình tự động chưa từng chạy cho gói này: lượt Sync kế (bot đã cập nhật main bằng update-bot, hoặc sandbox) tự gửi
     (`missedAuto` của #1284, gói đăng ≤ 7 ngày, tới ~07/12); muốn ngay thì bấm Gợi ý cấu hình.
- **Câu chờ Khoa:** duyệt #1286 (định nghĩa: "chỉ có tóm tắt cũng là rỗng" — đề xuất giữ, vì agent hay ghi lý do không đọc được vào
  tóm tắt). Merge xong cần update-bot để chép `sync-pure.js` sang `genbid-hsmt\`.
- **Gói khác bị rỗng / bọc lớp:** không đếm được từ ngoài (không key dịch vụ, không đăng nhập); cách đếm ở mục 3.

---

## 1. Soát #1284 theo từng điểm của brief

| Điểm | #1284 | Sau #1286 |
|---|---|---|
| Bản bọc lớp (1–3 lớp) | gỡ ở bot (`unwrapAnalysis`) và web (`analysisOf`) | giữ |
| Bọc lớp mà lớp trong rỗng | bot: đăng như bản có nội dung; web: "Đã phân tích" 0 mục | lỗi + gửi lại |
| Không khoá nào của bản phân tích | lỗi lên `analysisreq` | giữ |
| Đúng dạng, mọi giá trị null / mảng rỗng | ĐĂNG "Đã phân tích" | lỗi "bản phân tích rỗng" |
| Chỉ có `summary` | ĐĂNG | lỗi (lý do kèm 160 ký tự tóm tắt) |
| Thiếu một phần (có ≥ 1 giá trị) | đăng | đăng (không đổi) |
| Thử lại | `missedAuto`: chưa có yêu cầu / lỗi ≥ 3 giờ, ≤ 2 lần / gói / máy, gói máy phát đăng ≤ 7 ngày, chưa đóng, có tệp | thêm: bản rỗng đã đăng ≥ 3 giờ, cùng giới hạn |
| Web tab Phân tích | lỗi `analysisreq` hiện "Agent chưa phân tích được"; bản rỗng hiện như đã phân tích | bản rỗng hiện lý do + Phân tích lại |
| Danh sách | nhãn "Phân tích lỗi" ở cột Công Suất khi `analysisreq.error` | thêm nhãn "Lỗi phân tích" + Retry ở cột tên cho bản rỗng |
| Cột công suất dùng số HSMT | có sẵn (`capScan`, `state.hsmt.capacity`, bidhist) | không đổi |

Giới hạn còn lại (thấp): (a) bản `_lite` của phân tích đầy đủ chỉ giữ ≤ 3 dòng thông số có công suất; bản thật chỉ có thông số
không công suất mà mọi mục khác trống sẽ bị danh sách gọi là rỗng cho tới khi mở gói (bản đầy đủ tải về thì hết). Thực tế bản phân
tích luôn có keyInfo nên khó gặp; phân tích chỉ Chương V (`basis: "specs"`) được loại trừ. (b) Sync gửi lại cần bot / sandbox chạy
mã main mới (`genbid-hsmt\` cập nhật bằng update-bot).

## 2. Đường đi của một bản phân tích (mã)
- Agent ghi `result.json` → `runFinish` (`genbid-sync.js`): `unwrapAnalysis` → lỗi thì `throw` → `catch` đăng `analysisreq`
  `{doneAt, error: "Kết quả không hợp lệ: …"}`, không đụng `analysis/<TBMT>` cũ. Không lỗi → `checkResult`, `setsOf`,
  `withNormHighlights`, đăng `analysis` + `analysisreq` (error rỗng).
- Rỗng được kiểm TRƯỚC `withNormHighlights` (highlights bot tự thêm không làm bản rỗng thành có nội dung).

## 3. Đếm gói bị bọc lớp / rỗng (Khoa chạy trong Supabase SQL editor, chỉ đọc)
```sql
-- Bọc lớp (bản ghi cũ trước #1284)
select id, data->>'analyzedAt' as at from docs
where coll = 'analysis' and data->>'status' = 'done' and jsonb_typeof(data #> '{result,result}') = 'object'
order by 2 desc;
-- Rỗng (gỡ tối đa một lớp; xấp xỉ luật analysisEmpty: không keyInfo có chữ, không số công suất, mọi danh sách rỗng)
with a as (
  select id, data->>'analyzedAt' as at,
    case when jsonb_typeof(data #> '{result,result}') = 'object' then data #> '{result,result}' else data->'result' end as r
  from docs where coll = 'analysis' and data->>'status' = 'done')
select id, at from a
where not jsonb_path_exists(r, '$.keyInfo.* ? (@.type() == "string" && @ != "")')
  and not jsonb_path_exists(r, '$.generatorSets[*].* ? (@.type() == "number" && @ > 0)')
  and coalesce(jsonb_array_length(case when jsonb_typeof(r->'technicalSpecs') = 'array' then r->'technicalSpecs' end), 0)
    + coalesce(jsonb_array_length(case when jsonb_typeof(r->'highlights') = 'array' then r->'highlights' end), 0)
    + coalesce(jsonb_array_length(case when jsonb_typeof(r->'requiredDocuments') = 'array' then r->'requiredDocuments' end), 0)
    + coalesce(jsonb_array_length(case when jsonb_typeof(r->'qualificationRequirements') = 'array' then r->'qualificationRequirements' end), 0) = 0
  and coalesce(r->>'basis', '') <> 'specs'
order by at desc;
```
Câu thứ hai chưa chạy thử (không có quyền đọc), đếm theo độ dài mảng nên là xấp xỉ. Sau khi #1286 lên web, cách không cần SQL:
danh sách gói, lọc Trạng thái "Chưa phân tích", gói có nhãn "Lỗi phân tích" là gói lỗi hoặc rỗng.

## 4. Việc không làm (theo brief / tin đổi phạm vi của điều phối)
- Không tải release / rút chữ tại chỗ (nguyên nhân đã chứng minh bằng log, không còn nghi tệp).
- Không đọc log sandbox (không bật sandbox), không đăng nhập web, không dùng key dịch vụ, không đụng `genbid-hsmt\`,
  không chạy Sync / phân tích thật.
