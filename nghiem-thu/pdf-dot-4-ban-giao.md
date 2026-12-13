# PDF đợt 4 — bàn giao cho phiên mới (13/12/2026)

**Trạng thái**: bước 1–2 xong; bước 3 PR 1 xong (#1646 `pdf-dot-4/pr1`, mpmc-powertech + gfe-power). Còn PR 2 (và có thể PR 3) cho các NCC dưới.
Bộ nhớ phiên gần ngưỡng 45 % nên dừng sau PR 1. Báo cáo chính: `nghiem-thu/pdf-dot-4.md` (+ `.tsv`); trạng thái `trang-thai/pdf-dot-4.md`.

## Việc dở (theo ô ước, đều "tờ tổ máy đọc được" ở bảng xếp loại)
| NCC | tờ chữ | mẫu đã thấy | lưu ý |
|---|---|---|---|
| biao-xiamen | 85 | "\| Fujian Biao Group Co.，Ltd \| UKKMS®", "\| Genset Model \| UW80", "\| Prime Power \| 80KW / 100KVA", "\| Model： \| UK737-G9A" (ô nhãn có "："), "Form: V-Type" mà "Number of cylinder: 4L" (tờ tự mâu thuẫn bố trí: không đọc xi lanh của tờ đó) | model UW… chưa có trên web (web BA…); 49 tờ chữ trùng nhau (nạp một khi chữ giống hệt) |
| genlitec | 422 | "GPC100S6 \| GPC100D6" + "\| Model \| GPC100S6 \| GPC100D6" (lấy ô đầu = tên web, bản cách âm); "\| Power (KVA) \| 100 \| 110" + "\| Power (KW) \| 80 \| 88" dưới "\| Service \| PRP(1) \| ESP(2)"; trang 2 "\| MODEL: CUMMINS 6BT5.9-G2 \| MODEL: GENLITEC S224G68" | 95 bảng tờ cũ "Datasheet: Download as PDF" → bẫy keepOld (lượt 2 `--urls` chỉ tờ lượt 1 nhận); đầu phát GENLITEC S224G68 là mã riêng của NCC |
| shanhua | 26 (429) | "机组型号 \| HL100GF", "备用功率 Standby Power \| 110 \| 137.5" (kW \| kVA), song ngữ Hán / Anh | 2 tờ Perkins ElectropaK = tờ hãng khác, không nạp; câu hỏi 1 (chạy lại phần 429) |
| younes-bros | 111 | "\| FULLY INTEGRATED GENERATOR SETS \| YBC 320 – 6LTAA9.5G1" | tên có dấu cách + "–" + mã động cơ: tên tổ máy = "YBC 320"? cần xem kỹ, model mới |
| maverick-generators | 8 | "AGF-44S-50Hz-3-Phase-Silent-MTN-Spec", hai cột đan dòng | 7 tờ khớp 7 model web |
| powerco-systems | ~13 | "POWERCO MODEL: PCS1250P - PCS1700P" (một tờ hai model) | tờ TAL / ECP / S…L…D trên site là tờ hãng đầu phát: không nạp |
| genesal-energy | 19 | "GEN14,5K" + "GEN14,5KC", ba thứ tiếng, phẩy thập phân "13,2/11" | |
| plus-power | 86 | "\| Features \| 20 KVA DIESEL GENERATOR SET" + "\| Model: \| IU22" (Model thứ hai là động cơ "4JA1-F1") | 116 tờ bảng series = catalog (chờ #1626) |
| repower-gas, jichai-huanneng | 10 / 5 | "Model of genset \| 300GF-T", "1000GF9-Z" 6300 V | máy KHÍ: cần nhiên liệu (FUEL_PAGES / luật khí) trước khi nạp |

## Cách làm (đã chạy được cho PR 1)
- Chữ: `git fetch origin pdf-dot-4/tai`; `pdf-dot-4/text/<id>/_index.tsv` (cột 7 = tên tệp chữ). Script tạm ở `nghiem-thu/pdf-dot-4-script/` (sửa đường `S=` / `T=` trong `run.sh`): `run.sh <wt> <id>` = `mkcache.mjs` (cache theo tên tệp của URL; hai URL cùng tên in "trung") + `from.mjs` + `sheet-datasheets.mjs --text-cache` + `ins.mjs` + `check.mjs` (giá trị có nguyên văn trong chữ tờ) + `label.mjs`. Kiểm riêng: `lbl4.mjs <wt> <id>` (nhãn / ô / công suất / tần số / mã, thêm mục `BY[id]` cho NCC mới), `conf.mjs <wt> <id,…>` (hình học, mâu thuẫn nguồn, một nguồn), `recdiff.mjs <id>` (bản ghi HEAD ↔ cây theo nội dung: spec-diff ghép theo vị trí bảng nên báo "mất" giả), `why.mjs` / `rr.mjs` (vì sao tờ không đọc / đọc lại khác), `xep.mjs` (tóm tắt chữ một NCC).
- NCC có bảng tờ cũ (gfe, genlitec): lượt 1 lấy danh sách tờ nhận (`log.taken`), lượt 2 `--urls` CHỈ các tờ đó (không thêm URL chưa có bảng cũ: tờ trùng model mất "đối thủ" sẽ lọt).
- Ô mâu thuẫn nguồn → mục `drop` của format (genset + engine + keys + why), chạy lại `conf.mjs` phải hết "mau-thuan" của bảng MỚI.
- Đo: verify, `quality.mjs --check` (gfe overspeed "min -1" từng làm đỏ: bỏ đọc), `spec-diff git:<gốc> .`, `tab-to-may-so.mjs`, `node --test suppliers/*.test.mjs` (~15 phút), top 30 `NODE_USE_ENV_PROXY=1 node suppliers/do-gop.mjs <code> <code>/suppliers/cn <out> --save-bidhist <tệp>` cho gốc rồi `--bidhist` cho nhánh (~80 phút / lượt), so bằng `IDS=<id,…> node topcmp2.mjs base.json branch.json <wt> --tsv out`.
- PR 2 nên base `main` (hoặc #1646 nếu đã merge); cùng sửa `web/catalog.js` / `sheet-datasheets.mjs` / `suppliers/CLAUDE.md`: chèn khối mới SAU khối gfeG để gộp dễ.

## Quyết định đã nhận (brief 13/12/2026)
Số nguyên văn, không suy, không quy đổi; model chưa có trên web thì nạp; động cơ khác web → cấu hình riêng; hai tờ chữ giống hệt nạp một; mã khung đầu phát trơn không gán hãng; ô nén / dung tích / xi lanh mâu thuẫn bỏ bằng danh sách; số một nguồn giữ + liệt kê; tờ tự mâu thuẫn hình học không nạp các ô đó; quality-baseline không xấu đi; tối đa 2–3 PR cả đợt, nháp, không merge.
