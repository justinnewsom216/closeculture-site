// Runs before every request under /access/ and /portal/. Lets a signed-in buyer through to their course,
// sends everyone else to the sign-in page. Courses with guarded: false pass through unchanged.
import { PRODUCTS, productForPath, adminEmails } from "../lib/products.mjs";
import { verify, readCookie, SESSION_COOKIE, signingSecret } from "../lib/token.mjs";

export default async (request, context) => {
  const url = new URL(request.url);
  const key = productForPath(url.pathname);
  if (!key || !PRODUCTS[key].guarded) return context.next();

  const secret = await signingSecret((k) => Netlify.env.get(k));
  const session = await verify(readCookie(request.headers.get("cookie"), SESSION_COOKIE), secret);
  if (session && Array.isArray(session.p) && session.p.includes(key)) {
    if (url.pathname.startsWith("/portal/admin") && !adminEmails((k) => Netlify.env.get(k)).includes(session.e)) {
      return Response.redirect(new URL("/portal/", url).toString(), 302);
    }
    const res = await context.next();
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    return out;
  }

  const isPage = url.pathname.endsWith("/") || !url.pathname.split("/").pop().includes(".");
  if (!isPage) return new Response("Sign in to download this file.", { status: 401, headers: { "Cache-Control": "no-store" } });
  const login = new URL("/login/", url);
  login.searchParams.set("p", key);
  return Response.redirect(login.toString(), 302);
};

export const config = { path: ["/access/*", "/portal", "/portal/*"] };
