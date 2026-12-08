# Bàn giao: Gợi ý cấu hình ghép, PR 4 (web) — 08/12/2026, phiên con cloud (ngữ cảnh > 45 %)

**Tóm tắt**
- Đã merge: PR 1 #1362, PR 2 #1372, PR 3 #1381 (main 1d4bc562). PR 3b: nháp **#1382**, nhánh `claude/goi-y-8-cau-hinh-pr3b` (N1–N4 soát #1381), chờ soát. Cờ `GENBID_COMPOSED` mặc định TẮT.
- Việc còn: **PR 4 (web)**, điều phối giao 08/12 19:32Z: nhãn `lowCtl` / check tờ hãng, chip cấu hình internet + S6, theo đặc tả `goi-y-8-cau-hinh.md` mục 3(e). PR nháp riêng, không merge.
- Làm từ `origin/main` sau khi PR 3b merge (nếu chưa merge thì làm từ nhánh PR 3b, ghi rõ trong PR).

## Dữ liệu web nhận được (cờ bật, trong `result.configs[]`)
| Trường | Nghĩa | Từ |
|---|---|---|
| `composed: true`, `composedId` | cấu hình ghép do code dựng ở prep | PR 1 |
| `controller.offerNote` + `controller.lowCtl { model, by[], fromMaker? }` | "Có BĐK thấp hơn đủ mọi chức năng truyền thông …" (ghi chú, không là cấu hình). Web đã hiện `offerNote` (`web/index.html` ~4563, `held`), chưa có nhãn riêng. | PR 3 `lowCtlNote` |
| `alternator.sheetBelow { kva, max, label, why, lines, src }` + check `rule: "dau-phat-to-hang"`, `altSheet: true`, `status: "not_met"` | đầu phát NCC chào mà tờ hãng chứng minh dưới mức kVA | PR 3 `altSheetChecks` |
| `controller.askBy { supplierId, model }` + gap "… cần hỏi …" | BĐK ghép do NCC khác của lượt chào (NCC của cấu hình chưa chào) | PR 3b |
| `result.notes`: "Danh sách N cấu hình: X NCC chào trọn bộ, Y cấu hình ghép …, Z cấu hình thiếu …", "Không có model NCC nào đạt …" | ghi chú danh sách | PR 2 / PR 3 |

## Việc của PR 4 (đặc tả 3(e) + điều phối)
1. Chip ở tiêu đề thẻ: "NCC chào trọn bộ" (xanh) hoặc "Cấu hình ghép" (vàng). Luật = `wholeSupplier` của `suppliers/config-bot.mjs`: đủ 3 model, không `fromMaker` / `src.kind: "maker"`, không `composed`.
   - Web không import config-bot: viết hàm trong `web/` và test so với `wholeSupplier` trên cùng dữ liệu (như các bản sao có cờ `dup`).
   - Thẻ thiếu bộ phận: không chip, hoặc chip "thiếu …".
2. S6: cấu hình `genset.src.kind === "internet"`: chip riêng "Tìm trên internet", không phải "NCC chào trọn bộ". Đổi luật `wholeSupplier` cho khớp thì sau cờ; đo lại check cờ bật.
3. Nhãn `lowCtl` (dưới BĐK) và check tờ hãng (dòng "Lệch HSMT: …" / chip "không đạt theo tờ hãng" ở đầu phát), nhãn `askBy` ("NCC X chào, cần hỏi").
4. Dòng "Lệch HSMT: <mục không đạt>" trên mọi thẻ có không đạt; câu "Không có model NCC nào đạt" (từ `result.notes`).
5. Kết quả cũ không có trường mới: hiện y như cũ. Test playwright kiểu `web/test/cfg-ctl-module.spec.mjs`.

## Đọc trước
- `web/CLAUDE.md` (bẫy web); `web/index.html` `cfgResultHtml` (~4761), `cfgOfferHtml` (4546), `CFG_SRC` (4542), phần `part(...)` (4771).
- Đặc tả `nghiem-thu/goi-y-8-cau-hinh.md` 3(e); soát `soat-1381.md` (S6, N2); báo cáo `goi-y-cau-hinh-ghep-pr3.md`.

## Cách đo đã dùng (PR 3 / 3b)
- Script `nghiem-thu/goi-y-cau-hinh-ghep/`: `chk-off.mjs`, `chk-on2.mjs` (cờ bật hai phía), `off-cmp.mjs` (prep 25 lượt), `do-ghep.mjs` (prep cờ bật), `idem.mjs` (mỗi gói một tiến trình).
- configmatch qua proxy `https://genset-pro-web.vercel.app/api/requests?kind=stamps&coll=configmatch`, rồi `kind=docs&coll=configmatch&ids=…`.
- Đặt `GENBID_STD_ENGINE=0 GENBID_STD_CTL=0`; prep cần `NODE_USE_ENV_PROXY=1 GENBID_LOCAL_SUPPLIERS=1`.

## Bẫy
- Lũy đẳng chạy trong CÙNG tiến trình ra khác cả ở main: đo mỗi gói một tiến trình.
- 603983 / 612866: lần chạy lại thứ hai bỏ hết cấu hình (lỗi có sẵn của main, không do PR).
- N1 (PR 3b): bản ghép cho động cơ dòng không ghi đầu phát chưa bảo đảm, vì số ghép (câu 7) và trần hãng giới hạn; chờ điều phối.
- `send_message` từ phiên cloud về điều phối từng bị từ chối: báo qua `trang-thai/goi-y-cau-hinh-ghep.md`.
