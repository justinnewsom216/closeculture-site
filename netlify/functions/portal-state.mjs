// The signed-in client's lesson progress for the coaching portal.
import { setJSON } from "../lib/store.mjs";
import { getSession, json } from "../lib/session.mjs";
import { touchClient } from "../lib/portal.mjs";

export default async (req) => {
  const s = await getSession(req);
  if (!s || !s.p.includes("cp")) return json({ ok: false }, 401);
  const rec = await touchClient(s.e);
  await setJSON("portal:user:" + s.e, rec);
  return json({ ok: true, email: s.e, name: rec.name || "", done: rec.done });
};

export const config = { path: "/api/portal/state" };
