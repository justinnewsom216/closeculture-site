// Runs before every request under /access/ and /portal/. Lets a signed-in buyer through to their course,
// sends everyone else to the sign-in page. Courses with guarded: false pass through unchanged.
import { PRODUCTS, productForPath, adminEmails } from "../lib/products.mjs";
import { verify, readCookie, SESSION_COOKIE, signingSecret } from "../lib/token.mjs";
import { COURSES } from "../lib/portal-courses.mjs";
import { canOpenDoc, DOC_OWNERS } from "../lib/portal-doc-owners.mjs";
import { injectDocNav } from "../lib/portal-docnav.mjs";

// Client pages an admin browses as a client. On these, an admin always has ?as=<client email>, so a link
// without it can never drop them out of the client's view. The last client viewed is kept in cc_viewas.
const CLIENT_PAGE = /^\/portal\/(?:(?:plan|offer|documents|calls|checkin|numbers|room|demos|view)\/)?$|^\/portal\/docs\/[a-z0-9-]+\/[a-z0-9-]+\/$/;
const VIEWAS_COOKIE = "cc_viewas";
const isEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e || "") && e.length < 200;
const viewAsCookie = (email) => `${VIEWAS_COOKIE}=${encodeURIComponent(email)}; Path=/portal; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax`;

// Which client an admin should be looking at on this page, or null to leave the request alone.
function adminTarget(url, clean, cookieHeader) {
  if (!CLIENT_PAGE.test(clean)) return null;
  const asParam = (url.searchParams.get("as") || "").trim().toLowerCase();
  const saved = (readCookie(cookieHeader, VIEWAS_COOKIE) || "").toLowerCase();
  const folder = clean.startsWith("/portal/docs/") ? clean.split("/")[3] : "";
  const owners = folder ? (DOC_OWNERS[folder] || []).map((x) => x.toLowerCase()) : [];
  if (folder && owners.length) return owners.includes(asParam) ? asParam : owners.includes(saved) ? saved : owners[0];
  if (isEmail(asParam)) return asParam;
  if (isEmail(saved)) return saved;
  const first = Object.values(DOC_OWNERS)[0];
  return first && first[0] ? first[0].toLowerCase() : null;
}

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
    const isAdminUser = adminEmails((k) => Netlify.env.get(k)).includes(session.e);
    if (clean.startsWith("/portal/admin") && !isAdminUser) {
      return Response.redirect(new URL("/portal/", url).toString(), 302);
    }
    // Admin browsing a client: keep ?as= on every client page, and remember the client.
    let setViewAs = null;
    if (isAdminUser && request.method === "GET") {
      const target = adminTarget(url, clean, request.headers.get("cookie"));
      if (target) {
        if ((url.searchParams.get("as") || "").toLowerCase() !== target) {
          const to = new URL(url); to.searchParams.set("as", target);
          return new Response(null, { status: 302, headers: { Location: to.pathname + to.search, "Cache-Control": "no-store", "Set-Cookie": viewAsCookie(target) } });
        }
        setViewAs = viewAsCookie(target);
      } else if (clean === "/portal/admin/client/" && isEmail((url.searchParams.get("e") || "").toLowerCase())) {
        setViewAs = viewAsCookie(url.searchParams.get("e").toLowerCase());
      }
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
      if (setViewAs) headers.append("Set-Cookie", setViewAs);
      return new Response(html, { status: 200, headers });
    }
    const out = new Response(res.body, res);
    out.headers.set("Cache-Control", "private, no-store");
    out.headers.set("X-Robots-Tag", "noindex, nofollow");
    if (setViewAs) out.headers.append("Set-Cookie", setViewAs);
    return out;
  }

  const isPage = clean.endsWith("/") || !clean.split("/").pop().includes(".");
  if (!isPage) return new Response("Sign in to download this file.", { status: 401, headers: { "Cache-Control": "no-store" } });
  const login = new URL("/login/", url);
  login.searchParams.set("p", key);
  return Response.redirect(login.toString(), 302);
};

export const config = { path: ["/access/*", "/portal", "/portal/*"] };
