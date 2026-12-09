// Saves one lesson as done or not done, for courses the client's tracks allow.
// Adds started-, halfway- and completed-<course>-course tags in HighLevel once each.
import { getJSON, setJSON } from "../lib/store.mjs";
import { getSession, json } from "../lib/session.mjs";
import { ghlContact, ghlAddTags } from "../lib/services.mjs";
import { touchClient, sessionTracks } from "../lib/portal.mjs";
import { COURSES } from "../lib/portal-courses.mjs";
import { adminEmails } from "../lib/products.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return json({ ok: false }, 401);
  let body = {};
  try { body = await req.json(); } catch { return json({ ok: false }, 400); }
  const lesson = String(body.lesson || "");
  const course = COURSES.find((c) => c.lessons.includes(lesson));
  if (!course) return json({ ok: false }, 400);
  const isAdmin = adminEmails((k) => process.env[k]).includes(s.e);
  if (!isAdmin && !course.tracks.some((t) => sessionTracks(s).includes(t))) return json({ ok: false }, 403);

  const rec = await touchClient(s.e);
  if (body.done) rec.done[lesson] = rec.done[lesson] || Date.now();
  else delete rec.done[lesson];
  await setJSON("portal:user:" + s.e, rec);

  const total = course.lessons.length;
  const n = course.lessons.filter((id) => rec.done[id]).length;
  const tags = [];
  if (n >= 1) tags.push(`started-${course.slug}-course`);
  if (n >= Math.ceil(total / 2)) tags.push(`halfway-${course.slug}-course`);
  if (n >= total) tags.push(`completed-${course.slug}-course`);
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
