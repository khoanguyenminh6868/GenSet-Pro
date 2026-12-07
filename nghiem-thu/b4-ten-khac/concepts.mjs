// Xếp mỗi tên "Tên khác" vào một Ý (để đề xuất tên chuẩn mới / gom / giữ). Bảng TƯỜNG MINH theo chữ tên nguồn (soát tay mô tả nguồn).
// [ý, loại, tên Việt đề xuất, regex trên tên nguồn]. loại: "bi-danh" (gom vào tên chuẩn đã có), "moi-q8" (ý động cơ Khoa đã duyệt
// ở việc C Q8 cho ctl-req, chưa có trên màn), "moi" (ý mới chưa có tên), "giu" (mơ hồ / chung / cảm biến lập trình: nguyên văn).
export const CONCEPTS = [
  ["voltage_unbalance", "bi-danh", "Lệch áp / áp thứ tự nghịch (đã có)", /^gen volt imbalance$/i],
  // Tên có số thứ tự = cảm biến lập trình được của SmartGen (ctl-hsmt-c mục 4): giữ.
  ["giu_so_thu_tu", "giu", "cảm biến lập trình (tên có số thứ tự)", /^(low oil pressure|low pressure|high temp(erature)?|high temp\.|low fuel level)\s*\.?\s*\d|^(high temp\.|temp\. sensor)\s?\d|^fuel level sensor \d|^low pressure 2/i],
  ["low_oil_pressure", "moi-q8", "Áp suất dầu thấp", /^(low oil pressure|low op|oil pressure low)( shutdown| warn(ing)?)?$/i],
  ["high_coolant_temp", "moi-q8", "Nhiệt độ nước làm mát / động cơ cao", /^(high temp(erature)?\.?|engine temp high|high coolant temperature \(ieee c37\.2 26\))( shutdown| warn(ing)?)?$/i],
  ["low_fuel_level", "moi-q8", "Mức nhiên liệu thấp", /^(low fuel level|fuel level low)( shutdown| warn)?( \(ieee c37\.2 71\))?$/i],
  ["low_coolant_level", "moi-q8", "Mức nước làm mát thấp", /^(low coolant level|low water level)$/i],
  ["charge_fail", "moi-q8", "Lỗi sạc ắc quy", /^(charge alt(ernator)? fail(ure)?|fail(ed)? to charge( warn)?)$/i],
  ["loss_of_phase", "moi-q8", "Mất pha", /^gen\.? loss of phase$/i],
  ["sensor_open", "moi", "Hở mạch cảm biến (nhiệt độ / áp dầu / mức nhiên liệu)", /^(temp(erature)?\.? sensor|oil pressure( sensor)?|fuel level sensor)( open( circuit)?| wrong)( shutdown| warn)?$/i],
  ["speed_signal_loss", "moi", "Mất tín hiệu tốc độ", /^loss of speed signal( warn)?$/i],
  ["ecu_fault", "moi", "Lỗi ECU / mất liên lạc ECU", /^ecu (warn|shutdown|alarm|fail|com(m)?\.? fail(ure)?)$/i],
  ["maintenance_due", "moi", "Đến hạn bảo dưỡng", /^maintenance (due|time( \d)?( due)?|time (shutdown|warn))$/i],
  ["sync_fail", "moi", "Hoà đồng bộ không thành / lệch đồng bộ", /^(fail to sync\.?|freq\. error too high|freq\. asynchrony|volt\. asynchrony|phase asynchrony)$/i],
  ["breaker_op_fail", "moi", "Máy cắt / chuyển nguồn đóng / mở không thành", /^((gen|mains) (close|open) failure|(gen |mains )?(breaker )?switch fail(ure)?( warn)?|breaker switch fail|transfer fail warn|(gen|mains) c\/o alarm|gen breaker alarm|[12]#ats fail warn|ground relay close failure)$/i],
  ["low_pf", "moi", "Hệ số công suất thấp", /^power factor low$/i],
  ["thd_high", "moi", "Méo sóng hài (THD) cao", /^thd high$/i],
  ["gas_engine", "moi", "Rò khí / kích nổ (máy khí)", /^(gas leak(age)? (shutdown|alarm)|detonation (alarm|shutdown))$/i],
  ["module_comm", "moi", "Mất liên lạc mô-đun mở rộng / truyền thông", /^((ain\d+(-m02)?|din16|dout16|bac150can|sge02-4g|msc\d?|cycle start|gsm) com(m)?\.? fail(ure)?( warning)?)$/i],
  ["avr_gov_limit", "moi", "AVR / điều tốc chạm giới hạn", /^(avr|gov) reach limit$/i],
  ["low_oil_level", "moi", "Mức dầu bôi trơn thấp", /^low oil level warn$/i],
  ["room_temp", "moi", "Nhiệt độ phòng máy cao", /^room temp\. high warn$/i],
  ["prog_input", "giu", "ngõ vào / cảm biến lập trình (chung)", /^(digital input( port(s)?| warn| alarm)?|din16 input alarm|input (shutdown|warn(ing)?|trip( and stop)?|alarm shutdown)|flex(ible|\.) sensor \d .*|config\. sensor \d .*|ain(8|24|16-m02) .*|plc functions? alarm|aux (high temp|low op) alarm|failed to charge in|door inhibit warn)$/i],
  ["mo_ho", "giu", "mơ hồ (không rõ nghĩa / Khoa đã giữ)", /^(directional power \(ieee c37\.2 32\)|frequency relay \(ieee c37\.2 81\)|bus error|volt bus error|pile under voltage warn|genset failed|low level( warn(ing)?| shutdown)?|high fuel level \(ieee c37\.2 71\)|msc mains decoupling|msc id error|msc too few sets|static parallel failure|main controller failure)$/i],
];
export function conceptOf(name) {
  for (const c of CONCEPTS) if (c[3].test(name.trim())) return { id: c[0], kind: c[1], vi: c[2] };
  return null;
}
