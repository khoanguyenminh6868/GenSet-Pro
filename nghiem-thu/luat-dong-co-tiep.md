# luat-dong-co-tiep — đọc 7 tờ chưa vào catalog (#1787) + chấm xi lanh / nén / điều tốc theo NCC khác (#1788) — 15/12/2026

**Kết luận:** hai PR nháp từ origin/main `e3de0764` (đã có #1774), không merge. CI xanh: #1787 trên `06b9dd26`, #1788 trên `93cb682c`.
- **#1787** `claude/doc-to-dong-co-1512`, đầu `39e228a8` (đo trên `06b9dd26`; commit sau chỉ sửa chú thích): `SHEET_ROWS` + `sheetRowFacts` — **108 fact** vào
  `modelFacts` từ googol n129 (10 mã), hyundai-power-products n5001 / n4, aksa-power n2004, mecca-power n5001 (1 dòng), tecgen-fujian n396 / n309 / n269 / n453 /
  n681, teksan n174, yangdong n110 (15 mã, nén ô gộp), hd-hyundai-infracore n1008. Mỗi dòng kiểm chữ + số dòng với tệp nguồn, đúng ô của mã; test đòi 0 dòng bị bỏ.
- **#1788** `claude/ncc-khac-dong-co-1512`, đầu `a360e6af` (đo trên `93cb682c`; commit sau chỉ thêm tệp:dòng đúng dòng số, trạng thái không đổi):
  `otherNccChecks` — check xi lanh / nén / điều tốc còn chưa rõ: số của ĐÚNG mã (NCC của cấu hình trước, không có thì NCC khác) cùng giá trị → met / not_met kèm
  NCC + tệp:dòng; các nguồn ghi khác nhau → cần xác nhận (confirm, document).
- **25 kết quả lưu** (22 gói, chấm lại `check` + `rankConfigs`, cùng bộ chạy cho main / nhánh): main 50 cấu hình, 8 lượt về 0 →
  #1787: 44 (−6, đều IB2600626251: nén 16 / 17 / 17,3 / 18 < 19 — soát #1774 đã nói "đúng kết quả", Khoa tạm bỏ qua gói này), 1 check đổi;
  #1788: 48 (−2: LG24X 4DX21-45D-YFD10W điều tốc cơ khí ↔ HSMT điện tử; HC-16GF 403A-15G2 24 nguồn đều Mechanical), 21 check đổi;
  **gộp #1787 + #1788: 43**, 24 check đổi (googol GPDG3300E / GPDG3000E điều tốc → met theo googol n129; LG24X về "cần xác nhận" vì n396 "Electric" ↔ n535 "Mechanical").
- **Top 30** (`do-gop.mjs`, bidhist 15/12/2026 17:49Z, cùng `cn`, 1.129 lượt): **#1788 giống main từng byte**. **#1787: 228 lượt đổi `all`, 69 lượt đổi top 30
  (108 vào / 108 ra)**; MỌI dòng `all` đổi (2.516 đổi điểm, 394 ra) là dòng của 21 động cơ có fact mới; dòng động cơ khác chỉ vào / ra top 30 do bị đẩy hạng (61 ra, 44 vào).
  Ra khỏi `all` = tỉ số nén nay có số thấp hơn HSMT (QC4102D / QC4105D 16:1, 4DX21-53D 17:1 ↔ ≥ 17,2 / 17,5 / 19:1…).
- verify 0 lỗi (439 bản ghi); quality --check không chỉ số xấu đi; spec-diff 86.045 bản ghi **0 đổi**; `modelFacts` +108, 0 mất; bản chuẩn dựng tại chỗ đổi đúng
  2 động cơ (DM01VP / DM01PP thêm nén "17.0 : 1", tờ chính hãng HD mang `sheet`).
- Không đụng máy tàu (#1779 / #1780).

**Câu cần Khoa / điều phối** (đủ ở `cau-hoi/luat-dong-co-tiep.md`):
- C1 #1788 dùng cả fact của NCC CỦA CẤU HÌNH (trang khác / tờ hãng nó đăng) trước NCC khác — brief chỉ nói NCC khác; cần thì mới chấm được Googol (googol là NCC
  của cấu hình). Đề xuất: giữ.
- C2 mecca-power n5001 cả tờ (1.297 dòng; cột Gov. viết tắt E / M / M/E / HPCR / ADEC, "6/L"): đọc không, nghĩa chữ viết tắt? Đề xuất: chỉ đọc khi tờ có chú giải.
- C3 Tờ một tổ máy tecgen-fujian còn lại (lượt cào bỏ dòng lặp: nén / điều tốc / xi lanh): đọc hết? Đề xuất: việc riêng; tecgen ghi khác nhau cho cùng mã
  (4B3.9-G1 16.5 / 17.3; 1106A-70TG1 16 / 18.2) nên phần lớn sẽ thành "cần xác nhận".
- C4 Ô "MECH OR ELECTRIC" / "MECH or Electrical" (tecgen n309 / n269 / n453) đọc là có cả hai kiểu → cần xác nhận khi đặt hàng (luật govBoth). Đề xuất: đúng.

---

## Chi tiết

### SHA và cách đo
- origin/main `e3de0764`; #1787 đo trên `06b9dd26`, #1788 trên `93cb682c`; bản gộp thử #1787 + #1788 (`012d999a`, gộp sạch).
- Tự chạy (script tạm ngoài repo): 25 kết quả lưu — `configmatch` / `configreq` / `hsmt` / `hsmttext` / `notice` qua `/api/requests` (chỉ đọc),
  `check(result, { hsmtText, suppliers: cn/, readWeb: () => null, origin, sourcesDir, sized/sizing theo sizes[i] })` + `rankConfigs`, `GENBID_SPEC_NORM=1`,
  `GENBID_STD_ENGINE=0`; lấy kết quả sau lần chấm đầu, lần hai chỉ để so lũy đẳng. Bộ chạy của tôi ra 50 cấu hình / 8 lượt về 0 ở main (tác giả #1774 ghi 55 / 3,
  khác bộ chạy — chưa dò); so main ↔ nhánh cùng bộ chạy. Lũy đẳng: main 23 / 25, #1787 24 / 25, #1788 23 / 25 lượt chấm hai lần y hệt (lượt lệch có ở cả main).
- Top 30: bản sao tạm của `do-gop.mjs` chia hai phần theo chỉ số gói (chẵn / lẻ), cùng bidhist, cùng `cn`; ghép lại đủ 1.129 lượt.
- Từ CI (không chạy lại): `suppliers` + `server` xanh trên `06b9dd26` và `93cb682c`. Tự chạy: test liên quan trên từng nhánh và bản gộp (0 fail), verify, quality --check, spec-diff.

### #1787 — fact thêm (phần C của `.tsv`, 108 dòng kèm `sources/<id>/<n>.md:<dòng>` + chữ nguyên văn)
- Không đọc (không nới luật): mecca "6/L" và HD "1.794 liter" (dạng `CAT.SPEC[key].ok` không nhận), "Number of cylinders | 3 | 4" (2 ô / 15 mã), két nước, tốc độ;
  yongcai-elecmama n145 là bảng 4DW81-23D… (mã khác 4DW93-42D-YFD10W: không gộp).
- Tự kiểm: script riêng so từng dòng với tệp nguồn ở đúng số dòng; test `doc-to-dong-co.test.mjs` (6 ca: khớp nguồn, đúng cột, ô gộp, mã gần giống, dòng đổi → bỏ, modelFacts).
- Lưu ý: số mới đi vào `modelFacts` nhưng luật cũ chỉ chấm khi nguồn mâu thuẫn / có `comprReq` → riêng #1787 chỉ đổi 1 check (LG24X điều tốc → cần xác nhận);
  các ca "chưa rõ" của soát được chấm khi có thêm #1788 (bản gộp).
- Ca còn chưa rõ sau bản gộp: LG24X nén (HSMT "18,0:1" ở gói hai cỡ, `comprExactOf` không ra số chính xác nên chưa so); DHY110KSE nén là "kê khai" (check confirm
  ke-khai, luật này không đụng); 6BTA5.9G5 (IB2600601829: cấu hình đã bị main bỏ ở bộ chạy này).

### #1788 — check đổi (phần B của `.tsv`)
- 24 check ở bản gộp (21 ở #1788 riêng): điều tốc → met theo NCC khác (genlitec, landtop, fdk-energy, mpmc, aosif, agestar, longkai, westinpower) hoặc googol n129;
  xi lanh / nén → met (cummins-engines n1010, hd-hyundai-infracore n2006, aosif, comappower, westinpower, perkins n1090, voltgent n1368); cần xác nhận khi số khác
  nhau (QSL9-G5 nén 17.3 ↔ 16.8; P158LE điều tốc có "Mechanic"; 4HTAA4.3-G34 nén 16 ↔ 17.3).
- Test cập nhật có chủ ý: `config-accuracy.test.mjs` (check xi lanh nay chấm theo dòng thật của NCC a thay cho câu trích sai của agent) và hồi quy
  IB2600594596/config-1 (engine 3/0/6/0 → 4/0/4/1: QSL9-G5 xi lanh met, nén cần xác nhận, P126TI-II xi lanh met theo lees-power n1191).

### #1787 top 30 theo động cơ (phần A của `.tsv`)
4DX21-45D-YFD10W, QC4102D, 4DX21-53D-HMS20W, QC4105D, YCD4V22D-55 chiếm phần lớn; googol QTA… tăng điểm (fact `sheet` của chính hãng, luật A); 4M10G4D0/S giảm
(nén 17.5:1 nay có số). Không dòng nào của động cơ ngoài danh sách đổi điểm.
