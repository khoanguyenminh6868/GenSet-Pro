// Danh mục dựng ở luồng nền (web/catalog-worker.js) và giữ trên máy (IndexedDB "genbid-catalog", catStore của
// index.html; Khoa 26/11/2026): F5 ở màn Thông số cấu hình đọc bản lưu; hồ sơ nhà cung cấp đổi phiên bản thì dựng lại.
import fs from "node:fs";
import { createHash } from "node:crypto";
import { test, expect, openApp } from "./fixtures.mjs";

// Đếm số lần dựng: worker = số worker danh mục được tạo; page = số lần trang tự dựng trên luồng của nó (không được có).
const countBuilds = (page) => page.addInitScript(() => {
  const n = (window.__builds = { worker: 0, page: 0 });
  const W = window.Worker;
  window.Worker = class extends W { constructor(url, o) { super(url, o); if (String(url).includes("catalog-worker")) n.worker++; } };
  let api;
  Object.defineProperty(window, "GenbidCatalog", { configurable: true, get: () => api, set: (v) => { api = { ...v, build: (s) => { n.page++; return v.build(s); } }; } });
});
const builds = (page) => page.evaluate(() => window.__builds);
const ready = (page) => expect(page.locator("#catBody [data-catitem]").first()).toBeVisible({ timeout: 60000 });
const savedKey = (page) => page.evaluate(() => new Promise((res) => {
  const o = indexedDB.open("genbid-catalog");
  o.onupgradeneeded = () => o.result.createObjectStore("built"); // như catStore: mở trước worker cũng không làm hỏng
  o.onsuccess = () => { const g = o.result.transaction("built").objectStore("built").get("key"); g.onsuccess = () => { o.result.close(); res(g.result || null); }; };
}));
const rows = (page) => page.locator("#catBody [data-catitem]").evaluateAll((r) => r.map((x) => x.textContent));
// Các lựa chọn của mọi ô lọc (hãng, nước thương hiệu, nơi sản xuất, thông số) kèm số model.
const options = (page) => page.locator("#catBody select").evaluateAll((s) => s.map((x) => [...x.options].map((o) => o.textContent)));

test("dựng ở luồng nền; F5 ở màn Động cơ đọc bản đã lưu, không dựng lại", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.goto("/#dong-co");
  await ready(page);
  expect(await builds(page)).toEqual({ worker: 1, page: 0 });
  const first = await rows(page), filters = await options(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  await page.reload();
  await ready(page);
  expect(await builds(page), "lần mở sau không dựng").toEqual({ worker: 0, page: 0 });
  expect(await rows(page)).toEqual(first);
  expect(await options(page)).toEqual(filters);
});

test("hồ sơ nhà cung cấp đổi phiên bản: dựng lại và lưu bản mới", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const old = await savedKey(page);
  await page.evaluate(async () => {
    const db = await window.claude.use("db"), id = Object.keys(window.__gb.colls.supplier)[0];
    await db.doc("supplier/" + id).update({ testMark: 1 });
  });
  await expect.poll(() => builds(page)).toEqual({ worker: 2, page: 0 });
  await expect.poll(() => savedKey(page)).not.toBe(old);
});

// Giữ lại tin gửi cho worker (window.__held) để ca kiểm chen việc vào giữa một lần dựng, rồi thả bằng release().
const holdWorker = (page) => page.addInitScript(() => {
  const post = Worker.prototype.postMessage, stop = Worker.prototype.terminate;
  window.__held = [];
  window.__stopped = 0;
  Worker.prototype.terminate = function () { window.__stopped++; stop.call(this); };
  Worker.prototype.postMessage = function (...a) { window.__worker = this; if (window.__hold) window.__held.push(() => post.apply(this, a)); else post.apply(this, a); };
});
const release = (page) => page.evaluate(() => { window.__hold = false; window.__held.splice(0).forEach((f) => f()); });
const held = (page) => expect.poll(() => page.evaluate(() => window.__held.length)).toBe(1);
const databases = (page) => page.evaluate(async () => (await indexedDB.databases()).map((d) => d.name));
const touchSupplier = (page) => page.evaluate(async () => {
  const db = await window.claude.use("db"), id = Object.keys(window.__gb.colls.supplier)[0];
  await db.doc("supplier/" + id).update({ testMark: 1 });
});

test("bản lưu bị xoá giữa lúc dựng (đăng nhập hỏng): worker không tạo lại", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await holdWorker(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  await page.evaluate(() => { window.__hold = true; });
  await touchSupplier(page);
  await held(page);
  await page.evaluate(() => new Promise((res) => { const d = indexedDB.deleteDatabase("genbid-catalog"); d.onsuccess = d.onerror = res; }));
  await release(page);
  await ready(page);
  await page.waitForTimeout(2000); // worker lưu sau khi đã trả danh mục
  expect(await databases(page)).not.toContain("genbid-catalog");
});

test("hồ sơ đổi rồi trở lại giữa lúc dựng: bản dựng dở bị dừng, không đè bản đã lưu", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await holdWorker(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const old = await savedKey(page);
  await page.evaluate(() => { window.__hold = true; });
  await page.evaluate(async () => (await window.claude.use("db")).doc("supplier/zz-test").set({ id: "zz-test", name: "ZZ test" }));
  await held(page);
  const stopped = await page.evaluate(() => window.__stopped); // lúc mở trang có thể đã dừng một worker
  await page.evaluate(async () => (await window.claude.use("db")).doc("supplier/zz-test").delete());
  await expect.poll(() => page.evaluate(() => window.__stopped)).toBe(stopped + 1);
  await release(page);
  expect(await savedKey(page)).toBe(old);
});

test("worker của bản dựng đã dừng báo lỗi muộn: trang không tự dựng", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await holdWorker(page);
  await page.goto("/#dong-co");
  await ready(page);
  await page.evaluate(() => { window.__hold = true; });
  await touchSupplier(page);
  await held(page);
  await page.evaluate(async () => {
    window.__old = window.__worker;
    const db = await window.claude.use("db"), id = Object.keys(window.__gb.colls.supplier)[0];
    await db.doc("supplier/" + id).update({ testMark: 2 }); // bản dựng đang chạy bị dừng, bản mới bắt đầu
  });
  await expect.poll(() => page.evaluate(() => window.__held.length)).toBe(2);
  await page.evaluate(() => window.__old.onerror({ preventDefault() {} }));
  await page.waitForTimeout(1000);
  expect((await builds(page)).page).toBe(0);
  await release(page);
  await ready(page);
  expect((await builds(page)).page).toBe(0);
});

test("bản lưu bị xoá rồi trang khác tạo lại giữa lúc dựng: worker cũ không ghi vào bản mới", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await holdWorker(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  await page.evaluate(() => { window.__hold = true; });
  await touchSupplier(page);
  await held(page);
  await page.evaluate(() => new Promise((res) => { const d = indexedDB.deleteDatabase("genbid-catalog"); d.onsuccess = d.onerror = res; }));
  expect(await savedKey(page)).toBeNull(); // savedKey tạo lại database, như một trang khác
  await release(page);
  await ready(page);
  await page.waitForTimeout(3000); // worker lưu sau khi trang nhận danh mục
  expect(await savedKey(page)).toBeNull();
});

test("database tạo trước khi có dấu born được thêm dấu khi trang mở", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const born = () => page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => { const g = o.result.transaction("built").objectStore("built").get("born"); g.onsuccess = () => { o.result.close(); res(g.result || null); }; };
  }));
  await page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => { const t = o.result.transaction("built", "readwrite"); t.objectStore("built").delete("born"); t.oncomplete = () => { o.result.close(); res(); }; };
  }));
  expect(await born()).toBeNull();
  await page.reload();
  await ready(page);
  expect(await born()).not.toBeNull();
});

test("trang tải từ trước (gửi key, không bảo lưu): worker trả danh mục rồi tự đóng", async ({ page }) => {
  await page.goto("/#dong-co");
  await ready(page);
  // Đóng rồi thì tin thứ hai không còn được trả lời.
  const replies = await page.evaluate(() => new Promise((res) => {
    const w = new Worker("/catalog-worker.js");
    let n = 0;
    w.onmessage = () => { if (++n === 1) { w.postMessage({ suppliers: [], key: null }); setTimeout(() => res(n), 1500); } };
    w.postMessage({ suppliers: [], key: null });
  }));
  expect(replies).toBe(1);
});

test("hồ sơ trở lại ngay trước khi worker trả lời: bản trang bỏ không được lưu", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  // Trước khi giao câu trả lời của worker cho trang: chạy window.__beforeReply (đổi hồ sơ), rồi giao ngay.
  await page.addInitScript(() => {
    const W = window.Worker;
    window.Worker = class extends W {
      set onmessage(fn) {
        this.addEventListener("message", async (e) => {
          const first = window.__beforeReply;
          window.__beforeReply = null;
          if (first) await first();
          fn(e);
          if (first) window.__replied = true;
        });
      }
    };
  });
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const old = await savedKey(page);
  await page.evaluate(async () => {
    const db = await window.claude.use("db");
    // Chờ 1 s (worker nào tự lưu thì đã lưu xong), rồi đổi hồ sơ về cũ và chờ trang nhận bản đó.
    window.__beforeReply = async () => {
      await new Promise((r) => setTimeout(r, 1000));
      await db.doc("supplier/zz-test").delete();
      await new Promise((r) => setTimeout(r, 500));
    };
    await db.doc("supplier/zz-test").set({ id: "zz-test", name: "ZZ test" });
  });
  await expect.poll(() => page.evaluate(() => window.__replied), { timeout: 60000 }).toBe(true);
  await page.waitForTimeout(3000);
  expect(await savedKey(page)).toBe(old);
});

test("worker hỏng rồi hồ sơ đổi ngay: hẹn giờ cũ bị huỷ, trang không tự dựng", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.addInitScript(() => {
    const W = window.Worker, later = window.setTimeout;
    let first = true;
    // 50 ms chờ của đường dự phòng kéo thành 1 s, để máy chậm vẫn đổi hồ sơ kịp trước khi hẹn giờ chạy.
    window.setTimeout = (f, ms, ...a) => later(f, ms === 50 ? 1000 : ms, ...a);
    // Worker đầu tiên báo lỗi và đổi hồ sơ ngay trong lúc chờ đó; worker sau chỉ nhận việc khi ca gọi __go().
    window.Worker = class extends W {
      constructor(url, o) { super(url, o); this.broken = first; first = false; }
      postMessage(m) {
        if (!this.broken) {
          if (m.suppliers) { window.__go = () => super.postMessage(m); return; }
          return super.postMessage(m);
        }
        this.onerror({ preventDefault() {} });
        window.claude.use("db").then((db) => db.doc("supplier/" + Object.keys(window.__gb.colls.supplier)[0]).update({ testMark: 1 }));
      }
    };
  });
  await page.goto("/#dong-co");
  await expect.poll(() => page.evaluate(() => !!window.__go)).toBe(true);
  await page.waitForTimeout(1500); // quá hẹn giờ cũ
  expect(await builds(page)).toEqual({ worker: 2, page: 0 });
  await page.evaluate(() => window.__go());
  await ready(page);
  expect(await builds(page)).toEqual({ worker: 2, page: 0 });
});

test("worker không tạo được: bản trang tự dựng được lưu, F5 đọc lại", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.addInitScript(() => { window.Worker = class { constructor() { throw new Error("no worker"); } }; });
  await page.goto("/#dong-co");
  await ready(page);
  expect((await builds(page)).page).toBe(1);
  const first = await rows(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  expect(await page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => { const g = o.result.transaction("built").objectStore("built").get("cat"); g.onsuccess = () => { o.result.close(); res(g.result.engines.every((e) => e.origin)); }; };
  })), "lưu kèm nước thương hiệu và nơi sản xuất").toBe(true);
  await page.reload();
  await ready(page);
  expect((await builds(page)).page, "lần mở sau không dựng").toBe(0);
  expect(await rows(page)).toEqual(first);
});

test("không tải được worker: trang tự dựng, danh mục và bộ lọc y như dựng ở luồng nền", async ({ page, context, errors }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.goto("/#dong-co");
  await ready(page);
  const first = await rows(page), filters = await options(page);
  expect(errors).toEqual([]);
  await context.route("**/catalog-worker.js", (r) => r.fulfill({ status: 404, body: "" }));
  await page.evaluate(() => new Promise((res) => { const d = indexedDB.deleteDatabase("genbid-catalog"); d.onsuccess = d.onerror = d.onblocked = res; }));
  await page.reload();
  await ready(page);
  expect((await builds(page)).page).toBe(1);
  expect(await rows(page)).toEqual(first);
  expect(await options(page)).toEqual(filters);
  dropExpected404(errors);
});

// Chỉ bỏ lỗi 404 ca tự gây ra; lỗi khác vẫn làm ca đỏ.
const dropExpected404 = (errors) => errors.splice(0, errors.length, ...errors.filter((e) => !/status of 404/.test(e)));

test("worker không trả lời cũng không báo lỗi: quá hạn thì trang tự dựng", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.addInitScript(() => {
    const later = window.setTimeout, post = Worker.prototype.postMessage;
    window.setTimeout = (f, ms, ...a) => later(f, ms === 180000 ? 1000 : ms, ...a); // CAT_BUILD_LIMIT
    Worker.prototype.postMessage = function (m, ...a) { if (!m.suppliers) post.call(this, m, ...a); }; // mất tin: im lặng
  });
  await page.goto("/#dong-co");
  await ready(page);
  expect(await builds(page)).toEqual({ worker: 1, page: 1 });
});

test("deploy sau khi trang mở: bản worker dựng bằng mã khác không được lưu dưới khoá của trang", async ({ page, context }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const old = await savedKey(page);
  const next = fs.readFileSync(new URL("../catalog.js", import.meta.url), "utf8") + "\n// bản deploy sau\n";
  let served = 0;
  await context.route("**/catalog.js", (r) => { served++; return r.fulfill({ status: 200, contentType: "text/javascript", body: next }); });
  await touchSupplier(page);
  await expect.poll(() => builds(page)).toEqual({ worker: 2, page: 0 });
  await ready(page);
  await page.waitForTimeout(3000);
  expect(served, "worker nhận script mới").toBeGreaterThan(0);
  expect(await savedKey(page)).toBe(old);
});

test("lần đầu không lấy được script worker để băm: lần sau hỏi lại, danh mục vẫn được lưu", async ({ page, context, errors }) => {
  test.setTimeout(120000);
  let asked = 0;
  await context.route("**/catalog-worker.js", (r) => (++asked === 1 ? r.fulfill({ status: 404, body: "" }) : r.continue()));
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  dropExpected404(errors);
});

test("trang cũ bảo lưu dưới khoá không đúng mã worker đang chạy: worker không ghi", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const old = await savedKey(page);
  await page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => {
      const g = o.result.transaction("built").objectStore("built").get("born");
      g.onsuccess = () => {
        o.result.close();
        const w = new Worker("/catalog-worker.js"); // như trang mở từ trước lần deploy: giữ khoá của mã cũ
        w.onmessage = () => { w.postMessage({ save: { key: "ma-cu ma-cu\nncc", born: g.result } }); setTimeout(res, 2000); };
        w.postMessage({ suppliers: [] });
      };
    };
  }));
  expect(await savedKey(page)).toBe(old);
});

test("băm catalog.js tính lúc tải trang: cache đổi sau đó không đổi khoá của bản trang tự dựng", async ({ page, context }) => {
  test.setTimeout(120000);
  await page.addInitScript(() => { window.Worker = class { constructor() { throw new Error("no worker"); } }; });
  const mine = fs.readFileSync(new URL("../catalog.js", import.meta.url));
  await openApp(page);
  await page.waitForTimeout(1000);
  await context.route("**/catalog.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: mine + "\n// bản deploy sau\n" }));
  await page.evaluate(() => { location.hash = "dong-co"; });
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  expect((await savedKey(page)).split(" ")[0]).toBe(createHash("sha256").update(mine).digest("hex"));
});

test("hồ sơ trở về bản đã lưu trong lúc đang đọc bản lưu: không dựng thêm", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const a = await savedKey(page);
  await page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => {
      const s = o.result.transaction("built").objectStore("built"), k = s.get("key"), c = s.get("cat");
      s.transaction.oncomplete = () => { window.__saved = { key: k.result, cat: c.result }; o.result.close(); res(); };
    };
  }));
  const add = (id) => page.evaluate(async (id) => (await window.claude.use("db")).doc("supplier/" + id).set({ id, name: id }), id);
  await add("zz-1"); // trang sang bản B, worker lưu B
  await expect.poll(() => savedKey(page)).not.toBe(a);
  // Ghi lại bản A rồi giữ một giao dịch ghi mở (window.__lock): lượt đọc bản lưu phải chờ.
  await page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => {
      const t = o.result.transaction("built", "readwrite"), s = t.objectStore("built");
      s.put(window.__saved.cat, "cat");
      s.put(window.__saved.key, "key");
      window.__lock = true;
      const spin = () => { if (window.__lock) s.get("born").onsuccess = spin; };
      s.get("born").onsuccess = () => { spin(); res(); };
    };
  }));
  const before = await builds(page);
  await add("zz-2"); // đọc bản lưu của C: đang chờ
  await page.waitForTimeout(500);
  await page.evaluate(async () => {
    const db = await window.claude.use("db");
    await Promise.all([db.doc("supplier/zz-2").delete(), db.doc("supplier/zz-1").delete()]);
  });
  await page.waitForTimeout(500);
  await page.evaluate(() => { window.__lock = false; });
  await ready(page);
  await page.waitForTimeout(1500);
  expect(await builds(page)).toEqual(before);
});

test("hồ sơ trở về bản đã lưu giữa lúc dựng: đọc bản lưu, không dựng thêm", async ({ page }) => {
  test.setTimeout(120000);
  await countBuilds(page);
  await holdWorker(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const a = await savedKey(page);
  // Bản ghi đang có trên máy: đọc ra (window.__saved), hoặc ghi lại.
  const keep = () => page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => {
      const s = o.result.transaction("built").objectStore("built"), k = s.get("key"), c = s.get("cat");
      s.transaction.oncomplete = () => { window.__saved = { key: k.result, cat: c.result }; o.result.close(); res(); };
    };
  }));
  const putBack = () => page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => {
      const t = o.result.transaction("built", "readwrite"), s = t.objectStore("built");
      s.put(window.__saved.cat, "cat");
      s.put(window.__saved.key, "key");
      t.oncomplete = () => { o.result.close(); res(); };
    };
  }));
  const add = (id) => page.evaluate(async (id) => (await window.claude.use("db")).doc("supplier/" + id).set({ id, name: id }), id);
  await keep();
  await add("zz-1"); // trang sang bản B, worker lưu B
  await expect.poll(() => savedKey(page)).not.toBe(a);
  await putBack(); // máy giữ lại bản A
  await page.evaluate(() => { window.__hold = true; });
  await add("zz-2"); // dựng bản C, chưa xong
  await held(page);
  const before = await builds(page);
  await page.evaluate(async () => {
    const db = await window.claude.use("db");
    await Promise.all([db.doc("supplier/zz-2").delete(), db.doc("supplier/zz-1").delete()]);
  });
  await ready(page);
  await page.waitForTimeout(1000);
  expect(await builds(page)).toEqual(before);
});

// Bản đọc từng NCC (danh-muc-nhanh, Khoa 01/12/2026): catalog-worker.js giữ "r:<id>" = { k, r } cạnh danh mục, k = băm hai
// script + "\n" + id + " " + updated_at; lần dựng sau chỉ đọc lại NCC có k đổi.
const reads = (page) => page.evaluate(() => new Promise((res) => {
  const o = indexedDB.open("genbid-catalog");
  o.onupgradeneeded = () => o.result.createObjectStore("built");
  o.onsuccess = () => {
    const range = IDBKeyRange.bound("r:", "r:\uffff"), s = o.result.transaction("built").objectStore("built");
    const ks = s.getAllKeys(range), vs = s.getAll(range);
    s.transaction.oncomplete = () => { o.result.close(); res(Object.fromEntries(ks.result.map((k, i) => [k.slice(2), vs.result[i].k]))); };
  };
}));
const putRead = (page, id, v) => page.evaluate(([id, v]) => new Promise((res) => {
  const o = indexedDB.open("genbid-catalog");
  o.onsuccess = () => {
    const s = o.result.transaction("built", "readwrite").objectStore("built"), g = s.get("r:" + id);
    g.onsuccess = () => { s.put({ k: g.result.k, r: v }, "r:" + id); };
    s.transaction.oncomplete = () => { o.result.close(); res(); };
  };
}), [id, v]);
// Mọi danh mục worker trả về trong trang này (cả bốn loại, kèm origin), theo thứ tự: window.__cats.
const captureCats = (page) => page.addInitScript(() => {
  window.__cats = [];
  const W = window.Worker;
  window.Worker = class extends W {
    constructor(url, o) {
      super(url, o);
      this.addEventListener("message", (e) => { if (e.data?.cat) window.__cats.push(JSON.stringify(e.data.cat, (k, v) => (v instanceof Set ? [...v] : v))); });
    }
  };
});
const cats = (page) => page.evaluate(() => window.__cats);
const catAt = async (page, i) => { await expect.poll(async () => (await cats(page)).length, { timeout: 90000 }).toBeGreaterThan(i); return (await cats(page))[i]; };
const readOk = (page, id) => page.evaluate((id) => new Promise((res) => {
  const o = indexedDB.open("genbid-catalog");
  o.onsuccess = () => {
    const g = o.result.transaction("built").objectStore("built").get("r:" + id);
    g.onsuccess = () => { o.result.close(); const r = g.result?.r; res(!!r && Array.isArray(r.ctrls) && r.rows.length > 0 && r.rows.every(Boolean)); };
  };
}), id);
const withTables = (page) => page.evaluate(() => Object.values(window.__gb.colls.supplier).filter((s) => s.specTables?.length).map((s) => s.id).sort());

test("bản đọc từng NCC: NCC đổi thì chỉ NCC đó đọc lại, danh mục y như dựng từ đầu", async ({ page }) => {
  test.setTimeout(180000);
  await countBuilds(page);
  await captureCats(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const ids = await withTables(page);
  expect(ids.length).toBeGreaterThan(1);
  await expect.poll(async () => Object.keys(await reads(page)).sort()).toEqual(ids);
  const before = await reads(page), key = await savedKey(page), first = await catAt(page, 0);
  const code = key.split("\n")[0];
  for (const id of ids) expect(before[id].startsWith(code + "\n" + id + " ")).toBe(true);
  const changed = ids[0];
  await page.evaluate(async (id) => (await window.claude.use("db")).doc("supplier/" + id).update({ testMark: 1 }), changed);
  await expect.poll(() => savedKey(page)).not.toBe(key);
  await expect.poll(async () => (await reads(page))[changed]).not.toBe(before[changed]);
  const after = await reads(page);
  for (const id of ids.slice(1)) expect(after[id], "NCC không đổi giữ bản đọc cũ").toBe(before[id]);
  expect(await builds(page)).toEqual({ worker: 2, page: 0 });
  // testMark không đổi kết quả đọc: danh mục dựng bằng hai bản đọc cũ + một bản đọc mới phải y như bản dựng từ đầu lúc mở.
  expect(await catAt(page, 1), "y như dựng từ đầu").toBe(first);
});

test("bản đọc từng NCC: NCC bị xoá thì bỏ bản đọc của nó; NCC mới thì thêm", async ({ page }) => {
  test.setTimeout(180000);
  await page.goto("/#dong-co");
  await ready(page);
  const ids = await withTables(page);
  await expect.poll(async () => Object.keys(await reads(page)).sort()).toEqual(ids);
  const gone = ids[ids.length - 1], key = await savedKey(page);
  await page.evaluate(async (id) => {
    const db = await window.claude.use("db"), s = window.__gb.colls.supplier[id];
    window.__gone = s;
    await db.doc("supplier/" + id).delete();
  }, gone);
  await expect.poll(() => savedKey(page)).not.toBe(key);
  await expect.poll(async () => Object.keys(await reads(page)).sort()).toEqual(ids.filter((x) => x !== gone));
  await page.evaluate(async () => (await window.claude.use("db")).doc("supplier/zz-moi").set({ ...window.__gone, id: "zz-moi" }));
  await expect.poll(async () => Object.keys(await reads(page)).sort()).toEqual([...ids.filter((x) => x !== gone), "zz-moi"].sort());
});

test("bản đọc từng NCC hỏng (đúng khoá, sai nội dung): dựng lại từ đầu trong worker, ghi đè bản hỏng", async ({ page }) => {
  test.setTimeout(180000);
  await countBuilds(page);
  await captureCats(page);
  await page.goto("/#dong-co");
  await ready(page);
  const ids = await withTables(page);
  await expect.poll(async () => Object.keys(await reads(page)).length).toBe(ids.length);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  const kept = await catAt(page, 0), key = await savedKey(page);
  // Hai kiểu hỏng: sai dạng (useReads bỏ qua) và đúng dạng nhưng làm build() ném lỗi.
  await putRead(page, ids[0], { rows: [] });
  await putRead(page, ids[1], { rows: [null], ctrls: [[]], gensets: [] });
  expect(await readOk(page, ids[1])).toBe(false);
  await page.evaluate(async () => (await window.claude.use("db")).doc("supplier/zz-khac").set({ id: "zz-khac", name: "zz" }));
  await expect.poll(() => readOk(page, ids[1]), { timeout: 90000 }).toBe(true);
  expect(await readOk(page, ids[0])).toBe(true);
  expect((await builds(page)).page).toBe(0);
  // Trở lại bộ hồ sơ ban đầu: dựng bằng các bản đọc đã ghi lại, y như danh mục dựng từ đầu lúc mở trang.
  const n = (await cats(page)).length;
  await page.evaluate(async () => (await window.claude.use("db")).doc("supplier/zz-khac").delete());
  await expect.poll(() => savedKey(page), { timeout: 90000 }).toBe(key);
  expect(await catAt(page, n)).toBe(kept);
  expect((await builds(page)).page).toBe(0);
});

test("bản đọc từng NCC: mã đổi (deploy) thì không bản đọc cũ nào được dùng, mọi bản ghi lại theo mã mới", async ({ page, context }) => {
  test.setTimeout(180000);
  await captureCats(page);
  await page.goto("/#dong-co");
  await ready(page);
  const ids = await withTables(page);
  await expect.poll(async () => Object.keys(await reads(page)).length).toBe(ids.length);
  const kept = await catAt(page, 0), before = await reads(page);
  const next = fs.readFileSync(new URL("../catalog.js", import.meta.url), "utf8") + "\n// bản deploy sau\n";
  const code = createHash("sha256").update(next).digest("hex");
  await context.route("**/catalog.js", (r) => r.fulfill({ status: 200, contentType: "text/javascript", body: next }));
  await page.reload();
  await ready(page);
  await expect.poll(async () => Object.values(await reads(page)).every((k) => k.startsWith(code + " "))).toBe(true);
  const after = await reads(page);
  for (const id of ids) expect(after[id]).not.toBe(before[id]);
  expect(await catAt(page, 0), "dựng lại bằng mã mới (chỉ khác một dòng chú thích): y như trước").toBe(kept);
});

test("ghi bản đọc từng NCC lỗi (hết hạn mức): danh mục vẫn được lưu, F5 đọc bản lưu không dựng lại", async ({ page, context }) => {
  test.setTimeout(180000);
  // Giả hết hạn mức: mọi put "r:<id>" làm huỷ giao dịch của nó (như QuotaExceededError). Giao dịch danh mục là giao dịch khác.
  const patch = `const __put = IDBObjectStore.prototype.put;
IDBObjectStore.prototype.put = function (v, k) { if (typeof k === "string" && k.startsWith("r:")) { this.transaction.abort(); return; } return __put.call(this, v, k); };
`;
  let served = 0;
  await context.route("**/catalog-worker.js", async (r) => {
    served++;
    const res = await r.fetch();
    await r.fulfill({ response: res, body: patch + (await res.text()) });
  });
  await countBuilds(page);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page), { timeout: 90000 }).not.toBeNull();
  expect(served, "worker đã vá").toBeGreaterThan(0);
  await page.waitForTimeout(2000);
  expect(Object.keys(await reads(page)), "không bản đọc nào ghi được").toEqual([]);
  const first = await rows(page);
  await page.reload();
  await ready(page);
  expect(await builds(page), "lần mở sau đọc bản lưu, không dựng").toEqual({ worker: 0, page: 0 });
  expect(await rows(page)).toEqual(first);
});

test("trang cũ (chỉ gửi suppliers): worker không đọc, không ghi bản đọc từng NCC", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/#dong-co");
  await ready(page);
  await expect.poll(() => savedKey(page)).not.toBeNull();
  await expect.poll(async () => Object.keys(await reads(page)).length).toBeGreaterThan(0);
  const before = await reads(page);
  const born = await page.evaluate(() => new Promise((res) => {
    const o = indexedDB.open("genbid-catalog");
    o.onsuccess = () => { const g = o.result.transaction("built").objectStore("built").get("born"); g.onsuccess = () => { o.result.close(); res(g.result); }; };
  }));
  const key = await savedKey(page);
  await page.evaluate(([born, key]) => new Promise((res) => {
    const w = new Worker("/catalog-worker.js");
    const sups = Object.values(window.__gb.colls.supplier).map((s) => ({ ...s, specTables: [...(s.specTables || [])].reverse() }));
    w.onmessage = () => { w.postMessage({ save: { key, born } }); setTimeout(res, 2000); };
    w.postMessage({ suppliers: sups });
  }), [born, key]);
  expect(await reads(page)).toEqual(before);
});
