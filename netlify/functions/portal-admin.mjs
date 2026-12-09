// Admin only. GET: every client with a summary. GET ?e=email: one client's full data.
// POST: add or change a client's coaching room, action items, call reviews and next call.
import { getJSON, setJSON } from "../lib/store.mjs";
import { getSession, json, normEmail } from "../lib/session.mjs";
import { adminEmails } from "../lib/products.mjs";
import { SCRIPT_REPORT } from "../lib/script-report.mjs";
import { COURSES } from "../lib/portal-courses.mjs";
import { loadData, saveData, clean, cleanLink, weekOf, rid, LIMITS } from "../lib/portal.mjs";

const ROOM_TYPES = ["recap", "video", "recording", "doc", "note"];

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
    return json({ ok: true, email, name: rec.name || "", tracks: rec.tracks || ["rep"], week: weekOf(), done: rec.done || {}, lastSeen: rec.lastSeen || 0, data: d });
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
      if (!body && !link) return bad("Add some text or a link.");
      d.room.unshift({ id: rid(), at: Date.now(), type, title, body, link });
      d.room = d.room.slice(0, LIMITS.list);
      break;
    }
    case "roomDelete":
      d.room = d.room.filter((x) => x.id !== b.id);
      break;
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
