// Signed tokens using HMAC-SHA256. Works in Netlify Functions (Node) and Edge Functions (Deno).
const enc = new TextEncoder();

function b64url(bytes) {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(str) {
  const s = atob(str.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}
async function key(secret) {
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function sign(payload, secret) {
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(secret), enc.encode(body)));
  return body + "." + b64url(sig);
}

// Returns the payload if the signature is valid and it hasn't expired, otherwise null.
export async function verify(token, secret) {
  if (!token || typeof token !== "string" || !secret) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(secret), fromB64url(sig), enc.encode(body));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body)));
    if (!payload.x || payload.x < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function readCookie(header, name) {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function randomId(bytes = 16) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export const SESSION_COOKIE = "cc_session";
export const DEVICE_COOKIE = "cc_device";
export const SESSION_DAYS = 30;

// The signing key. Uses SESSION_SECRET if it's set, otherwise builds one from the Stripe and
// HighLevel keys already saved in Netlify, so no extra key has to be created by hand.
export async function signingSecret(get) {
  const own = get("SESSION_SECRET");
  if (own) return own;
  const base = (get("STRIPE_SECRET_KEY") || "") + "|" + (get("GHL_TOKEN") || "");
  if (base === "|") return "";
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode("cc-session|" + base)));
  return b64url(digest);
}
