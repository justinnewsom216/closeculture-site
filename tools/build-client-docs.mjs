// Writes each private client's Start Here page from netlify/lib/client-docs.mjs, so the checklist on the page,
// the "Due this week" list on Home and the progress bars all come from the same list.
// The portal header, tabs and Back/Next buttons are added when the page is served (netlify/lib/portal-docnav.mjs).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CLIENT_DOCS } from "../netlify/lib/client-docs.mjs";
import { viewerHref } from "../netlify/lib/portal-shell.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE_CSS = fs.readFileSync(path.join(ROOT, "tools", "client-doc-base.css"), "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ARROW = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;

const CSS = `
/* Start Here cards */
.sh-intro{font-size:18px}
.sh-prog{margin:6px 0 26px;padding:16px 18px;border:1px solid var(--line);border-radius:14px;background:var(--bg)}
.sh-prog p{margin:0 0 8px;font-weight:700;color:var(--ink);font-size:16px}
.sh-prog .bar{height:8px;background:#E9E5DD;border-radius:8px;overflow:hidden}
.sh-prog .bar i{display:block;height:100%;width:0;background:var(--orange);transition:width .3s}
.sh-how{margin:0 0 8px;padding:12px 18px;border-radius:14px;background:var(--panel)}
.sh-how summary{cursor:pointer;font-weight:700;font-size:16px;color:var(--ink)}
.sh-how[open] summary{margin-bottom:10px}
.sh-how ul{margin:0;padding-left:20px}
.sh-how li{margin:0 0 6px}
.sh-how li:last-child{margin:0}
.sh-list{display:flex;flex-direction:column;gap:14px;margin:0 0 28px}
.sh-card{border:1px solid var(--line);border-radius:16px;background:#fff;overflow:hidden;transition:background .15s,border-color .15s}
.sh-card.is-done{background:var(--panel)}
.sh-card.is-done .sh-title{color:var(--soft)}
.sh-card.is-done .sh-head{border-bottom:0}
.sh-card.is-done .sh-body{display:none}
.sh-badge.late{background:#FBE4DE;color:#9B2F1A}
.sh-head{display:flex;align-items:flex-start;gap:14px;padding:16px 18px;border-bottom:1px solid var(--line)}
.sh-head .chk{margin-top:3px}
.sh-n{flex:none;font-weight:800;color:var(--orange);font-size:15px;min-width:22px;margin-top:3px}
.sh-title{flex:1;margin:0;font-size:18px;line-height:1.35;font-weight:800;color:var(--ink);cursor:pointer}
.sh-badge{flex:none;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:4px 10px;border-radius:999px;white-space:nowrap;margin-top:2px}
.sh-badge.due{background:var(--warn-bg);color:var(--deep)}
.sh-badge.open{background:var(--sand);color:var(--muted)}
.sh-badge.done{background:var(--ok-bg);color:var(--ok)}
.sh-body{padding:14px 18px 16px 18px}
.sh-row{display:grid;grid-template-columns:110px 1fr;gap:4px 14px;margin:0 0 8px;font-size:16px}
.sh-row dt{color:var(--soft);font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase;padding-top:3px}
.sh-row dd{margin:0;color:#1A1A1A}
.sh-open{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.sh-open a{display:inline-flex;align-items:center;gap:8px;padding:9px 14px;border-radius:10px;border:1.5px solid var(--line2);background:#fff;color:var(--ink);font-weight:700;font-size:15px;text-decoration:none}
.sh-open a:first-child{background:var(--ink);border-color:var(--ink);color:#fff}
.sh-open a:first-child:hover{background:#2a2a2a;color:#fff}
.sh-open a:hover{border-color:var(--orange);color:var(--ink)}
.sh-open a .arrow{width:15px;height:15px}
.sh-send{margin:10px 0 0;font-size:14px;color:var(--soft)}
.attach{margin:22px 0;padding:20px 22px;background:var(--bg);border:1.5px solid var(--line2);border-radius:14px}
.attach p.lab{margin:0 0 4px;font-weight:800;font-size:18px;color:var(--ink)}
.attach .hint{margin:0 0 12px;font-size:15px;color:var(--ink2)}
.attach label{display:block;font-weight:700;font-size:15px;margin:10px 0 4px}
.attach input[type=url],.attach input[type=text]{width:100%;padding:12px 14px;font:inherit;font-size:16px;border:1.5px solid var(--line2);border-radius:10px;background:#fff}
.attach input[type=file]{font:inherit;font-size:15px}
.doc-status{margin:18px 0 0;font-size:14px;font-weight:600;color:#6B6B6B}
.doc-status.bad{color:#b3412b}
.btn:disabled{opacity:.55;cursor:default}
.chk:disabled{cursor:default}
@media (max-width:640px){
  .sh-head{padding:14px;gap:10px}
  .sh-head{flex-wrap:wrap}
  .sh-badge{order:4;margin-left:56px}
  .sh-body{padding:12px 14px 14px}
  .sh-row{grid-template-columns:1fr;gap:0;margin-bottom:10px}
  .sh-open a{flex:1 1 100%;justify-content:center}
}
@media print{.sh-open,.attach{display:none}}
`;

// Lines on Start Here that are written for one client. Another client sets its own in client-docs.mjs (startHere).
const DEFAULT_KEY = `<div class="callout key-idea"><p class="eyebrow">Key idea</p><p><strong>Proof is what founders look for first.</strong>
A screenshot behind every number, and testimonials word for word.</p></div>
`;
const DEFAULT_HINT = "Your written pitches, your notes on the deck, a proposal draft or anything else. It goes to Justin when you press Submit.";

function startHere(folder, c) {
  const sh = c.startHere || {};
  const first = c.name.split(" ")[0];
  const cards = c.checklist.map((it, i) => {
    const opens = (it.open || []).filter(([, href]) => !/start-here\/$/.test(href)).map(([label, href]) => {
      if (/\.pdf$/i.test(href)) {
        const d = c.docs.find((x) => x.pdf === href);
        return `<a href="${esc(viewerHref(href, d ? d.title : label, d ? d.tab : "docs"))}">${esc(label)} ${ARROW}</a>`;
      }
      if (/\.docx?$/i.test(href)) return `<a href="${esc(href)}" download>${esc(label)} ${ARROW}</a>`;
      return `<a href="${esc(href)}">${esc(label)} ${ARROW}</a>`;
    }).join("");
    const badge = it.due ? `<span class="sh-badge due" data-due data-date="${esc(it.due)}" data-text="${esc(it.dueText)}">Due ${esc(it.dueText)}</span>` : `<span class="sh-badge open" data-due>${esc(it.dueText)}</span>`;
    return `<article class="sh-card" data-card id="item-${esc(it.id)}">
<div class="sh-head"><input type="checkbox" class="chk" id="check-${esc(it.id)}" data-check="${esc(it.id)}" data-label="${i + 1}. ${esc(it.title)}" data-default="${it.fixed ? 1 : 0}"${it.fixed ? " checked" : ""} aria-labelledby="t-${esc(it.id)}"><span class="sh-n">${i + 1}</span><label class="sh-title" id="t-${esc(it.id)}" for="check-${esc(it.id)}">${esc(it.title)}</label>${badge}<span class="sh-badge done" data-pill hidden>Done</span></div>
<div class="sh-body"><dl><div class="sh-row"><dt>What to do</dt><dd>${esc(it.what)}</dd></div><div class="sh-row"><dt>Where</dt><dd>${esc(it.where)}</dd></div></dl>${opens ? `<div class="sh-open">${opens}</div>` : ""}${it.send ? '<p class="sh-send">Send it to me with the box at the bottom of this page.</p>' : ""}</div>
</article>`;
  }).join("\n");
  const next = new Date(c.nextCall.at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" });
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Start Here | Close Culture Coaching</title>
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<style>
${BASE_CSS}${CSS}${c.groupPastDue ? ".sh-group{margin:18px 0 0 !important}\n.sh-group:first-child{margin-top:0 !important}\n" : ""}</style>
</head>
<body data-page="${folder}:start-here" data-version="client">
<!-- Written by tools/build-client-docs.mjs from netlify/lib/client-docs.mjs. Edit the list there, not here. -->
<div class="band"><div class="wrap">
<p class="eyebrow">Your checklist</p>
<h1>Start <em>Here</em></h1>
<div class="meta"><span>For: <b>${esc(c.name)}</b></span><span>Next session: <b>${esc(next)}</b></span></div>
</div></div>

<main><div class="wrap">
<div class="doc">
<div class="doc-form" id="answers-form">
${sh.introHtml || ""}<p class="sh-intro">Hi ${esc(first)}. Everything you have is on this checklist, in order. Tick each item when it's done, so you can see where you are every time you open it.</p>
<div class="sh-prog" data-progress><p data-progress-text>${c.checklist.filter((x) => x.fixed).length} of ${c.checklist.length} done</p><div class="bar"><i></i></div></div>
<!-- LOOM WALKTHROUGH: Justin adds his Loom link here, inside the div below, when it is recorded. Empty for now, so nothing shows. -->
<div id="loom-walkthrough"></div>
<details class="sh-how"><summary>How this page works</summary>
<ul>
<li>This list is your plan. Tick an item when it's done. Your ticks save to your account, so they show on your phone and your computer.</li>
<li>Open each item from its card. Documents open right here in the portal, so you don't need Drive access.</li>
<li>Write in the answer boxes on each page. They save to your account as you type.</li>
<li>Press Submit to Justin at the bottom of a page when you want me to look at your work. Send things as you finish them. You don't need to wait until everything is done.</li>
</ul>
</details>
<h2>Your checklist, in order</h2>
<div class="sh-list"${c.groupPastDue ? " data-group-past" : ""}>
${cards}
</div>
${sh.keyIdea === undefined ? DEFAULT_KEY : sh.keyIdea}<p><strong>Next session: ${esc(next.replace(/, \d{4}$/, ""))}.</strong> Bring your questions, and anything that wasn't clear.</p>
<div class="answer feedback"><label for="box-your-feedback">Your feedback, or a note for Justin</label><textarea id="box-your-feedback" data-box="your-feedback" data-label="Your feedback" rows="5" placeholder="Write here"></textarea><p class="saved" aria-live="polite"></p></div>
<div class="attach"><p class="lab">Send a file or a link</p><p class="hint">${esc(sh.attachHint || DEFAULT_HINT)}</p>
<label for="cc-attach-link">Link (Google Doc, Drive or Loom)</label><input type="url" id="cc-attach-link" data-attach-link placeholder="https://">
<label for="cc-attach-file">File (PDF, Word, image. Up to 4 MB)</label><input type="file" id="cc-attach-file" data-attach-file accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp"></div>
<p class="save-note">Your ticks and answers save to your account as you go. Press Submit to Justin when you want me to look at them.</p>
<p class="doc-status" id="cc-doc-status" role="status" aria-live="polite"></p>
<div class="submit-row">
<button class="btn" type="button" data-submit>Submit to Justin ${ARROW}</button>
<p class="submit-msg" id="submit-msg" role="status" aria-live="polite"></p>
</div>
</div>
</div>
</div></main>
</body>
</html>
`;
}

for (const [folder, c] of Object.entries(CLIENT_DOCS)) {
  const file = path.join(ROOT, "site", "portal", "docs", folder, "start-here", "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, startHere(folder, c));
  console.log(`client docs: ${folder} Start Here, ${c.checklist.length} items`);
}
