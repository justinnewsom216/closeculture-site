// Client pages under /portal/docs/<client>/<page>/ are standalone files with only their own content.
// As each one is served, this adds the portal's shared header and tab bar (the same one every portal page has),
// the Back to Start Here and Next buttons, and the script that saves ticks and answers to the client's account.
import { shellHeader, pageNav } from "./portal-shell.mjs";
import { CLIENT_DOCS } from "./client-docs.mjs";
import { loomsHtml } from "./looms.mjs";

const V = "7";

export function docContext(path) {
  const parts = String(path || "").toLowerCase().split("/").filter(Boolean); // portal, docs, folder, slug
  const folder = parts[2] || "";
  const slug = parts[3] || "";
  const c = CLIENT_DOCS[folder];
  if (!c) return { folder, slug, tab: "docs", back: ["Home", "/portal/"], next: null };
  const pages = c.pages;
  const i = pages.findIndex((p) => p.slug === slug);
  const start = `/portal/docs/${folder}/start-here/`;
  const tab = i >= 0 ? pages[i].tab : "docs";
  const back = slug === "start-here" ? ["Home", "/portal/"] : ["Back to Start Here", start];
  let next = null;
  if (i >= 0 && i < pages.length - 1) next = [`Next: ${pages[i + 1].title}`, `/portal/docs/${folder}/${pages[i + 1].slug}/`];
  else if (i === pages.length - 1) next = ["Next: My Documents", "/portal/documents/"];
  return { folder, slug, tab, back, next };
}

export function injectDocNav(html, path) {
  if (html.includes("data-ccs-shell")) return html;
  const ctx = docContext(path);
  let out = html.replace(/<nav class="ccp-bar"[\s\S]*?<\/nav>/, "");
  out = out.replace(/<\/head>/i, `<link rel="stylesheet" href="/assets/portal-shell.css?v=${V}">\n</head>`);
  const m = out.match(/<body[^>]*>/i);
  if (!m) return html;
  const at = m.index + m[0].length;
  out = out.slice(0, at) + "\n" + shellHeader(ctx.tab) + "\n" + out.slice(at);
  const looms = (CLIENT_DOCS[ctx.folder] || {}).looms;
  const videos = looms ? loomsHtml(looms[ctx.slug === "start-here" ? "tour" : ctx.slug]) : "";
  if (videos) out = out.replace(/<main><div class="wrap">/, (x) => x + "\n" + videos);
  const tail = `${pageNav(ctx.back, ctx.next)}\n<script>window.CC_DOC=${JSON.stringify({ folder: ctx.folder, slug: ctx.slug })};</script>\n<script src="/assets/portal-doc.js?v=${V}"></script>\n`;
  const end = out.lastIndexOf("</body>");
  return end < 0 ? out + tail : out.slice(0, end) + tail + out.slice(end);
}
