# PDF cgm-italia — catalog 2026-catalogo-industrial (13/12/2026)

**Tóm tắt (30 dòng đầu cố định)**
- PR nháp **#1632** `pdf-cgm-italia`, SHA cuối **5aaed79ec66a756f17a2ff0cd7478b52b0e9083f**, base `main` 50f7c36d. CI xanh (suppliers, server). Không merge.
- Bộ đọc riêng `suppliers/catalog-cgm.mjs` (không dùng `catalog-text.mjs` của #1626, chưa merge): dấu nhận `MARK` = 4 dòng đầu + tiêu đề cột từng cặp trang 6–15; test không nhận chữ nguồn của NCC nào khác (15.900 tệp).
- Bố cục: dòng model "| 10P | 10 | 8 | 11 | 8,8 | 403A-11G" (prime kVA/kW, stand-by kVA/kW, động cơ); số liệu của model là DÒNG NGAY SAU ("| M | 0 | 2 | 55 | B20 | 360 | … | QA60", model cột phải chen cuối dòng đó). Quy tắc này khớp bảng web n101 ở mọi dòng so được (tiêu hao, bồn, mã khung / vỏ, độ ồn, tủ). Dòng M / E (bản trần B / vỏ C) NẠP cùng dòng model (19 ô).
- 297 model đọc được → nạp **13** bản ghi n5001: model mới v10P, v20P, v280HY, 2000CU, 2500CU, 3000CU, v225B (chỉ dòng model); động cơ khác web e80F N45TE1P, e100F N45TE2P, 30B 4M6G6D0/S, 900B 8M33G1000/5, 1000B 8M33G1100/5; web trống động cơ 1140CU KTA38-G9.
- Bỏ (liệt kê ở .tsv): 283 cùng model + động cơ đã có (n101 chữ web trước setmodel, n1001 catalog cũ, tờ); 1 có tờ riêng khác động cơ (800B "6M31G900/" ↔ tờ 12M26G900/5, GP_CGM_TONG); 2 số tên ≠ prime ("v300B | 313", "v450B | 500" — trùng số của v313B / v500B); 7 dòng số liệu gãy (v225B…v1250B "ND" / "| E | 5", v250S tủ "QA250AMF25"): chỉ v225B là mới nên nạp 6 ô.
- Ô chép y chữ in: "8,8", "1003,2" (bộ đọc ra 8.8 / 1003.2), "1.135" kg (dấu chấm hàng nghìn: bộ đọc chung KHÔNG đọc thành khối lượng — 0 khối lượng ở n5001, đúng), "QKS60G23". Bộ đọc chung lấy 50 Hz từ tiêu đề "(1500 RPM)" (luật sẵn có).
- Kiểm: mã riêng 13/13 dòng khớp chữ PDF (6 ô cuối dòng model + 13 ô đầu dòng sau), 102 giá trị đúng ô / nhãn, **0 sai**. spec-diff: **0 đổi, 0 mất, 13 thêm**, chỉ cgm-italia, đảo vai 0. verify 0 lỗi · quality --check qua · tab-to-may-so 0 lệch · test suppliers 3.081 đạt / 2 bỏ qua (1 test cũ `buoc-3-cgm-fpt` "1140CU không bản ghi" thu về n101) · spec-norm 251 đạt.
- Top 30 (do-gop, gốc main 50f7c36d ↔ nhánh, cùng bidhist 990 gói / 1.129 lượt): **41 lượt đổi**, 50 dòng vào / 37 ra, **0 chưa giải thích**. 46 vào là dòng cgm n5001 (403J-11G ×13, QSK78-G36 ×9, QKS60G23 ×5, 6M13G6D5/S ×5, 8M33G1000/5 ×4, 8M33G1100/5 ×3, KTA38-G9 ×3, 404J-22G ×2, N45TE1P, KTA50-G25); 9 ra là dòng cgm khác bị trần mỗi NCC đẩy (10P 403A-11G ×2, 12M26G2D0/S ×2…); 28 ra / 4 vào là ranh top 30 cùng lượt.
- Thông số chỉ NCC này ghi làm MỞ ứng viên: mã động cơ chỉ cgm có — QSK78-G36 (9 lượt), QKS60G23 (5), 6M13G6D5/S (5), KTA50-G25 (1), N45TE1P (1); 4M6G6D0/S không vào top. Số tổ máy (tiêu hao ¾ tải, độ ồn) của 13 dòng chỉ từ catalog này. Không dòng nào bị LOẠI vì thông số chỉ cgm ghi.
- Không làm (theo brief, chỉ ghi nhận): rental-zero-noise (máy thuê), torri-faro (tháp đèn), eco-power ×2 (pin), portable (máy xách tay), brochure-prodotti.

**Câu cần Khoa quyết (kèm đề xuất)**
1. e80F "N45TE1P" (web "FPT N45TE1P.S550"), e100F "N45TE2P" (web "FPT NEF45TE2P.S550"): theo luật câu 8 (catalog không ghi mã dài ở chỗ khác) đang nạp CẤU HÌNH RIÊNG → mỗi model hai dòng ứng viên. Đề xuất: **coi là cùng động cơ, không nạp** hai dòng này (mã catalog là đầu mã web) — cần ngoại lệ tường minh vì trái chữ luật câu 8.
2. 30B "4M6G6D0/S" (web "4M06G6D0/S", cùng số liệu): mã in thiếu "0". Đang nạp cấu hình riêng (không gộp mã gần giống). Đề xuất: **không nạp** dòng 30B (ngoại lệ tường minh, dòng nguyên văn ở .tsv); không sửa mã.
3. 2500CU "QKS60G23" (dạng mã Cummins là QSK60-G23): chép y chữ in, động cơ mới chỉ cgm có, vào 5 lượt top 30. Đề xuất: **giữ như in** nhưng đánh dấu nghi in sai; hoặc bỏ dòng nếu Khoa muốn chắc — chờ Khoa.
4. 900B 8M33G1000/5 (web 6M31G1000/5), 1000B 8M33G1100/5 (web 12M26G2D0/S): khác hẳn web, không có tờ riêng → cấu hình riêng theo câu 8. Đề xuất: **giữ**.

## 1. Bộ đọc
- Tiêu đề ghi lại (chữ của PDF): `| Model | Prime power kVA | Prime power kW | Stand-by power kVA | Stand-by power kW | Engine | M/E Engine governor | EU Emission standard | Consumption 3/4 load lt/hr | lt | Open base frame Model | … kg | … LxLWxH [mm] | Soundproof canopy Model | … kg | … LxLWxH [mm] | dB(A) at 7 mt | Manual panel Model | AMF panel Model`. Bộ đọc chung đọc: model, động cơ, công suất hai mức, độ ồn, tiêu hao ¾ tải (fuel75). Không đọc: khối lượng / kích thước (nhãn "… kg" không là nhãn khối lượng; số "1.135" không đọc), bồn "lt" (không có tên cột).
- Đối chiếu trước khi nạp (GP_CGM_TONG): tổ máy có tờ riêng → tờ thắng (chỉ 800B rơi vào đây, các khác đã trùng web / catalog cũ). n1001 ("Datasheet: DOWNLOAD PDF") là catalog CŨ trong dải số tờ: không tính là tờ riêng (ghi bẫy ở suppliers/CLAUDE.md).
- Script phiên (scratch, không commit): proto / cmpweb / cgmcheck (kiểm chữ + nhãn) / tryrow / topcgm / mktsv.

## 2. Danh sách
`nghiem-thu/pdf-cgm-italia.tsv`: mọi model (nạp / bỏ + lý do + dòng nguyên văn), sau đó mọi dòng top 30 đổi (lượt, vào/ra, nguyên nhân, dòng).
