// Pending "Lấy lại tệp" requests for the Windows HSMT worker, read straight from Supabase so the
// worker does not depend on GitHub's cron (which can skip runs). Same token as /api/ingest.
// ?kind=sync answers whether a Sync is waiting for the worker instead, ?kind=analysis lists the
// "Phân tích" requests from the page, ?kind=all returns all three for the local bot, and
// ?kind=docs&coll=<c> returns the documents the worker reads.
import { SB_URL } from "./_supabase.js";
import { authorized } from "./ingest.js";
import { sandboxOn, tick, background } from "./_sandbox.js";
import { queryOf as stdQueryOf, rowOf as stdRowOf } from "./specstd.js";

const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;
// tracked travels without notes and bid prices: those stay on the web.
const READABLE = new Set(["feed", "seen", "manual", "tracked", "deleted", "analysis", "hsmt", "hsmttext", "notice", "analysisreq", "hsmtreq", "bidders", "portalids", "translationreq", "comparereq", "translation", "compare", "hsdtreq", "hsdt", "tlktreq", "tlkt", "supplier", "supexcl", "rowok", "rowflags", "supdeleted", "supplierreq", "suppliermatch", "configreq", "configmatch", "findreq", "findmatch", "specreq", "specmatch", "bidhist", "bidpricereq", "bidprice", "bcdg", "lamro", "reqtext", "investor", "investorround"]);

// ids: only these documents (a list of at most ~100, for a bot that keeps its own copy); cols: e.g. "id,updated_at".
async function docs(coll, id, { ids, cols = "id,data" } = {}) {
  const out = [];
  const only = ids ? `&id=in.(${encodeURIComponent(ids.map((x) => `"${x.replace(/["\\]/g, "\\$&")}"`).join(","))})` : "";
  for (let from = 0; ; from += 1000) {
    const q = `${SB_URL}/rest/v1/docs?coll=eq.${coll}${id ? `&id=eq.${encodeURIComponent(id)}` : ""}${only}&select=${cols}&order=id`;
    const r = await fetch(q, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, Range: `${from}-${from + 999}` } });
    if (!r.ok) throw new Error(`read ${r.status}`);
    const page = await r.json();
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

export default async function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  if (!authorized(req)) return res.status(401).json({ error: "unauthorized" });
  res.setHeader("Cache-Control", "no-store");
  // ?kind=stamps&coll=<c>: [{ id, updated_at }] of every document, so a bot that keeps a copy on disk
  // (suppliers/doc-cache.mjs) reads only the new or changed ones with ?kind=docs&coll=<c>&ids=a,b (Supabase egress).
  if (req.query?.kind === "docs" || req.query?.kind === "stamps") {
    const coll = String(req.query.coll || "");
    if (!READABLE.has(coll)) return res.status(400).json({ error: "coll" });
    const ids = req.query.ids ? String(req.query.ids).split(",").filter(Boolean) : null;
    if (ids && (!ids.length || ids.length > 100)) return res.status(400).json({ error: "ids" });
    try {
      let rows = req.query.kind === "stamps" ? await docs(coll, "", { cols: "id,updated_at" }) : await docs(coll, req.query.id ? String(req.query.id) : "", { ids });
      // A supplier deleted on the web (supdeleted/<id>) is skipped by every bot too (Khoa, 2026-11-02).
      // A supplier excluded on the web (supexcl/<id> {on:true}) is skipped by every bot too (Khoa, 2026-11-11).
      if (coll === "supplier") {
        const [del, exc] = await Promise.all([docs("supdeleted", "", { cols: "id" }), docs("supexcl", "", { cols: "id,data" })]);
        const gone = new Set([...del.map((d) => d.id), ...exc.filter((d) => d.data?.on === true).map((d) => d.id)]);
        rows = rows.filter((d) => !gone.has(d.id));
      }
      return res.json(coll === "tracked" && req.query.kind === "docs" ? rows.map((d) => ({ id: d.id, data: Object.fromEntries(Object.entries(d.data || {}).filter(([k]) => !["note", "bidPrice"].includes(k))) })) : rows);
    } catch (e) { return res.status(502).json({ error: e.message }); }
  }
  // ?kind=specstd-meta[&head=1]: dấu phiên bản chung của bản chuẩn (spec_std meta:current, suppliers/spec-stamp.mjs) cho bot
  // (suppliers/stamp-gate.mjs, Q1 bước 5). Cùng ingest token; đọc bằng khoá dịch vụ như kind=docs. Chưa có dấu → null.
  // ?kind=specstd&part=engine&fields=a,b[&has=a][&sup=1][&vote=1][&from=N]: doc bản chuẩn cho bot (suppliers/std-engine.mjs remoteSource,
  // Gợi ý cấu hình đọc bản chuẩn sau cờ GENBID_STD_ENGINE). CÙNG luật truy vấn / cắt mục với api/specstd.js của trang (queryOf,
  // rowOf), đọc bằng khoá dịch vụ như kind=docs; trang 1000 dòng theo id.
  // `full=1` CHỈ cho part=controller (việc C bước 2, suppliers/std-ctl.mjs, cờ GENBID_STD_CTL): chấm yêu cầu BĐK cần `raw` (câu
  // trích) + `src` của từng giá trị. Part khác xin full → 400 (bot động cơ không cần; giữ egress như cũ).
  if (req.query?.kind === "specstd") {
    const q = stdQueryOf(req.query);
    if (q.error) return res.status(400).json({ error: q.error });
    if (q.full && q.part !== "controller") return res.status(400).json({ error: "full" });
    try {
      const r = await fetch(`${SB_URL}/rest/v1/spec_std?${q.qs}`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, Range: q.range } });
      if (!r.ok) throw new Error(`read ${r.status}`);
      const rows = await r.json();
      if (!Array.isArray(rows)) throw new Error("read body");
      return res.json(rows.map((x) => stdRowOf(x, q.fields, q.full, q.sup, q.vote)));
    } catch (e) { return res.status(502).json({ error: e.message }); }
  }
  if (req.query?.kind === "specstd-meta") {
    const sel = req.query.head === "1" ? "state:data->state,at:data->at,commit:data->commit" : "data";
    try {
      const r = await fetch(`${SB_URL}/rest/v1/spec_std?select=${sel}&id=eq.meta:current`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } });
      if (!r.ok) throw new Error(`read ${r.status}`);
      const x = (await r.json())[0];
      return res.json(!x ? null : "data" in x ? x.data ?? null : { state: x.state ?? null, at: x.at ?? null, commit: x.commit ?? null });
    } catch (e) { return res.status(502).json({ error: e.message }); }
  }
  try {
    // ?kind=all: everything the local bot polls for, in one call (files, analysis, sync).
    // The dates of every request type are read in one Supabase request (each request is a line of Supabase's log
    // ingestion, and this runs every 15 s); only the pending rows are then read whole.
    if (req.query?.kind === "all") {
      // beat=0: the bot (GenBid-Bot.ps1) wrote the heartbeat less than 30 seconds ago; the page waits 1 minute before
      // saying the PC is off. Without beat (an older bot) the heartbeat is written every poll, as before.
      // With a heartbeat (about once a minute) the bot also gets Cấu hình hệ thống (settings/ai, superadmin; Khoa 2026-11-13)
      // and reports its API spend (?api=<json>), which the page shows there.
      // host=sandbox: the bot in the Vercel Sandbox (bot/sandbox/start-bot.sh), started only while no PC is on (Khoa 2026-11-17).
      const beat = req.query.beat !== "0";
      const sandbox = req.query.host === "sandbox";
      // A PC that comes back while the sandbox bot is still on gets nothing, so the two never take the same request:
      // the sandbox finishes and api/_sandbox.js tick() stops it once it is idle. Read only when the sandbox is set up.
      const on = sandboxOn();
      // schedule.last: the last scheduled Sync of any machine (synclog/current.slot, "yyyy-MM-dd HH:mm" in Vietnam time), so a
      // machine that comes back on does not run that slot again (GenBid-Bot.ps1; Khoa 2026-11-18: the sandbox Syncs on schedule too).
      // A failed Sync (ok: false) does not count: another machine may still run that slot (Khoa 2026-11-24).
      const [marks, settings, sbx, synclog] = await Promise.all([pendingMarks(), beat ? aiSettings() : undefined, !sandbox && on ? botDoc("sandbox", "botstatus", UNREAD) : null, beat ? botDoc("current", "synclog") : null]);
      const pending = hasPending(marks);
      // apiOthers: what the other machines spent on the shared API key (Windows PCs, sandbox), for the bot's budget.
      const apiOthers = beat ? await heartbeat(req.query.running, req.query.api, sandbox ? "sandbox" : "pc", pending) : null;
      const extra = { ...(settings !== undefined ? { settings } : {}), ...(apiOthers ? { apiOthers } : {}), ...(synclog?.slot && synclog.ok !== false ? { schedule: { last: String(synclog.slot) } } : {}) };
      // Each heartbeat of the sandbox bot decides whether the sandbox stops (idle, or a PC is back) or gets more time.
      if (beat && sandbox && on) await background(sandboxTick(req.query.running === "1", pending));
      // R021: botstatus/sandbox không đọc được (sandbox đang bật) thì PC cũng nhường lượt này, kẻo hai máy nhận cùng việc.
      if (sbx === UNREAD || (sbx && fresh(sbx.lastPollAt, 2 * 60e3))) return res.json({ files: [], analysis: [], sync: { pending: false, requestedAt: null, mode: "" }, translation: [], compare: [], hsdt: [], tlkt: [], supplier: [], config: [], find: [], bidprice: [], spec: [], yieldTo: "sandbox", ...extra });
      const [files, analysis, sync, translation, compare, hsdt, tlkt, supplier, config, find, bidprice, spec] = await Promise.all([fileReqs(marks), analysisReqs(marks), syncReq(marks), reqsOf("translationreq", marks), reqsOf("comparereq", marks), reqsOf("hsdtreq", marks), reqsOf("tlktreq", marks), reqsOf("supplierreq", marks), reqsOf("configreq", marks), reqsOf("findreq", marks), reqsOf("bidpricereq", marks), reqsOf("specreq", marks)]);
      return res.json({ files, analysis, sync, translation, compare, hsdt, tlkt, supplier, config, find, bidprice, spec, ...extra });
    }
    // ?kind=bots: the state api/_sandbox.js decides on (to look at by hand). Writes nothing.
    if (req.query?.kind === "bots") {
      const [marks, pc, sbx, busy] = await Promise.all([pendingMarks(), botDoc("pc"), botDoc("sandbox"), botDoc("sandboxbusy")]);
      return res.json({ pending: hasPending(marks), pc: pc || null, sandbox: sbx || null, sandboxBusyAt: busy?.at || null });
    }
    // ?kind=analysis: tenders whose "Phân tích" button was pressed on the web (analysisreq/<key>).
    if (req.query?.kind === "analysis") return res.json(await analysisReqs());
    // ?kind=translation / ?kind=compare: "Tạo bản tiếng Anh" and "Đối chiếu" pressed on the web.
    if (req.query?.kind === "translation") return res.json(await reqsOf("translationreq"));
    if (req.query?.kind === "compare") return res.json(await reqsOf("comparereq"));
    if (req.query?.kind === "hsdt") return res.json(await reqsOf("hsdtreq"));
    if (req.query?.kind === "tlkt") return res.json(await reqsOf("tlktreq"));
    if (req.query?.kind === "supplier") return res.json(await reqsOf("supplierreq"));
    if (req.query?.kind === "config") return res.json(await reqsOf("configreq"));
    if (req.query?.kind === "find") return res.json(await reqsOf("findreq"));
    // ?kind=spec: Tìm Thông Số of a supplier (specreq/<supplier id>, run by config-bot.mjs run).
    if (req.query?.kind === "spec") return res.json(await reqsOf("specreq"));
    // ?kind=bidprice: "Gợi ý giá đấu" (suppliers/bidprice-bot.mjs, run by config-bot.mjs run).
    if (req.query?.kind === "bidprice") return res.json(await reqsOf("bidpricereq"));
    // ?kind=sync: the page's Sync button asked the worker to search muasamcong (syncreq/current).
    if (req.query?.kind === "sync") return res.json(await syncReq());
    res.json(await fileReqs());
  } catch (e) { res.status(502).json({ error: e.message }); }
}

// The bot's poll doubles as a heartbeat (botstatus/current), so the page can tell when the Windows PC is off.
// api: the bot's API key spend this period, {spent, since, switchAt, exhausted} (GenBid-Bot.ps1 Get-ApiBudget).
// host "pc" also writes botstatus/pc, "sandbox" botstatus/sandbox, and botstatus/sandboxbusy while it has work (requests
// waiting or a worker running): api/_sandbox.js stops the sandbox after a while without work, or once a PC is on.
// Sandbox on (SANDBOX_WAKE=1) or not, the same rows are written, so turning it on later needs no other change.
async function sandboxTick(running, pending) {
  const now = new Date().toISOString();
  const [pc, busy] = await Promise.all([botDoc("pc"), botDoc("sandboxbusy")]);
  return tick({ pending, pc, sandbox: { lastPollAt: now, running }, sandboxBusyAt: running || pending ? now : busy?.at || null });
}
// Every machine keeps its own spend book (.anthropic-api-spend.jsonl) of the one API key: each heartbeat also writes
// botstatus/api-<machine> {own, since, fixAt, exhausted} (sandbox: api-sandbox), and gets back what the others spent
// in the same period (apiOthersOf), which the bot adds to its own book (Khoa 17/11/2026: the books were split in two).
// Returns { usd, exhausted, since, fixAt } or null (no API key, older bot, unreadable).
async function heartbeat(running, api, host = "pc", pending = false) {
  const at = new Date().toISOString();
  const data = { lastPollAt: at, running: running === "1", host };
  const a = apiOf(api);
  if (a) data.api = a;
  const row = (id, d) => ({ coll: "botstatus", id, data: d, updated_at: at });
  const rows = [row("current", data), row(host, { lastPollAt: at, running: data.running })];
  if (host === "sandbox" && (data.running || pending)) rows.push(row("sandboxbusy", { at }));
  const me = a && a.own != null ?`api-${host === "sandbox" ? "sandbox" : a.id || "pc"}` : null;
  // exhausted of the row is this machine's own (the others' come back to it through apiOthers, not round again).
  if (me) rows.push(row(me, { own: a.own, since: a.since, fixAt: a.fixAt, exhausted: a.ownExhausted, at }));
  const [, list] = await Promise.all([
    fetch(`${SB_URL}/rest/v1/docs`, {
      method: "POST",
      headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    }).catch(() => {}),
    me ? fetch(`${SB_URL}/rest/v1/docs?coll=eq.botstatus&id=like.api-*&select=id,data&order=id`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } })
      .then((r) => (r.ok ? r.json() : null)).catch(() => null) : null,
  ]);
  return me && Array.isArray(list) ? apiOthersOf(list, me, a) : null;
}
// The others' spend in the same period (same reset day: `since` compared by date, a PC and the sandbox are in other
// time zones) and after the same hand correction (fixAt): rows of another period or correction are what that machine
// spent before, already in the corrected number.
export function apiOthersOf(list, me, a) {
  let usd = 0, exhausted = false;
  for (const d of list) {
    const o = d?.data;
    if (!o || d.id === me || String(o.since || "").slice(0, 10) !== a.since.slice(0, 10) || String(o.fixAt || "") !== a.fixAt) continue;
    usd += Number(o.own) || 0;
    if (o.exhausted === true) exhausted = true;
  }
  return { usd: Math.round(usd * 100) / 100, exhausted, since: a.since, fixAt: a.fixAt };
}
// botstatus/<id>.data (or <coll>/<id>), or null (missing or unreadable: never stops a poll).
// onError: what a failed read returns (default null; UNREAD where "unknown" must not read as "missing").
const UNREAD = Symbol("unread");
async function botDoc(id, coll = "botstatus", onError = null) {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/docs?coll=eq.${coll}&id=eq.${id}&select=data`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } });
    return r.ok ? ((await r.json())[0]?.data ?? null) : onError;
  } catch { return onError; }
}
export const fresh = (iso, ms, now = Date.now()) => !!iso && now - new Date(iso).getTime() < ms;
export const anyPending = async () => hasPending(await pendingMarks());
const hasPending = (marks) => Object.values(marks || {}).some((list) => list.some((m) => pendingOf({ data: m })));
function apiOf(text) {
  let j; try { j = JSON.parse(String(text || "")); } catch { return null; }
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 && Number(v) < 1e6 ? Math.round(Number(v) * 100) / 100 : null);
  if (!j || n(j.spent) === null) return null;
  const since = String(j.since || "").slice(0, 40);
  // own: this machine's book alone (no hand correction, no other machine); id: the machine (a bot older than 17/11 sends neither).
  const id = /^[A-Za-z0-9_-]{1,40}$/.test(String(j.id || "")) ? String(j.id) : "";
  const own = j.own === undefined ? null : n(j.own);
  return { spent: n(j.spent), since, switchAt: n(j.switchAt), exhausted: j.exhausted === true, key: j.key !== false,
    ...(own !== null ? { own, ownExhausted: j.ownExhausted === true, id, fixAt: String(j.fixAt || "").slice(0, 40) } : {}) };
}
// settings/ai: { use: { analysis, config, bidprice, compare: "api" | "plan" }, switchAtUsd, spent: { usd, at } }, or null.
async function aiSettings() {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/docs?coll=eq.settings&id=eq.ai&select=data`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } });
    return r.ok ? ((await r.json())[0]?.data ?? null) : undefined;
  } catch { return undefined; }
}
const pendingOf = (d) => d.data?.requestedAt && (d.data.doneAt || "") < d.data.requestedAt;
// The pending requests of a collection, whole. The bot polls every 15 s and nearly every row is already done, so
// list only the two dates first and read the whole rows of the pending ones (Supabase egress: ~20 KB a poll before).
const ALL_REQ = ["hsmtreq", "analysisreq", "syncreq", "translationreq", "comparereq", "hsdtreq", "tlktreq", "supplierreq", "configreq", "findreq", "bidpricereq", "specreq"];
// { coll: [{ id, requestedAt, doneAt, mode }] } for these collections, in as few requests as the rows allow (1000 a page).
async function marksOf(colls) {
  const out = Object.fromEntries(colls.map((c) => [c, []]));
  for (let from = 0; ; from += 1000) {
    const r = await fetch(`${SB_URL}/rest/v1/docs?coll=in.(${colls.join(",")})&select=coll,id,requestedAt:data->>requestedAt,doneAt:data->>doneAt,mode:data->>mode&order=coll,id`,
      { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, Range: `${from}-${from + 999}` } });
    if (!r.ok) throw new Error(`read ${r.status}`);
    const page = await r.json();
    for (const { coll, ...m } of page) out[coll]?.push(m);
    if (page.length < 1000) return out;
  }
}
// The bot's poll (every 15 s) needs only the pending requests, but listing the dates of every request row was ~13 KB
// (2 KB gzipped) a poll, growing with the tenders: up to ~2.2 GB a month of Supabase egress. The view
// public.pending_requests (web/supabase/pending-requests.sql, run once in the SQL editor) returns only the pending rows,
// and syncreq/current always, in the shape marksOf() gives. Until it exists (PostgREST answers 404), the poll lists every
// row as before. Anything else than a list from the view (missing, no right, an error, a network failure) must not stop
// the bot either: the poll lists every row, and the view is left alone for 10 minutes so a poll stays one request.
let viewSkipUntil = 0;
async function pendingMarks() {
  if (Date.now() >= viewSkipUntil) {
    let why;
    try {
      const r = await fetch(`${SB_URL}/rest/v1/pending_requests?select=coll,id,requestedAt,doneAt,mode&order=coll,id`, { headers: { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` } });
      const rows = r.ok ? await r.json() : null;
      if (Array.isArray(rows) && rows.every((m) => m && typeof m.coll === "string" && typeof m.id === "string")) {
        const out = Object.fromEntries(ALL_REQ.map((c) => [c, []]));
        for (const { coll, ...m } of rows) out[coll]?.push(m);
        return out;
      }
      why = r.ok ? "not a list" : `HTTP ${r.status}`;
    } catch (e) { why = e.message; }
    viewSkipUntil = Date.now() + 10 * 60e3;
    console.warn(`pending_requests: ${why}; listing every request for 10 minutes`);
  }
  return marksOf(ALL_REQ);
}
// all: marksOf() already read for several collections (?kind=all); otherwise this collection's are read here.
async function pendingDocs(coll, all) {
  const sb = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` };
  const marks = (all || await marksOf([coll]))[coll] || [];
  const ids = marks.filter((m) => pendingOf({ data: m })).map((m) => m.id);
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const list = ids.slice(i, i + 50).map((id) => `"${id.replace(/["\\]/g, "\\$&")}"`).join(",");
    const r = await fetch(`${SB_URL}/rest/v1/docs?coll=eq.${coll}&id=in.(${encodeURIComponent(list)})&select=id,data&order=id`, { headers: sb });
    if (!r.ok) throw new Error(`read ${r.status}`);
    out.push(...await r.json());
  }
  return out.filter(pendingOf);
}
const byRequested = (a, b) => a.requestedAt.localeCompare(b.requestedAt);
async function fileReqs(marks) {
  return (await pendingDocs("hsmtreq", marks))
    .map((d) => ({ notifyNo: d.data.notifyNo || d.id, key: d.id, sourceUrl: d.data.sourceUrl, bidName: d.data.bidName, requestedAt: d.data.requestedAt }))
    .sort(byRequested);
}
async function analysisReqs(marks) {
  return (await pendingDocs("analysisreq", marks))
    .map((d) => ({ key: d.id, notifyNo: d.data.notifyNo || d.id, requestedAt: d.data.requestedAt }))
    .sort(byRequested);
}
// Translation and comparison requests: [{ key, notifyNo, requestedAt, ...request fields }] (comparereq carries
// the uploaded HSDT files as scratch paths, and the pasted text).
async function reqsOf(coll, marks) {
  return (await pendingDocs(coll, marks)).map((d) => ({ ...d.data, key: d.id, notifyNo: d.data.notifyNo || d.id })).sort(byRequested);
}
async function syncReq(marks) {
  const d = marks ? marks.syncreq?.find((m) => m.id === "current") || {} : (await docs("syncreq", "current"))[0]?.data || {};
  return { pending: !!d.requestedAt && (d.doneAt || "") < d.requestedAt, requestedAt: d.requestedAt || null, mode: d.mode || "" };
}
