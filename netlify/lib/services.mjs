// Stripe and HighLevel calls. Keys come only from Netlify environment variables.
import { PRODUCTS } from "./products.mjs";
import { signingSecret } from "./token.mjs";

const GHL = "https://services.leadconnectorhq.com";

function env(name) {
  const v = (globalThis.Netlify && Netlify.env.get(name)) || process.env[name];
  return v || "";
}
export const cfg = {
  stripeKey: () => env("STRIPE_SECRET_KEY"),
  ghlToken: () => env("GHL_TOKEN"),
  locationId: () => env("GHL_LOCATION_ID") || "mIy5fnzpCEgzqNV5FTeo",
  secret: () => signingSecret(env),
  site: () => env("SITE_URL") || "https://closeculture.io",
};

async function stripe(path) {
  const r = await fetch("https://api.stripe.com/v1" + path, { headers: { Authorization: "Bearer " + cfg.stripeKey() } });
  if (!r.ok) throw new Error("stripe " + r.status);
  return r.json();
}

// Has this email paid for this course through its Stripe payment link?
export async function stripePurchased(email, key) {
  for (const link of PRODUCTS[key].paymentLinks) {
    let after = "";
    for (let page = 0; page < 20; page++) {
      const data = await stripe(`/checkout/sessions?payment_link=${link}&status=complete&limit=100${after}`);
      for (const s of data.data) {
        const e = (s.customer_details && s.customer_details.email) || s.customer_email || "";
        if (e.toLowerCase() === email && s.payment_status === "paid") return { name: (s.customer_details && s.customer_details.name) || "" };
      }
      if (!data.has_more) break;
      after = "&starting_after=" + data.data[data.data.length - 1].id;
    }
  }
  return null;
}

// Look up one checkout by its id, used right after purchase so new buyers skip the email step.
export async function stripeCheckout(sessionId) {
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) return null;
  try { return await stripe("/checkout/sessions/" + sessionId); } catch { return null; }
}

async function ghl(method, path, body, version = "2021-07-28") {
  const r = await fetch(GHL + path, {
    method,
    headers: {
      Authorization: "Bearer " + cfg.ghlToken(),
      Version: version,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await r.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!r.ok) throw new Error("ghl " + r.status + " " + text.slice(0, 200));
  return data;
}

// Finds or creates the contact. Never adds tags, so it can't start a buyer workflow by itself.
export async function ghlContact(email, name) {
  const body = { locationId: cfg.locationId(), email };
  if (name) {
    const [first, ...rest] = name.trim().split(/\s+/);
    body.firstName = first;
    if (rest.length) body.lastName = rest.join(" ");
  }
  const data = await ghl("POST", "/contacts/upsert", body);
  return data && data.contact ? data.contact : null;
}

export async function ghlFindContact(email) {
  const data = await ghl("GET", `/contacts/search/duplicate?locationId=${cfg.locationId()}&email=${encodeURIComponent(email)}`);
  return (data && data.contact) || null;
}

export async function ghlHasTag(email, tag) {
  const data = await ghl("GET", `/contacts/search/duplicate?locationId=${cfg.locationId()}&email=${encodeURIComponent(email)}`);
  const c = data && data.contact;
  return !!(c && Array.isArray(c.tags) && c.tags.map((t) => t.toLowerCase()).includes(tag));
}

export async function ghlAddTags(contactId, tags) {
  return ghl("POST", `/contacts/${contactId}/tags`, { tags });
}

export async function ghlSendEmail(contactId, subject, html) {
  return ghl("POST", "/conversations/messages", { type: "Email", contactId, subject, html, emailFrom: process.env.EMAIL_FROM || "Close Culture <justin@mail.closeculture.io>" }, "2021-04-15");
}
