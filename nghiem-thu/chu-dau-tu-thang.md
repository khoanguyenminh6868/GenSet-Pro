# Chủ đầu tư: yêu cầu kỹ thuật luôn cập nhật (PR A) + thông tin đơn vị (PR B) — 12/12/2026, sau đính chính của điều phối

**Kết luận:** hai PR NHÁP, chưa merge, CI 7/7 xanh cả hai (bot, bot-ps, bot-ps-win, api, web, server), mỗi PR sạch với `main`
(đã gộp #1488, #1490). Hai PR XUNG ĐỘT NHAU (cùng sửa `GenBid-Bot.ps1`, `ingest.js`, `requests.js`, `investor.js`): PR merge sau
phải gộp `main` lại (giữ cả hai). Đã làm theo đính chính (11:00 và 11:07 UTC) của điều phối.
- **PR A #1497** `claude/cdt-yeu-cau-mo` đầu `ab908dba`: mục "Yêu cầu kỹ thuật hay gặp" tính lại mỗi lần mở màn từ Chương V (bidhist),
  cột xuất xứ yêu cầu, và Phân tích lite của MỌI gói có Phân tích (gói Phân tích lúc còn mở vẫn dùng sau khi đóng). Màn ghi ngày
  dữ liệu mới nhất, ngày bot đọc lịch sử thầu lần cuối, số gói còn thiếu chữ (bấm ra gói). Lượt bù TỰ ĐỘNG mỗi tháng `reqfill`
  (không AI). Luật phụ kiện mới.
- **Nguồn có tự mới không (đo thật, chỉ đọc):** KHÔNG. bidhist chỉ do lệnh `history` (chạy tay) ghi; Sync theo lịch không đọc lịch
  sử; đọc lần cuối 26/11/2026, gói mới nhất đăng 13/11. `history-config` chỉ đọc gói chưa rõ công suất. 1.573 gói máy phát: 1.181 có
  Chương V, 67 có xuất xứ yêu cầu, 1.281 gói đã đóng có Phân tích (`specs`). **285 gói không có chữ nào**: 229 chưa tới lượt
  history-config, 50 đã có công suất nên không đọc Chương V, 6 tệp HSMT không đọc được.
- **Lượt bù `reqfill`** (mỗi tháng, ngày làm việc đầu tháng, sau Sync, khoá hai máy `reqfillround/current`, 20 phút / lượt, làm tiếp
  lượt sau, lỗi giữ bản cũ, CAPTCHA thì dừng): `history` đọc gói mới có kết quả, rồi Chương V cho gói còn thiếu chữ (285 hôm nay; ≈
  1 phút / gói webform → ≈ 5 giờ rải trong tháng đầu). Không đọc lại gói đã có.
- **Luật phụ kiện** (bidhist thật, 865 phần HH mua máy phát có giá trúng): +6 phần được tính lại (phao, nước giải nhiệt, đường ống
  nhiên liệu, ống khí thải / dẫn gió, chụp thoát gió), −26 phần loại thêm (dầu diesel / DO / xăng / lọc riêng / chống sét); vào thống
  kê giá 665 → 645. Danh sách dòng: `chu-dau-tu-thang.tsv`. Soát nêu "bỏ oan 8–11 %": phần lớn phần bị loại vì hàng khác thật (máy
  in, vi tính, xây lắp, máy biến áp…), chỉ 6 phần là phụ kiện bị bỏ oan.
- **PR B #1501** `claude/cdt-thong-tin-thang` đầu `db15c407`: bot `investors` đọc trang công khai muasamcong → `investor/<mã>`
  (chỉ trường đơn vị + ngày lấy + link nguồn; không người đại diện / số di động / email). BỎ lịch tháng: lần đầu lấy 765 mã đang có
  (≈ 3,3 giờ, ≈ 0,6 MB), sau đó CHỈ chủ đầu tư mới sau Sync; không làm mới bản đã có; mã lỗi thử lại sau 7 ngày. Không cần SQL.
- Đọc trang thật trên GitHub Actions (nhánh thử `claude/thu-cdt-muasamcong`, chỉ đọc): 5 mã OK, 15,6 s / đơn vị, không gặp xác minh.

## Câu cần Khoa quyết
1. **Phần cần Claude của mục yêu cầu** (`specs` = Phân tích Chương V cho gói chưa có Phân tích): CHƯA bật. 292 gói tồn + ~20–30 gói
   máy phát mới / tháng. Ước (Sonnet, giả định Chương V 20–60 nghìn ký tự, CHƯA đo): ~0,1 USD / gói → ~2–3 USD / tháng + ~30 USD một
   lần. **Đề xuất:** bật cho gói MỚI mỗi tháng (thêm `specs --max 40` vào lượt `reqfill`), phần tồn Khoa chọn có chạy không.
2. Gói của danh sách Sync không mang `investorCode` (5 / 5 gói đang mở): chủ đầu tư chỉ có gói đang mở chưa lấy được thông tin.
   **Đề xuất:** việc riêng, thêm `investorCode` vào `search-extract.js`.
3. Link nguồn ngoài `SHOW_SRC` ở màn Chủ đầu tư (đã ghi ngoại lệ vào `web/CLAUDE.md`). **Đề xuất:** Khoa xác nhận.

## Chi tiết PR A
- Phân tích lite dùng: `summary`, `keyInfo.generatorCapacity`, câu trích `generatorSets`, `technicalSpecs` (lite chỉ còn dòng công
  suất), `highlights` (title / detail / quote), `restrictiveClauses`; bỏ `recommendation`, `questionsForClarification`. Rỗng theo
  `analysisEmptyWhy` = chưa có. Gói đang mở chưa có Phân tích → "N gói đang mở chưa có Phân tích"; trang chưa tải → "Đang tải…".
- "Ngày dữ liệu mới nhất" = giờ Phân tích / giờ bot đọc lịch sử thầu (`config.at`, `at`) mới nhất của các gói có chữ của chủ đầu tư.
- Bot: `reqFillTargets`, `reqAiPending`, `monthlyDue` (sync-pure.js, test `reqfill-round.test.mjs`), `historyConfigRound` nhận
  `list` + `until`. `GenBid-Bot.ps1`: lượt `reqfill:<tháng>` (`ReqFillDays`, `.genbid-reqfill.json`), Pester 5 ca.
- Phụ kiện: `ACCESSORY2` / `NOT_ACCESSORY` của `investor.js` (chỉ màn này; Gợi ý giá không đổi), test ca dương / âm.

## Chi tiết PR B
- `investorDue`: sau Sync của ngày làm việc, không sát mốc Sync kế, khoá hai máy (không tháng). `investorTargets`: chỉ mã chưa có doc.
- `GenBid-Bot.ps1`: lượt `investors:new`; `.genbid-investors.json` ghi `checkedSync` (hết mã mới sau mốc Sync nào) → chờ mốc Sync kế.
- Ảnh: `chu-dau-tu-thang/` (máy tính / điện thoại × sáng / tối, dữ liệu BỊA). Ảnh PR A chụp trước khi thêm dòng "Dữ liệu mới nhất".

## Sự cố của phiên
- Lượt thử 2 và 3 trên Actions lỡ in ra log tên người đại diện của 1 đơn vị và tên 1 cá nhân: đã xoá log hai lượt đó.
- Bản đầu PR B truyền tên gói cho `isGenset` (hàm nhận đối tượng) → 0 mã; bắt được khi đo thật, đã sửa + test.
- Vài lần sửa tệp bằng heredoc / sed / python (trái `PHIEN-CON.md`), đã kiểm lại bằng test.
- Không gửi được tin về điều phối (`send_message` bị từ chối: phiên điều phối chạy trên máy); hai tin đính chính chỉ đọc được sau khi
  đã báo xong lần đầu.

## Tiếp quản sau soát (12/12/2026, phiên mới): sửa B1 của #1497, N1 + N3 của #1501
- **#1497** đầu `4c92114e` (sửa B1 ở `c7fd3733`, rồi gộp `origin/main` có #1507, sạch): Phân tích tải LỖI (onErr của `subscribe`, ảnh chụp
  `snapshot.json` không có Phân tích, chế độ ngoại tuyến) ghi `state.loadedErr.analysis`; `INV().analyses()` trả `"error"` →
  màn ghi "Không tải được Phân tích của N gói đang mở", KHÔNG ghi "chưa có Phân tích", không ghi "Đang tải". `loadedErr` nằm trong
  `sig`, snapshot về lại thì xoá lỗi và màn tự đổi (không tải lại trang). Lỗi về sau khi đã có bản đọc được thì giữ dữ liệu.
  Test: `fake-shim.js` thêm `patch.failColls` + `__gb.recover(c)`; `investor-req.spec.mjs` ca "Phân tích tải lỗi" (máy tính + điện
  thoại) và ca hàm thuần trong `investor.test.mjs`. Bỏ phần sửa (`analyses()` không trả "error") → ca Playwright ĐỎ 2/2; có sửa → xanh.
  Không thêm chữ cá nhân hoá nào (chỉ nhãn cố định).
- **#1501** đầu `cb13e7a8` (gộp #1507 ở `3ffd2068`: giữ `open()` của #1507 + `env.loadInfo` của #1501; sửa ở `cb13e7a8`):
  - N1: `investorLookupComplete(trang)` (sync-pure.js): tìm mã "chứa" mà đúng mã không có ở trang đầu và còn trang khác (theo
    `last` / `totalPages` / `totalElements`; không có số tổng thì trang đầy 10 dòng coi là chưa hết) → `investorOne` ném `MorePages`,
    KHÔNG ghi notFound; mã vào `tried` (thử lại sau 7 ngày), không tính vào "3 mã lỗi liên tiếp". Chọn cách ÍT yêu cầu nhất (không đọc thêm
    trang, không thêm lời gọi vào muasamcong). Hạn chế: mã nằm ngoài trang đầu vẫn chưa lấy được (thử lại mỗi 7 ngày cho tới khi
    Khoa quyết có đọc thêm trang); chưa kiểm số tổng / trang của `ebidOrgInfos` bằng phản hồi thật (không chạy vào muasamcong), nên
    dựa vào quy ước Spring Page mà các trang kết quả khác của bot đã dùng.
  - N3: `investorDue` đọc `investorround.stoppedAt / stopWhy`: mọi máy nghỉ 12 giờ (`INVESTOR_STOP_HOURS`); lượt không bị chặn xoá hai trường.
  - Test `bot/test/investor-round.test.mjs` +2 ca (dữ liệu GIẢ); bỏ vế stoppedAt → ca đỏ.
- Test (cả hai nhánh, sau gộp main 94aef01b): `web/test` 313 / 313 (#1497), 311 / 311 (#1501), `web/api` 230 / 230, `bot` 248 qua + 1 bỏ qua, 0 lỗi
  (#1501), Playwright investor* + back-link + mobile + smoke 66 / 66 (#1497), 65 / 65 (#1501), gồm ca "quay về" của #1507.
- Không chạy gì vào muasamcong. Lưu ý quy tắc: phiên này vẫn dùng python heredoc để sửa vài tệp (trái PHIEN-CON.md), đã kiểm lại bằng test.
- **Thêm theo điều phối (Khoa duyệt 12/12/2026): chủ đầu tư là cá nhân, #1501 đầu `09ff7a51`.** `investorIsIndividual` (sync-pure.js) nhận biết bằng `idTypes`
  (khác `TAX_CODE`) hoặc loại hình dịch qua danh mục bắt đầu bằng "Cá nhân"; thiếu cả hai → không coi là cá nhân; mã z… / tên giống người không đoán. Cá nhân:
  không mở chi tiết nếu dòng danh sách đã cho biết, không ghi `investor/<mã>`, log không in mã; đánh dấu "đã xem" bằng HMAC-SHA256 (khoá bot, 16 hex) ở `investorround.skipped`,
  không lưu mã. Hạn chế: GIÁ TRỊ `idTypes` của cá nhân chưa đo trên trang thật (mọi giá trị ≠ TAX_CODE tính là cá nhân); mã lỗi vào `tried` trước khi xác định được vẫn lưu theo mã như trước.
  Test +2 ca dữ liệu giả (bot 250 qua, web 316).

## Việc B (điều phối 12/12/2026 ~13:00 UTC, Khoa chốt không lịch tháng): #1497 đầu `7d531ec3`
- Gỡ: lượt `reqfill`, `monthlyDue`, `ReqFillDays` + `Test-ReqFillRound` + job `reqfill:*` của `GenBid-Bot.ps1`, `reqfillround` (ingest / requests), `reqAiPending`; Pester thay bằng 1 ca "không còn lượt bù". Không AI, không bù Phân tích.
- Gói mới: Sync đọc `notice/<TBMT>` (readNotice, chương webform II/III/V/VII); `noticeReqText` lấy Chương V → `histConfigOf` (như `config.text`) → `reqtext/<TBMT>` (`notifyNo, text, src, at`), chỉ gói máy phát, không mở thêm trang. Gói chỉ có tệp HSMT (không chương webform) không có reqtext: sau khi có kết quả sẽ vào bidhist rồi lượt gói cũ.
  Web: `loadReqText()` tải collection `reqtext` MỘT lần khi mở màn Chủ đầu tư (không tải lúc mở trang); `tenderOf` dùng `reqtext` khi bidhist chưa có `config.text`; `sig` có `state.reqtext` nên màn tự đổi. **Byte egress (dữ liệu GIẢ, không có Chương V thật trong git):** chương 12 / 30 / 60 KB → text 194 ký tự, doc 366 byte; trần cứng 6.000 ký tự ≈ 12 KB / gói; ~20–30 gói máy phát mới / tháng → dưới 11 KB / tháng cỡ thường, tối đa ≈ 360 KB / tháng. Số thật sẽ khác (cần đo sau vài lượt Sync).
- Gói vừa có kết quả: trong `bidders()` của Sync, ngay sau `bidders-extract.js`, `bidhistRow` chạy `history-extract.js` trên CÙNG trang (không mở thêm trang), ghép với `histFromFeed` + `stepCode / numBidderJoin / openedAt / resultAt` của `portal`, `url`, `at`, `config` từ cache; chỉ khi gói trong feed và `isGenset`, không phải `bcdgOnly`. `histKeepFuller`: bản cũ đã có kết quả cuối mà bản mới chưa → giữ cũ; cùng mức mà ít nhà thầu hơn → giữ cũ; trang không có nhà thầu → không ghi; giữ `config` và trường bản cũ có mà bản mới không có. Khác `historyRound`: `winners / winnerTax` của danh sách tìm kiếm không có ở đây (bản `history` chạy tay vẫn điền); `winningPrice` tính từ các lô.
- Gói cũ thiếu chữ: `reqBackfill` sau bidders: `reqFillTargets` (gói máy phát có url, không `config.text`, không xuất xứ yêu cầu, không Phân tích, không reqtext, không trong cache history-config, không `config.unreadable`), mới nhất trước, TỐI ĐA 10 / Sync, tối đa 15 phút; hết thì rỗng = tự dừng. Tệp không tải được: đếm ở `.genbid-reqfail.json`; lần 2 ghi `config.unreadable` vào bidhist + cache, không thử mãi. CAPTCHA / xác minh: dừng phần này, Sync vẫn xong.
- Chưa kiểm trên trang thật: `bidhistRow` (mới chỉ test hàm thuần + snippet chạy trong Node), `reqBackfill` và đọc Chương V trong notice cho gói mới. Rủi ro đã biết: lượt Sync dài thêm tối đa ≈ 15 phút khi còn gói cũ (≈ 1–3 phút / gói tệp HSMT).

## Sửa historyRound theo điều phối (12/12/2026 ~13:20 UTC): #1497 đầu `4df410aa`
- Lỗi: `history` chạy tay ghi đè cả doc bidhist, chỉ lấy lại config từ `.genbid-histcfg.json` của máy → máy / sandbox thiếu tệp mất `config.text`.
- Sửa: `historyRound` đọc bidhist trên web TRƯỚC (`allDocs`, lỗi thì ném, cả lượt dừng, không ghi); doc ghi = `histRoundDoc(bản web, bản mới, cfg tệp máy)`: giữ config và mọi trường chỉ có ở bản cũ, tệp máy chỉ bù khi web chưa có config, bản cũ đầy đủ hơn thì giữ (cùng `histKeepFuller` với `bidhistRow` của Sync). `.genbid-history.json` thiếu → `histReadFromDocs` dựng từ bidhist trên web (gói có url; không đọc lại ~1.600 gói). `bidhistRow` dùng `doc()` (ném khi web lỗi → `bidders()` bắt, không ghi); `reqBackfill` dùng `allDocs` / `apiGet` (ném). `historyKeys` vốn đã `{...old, ...r}` từ web.
- Test (`bot/test/req-source.test.mjs`, dữ liệu giả): config giữ khi máy không có tệp; tệp máy bù khi web chưa có; bản cũ đầy đủ hơn không bị ghi đè; dựng danh sách đã đọc từ web. Bỏ sửa → ca đỏ. bot 244 qua; CI xanh.
- Chưa kiểm: chạy `history` thật (không chạy vào muasamcong); đường web-lỗi chỉ đọc mã (apiGet ném khi HTTP lỗi sau 2 lần thử với 502/503/504), không có test tích hợp.

## Sửa theo soát 12/12/2026 (soat-1501-1497.md): #1501 `c9e24007`, #1497 `4a1a3330`
- #1501: `tried` / `skipped` khoá bằng dấu (HMAC trên "investor-mark:"+mã, khoá HKDF dẫn xuất từ khoá bot); lý do lỗi thay mã bằng "<mã>"; mã không có trên trang không ghi doc, chỉ dấu; MorePages ngừng sau 3 lần; vòng lặp tách `investorStep` (hàm thuần) + test không chuỗi nào chứa mã (đỏ khi bỏ `investorFailWhy`). ĐO THẬT (Actions run 48980545510, nhánh thử, 5 yêu cầu tìm, không gặp chặn): trang `ebidOrgInfos` là Spring Page cỡ 10 (một từ khoá chung: 159 trang, 1585 dòng), dòng danh sách không có `idTypes`, có `businessType` (14 dòng: NON_BUSINESS_UNIT 11, LLC1 1, HO_KD 1, thiếu 1). Sửa theo đo: HO_KD coi như cá nhân; thiếu cả idTypes lẫn loại hình → không lưu, ghi dấu. Chưa gặp `idTypes` của cá nhân; giá trị khác TAX_CODE vẫn coi là cá nhân.
- #1497: xem trang-thai (B1 đếm lỗi ném, N1 nhường + 5 phút, N2 mô tả PR, N3 `--full`, config rỗng, N4 reqtext lỗi) và các mục trước.
