// The one portal header and tab bar. Used by tools/build-portal.mjs for the portal's own pages and by
// netlify/edge-functions/guard.js for client pages under /portal/docs/, so every screen has the same header.
// Plain strings only, so it runs in both Node and the edge.

export const TABS = [
  { key: "home", href: "/portal/", label: "Home", short: "Home", icon: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/><path d="M10 19.5v-5h4v5"/>' },
  { key: "plan", href: "/portal/plan/", label: "My Plan", short: "Plan", icon: '<rect x="4.5" y="3.5" width="15" height="17" rx="2"/><path d="m8 9 1.6 1.6L12.5 7.8"/><path d="M14.5 9.5H17"/><path d="m8 15 1.6 1.6 2.9-2.8"/><path d="M14.5 15.5H17"/>' },
  { key: "offer", href: "/portal/offer/", label: "Offer", short: "Offer", icon: '<path d="M4 8.5 12 4l8 4.5-8 4.5z"/><path d="m4 12.5 8 4.5 8-4.5"/><path d="m4 16.5 8 4.5 8-4.5"/>' },
  { key: "docs", href: "/portal/documents/", label: "My Documents", short: "Docs", icon: '<path d="M6 3.5h8l4 4v13H6z"/><path d="M14 3.5v4h4"/><path d="M9 12.5h6M9 16h6"/>' },
  { key: "calls", href: "/portal/calls/", label: "Call Reviews", short: "Reviews", icon: '<path d="M5 18.5V7a2.5 2.5 0 0 1 2.5-2.5h9A2.5 2.5 0 0 1 19 7v6.5a2.5 2.5 0 0 1-2.5 2.5H9z"/><path d="M9 9.5h6M9 12.5h4"/>' },
  { key: "checkin", href: "/portal/checkin/", label: "Check-in and Numbers", short: "Check-in", icon: '<path d="M4.5 19.5h15"/><path d="M7 16v-4M11 16V8M15 16v-6M19 16V5"/>' },
];

const svg = (paths) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

// A PDF opens inside the portal (header and tabs stay) on /portal/view/. tab: which tab stays lit.
export function viewerHref(pdf, title, tab) {
  return "/portal/view/?f=" + encodeURIComponent(pdf) + "&t=" + encodeURIComponent(title || "") + (tab ? "&tab=" + tab : "");
}

// active: one of the TAB keys, or "" (admin pages). Returns the header markup.
export function shellHeader(active) {
  const tabs = TABS.map((t) => `<a class="ccs-tab${t.key === active ? " on" : ""}" href="${t.href}" data-tab="${t.key}"${t.key === active ? ' aria-current="page"' : ""}>${svg(t.icon)}<span class="ccs-full">${t.label}</span><span class="ccs-short">${t.short}</span></a>`).join("");
  return `<header class="ccs-head" data-ccs-shell>
<div class="ccs-viewas" id="cc-viewas" hidden></div>
<div class="ccs-top"><div class="ccs-in">
<a class="ccs-brand" href="/portal/" data-tab-link><img src="/assets/cc-mark.png" alt="" width="30" height="30"><span>CLOSE <b>CULTURE</b></span></a>
<span class="ccs-label">Coaching portal</span>
<a class="ccs-out" href="/api/logout">Sign out</a>
</div></div>
<nav class="ccs-tabs" aria-label="Portal sections"><div class="ccs-in">${tabs}</div></nav>
</header>`;
}

const ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const BACK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`;

// The Back to Start Here and Next buttons at the bottom of a client page.
export function pageNav(back, next) {
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  return `<nav class="ccs-pagenav" aria-label="Page"><div class="ccs-pin">
${back ? `<a class="ccs-btn ccs-ghost" href="${esc(back[1])}" data-tab-link>${BACK}<span>${esc(back[0])}</span></a>` : "<span></span>"}
${next ? `<a class="ccs-btn" href="${esc(next[1])}" data-tab-link><span>${esc(next[0])}</span>${ARROW}</a>` : ""}
</div></nav>`;
}
