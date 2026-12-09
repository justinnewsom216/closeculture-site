// Saves one lesson as done or not done. Adds started-, halfway- and completed-core-course tags in HighLevel once each.
import { getJSON, setJSON } from "../lib/store.mjs";
import { getSession, json } from "../lib/session.mjs";
import { ghlContact, ghlAddTags } from "../lib/services.mjs";
import { touchClient } from "../lib/portal.mjs";

const TOTAL = 27;

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return json({ ok: false }, 401);
  let body = {};
  try { body = await req.json(); } catch { return json({ ok: false }, 400); }
  const lesson = String(body.lesson || "");
  const m = lesson.match(/^l(\d{2})$/);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > TOTAL) return json({ ok: false }, 400);

  const rec = await touchClient(s.e);
  if (body.done) rec.done[lesson] = rec.done[lesson] || Date.now();
  else delete rec.done[lesson];
  await setJSON("portal:user:" + s.e, rec);

  const n = Object.keys(rec.done).length;
  const tags = [];
  if (n >= 1) tags.push("started-core-course");
  if (n >= Math.ceil(TOTAL / 2)) tags.push("halfway-core-course");
  if (n >= TOTAL) tags.push("completed-core-course");
  const fresh = [];
  for (const t of tags) if (!(await getJSON(`progress:${s.e}:${t}`))) fresh.push(t);
  if (fresh.length) {
    try {
      const c = await ghlContact(s.e, "");
      if (c) {
        await ghlAddTags(c.id, fresh);
        for (const t of fresh) await setJSON(`progress:${s.e}:${t}`, 1);
      }
    } catch (e) {
      console.error("portal tags", e.message);
    }
  }
  return json({ ok: true, count: n });
};

export const config = { path: "/api/portal/progress" };
