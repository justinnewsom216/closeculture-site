// Admin only. GET: every client with a summary. GET ?e=email: one client's full data.
// POST: add or change a client's coaching room, action items, call reviews and next call.
import { getJSON, setJSON } from "../lib/store.mjs";
import { getSession, json, normEmail } from "../lib/session.mjs";
import { adminEmails } from "../lib/products.mjs";
import { SCRIPT_REPORT } from "../lib/script-report.mjs";
import { COURSES } from "../lib/portal-courses.mjs";
import { loadData, saveData, clean, cleanLink, weekOf, rid, LIMITS } from "../lib/portal.mjs";
import { CLIENT_DOCS, clientFolderFor } from "../lib/client-docs.mjs";
const clientFor = (email) => { const f = clientFolderFor(email); return f && CLIENT_DOCS[f] ? { folder: f, ...CLIENT_DOCS[f] } : null; };

const ROOM_TYPES = ["recap", "video", "recording", "doc", "note"];
// Which portal section a post shows in. Older posts with no section show in the coaching room.
const SECTIONS = ["coaching", "offer", "docs", "calls", "demos"];
const MAX_FILE = 4 * 1024 * 1024;
const FILE_TYPES = /^(application\/pdf|image\/(png|jpe?g|gif|webp)|text\/plain|text\/csv|application\/(msword|vnd\.openxmlformats-officedocument\.[a-z.]+|vnd\.ms-excel|vnd\.ms-powerpoint))$/;
const FILE_EXT = /\.(pdf|png|jpe?g|gif|webp|txt|csv|docx?|xlsx?|pptx?)$/i;

export default async (req) => {
  const s = await getSession(req);
  if (!s || !adminEmails((k) => process.env[k]).includes(s.e)) return json({ ok: false }, 403);
  const url = new URL(req.url);
  const idx = (await getJSON("portal:clients")) || [];

  // Course videos: one link per lesson, saved without a deploy.
  if (url.searchParams.get("videos") === "1") {
    const videos = (await getJSON("portal:videos")) || {};
    if (req.method === "GET") return json({ ok: true, videos });
    let vb = {};
    try { vb = await req.json(); } catch { return json({ ok: false }, 400); }
    const lesson = String(vb.lesson || "");
    if (!COURSES.some((c) => c.lessons.includes(lesson))) return json({ ok: false, message: "That lesson doesn't exist." }, 400);
    const link = cleanLink(vb.link);
    if (link === null) return json({ ok: false, message: "Paste a link that starts with https://" }, 400);
    if (link) videos[lesson] = link; else delete videos[lesson];
    await setJSON("portal:videos", videos);
    return json({ ok: true, videos });
  }

  // Add a client before they've signed in, so you can set up their room.
  if (req.method === "POST" && url.searchParams.get("add") === "1") {
    let ab = {};
    try { ab = await req.json(); } catch { return json({ ok: false }, 400); }
    const em = normEmail(ab.email);
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) return json({ ok: false, message: "Enter a valid email." }, 400);
    if (!idx.includes(em)) { idx.push(em); await setJSON("portal:clients", idx); }
    const rec = (await getJSON("portal:user:" + em)) || { email: em, done: {}, firstSeen: 0, lastSeen: 0 };
    const nm = clean(ab.name, 80);
    if (nm) { rec.name = nm; rec.nameSet = true; }
    await setJSON("portal:user:" + em, rec);
    return json({ ok: true, email: em });
  }

  if (req.method === "GET" && !url.searchParams.get("e")) {
    const week = weekOf();
    const clients = [];
    for (const email of idx) {
      const rec = await getJSON("portal:user:" + email);
      if (!rec) continue;
      const d = await loadData(email);
      const weeks = Object.keys(d.numbers).sort();
      clients.push({
        email, name: rec.name || "", tracks: rec.tracks || ["rep"], removed: !!rec.removedAt, done: rec.done || {}, lastSeen: rec.lastSeen || 0, firstSeen: rec.firstSeen || 0,
        checkinThisWeek: d.checkins.some((c) => c.week === week),
        lastCheckin: d.checkins[0] ? d.checkins[0].at : 0,
        lastNumbers: weeks.length ? { week: weeks[weeks.length - 1], ...d.numbers[weeks[weeks.length - 1]] } : null,
        callsWaiting: d.calls.filter((c) => !c.review).length,
        openActions: d.actions.filter((a) => !a.done).length,
        nextCall: d.nextCall,
      });
    }
    clients.sort((a, b) => b.lastSeen - a.lastSeen);
    return json({ ok: true, week, clients, scriptReport: SCRIPT_REPORT });
  }

  const email = normEmail(url.searchParams.get("e"));
  if (!idx.includes(email)) return json({ ok: false, message: "That client hasn't signed in to the portal yet." }, 404);
  const d = await loadData(email);
  if (req.method === "GET") {
    const rec = (await getJSON("portal:user:" + email)) || {};
    return json({ ok: true, email, name: rec.name || "", tracks: rec.tracks || ["rep"], week: weekOf(), done: rec.done || {}, lastSeen: rec.lastSeen || 0, data: d, client: clientFor(email) });
  }
  if (req.method !== "POST") return json({ ok: false }, 405);

  let b = {};
  try { b = await req.json(); } catch { return json({ ok: false }, 400); }
  const bad = (message) => json({ ok: false, message }, 400);

  if (b.action === "setName") {
    const rec = (await getJSON("portal:user:" + email)) || { email, done: {} };
    rec.name = clean(b.name, 80);
    rec.nameSet = !!rec.name;
    await setJSON("portal:user:" + email, rec);
    return json({ ok: true, name: rec.name, data: d });
  }

  switch (b.action) {
    case "roomAdd": {
      const type = ROOM_TYPES.includes(b.type) ? b.type : "note";
      const link = cleanLink(b.link);
      if (link === null) return bad("Links need to start with https://");
      const title = clean(b.title, LIMITS.title);
      const body = clean(b.body, LIMITS.long);
      if (!title) return bad("Add a title.");
      let file = null;
      if (b.file && b.file.data) {
        const name = clean(b.file.name, 120) || "file";
        const ftype = String(b.file.type || "application/octet-stream").slice(0, 100);
        if (!FILE_TYPES.test(ftype) && !FILE_EXT.test(name)) return bad("That file type isn't supported. Use PDF, Word, Excel, PowerPoint, an image or a text file.");
        const data = String(b.file.data);
        if (!/^[A-Za-z0-9+/=]+$/.test(data)) return bad("That file didn't upload correctly. Try again.");
        const size = Math.floor((data.length * 3) / 4);
        if (size > MAX_FILE) return bad("That file is over 4 MB. Share it as a Google Drive link instead.");
        const fid = rid() + rid();
        await setJSON("portal:file:" + fid, { owner: email, name, type: ftype, size, data, at: Date.now() });
        file = { id: fid, name, type: ftype, size };
      }
      if (!body && !link && !file) return bad("Add some text, a link or a file.");
      const section = SECTIONS.includes(b.section) ? b.section : "coaching";
      d.room.unshift({ id: rid(), at: Date.now(), type, title, body, link, file, section, pin: !!b.pin });
      d.room = d.room.slice(0, LIMITS.list);
      break;
    }
    case "roomEdit": {
      const x = d.room.find((r) => r.id === b.id);
      if (!x) return bad("That post is gone. Refresh the page.");
      if (b.section !== undefined) x.section = SECTIONS.includes(b.section) ? b.section : "coaching";
      if (b.pin !== undefined) x.pin = !!b.pin;
      if (b.up || b.down) {
        const i = d.room.indexOf(x), j = b.up ? i - 1 : i + 1;
        if (j >= 0 && j < d.room.length) { d.room[i] = d.room[j]; d.room[j] = x; }
      }
      break;
    }
    case "itemReply": {
      const x = d.room.find((r) => r.id === b.id);
      if (!x) return bad("That post is gone. Refresh the page.");
      const link = cleanLink(b.link);
      if (link === null) return bad("Links need to start with https://");
      const text = clean(b.text, LIMITS.long);
      if (!text && !link) return bad("Write a reply or paste a link.");
      x.replies = (x.replies || []).concat([{ id: rid(), at: Date.now(), from: "coach", text, link }]).slice(-50);
      break;
    }
    case "roomDelete": {
      const gone = d.room.find((x) => x.id === b.id);
      if (gone && gone.file) await setJSON("portal:file:" + gone.file.id, { deleted: true });
      d.room = d.room.filter((x) => x.id !== b.id);
      break;
    }
    case "actionAdd": {
      const text = clean(b.text, 300);
      if (!text) return bad("Write the action item.");
      d.actions.unshift({ id: rid(), at: Date.now(), text, done: false, doneAt: null });
      d.actions = d.actions.slice(0, LIMITS.list);
      break;
    }
    case "actionDelete":
      d.actions = d.actions.filter((x) => x.id !== b.id);
      break;
    case "review": {
      const c = d.calls.find((x) => x.id === b.id);
      if (!c) return bad("That call is gone. Refresh the page.");
      const text = clean(b.text, LIMITS.long);
      c.review = text ? { text, at: Date.now() } : null;
      break;
    }
    case "nextCall": {
      const link = cleanLink(b.link);
      if (link === null) return bad("Links need to start with https://");
      const at = b.at ? new Date(b.at) : null;
      if (at && isNaN(at)) return bad("Pick a date and time.");
      d.nextCall = at || link ? { at: at ? at.toISOString() : "", link: link || "", note: clean(b.note, 200) } : null;
      break;
    }
    default:
      return bad("Unknown action.");
  }
  await saveData(email, d);
  return json({ ok: true, data: d });
};

export const config = { path: "/api/portal/admin" };
