# luat-dong-co-1512 — Gợi ý cấu hình: tốc độ quay + "không thông tin → không đạt" (15/12/2026)

**Kết luận:** PR nháp **#1774** (nhánh `claude/luat-dong-co-1512`, từ main `f587c6e9`, commit `895851ed`). Hai luật mới ở bước chấm
`check` (`suppliers/config-bot.mjs`), `candidates` / `modelFacts` KHÔNG đổi:
1. `speedChecks`: HSMT "1500 v/p" (bằng) / "≤ 1500 v/p" so với tốc độ của cấu hình theo tầng: dòng tổ máy → tờ hãng động cơ một tốc độ
   → Hz dòng + số cực đầu phát nguồn ghi (Hz trơ không quy ra v/p) → câu trích của cấu hình internet. Mọi số trái → không đạt; lẫn → chưa
   rõ; **không nguồn → giữ "cần xác nhận"** (C1).
2. `noInfoChecks`: xi lanh / tỉ số nén / điều tốc mà KHÔNG nguồn nào ghi → không đạt (`rule: "khong-thong-tin"`). Có thông tin dù mâu
   thuẫn / vắt ngưỡng / cả hai kiểu điều tốc → luật cũ (liệt kê riêng, phần B của `.tsv`).

**Số đo** — chấm lại `check` + `rankConfigs` trên **25 lượt** configmatch lưu (22 gói, 3 gói hai cỡ; chụp 15/12/2026), main ↔ nhánh:
- unclear / confirm → **not_met**: tỉ số nén **20** (1 là "Nêu cụ thể" kê khai), điều tốc **14**, xi lanh **5**, tốc độ **0**.
- Tốc độ: 3 chưa rõ → đạt, 1 chưa rõ (dòng tecnogen ghi 1500 / 1800 rpm), 0 không đạt (các lượt lưu không có cấu hình 1800 v/p).
- Cấu hình còn **62 → 43** (19 bị bỏ thêm). Lượt còn 0 cấu hình: **3 → 5** — mới về 0: **IB2600601829**, **IB2600626251** (8 → 0).
- Soát độc lập (script riêng, `modelFacts` toàn danh mục): cả 39 check mới không đạt đều **0 fact đúng khoá**; 12 ca có **mã gần
  giống** có số (4DX21-45D-YFD10W ↔ 4DX2145D 17:1, 4TNV98 ↔ 4TNV98-GGE 18,5:1, 12V2000G63 ↔ 12V2000G65…) — không gộp (luật chung).
- Top 30 (`do-gop.mjs`, bidhist 15/12/2026): **990 gói / 1.129 lượt, main `f587c6e9` ↔ `895851ed` giống từng byte** (0 lượt lỗi).
- Test: `luat-dong-co-1512.test.mjs` 12 ca; 35 tệp test gọi `check` qua (cập nhật có chủ ý `confirm.test.mjs` + 3 bản hồi quy).

**Câu cần Khoa quyết** (chi tiết `cau-hoi/luat-dong-co-1512.md`):
- C1 Tốc độ không nguồn nào ghi: giữ "cần xác nhận" (hiện) hay không đạt như xi lanh / nén / điều tốc? Đề xuất: giữ (máy 50 Hz gần như
  luôn 1500 v/p, đổi thành không đạt sẽ bỏ hầu hết cấu hình không ghi tốc độ).
- C2 "Nêu cụ thể" (kê khai) không nguồn nào: hiện thành không đạt (1 ca, DHY110KSE HY4A140Z-D25 tỉ số nén). Đề xuất: giữ không đạt.
- C3 65 check "chưa rõ" mà NCC khác CÓ ghi số (agent ghi "Nguồn không ghi"): luật mới không đụng. Có cho code chấm theo fact không?
- C4 Ca mâu thuẫn còn chưa rõ (14 nguồn mâu thuẫn, 2 NCC ghi cả hai kiểu): giữ như cũ? Đề xuất: giữ.
- C5 Mã gần giống có số (12 ca): giữ không đạt (không gộp mã) hay thêm ngoại lệ tường minh từng mã? Đề xuất: giữ, xét từng mã khi Khoa nêu.

---

## Chi tiết

### Thay đổi mã (#1774)
- `speedReqOf` (đọc yêu cầu), `speedSources` (tầng nguồn), `speedChecks` (`rule: "toc-do"`, `speedTier` row / sheet / poles / check).
  Ghi đè: not_met đè mọi check agent; met / unclear chỉ thay check chưa rõ / chưa có / của chính luật. Check luật khác (`to-hang-dong-co`),
  biến thể, bộ phận: không đụng. Câu trích agent mà code không tìm thấy nguyên văn ("Code chưa tìm thấy nguyên văn…") không là nguồn.
- `noInfoOf` / `noInfoChecks` / `noInfoRelease` (`rule: "khong-thong-tin"`, `noInfo.had` = check cũ để trả lại khi chấm lại; giữ `code`,
  `itemWas`). Thông tin = fact `cyl` / `compr` / `gov` của model (mọi NCC + tờ hãng, cả số không đọc được), `govStateOf` ≠ "none" (gồm
  Perkins tuỳ chọn, hệ nhiên liệu common rail…), ô dòng / tờ tổ máy, `attrs.gov` tờ hãng động cơ, `stdOther` (bản chuẩn), một nguồn,
  câu trích / `factSrc` / `conflict` / `govBoth` / `makerBlocked` / biến thể của check. Chỉ đổi check unclear / confirm (hay chưa có).
- `config-prompt.md`: agent biết tốc độ do code chấm (1800 ↔ 1500 là không đạt) và ba mục không nguồn → không đạt (nên trích "Thông số
  theo model"). `suppliers/CLAUDE.md`: mục "Luật động cơ ở bước chấm".

### Ví dụ trước → sau (cấu hình còn trong danh sách)
| Lượt | Trước → sau | Cấu hình bị bỏ (mục không nguồn) |
|---|---|---|
| IB2600626251 | 8 → **0** | FAWDE APF-32 / LTP44FW (4DX21-53D-HMS20W: nén); Quanchai LTP44Q (QC4102D: nén, điều tốc); Hyundai DP024CAP (nén, điều tốc); Yanmar 4TNV98 (nén, điều tốc); Yangdong BY50S (Y4110D: xi lanh, nén, điều tốc); Yuchai YCD4V22D-55 (nén); Quanchai QC4105D (nén, điều tốc). Message: "Tỷ số nén 8/8, Bộ điều tốc 5/8, Số xi lanh 1/8" |
| IB2600601829 | 1 → **0** | Cummins GP88 A/C (6BTA5.9G5: nén 17,5:1 không nguồn; còn trượt dung tích) |
| IB2600603983 | 8 → 4 | FPT IV800 (V20 TE2: nén); Volvo Penta WET-620 (TWD1645GE-B: xi lanh, nén, điều tốc); Cummins VAT28-G6 (cả ba); MTU 12V2000G63 (cả ba) |
| IB2600592684 cỡ 30 kVA | 5 → 2 | FAWDE LG24X ×2 (4DW93-42D-YFD10W / 4DX21-45D-YFD10W: nén 18:1); Yuchai BY-YC33 (YCV2.5T45-G20: cả ba) |
| IB2600617747 | 3 → 1 | Googol GPDG3300E (QTA20V-EG2950D) / GPDG3000E (QTA16V-EG2660D): điều tốc điện tử không nguồn |
| IB2600601812 | 6 → 5 | DHY110KSE (HY4A140Z-D25): tỉ số nén "Nêu cụ thể" (C2) |
| IB2600581977 | 0 → 0 | SQHD275 (BF6M1015C-LA G1): thêm nén + điều tốc không nguồn (đã bỏ vì đồng bộ thương hiệu) |
| IB2600601812 UC100GF | met (mới) | 6BT5.9-G2 ≤ 1500 v/p: dòng uleengen [104] 50 Hz + đầu phát 4 cực → 1.500 v/p, đạt |
| IB2600613475 GSC15S5-II | chưa rõ → đạt | 4Z2.3-G21: dòng genlitec [1010] 1.500 v/p |
| IB2600601829 PK91TSX | chưa rõ (code) | 1104D-E44TAG1: dòng tecnogen [2001] ghi 1.500 và 1.800 v/p |

### Danh sách đầy đủ — `luat-dong-co-1512.tsv`
- Phần **A** (43 dòng): mọi check đổi trạng thái (lượt, cấu hình, động cơ, mục, yêu cầu, trước, sau, luật, ghi chú code; với "không thông
  tin": số fact đúng khoá + mã gần giống có số, chỉ để Khoa xem, KHÔNG dùng để chấm).
- Phần **B** (88 dòng): check xi lanh / nén / điều tốc còn chưa rõ / cần xác nhận sau luật mới — đều có fact (cột "fact"): nguồn mâu
  thuẫn 14, NCC ghi cả hai kiểu 2, bản chuẩn NCC khác 2, kê khai có số 5, còn lại 65 (NCC khác có ghi, agent ghi "không ghi"; C3).

### Cách đo
Script tạm ở phiên (không commit): chụp `configmatch` + `analysis` + chữ HSMT (`hsmt` / `hsmttext` / `notice`) qua `/api/requests`
(proxy cloud, chỉ đọc; chữ HSMT ngoài repo), chạy `check(result, { hsmtText, suppliers: cn/, readWeb: () => null, origin, sized, sizing })`
rồi `rankConfigs` cho từng lượt (gói hai cỡ: từng `sizes[i]` với `sizing`), cờ `GENBID_SPEC_NORM=1`, `GENBID_STD_ENGINE=0`; chấm lần hai
để kiểm lũy đẳng (25 / 25 giống). Hạn chế như bo-khong-dat: không có `composed.json` / `alt-fill.json` / trang web đã lưu của lượt gốc,
`stdOther` chỉ khi kết quả lưu có. Top 30: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs` cùng bidhist (`--bidhist`), cùng `cn`.

### Top 30 bản đủ
990 gói / 1.129 lượt (bidhist tải 10:34 UTC 15/12/2026, cùng `cn` của main), main `f587c6e9` ↔ nhánh `895851ed`: tệp kết quả
giống từng byte, 0 lượt lỗi (mẫu 1/8 trước đó: 128 gói / 143 lượt, cũng giống từng byte). CI #1774 `suppliers` / `server` xanh trên `895851ed`.
