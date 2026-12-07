---
name: quan-ly-bo-nho
description: "Cách quản lý bộ nhớ cho hiệu quả (Khoa 07/12/2026): cái gì vào bộ nhớ / sổ / nghiem-thu / CLAUDE.md, sửa thay vì cộng dồn, giới hạn cỡ, cách sync"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 06095eca-d5c4-4f42-83aa-ebb5625cbc0d
  modified: 2026-12-07T12:35:23.291Z
---

Khoa 07/12/2026 (sau khi rà thấy bộ nhớ 217 KB, nhiều luật ghi 3–4 bản, sổ điều phối 317 KB): "ghi luôn vào bộ nhớ cách quản lý bộ nhớ làm sao cho hiệu quả".

**Why:** bộ nhớ nạp vào mọi phiên; trùng / cũ / mâu thuẫn làm tốn token và làm phiên sau áp nhầm luật đã bị thay. Dòng dài gộp nhiều quyết định thì Backup gộp theo tệp dễ XUNG ĐỘT và đè mất phần của nhau.

**How to apply:**
1. **Đúng chỗ.** Bộ nhớ CHỈ giữ: quyết định / luật của Khoa (kèm lý do), sở thích làm việc, con trỏ tới tài nguyên. KHÔNG ghi: trạng thái việc, id phiên, PR đang mở, lịch dò → sổ điều phối (`genbid-work\dieu-phoi\so-dieu-phoi.md`, mục TRẠNG THÁI HIỆN TẠI); số đo, chi tiết PR, danh sách ca → `nghiem-thu\`; bẫy code / công cụ → `CLAUDE.md` của thư mục (`web/`, `suppliers/`, repo) hoặc `PHIEN-CON.md` (luật cho phiên con); thứ repo / git đã ghi → không ghi lại.
2. **Sửa, không cộng dồn.** Quyết định mới thay quyết định cũ → SỬA / XOÁ dòng cũ ngay, không để "(CŨ, đã thay)". Câu "chờ Khoa" → khi Khoa trả lời thì thay bằng câu chốt, xoá câu chờ. Trước khi thêm, grep xem luật đã có ở tệp nào; có rồi thì sửa chỗ đó.
3. **Một luật một nơi.** Luật dùng chung (cloud, lịch dò, compact, soát / đo top 30, merge, ngôn ngữ) chỉ ghi ở MỘT tệp; tệp khác trỏ `[[tên-tệp]]`, không chép lại.
4. **Ngắn.** Mỗi mục: ngày tuyệt đối + nguyên văn ngắn của Khoa + luật + **Why** / **How to apply** khi cần, ≤ ~400 ký tự / dòng, một quyết định một dòng (không gộp nhiều quyết định vào một dòng). Con số chỉ giữ khi nó là lý do của quyết định, ≤ nửa dòng.
5. **Cỡ.** Mỗi tệp ≤ ~15 KB; lớn hơn thì tách theo chủ đề (vd. luật chung / ngoại lệ từng ca), hoặc chuyển ngoại lệ từng ca ra `nghiem-thu\` / chú thích trong mã. Sắp theo chủ đề, không theo ngày lộn xộn. MEMORY.md: mỗi tệp đúng một dòng mô tả ngắn (≤ ~150 ký tự), không chứa luật.
6. **Đồng bộ.** Sửa bộ nhớ xong → trong worktree mới từ `origin/main` chạy `bot\Backup-GenBidBot.ps1`, commit `bot/`, PR, squash (gộp nhiều sửa vào PR bộ nhớ cuối đợt được). Khi có PR khác đang sửa cùng tệp bộ nhớ thì chờ nó merge rồi mới sửa nhiều. Báo XUNG ĐỘT → gộp tay giữ phần cả hai (xem CLAUDE.md dự án).
7. **Rà định kỳ.** Mỗi đợt lớn (hoặc khi tổng > ~120 KB / một tệp > 15 KB) cho sub agent rà chỉ đọc: trùng, cũ, mâu thuẫn, sai chỗ, dòng dài → điều phối trình Khoa rồi dọn. Sổ điều phối giữ < ~5 KB theo luật ở đầu sổ.
