// ocr-pdf.js --locate: trang lỗi ở lượt đọc nhanh nhưng đọc kỹ được (trang ±1 của trang có tên mình) không còn bị báo FAILED
// (soát #1405 N1). Tesseract giả: ảnh nhanh q-2.png thoát 1; trang 1 có tên + MST mình.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const OCR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "genbid-hsmt", "ocr-pdf.js");
const have = (c) => spawnSync(c, ["-v"], { encoding: "utf8" }).error === undefined;

function pdf(n) {
  const objs = ["<< /Type /Catalog /Pages 2 0 R >>", `<< /Type /Pages /Kids [${Array.from({ length: n }, (_, i) => `${i + 3} 0 R`).join(" ")}] /Count ${n} >>`,
    ...Array.from({ length: n }, () => "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] >>")];
  let out = "%PDF-1.4\n";
  const off = objs.map((o, i) => { const at = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
  const x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
  return out;
}

test("--locate: trang lỗi lượt nhanh mà đọc kỹ được thì không in FAILED", { skip: !(have("pdftoppm") && have("pdftotext") && process.platform !== "win32") }, () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "ocr-locate-"));
  try {
    fs.mkdirSync(path.join(d, "root", ".genbid-tessdata-best"), { recursive: true });
    fs.writeFileSync(path.join(d, "root", ".genbid-tessdata-best", "vie.traineddata"), "");
    fs.mkdirSync(path.join(d, "bin"));
    fs.writeFileSync(path.join(d, "bin", "tesseract"), `#!/usr/bin/env node
const f = process.argv[2] || "";
if (/q-0*2\\.png$/.test(f)) process.exit(1);
process.stdout.write(/q-0*1\\.png$/.test(f) ? "Cong ty TNHH Thao Nguyen 4101623015\\n" : /\\.pgm$/.test(f) ? "doc ky trang\\n" : "trang khac\\n");
`, { mode: 0o755 });
    fs.writeFileSync(path.join(d, "in.pdf"), pdf(5));
    const r = spawnSync(process.execPath, [OCR, path.join(d, "in.pdf"), "--locate", "--cache", path.join(d, "cache")],
      { encoding: "utf8", env: { ...process.env, GENBID_ROOT: path.join(d, "root"), PATH: path.join(d, "bin") + path.delimiter + process.env.PATH } });
    assert.match(r.stderr, /LOCATE 1\b/);
    assert.match(r.stdout, /doc ky trang/);
    assert.doesNotMatch(r.stderr, /FAILED/, r.stderr);
    assert.match(r.stderr, /OCR 2\/5/, r.stderr);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});
