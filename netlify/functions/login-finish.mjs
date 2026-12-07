// Step 2 of sign-in: the buyer taps the link in their email.
import { verify } from "../lib/token.mjs";
import { cfg } from "../lib/services.mjs";
import { getJSON, setJSON } from "../lib/store.mjs";
import { completeLogin } from "../lib/session.mjs";
import { PRODUCTS } from "../lib/products.mjs";

export default async (req) => {
  const url = new URL(req.url);
  const t = await verify(url.searchParams.get("t"), await cfg.secret());
  if (!t || !PRODUCTS[t.p] || !t.n) return expired(url, t && t.p);
  const usedKey = "used:" + t.n;
  if (await getJSON(usedKey)) return expired(url, t.p);
  await setJSON(usedKey, 1);
  return completeLogin(req, t.e, t.p, "");
};

function expired(url, p) {
  const to = new URL("/login/", url);
  if (p) to.searchParams.set("p", p);
  to.searchParams.set("expired", "1");
  return Response.redirect(to.toString(), 302);
}

export const config = { path: "/api/login/finish" };
