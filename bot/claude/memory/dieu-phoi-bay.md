---
name: dieu-phoi-bay
description: "Bẫy vận hành của phiên điều phối (công cụ phiên, đo top 30 trên cloud, merge, sổ) em gặp 19/11–03/12/2026; luật ở orchestrator-delegate-by-model"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-16T12:45:17.170Z
---

Tách từ [[orchestrator-delegate-by-model]] ngày 07/12/2026 (phần em quan sát, không phải lời Khoa trừ chỗ ghi rõ). Bẫy git / merge chuỗi PR: [[git-workflow]].

## Công cụ phiên
- KHÔNG `list_events` kinds assistant / result với limit lớn, KHÔNG `list_sessions children` limit lớn, không `archive_session` hàng loạt trong một lượt: trả hàng chục nghìn token. Xem phiên con bằng `get_session` (`status_bucket`), tệp `trang-thai/`, `gh pr`; cần thì nhắn hỏi.
- `status_bucket` BLOCKED / `need_input` = phiên đang đứng chờ; "failed" + "5-hour / weekly limit" = đứng im, xem giờ hồi ở `status_detail`, nhắn lại MỘT lần sau giờ đó. Lỗi `elevated_session_untrusted_device`: không thử lại, báo Khoa tự đóng.
- Phiên mở bằng `create_session` không thuộc "linked family": không tự báo, phải `send_later` để kiểm. Lượt do tin phiên con khơi lên thì ứng dụng từ chối `start_session` (giới hạn ứng dụng).
- Phiên CLOUD coi tin điều phối là dữ liệu ngang hàng → có thể từ chối việc ra ngoài (push, comment) và đứng BLOCKED: nhờ Khoa gõ thẳng vào phiên đó. Phiên con local thường không gửi được thông báo kết thúc lượt về điều phối (phiên Remote Control).
- Trước khi đóng phiên con: xem nó còn đang chạy nền (status_detail "background runs", task_summary đang sửa tệp) hay Khoa đang nói TRỰC TIẾP với nó (list_events kinds user, limit nhỏ) — 07/12 điều phối đóng nhầm phiên điều tra IB2600601829 lúc Khoa đang giao "làm 2 / làm 3" và phiên GC400 lúc đang rebase. Phiên Khoa đã nói trực tiếp thì KHÔNG đóng, ghi vào sổ — trừ khi Khoa giao lại cho điều phối (08/12 Khoa giao phiên điều tra session_011tAj4Q9CzD2smDQYiFUAJK: điều phối được nhắn / đóng).
- Phiên đã lưu trữ có thể tự hiện lại ở trạng thái chờ: lưu trữ lại. Lưu trữ phiên `session_…` bằng `mcp__claude-code-remote__archive_session`; phiên `local_…` bằng `mcp__ccd_session_mgmt__archive_session` (gọi hai lần, lần hai đúng input hook trả, một mình trong lượt).
- Phiên con hay kết thúc lượt khi tiến trình nền còn chạy (idle mà chưa có kết quả) → nhắn "chờ trong cùng lượt".
- Không tắt được connector từ phiên Remote / điện thoại: Khoa tắt ở menu + của ô nhập.

## Đo top 30 trên cloud
- Phiên đo Sonnet, cloud `env_01J7VDMwjMHp9EmsKKDVA2k2`; chạy `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs` từng commit, đẩy kết quả nén lên nhánh mồ côi `...-ket-qua` (5 trường `top`, `topScore`, `all`, `dropped`, `rowflag`, không đẩy bidhist, brief ghi "không hỏi lại"); điều phối fetch về so ĐA TẬP. Không so với tệp gộp cũ trên máy (bidhist khác ngày).
- Gốc = `git merge-base origin/main pr<n>`; fetch PR vào ref riêng `+pull/<n>/head:pr<n>`. Đo nhiều bản mã dùng MỘT phiên chung bidhist; PR cùng đụng `candidates` dựng CHỒNG (base = nhánh PR trước), đo gộp các đầu một lần, mỗi luật có `ruled` riêng.
- Container cloud 4 lõi / 15 GB RAM; một cây `do-gop.mjs` ~2,7–3,7 GB → tối đa 3 cây một đợt (5 cây thoát mã 137, mất trắng). `<out>.part.jsonl` cho chạy tiếp cùng lệnh (cùng `--bidhist`). Một cây ~55–70 phút; lượt gộp hai lượt song song 2–3 giờ. Khoa 25/11: sự cố công cụ thì dừng lượt, sửa công cụ rồi mới đo lại; hỏi cây nào ĐÃ xong để dùng luôn.
- Từ 09/12 phiên soát cloud tự đo được do-gop ~995 lượt trong ~10–12 phút mỗi bên (trên máy ~100 phút): luôn đo trên cloud; khi nào phiên soát phải đo lại: `PHIEN-CON.md`.
- Nhiều PR dữ liệu chạy song song: PR đổi cách SINH dữ liệu merge sau một PR vừa nạp dữ liệu bằng mã cũ → git không xung đột nhưng dữ liệu mới thiếu luật mới (12/12: #1461 ↔ 4 tờ DSE của #1466). Gộp thử, chạy lại hàm sinh trên dữ liệu vừa nạp.
- Brief đo: in ĐỦ dòng rời / vào `all` ở mọi lượt đổi + cột `ruled` + dòng gốc trong cn/; đối chiếu bản ghi MỚI vào top 30 với dòng nguồn và phân loại theo cơ chế (từng bắt lỗi `comprFig` 123 dòng); ghi báo cáo phần PR đang chờ NGAY khi xong, việc phụ sau.
- Tin "đổi đầu đo" gửi giữa lượt có thể tới trễ: đọc SHA trong tom-tat.md trước khi tin. Số trong thân PR là phiên con tự báo: nói rõ phần nào em tự kiểm.
- So kết quả đo: đếm theo LẦN và theo KHOÁ khác nhau ra số khác nhau; script ghép khoá dòng VỚI điểm ("rời N / vào M" có thể là đổi điểm) → muốn biết có mặt / vắng thì đếm theo khoá không kèm điểm. Đừng gọi thay đổi là "nhẹ" trước khi đo. Luôn đòi giải thích từng nhóm dòng, kể cả dòng VÀO.
- Main đi tiếp lúc đo: `gh pr update-branch <n>` + CI + `git diff --stat origin/main...pr<n>` giống bản đã đo rồi mới merge; ghi rõ bản gộp cuối chưa đo riêng. Sửa nhỏ sau khi đo → phiên chủ chạy lại cục bộ đúng các lượt dính. Một lỗi trong PR chưa giải thích được → `git revert` commit đó, merge phần còn lại.

## Merge, git
- Vòng merge DỪNG khi `mergeStateStatus` khác CLEAN (sau `gh pr ready` có thể tạm UNKNOWN: kiểm lại). PR nháp phải `gh pr ready` trước `gh pr merge`. `--match-head-commit` cần SHA ĐẦY ĐỦ.
- Vừa push / đổi base mà chờ CI bằng `gh pr checks --watch` → trả về ngay khi mới có Supabase Preview, đếm "không pass" = 0, merge khi CI chưa chạy (16/12 #1824). Chờ tới khi thấy đủ kiểm suppliers / web / server (đếm số dòng) và không còn `pending`, rồi mới merge.
- Squash bằng `gh pr merge --squash --subject … --body …` tự viết để dòng Co-Authored-By tên model của phiên con không vào main; `--subject` không chứa dấu nháy kép (PowerShell cắt đối số); `gh pr view --jq` nối chuỗi lỗi → `| ConvertFrom-Json`.
- SHA mới của phiên con có thể chỉ là commit gộp main: `git diff <cũ> <mới>` trước khi tin. Kiểm hàm dung sai / so khớp bằng ô GIẢ (ca âm), không chỉ ô thật.
- PowerShell giữ thư mục làm việc giữa các lệnh: luôn `cd "C:\Projects\GenSet Pro\GenSet-Pro"` trước lệnh git (từng tạo nhầm worktree trong clone sổ). Checkout chính chỉ fetch `main`; nhánh khác `git fetch origin <nhánh>` + `FETCH_HEAD`; đếm / dọn nhánh bằng `git ls-remote --heads` (máy chỉ fetch một phần). Script `.ps1` tự viết chỉ dùng chữ ASCII (PowerShell 5.1).
- Phiên con bị chặn force-push sau rebase sẽ đẩy nhánh mới: so nội dung rồi xoá nhánh thừa.

## Sổ, bot, kiểm tra trước khi báo Khoa
- Mọi "Câu cần Khoa quyết" trong báo cáo phiên con, hay phiên `need_input`, phải trình Khoa trong tin báo kế tiếp; câu kỹ thuật em tự quyết thì cũng phải nói đã quyết gì (12/12 Khoa phải hỏi vì em tự trả lời và xếp 3 câu vào "việc sau" mà không báo; 14/12 lại sót 6 câu "không chặn"). Phiên con báo XONG → đọc mục câu chờ Khoa của chính báo cáo đó và hỏi ngay trong tin ấy, kể cả câu nhỏ; MỘT nơi (14/12): phiên con ghi câu ở `dieu-phoi\cau-hoi\<phiên>.md`; điều phối chạy `node cong-cu/cau-hoi.mjs` trong `genbid-work\dieu-phoi` sau MỖI lần sync và trước MỖI tin báo Khoa, còn "CHƯA HỎI" / "CHƯA XÉT" thì hỏi ngay (hỏi xong đổi `[ ]` → `[h]`, Khoa đáp → `[x]`; đọc xong báo cáo → `--da-doc <tệp>`). Giao brief cho phiên con phải nhắc tệp này.
- Trước khi đề xuất đổi luật Gợi ý, đọc mục "Xếp hạng" của [[config-suggest]]: 14/12 đề xuất trừ điểm máy "chưa rõ" mà quên luật 13/12 (không đạt = bỏ khỏi danh sách), phải rút lại.
- Nhiều PR đã soát đạt cùng lúc: CI một lần trên PR thử bản gộp rồi merge cả loạt (`genbid-work\gop-pr\hang-gop.sh`, 14/12: Khoa hỏi "sao lâu thế"; xếp từng PR mất 16–25 phút mỗi cái).
- Lời Khoa có hai cách hiểu (12/12 "1 tháng cập nhật 1 lần") → nói lại cách hiểu trong MỘT câu trước khi giao phiên; em đã giao sai phạm vi, phải đính chính phiên, sổ, bộ nhớ.
- Test `suppliers/spec-readers.test.mjs` trên máy Khoa chạy > 10 phút: sửa nhỏ thì đẩy luôn cho CI kiểm, đừng chờ test máy rồi mới đẩy.
- Phiên con kết luận "bị chặn" / "không làm được" → xem log và việc khác cùng giờ trước khi báo Khoa (12/12 báo sai "Keypower chặn GitHub Actions": cùng giờ OCR vẫn tải được, chạy lại đọc 5.000 trang). Trước khi xin Khoa tạo môi trường cloud mới: thử GitHub Actions.
- Máy Khoa KHÔNG có Python (script `python` hỏng im); `sed` dùng `#` làm dấu ngăn hỏng khi nội dung có `#1478`. Sửa sổ / bộ nhớ bằng Edit hoặc script node.
- Main đổi sau khi tạo worktree Backup → Backup kéo tệp cũ vào PR (12/12 #1479): `git merge origin/main`, xem `git diff --stat origin/main` chỉ còn tệp của mình rồi mới merge.
- Phiên con nói "đang để trống" / "chưa có" → MỞ CODE / DỮ LIỆU kiểm trước khi trình Khoa; việc "đã thấy, chưa làm" chép từ sổ cũ → grep main xem còn lỗi không rồi mới giao (21/11 từng báo sai Khoa 3 lần).
- `Sync-DieuPhoi.ps1` "bỏ lượt" lặp lại = lượt cũ treo giữ mutex `Global\GenBidDieuPhoi` (lượt tác vụ `-Quiet` treo 15–30 phút, không có git con): Khoa 08/12 CHO điều phối tự `Stop-Process` lượt `-Quiet` treo; kiểm không có `.git/*.lock` / merge dở.
- Phiên con cloud thường KHÔNG nhắn được về phiên điều phối (cần Khoa duyệt thẻ thiết bị tin cậy): đọc kết quả qua `trang-thai/<việc>.md` + `nghiem-thu/` trên nhánh dieu-phoi mỗi lần dò; không bắt Khoa duyệt thẻ (Khoa 09/12 "bỏ qua" việc cấp quyền báo về). Phiên chạy trên máy (bridge, bỏ environment_id) thì nhắn về được.
- Git trên máy có lúc rất chậm (fetch > 150 s, Sync treo): đọc trạng thái bằng `gh api repos/khoanguyenminh6868/GenSet-Pro/contents/trang-thai/<x>.md?ref=dieu-phoi --jq .content | base64 -d`, không `git pull`. `gh pr merge` không báo lỗi qua `| tail` → luôn kiểm `gh pr view N --json state` = MERGED.
- Phần sửa nhỏ sau soát (vài chục dòng, có test, CI xanh, cờ tắt = main): điều phối tự đọc diff rồi merge, khỏi mở phiên soát mới (tiết kiệm token, Khoa 09/12 không phản đối).
- `Sync-DieuPhoi.ps1` báo "CÒN DẤU XUNG ĐỘT" khi báo cáo TRÍCH một khối xung đột git (dòng bắt đầu `<<<<<<<`): không phải xung đột thật, thụt dòng khối trích rồi chạy lại (07/12 soat-1329.md). Brief soát nên dặn trích khối xung đột có thụt dòng.
- `Backup -Check` / Stop hook báo khác tệp mà phiên này không sửa: phiên khác đang sửa; Backup sẽ đẩy luôn phần của họ (ghi trong PR); phiên bot khác sửa dở `genbid-hsmt\` thì KHÔNG Backup hộ, báo Khoa.
- Hook báo lệch bot: kiểm CHIỀU trước (`git hash-object` tệp máy ↔ main ↔ commit cũ). Máy CŨ hơn main → `Update-GenBidBot.ps1`, KHÔNG Backup (sẽ lùi main); đang có lượt chạy mã bot thì chờ hết lượt.
- Windows không cập nhật mtime của tệp đang mở: xem tiến trình còn chạy bằng độ dài tệp, không bằng mtime (13/12 báo Codex xong sai).
- Bot Windows tắt mà không rõ ai tắt: thường là Khoa, KHÔNG tự bật.
- `C:\Projects\GenSet Pro\CLAUDE.md` (ngoài repo) là bản chép do Install / Update-GenBidBot tạo; lệch tới lần update-bot kế (Khoa 30/11 bảo bỏ qua việc chép tay).
- 16/12/2026: Khoa điều khiển qua Remote Control thì `start_session` KHÔNG mở được phiên máy (cwd khác) → dùng Agent nền (opus) ở phiên điều phối. Phiên cloud bị 403 trang hãng (tidepower.uk, fptindustrial.com, starlightgenset.com) → máy Windows tải PDF, điều phối tự xem ảnh trang để gỡ điều kiện soát.
- Brief phiên con KHÔNG ghi dòng `Co-Authored-By` (PHIEN-CON.md: commit / PR không ghi tên model, không Co-Authored-By; chỉ dòng "🤖 Generated with" cuối PR body). 16/12/2026 điều phối ghi nhầm vào brief, agent làm theo brief.
- Thư mục `wt-*` Windows hay từ chối xoá: `cd` về checkout chính trước, `git worktree prune` là đủ.
- **Kiểm web đã đăng nhập (12/12/2026):** Claude in Chrome, Edge máy kayenxps = deviceId `1db5f880-90d1-4135-8fcb-d2ae98ddd085` (1272 px, ĐÃ đăng nhập); máy KhoaMiniPC = `bcf1ad30-3025-466f-a19e-ce74d27626d9` (chưa đăng nhập). Tên "Browser 1 / 2" đổi theo lượt, kayenxps ngắt thì lệnh tự nhảy sang máy này: `list_connected_browsers` trước mỗi đợt. Sửa giao diện xong phải lăn chuột và mở gói rồi quay về trên bản thật, vì test xanh vẫn lọt lỗi không cuộn được (#1505). Vừa merge dữ liệu thì tab Tổ máy báo "đang được đăng lại": chờ Supplier publish, không phải lỗi.
