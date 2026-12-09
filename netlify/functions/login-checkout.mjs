// Signs a new buyer in straight from the Stripe "You're in" redirect, so they don't need the email step.
// Works once per checkout and only within 24 hours of buying.
import { PRODUCTS } from "../lib/products.mjs";
import { stripeCheckout } from "../lib/services.mjs";
import { getJSON, setJSON } from "../lib/store.mjs";
import { completeLogin, normEmail } from "../lib/session.mjs";

export default async (req) => {
  const url = new URL(req.url);
  const key = url.searchParams.get("p") || "";
  const id = url.searchParams.get("session_id") || "";
  const fallback = new URL("/login/", url);
  if (PRODUCTS[key]) fallback.searchParams.set("p", key);
  if (!PRODUCTS[key]) return Response.redirect(fallback.toString(), 302);

  const s = await stripeCheckout(id);
  const fresh = s && s.created && Date.now() / 1000 - s.created < 86400;
  const right = s && PRODUCTS[key].paymentLinks.includes(s.payment_link) && s.status === "complete" && s.payment_status === "paid";
  const email = s && normEmail((s.customer_details && s.customer_details.email) || s.customer_email);
  if (!fresh || !right || !email) return Response.redirect(fallback.toString(), 302);

  const usedKey = "checkout:" + id;
  if (await getJSON(usedKey)) return Response.redirect(fallback.toString(), 302);
  await setJSON(usedKey, 1);
  return completeLogin(req, email, key, (s.customer_details && s.customer_details.name) || "");
};

export const config = { path: "/api/login/checkout" };
