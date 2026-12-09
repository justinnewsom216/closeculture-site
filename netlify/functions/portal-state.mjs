// The signed-in client's progress and tracks for the coaching portal.
// Every 10 minutes it re-reads their HighLevel tags: track changes apply right away,
// and a contact without portal-client is signed out of the portal.
import { setJSON } from "../lib/store.mjs";
import { getSession, json, reissue } from "../lib/session.mjs";
import { touchClient, tracksFromTags, sessionTracks } from "../lib/portal.mjs";
import { ghlFindContact } from "../lib/services.mjs";
import { adminEmails } from "../lib/products.mjs";

const RECHECK_MS = 10 * 60 * 1000;

export default async (req) => {
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return json({ ok: false }, 401);
  const isAdmin = adminEmails((k) => process.env[k]).includes(s.e);
  const rec = await touchClient(s.e);
  let tracks = sessionTracks(s);
  const headers = {};

  if (!rec.tagsCheckedAt || Date.now() - rec.tagsCheckedAt > RECHECK_MS) {
    try {
      const c = await ghlFindContact(s.e);
      const tags = ((c && c.tags) || []).map((t) => String(t).toLowerCase());
      rec.tagsCheckedAt = Date.now();
      if (!isAdmin && !tags.includes("portal-client")) {
        rec.removedAt = Date.now();
        await setJSON("portal:user:" + s.e, rec);
        return json({ ok: false, removed: true }, 401, { "Set-Cookie": await reissue(s, { p: s.p.filter((x) => x !== "cp") }) });
      }
      delete rec.removedAt;
      rec.tracks = tracksFromTags(tags);
    } catch (e) {
      console.error("portal-state tags", e.message);
    }
  }
  // The latest tracks read from HighLevel win over whatever this device's sign-in says.
  if (Array.isArray(rec.tracks) && rec.tracks.length && rec.tracks.join() !== tracks.join()) {
    tracks = rec.tracks;
    headers["Set-Cookie"] = await reissue(s, { t: tracks });
  }
  rec.tracks = tracks;
  await setJSON("portal:user:" + s.e, rec);
  return json({ ok: true, email: s.e, name: rec.name || "", tracks: isAdmin ? ["rep", "founder"] : tracks, admin: isAdmin, done: rec.done }, 200, headers);
};

export const config = { path: "/api/portal/state" };
