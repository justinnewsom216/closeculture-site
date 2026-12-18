// Client pages under /portal/docs/ are standalone files. As they're served, this adds the portal's
// section bar to the top so the client can get back to any part of the portal. The files stay unchanged.
export const PORTAL_SECTIONS = [
  ["/portal/", "Dashboard"],
  ["/portal/offer/", "Offer"],
  ["/portal/room/", "Coaching room"],
  ["/portal/calls/", "Call reviews"],
  ["/portal/demos/", "Demo videos"],
  ["/portal/checkin/", "Check-in"],
  ["/portal/numbers/", "Numbers"],
];

const BAR = `<style>
.ccp-bar{position:sticky;top:0;z-index:999;background:#0B0B0B;font-family:Inter,Arial,sans-serif;border-bottom:3px solid #C76B2B}
.ccp-bar .ccp-in{max-width:1120px;margin:0 auto;padding:10px 20px;display:flex;align-items:center;gap:6px 18px;flex-wrap:wrap}
.ccp-bar .ccp-home{color:#FAFAF8;font-weight:900;letter-spacing:.12em;font-size:12px;text-decoration:none;margin-right:8px;white-space:nowrap}
.ccp-bar .ccp-home b{color:#C76B2B}
.ccp-bar .ccp-links{display:flex;gap:4px 16px;flex-wrap:wrap}
.ccp-bar .ccp-links a{color:#E2DED6;font-size:14px;font-weight:600;text-decoration:none;padding:4px 0;white-space:nowrap}
.ccp-bar .ccp-links a:hover{color:#D9803F}
@media (max-width:700px){.ccp-bar{position:static}}
@media print{.ccp-bar{display:none}}
</style>
<nav class="ccp-bar" aria-label="Portal sections"><div class="ccp-in"><a class="ccp-home" href="/portal/">CLOSE <b>CULTURE</b> PORTAL</a><div class="ccp-links">${PORTAL_SECTIONS.map(([h, l]) => `<a href="${h}">${l}</a>`).join("")}</div></div></nav>`;

export function injectDocNav(html) {
  if (html.includes('class="ccp-bar"')) return html;
  const m = html.match(/<body[^>]*>/i);
  if (!m) return html;
  const at = m.index + m[0].length;
  return html.slice(0, at) + "\n" + BAR + "\n" + html.slice(at);
}
