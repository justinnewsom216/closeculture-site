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
const head = (title) => `<!DOCTYPE html>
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
<link rel="stylesheet" href="/assets/portal.css?v=1">
</head>
<body>
<header class="site-header"><div class="wrap">
<a class="brand" href="/portal/" aria-label="Coaching portal home"><img src="/assets/cc-mark.png" alt=""><span>CLOSE <b>CULTURE</b></span></a>
<nav class="nav" aria-label="Portal">
<a href="/portal/">Dashboard</a>
<a href="/portal/${course.slug}/" class="hide-sm">Core course</a>
<a class="btn btn-ghost" href="/api/logout">Sign out</a>
</nav></div></header>
<main>`;

const foot = (pageData) => `</main>
<footer class="pfoot"><div class="wrap"><p id="cc-licensed">Private coaching portal for Close Culture 1:1 clients. Please don't share your access.</p></div></footer>
<script>window.CC_COURSE=${JSON.stringify({
  slug: course.slug,
  title: course.title,
  lessons: lessons.map((l) => ({ id: l.id, n: l.n, title: l.title, time: l.time, url: l.url, mi: l.mi, video: !!l.video })),
  modules: course.modules.map((m) => ({ title: m.title, comingSoon: m.comingSoon || "" })),
  page: pageData || {},
})};</script>
<script src="/assets/portal.js?v=1"></script>
</body>
</html>`;

const arrow = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`;
const back = `<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>`;

function sidebar(activeId) {
  const mods = course.modules.map((m, mi) => {
    const items = lessons.filter((l) => l.mi === mi).map((l) =>
      `<a href="${l.url}" data-lesson="${l.id}"${l.id === activeId ? ' class="cur" aria-current="page"' : ""}><span class="dot"></span><span><span class="ln">${l.n}.</span> ${esc(l.title)}</span></a>`).join("");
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
    : `<div class="video empty"><div><p class="vtag">Video</p><p class="vmsg">Video coming soon</p><p class="vsub">Read the written companion below in the meantime.</p></div></div>`;
  const body = l.body || `<p>This lesson's written companion isn't ready yet.</p>`;
  const nextBtn = next
    ? `<a class="btn" href="${next.url}" data-done="${l.id}">Mark done and continue ${arrow}</a>`
    : `<a class="btn" href="/portal/" data-done="${l.id}">Mark done and finish ${arrow}</a>`;
  const prevBtn = prev ? `<a class="btn btn-ghost" href="${prev.url}">${back} Back</a>` : `<a class="btn btn-ghost" href="/portal/${course.slug}/">${back} All lessons</a>`;
  const soon = !next && course.modules[l.mi].comingSoon
    ? `<div class="soon"><p class="eyebrow">Coming soon</p><p>${esc(course.modules[l.mi].comingSoon)} will be added here.</p></div>` : "";

  write(`${course.slug}/${pad(l.n)}-${slugify(l.title)}`, `${head(l.title)}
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
    `<a class="lrow" href="${l.url}" data-lesson="${l.id}"><span class="dot"></span><span class="lt"><span class="ln">${l.n}.</span> ${esc(l.title)}</span><span class="tm">${esc(l.time)}</span></a>`).join("");
  const soon = m.comingSoon ? `<div class="lrow soonrow"><span class="dot"></span><span class="lt">${esc(m.comingSoon)}</span><span class="tm">Coming soon</span></div>` : "";
  return `<section class="card mod"><p class="eyebrow">${esc(m.title)}</p>${rows}${soon}</section>`;
}).join("");
write(course.slug, `${head(course.title)}
<div class="band"><div class="wrap"><p class="eyebrow">Core course</p><h1>${esc(course.title)}</h1><p class="sub">${lessons.length} short videos covering discovery, the pitch and the objection frameworks. About ${Math.round(totalSec / 60)} minutes in total. Watch it in order once, then go back to the part you're working on.</p><p><a class="btn" id="cc-continue" href="${lessons[0].url}">Start lesson 1 ${arrow}</a></p></div></div>
<div class="wrap pagepad"><div class="prog wide"><span id="cc-prog-text">0 of ${lessons.length} done</span><div class="bar"><i id="cc-prog-bar"></i></div></div>${overview}</div>
${foot({ type: "overview" })}`);

// ---------- dashboard ----------
const modCards = course.modules.map((m, mi) => {
  const ls = lessons.filter((l) => l.mi === mi);
  return `<a class="mcard" href="${ls[0].url}" data-module="${mi}"><p class="eyebrow">${esc(m.title.split(":")[0])}</p><p class="mname">${esc(m.title.split(":").slice(1).join(":").trim())}</p><p class="mcount"><span data-mcount="${mi}">0</span> of ${ls.length} done</p><div class="bar"><i data-mbar="${mi}"></i></div></a>`;
}).join("");
const next = [
  ["Weekly check-in", "A short form before each call: your wins, where you got stuck and what you want to cover."],
  ["Your numbers", "Log your weekly numbers and watch the trend over the program."],
  ["Call reviews", "Upload your sales calls for review and see my notes next to each one."],
  ["Your coaching room", "Your call recaps, recordings, coaching docs and action items in one private place."],
].map(([t, d]) => `<div class="card later"><p class="eyebrow">Opening soon</p><h3>${t}</h3><p>${d}</p></div>`).join("");

write("", `${head("Dashboard")}
<div class="band"><div class="wrap dash-hero">
<div><p class="eyebrow">Coaching portal</p><h1 id="cc-hello">Welcome back</h1><p class="sub" id="cc-next-line">Pick up where you left off.</p><p><a class="btn" id="cc-continue" href="${lessons[0].url}">Start lesson 1 ${arrow}</a></p></div>
<div class="ring" aria-label="Course progress"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" class="rbg"/><circle cx="60" cy="60" r="52" class="rfg" id="cc-ring"/></svg><div class="rtxt"><b id="cc-pct">0%</b><span>core course</span></div></div>
</div></div>
<div class="wrap pagepad">
<h2 class="sect">${esc(course.title)}</h2>
<div class="mgrid">${modCards}</div>
<p class="more"><a class="textlink" href="/portal/${course.slug}/">See all ${lessons.length} lessons</a></p>
<h2 class="sect">Coming to your portal</h2>
<div class="lgrid">${next}</div>
</div>
${foot({ type: "dashboard" })}`);

// ---------- admin ----------
write("admin", `${head("Admin")}
<div class="band"><div class="wrap"><p class="eyebrow">Admin</p><h1>Client progress</h1><p class="sub">Only you can see this page. Each row is a client with portal access.</p></div></div>
<div class="wrap pagepad">
<section class="card"><div class="tablewrap"><table class="atable"><thead><tr><th>Client</th><th>Lessons done</th><th>Current module</th><th>Last lesson finished</th><th>Last seen</th></tr></thead><tbody id="cc-admin-rows"><tr><td colspan="5">Loading...</td></tr></tbody></table></div></section>
<section class="card"><p class="eyebrow">Add a client</p><p>In GoHighLevel, add the tag <b>portal-client</b> to their contact. Then send them <b>closeculture.io/login/?p=cp</b>. They type their email and get a one-time sign-in link.</p></section>
<section class="card"><p class="eyebrow">Script check from the last build</p>
${issues.length ? `<p><b>${issues.length} thing${issues.length > 1 ? "s" : ""} to look at:</b></p><ul>${issues.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>` : "<p>No problems found in the script text.</p>"}
<details><summary>What was hidden or renamed (${notes.length})</summary><ul>${notes.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></details>
</section>
</div>
${foot({ type: "admin" })}`);

fs.writeFileSync(path.join(SRC, "last-build-report.txt"), [
  `Built ${lessons.length} lessons from ${course.doc}`,
  "", "To look at:", ...(issues.length ? issues : ["(none)"]),
  "", "Hidden or renamed:", ...notes, "",
].join("\n"));
console.log(`portal: ${lessons.length} lessons, ${issues.length} issues, ${notes.length} notes`);
for (const s of issues) console.log("  ISSUE " + s);
