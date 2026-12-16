# agy-nap-lo5-tiep: nghiệm thu (16/12/2026, phiên máy Windows)
- PR NHÁP #1819 `agy-nap/lo5-tiep` (base main, không merge), SHA đầu da2a2f3e30c3cfce4ab1e0f08bbf2d6efb3ebad9. Gốc đo: main 3f2762495.
- C3 MTU: nạp 10 tờ DS… (n1008–1017; brief ghi 11 vì tsv cũ có 16V2000G76F hai dòng nguồn, cùng một tờ). Mỗi tờ 6–7 dòng nhãn động cơ,
  tiêu đề "Datasheet: <mã của dòng | Model |>". KHÔNG nạp: công suất (DCP / prime stationary emergency / 3D), dòng tổ máy, Bore / Stroke.
- C4 Baudouin Fiche 6M21 (n1024, 17 dòng) / 12M26 (n1025, 18 dòng): mục Fiche cũ của MAKER_LISTS.baudouin nhận mã 1–2 chữ số trước "M".
  Không thêm mục thứ hai cùng `head` (makerList = find: mục sau không bao giờ chạy). Trang dòng máy Baudouin KHÔNG nạp.
- C7 Ricardo: n1001 tiêu đề "Datasheet: R6113AZLD" (+6 fact). n1002 (490D) giữ như cũ: mã dùng chung nhiều hãng, vẫn 0 fact. Kubota không thêm.
- Tờ tải lại bằng `curl -L` thường (12 / 12 HTTP 200, PDF), không Firecrawl. PDF ở `genbid-work\doi-chieu-lo5-tiep\` (ngoài git).
- modelFacts (stdKeys, mọi model): 234.909 → 235.026; MẤT 0, thêm 117 (Baudouin 72, MTU 39, Ricardo 6). Kiểm độc lập 135 / 135 fact
  (lượt có cả dòng Bore / Stroke): số có trong dòng, dòng có trong tệp nguồn.
- spec-diff: 88.118 → 88.133, khác 0, mất 0, đảo vai 0 → 0, tổ máy 1.993 = 1.993; +15 bản ghi = dòng model Fiche (động cơ, chỉ `speed`,
  không công suất; cùng cách n1022 / n1023 trên main). Bảng không cho bản ghi 5.893 → 5.903 (10 tờ MTU).
- Bản chuẩn: 11.765 → 11.769 doc (+4 doc model "^" / 12M26G660/6), 12 doc đổi, 9 mục "mất" đều cùng giá trị chỉ thêm id → 0 giá trị mất;
  mục mới: power_kwm 28, speed 6, brand / made_in / model 4 mỗi loại, R6113AZLD 6 trường. Doc MTU không đổi (hồ sơ genset_oem).
- verify 439 bản ghi 0 lỗi, one-source 0 lỗi; `quality --check` exit 0 (không chỉ số nào xấu đi). Test mới `agy-nap-lo5-tiep` 6 ca + 7 tệp
  liên quan: 44 / 44 xanh.
- TOP 30: CHƯA ĐO (thêm fact động cơ + công suất Baudouin → đổi điểm candidates): cần soát cloud đo.
- Câu hỏi: `cau-hoi/agy-nap-lo5-tiep.md` C1 (lỗi Bore / Stroke n1004 / n1005 #1727), C2 (bản ghi danh mục từ bảng Fiche).
- Bẫy mới (23)–(24) ghi ở suppliers/CLAUDE.md (PR #1819).

## Chi tiết
- Danh sách tờ / dòng nạp và không nạp kèm lý do: `agy-nap-lo5-tiep.tsv`.
- MTU 50 Hz (n1008–1014, 1016, 1017): fact compr / disp / gov / oil; 16V4000G14S (n1015, tờ 60 Hz kiểu n1001): compr / gov / oil
  (dung tích "76.3 (4,656)" bộ đọc không nhận, như n1001–1003). Không fact công suất nào từ tờ MTU (test kiểm).
- Dòng Bore / Stroke đã thử nạp lần đầu: ra 18 fact `bore` sai (bore = 210 từ dòng Stroke), nên bỏ. Lỗi cùng kiểu đang có trên main
  ở 12V1600G11F (n1004: bore 126 và 150) và 12V2000G26F (n1005: bore 135 và 156).
- Baudouin: mọi số đối chiếu với ảnh trang 1 hai tờ (pdftoppm). Model "^" (6M21G500/5^, 6M21G400/6^, 12M26G1000/6^) chỉ ra standby, theo
  chú thích của chính tờ. Mục Fiche cũ (n1022 / n1023) ra y như trước: 20 / 36 fact.
- Script tạm (scratchpad phiên, không commit): src-only, mtu-spec, add-sheets, mk-fiche, fiche-spec, fiche-read, fiche-rec, mf-dump,
  check-facts, std-cmp, std-pair. Worktree giữ: `wt-lo5-tiep` (nhánh PR), `wt-lo5-tiep-base` (gốc đo, detach 3f2762495; xoá được).
