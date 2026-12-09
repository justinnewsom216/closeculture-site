// Builds the coaching portal pages from portal-content/core-course.
// Lesson text comes from scripts.docx, matched by "Video N:" headings.
// Titles, order and times come from course.json. Script wording is copied exactly.
// Removed from client view: paragraphs marked [Justin to confirm ...] and story spots
// (from a [JUSTIN STORY ...] paragraph through its "Reply: ..." line).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mammoth from "mammoth";
import { parse } from "node-html-parser";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "portal-content", "core-course");
const OUT = path.join(ROOT, "site", "portal");
const course = JSON.parse(fs.readFileSync(path.join(SRC, "course.json"), "utf8"));

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pad = (n) => String(n).padStart(2, "0");
const slugify = (s) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---------- read the doc ----------
const { value: docHtml } = await mammoth.convertToHtml({ path: path.join(SRC, course.doc) });
const docRoot = parse(`<div>${docHtml}</div>`).firstChild;
const nodes = docRoot.childNodes.filter((n) => n.nodeType === 1);

const raw = {};
const docTitles = {};
let cur = null;
for (const n of nodes) {
  const tag = n.tagName;
  if (tag === "H1") { cur = null; continue; }
  if (tag === "H2") {
    const m = n.text.trim().match(/^Video\s+(\d+)\s*:\s*(.*)$/i);
    if (m) { cur = Number(m[1]); raw[cur] = []; docTitles[cur] = m[2].trim(); } else cur = null;
    continue;
  }
  if (tag === "A" && !n.text.trim()) continue;
  if (cur !== null) raw[cur].push(n);
}

// ---------- clean each lesson and check it ----------
const issues = [];   // things Justin should look at
const notes = [];    // things removed or differences, for information
const flags = [];    // script words that match the writing rules list. Never changed, only listed.
const WATCH = ["unlock", "elevate", "empower", "journey", "seamless", "leverage", "dive in", "diving in", "game-changer", "game changer", "level up", "next level", "sales floor"];
const lessons = course.modules.flatMap((m, mi) => m.lessons.map((l) => ({ ...l, module: m.title, mi })));

for (const l of lessons) {
  const list = raw[l.n];
  if (!list) { issues.push(`Video ${l.n} (${l.title}) is missing from the doc. Its page shows a note until the doc has it.`); l.body = ""; continue; }
  const keep = [];
  let story = 0;
  for (let i = 0; i < list.length; i++) {
    const t = list[i].text.trim();
    if (/^\[\s*JUSTIN STORY/i.test(t)) {
      let j = i + 1;
      while (j < list.length && !/^Reply:/i.test(list[j].text.trim()) && list[j].tagName !== "H2") j++;
      if (j >= list.length) issues.push(`Video ${l.n}: a story spot has no "Reply:" line after it, so everything after the story spot was hidden. Check the doc.`);
      i = Math.min(j, list.length - 1);
      story++;
      continue;
    }
    if (/\[\s*Justin to confirm/i.test(t)) {
      notes.push(`Video ${l.n}: hid a note marked [Justin to confirm]: "${t.slice(0, 160)}${t.length > 160 ? "..." : ""}"`);
      continue;
    }
    keep.push(list[i]);
  }
  if (story) notes.push(`Video ${l.n}: hid ${story} story spot${story > 1 ? "s" : ""}.`);

  const text = keep.map((n) => n.text).join("\n");
  if (/\[\s*JUSTIN/i.test(text)) issues.push(`Video ${l.n}: still has a [JUSTIN ...] note in client text.`);
  if (/—/.test(text)) issues.push(`Video ${l.n}: has an em dash.`);
  if (/rubric/i.test(text)) issues.push(`Video ${l.n}: says "rubric". It should say "scoring sheet".`);
  if (/\p{Extended_Pictographic}/u.test(text)) issues.push(`Video ${l.n}: has an emoji.`);
  if (/!/.test(text)) flags.push(`Video ${l.n}: has an exclamation point. Left as written.`);
  for (const w of WATCH) if (new RegExp("\\b" + w + "\\b", "i").test(text)) flags.push(`Video ${l.n}: uses "${w}". Left as written.`);

  const dt = docTitles[l.n] || "";
  const dm = dt.match(/^(.*?)\s*\((\d+:\d{2})\)\s*$/);
  const docName = dm ? dm[1] : dt;
  const docTime = dm ? dm[2] : "";
  if (docName && docName.replace(/[’‘]/g, "'") !== l.title) notes.push(`Video ${l.n}: the doc calls it "${docName}". The portal uses your locked title "${l.title}".`);
  if (docTime && docTime !== l.time) issues.push(`Video ${l.n}: the doc says ${docTime}, the locked list says ${l.time}.`);

  l.body = keep.map((n) => {
    if (n.tagName === "P") {
      const t2 = n.text.trim();
      const cls = /^[“"]/.test(t2) ? ' class="say"' : "";
      return `<p${cls}>${n.innerHTML}</p>`;
    }
    return n.toString();
  }).join("\n");
}
const extra = Object.keys(raw).map(Number).filter((n) => !lessons.some((l) => l.n === n));
for (const n of extra) issues.push(`The doc has a Video ${n} that isn't in the locked list, so it isn't shown.`);

lessons.forEach((l, i) => {
  l.id = "l" + pad(l.n);
  l.url = `/portal/${course.slug}/${pad(l.n)}-${slugify(l.title)}/`;
  l.idx = i;
});

// ---------- shared layout ----------
const TABS = [["/portal/", "Dashboard"], [`/portal/${course.slug}/`, "Core course"], ["/portal/checkin/", "Check-in"], ["/portal/numbers/", "Numbers"], ["/portal/calls/", "Call reviews"], ["/portal/room/", "Coaching room"]];
const head = (title, active = "") => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Close Culture Coaching</title>
<meta name="robots" content="noindex, nofollow">
<meta name="color-scheme" content="light">
<link rel="icon" href="/assets/favicon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/site.css?v=5f62f9cf">
<link rel="stylesheet" href="/assets/portal.css?v=2">
</head>
<body>
<header class="site-header"><div class="wrap">
<a class="brand" href="/portal/" aria-label="Coaching portal home"><img src="/assets/cc-mark.png" alt=""><span>CLOSE <b>CULTURE</b></span></a>
<nav class="nav" aria-label="Portal">
<a class="btn btn-ghost" href="/api/logout">Sign out</a>
</nav></div></header>
<nav class="tabs" aria-label="Portal sections"><div class="wrap">${TABS.map(([href, label]) => `<a href="${href}"${href === active ? ' class="on" aria-current="page"' : ""}>${label}</a>`).join("")}</div></nav>
<main>`;

const foot = (pageData) => `</main>
<footer class="pfoot"><div class="wrap"><p id="cc-licensed">Private coaching portal. Please don't share your login.</p></div></footer>
<script>window.CC_COURSE=${JSON.stringify({
  slug: course.slug,
  title: course.title,
  lessons: lessons.map((l) => ({ id: l.id, n: l.n, title: l.title, time: l.time, url: l.url, mi: l.mi, video: !!l.video })),
  modules: course.modules.map((m) => ({ title: m.title, comingSoon: m.comingSoon || "" })),
  page: pageData || {},
})};</script>
<script src="/assets/portal.js?v=2"></script>
<script src="/assets/portal-tools.js?v=1"></script>
</body>
</html>`;

const arrow = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const back = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`;

function sidebar(activeId) {
  const mods = course.modules.map((m, mi) => {
    const items = lessons.filter((l) => l.mi === mi).map((l) =>
      `<a href="${l.url}" data-lesson="${l.id}"${l.id === activeId ? ' class="cur" aria-current="page"' : ""}><span class="dot"></span><span>${esc(l.title)}</span></a>`).join("");
    const soon = m.comingSoon ? `<span class="soonrow"><span class="dot"></span><span>${esc(m.comingSoon)}<em>Coming soon</em></span></span>` : "";
    return `<p class="mtitle">${esc(m.title)}</p>${items}${soon}`;
  }).join("");
  return `<aside class="side"><div class="prog"><span id="cc-prog-text">0 of ${lessons.length} done</span><div class="bar"><i id="cc-prog-bar"></i></div></div><nav aria-label="Lessons">${mods}</nav></aside>`;
}

function embed(url) {
  if (!url) return "";
  let src = url;
  let m;
  if ((m = url.match(/youtu\.be\/([\w-]+)/)) || (m = url.match(/[?&]v=([\w-]+)/))) src = `https://www.youtube-nocookie.com/embed/${m[1]}`;
  else if ((m = url.match(/vimeo\.com\/(\d+)(?:\/(\w+))?/))) src = `https://player.vimeo.com/video/${m[1]}${m[2] ? "?h=" + m[2] : ""}`;
  else if ((m = url.match(/loom\.com\/share\/(\w+)/))) src = `https://www.loom.com/embed/${m[1]}`;
  if (/\.mp4(\?|$)/i.test(url)) return `<video controls preload="metadata" src="${esc(url)}"></video>`;
  return `<iframe src="${esc(src)}" title="Lesson video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
}

function write(rel, html) {
  const file = path.join(OUT, rel, "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

// ---------- lesson pages ----------
fs.rmSync(path.join(OUT, course.slug), { recursive: true, force: true });
for (const l of lessons) {
  const prev = lessons[l.idx - 1];
  const next = lessons[l.idx + 1];
  const video = l.video
    ? `<div class="video">${embed(l.video)}</div>`
    : `<div class="video empty"><div><p class="vtag">Video</p><p class="vmsg">Video coming soon</p><p class="vsub">For now, read the written version below.</p></div></div>`;
  const body = l.body || `<p>This lesson's written companion isn't ready yet.</p>`;
  const nextBtn = next
    ? `<a class="btn" href="${next.url}" data-done="${l.id}">Mark done and continue ${arrow}</a>`
    : `<a class="btn" href="/portal/" data-done="${l.id}">Mark done and finish ${arrow}</a>`;
  const prevBtn = prev ? `<a class="btn btn-ghost" href="${prev.url}">${back} Back</a>` : `<a class="btn btn-ghost" href="/portal/${course.slug}/">${back} All lessons</a>`;
  const soon = !next && course.modules[l.mi].comingSoon
    ? `<div class="soon"><p class="eyebrow">Coming soon</p><p>${esc(course.modules[l.mi].comingSoon)} will be added here.</p></div>` : "";

  write(`${course.slug}/${pad(l.n)}-${slugify(l.title)}`, `${head(l.title, `/portal/${course.slug}/`)}
<div class="band"><div class="wrap"><p class="eyebrow">${esc(l.module)} &middot; Lesson ${l.n} of ${lessons.length} &middot; ${esc(l.time)}</p><h1>${esc(l.title)}</h1></div></div>
<div class="portal">
${sidebar(l.id)}
<div>
<section class="lesson">
${video}
<p class="eyebrow comp">Written companion</p>
<div class="script">
${body}
</div>
${soon}
<div class="next"><div class="nav2">${prevBtn}${nextBtn}</div><button class="undo" type="button" data-undo="${l.id}" hidden>Mark as not done</button></div>
</section>
</div>
</div>
${foot({ type: "lesson", id: l.id })}`);
}

// ---------- course overview ----------
const totalSec = lessons.reduce((s, l) => { const [m, sec] = l.time.split(":").map(Number); return s + m * 60 + sec; }, 0);
const overview = course.modules.map((m, mi) => {
  const rows = lessons.filter((l) => l.mi === mi).map((l) =>
    `<a class="lrow" href="${l.url}" data-lesson="${l.id}"><span class="dot"></span><span class="lt">${esc(l.title)}</span><span class="tm">${esc(l.time)}</span></a>`).join("");
  const soon = m.comingSoon ? `<div class="lrow soonrow"><span class="dot"></span><span class="lt">${esc(m.comingSoon)}</span><span class="tm">Coming soon</span></div>` : "";
  return `<section class="card mod"><p class="eyebrow">${esc(m.title)}</p>${rows}${soon}</section>`;
}).join("");
write(course.slug, `${head(course.title, `/portal/${course.slug}/`)}
<div class="band"><div class="wrap"><p class="eyebrow">Core course</p><h1>${esc(course.title)}</h1><p class="sub">${lessons.length} short videos covering discovery, the pitch and the objection frameworks. About ${Math.round(totalSec / 60)} minutes in total. Watch them in order once, then go back to the part you're working on.</p><p><a class="btn" id="cc-continue" href="${lessons[0].url}">Start the course ${arrow}</a></p></div></div>
<div class="wrap pagepad"><div class="prog wide"><span id="cc-prog-text">0 of ${lessons.length} done</span><div class="bar"><i id="cc-prog-bar"></i></div></div>${overview}</div>
${foot({ type: "overview" })}`);

// ---------- dashboard ----------
const modCards = course.modules.map((m, mi) => {
  const ls = lessons.filter((l) => l.mi === mi);
  return `<a class="mcard" href="${ls[0].url}" data-module="${mi}"><p class="eyebrow">${esc(m.title.split(":")[0])}</p><p class="mname">${esc(m.title.split(":").slice(1).join(":").trim())}</p><p class="mcount"><span data-mcount="${mi}">0</span> of ${ls.length} done</p><div class="bar"><i data-mbar="${mi}"></i></div></a>`;
}).join("");
const live = `
<div class="lgrid">
<div class="card tile"><p class="eyebrow">Next call</p><div id="cc-t-next"><p class="muted">Not scheduled yet.</p></div></div>
<a class="card tile" href="/portal/checkin/"><p class="eyebrow">Weekly check-in</p><div id="cc-t-checkin"><p class="muted">Loading...</p></div></a>
<a class="card tile" href="/portal/numbers/"><p class="eyebrow">Your numbers</p><div id="cc-t-numbers"><p class="muted">Loading...</p></div></a>
<a class="card tile" href="/portal/calls/"><p class="eyebrow">Call reviews</p><div id="cc-t-calls"><p class="muted">Loading...</p></div></a>
</div>
<div class="twocol">
<section class="card"><p class="eyebrow">Your action items</p><div id="cc-t-actions"><p class="muted">Loading...</p></div><p class="more0"><a class="textlink" href="/portal/room/">Open your coaching room</a></p></section>
<section class="card"><p class="eyebrow">Latest in your coaching room</p><div id="cc-t-room"><p class="muted">Loading...</p></div></section>
</div>`;

write("", `${head("Dashboard", "/portal/")}
<div class="band"><div class="wrap dash-hero">
<div><p class="eyebrow">Coaching portal</p><h1 id="cc-hello">Welcome back</h1><p class="sub" id="cc-next-line">Pick up where you left off.</p><p><a class="btn" id="cc-continue" href="${lessons[0].url}">Start the course ${arrow}</a></p></div>
<div class="ring" aria-label="Course progress"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="cc-ring"/></svg><div class="rtxt"><b id="cc-pct">0%</b><span>core course</span></div></div>
</div></div>
<div class="wrap pagepad">
<h2 class="sect">This week</h2>
${live}
<h2 class="sect">${esc(course.title)}</h2>
<div class="mgrid">${modCards}</div>
<p class="more"><a class="textlink" href="/portal/${course.slug}/">See all ${lessons.length} lessons</a></p>
</div>
${foot({ type: "dashboard" })}`);

// ---------- admin ----------
write("admin", `${head("Admin", "")}
<div class="band"><div class="wrap"><p class="eyebrow">Admin</p><h1>Client progress</h1><p class="sub">Only you can see this page. Click a client to post recaps, action items and call reviews.</p></div></div>
<div class="wrap pagepad">
<section class="card"><div class="tablewrap"><table class="atable"><thead><tr><th>Client</th><th>Course</th><th>Check-in this week</th><th>Latest numbers</th><th>Calls to review</th><th>Open actions</th><th>Next call</th><th>Last seen</th></tr></thead><tbody id="cc-admin-rows"><tr><td colspan="8">Loading...</td></tr></tbody></table></div></section>
<section class="card"><p class="eyebrow">Add a client</p><p>In GoHighLevel, add the tag <b>portal-client</b> to their contact. Then send them <b>closeculture.io/login/?p=cp</b>. They type their email and get a one-time sign-in link.</p></section>
<section class="card" id="cc-script-check"><p class="eyebrow">Script check from the last build</p><p class="muted">Loading...</p></section>
</div>
${foot({ type: "admin" })}`);


// ---------- client tool pages ----------
write("checkin", `${head("Weekly check-in", "/portal/checkin/")}
<div class="band"><div class="wrap"><p class="eyebrow">Weekly check-in</p><h1>Before your next call</h1><p class="sub">A few quick questions so we can use our call on what you actually need. Fill it in the day before your session.</p></div></div>
<div class="wrap pagepad narrowish">
<p class="status" id="cc-ci-status"></p>
<form class="card form" id="cc-ci-form">
<label>What went well this week?<textarea name="wins" rows="3" maxlength="1500"></textarea></label>
<label>Where did you get stuck?<textarea name="stuck" rows="3" maxlength="1500"></textarea></label>
<label>What do you want to cover on our call?<textarea name="cover" rows="3" maxlength="1500"></textarea></label>
<label>How was your week, from 1 to 10?<select name="score"><option value="">Pick one</option>${[1,2,3,4,5,6,7,8,9,10].map((n) => `<option>${n}</option>`).join("")}</select></label>
<p class="err" id="cc-ci-err" role="alert"></p>
<button class="btn" type="submit">Send my check-in</button>
</form>
<h2 class="sect">Past check-ins</h2>
<div id="cc-ci-list"><p class="muted">Loading...</p></div>
</div>
${foot({ type: "checkin" })}`);

write("numbers", `${head("Your numbers", "/portal/numbers/")}
<div class="band"><div class="wrap"><p class="eyebrow">Your numbers</p><h1>Track your week</h1><p class="sub">Log your numbers once a week. Leave a box empty if it doesn't apply.<br>Your show rate and close rate come from what you enter here.</p></div></div>
<div class="wrap pagepad">
<form class="card form numform" id="cc-num-form">
<label class="wk">Week starting<select name="week" id="cc-num-week"></select></label>
<label>Conversations<input name="conversations" inputmode="decimal"></label>
<label>Calls booked<input name="booked" inputmode="decimal"></label>
<label>Shows<input name="shows" inputmode="decimal"></label>
<label>Closes<input name="closes" inputmode="decimal"></label>
<label>Cash collected ($)<input name="cash" inputmode="decimal"></label>
<div class="fullrow"><p class="err" id="cc-num-err" role="alert"></p><button class="btn" type="submit">Save this week</button> <span class="status inline" id="cc-num-status"></span></div>
</form>
<section class="card"><p class="eyebrow">Cash collected by week</p><div id="cc-num-chart" class="chart"><p class="muted">Your chart shows up after your first week.</p></div></section>
<section class="card"><p class="eyebrow">Every week</p><div class="tablewrap"><table class="atable"><thead><tr><th>Week</th><th>Conversations</th><th>Booked</th><th>Shows</th><th>Show rate</th><th>Closes</th><th>Close rate</th><th>Cash</th></tr></thead><tbody id="cc-num-rows"><tr><td colspan="8">Loading...</td></tr></tbody></table></div></section>
</div>
${foot({ type: "numbers" })}`);

write("calls", `${head("Call reviews", "/portal/calls/")}
<div class="band"><div class="wrap"><p class="eyebrow">Call reviews</p><h1>Send a call for review</h1><p class="sub">Paste the link to a sales call recording from Fathom, Zoom, Loom or Google Drive. My notes will show up under the call.</p></div></div>
<div class="wrap pagepad narrowish">
<form class="card form" id="cc-call-form">
<label>Call name<input name="title" maxlength="120" placeholder="The prospect's first name and the date"></label>
<label>Recording link<input name="link" maxlength="500" placeholder="https://"></label>
<label>Anything you want me to look at? (optional)<textarea name="notes" rows="3" maxlength="1500"></textarea></label>
<p class="err" id="cc-call-err" role="alert"></p>
<button class="btn" type="submit">Send for review</button> <span class="status inline" id="cc-call-status"></span>
</form>
<p class="small muted">Make sure I can open it. Set the link so anyone who has it can view it, or share it with justin@closeculture.io.</p>
<h2 class="sect">Your calls</h2>
<div id="cc-call-list"><p class="muted">Loading...</p></div>
</div>
${foot({ type: "calls" })}`);

write("room", `${head("Coaching room", "/portal/room/")}
<div class="band"><div class="wrap"><p class="eyebrow">Coaching room</p><h1>Your private room</h1><p class="sub">Your next call, your action items, and the recaps, recordings and docs from our sessions. Only you and I can see this.</p></div></div>
<div class="wrap pagepad">
<div class="twocol">
<section class="card"><p class="eyebrow">Next call</p><div id="cc-room-next"><p class="muted">Loading...</p></div></section>
<section class="card"><p class="eyebrow">Action items</p><div id="cc-room-actions"><p class="muted">Loading...</p></div></section>
</div>
<h2 class="sect">Recaps, recordings and docs</h2>
<div id="cc-room-items"><p class="muted">Loading...</p></div>
</div>
${foot({ type: "room" })}`);

write("admin/client", `${head("Client", "")}
<div class="band"><div class="wrap"><p class="eyebrow"><a href="/portal/admin/" class="bandlink">All clients</a></p><h1 id="cc-ac-name">Client</h1><p class="sub"><span id="cc-ac-email"></span> <span id="cc-ac-sub">Loading...</span></p>
<form class="nameform" id="cc-ac-nameform"><input name="name" maxlength="80" placeholder="Client's name" aria-label="Client's name"><button class="btn btn-sm btn-ghost-dark" type="submit">Save name</button> <span class="status inline"></span></form></div></div>
<div class="wrap pagepad">
<p class="err" id="cc-ac-err" role="alert"></p>
<div class="twocol">
<section class="card"><p class="eyebrow">Next call</p>
<form class="form" id="cc-ac-next"><label>Date and time<input type="datetime-local" name="at"></label><label>Meeting or booking link<input name="link" placeholder="https://"></label><label>Note (optional)<input name="note" maxlength="200"></label><button class="btn" type="submit">Save next call</button> <span class="status inline"></span></form></section>
<section class="card"><p class="eyebrow">Action items</p>
<form class="form inlineform" id="cc-ac-action"><input name="text" maxlength="300" placeholder="New action item"><button class="btn" type="submit">Add</button></form>
<div id="cc-ac-actions"></div></section>
</div>
<section class="card"><p class="eyebrow">Post to their coaching room</p>
<form class="form" id="cc-ac-room">
<div class="row2"><label>Type<select name="type"><option value="recap">Call recap</option><option value="recording">Recording</option><option value="doc">Coaching doc</option><option value="note">Note</option></select></label><label>Title<input name="title" maxlength="120" placeholder="For example: Call 3 recap"></label></div>
<label>Link (optional)<input name="link" placeholder="https:// (Fathom share link, Google Doc, PDF)"></label>
<label>Text (optional)<textarea name="body" rows="5" maxlength="4000" placeholder="Summary, what we covered, what to do next"></textarea></label>
<button class="btn" type="submit">Post to room</button> <span class="status inline"></span>
</form>
<div id="cc-ac-roomlist"></div></section>
<section class="card"><p class="eyebrow">Calls sent for review</p><div id="cc-ac-calls"></div></section>
<div class="twocol">
<section class="card"><p class="eyebrow">Check-ins</p><div id="cc-ac-checkins"></div></section>
<section class="card"><p class="eyebrow">Numbers</p><div class="tablewrap"><table class="atable"><thead><tr><th>Week</th><th>Conv.</th><th>Booked</th><th>Shows</th><th>Closes</th><th>Cash</th></tr></thead><tbody id="cc-ac-numbers"></tbody></table></div></section>
</div>
<section class="card"><p class="eyebrow">Core course</p><div id="cc-ac-course"></div></section>
</div>
${foot({ type: "adminClient" })}`);

fs.writeFileSync(path.join(ROOT, "netlify", "lib", "script-report.mjs"), `// Written by tools/build-portal.mjs. Shown only on the admin page.\nexport const SCRIPT_REPORT = ${JSON.stringify({ builtAt: new Date().toISOString(), issues, notes, flags }, null, 2)};\n`);
fs.writeFileSync(path.join(SRC, "last-build-report.txt"), [
  `Built ${lessons.length} lessons from ${course.doc}`,
  "", "To look at:", ...(issues.length ? issues : ["(none)"]),
  "", "Hidden or renamed:", ...notes, "",
].join("\n"));
console.log(`portal: ${lessons.length} lessons, ${issues.length} issues, ${notes.length} notes`);
for (const s of issues) console.log("  ISSUE " + s);
