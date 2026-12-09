// Step 2 of sign-in: the buyer taps the link in their email.
import { verify } from "../lib/token.mjs";
import { cfg } from "../lib/services.mjs";
import { getJSON, setJSON } from "../lib/store.mjs";
import { completeLogin } from "../lib/session.mjs";
import { PRODUCTS } from "../lib/products.mjs";

export default async (req) => {
  const url = new URL(req.url);
  const t = await verify(url.searchParams.get("t"), await cfg.secret());
  if (!t || !PRODUCTS[t.p] || !t.n) {
    console.log("login-finish: token failed check", { hasT: !!url.searchParams.get("t"), len: (url.searchParams.get("t") || "").length, ua: req.headers.get("user-agent") });
    return expired(url, t && t.p, "b");
  }
  const usedKey = "used:" + t.n;
  const used = await getJSON(usedKey);
  if (used) {
    console.log("login-finish: link already used", { firstUse: used, ua: req.headers.get("user-agent") });
    return expired(url, t.p, "u");
  }
  await setJSON(usedKey, { at: Date.now(), ua: (req.headers.get("user-agent") || "").slice(0, 160) });
  return completeLogin(req, t.e, t.p, "", t.t);
};

function expired(url, p, why) {
  const to = new URL("/login/", url);
  if (p) to.searchParams.set("p", p);
  to.searchParams.set("expired", "1");
  if (why) to.searchParams.set("r", why);
  return Response.redirect(to.toString(), 302);
}

export const config = { path: "/api/login/finish" };
