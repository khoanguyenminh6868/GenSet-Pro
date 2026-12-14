**XONG (chờ điều phối soát, KHÔNG merge)** — sửa PR #1696 theo soát `soat-1696.md` (lỗi 1104D-44TG2). SHA chốt `098dc9b875a03d93af7c1d6840f9e3146ab1183b` (nhánh `feat/perkins-com-87`), ngừng đẩy. Dữ liệu 87 tờ KHÔNG sửa.
Mã: luật "tờ chính hãng ĐÚNG MÃ thắng số NCC khác" ở bước chọn ứng viên (`candidates`), cho tỉ số nén (số trơ, ≥ / ≤ / khoảng, điểm +60) và dung tích (ngưỡng dưới, trần), cả đường fact cũ lẫn bản chuẩn. Luật một bản ở `web/spec-std.js` `sheetKeep` (+ tham số `split` của `comprOffOf`); `config-bot.mjs` gọi qua `sheetSide`. Test mới `suppliers/to-hang-thang-ncc.test.mjs` (ca soát + ca ngược + bản chuẩn); bẫy ghi `suppliers/CLAUDE.md`.
Luật đúng brief: (1) tờ hãng đúng mã có số → phiếu NCC KHÁC trái tờ (kể cả số không đọc được) bị bỏ; (2) số của CHÍNH NCC của dòng trái tờ: giữ dòng khi tờ HOẶC số đó khớp HSMT, cả hai không khớp thì loại; (3) chênh làm tròn so như cũ (roundCompat: 4,41 ↔ 4,4 cùng nhóm), không dung sai mới; (4) nhiều tờ khác số / tờ không đọc ra số: như cũ. Thêm (bẫy lúc đo): dung tích vẫn để luật số đông (Khoa 19/11) quyết trước khi chính NCC trái tờ — bỏ số đông thì số sai của chính NCC mở 8 dòng (liangzi "126" → 12,6 L cho 1104C-44TAG2 4,41 L; rise-power "13" cho 2206C-E13TAG3).

**Kiểm:** verify 438 bản ghi 0 lỗi; `quality --check` không chỉ số nào xấu đi; test liên quan tự chạy (cand-compr, cand-disp-*, compr-exact, std-vote, std-engine, ti-so-nen-moi-dang, perkins-sheets, to-hang-*, spec-stamp, spec-readers… 0 hỏng). CI trên `5c806f11` (SHA đo) xanh: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49409686839 , web …/49409686877 , server …/49409686851. CI trên SHA chốt `098dc9b8` xanh: suppliers https://github.com/khoanguyenminh6868/GenSet-Pro/actions/runs/49419585429 , web …/49419585469 , server …/49419585337 , Vercel Preview Comments.
**Đo top 30** (do-gop, CÙNG bidhist tải 20:56Z 14/12, 1.630 doc, 990 gói, 1.129 lượt, 438 NCC, 0 lượt lỗi cả hai bên): main `872e1a12823a58757a62c9d27ff3da6ffe78f785` ↔ nhánh `5c806f11af143d08b75f0cc67ffbf62f7fbd6255`. SHA chốt `098dc9b8` = `5c806f11` + gộp main #1721 (chỉ màn web / API màn Động cơ: `web/index.html`, `loc-dong-co.js`, `to-may.js`, `api/specstd.js`, test; đường do-gop → config-bot không nạp tệp nào trong đó) nên số đo giữ nguyên.
- 117 lượt đổi top (243 dòng vào, 260 ra, 51 đổi điểm trong top), 154 lượt đổi tập không-bị-loại: 3.607 dòng LOẠI mới + 11 dòng MỞ. 4.172 dòng, 0 chưa giải thích: `perkins-87-sua-top30.tsv` (cột nguyen_nhan + chi_tiet + hãng động cơ; chữ HSMT nguyên văn đã lọc).
- LOẠI 3.607 = 327 do DỮ LIỆU tờ perkins.com (đúng 327 dòng soát #1696 đã giải thích: số tờ hãng khác số HSMT, nén / dung tích / xi lanh / maxDisp) + 3.280 do LUẬT MỚI (Perkins 2.842, hãng khác 438). Mọi dòng luật mới: số tờ hãng đúng mã khác số HSMT, số NCC khác trái tờ từng giữ dòng theo "mâu thuẫn → giữ". Bảng số tờ ↔ số NCC từng động cơ: `perkins-87-sua-to-hang.tsv`.
- MỞ 11: đều IB2400562787#0 (HSMT 18,2:1) động cơ 1104D-44TG2 (main loại vì NCC 19,3; nay tờ 18,2 khớp). 0 dòng mở khác.
- Năm lượt của soát: IB2300022380#0 (16:1), IB2300247709#0 (17,3:1), IB2400587900#0 (17:1): 33 dòng mở oan → ĐÓNG (y main, 0 dòng 1104D-44TG2). IB2400562787#0: 11 dòng mở (3 vào top). **IB2300089882#0 (HSMT ghi "18.0:1"): 12 dòng ĐÓNG như main** — code đọc 18 ↔ tờ 18,2 là khác (roundCompat lệch 1,1 % > 1 %); brief ghi "phải vẫn mở" dựa trên soát coi 18,2 khớp 18:1, trái ràng buộc "không tạo dung sai mới". Đã giữ cách so có sẵn, câu C1 ở `cau-hoi/perkins-87-sua.md`.
- Động cơ KHÔNG phải Perkins đổi vì luật (464 dòng): Volvo Penta TAD1341/1342/1343/1344/1345GE-B (tờ volvo-penta [1010]/[1011] 18,1:1 ↔ lees-power 18,5; HSMT 16,5 / 16,6 / 16,8 / 17 / 17,6:1 → 362 dòng loại, gồm 44 dòng của chính lees-power: tờ lẫn số lees đều khác HSMT), TAD1650GE (tờ [1003] 16,5 ↔ jet-power 18,1; HSMT 16,7 / 17 / > 17 / 17,6 → 73 dòng loại; HSMT 16,5:1 → 7 dòng +60 điểm "khớp", 4 vào top), Kofo 4YT2320D (tờ kofo [1001] 2,31 L ↔ wintpower 2,04; HSMT ≤ 2,28 L → 3 dòng loại); 26 dòng ra top là các dòng đó. Còn 227 dòng hãng khác vào / ra top chỉ là lấp chỗ / bị đẩy (điểm không đổi).
- Đáng xem: 4012-46TAG2A / TAG3A / TWG2A / TWG3A tờ [1022]/[1099] 12,8:1 thắng 13 × 10–11 NCC và 13,6 × 4–5 (528 dòng loại ở HSMT 13,5 / 14:1); 1106A-70TAG2 tờ [1007] 18,2 thắng 16 × 8 NCC (có fg-wilson) — đúng luật Khoa chốt, số tờ đã soát #1696 (ô nén 1106A-70 là ô tác giả tách cột, chưa ai xem PDF: câu C2).
**Câu cần Khoa:** C1 (chặn #1696 một phần): IB2300089882#0 18,0:1 ↔ tờ 18,2 — đề xuất A giữ cách so có sẵn (đóng, như main). C2 (không chặn): xem PDF ô nén 1106A-70 [1007] trước khi merge. Không gửi được tin cho phiên điều phối (bị từ chối quyền liên phiên, không lách).

**"Provisional" (Khoa 15/12/2026 qua điều phối: vẫn dùng, ghi rõ số tạm):** ghi chú sẵn có ĐÃ có ở cả 4 tờ — tệp nguồn `suppliers/sources/perkins/1060.md` (5008A-E30TAG, dòng 170), `1061.md` (5006A-E23TAG, dòng 167), `1116.md` (5006AC-E23TAG, dòng 164), `1117.md` (5008AC-E30TAG, dòng 170), mục "Theo từng mã" do `perkins-sheets.mjs` ghi: "Tờ có dấu chìm "Provisional" (số tạm của hãng)." (cờ `provisional` của GROUP). KHÔNG hiện trên màn: web không vẽ chữ tệp nguồn (`SHOW_SRC = false`, mục Nguồn chỉ link); bảng `specTables` (tiêu đề "Datasheet: <mã> — Perkins") và mục nguồn không có trường ghi chú; màn Thông số / Gợi ý hiện số như số chính thức. Không thêm trường, không đổi tiêu đề bảng (tiêu đề là chỗ `modelFacts` đọc mã + cờ `sheet`; đổi là đổi dữ liệu Gợi ý, phải đo lại). Muốn hiện trên màn thì cần việc mới (trường / nhãn), chờ Khoa. SHA không đổi vì việc này.

---
## Chi tiết

### Thay đổi mã (so với 5c05463f)
- `web/spec-std.js`: `sheetKeep(all, isSheet, own)` → `{ all, split, dropped }` | null; `comprOffOf(xs, exact, split)`. Gắn vào `GenbidSpecStd` bằng dòng `Object.assign` riêng (không sửa dòng `api`). Đổi tệp này → dấu `readers` đổi: sau merge phải đăng lại bản chuẩn (workflow tự làm).
- `suppliers/config-bot.mjs` (`candidates`): `sheetSide` (phiếu tờ = fact `sheet` của `ef` — tờ chính hãng, tiêu đề đúng một model; đường bản chuẩn: phiếu của NCC có fact `sheet` mà số khớp số tờ đến độ làm tròn), `comprVotes` (bản chuẩn / fact + mã gốc COMPR_SAME), dùng ở số trơ, comprReq, điểm +60; `below("disp")` và trần `maxDisp`. Lý do loại thêm "(theo tờ hãng đúng mã, số NCC khác trái tờ không tính[, <NCC> ghi khác tờ: tờ lẫn số của <NCC> đều khác HSMT])".
- Bước chấm (`check`) không đổi: vẫn `makerSheetChecks`. Xi lanh không áp (ngoài brief).
- Commit: 656c7eb9 (luật), 79636a30 (CLAUDE.md), 9e5400fb (chữ lý do), 8ffa14f6 (số đông dung tích), 5c806f11 / 098dc9b8 (gộp main 872e1a12 / 8c4579e6).

### Cách đo
- Ba lượt đầu trên main cũ ae8f32d2 (main ↔ PR chưa sửa ↔ PR có sửa): PR chưa sửa ↔ main = 327 loại + 56 mở (y số soát #1696); bản sửa đầu (656c7eb9) có 8 dòng MỞ sai (liangzi / rise-power, xem trên) → sửa 8ffa14f6. Main đổi sang 872e1a12 (#1703, #1716 đụng `candidates`) → đo lại CẢ HAI phía trên main mới (số ở phần đầu là của lượt này). Không quá 2 lượt song song.
- Giải thích từng dòng: probe (bản chép do-gop.mjs, thêm `ruled` + `why` của mọi dòng) chạy trên 211 lượt đổi ở cả hai cây; dòng loại tra theo khoá bỏ mã đầu phát (dòng bị loại không mang `a`). Nhóm "đổi hạng theo dòng khác": điểm không đổi, bị đẩy / lấp chỗ trong lượt có dòng luật / điểm đổi. Nhóm "điểm khoá fact": tờ perkins.com thêm khoá fact cho động cơ Perkins (8 × số khoá), chữ lý do y cũ.
- Script tạm ở scratchpad phiên (không commit).

### Số liệu theo nhóm (main 872e1a12 ↔ nhánh 5c806f11)
| loại dòng | nguyên nhân | Perkins | hãng khác |
|---|---|---|---|
| LOẠI | luật tờ hãng (bản sửa) | 2.842 | 438 |
| LOẠI | dữ liệu tờ perkins.com (số khác HSMT) | 327 | 0 |
| MỞ | tờ 18,2 khớp HSMT 18,2:1 | 11 | 0 |
| RA TOP | bị luật tờ hãng loại | 103 | 26 |
| RA / VÀO TOP | dữ liệu tờ perkins.com (số / điểm) | 36 / 58 + 13 | 0 / 4 (TAD1650GE +60) |
| ĐỔI ĐIỂM TOP | dữ liệu / điểm khoá | 27 + 21 | 3 (TAD1650GE +60) |
| VÀO / RA TOP | lấp chỗ / bị đẩy | 18 / 18 | 150 / 77 |

Dòng luật mới theo động cơ (loại, số dòng / số lượt): 1106A-70TAG2 578/12, 2806C-E18TAG1A 419/19, 1106A-70TG1 404/8, 1106A-70TAG3 385/6, 4012-46TAG2A 203/2, 4012-46TWG2A 148/3, 2806A-E18TAG2 122/7, 4012-46TAG3A 113/2, 1706A-E93TAG1 111/7, TAD1344GE-B 92/4, TAD1345GE-B 90/6, 404A-22G1 80/2, 4016-61TRG3 75/1, TAD1342GE-B 74/7, TAD1650GE 73/6, TAD1341GE-B 69/12, 4012-46TWG3A 64/2, 403D-11G 44/1, TAD1343GE-B 37/7, 2206D-E13TAG3 28/5, 4016-61TRG2 26/1, 2506D-E15TAG2 21/4, 1104D-44TG2 9/1 (IB2300236144#0 ≥ 19:1), 4016TAG1A 6/1, 4016-61TRG1 6/1, 4YT2320D 3/1. Phần lớn là MỘT NCC ghi số lệch (voltgent 16 cho 2806, powerzoo 22,5 cho 403D-11G, gb-power 17 cho 1106A-70TG1…) từng giữ cả động cơ theo "mâu thuẫn → giữ".

### CI
- `5c806f11`: suppliers / web / server / Vercel Preview Comments xanh (Supabase Preview skipped).
- `098dc9b8` (SHA chốt): suppliers / web / server / Vercel Preview Comments xanh (Supabase Preview skipped).
