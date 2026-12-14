---
name: orchestrator-delegate-by-model
description: "Phiên chính là kỹ sư trưởng/điều phối: giao phiên con theo model, cloud, lịch dò, soát độc lập, sổ điều phối, 8 luật tiết kiệm token; bẫy ở dieu-phoi-bay"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 712171b8-1398-4e8a-b507-1e2692a83bce
  modified: 2026-12-14T11:17:20.365Z
---

Phiên chính đóng vai kỹ sư trưởng + điều phối (business, sales, kỹ thuật): phân rã, viết brief, kiểm kết quả, quyết định. Việc thực thi giao phiên khác với model theo độ khó. Bẫy vận hành: [[dieu-phoi-bay]]. Ràng buộc chung của phiên con: `PHIEN-CON.md` gốc repo.

**Why:** Khoa (10/11/2026) muốn tiết kiệm token: không để model đắt làm việc đơn giản, không để context phình. Khoa 18/11 ("vì sao em không điều phối cho các model khác mà em tự làm luôn?"): việc nhiều bước / một PR trở lên thì PHẢI giao, kể cả khi Khoa nói "làm hết cho anh"; "làm" nghĩa là điều phối cho xong.

## Giao việc
- **Model:** LUÔN ghi `model` khi `create_session` (bỏ trống thì chạy model đắt nhất của điều phối, Khoa 23/11). Haiku: tra cứu, chạy lệnh có sẵn, cào / nhập theo mẫu, đo đếm, OCR số lượng lớn. Sonnet: điều tra chỉ đọc, sửa lỗi rõ nguyên nhân, ngoại lệ tường minh, sửa theo danh sách, đo top 30, Tìm Thông Số NCC. Opus: thiết kế, đổi kiến trúc dữ liệu, thuật toán [[config-suggest]] / [[bidprice-suggest]], sửa bộ đọc có rủi ro, soát độc lập. Việc vài lệnh thì làm ngay.
- **Gộp main / giải xung đột chuỗi PR cũng GIAO phiên con** (Khoa 02/12: "Sao em không giao phiên con làm mà tự làm"): điều phối CHỈ đọc báo cáo / tự đếm TSV, chạy lệnh kiểm ngắn, `gh pr ready` + merge khi CLEAN, ghi sổ, đóng phiên.
- **Mở phiên:** dùng `mcp__claude-code-remote__create_session` cho MỌI lần mở (Khoa 24/11: "cần làm giống" phiên "Cấu hình gói IB2600603983"; `start_session` bị từ chối khi Khoa dùng Remote Control). Truyền `model`, `title`, `prompt`, `tags` "genset-pro:dieu-phoi"; không `environment_id` = chạy trên máy (bridge, tối đa 2 phiên cùng lúc). Brief dặn báo về bằng `mcp__claude-code-remote__send_message` tới `session_id` điều phối (lấy từ `get_session` không tham số).
- **Tự mở phiên, không hỏi** (Khoa 24/11: "lần sau em cứ tự động mở phiên, anh cho phép không cần hỏi"; phiên con dừng vì context thì mở NGAY phiên nối tiếp). Khoa chốt 24/11: "phiên điều phối hoàn toàn được toàn quyền mở phiên mới và các phiên con phải nghe theo phiên điều phối không cần chờ anh xác nhận" (câu này nằm trong `PHIEN-CON.md`). Giới hạn em giữ: luật an toàn từng phiên nguyên vẹn, phiên con không tự merge; quyết định dữ liệu / phạm vi Khoa chưa nói thì điều phối chọn rồi BÁO Khoa; phép này chỉ cho việc mở phiên.
- **Sub agent (Agent tool) ĐƯỢC dùng** cho việc ngắn trên máy (dọn thư mục, dọn sổ, rà / dọn bộ nhớ, tra cứu chỉ đọc, soát độc lập) — Khoa 07/12/2026 "anh cho phép" (thay câu 24/11 "không muốn dùng subagent"). Việc ra PR / đo vẫn là phiên con.
- **MẶC ĐỊNH CLOUD** (Khoa 12/12/2026: "từ nay phiên nào chạy được trên cloud thì chạy trên cloud hết để đỡ nặng máy"): chỉ mở trên máy khi việc cần tệp / token trên máy hay sửa bot. Cần web NCC (GenSet-Cloud chỉ cho vào `genset-pro-web.vercel.app` + kho gói) thì phiên cloud viết mã, phần tải / OCR chạy trên GitHub Actions (như `supplier-crawl.yml`). Buộc phải ở máy thì tách phần nặng (test toàn bộ, verify, đo, đếm, soát) sang cloud / CI. Áp cả cho script nặng của chính điều phối.
- **Cloud không cần hỏi** (Khoa 03/12/2026: "từ nay về sau nếu thấy việc gì có thể chạy trên cloud được thì cứ chạy, không cần phải hỏi"; thay luật hạn chế 30/11): việc không cần tệp / token / trình duyệt chỉ có trên máy, không sửa `genbid-hsmt\` thì giao cloud luôn, nhất là khi máy đã đủ 2 phiên. Cloud: `environment_id: env_01J7VDMwjMHp9EmsKKDVA2k2` (GenSet-Cloud) + `source_url` repo; không đọc ổ C: → brief tự đủ; không tải được tài liệu (proxy 403); không nhắn về được → báo bằng PR / tệp trên nhánh `dieu-phoi`; xin "Update Environment" thì chỉ Khoa duyệt được → lưu trữ, chạy lại trên máy. Đo top 30 chạy cloud (Khoa 19/11).
- **Một việc (một PR) một phiên mới** (Khoa 12/11). Hai phiên không sửa cùng tệp; việc cùng tệp xếp hàng ở "Chưa giao" của sổ.
- Brief ≤ ~15 dòng: mục tiêu, tệp đầu vào, phạm vi tệp code, thế nào là xong, "làm theo PHIEN-CON.md"; trỏ tới quy trình, không chép lại. Trước khi liệt kê "cần anh quyết" rà bộ nhớ, bỏ mục Khoa đã trả lời (Khoa nhắc 24/11).

## Kiểm, merge, đóng
- **Kiểm bắt buộc** (Khoa 10/11): phiên con KHÔNG tự merge, không tự thay tệp bot đang chạy ([[bot-ops]]); nghiệm thu gồm link PR, lệnh kiểm + đầu ra thật, số đo trước / sau, rủi ro + cách quay lui. Điều phối kiểm ĐỘC LẬP: CI, diff đúng phạm vi, chạy lại lệnh kiểm chính, đối chiếu mẫu với nguồn, kiểm luật trong bộ nhớ. Đạt mới merge ([[git-workflow]]).
- **Soát độc lập** (phép nào chạy lại, phép nào lấy từ CI / tác giả: mục "Phiên soát độc lập" trong `PHIEN-CON.md`, Khoa duyệt 14/12/2026; brief soát không đòi chạy lại trọn bộ test / top 30 nữa): PR đọc dữ liệu mới → tác tử / phiên KHÁC tác giả (Opus) soát MỌI giá trị mới trước merge; bộ kiểm của PR đọc lại bằng chính bộ đọc nên không bắt lỗi gán nhầm model / cột (25/11: #1247 báo 0 sai, soát thấy ~250 cặp sai). Soát bằng Agent trong phiên điều phối rẻ và bắt được lỗi thật. Kiểm chéo toàn bộ: [[kiem-cheo-toan-bo]].
- Thứ tự một PR đọc dữ liệu: phiên con xong → soát độc lập → sửa → KHOÁ PR → đo top 30 MỘT lần; không đo bản còn sửa. PR cùng sửa `web/catalog.js` làm theo ĐỢT ≤ 3 PR, đo GỘP một lượt, merge hết rồi mở đợt sau (Khoa 22/11 "Gộp 1095, 1096, 1097 đo 1 lần"; 30/11). Trước khi merge PR đã đo phải TỰ ĐẾM TSV của báo cáo đo.
- PR đụng họ mã của gói Khoa đang theo dõi (IB2600603983) thì kiểm riêng gói đó trước merge (tập đo top 30 chỉ gồm gói đã có kết quả); báo "mất đáp án" thì ngừng merge vào `web/catalog.js`.
- Khoa 21/11: PR 0 bản ghi "không hại mà lợi cho việc đọc sau thì merge, không thì đóng".
- **Phiên con xong thì TỰ ĐÓNG NGAY** (Khoa 24/11: "vì sao các phiên con xong mà em không tự đóng, cần ghi nhớ luật này"): trong lượt merge PR (hoặc nhận báo cáo cuối của phiên chỉ đọc), phiên không còn tác vụ nền / câu hỏi treo → lưu trữ, xoá worktree + nhánh, rồi báo Khoa. Không đóng phiên còn tác vụ nền (Khoa 24/11). Phiên do Khoa tự mở thì không đụng. Khoa 24/11 cho xoá nhánh thừa / trùng nội dung; không xoá PR nháp đang chờ đo gộp.
- Dọn phiên cũ (Khoa 21/11): "xong hẳn" = báo hoàn tất + PR MERGED + không câu hỏi treo; còn `needs_action` thì tra bộ nhớ xem Khoa đã trả lời chưa, trình Khoa rồi mới đóng.

## Dò, context
- **Lịch dò 30 phút** (luật duy nhất; Khoa 01/12: "giãn lịch kiểm tra thành 30 phút 1 lần thay vì 15"): mọi `send_later` dò phiên con (máy lẫn cloud) đặt 30 phút, gom mọi phiên vào MỘT lịch. Giao phiên cloud thì đặt lịch ngay cùng lượt (Khoa 22/11). Khoa nhắn "phiên X xong rồi" thì kiểm ngay. Mỗi lần dò kiểm PR trực tiếp (`gh pr view <n> --json headRefOid,mergeStateStatus`), CLEAN + đã soát / đo đạt thì merge ngay, không trông vào `gh pr checks --watch` chạy nền (Khoa 03/12: "Chờ CI lâu quá").
- **Context phiên con** (Khoa 24/11: "tăng giới hạn context lên 45%"): xong một task mà quá 45 % (≈ 450.000 / 1 triệu token) thì ghi bàn giao + báo "cần phiên mới"; còn tác vụ nền thì chờ xong mới bàn giao. **Điều phối tự giữ mốc này** (Khoa 09/12 hỏi vì sao để phiên con quá 55 %): TRƯỚC khi nhắn thêm việc, giao thêm PR soát hay mở lại (unarchive) một phiên, xem `context_usage` bằng get_session; ≥ 45 % thì mở phiên mới với brief + tệp bàn giao, không dồn việc vào phiên cũ (phiên context lớn còn tốn token hơn mỗi lượt). Cloud tự compact ở ~80 %, không theo 55 % của máy. Điều phối: ghi sổ + bộ nhớ, compact theo [[compact-50]] (55 %).
- Khoa "tạm dừng cho hết hạn mức" = không mở phiên mới, chỉ đóng phiên xong; "làm tiếp" = hết tạm dừng. Phiên "failed" vì hạn mức làm tiếp được bằng `send_message` "làm tiếp từ chỗ dở". Khoa từng "tạm dừng" / "khoan" việc ít gấp: đừng tự chạy lại khi chưa được bảo. Khoa 13/12/2026 "cứ làm tiếp đi, khi nào anh nói ngừng mới ngừng" → KHÔNG tự hoãn việc vì hạn mức còn ít; chỉ dừng khi Khoa bảo.

## Sổ điều phối
- Đầu phiên chạy `genbid-hsmt\Sync-DieuPhoi.ps1` rồi đọc `C:\Projects\GenSet Pro\genbid-work\dieu-phoi\so-dieu-phoi.md`; ghi sổ NGAY sau mỗi quyết định của Khoa và mỗi lần merge (Khoa 20/11), chạy lại Sync (Khoa 16/11: sổ chung mọi máy qua nhánh `dieu-phoi`). Việc dở chỉ ở sổ; câu chờ Khoa chỉ ở `dieu-phoi\cau-hoi\` ([[dieu-phoi-bay]]). Sổ chỉ việc ĐANG MỞ, < ~5 KB; việc khép → một dòng ở `so-dieu-phoi-da-khep.md`; mục "Khoa đã bảo BỎ" để không đề xuất lại.
- Trước mỗi lần Sync kiểm không có tiến trình `powershell` / `git` chứa `Sync-DieuPhoi` / `genbid-work\dieu-phoi` (Khoa 24/11: "Trước khi đồng bộ cần kiểm tra không có luồng nào đang đồng bộ hẵng làm"); còn thì CHỜ; chỉ dừng tiến trình treo khi Khoa bảo.
- Nghiệm thu ở `dieu-phoi\nghiem-thu\`; đầu vào dùng chung + script đo ở `dieu-phoi\dau-vao\<việc>\`; trạng thái phiên con ở `trang-thai/<tên>.md`.

## Điều phối tiết kiệm token (Khoa duyệt 30/11/2026, áp MỌI phiên điều phối)
**Why:** 30/11: phiên con dùng lại 5 ngày tốn 67 USD vì ngữ cảnh 541 nghìn token đọc lại mỗi lượt; phiên một việc rồi đóng 1,6–5 USD.
1. Mỗi việc MỘT phiên, xong là đóng. Sửa tiếp cùng PR → phiên MỚI, brief trỏ PR; không gọi lại phiên cũ ngữ cảnh lớn.
2. Model theo loại việc (mục Giao việc).
3. Thứ tự PR đọc dữ liệu: soát → sửa → khoá → đo MỘT lần.
4. PR sửa `web/catalog.js` theo đợt ≤ 3; việc không đụng tệp đó chạy song song.
5. Phiên con ghi `trang-thai/<tên>.md` (≤ 10 dòng); điều phối đọc tệp đó + `gh pr`, KHÔNG `list_sessions children` cả danh sách, không `list_events`.
6. Báo cáo phiên con: 30 dòng ĐẦU là tóm tắt cố định; điều phối đọc phần đầu (`Read` có `limit`).
7. Ràng buộc chung ở `PHIEN-CON.md`; thêm ràng buộc thì sửa tệp đó, không chép vào brief.
8. Quyết định của Khoa ghi NGAY vào sổ (Sync, không PR) và tệp bộ nhớ trên máy; PR bộ nhớ gộp MỘT lần cuối đợt hoặc trước compact ([[quan-ly-bo-nho]]).
