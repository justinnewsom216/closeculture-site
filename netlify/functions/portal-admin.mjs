// Every portal client's progress, for the admin page. Admin emails only.
import { getJSON } from "../lib/store.mjs";
import { getSession, json } from "../lib/session.mjs";
import { adminEmails } from "../lib/products.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s || !adminEmails((k) => process.env[k]).includes(s.e)) return json({ ok: false }, 403);
  const idx = (await getJSON("portal:clients")) || [];
  const clients = [];
  for (const email of idx) {
    const rec = await getJSON("portal:user:" + email);
    if (rec) clients.push({ email, done: rec.done || {}, lastSeen: rec.lastSeen || 0, firstSeen: rec.firstSeen || 0 });
  }
  clients.sort((a, b) => b.lastSeen - a.lastSeen);
  return json({ ok: true, clients });
};

export const config = { path: "/api/portal/admin" };
