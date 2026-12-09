# Bàn giao phiên con goi-y-pr3d — 2026-12-09 ~08:20Z

## Trạng thái
- PR nháp **#1430** (`claude/goi-y-pr3d`, đầu **de261491** = 01ee4872 + gộp origin/main d7037514). Thay #1409 (3c) theo điều phối.
  Đã subscribe PR. CI lần trước (d99831bc) xanh; lần mới đang chạy.
- Brief gốc (điều phối, 09/12): Khoa "chỉ cần bất cứ đầu phát nào đáp ứng yêu cầu hsmt thì ghép vào" → đầu phát ứng viên vào đầu vào
  agent ở prep; agent chọn + chấm; nhãn "đầu phát ghép, NCC chưa ghi trên dòng chào", gap hỏi NCC, không "NCC trọn bộ"; cờ tắt = main
  từng byte; đo 24 lượt; báo cáo `nghiem-thu/goi-y-pr3d.md` + `.tsv`, trạng thái `trang-thai/goi-y-pr3d.md`.
- Điều phối (tin 04:00Z): 3d sửa luôn L1 của soát #1409 → ĐÃ bỏ hẳn đường điền-sau-check của 3c (test ca L1 đỏ trên 3c).
- Điều phối (tin 06:00Z, soát #1430 = `nghiem-thu/soat-1430.md`): Q1 đo agent trên máy SAU merge (cờ tắt); Q2 giữ như PR.
  Việc: (1) L1 số kVA suy giảm → ĐÃ sửa (01ee4872): `sheet.kva` = số in trên tờ, `derated` / `derate` riêng, câu "810 kVA ở cột …, 785,7
  kVA sau suy giảm theo hiện trường HSMT (hệ số 0.97 của hãng)"; (2) dành ≥ 1 chỗ cho ứng viên tờ hãng → ĐÃ sửa + test;
  (3) gộp main, đo lại cờ tắt = main byte, push, cập nhật trang-thai → gộp + push XONG; **ĐO LẠI CHƯA XONG** (đang chạy nền lúc bàn giao).

## Việc dở
1. Đo lại cờ tắt trên de261491 ↔ origin/main d7037514: prep 25 lượt (so mọi tệp) + check + rankConfigs 24 lượt (`result`/`problems`/`hints`).
   Script ở scratchpad phiên (`d/all.sh`, `runprep.mjs`, `chk.mjs`, `cmpprep.mjs`; container từng bị khởi động lại, có thể mất →
   dựng lại: prep qua `B.prep(key, dir, req, null, multi, { doc, allDocs })` với `GENBID_LOCAL_SUPPLIERS=1 GENBID_STD_ENGINE=0
   GENBID_STD_CTL=0`, đọc web qua proxy `NODE_USE_ENV_PROXY=1` không header; check với hsmt.txt / meta.json của prep main).
2. Đếm lại ứng viên cờ bật (sau chỗ dành tờ hãng) cho báo cáo; cập nhật `goi-y-pr3d.md` (tóm tắt ≤ 30 dòng) + `trang-thai/goi-y-pr3d.md`.
3. Chạy `node --test suppliers/*.test.mjs` trên de261491 (lần trước d99831bc: 2.526, 0 lỗi, 2 bỏ qua).
4. Không nhắn được phiên điều phối (session_011tAj4PjqoKhorAt48WnvbA: từ chối tin từ cloud) → chỉ ghi tệp trạng thái.

## Số đã đo (trên d99831bc, trước hai sửa soát #1430)
- Cờ tắt = main: prep 25/25 lượt, 540/540 tệp; check 24/24. Cờ bật không alt-fill: check 24/24 = main, `result` = 3c 24/24.
- Cờ bật: 18/25 lượt có dòng không ghi đầu phát, 13 có ứng viên, 5 không (1 pha ×2, không đọc Hz ×3). 17 cấu hình 3c: 11 nhận ứng viên.
- Mô phỏng agent đặt Đ1: 5/5 giữ nhãn. Agent chấm đạt: CHƯA ĐO (Q1: đo trên máy sau merge).

## Quyết định / bẫy đã nhận
- 3c (#1409) không vào main; đừng thêm lại "code điền bộ phận sau check rồi chấm lại" (đã ghi `suppliers/CLAUDE.md`).
- Trường mới `alternator.altFill` { kind, supplierId, n, line?, sheet{…, kva, derated?, derate?} }; web `cfgKind` + nhãn là PR sau.
- `composeConfigs` không lọc hãng / xuất xứ đầu phát NCC chào (ngoài phạm vi). Soát #1430 N1–N3 (không chặn) chưa làm.
- PR body / commit: không tên model AI, không Co-Authored-By, không link phiên; kết thúc dòng 🤖.
