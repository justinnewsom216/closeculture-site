// Records course progress as HighLevel tags: started-, halfway- and completed-<course>.
import { PRODUCTS } from "../lib/products.mjs";
import { ghlContact, ghlAddTags } from "../lib/services.mjs";
import { getJSON, setJSON } from "../lib/store.mjs";
import { getSession, json } from "../lib/session.mjs";

const EVENTS = ["started", "halfway", "completed"];

export default async (req) => {
  if (req.method !== "POST") return json({ ok: false }, 405);
  const s = await getSession(req);
  if (!s) return json({ ok: false }, 401);
  let body = {};
  try { body = await req.json(); } catch { return json({ ok: false }, 400); }
  const key = String(body.p || "");
  const event = String(body.event || "");
  if (!PRODUCTS[key] || !s.p.includes(key) || !EVENTS.includes(event)) return json({ ok: false }, 400);

  const tag = `${event}-${PRODUCTS[key].slug}`;
  const doneKey = `progress:${s.e}:${tag}`;
  if (await getJSON(doneKey)) return json({ ok: true, already: true });
  try {
    const c = await ghlContact(s.e, "");
    if (!c) throw new Error("no contact");
    await ghlAddTags(c.id, [tag]);
    await setJSON(doneKey, 1);
    return json({ ok: true });
  } catch (e) {
    console.error("progress", e.message);
    return json({ ok: false }, 502);
  }
};

export const config = { path: "/api/progress" };
