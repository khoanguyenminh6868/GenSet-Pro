XONG: PR nháp #1642 `claude/chua-ro-ba-ca` (base `main` `0d72ecc5` = #1634 đã merge), SHA cuối `88e5a1f6`, CI xanh. Ba ca Khoa quyết 13/12 nay chấm "chưa rõ", cấu hình được giữ.

# chua-ro-ba-ca — ba ca chưa rõ để cấu hình được giữ (13/12/2026)

## Tóm tắt (30 dòng đầu)
- **Kết luận:** đã chấm lại bằng code 22 lượt configmatch đang lưu (102 cấu hình, 25 lượt-cỡ, `check` + `rankConfigs`, không AI, KHÔNG ghi web). Nền (main sau #1634): **còn 50, bỏ 43**. Sau PR: **còn 54, bỏ 39**. Có **4 cấu hình được giữ thêm** (bảng dưới), 2 cấu hình đổi check nhưng vẫn bị bỏ vì trượt điểm khác. Không cấu hình nào khác đổi. Chấm lại hai lần giống hệt nhau ở 25/25 lượt-cỡ. **Không cấu hình nào được giữ mà có thông số thật sự trái HSMT**, chỉ có 1 lưu ý ở gói 609805 (câu 1 dưới).
- **Luật (mã `suppliers/config-bot.mjs`):**
  1. `noController`: cấu hình có TÊN BĐK chưa nguồn (`controller.unverified`) hoặc chỉ có HÃNG BĐK → check "Bộ điều khiển của cấu hình" là **chưa rõ**. Không có gì về BĐK mà HSMT đòi BĐK → vẫn không đạt. Check được viết lại mỗi lượt, nên bản lưu cũ ghi not_met sẽ đổi theo BĐK hiện có.
  2. `govChecks` (sau `comprChecks`): check bộ điều tốc not_met mà các fact `gov` của động cơ có CẢ cơ khí lẫn điện tử → **chưa rõ**, ghi chú nêu từng nguồn (`govConflict`). Mọi nguồn cùng một loại trái HSMT → vẫn not_met. Check theo tờ hãng (`to-hang`) không bị đụng. `govWant` / `govKind` dùng chung với `SHEET_CMP.governor` (logic y cũ).
  3. `altModelChecks` (sau `altSheetChecks`): check mã `alt_model` not_met mà đầu phát của cấu hình là model khác → **chưa rõ** + "NCC phải chứng minh đầu phát chào tương đương model HSMT nêu", kể cả khi HSMT không ghi "hoặc tương đương". Thông số, hãng (`alt_make`) và xuất xứ đầu phát vẫn theo luật cũ.
  - Mã yêu cầu đọc bằng `codeOf` (bản lưu cũ không có `code`: 574589 "Hệ thống điều tốc").
- **Cấu hình đổi kết quả** (đủ cột ở `chua-ro-ba-ca.tsv`):
  | Gói (cỡ) | Cấu hình | Trước → sau | Mục | Câu HSMT ↔ nguồn |
  |---|---|---|---|---|
  | 574589 | Weichai WP-440 / WP13D385E200 + JET444F | bỏ → **giữ** | Bộ điều tốc | "Điều tốc điện tử (Electronic Governor)…" ↔ jet-power n135 "Mechanical" (2 dòng), landtop-fuzhou n104 / n1060 "Electronic", powerzoo n1104 "Electronic", depco-power n2081 "Electrical", longkai-power n1138 "EFC Electrical" |
  | 604739 (1.000 kVA) | Mitsubishi MB-M900 / S12R-PTA | bỏ → **giữ** | BĐK của cấu hình | HSMT đòi BĐK ↔ chỉ có hãng Deep Sea (mingbang-mbkl n122 "optional … control panel brands: Deepsea, Smartgen, ComAp") |
  | 609805 | APC-120 / 6BTAA5.9-G12 + UC274F + DSE6120 MKIII | bỏ → **giữ** | Model đầu phát | "Model:TAL-A44-J" ↔ dòng NCC ghi UC274F |
  | 609805 | BC165 / 6BTAA5.9-G12 + BW-274E + DSE6120 MKIII | bỏ → **giữ** | Model đầu phát | "Model:TAL-A44-J" ↔ dòng NCC ghi BW-274E |
  | 581977 | Deutz SQHD275 / BF6M1015C-LA G1 + DSE8610 | bỏ → bỏ | BĐK chưa rõ (DSE8610 sanq-power n3001 chưa có trong CSDL) | vẫn bỏ: đồng bộ thương hiệu (Deutz + Stamford + Deep Sea, 3 hãng) |
  | 626251 | Yuchai PLY45 / YC4D60-D21 | bỏ → bỏ | Bộ điều tốc chưa rõ (agestar n108 / n117 "Mechanical" ↔ pauway-tianjin n1258 "调速器类型 电子式") | vẫn bỏ: tỉ số nén 17,5 < 19, công suất đầu phát 38 < 40 kVA |
- **Ca vẫn không đạt (đúng ý Khoa):** bộ điều tốc mọi nguồn cùng cơ khí (626251 Isuzu JE493ZLDB-02 và Yangdong Y4102ZD, 620458 Kubota V3300). **595853 Cummins DPK-DC-550 vẫn bị bỏ, gói vẫn về 0:** cấu hình lưu (internet, 02/11) có `controller: null` và check "Trang không nêu bộ điều khiển"; DSE7320 MKII chỉ có trong `gaps` (là yêu cầu HSMT phải bổ sung). Theo câu chữ luật mới đây là "không có thông tin gì về BĐK" (câu 2).
- **Top 30** (`do-gop`, cùng bidhist 1.630 doc, cùng `cn`, 990 gói): **nền `48285e7e` ↔ PR `88e5a1f6` giống hệt từng byte** (163.704.909 B, `cmp` thông; 1.129 lượt, 0 lỗi).
- **Test:** `node --test suppliers/*.test.mjs` 3.158: **3.156 qua, 0 đỏ, 2 bỏ qua**. `verify.mjs` 0 lỗi. Test mới `chua-ro-ba-ca.test.mjs` 10 ca (mỗi luật: ca giữ, ca vẫn không đạt, lũy đẳng, không đụng check tờ hãng / hãng / thông số đầu phát). CI #1642: suppliers, server xanh.
- **Prompt / input.md:** `config-prompt.md` sửa 3 chỗ: bước 2 "sources that disagree" thêm bộ điều tốc; câu NO_CONTROLLER thêm "có tên / hãng chưa nguồn là unclear"; đoạn tổ máy nêu đích danh thêm model đầu phát. `input.md` không có câu nào nói về ba ca này (đã soát mọi đoạn `## …` của `prep`; câu BĐK nêu đích danh #1634 đã sửa), nên không đổi chữ input.md.
- **Không làm:** không đăng lại 22 lượt cũ lên web (Khoa không cho). Không đụng `candidates`, `modelFacts`, bộ đọc tỉ số nén và xuất xứ (#1637, #1639).

**Câu cần Khoa quyết (đề xuất):**
1. 609805: HSMT còn ghi "Hãng sản xuất: Leroy Some - Pháp". Check "Hãng đầu phát" của 2 cấu hình giữ thêm vẫn **chưa rõ theo luật cũ**, vì dòng NCC không ghi hãng đầu phát (thật ra UC274F là model Stamford, BW-274E của Bobig). Có cần code tự nhận hãng đầu phát từ mã model để check hãng thành không đạt không? **Đề xuất:** giữ như brief ("hãng đầu phát theo luật cũ"); nếu muốn chặt thì làm PR riêng, và PR đó đụng bước chấm chứ không đụng top 30.
2. 595853: brief nêu gói này là mẫu của ca 1, nhưng cấu hình lưu không có BĐK nào (chỉ `gaps` nhắc DSE7320 MKII của HSMT). Coi BĐK ghi ở `gaps` là "có thông tin về BĐK" (→ chưa rõ, giữ) hay giữ đúng câu chữ (→ bỏ)? **Đề xuất:** giữ đúng câu chữ (bỏ). Chạy lại Gợi ý cho gói thì agent sẽ ghi BĐK.

---

## Chi tiết

### Cách đo
- Dữ liệu: `configmatch`, `configreq`, `hsmt`, `notice`, `analysis`, `supplier` (đọc cả collection), `hsmttext` (35 mảnh của 22 gói, đọc theo `ids`), qua `/api/requests` của web, CHỈ ĐỌC. Script tạm ở scratchpad, không commit: `recheck.mjs` của soát #1634 (đổi đường dẫn, thêm cột `watch` cho ba mục), `diff.py`, `mktsv.py`.
- Nền = `48285e7e` (đầu #1634 lúc merge; code giống `origin/main` `0d72ecc5`, chỉ khác tệp bộ nhớ). PR = `88e5a1f6`. `readWeb` rỗng như soát #1634 (không có `genbid-work\config-web`).
- Số nền 50 / 43 khác số soát #1634 (51 / 42) ở 603983 Scania DC16 (tỉ số nén 16,7 ↔ 14:1, nay bị bỏ): do dữ liệu NCC hôm nay khác, không phải do PR này (nền và PR đo cùng dữ liệu).

### Mã
- `noController(c, reqs)`: `named` = model (+ hãng) hoặc "hãng X". Có `named` → check unclear `offered` "Bộ điều khiển X: hệ thống chưa có tờ thông số / nguồn chứng minh". Check cũ cùng trạng thái và cùng `offered` thì giữ nguyên (lũy đẳng), khác thì thay. BĐK có nguồn thì gỡ check (như cũ).
- `govChecks(c, reqs, facts)`: chỉ yêu cầu có `govWant` (HSMT đòi đúng một loại), check not_met, không `to-hang` / `version` / `parts`. Đặt `conflict: true`, nên `stdOtherChecks` sau đó không đổi nó.
- `altModelChecks(c, reqs)`: chỉ `codeOf(r) === "alt_model"`, check not_met, cấu hình có đầu phát và đầu phát đó không phải model HSMT nêu (`modelNamed`).
- `suppliers/CLAUDE.md`: thêm mục "Ba ca chưa rõ…" (luật + bẫy `codeOf`, `govKind` không đọc chữ Việt "cơ khí").

### Top 30
- Lệnh: `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <cây> <wt-base>/suppliers/cn <out> --save-bidhist / --bidhist <tệp chung>`, chạy tuần tự (nền 2.306 s, PR 2.473 s). bidhist tải 11:56:27Z (1.630 doc), lưu ngoài repo.
- Kết quả: hai tệp 163.704.909 B, `cmp` không khác byte nào. Điều này đúng như dự kiến: PR không đụng `candidates` / `modelFacts`. `SHEET_CMP.governor` chỉ được tách thành `govWant` / `govKind` với cùng các biểu thức.
