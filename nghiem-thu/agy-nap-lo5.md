# agy-nap-lo5 — nghiệm thu (16/12/2026, phiên máy KHOAMINIPC)
- PR NHÁP (base main, không merge): #1802 `agy-nap/lo5-dong-co` (35 tờ động cơ) 067e9e5318d23e65c7fcde6414c20d7ab25ab1a8,
  #1803 `agy-nap/lo5-stamford` (10 tờ đầu phát) 579174b1c7a13c468f3835183f8bf20ada87af4e,
  #1804 `agy-nap/lo5-smartgen` (1 tờ BĐK) bb293749ef05562078e73427b0ab0f69c943e56a. Ba PR không chung tệp.
- Nguồn đã xét: datasheet-lo5, datasheet-lo6 + 7 thư mục firecrawl-* (964 dòng ứng viên, 637 cặp loại | model khác nhau).
- Kết quả theo cặp loại | model: NẠP 48 (46 tờ), ĐÃ CÓ TRÊN MAIN 123, KHÔNG NẠP 466. Mỗi dòng + lý do: `agy-nap-lo5.tsv`.
- Tờ nạp: Cummins 7 (1011, 1012, 1016–1020), Perkins 9, Yanmar 6 (1003–1008), Weichai 5, Mitsubishi 3, Yuchai 1, John Deere 1,
  Ricardo 2, Baudouin brochure 7008, Stamford 10 (1100–1109), SmartGen 1 (1015 HGM1790N).
- Không nạp (theo dòng tsv, 750 dòng): soát tay 297 (reseller / none / tờ tổ máy / tên khác / bảng họ…), maker-datasheets 131
  (403, 0 dòng bảng, brochure 0 hàng, thêm bản ghi danh mục rác, lệch cột ô gộp), tên miền chưa xác nhận ~200 (wandipower 52,
  cnpcjichai 26+8, yuchaiie 10, hensingpower 10, wattek 14, en.yuchaicd 8, aslabruna 8, yc-europe 6, thtsales 6…), nguồn không
  dùng 36 (quyết định cũ: weichai.com.vn, sdec-engine, ccec-engine, dbmoteurs, volspec…), chặn 20 (Googol TLS), chuyển hướng vô
  tận 14 (quanchai), MTU REACH 6, Baudouin Fiche 6M21 / 12M26 4, FPT NEF45 brochure 2 (gán theo thứ tự hàng).
- Soát tay theo brief: 6M21G460/6 nằm ở EMEA rating card đã có trên main; YD4GZLD không nạp (bảng đề Y4110ZLD);
  1104D-E44TG1 không nạp (perkins.com 403, chỉ bảng họ); KSD 1403 NA không nạp (tờ Rehlko tiêu đề không phải mã);
  MTU 11 tờ DS… là tờ TỔ MÁY → không nạp; markdown Firecrawl agent gõ lại → không dùng làm nguồn.
- Dòng bỏ khỏi bảng (tệp nguồn giữ): Cummins "Battery charging alternator" (7 tờ), Yanmar ô tách bore (2 tờ), Stamford văn xuôi
  AVR / QUALITY ASSURANCE và "| 1 BEARING | 2 BEARING". Lô thử 126 tờ làm +648 bản ghi danh mục rác + đổi tần số 6 bản ghi
  Baudouin n118 → đã gỡ hết tờ gây ra, giữ 46.
- Đo trên nhánh gộp (gốc b56bf40ea; main tới da844ea1a chỉ thêm #1792 màn Động cơ, không đụng tệp đọc):
  verify 439 bản ghi 0 lỗi, one-source 236 / 0 lỗi (cả 3 worktree PR). quality --check exit 0, không chỉ số nào xấu đi.
- spec-diff: 87.113 → 87.113, 0 đổi / 0 mất / 0 thêm, đảo vai 0 → 0, tổ máy 1.993 = 1.993; bảng không cho bản ghi 5.870 → 5.914.
- modelFacts: 232.861 → 233.931, MẤT 0, thêm 1.070: smartgen 884, perkins 67, stamford 34, yanmar 30, cummins 28, weichai 15,
  mitsubishi 6, yuchai 6. Kiểm độc lập: mọi số có trong dòng, mọi dòng có trong tệp nguồn (3 bore ghép hai dòng QSK50 / 60 đúng).
- Bản chuẩn: 11.736 → 11.736 doc, 0 thêm / 0 mất, 42 doc đổi; 42 mục "mất" đều là CÙNG giá trị + đơn vị, chỉ thêm id hãng
  (maker: true, raw lấy dòng tờ hãng) → 0 giá trị mất; ~168 mục mới (ratings 49, power_kwm 22, nhiên liệu 10, xi lanh 10…).
- Test mới: agy-nap-lo5 (5 ca), agy-nap-lo5-stamford (3), agy-nap-lo5-smartgen (2); chạy kèm agy-nap-bc, agy-nap-c,
  schema-keys: 24 + 6 + 5 xanh.
- TOP 30 ỨNG VIÊN: CHƯA ĐO — cần đo trên cloud (fact động cơ / đầu phát thêm đổi điểm candidates).
- Firecrawl phiên này: 8 lượt khoá dự phòng (hd-hyundaiengine 2, yanmar 3, quanchai 3); không dùng khoá chính (402).
- Bẫy mới (15)–(18) ghi ở suppliers/CLAUDE.md (PR #1802). Câu hỏi: `cau-hoi/agy-nap-lo5.md` C1–C7.
- Chưa nạp được dù trang hãng: deere.ca 6135HFG06 (chữ PDF lệch hàng nhãn ↔ giá trị), kubotaengine.com V3300-T-E2BG2 (hồ sơ
  genset_oem cần MAKER_LISTS, số hệ Anh), DSE8920MKII (Deep Sea, rủi ro test ctl-twin). Ricardo 1001 / 1002 và Deere 1003 cho 0 fact.
- Worktree giữ tới khi PR xong: wt-agy-lo5 (nhánh gộp), wt-agy-lo5-dong-co / -stamford / -smartgen. wt-agy-lo5-base đã xoá.
- Script tạm (ngoài repo, scratchpad phiên): build-list, gen-args, run-tool, local-pdf, fc-raw, append-new, review, mf-dump,
  check-facts, per-model, std-cmp, std-pair.
