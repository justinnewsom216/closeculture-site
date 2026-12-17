// The signed-in client's own portal data: check-ins, numbers, call reviews, coaching room, action items.
import { getSession, json } from "../lib/session.mjs";
import { loadData, saveData, clean, cleanLink, num, weekOf, rid, LIMITS, touchClient, saveUpload, notifyCoach } from "../lib/portal.mjs";
import { getJSON, setJSON } from "../lib/store.mjs";
import { adminEmails } from "../lib/products.mjs";

const NUM_FIELDS = ["conversations", "booked", "shows", "closes", "cash"];

export default async (req) => {
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return json({ ok: false }, 401);
  // Admins can look at a client's portal exactly as the client sees it, read only.
  const as = new URL(req.url).searchParams.get("as");
  if (as && req.method === "GET") {
    if (!adminEmails((k) => process.env[k]).includes(s.e)) return json({ ok: false }, 403);
    const em = String(as).trim().toLowerCase();
    const idx = (await getJSON("portal:clients")) || [];
    if (!idx.includes(em)) return json({ ok: false, message: "That client isn't on your list." }, 404);
    const rec = (await getJSON("portal:user:" + em)) || {};
    return json({ ok: true, email: em, name: rec.name || "", week: weekOf(), data: await loadData(em), viewAs: true });
  }
  const d = await loadData(s.e);

  if (req.method === "GET") {
    const rec = (await getJSON("portal:user:" + s.e)) || {};
    return json({ ok: true, email: s.e, name: rec.name || "", week: weekOf(), data: d });
  }
  if (req.method !== "POST") return json({ ok: false }, 405);

  let b = {};
  try { b = await req.json(); } catch { return json({ ok: false, message: "Something went wrong. Try again." }, 400); }
  const bad = (message) => json({ ok: false, message }, 400);
  let note = null;

  switch (b.action) {
    case "checkin": {
      const c = { id: rid(), at: Date.now(), week: weekOf(), wins: clean(b.wins, LIMITS.text), stuck: clean(b.stuck, LIMITS.text), cover: clean(b.cover, LIMITS.text) };
      const score = num(b.score, 10);
      if (score === undefined) return bad("Rate your week from 1 to 10.");
      c.score = score;
      if (!c.wins && !c.stuck && !c.cover) return bad("Fill in at least one answer.");
      d.checkins.unshift(c);
      d.checkins = d.checkins.slice(0, LIMITS.list);
      break;
    }
    case "numbers": {
      const week = String(b.week || "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(week) || week > weekOf()) return bad("Pick a week.");
      const row = {};
      for (const f of NUM_FIELDS) {
        const v = num(b[f]);
        if (v === undefined) return bad("Use plain numbers, like 12 or 2500.");
        if (v !== null) row[f] = v;
      }
      if (!Object.keys(row).length) delete d.numbers[week];
      else d.numbers[week] = { ...row, at: Date.now() };
      break;
    }
    case "call": {
      const link = cleanLink(b.link);
      if (link === null) return bad("Paste a link that starts with https://");
      const title = clean(b.title, LIMITS.title) || "Call sent " + new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/New_York" });
      if (!link) return bad("Paste the recording link.");
      d.calls.unshift({ id: rid(), at: Date.now(), title, link, notes: clean(b.notes, LIMITS.text), review: null });
      d.calls = d.calls.slice(0, LIMITS.list);
      break;
    }
    case "toggleAction": {
      const a = d.actions.find((x) => x.id === b.id);
      if (!a) return bad("That item is gone. Refresh the page.");
      a.done = !!b.done;
      a.doneAt = a.done ? Date.now() : null;
      break;
    }
    case "itemDone": {
      const x = d.room.find((r) => r.id === b.id);
      if (!x) return bad("That item is gone. Refresh the page.");
      x.done = b.done ? { at: Date.now() } : null;
      if (b.done) note = ["marked something done", x.title];
      break;
    }
    case "itemSend": {
      const x = d.room.find((r) => r.id === b.id);
      if (!x) return bad("That item is gone. Refresh the page.");
      const link = cleanLink(b.link);
      if (link === null) return bad("Links need to start with https://");
      const text = clean(b.text, LIMITS.long);
      const up = await saveUpload(s.e, b.file);
      if (up.error) return bad(up.error);
      if (!text && !link && !up.file) return bad("Write a note, paste a link or attach a file.");
      x.replies = (x.replies || []).concat([{ id: rid(), at: Date.now(), from: "client", text, link, file: up.file }]).slice(-50);
      note = ["sent you work on " + x.title, [text, link, up.file ? "File: " + up.file.name : ""].filter(Boolean).join("\n")];
      break;
    }
    default:
      return bad("Unknown action.");
  }
  if (b.action === "call") note = ["sent a call for review", clean(b.link, LIMITS.link)];
  if (b.action === "checkin") note = ["sent their weekly check-in", ""];
  await saveData(s.e, d);
  const rec = await touchClient(s.e);
  await setJSON("portal:user:" + s.e, rec);
  if (note) await notifyCoach(rec.name || s.e, note[0], note[1] === note[0] ? "" : note[1], new URL("/portal/admin/client/?e=" + encodeURIComponent(s.e), req.url).toString());
  return json({ ok: true, week: weekOf(), data: d });
};

export const config = { path: "/api/portal/data" };
