import { sign, verify, readCookie, randomId, SESSION_COOKIE, DEVICE_COOKIE, SESSION_DAYS } from "./token.mjs";
import { cfg, ghlContact, ghlAddTags } from "./services.mjs";
import { getJSON, setJSON } from "./store.mjs";
import { PRODUCTS } from "./products.mjs";

export const DEVICE_LIMIT = 3;

export async function getSession(req) {
  return verify(readCookie(req.headers.get("cookie"), SESSION_COOKIE), await cfg.secret());
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers } });
}

export function normEmail(e) {
  return String(e || "").trim().toLowerCase();
}
export function validEmail(e) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e) && e.length < 200;
}

export function cookie(name, value, maxAge) {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

// Signs the buyer in for one course (adding to any courses they're already signed in to),
// records the device, and returns the redirect with cookies set.
export async function completeLogin(req, email, key, name, tracks) {
  const existing = await getSession(req);
  const products = new Set(existing && existing.e === email ? existing.p : []);
  products.add(key);

  let device = readCookie(req.headers.get("cookie"), DEVICE_COOKIE);
  if (!device || device.length > 64) device = randomId(12);
  await recordDevice(email, device, name);

  const maxAge = SESSION_DAYS * 86400;
  const payload = { e: email, p: [...products], d: device, x: Math.floor(Date.now() / 1000) + maxAge };
  const t = Array.isArray(tracks) && tracks.length ? tracks : existing && existing.e === email && existing.t;
  if (t) payload.t = t;
  const token = await sign(payload, await cfg.secret());
  const headers = new Headers({ Location: PRODUCTS[key].accessPath, "Cache-Control": "no-store" });
  headers.append("Set-Cookie", cookie(SESSION_COOKIE, token, maxAge));
  headers.append("Set-Cookie", cookie(DEVICE_COOKIE, device, 400 * 86400));
  return new Response(null, { status: 302, headers });
}

async function recordDevice(email, device, name) {
  const k = "devices:" + email;
  const rec = (await getJSON(k)) || { list: [], flagged: false };
  if (!rec.list.includes(device)) rec.list.push(device);
  if (rec.list.length > DEVICE_LIMIT && !rec.flagged) {
    try {
      const c = await ghlContact(email, name);
      if (c) await ghlAddTags(c.id, ["possible-sharing"]);
      rec.flagged = true;
    } catch (e) {
      console.error("flag failed", e.message);
    }
  }
  await setJSON(k, rec);
}

// Simple counter limit per key and hour.
export async function limited(k, max) {
  const hour = Math.floor(Date.now() / 3600000);
  const key = `rate:${k}:${hour}`;
  const n = ((await getJSON(key)) || 0) + 1;
  await setJSON(key, n);
  return n > max;
}

// Re-signs the current session with new products or tracks. Returns a Set-Cookie value.
export async function reissue(session, changes) {
  const payload = { ...session, ...changes };
  const left = Math.max(60, payload.x - Math.floor(Date.now() / 1000));
  return cookie(SESSION_COOKIE, await sign(payload, await cfg.secret()), left);
}
