// node --test suppliers/no-nho-bo-doc-minprime.test.mjs — "nợ nhỏ bộ đọc" mục 3 (brief điều phối 12/12/2026; soát #1458 ghi chú 2):
// powerRead / minPrime. Không có chữ HSMT: câu tự viết cùng dạng với IB2400159665.
import test from "node:test";
import assert from "node:assert/strict";
import { powerRead } from "./config-bot.mjs";

test("3. minPrime: số trên dòng nêu 'tổ máy' không bị từ 'động cơ' của dòng trước nuốt; số dòng 'Đầu phát' chỉ bỏ khi đã có số tổ máy", () => {
  const t = ["Năm sản xuất: Động cơ, đầu phát, bộ điều khiển từ năm 2023", "Công suất liên tục của tổ máy: ≥ 8,5 kVA / 8,5 kW (tải 100%)",
    "Công suất dự phòng của tổ máy: ≥ 10 kVA / 10 kW", "Động cơ: công suất: Công suất liên tục ≥ 22 kW", "Đầu phát: loại, công suất: 1 pha; công suất liên tục ≥ 11 kVA/11 kW"].join("\n");
  assert.deepEqual(powerRead(t).mins.minPrime, { kVA: 8.5, kW: 8.5 });
  // Trước: từ "Động cơ" của dòng "Năm sản xuất" nuốt dòng 8,5; số đọc được chỉ còn 11 / 11 của đầu phát.
  assert.deepEqual(powerRead(t).prime, [{ kVA: 8.5, kW: 8.5 }]);
  // Không có dòng tổ máy: số của dòng đầu phát vẫn là mức như trước.
  assert.deepEqual(powerRead("Đầu phát: Công suất liên tục: ≥ 12KVA").mins.minPrime, { kVA: 12 });
  // "Tổ máy … : Đầu phát - công suất liên tục" là dòng của đầu phát: không coi là dòng tổ máy (từ "Động cơ" của dòng trên vẫn chặn như cũ).
  assert.equal(powerRead("Tổ máy phát điện 35 kVA: Động cơ và đầu phát: Đồng bộ một thương hiệu\nTổ máy phát điện 35 kVA: Đầu phát - công suất liên tục: ≥ 30 kVA").mins.minPrime, null);
  // Dòng tổ máy đứng dưới dòng nhắc động cơ: "Tổ máy 750 kVA: … gồm động cơ, máy phát …" rồi "Tổ máy 750 kVA: Công suất liên tục: ≥ 750 kVA/600 kW".
  assert.deepEqual(powerRead("Tổ máy 750 kVA: Phạm vi: trọn bộ gồm động cơ, máy phát, bảng điều khiển\nTổ máy 750 kVA: Công suất liên tục: ≥ 750 kVA/600 kW").mins.minPrime, { kVA: 750, kW: 600 });
});
