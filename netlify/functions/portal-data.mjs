// The signed-in client's own portal data: check-ins, numbers, call reviews, coaching room, action items.
import { getSession, json } from "../lib/session.mjs";
import { loadData, saveData, clean, cleanLink, num, weekOf, rid, LIMITS, touchClient, saveUpload, notifyCoach } from "../lib/portal.mjs";
import { getJSON, setJSON } from "../lib/store.mjs";
import { adminEmails } from "../lib/products.mjs";
import { CLIENT_DOCS, clientFolderFor, pageSlugs } from "../lib/client-docs.mjs";

// The client's plan and documents (Start Here checklist, document groups), or null if they have none.
const clientFor = (email) => { const f = clientFolderFor(email); return f && CLIENT_DOCS[f] ? { folder: f, ...CLIENT_DOCS[f] } : null; };

// Ticks and answers from a client page. Only known pages, plain values, capped sizes.
function docState(b, folder) {
  const slug = String(b.page || "");
  if (!folder || !pageSlugs(folder).includes(slug)) return null;
  const checks = {}, answers = {};
  const id = (k) => /^[a-z0-9][a-z0-9-]{0,60}$/.test(k);
  for (const [k, v] of Object.entries(b.checks || {}).slice(0, 200)) if (id(k)) checks[k] = !!v;
  for (const [k, v] of Object.entries(b.answers || {}).slice(0, 120)) if (id(k)) { const t = clean(v, LIMITS.long); if (t) answers[k] = t; }
  return { slug, checks, answers };
}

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
    return json({ ok: true, email: em, name: rec.name || "", week: weekOf(), data: await loadData(em), client: clientFor(em), viewAs: true });
  }
  const d = await loadData(s.e);

  if (req.method === "GET") {
    const rec = (await getJSON("portal:user:" + s.e)) || {};
    return json({ ok: true, email: s.e, name: rec.name || "", week: weekOf(), data: d, client: clientFor(s.e) });
  }
  if (req.method !== "POST") return json({ ok: false }, 405);

  let b = {};
  try { b = await req.json(); } catch { return json({ ok: false, message: "Something went wrong. Try again." }, 400); }
  const bad = (message) => json({ ok: false, message }, 400);
  let note = null;

  // Autosave from a client page. Small reply, no email.
  if (b.action === "docSave") {
    const st = docState(b, clientFolderFor(s.e));
    if (!st) return bad("This page can't save answers.");
    const prev = d.docs[st.slug] || {};
    d.docs[st.slug] = { ...prev, checks: st.checks, answers: st.answers, savedAt: Date.now() };
    await saveData(s.e, d);
    return json({ ok: true, savedAt: d.docs[st.slug].savedAt });
  }

  switch (b.action) {
    case "docSubmit": {
      const st = docState(b, clientFolderFor(s.e));
      if (!st) return bad("This page can't send answers.");
      const prev = d.docs[st.slug] || {};
      const at = Date.now();
      d.docs[st.slug] = { ...prev, checks: st.checks, answers: st.answers, savedAt: at, submittedAt: at, submits: (prev.submits || 0) + 1 };
      const link = cleanLink(b.link);
      if (link === null) return bad("Links need to start with https://");
      const up = await saveUpload(s.e, b.file);
      if (up.error) return bad(up.error);
      if (link || up.file) d.docs[st.slug].sent = (prev.sent || []).concat([{ at, link, file: up.file }]).slice(-50);
      const title = clean(b.title, LIMITS.title) || st.slug;
      note = ["sent their work on " + title, [link ? "Link: " + link : "", up.file ? "File: " + up.file.name + " (open it from their admin page)" : "", clean(b.summary, 90000)].filter(Boolean).join("\n\n")];
      break;
    }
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
