# Ổn áp / ổn tần: sửa theo C1–C4 (phiên con viết mã, 15/12/2026) — XONG, 2 PR nháp, không merge

**Kết luận.** C1–C3 ở PR A #1770, C4 ở PR B #1771 (chồng A). Mọi dòng top 30 đổi đều giải thích được bằng luật mới (script tự viết, khớp 100 %). CI xanh trên cả hai đầu nhánh. Số đo trên main 5cdae0dc; main đã nhận thêm ≥ 10 PR sau đó (có #1696 Perkins 87 tờ, #1744): PR vẫn gộp sạch, nhưng top 30 nên đo lại trước khi merge.

**PR và SHA**
- A #1770 `feat/on-ap-on-tan` đầu nhánh **d7e44c3b** (commit gộp main 5cdae0dc; cây trùng 62028c37 đã đo). CI xanh: suppliers / web / server / spec-diff / khong-cat-chu (run 49511424971, 49511424936, 49511424997, 49511424846).
- B #1771 `feat/on-ap-on-tan-doc` đầu nhánh **6b702753** (mã = 5996a337 đã đo; sau đó chỉ sửa 2 test). CI xanh (run 49530178684, 49530178496, 49530178598, 49530178428).

**Đã làm**
- C1 ổn áp (`spec-wants.mjs` `vregStateOf`; `config-bot.mjs` `specRowCells`):
  - ô ổn áp của CHÍNH dòng thắng, kể cả ô `rowOnly` (C8);
  - dòng không ghi → tờ hãng đầu phát, đọc theo TỪNG cột AVR. Trước đây chỉ đọc ô đầu của dòng Stamford "± 0.5 % | ± 1.0 %";
  - tờ nhiều AVR mà HSMT chặt hơn số lỏng nhất, hoặc dòng ghi chặt hơn mọi AVR → 0 điểm, "cần xác nhận AVR";
  - không có cả hai → các nguồn khác như cũ (C1 dưới).
- C2 / C3 ổn tần: không chấm điểm. Thêm một câu "ổn tần: HSMT ±x%, cần xác nhận (chưa chấm điểm); …" vào lý do xếp, không làm dòng "chưa sạch". 62 / 990 gói có dải ổn tần, 26 gói trong đó ghi ±5 % (có lẽ là độ sụt tần số).
  - `freg` vốn là khoá tổ máy ở mọi tờ. Chữ "engine" ở catalog.js (mẫu westinpowerT) chỉ là KHỐI tờ nơi nhãn đứng, không phải phần của khoá: chỉ thêm chú thích, 0 bản ghi đổi.
- C4 (PR B):
  - "Steady-state voltage deviation" → `vreg` (kaihua 242 tờ). Ô này là số TỔ MÁY nên gắn `rowOnly`, chỉ dùng cho chính dòng.
  - fg-wilson "Governing Class | ISO 8528 G2 / G3" → `iso8528` (62 tờ: G2 38, G3 24).
  - `rows` của 304 bảng tờ (`cn/` + `datasheets/`) dựng lại từ `sources/`. Mỗi bảng chỉ thêm đúng một dòng.

**Số chính**
- Bản ghi / modelFacts / doc bản chuẩn, so mọi mục: main ↔ A giống từng byte (238.155 mục). A ↔ B: 327 mục danh mục + 1 doc tổ máy fg-wilson đổi, chỉ có THÊM; 0 fact, 0 doc đầu phát đổi.
- Top 30 main ↔ A (1.129 lượt): 86 lượt đổi tập (321 vào / 321 ra), 20 lượt chỉ đổi thứ tự, 1.023 lượt giống hệt.
  - 2.766 dòng đổi điểm: +30 ×2.523, +300 ×143, −300 ×100.
- Top 30 A ↔ B: 57 lượt đổi tập (118 vào / ra), 12 lượt chỉ đổi thứ tự. 224 dòng đổi điểm, TẤT CẢ là dòng kaihua theo ô δU_st của chính dòng. (Lần đo B đầu CHƯA có `rowOnly`: ô kaihua vào fact đầu phát, 731 dòng NCC khác +30, 240 dòng −300; đã sửa trước khi chốt.)

**Câu chờ Khoa** (`cau-hoi/on-ap-on-tan-sua.md`, không câu nào chặn): C1 bỏ số tổ máy của NCC khác khỏi vế dự phòng (đề xuất: có, việc riêng) · C2 khoá + bộ đọc lớp G tờ động cơ Perkins (đề xuất: có, việc riêng) · C3 đồng bộ `vregChecks` theo C1 (đề xuất: có) · C4 fg-wilson ghi lệch "IS0 / 3G" (đề xuất: không đọc).
**Bị từ chối quyền:** `git push --force-with-lease` nhánh A sau khi rebase. Không lách; thay bằng commit gộp main, cây trùng bản rebase. Nhánh B: lần force-push đầu được chấp nhận, sau đó gộp lại cho khớp A.

---

## Chi tiết

### Ai chạy gì
| Phép | Nguồn |
|---|---|
| So mọi bản ghi danh mục + modelFacts + doc bản chuẩn (main ↔ A ↔ B) | tự chạy, script scratchpad `dump.mjs` / `classify.mjs` (không commit) |
| Top 30 main 5cdae0dc ↔ A ↔ B | tự chạy `do-gop.mjs`. Bidhist tải 15/12 09:28Z, 990 gói, 1.129 lượt, chung một tệp. cn: của main (A) / của B |
| Giải thích từng dòng đổi | tự chạy: chạy lại `candidates` cho mọi lượt đổi (`explain.mjs`), đọc câu ổn áp của lý do xếp trước / sau. Kiểm Δ điểm = điểm(trạng thái sau) − điểm(trạng thái trước), với đạt +30, không đạt −300, còn lại 0: khớp 2.766 / 2.766 (A) và 224 / 224 (B) |
| verify, toàn bộ test suppliers, quality --check, spec-diff | CI trên đúng đầu nhánh (xem trên). Tự chạy thêm trên B lần đầu: verify 0 lỗi, quality --check đạt. Test mới + test liên quan chạy tay |

### PR A: các nhóm đổi điểm (main ↔ A, cột `truoc` / `sau` / `nguon_sau` của .tsv)
| Trạng thái ổn áp trước → sau | Nguồn sau | Số dòng | Δ |
|---|---|---|---|
| nguồn ghi khác nhau → đạt | tờ hãng đầu phát thắng nguồn khác (mọi cột AVR đạt) | 1.414 | +30 |
| không xét → đạt | ô của dòng; dòng không đọc được đầu phát, trước bị bỏ qua | 602 | +30 |
| không nguồn → đạt | ô của dòng (main: ô dòng không được dùng) | 292 | +30 |
| nguồn ghi khác nhau → đạt | ô của dòng | 215 | +30 |
| không đạt → cần xác nhận AVR | tờ hãng nhiều AVR (trước: ô đầu lỏng hơn HSMT → −300) | 143 | +300 |
| nguồn ghi khác nhau → không đạt | ô của dòng lỏng hơn HSMT (vd. tecgen 1.00 % ↔ HSMT ±0,5 %) | 73 | −300 |
| không xét → không đạt | ô của dòng lỏng hơn HSMT, dòng không đọc được đầu phát | 27 | −300 |

Về dòng ra / vào:
- 297 dòng ra / vào có đổi điểm, thuộc các nhóm trên.
- 345 dòng ra / vào KHÔNG đổi điểm: bị dòng tăng điểm đẩy ra, hoặc lấp chỗ trống, với cùng điểm.
- Không có dòng nào đổi điểm mà không do ổn áp.
- Không gặp ca "dòng đạt nhưng chặt hơn mọi AVR của tờ hãng" (nhóm "cần xác nhận AVR, dòng chặt hơn" = 0 dòng ở top 30).

### PR B: các nhóm đổi điểm (A ↔ B, chỉ kaihua, nguồn = ô δU_st "≤±1%" của chính dòng)
| Trạng thái ổn áp trước → sau | Số dòng | Δ |
|---|---|---|
| không nguồn → đạt | 156 | +30 |
| không nguồn → không đạt (HSMT ±0,5 %) | 48 | −300 |
| nguồn ghi khác nhau → đạt | 10 | +30 |
| cần xác nhận AVR → không đạt | 4 | −300 |
| cần xác nhận AVR → đạt | 2 | +30 |
| nguồn ghi khác nhau → không đạt | 2 | −300 |
| đạt → không đạt (tờ hãng đạt, dòng ±1 % lỏng hơn HSMT) | 2 | −330 |

Ngoài ra 100 dòng ra / vào có đổi điểm (thuộc các nhóm trên) và 136 dòng ra / vào không đổi điểm.

### PR B: bản ghi đổi (A ↔ B, `ban-ghi` trong .tsv)
- Mục danh mục đổi: 213 mục động cơ, 114 mục đầu phát. Mọi thay đổi là THÊM:
  - dòng lưu "| Governing Class | ISO 8528 G2 / G3", "| Steady-state voltage deviation | ≤±1%";
  - ô `iso8528` G2 / G3 (fg-wilson);
  - ô `vreg` "≤±1%" có `rowOnly` (kaihua);
  - số dòng / NCC của tóm tắt.
- Có đổi nhưng không phải thêm: tóm tắt `iso8528` ở 22 mục động cơ đổi nhãn đại diện, từ "根据ISO 8528-5，发电机组符合" (pauway) sang "Governing Class | ISO 8528" (fg-wilson, nhiều dòng hơn).
- Doc bản chuẩn: `genset:fg-wilson` thêm `iso8528_class` cho các model. 0 doc đầu phát đổi (ô `rowOnly` không vào bản chuẩn, giống #1720 C7).
- spec-diff (CI): 366 bản ghi đổi ở 304 bảng của 2 NCC, 0 mất, 0 thêm, đảo vai 0 → 0.
- xinhengxin: 2 dòng "Steady-state voltage deviation" đã nằm trong bảng chung, nhưng không ra bản ghi. Không đổi gì.
- `rowOnly`: thêm hai dòng bỏ ô `rowOnly` ở modelFacts / spec-standard, y như #1720 C7. Khi gộp với #1720 phải giữ một bản.

### Bẫy mới (đã ghi suppliers/CLAUDE.md)
- Bảng tờ lưu chỉ giữ dòng mà bộ đọc `keep`. Thêm nhãn cho bộ đọc tờ thì phải dựng lại `rows` từ `sources/<id>/<n>.md` (bỏ 4 dòng đầu):
  - trước tiên kiểm `sheetPick` CŨ ra đúng `rows` đang lưu;
  - kiểm `rows` mới chứa `rows` cũ theo đúng thứ tự.
- Ô ổn áp của dòng tổ máy vào fact đầu phát thì thành "nguồn khác" cho mọi NCC cùng đầu phát. Số tổ máy mới đọc phải gắn `rowOnly`.

### Không làm
- `vregChecks` (bước chấm): xem C3.
- Bộ đọc lớp G của tờ động cơ: xem C2.
- Không đo lại trên main mới nhất (sau 5cdae0dc).
