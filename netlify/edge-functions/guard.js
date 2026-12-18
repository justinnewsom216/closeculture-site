// Runs before every request under /access/ and /portal/. Lets a signed-in buyer through to their course,
// sends everyone else to the sign-in page. Courses with guarded: false pass through unchanged.
import { PRODUCTS, productForPath, adminEmails } from "../lib/products.mjs";
import { verify, readCookie, SESSION_COOKIE, signingSecret } from "../lib/token.mjs";
import { COURSES } from "../lib/portal-courses.mjs";
import { canOpenDoc } from "../lib/portal-doc-owners.mjs";
import { injectDocNav } from "../lib/portal-docnav.mjs";

export default async (request, context) => {
  const url = new URL(request.url);
  let clean = url.pathname;
  try { clean = decodeURIComponent(url.pathname); } catch { return new Response("Bad request", { status: 400 }); }
  clean = clean.toLowerCase().replace(/\/{2,}/g, "/");
  const key = productForPath(clean);
  if (!key || !PRODUCTS[key].guarded) return context.next();

  const secret = await signingSecret((k) => Netlify.env.get(k));
  const session = await verify(readCookie(request.headers.get("cookie"), SESSION_COOKIE), secret);
  if (session && Array.isArray(session.p) && session.p.includes(key)) {
    if (clean.startsWith("/portal/admin") && !adminEmails((k) => Netlify.env.get(k)).includes(session.e)) {
      return Response.redirect(new URL("/portal/", url).toString(), 302);
    }
    // Client pages under /portal/docs/<client>/ open only for that client and admins.
    if (!canOpenDoc(clean, session.e, adminEmails((k) => Netlify.env.get(k)).includes(session.e))) {
      const isPage = clean.endsWith("/") || !clean.split("/").pop().includes(".");
      if (!isPage) return new Response("Not found", { status: 404, headers: { "Cache-Control": "no-store" } });
      return Response.redirect(new URL("/portal/", url).toString(), 302);
    }
    const seg = clean.split("/")[2] || "";
    const course = clean.startsWith("/portal/") ? COURSES.find((c) => c.slug === seg) : null;
    if (course) {
      const isAdmin = adminEmails((k) => Netlify.env.get(k)).includes(session.e);
      const tracks = Array.isArray(session.t) && session.t.length ? session.t : ["rep"];
      if (!isAdmin && !course.tracks.some((t) => tracks.includes(t))) {
        return Response.redirect(new URL("/portal/courses/", url).toString(), 302);
      }
    }
    const res = await context.next();
    // Client pages: add the portal header, tabs and Back/Next buttons as the page is served.
    if (clean.startsWith("/portal/docs/") && request.method === "GET" && res.status === 200 && (res.headers.get("content-type") || "").includes("text/html")) {
      const html = injectDocNav(await res.text(), clean);
      const headers = new Headers(res.headers);
      headers.delete("content-length");
      headers.delete("etag");
      headers.delete("content-encoding");
      headers.set("Cache-Control", "private, no-store");
      headers.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(html, { status: 200, headers });
    }
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    return out;
  }

  const isPage = clean.endsWith("/") || !clean.split("/").pop().includes(".");
  if (!isPage) return new Response("Sign in to download this file.", { status: 401, headers: { "Cache-Control": "no-store" } });
  const login = new URL("/login/", url);
  login.searchParams.set("p", key);
  return Response.redirect(login.toString(), 302);
};

export const config = { path: ["/access/*", "/portal", "/portal/*"] };
