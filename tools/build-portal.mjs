// Builds the coaching portal from portal-content/<course>/ folders.
// Each course folder has course.json (locked titles, order, times, tracks) and the scripts doc.
// Lesson text comes from the doc, matched by "Video N:" headings, and is copied exactly.
// Hidden from clients: paragraphs marked [Justin to confirm ...] and story spots
// (from a [JUSTIN STORY ...] paragraph through its "Reply: ..." line).
// Folders whose name starts with "_" are templates and are skipped.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mammoth from "mammoth";
import { parse } from "node-html-parser";
import { shellHeader } from "../netlify/lib/portal-shell.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = path.join(ROOT, "portal-content");
const OUT = path.join(ROOT, "site", "portal");

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pad = (n) => String(n).padStart(2, "0");
const slugify = (s) => s.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const TRACK_LABEL = { rep: "Sales reps", founder: "Founders" };
const RESERVED = ["admin", "checkin", "numbers", "calls", "room", "courses", "plan", "documents", "offer", "demos", "docs"];

async function loadCourse(dir) {
  const SRC = path.join(CONTENT, dir);
  const course = JSON.parse(fs.readFileSync(path.join(SRC, "course.json"), "utf8"));
  if (!course.slug || RESERVED.includes(course.slug)) throw new Error(`${dir}: course.json needs a slug that isn't one of ${RESERVED.join(", ")}`);
  course.tracks = (course.tracks && course.tracks.length ? course.tracks : ["rep"]).filter((t) => TRACK_LABEL[t]);
  course.idPrefix = course.idPrefix || course.slug + "-";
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
    l.id = course.idPrefix + pad(l.n);
    l.url = `/portal/${course.slug}/${pad(l.n)}-${slugify(l.title)}/`;
    l.idx = i;
  });
  const tag = (s) => `${course.title}, ${s}`;
  return { course, lessons, issues: issues.map(tag), notes: notes.map(tag), flags: flags.map(tag), dir };
}

const dirs = fs.readdirSync(CONTENT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith("_") && fs.existsSync(path.join(CONTENT, d.name, "course.json")))
  .map((d) => d.name).sort();
const built = [];
for (const d of dirs) built.push(await loadCourse(d));
built.sort((a, b) => (a.course.order || 99) - (b.course.order || 99));
const issues = built.flatMap((b) => b.issues);
const notes = built.flatMap((b) => b.notes);
const flags = built.flatMap((b) => b.flags);

// ---------- shared layout ----------
// One shared header and tab bar (netlify/lib/portal-shell.mjs). active: home, plan, docs, calls, checkin or "".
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
<link rel="stylesheet" href="/assets/portal.css?v=9">
<link rel="stylesheet" href="/assets/portal-shell.css?v=7">
</head>
<body class="pbody">
${shellHeader(active)}
<main>`;

const COURSE_DATA = built.map(({ course, lessons }) => ({
  slug: course.slug,
  title: course.title,
  tracks: course.tracks,
  lessons: lessons.map((l) => ({ id: l.id, n: l.n, title: l.title, time: l.time, url: l.url, mi: l.mi, video: !!l.video })),
  modules: course.modules.map((m) => ({ title: m.title, comingSoon: m.comingSoon || "" })),
}));
const foot = (pageData) => `</main>
<footer class="pfoot"><div class="wrap"><p id="cc-licensed">Private coaching portal. Please don't share your login.</p></div></footer>
<script>window.CC=${JSON.stringify({ courses: COURSE_DATA, page: pageData || {} })};</script>
<script src="/assets/portal.js?v=7"></script>
<script src="/assets/portal-tools.js?v=11"></script>
</body>
</html>`;

const arrow = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const back = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`;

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

const minutes = (ls) => Math.round(ls.reduce((s, l) => { const [m, sec] = l.time.split(":").map(Number); return s + m * 60 + sec; }, 0) / 60);

// ---------- course pages ----------
for (const { course, lessons } of built) {
  const sidebar = (activeId) => {
    const mods = course.modules.map((m, mi) => {
      const items = lessons.filter((l) => l.mi === mi).map((l) =>
        `<a href="${l.url}" data-lesson="${l.id}"${l.id === activeId ? ' class="cur" aria-current="page"' : ""}><span class="dot"></span><span>${esc(l.title)}</span></a>`).join("");
      const soon = m.comingSoon ? `<span class="soonrow"><span class="dot"></span><span>${esc(m.comingSoon)}<em>Coming soon</em></span></span>` : "";
      return `<p class="mtitle">${esc(m.title)}</p>${items}${soon}`;
    }).join("");
    return `<aside class="side"><div class="prog"><span id="cc-prog-text">0 of ${lessons.length} done</span><div class="bar"><i id="cc-prog-bar"></i></div></div><nav aria-label="Lessons">${mods}</nav></aside>`;
  };

  fs.rmSync(path.join(OUT, course.slug), { recursive: true, force: true });
  for (const l of lessons) {
    const prev = lessons[l.idx - 1];
    const next = lessons[l.idx + 1];
    const video = l.video
      ? `<div class="video">${embed(l.video)}</div>`
      : `<div class="video empty" data-video-slot="${l.id}"><div><p class="vtag">Video</p><p class="vmsg">Video coming soon</p><p class="vsub">For now, read the written version below.</p></div></div>`;
    const body = l.body || `<p>This lesson's written version isn't ready yet.</p>`;
    const nextBtn = next
      ? `<a class="btn" href="${next.url}" data-done="${l.id}">Mark done and continue ${arrow}</a>`
      : `<a class="btn" href="/portal/" data-done="${l.id}">Mark done and finish ${arrow}</a>`;
    const prevBtn = prev ? `<a class="btn btn-ghost" href="${prev.url}">${back} Back</a>` : `<a class="btn btn-ghost" href="/portal/${course.slug}/">${back} All lessons</a>`;
    const soon = !next && course.modules[l.mi].comingSoon
      ? `<div class="soon"><p class="eyebrow">Coming soon</p><p>${esc(course.modules[l.mi].comingSoon)} will be added here.</p></div>` : "";

    write(`${course.slug}/${pad(l.n)}-${slugify(l.title)}`, `${head(l.title, "")}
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
${foot({ type: "lesson", course: course.slug, id: l.id })}`);
  }

  const overview = course.modules.map((m, mi) => {
    const rows = lessons.filter((l) => l.mi === mi).map((l) =>
      `<a class="lrow" href="${l.url}" data-lesson="${l.id}"><span class="dot"></span><span class="lt">${esc(l.title)}</span><span class="tm">${esc(l.time)}</span></a>`).join("");
    const soon = m.comingSoon ? `<div class="lrow soonrow"><span class="dot"></span><span class="lt">${esc(m.comingSoon)}</span><span class="tm">Coming soon</span></div>` : "";
    return `<section class="card mod"><p class="eyebrow">${esc(m.title)}</p>${rows}${soon}</section>`;
  }).join("");
  const blurb = course.blurb ? esc(course.blurb) + " " : "";
  write(course.slug, `${head(course.title, "")}
<div class="band"><div class="wrap"><p class="eyebrow">Course</p><h1>${esc(course.title)}</h1><p class="sub">${blurb}${lessons.length} short videos, about ${minutes(lessons)} minutes in total. Watch them in order once, then go back to the part you're working on.</p><p><a class="btn" id="cc-continue" href="${lessons[0].url}">Start the course ${arrow}</a></p></div></div>
<div class="wrap pagepad"><div class="prog wide"><span id="cc-prog-text">0 of ${lessons.length} done</span><div class="bar"><i id="cc-prog-bar"></i></div></div>${overview}</div>
${foot({ type: "overview", course: course.slug })}`);
}

// ---------- courses list ----------
const courseCards = built.map(({ course, lessons }) =>
  `<a class="card ccard" href="/portal/${course.slug}/" data-course="${course.slug}" hidden><p class="eyebrow">${course.tracks.map((t) => TRACK_LABEL[t]).join(" and ")}</p><h3>${esc(course.title)}</h3><p class="muted">${lessons.length} lessons &middot; about ${minutes(lessons)} minutes</p><p class="mcount"><span data-ccount="${course.slug}">0</span> of ${lessons.length} done</p><div class="bar"><i data-cbar="${course.slug}"></i></div></a>`).join("");
write("courses", `${head("Courses", "")}
<div class="band"><div class="wrap"><p class="eyebrow">Courses</p><h1>Your courses</h1><p class="sub">Everything you have access to is here. New courses show up as they're added.</p></div></div>
<div class="wrap pagepad"><div class="cgrid" id="cc-courses">${courseCards}</div><p class="muted" id="cc-no-courses" hidden>Your courses will show up here once they're ready.</p></div>
${foot({ type: "courses" })}`);

// ---------- Home ----------
const redirect = (to) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex, nofollow"><title>Moved | Close Culture Coaching</title><meta http-equiv="refresh" content="0;url=${to}"><script>location.replace(${JSON.stringify(to)}.split("#")[0] + location.search + (${JSON.stringify(to)}.indexOf("#") >= 0 ? "#" + ${JSON.stringify(to)}.split("#")[1] : ""));</script></head><body><p><a href="${to}">This page moved. Open it here.</a></p></body></html>`;
write("", `${head("Home", "home")}
<div class="band band-home"><div class="wrap">
<p class="eyebrow">Coaching portal</p><h1 id="cc-hello">Welcome back</h1>
<p class="sub" id="cc-home-sub">Here's what's next. Everything else is one tap away in the tabs.</p>
</div></div>
<div class="wrap pagepad home">
<div class="homegrid">
<section class="card hero-card" id="cc-h-plan">
<div class="hero-top"><div><p class="eyebrow">Your action items</p><p class="big" id="cc-h-progtext">Loading...</p></div><a class="btn btn-sm" id="cc-h-open" href="/portal/plan/">Open Start Here ${arrow}</a></div>
<div class="bar"><i id="cc-h-bar"></i></div>
<div id="cc-h-due"></div>
<p class="more0"><a class="textlink" id="cc-h-all" href="/portal/plan/">See your whole plan</a></p>
</section>
<div class="homeside">
<section class="card next-card" id="cc-h-next" hidden><p class="eyebrow">Next call</p><div id="cc-h-nextbody"></div></section>
<section class="card" id="cc-h-new" hidden><p class="eyebrow">Latest from Justin</p><div id="cc-h-newbody"></div></section>
</div>
</div>
</div>
${foot({ type: "dashboard" })}`);

// ---------- My Plan ----------
write("plan", `${head("My Plan", "plan")}
<div class="band"><div class="wrap"><p class="eyebrow">My Plan</p><h1>Your plan</h1><p class="sub">Your plan pages, your progress week by week, and every action item. Start Here is your one to-do list.</p></div></div>
<div class="wrap pagepad">
<div id="cc-plan"><p class="muted">Loading...</p></div>
</div>
${foot({ type: "plan" })}`);

// ---------- Offer ----------
write("offer", `${head("Offer", "offer")}
<div class="band"><div class="wrap"><p class="eyebrow">Offer</p><h1>Your offer</h1><p class="sub">Your Offer Build, deck, pitch guide, script and proposal template. Everything you sell from, in one place.</p></div></div>
<div class="wrap pagepad">
<div id="cc-offer"><p class="muted">Loading...</p></div>
</div>
${foot({ type: "offer" })}`);

// ---------- My Documents ----------
write("documents", `${head("My Documents", "docs")}
<div class="band"><div class="wrap"><p class="eyebrow">My Documents</p><h1>Your documents</h1><p class="sub">Your worksheets, proof and outreach files. Everything opens right here in the portal, so you don't need Drive access.</p></div></div>
<div class="wrap pagepad">
<div id="cc-docs"><p class="muted">Loading...</p></div>
</div>
${foot({ type: "documents" })}`);

// ---------- a PDF, opened inside the portal ----------
write("view", `${head("Document", "")}
<div class="viewbar"><div class="wrap">
<a class="btn btn-sm btn-ghost-dark" id="cc-v-back" href="/portal/documents/">${back} Back</a>
<h1 id="cc-v-title">Document</h1>
<span class="vbtns"><a class="btn btn-sm btn-ghost-dark" id="cc-v-full" href="#" target="_blank" rel="noopener">Full screen</a><a class="btn btn-sm" id="cc-v-dl" href="#" download>Download</a></span>
</div></div>
<div class="viewwrap"><iframe id="cc-v-frame" title="Document" src="about:blank"></iframe><p class="err" id="cc-v-err" role="alert"></p></div>
${foot({ type: "view" })}`);

// Old addresses go to their new homes, so saved links keep working.
write("room", redirect("/portal/plan/"));
write("numbers", redirect("/portal/checkin/#numbers"));
// Demo videos stay off the tabs until there's a real video. The page still works if linked.
write("demos", `${head("Demo videos", "docs")}
<div class="band"><div class="wrap"><p class="eyebrow">Demo videos</p><h1>Demo videos</h1><p class="sub">Short videos on what we're working on together.</p></div></div>
<div class="wrap pagepad"><div id="cc-sec-items" data-section="demos"><p class="muted">Loading...</p></div></div>
${foot({ type: "section", section: "demos" })}`);

// ---------- admin ----------
write("admin", `${head("Admin", "")}
<div class="band"><div class="wrap"><p class="eyebrow">Admin</p><h1>Client progress</h1><p class="sub">Only you can see this page. Click a client to post recaps, videos, action items and call reviews.</p></div></div>
<div class="wrap pagepad">
<section class="card"><div class="tablewrap"><table class="atable"><thead><tr><th>Client</th><th>Track</th><th>Check-in this week</th><th>Latest numbers</th><th>Calls to review</th><th>Open actions</th><th>Next call</th><th>Last seen</th></tr></thead><tbody id="cc-admin-rows"><tr><td colspan="8">Loading...</td></tr></tbody></table></div></section>
<section class="card"><p class="eyebrow">Add a client</p>
<form class="form inlineform addclient" id="cc-add-client"><input name="email" type="email" placeholder="Client's email" required><input name="name" placeholder="Their name"><button class="btn" type="submit">Add client</button></form>
<p class="err" id="cc-add-err" role="alert"></p>
<p class="small">This puts them on your list so you can set up their room now. To let them sign in, their GoHighLevel contact needs the tag <b>portal-client</b>, plus <b>portal-rep</b> or <b>portal-founder</b> for the courses they should see (no track tag means rep). Then send them <b>closeculture.io/login/?p=cp</b>.</p>
<p class="small">To end someone's access, remove <b>portal-client</b>. They're signed out the next time they open the portal.</p></section>
<section class="card" id="cc-script-check"><p class="eyebrow">Script check from the last build</p><p class="muted">Loading...</p></section>
</div>
${foot({ type: "admin" })}`);

// ---------- Check-in and Numbers ----------
write("checkin", `${head("Check-in and Numbers", "checkin")}
<div class="band"><div class="wrap"><p class="eyebrow">Check-in and Numbers</p><h1>Your week</h1><p class="sub">Send a quick check-in the day before our call, and log your numbers once a week.</p>
<p class="pills"><a class="pill-link" href="#checkin">Weekly check-in</a><a class="pill-link" href="#numbers">Your numbers</a></p></div></div>
<div class="wrap pagepad">
<section id="checkin" class="anchor">
<h2 class="sect">Weekly check-in</h2>
<p class="status" id="cc-ci-status"></p>
<form class="card form" id="cc-ci-form">
<label>What went well this week?<textarea name="wins" rows="3" maxlength="1500"></textarea></label>
<label>Where did you get stuck?<textarea name="stuck" rows="3" maxlength="1500"></textarea></label>
<label>What do you want to cover on our call?<textarea name="cover" rows="3" maxlength="1500"></textarea></label>
<label>How was your week, from 1 to 10?<select name="score"><option value="">Pick one</option>${[1,2,3,4,5,6,7,8,9,10].map((n) => `<option>${n}</option>`).join("")}</select></label>
<p class="err" id="cc-ci-err" role="alert"></p>
<button class="btn" type="submit">Send my check-in</button>
</form>
<div id="cc-ci-list"></div>
</section>
<section id="numbers" class="anchor">
<h2 class="sect">Your numbers</h2>
<p class="muted lead2">Leave a box empty if it doesn't apply. Your show rate and close rate come from what you enter here.</p>
<form class="card form numform" id="cc-num-form">
<label class="wk">Week starting<select name="week" id="cc-num-week"></select></label>
<label>Conversations<input name="conversations" inputmode="decimal"></label>
<label>Calls booked<input name="booked" inputmode="decimal"></label>
<label>Shows<input name="shows" inputmode="decimal"></label>
<label>Closes<input name="closes" inputmode="decimal"></label>
<label>Cash collected ($)<input name="cash" inputmode="decimal"></label>
<div class="fullrow"><p class="err" id="cc-num-err" role="alert"></p><button class="btn" type="submit">Save this week</button> <span class="status inline" id="cc-num-status"></span></div>
</form>
<div id="cc-num-history" hidden>
<section class="card"><p class="eyebrow">Cash collected by week</p><div id="cc-num-chart" class="chart"></div></section>
<section class="card"><p class="eyebrow">Every week</p><div class="tablewrap"><table class="atable"><thead><tr><th>Week</th><th>Conversations</th><th>Booked</th><th>Shows</th><th>Show rate</th><th>Closes</th><th>Close rate</th><th>Cash</th></tr></thead><tbody id="cc-num-rows"></tbody></table></div></section>
</div>
</section>
</div>
${foot({ type: "checkin" })}`);

// ---------- Call Reviews ----------
write("calls", `${head("Call Reviews", "calls")}
<div class="band"><div class="wrap"><p class="eyebrow">Call Reviews</p><h1>Your call reviews</h1><p class="sub">Each review starts with your score, your top three fixes and your next action. To get another call reviewed, paste the recording link below.</p></div></div>
<div class="wrap pagepad narrowish">
<div id="cc-reviews"><p class="muted">Loading...</p></div>
<h2 class="sect">Send a call for review</h2>
<form class="card form" id="cc-call-form">
<label>Paste the recording link<input name="link" maxlength="500" placeholder="https:// (Fathom, Zoom, Loom or Google Drive)"></label>
<p class="small muted">Make sure I can open it. Set the link so anyone who has it can view it, or share it with justin@closeculture.io.</p>
<p class="err" id="cc-call-err" role="alert"></p>
<button class="btn" type="submit">Send for review</button> <span class="status inline" id="cc-call-status"></span>
</form>
<div id="cc-call-sent"></div>
</div>
${foot({ type: "calls" })}`);

write("admin/client", `${head("Client", "")}
<div class="band"><div class="wrap"><p class="eyebrow"><a href="/portal/admin/" class="bandlink">All clients</a></p><h1 id="cc-ac-name">Client</h1><p class="sub"><span id="cc-ac-email"></span> <span id="cc-ac-sub">Loading...</span></p>
<p><a class="btn btn-sm" id="cc-ac-viewas" href="/portal/">See their portal</a></p>
<form class="nameform" id="cc-ac-nameform"><input name="name" maxlength="80" placeholder="Client's name" aria-label="Client's name"><button class="btn btn-sm btn-ghost-dark" type="submit">Save name</button> <span class="status inline"></span></form></div></div>
<div class="wrap pagepad">
<p class="err" id="cc-ac-err" role="alert"></p>
<section class="card"><p class="eyebrow">Their progress</p><div id="cc-ac-prog"><p class="muted">Loading...</p></div></section>
<div class="twocol">
<section class="card"><p class="eyebrow">Next call</p>
<form class="form" id="cc-ac-next"><label>Date and time<input type="datetime-local" name="at"></label><label>Meeting or booking link<input name="link" placeholder="https://"></label><label>Note (optional)<input name="note" maxlength="200"></label><button class="btn" type="submit">Save next call</button> <span class="status inline"></span></form></section>
<section class="card"><p class="eyebrow">Action items</p>
<form class="form inlineform" id="cc-ac-action"><input name="text" maxlength="300" placeholder="New action item"><button class="btn" type="submit">Add</button></form>
<div id="cc-ac-actions"></div></section>
</div>
<section class="card"><p class="eyebrow">Post to their portal</p>
<form class="form" id="cc-ac-room">
<div class="row2"><label>Section<select name="section"><option value="coaching">My Plan</option><option value="offer">Offer</option><option value="docs">My Documents</option><option value="calls">Call Reviews</option><option value="demos">Demo videos (hidden tab)</option></select></label><label class="checkline"><input type="checkbox" name="pin" value="1"> Pin it</label></div>
<div class="row2"><label>Type<select name="type"><option value="recap">Call recap</option><option value="video">Video</option><option value="recording">Recording</option><option value="doc">Coaching doc</option><option value="note">Note</option></select></label><label>Title<input name="title" maxlength="120" placeholder="For example: Call 3 recap"></label></div>
<label>Link (optional)<input name="link" placeholder="https:// (Loom, Vimeo or YouTube for a video. Fathom or Google Doc for the rest)"></label>
<label>File (optional)<input name="file" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp"><span class="hint">PDF, Word, Excel, PowerPoint, images or text. Up to 4 MB.</span></label>
<label>Text (optional)<textarea name="body" rows="5" maxlength="4000" placeholder="Summary, what we covered, what to do next"></textarea></label>
<button class="btn" type="submit">Post it</button> <span class="status inline"></span>
</form>
</section>
<section class="card" id="cc-ac-items"><div class="ahead"><p class="eyebrow">What's in their portal</p><div class="afilter" id="cc-ac-filter" role="group" aria-label="Filter by tab"></div></div><div id="cc-ac-roomlist"><p class="muted">Loading...</p></div></section>
<section class="card"><p class="eyebrow">Calls sent for review</p><div id="cc-ac-calls"></div></section>
<div class="twocol">
<section class="card"><p class="eyebrow">Check-ins</p><div id="cc-ac-checkins"></div></section>
<section class="card"><p class="eyebrow">Numbers</p><div class="tablewrap"><table class="atable"><thead><tr><th>Week</th><th>Conv.</th><th>Booked</th><th>Shows</th><th>Closes</th><th>Cash</th></tr></thead><tbody id="cc-ac-numbers"></tbody></table></div></section>
</div>
<p class="muted small" id="cc-ac-tracks"></p>
</div>
${foot({ type: "adminClient" })}`);



// ---------- admin: course videos ----------
const vidRows = built.map(({ course, lessons }) => `<section class="card"><p class="eyebrow">${esc(course.title)}</p>${course.modules.map((m, mi) => `<p class="vmod">${esc(m.title)}</p>` + lessons.filter((l) => l.mi === mi).map((l) =>
  `<form class="vrow" data-vlesson="${l.id}"><label><span class="vt">${esc(l.title)} <span class="muted">${esc(l.time)}</span></span><input name="link" placeholder="Loom, Vimeo, YouTube or .mp4 link" value=""></label><button class="btn btn-sm" type="submit">Save</button><span class="status inline"></span></form>`).join("")).join("")}</section>`).join("");
write("admin/videos", `${head("Course videos", "")}
<div class="band"><div class="wrap"><p class="eyebrow"><a href="/portal/admin/" class="bandlink">Admin</a></p><h1>Course videos</h1><p class="sub">Paste the link for each lesson and press Save. Clients see it right away. Clear a box and save to take a video down.</p></div></div>
<div class="wrap pagepad narrowish"><p class="err" id="cc-v-err" role="alert"></p>${vidRows}</div>
${foot({ type: "adminVideos" })}`);

// ---------- server files ----------
fs.writeFileSync(path.join(ROOT, "netlify", "lib", "portal-courses.mjs"), `// Written by tools/build-portal.mjs. Which lessons belong to which course, and which tracks can see it.\nexport const COURSES = ${JSON.stringify(built.map(({ course, lessons }) => ({ slug: course.slug, title: course.title, tracks: course.tracks, lessons: lessons.map((l) => l.id) })), null, 2)};\n`);
fs.writeFileSync(path.join(ROOT, "netlify", "lib", "script-report.mjs"), `// Written by tools/build-portal.mjs. Shown only on the admin page.\nexport const SCRIPT_REPORT = ${JSON.stringify({ builtAt: new Date().toISOString(), issues, notes, flags }, null, 2)};\n`);
for (const b of built) {
  fs.writeFileSync(path.join(CONTENT, b.dir, "last-build-report.txt"), [
    `Built ${b.lessons.length} lessons from ${b.course.doc}`,
    "", "To look at:", ...(b.issues.length ? b.issues : ["(none)"]),
    "", "Words to check:", ...(b.flags.length ? b.flags : ["(none)"]),
    "", "Hidden or renamed:", ...b.notes, "",
  ].join("\n"));
}
console.log(`portal: ${built.length} course(s), ${built.reduce((s, b) => s + b.lessons.length, 0)} lessons, ${issues.length} issues, ${notes.length} notes, ${flags.length} flags`);
for (const s of issues) console.log("  ISSUE " + s);
