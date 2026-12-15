# Soát #1760 phần manual (điều phối tự đối chiếu, 15/12/2026)

SHA d54af8d4d72f719ddafbbaa33efec74e2412890c. Đối chiếu `suppliers/cn/comap.json` `manualFindings[].khe` (12 mục) với
`genbid-work\bdk-datasheets\comap\trich-manual\khe-cam.md` (câu nguyên văn, chỉ trên máy):

- Số khe (2 / 1), trang số khe + trang Slot A/B, danh sách mô-đun, cặp cắm cùng lúc và cặp không cùng (CM-4G-GPS ↔ CM-GPRS) của
  AMF25 / AMF20 / AMF8 / AMF9 / MRS16 (IL4 2.0.0), AMF25 / AMF20 SW 1.9, IG 200, IG4 200, IG 500 (không CM-Ethernet trong bảng
  cặp), IG 500 G2, IG 1000 (CM2-4G-GPS ở danh sách, CM-4G-GPS ở bảng): KHỚP cả 12.
- Repo public: diff không có câu nguyên văn manual ("Note: Controller has…", "plug-in module slots", "Supported combinations",
  "unattended": 0 chỗ).
- Phần đo bộ chọn / test: phiên soát cloud …P6R2j.
