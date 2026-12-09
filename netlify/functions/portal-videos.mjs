// Video links for the lessons this client can see. Set by Justin on the admin videos page.
import { getJSON } from "../lib/store.mjs";
import { getSession, json } from "../lib/session.mjs";
import { sessionTracks } from "../lib/portal.mjs";
import { COURSES } from "../lib/portal-courses.mjs";
import { adminEmails } from "../lib/products.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return json({ ok: false }, 401);
  const isAdmin = adminEmails((k) => process.env[k]).includes(s.e);
  const tracks = sessionTracks(s);
  const allowed = new Set(COURSES.filter((c) => isAdmin || c.tracks.some((t) => tracks.includes(t))).flatMap((c) => c.lessons));
  const all = (await getJSON("portal:videos")) || {};
  const videos = {};
  for (const [k, v] of Object.entries(all)) if (allowed.has(k)) videos[k] = v;
  return json({ ok: true, videos });
};

export const config = { path: "/api/portal/videos" };
