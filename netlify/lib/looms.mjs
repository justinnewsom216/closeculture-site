// Loom videos at the top of a client's pages. The links live in client-docs.mjs under `looms`.
// A slot with no link, or a link that isn't a Loom share link, shows nothing at all.
export function loomEmbed(url) {
  const m = String(url || "").trim().match(/^https:\/\/(?:www\.)?loom\.com\/(?:share|embed)\/(?:[\w-]*-)?([a-f0-9]{32})(?:[?#].*)?$/i);
  return m ? "https://www.loom.com/embed/" + m[1] : "";
}
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

export function loomsHtml(list) {
  const on = (list || []).map((x) => ({ title: x.title, src: loomEmbed(x.url) })).filter((x) => x.src);
  if (!on.length) return "";
  return `<section class="ccs-looms">${on.map((x) => `<div class="ccs-loom"><p>${esc(x.title)}</p><div class="ccs-loomframe"><iframe src="${esc(x.src)}" title="${esc(x.title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div></div>`).join("")}</section>`;
}
