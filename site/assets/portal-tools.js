// Coaching portal tools: dashboard tiles, check-in, numbers, call reviews, coaching room, admin pages.
(function () {
  var CC = window.CC || { courses: [], page: {} };
  var type = (CC.page || {}).type;
  var TRACK_LABEL = { rep: "Sales reps", founder: "Founders" };
  function coursesFor(tracks) { tracks = tracks && tracks.length ? tracks : ["rep"]; return CC.courses.filter(function (c) { return c.tracks.some(function (t) { return tracks.indexOf(t) >= 0; }); }); }
  function videoEmbed(u) {
    var m, src = null;
    if ((m = u.match(/youtu\.be\/([\w-]+)/)) || (m = u.match(/youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)([\w-]+)/))) src = "https://www.youtube-nocookie.com/embed/" + m[1];
    else if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/))) src = "https://player.vimeo.com/video/" + m[1] + (m[2] ? "?h=" + m[2] : "");
    else if ((m = u.match(/loom\.com\/(?:share|embed)\/(\w+)/))) src = "https://www.loom.com/embed/" + m[1];
    if (/\.mp4(\?|$)/i.test(u)) return '<div class="video"><video controls preload="metadata" src="' + esc(u) + '"></video></div>';
    return src ? '<div class="video"><iframe src="' + esc(src) + '" title="Video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>' : "";
  }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var para = function (s) { return esc(s).replace(/\n/g, "<br>"); };
  var money = function (n) { return n == null ? "" : "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 }); };
  var val = function (n) { return n == null ? "" : Number(n).toLocaleString("en-US"); };
  var rate = function (a, b) { return a != null && b ? Math.round((a / b) * 100) + "%" : ""; };
  var day = function (t) { return new Date(t).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }); };
  var wk = function (w) { var p = w.split("-"); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); };
  var when = function (iso) { if (!iso) return ""; var d = new Date(iso); return d.toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" }); };
  var ago = function (t) { if (!t) return "Never"; var d = (Date.now() - t) / 86400000; return d < 1 ? "Today" : d < 2 ? "Yesterday" : Math.floor(d) + " days ago"; };
  var safeLink = function (u) { return /^https:\/\//.test(u || "") ? esc(u) : ""; };
  var LABEL = { recap: "Call recap", video: "Video", recording: "Recording", doc: "Doc", note: "Note" };
  var SECTION_LABEL = { coaching: "My Plan", offer: "Offer", docs: "My Documents", calls: "Call Reviews", demos: "Demo videos" };
  var sectionOf = function (x) { return SECTION_LABEL[x.section] ? x.section : "coaching"; };
  var itemsIn = function (d, sec) { var l = d.room.filter(function (x) { return sectionOf(x) === sec; }); return l.filter(function (x) { return x.pin; }).concat(l.filter(function (x) { return !x.pin; })); };
  var isPortalLink = function (u) { return /^https:\/\/(www\.)?closeculture\.io\/portal\//.test(u || ""); };
  // Admin "See their portal": ?as=email shows that client's portal, read only.
  var VIEW_AS = (CC.page && /^(dashboard|plan|offer|documents|view|section|calls|room|checkin|numbers)$/.test(type)) ? (new URLSearchParams(location.search).get("as") || "") : "";
  // In "See their portal", every portal link keeps ?as= so the admin stays in the client's view. Files open as they are.
  function asLink(u) {
    if (!VIEW_AS || !u) return u;
    var m = String(u).match(/^(?:https:\/\/(?:www\.)?closeculture\.io)?(\/portal\/(?!admin)[^?#]*)(\?[^#]*)?(#.*)?$/);
    if (!m || /\.(pdf|docx?)$/i.test(m[1])) return u;
    var q = (m[2] || "").replace(/^\?/, "");
    if (/(^|&)as=/.test(q)) return u;
    return m[1] + "?" + (q ? q + "&" : "") + "as=" + encodeURIComponent(VIEW_AS) + (m[3] || "");
  }

  function api(url, body) {
    if (VIEW_AS) {
      if (body) return Promise.resolve({ ok: false, message: "You're looking at their portal. Nothing is saved from here." });
      url += (url.indexOf("?") < 0 ? "?" : "&") + "as=" + encodeURIComponent(VIEW_AS);
    }
    var o = { credentials: "same-origin", headers: { "Content-Type": "application/json" } };
    if (body) { o.method = "POST"; o.body = JSON.stringify(body); }
    return fetch(url, o).then(function (r) { return r.json().catch(function () { return { ok: false }; }); }).catch(function () { return { ok: false, message: "Couldn't connect. Check your internet and try again." }; });
  }
  function formData(f) { var o = {}; Array.prototype.forEach.call(f.elements, function (el) { if (el.name) o[el.name] = el.value; }); return o; }
  function flash(el, text) { if (!el) return; el.textContent = text; setTimeout(function () { if (el.textContent === text) el.textContent = ""; }, 3500); }
  function busy(form, on) { var b = form.querySelector("button[type=submit]"); if (b) b.disabled = on; }

  // ---------- shared renderers ----------
  function nextCallHtml(n) {
    if (!n || (!n.at && !n.link)) return '<p class="muted">Not set yet. I\'ll add it here.</p>';
    return (n.at ? '<p class="big">' + esc(when(n.at)) + "</p>" : "") + (n.note ? "<p>" + esc(n.note) + "</p>" : "") +
      (safeLink(n.link) ? '<p><a class="btn btn-sm" href="' + safeLink(n.link) + '" target="_blank" rel="noopener">Open call link</a></p>' : "");
  }
  function fileLink(f) { return f && f.id ? '<a class="filelink" href="/api/portal/file?id=' + encodeURIComponent(f.id) + '" target="_blank" rel="noopener">' + esc(f.name) + '</a> <span class="muted small">' + Math.max(1, Math.round((f.size || 0) / 1024)) + " KB</span>" : ""; }
  function repliesHtml(x, admin) {
    var rs = x.replies || [];
    if (!rs.length) return "";
    return '<div class="thread">' + rs.map(function (r) {
      var who = r.from === "coach" ? (admin ? "You" : "Justin") : (admin ? "Them" : "You");
      return '<div class="msg ' + (r.from === "coach" ? "coach" : "client") + '"><p class="eyebrow">' + who + " &middot; " + esc(day(r.at)) + "</p>" + (r.text ? "<p>" + para(r.text) + "</p>" : "") +
        (safeLink(r.link) ? '<p><a class="textlink" href="' + safeLink(r.link) + '" target="_blank" rel="noopener">Open link</a></p>' : "") + (r.file ? "<p>" + fileLink(r.file) + "</p>" : "") + "</div>";
    }).join("") + "</div>";
  }
  function workHtml(x, admin) {
    if (admin) {
      return '<p class="donestate">' + (x.done ? '<span class="pill ok">Done ' + esc(day(x.done.at)) + "</span>" : '<span class="pill">Not done yet</span>') + "</p>" + repliesHtml(x, true) +
        '<form class="form replyform" data-reply="' + esc(x.id) + '"><label>Reply to them<textarea name="text" rows="2" maxlength="4000"></textarea></label><input name="link" placeholder="Link (optional) https://"><button class="btn btn-sm" type="submit">Send reply</button> <span class="status inline"></span></form>';
    }
    return '<div class="work"><label class="donebox' + (x.done ? " isdone" : "") + '"><input type="checkbox" data-done="' + esc(x.id) + '"' + (x.done ? " checked" : "") + (VIEW_AS ? " disabled" : "") + "> " + (x.done ? "Done " + esc(day(x.done.at)) : "Mark done") + "</label>" +
      repliesHtml(x, false) +
      '<details class="sendwork"' + (VIEW_AS ? "" : "") + '><summary>Send your work or a question</summary><form class="form" data-send="' + esc(x.id) + '">' +
      '<label>Note or question<textarea name="text" rows="3" maxlength="4000"></textarea></label>' +
      '<label>Link (optional)<input name="link" placeholder="https:// (Google Doc, Drive or Loom)"></label>' +
      '<label>File (optional)<input name="file" type="file" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.png,.jpg,.jpeg,.gif,.webp"><span class="hint">PDF, Word, Excel, PowerPoint, images or text. Up to 4 MB.</span></label>' +
      '<p class="err" role="alert"></p><button class="btn btn-sm" type="submit">Send to Justin</button> <span class="status inline"></span></form></details></div>';
  }
  function progress(list) { var n = list.filter(function (x) { return x.done; }).length; return { n: n, t: list.length, pct: list.length ? Math.round((n / list.length) * 100) : 0 }; }
  function barHtml(p, label) { return '<div class="prog"><span>' + (label ? label + ": " : "") + p.n + " of " + p.t + ' done</span><div class="bar"><i style="width:' + p.pct + '%"></i></div></div>'; }
  // Mark done, Send your work: wired up after a list is drawn. redraw(data) repaints the page.
  function bindWork(root, redraw) {
    if (!root || VIEW_AS) return;
    Array.prototype.forEach.call(root.querySelectorAll("[data-done]"), function (cb) {
      cb.addEventListener("change", function () {
        api("/api/portal/data", { action: "itemDone", id: cb.getAttribute("data-done"), done: cb.checked }).then(function (r) { if (r.ok) redraw(r.data); else cb.checked = !cb.checked; });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-send]"), function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var errEl = f.querySelector(".err"), b = { action: "itemSend", id: f.getAttribute("data-send"), text: f.elements.text.value, link: f.elements.link.value }, file = f.elements.file.files[0];
        errEl.textContent = "";
        var go = function () { busy(f, true); api("/api/portal/data", b).then(function (r) { busy(f, false); if (!r.ok) { errEl.textContent = r.message || "Couldn't send it. Try again."; return; } redraw(r.data); }); };
        if (!file) return go();
        if (file.size > 4 * 1024 * 1024) { errEl.textContent = "That file is over 4 MB. Share it as a Google Drive link instead."; return; }
        var rd = new FileReader(); rd.onload = function () { b.file = { name: file.name, type: file.type, data: String(rd.result).split(",")[1] || "" }; go(); }; rd.readAsDataURL(file);
      });
    });
  }
  function roomItemHtml(x, admin) {
    var player = x.type === "video" && safeLink(x.link) ? videoEmbed(x.link) : "";
    var inPortal = isPortalLink(x.link);
    var href = safeLink(x.link);
    if (inPortal && VIEW_AS) href = esc(asLink(x.link));
    var openTxt = x.type === "video" ? "Watch the video" : inPortal ? "Open it" : "Open link";
    var controls = admin ? '<div class="itemtools"><label>Section <select data-sec-room="' + esc(x.id) + '">' + Object.keys(SECTION_LABEL).map(function (k) { return '<option value="' + k + '"' + (sectionOf(x) === k ? " selected" : "") + ">" + SECTION_LABEL[k] + "</option>"; }).join("") + "</select></label>" +
      '<label class="checkline"><input type="checkbox" data-pin-room="' + esc(x.id) + '"' + (x.pin ? " checked" : "") + "> Pinned</label>" +
      '<button class="linkbtn" data-up-room="' + esc(x.id) + '">Move up</button><button class="linkbtn" data-down-room="' + esc(x.id) + '">Move down</button>' +
      '<button class="linkbtn" data-del-room="' + esc(x.id) + '">Delete</button></div>' : "";
    return '<article class="card item' + (x.pin ? " pinned" : "") + (x.done ? " itemdone" : "") + '"><p class="eyebrow">' + (x.pin ? "Start here &middot; " : "") + esc(LABEL[x.type] || "Note") + " &middot; " + esc(day(x.at)) + "</p><h3>" + (href && !player ? '<a href="' + href + '"' + (inPortal ? "" : ' target="_blank" rel="noopener"') + ">" + esc(x.title) + "</a>" : esc(x.title)) + "</h3>" +
      player +
      (x.body ? '<div class="body">' + para(x.body) + "</div>" : "") +
      (href && !player ? '<p><a class="btn btn-sm" href="' + href + '"' + (inPortal ? "" : ' target="_blank" rel="noopener"') + ">" + openTxt + "</a></p>" : "") +
      (x.file && x.file.id ? '<p><a class="filelink" href="/api/portal/file?id=' + encodeURIComponent(x.file.id) + '" target="_blank" rel="noopener">' + esc(x.file.name) + '</a> <span class="muted small">' + Math.max(1, Math.round((x.file.size || 0) / 1024)) + " KB</span></p>" : "") +
      workHtml(x, admin) +
      (admin ? '<p class="muted small">Shows in: ' + esc(SECTION_LABEL[sectionOf(x)]) + "</p>" + controls : "") + "</article>";
  }
  function callHtml(c, admin) {
    var rv = c.review ? '<div class="review"><p class="eyebrow">My notes &middot; ' + esc(day(c.review.at)) + "</p>" + para(c.review.text) + "</div>" : '<p class="pill">Waiting for review</p>';
    var form = admin ? '<form class="form reviewform" data-review="' + esc(c.id) + '"><label>Your review<textarea name="text" rows="5" maxlength="4000">' + esc(c.review ? c.review.text : "") + '</textarea></label><button class="btn btn-sm" type="submit">Save review</button> <span class="status inline"></span></form>' : rv;
    return '<article class="card item"><p class="eyebrow">Sent ' + esc(day(c.at)) + "</p><h3>" + esc(c.title) + "</h3>" +
      (safeLink(c.link) ? '<p><a class="textlink" href="' + safeLink(c.link) + '" target="_blank" rel="noopener">Open recording</a></p>' : "") +
      (c.notes ? '<p class="muted">' + (admin ? "Their note: " : "Your note: ") + para(c.notes) + "</p>" : "") + form + "</article>";
  }
  function checkinHtml(c) {
    return '<article class="card item"><p class="eyebrow">Week of ' + esc(wk(c.week)) + " &middot; " + esc(c.score) + "/10</p>" +
      (c.wins ? "<p><b>Went well:</b> " + para(c.wins) + "</p>" : "") + (c.stuck ? "<p><b>Stuck on:</b> " + para(c.stuck) + "</p>" : "") +
      (c.cover ? "<p><b>Wants to cover:</b> " + para(c.cover) + "</p>" : "") + "</article>";
  }
  function chart(el, numbers) {
    var weeks = Object.keys(numbers).sort().slice(-12);
    if (!weeks.length) return;
    var vals = weeks.map(function (w) { return numbers[w].cash || 0; });
    var max = Math.max.apply(null, vals.concat([1]));
    var W = 720, H = 220, pad = 30, bw = Math.min(46, (W - pad * 2) / weeks.length - 10);
    var step = (W - pad * 2) / weeks.length;
    var bars = weeks.map(function (w, i) {
      var h = Math.round((vals[i] / max) * (H - 70)), x = pad + i * step + (step - bw) / 2, y = H - 30 - h;
      return '<rect x="' + x + '" y="' + y + '" width="' + bw + '" height="' + Math.max(h, 2) + '" rx="4" fill="#C76B2B"><title>' + wk(w) + ": " + money(vals[i]) + "</title></rect>" +
        '<text x="' + (x + bw / 2) + '" y="' + (y - 6) + '" text-anchor="middle" class="cv">' + (vals[i] ? money(vals[i]).replace(/\.\d+$/, "") : "") + "</text>" +
        '<text x="' + (x + bw / 2) + '" y="' + (H - 10) + '" text-anchor="middle" class="cl">' + wk(w) + "</text>";
    }).join("");
    el.innerHTML = '<svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Cash collected by week"><line x1="' + pad + '" x2="' + (W - pad) + '" y1="' + (H - 30) + '" y2="' + (H - 30) + '" stroke="#E2DED6"/>' + bars + "</svg>";
  }
  function actionsHtml(list, admin) {
    if (!list.length) return '<p class="muted">' + (admin ? "No action items yet." : "No action items right now.") + "</p>";
    var open = list.filter(function (a) { return !a.done; }), done = list.filter(function (a) { return a.done; });
    return '<ul class="todo">' + open.concat(done).map(function (a) {
      return '<li class="' + (a.done ? "isdone" : "") + '"><label><input type="checkbox" data-act="' + esc(a.id) + '"' + (a.done ? " checked" : "") + (admin ? " disabled" : "") + "><span>" + esc(a.text) + "</span></label>" +
        (admin ? '<button class="linkbtn" data-del-act="' + esc(a.id) + '">Delete</button>' : "") + "</li>";
    }).join("") + "</ul>";
  }
  function bindToggles(root, after) {
    Array.prototype.forEach.call(root.querySelectorAll("[data-act]"), function (cb) {
      if (cb.disabled) return;
      cb.addEventListener("change", function () {
        api("/api/portal/data", { action: "toggleAction", id: cb.getAttribute("data-act"), done: cb.checked }).then(function (r) { if (r.ok && after) after(r.data); });
      });
    });
  }

  // ---------- client pages ----------
  // Start Here is the one to-do list. Its ticks live in data.docs["start-here"].checks, saved to the account.
  // Every document lives in one tab: plan, offer, docs (My Documents) or calls. PDFs open inside the portal on /portal/view/.
  var ARROW = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  var SEC_TAB = { coaching: "plan", offer: "offer", docs: "docs", calls: "calls", demos: "docs" };
  var TAB_LABEL = { plan: "My Plan", offer: "Offer", docs: "My Documents", calls: "Call Reviews" };
  function client(render) { api("/api/portal/data").then(function (r) { if (r.ok && VIEW_AS) viewAsBar(r.name); if (r.ok) render(r.data, r.week, r); else { var m = $("main"); if (m && r.message) m.insertAdjacentHTML("afterbegin", '<div class="wrap pagepad"><p class="err">' + esc(r.message) + "</p></div>"); } }); }
  function todayET() { return new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); }
  function shChecks(d) { return ((d.docs || {})["start-here"] || {}).checks || {}; }
  function isDone(it, d) { var c = shChecks(d); return it.id in c ? !!c[it.id] : !!it.fixed; }
  function shProgress(cl, d) { var n = cl.checklist.filter(function (it) { return isDone(it, d); }).length; return { n: n, t: cl.checklist.length, pct: cl.checklist.length ? Math.round((n / cl.checklist.length) * 100) : 0 }; }
  // For clients with groupPastDue: due today, then the rest of this week, then still open from before, then later.
  function weekStart() { var t = new Date(todayET() + "T12:00:00Z"); return new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * 86400000).toISOString().slice(0, 10); }
  function dueRank(it) {
    if (!it.due) return 3;
    var mon = weekStart(), next = new Date(Date.parse(mon + "T12:00:00Z") + 7 * 86400000).toISOString().slice(0, 10);
    return it.due === todayET() ? 0 : it.due < mon ? 2 : it.due < next ? 1 : 3;
  }
  function sessionToday(cl) { return cl && cl.session && cl.session.date === todayET() ? cl.session : null; }
  function upNext(cl, d, k) {
    return cl.checklist.map(function (it, i) { return { it: it, i: i }; }).filter(function (x) { return !isDone(x.it, d); })
      .sort(function (a, b) { var g = cl.groupPastDue ? dueRank(a.it) - dueRank(b.it) : 0; if (g) return g; return ((a.it.due || "9999") + String(a.i).padStart(3, "0")) < ((b.it.due || "9999") + String(b.i).padStart(3, "0")) ? -1 : 1; })
      .slice(0, k || 3);
  }
  function startHref(cl) { return "/portal/docs/" + cl.folder + "/start-here/"; }
  function viewerHref(pdf, title, tab) { return "/portal/view/?f=" + encodeURIComponent(pdf) + "&t=" + encodeURIComponent(title || "") + (tab ? "&tab=" + tab : ""); }
  function docFor(cl, url) { return cl ? cl.docs.filter(function (x) { return x.pdf === url; })[0] : null; }
  // One way to link anything, so Open works the same for the client and for an admin viewing as the client.
  function linkTo(href, cl, title) {
    if (/\.pdf$/i.test(href) && /^\/portal\/docs\//.test(href)) { var dd = docFor(cl, href); return asLink(viewerHref(href, dd ? dd.title : title, dd ? dd.tab : "docs")); }
    return asLink(href);
  }
  function openLink(label, href, primary, cl) {
    if (/\.docx?$/i.test(href)) return '<a class="btn btn-sm btn-ghost-dark" href="' + esc(href) + '" download>' + esc(label) + "</a>";
    var ext = /^https:\/\//.test(href) && !isPortalLink(href);
    return '<a class="btn btn-sm' + (primary ? "" : " btn-ghost-dark") + '" href="' + esc(linkTo(href, cl, label)) + '"' + (ext ? ' target="_blank" rel="noopener"' : "") + ">" + esc(label) + "</a>";
  }
  function dueChip(it) {
    if (!it.due) return '<span class="chip">' + esc(it.dueText) + "</span>";
    var over = it.due < todayET();
    return '<span class="chip ' + (over ? "late" : "due") + '">' + (over ? "Overdue, was due " : "Due ") + esc(it.dueText) + "</span>";
  }
  // One action item row: tick box, title, due, open button. Ticking saves to the Start Here list.
  function dueRow(it, n, cl, d, opts) {
    var done = isDone(it, d);
    var opens = (it.open || []).filter(function (o) { return !/start-here\/$/.test(o[1]); }).slice(0, opts && opts.all ? 4 : 1);
    return '<div class="duerow' + (done ? " isdone" : "") + '" data-item="' + esc(it.id) + '"><label class="tick"><input type="checkbox" data-sh="' + esc(it.id) + '"' + (done ? " checked" : "") + (VIEW_AS ? " disabled" : "") + '><span class="sr">Mark done</span></label>' +
      '<div class="duetext"><p class="duetitle"><span class="n">' + n + '</span>' + esc(it.title) + "</p>" + (opts && opts.what && !done ? '<p class="duewhat">' + esc(it.what) + "</p>" : "") + '<p class="duemeta">' + (done ? '<span class="chip ok">Done</span>' : dueChip(it)) + "</p></div>" +
      (done ? "" : '<div class="dueopen">' + opens.map(function (o, i) { return openLink(i === 0 && !(opts && opts.all) ? "Open" : o[0], o[1], false, cl); }).join("") + "</div>") + "</div>";
  }
  // Action items Justin adds from the admin page sit beside the Start Here items.
  function actionRow(a) {
    return '<div class="duerow' + (a.done ? " isdone" : "") + '"><label class="tick"><input type="checkbox" data-act="' + esc(a.id) + '"' + (a.done ? " checked" : "") + (VIEW_AS ? " disabled" : "") + '><span class="sr">Mark done</span></label><div class="duetext"><p class="duetitle">' + esc(a.text) + '</p><p class="duemeta"><span class="chip">' + (a.done ? "Done" : "From Justin") + "</span></p></div></div>";
  }
  function bindTicks(root, cl, d, redraw) {
    if (!root || VIEW_AS) return;
    Array.prototype.forEach.call(root.querySelectorAll("[data-sh]"), function (cb) {
      cb.addEventListener("change", function () {
        var st = (d.docs || {})["start-here"] || {};
        var checks = {}; cl.checklist.forEach(function (it) { checks[it.id] = isDone(it, d); });
        checks[cb.getAttribute("data-sh")] = cb.checked;
        cb.disabled = true;
        api("/api/portal/data", { action: "docSave", page: "start-here", checks: checks, answers: st.answers || {} }).then(function (r) {
          if (!r.ok) { cb.checked = !cb.checked; cb.disabled = false; return; }
          d.docs = d.docs || {}; d.docs["start-here"] = { checks: checks, answers: st.answers || {}, savedAt: r.savedAt, submittedAt: st.submittedAt, sent: st.sent };
          setTimeout(function () { redraw(d); }, 350);
        });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[data-act]"), function (cb) {
      cb.addEventListener("change", function () {
        api("/api/portal/data", { action: "toggleAction", id: cb.getAttribute("data-act"), done: cb.checked }).then(function (r) { if (r.ok) setTimeout(function () { redraw(r.data); }, 350); else cb.checked = !cb.checked; });
      });
    });
  }
  function whenET(iso) { return new Date(iso).toLocaleString("en-US", { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/New_York" }); }
  function nextCallHtml2(n) {
    var lines = (n.at ? '<p class="big">' + esc(whenET(n.at)) + " ET</p>" : "") + (n.note ? '<p class="muted">' + esc(n.note) + "</p>" : "");
    return lines + (safeLink(n.link) ? '<p class="mt"><a class="btn btn-sm" href="' + safeLink(n.link) + '" target="_blank" rel="noopener">Join the call</a></p>' : "");
  }
  // Documents from the client's list, plus anything Justin posted later that isn't already on it.
  function allDocs(cl, d) {
    var known = {}; (cl ? cl.docs : []).forEach(function (x) { [x.href, x.pdf, x.word].forEach(function (u) { if (u) known[u.replace(/^https:\/\/(www\.)?closeculture\.io/, "")] = 1; }); known["t:" + x.title.toLowerCase()] = 1; });
    var extra = d.room.filter(function (x) {
      var path = (x.link || "").replace(/^https:\/\/(www\.)?closeculture\.io/, "").replace(/[?#].*$/, "");
      if (path && known[path]) return false;
      var t = String(x.title || "").toLowerCase();
      if (known["t:" + t] || known["t:your " + t] || /^start here$/.test(t)) return false;
      if (x.type === "doc" && /proposal template|training script|offer build|pitch deck|section guide|coaching doc|training plan/.test(t)) return false;
      return sectionOf(x) !== "demos" || x.type === "video";
    }).map(function (x) {
      return { id: "room-" + x.id, tab: SEC_TAB[sectionOf(x)] || "docs", group: "From Justin", kind: "room", title: x.title, text: x.body ? x.body.split("\n")[0].slice(0, 160) : "", href: safeLink(x.link) ? x.link : "", file: x.file, at: x.at, type: x.type };
    });
    return (cl ? cl.docs : []).concat(extra);
  }
  function docCard(x, cl, d) {
    var it = cl && x.check ? cl.checklist.filter(function (c) { return c.id === x.check; })[0] : null;
    var done = it && isDone(it, d);
    var btns = "";
    if (x.kind === "page") btns = openLink("Open", x.href, true, cl);
    else if (x.kind === "file") btns = openLink("Open", x.pdf, true, cl) + (x.word ? openLink("Word file", x.word, false, cl) : "");
    else {
      if (x.type === "video" && safeLink(x.href)) btns = videoEmbed(x.href);
      else if (x.href) btns = openLink(isPortalLink(x.href) ? "Open" : "Open link", x.href, true, cl);
      if (x.file && x.file.id) btns += '<a class="btn btn-sm btn-ghost-dark" href="/api/portal/file?id=' + encodeURIComponent(x.file.id) + '" target="_blank" rel="noopener">' + esc(x.file.name) + "</a>";
    }
    return '<article class="doccard' + (done ? " isdone" : "") + '"><div class="dc-main"><p class="dc-kind">' + (x.kind === "file" ? "PDF" + (x.word ? " and Word" : "") : x.kind === "page" ? "Portal page" : esc(LABEL[x.type] || "From Justin")) + (x.score ? " &middot; Score " + esc(x.score) : "") + "</p><h3>" + esc(x.title) + "</h3>" + (x.text ? "<p>" + esc(x.text) + "</p>" : "") + "</div>" +
      '<div class="dc-side">' + (done ? '<span class="chip ok">Done</span>' : "") + '<div class="dc-btns">' + btns + "</div></div></article>";
  }
  function grid(list, cl, d, one) { return '<div class="docgrid' + (one ? " one" : "") + '">' + list.map(function (x) { return docCard(x, cl, d); }).join("") + "</div>"; }

  // Loom videos, same markup as netlify/lib/looms.mjs. A slot with no Loom link shows nothing.
  function loomsHtml(list) {
    var on = (list || []).map(function (x) { var m = String(x.url || "").trim().match(/^https:\/\/(?:www\.)?loom\.com\/(?:share|embed)\/(?:[\w-]*-)?([a-f0-9]{32})(?:[?#].*)?$/i); return m ? { title: x.title, src: "https://www.loom.com/embed/" + m[1] } : null; }).filter(Boolean);
    return on.length ? '<section class="ccs-looms">' + on.map(function (x) { return '<div class="ccs-loom"><p>' + esc(x.title) + '</p><div class="ccs-loomframe"><iframe src="' + esc(x.src) + '" title="' + esc(x.title) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div></div>'; }).join("") + "</section>" : "";
  }

  // Home: the card for today's session at the top, and "Where everything lives" at the bottom. Only for clients who have them set.
  function homeExtras(cl) {
    var home = $(".homegrid"), s = sessionToday(cl);
    var sc = cl && cl.salesScript ? cl.docs.filter(function (x) { return x.id === cl.salesScript; })[0] : null;
    var scHref = cl && cl.salesScriptLink ? asLink(cl.salesScriptLink) : sc ? linkTo(sc.pdf || sc.href, cl, sc.title) : "";
    if (scHref && !$("#cc-h-script")) $("#cc-home-sub").insertAdjacentHTML("afterend", '<a class="btn btn-sm" id="cc-h-script" href="' + esc(scHref) + '">Open Sales Script ' + ARROW + "</a>");
    if (s && !$("#cc-h-session")) {
      var links = s.line.filter(function (x) { return typeof x !== "string"; });
      home.insertAdjacentHTML("beforebegin", '<section class="card session-card" id="cc-h-session"><h2>' + esc(s.title) + "</h2><p>" +
        s.line.map(function (x) { return typeof x === "string" ? esc(x) : '<a href="' + esc(linkTo(x[1], cl, x[0])) + '">' + esc(x[0]) + "</a>"; }).join("") + '</p><div class="sc-btns">' +
        links.map(function (x, i) { return '<a class="btn btn-sm' + (i ? " sc-second" : "") + '" href="' + esc(linkTo(x[1], cl, x[0])) + '">Open ' + esc(x[0]) + "</a>"; }).join("") + "</div></section>");
    }
    var tour = cl && cl.looms ? loomsHtml(cl.looms.tour) : "";
    if (tour && !$("#cc-h-tour")) home.insertAdjacentHTML("beforebegin", '<div id="cc-h-tour">' + tour + "</div>");
    if (cl && cl.guide && !$("#cc-h-guide")) {
      home.insertAdjacentElement("afterend", $("#cc-h-new"));
      $("#cc-h-new").insertAdjacentHTML("afterend", '<section class="card" id="cc-h-guide"><h2 class="guide-h">Where everything lives</h2><ul class="guide">' +
        cl.guide.map(function (g) { return '<li><a href="' + esc(linkTo(g[1], cl, g[0])) + '">' + esc(g[0]) + "</a><span>" + esc(g[2]) + "</span></li>"; }).join("") + "</ul></section>");
    }
  }

  if (type === "dashboard") {
    client(function draw(d, week, r) {
      var cl = r && r.client || draw.cl; draw.cl = cl;
      var name = r && r.name || draw.name || (cl ? cl.name : ""); draw.name = name;
      var h = $("#cc-hello"); if (h && name) h.textContent = "Welcome back, " + name.split(" ")[0];
      var nc = d.nextCall && (d.nextCall.at || d.nextCall.link) ? d.nextCall : (cl && cl.nextCall);
      if (nc && (nc.at || nc.link)) { $("#cc-h-next").hidden = false; $("#cc-h-nextbody").innerHTML = nextCallHtml2(nc); }
      homeExtras(cl);
      var acts = d.actions.filter(function (a) { return !a.done; });
      if (cl) {
        var p = shProgress(cl, d);
        $("#cc-h-progtext").textContent = p.n + " of " + p.t + " done";
        $("#cc-h-bar").style.width = p.pct + "%";
        $("#cc-h-open").setAttribute("href", asLink(startHref(cl)));
        var nx = upNext(cl, d, 3);
        $("#cc-h-due").innerHTML = (nx.length ? nx.map(function (x) { return dueRow(x.it, x.i + 1, cl, d); }).join("") : '<p class="alldone">Everything on Start Here is done. Bring your questions to our next call.</p>') + acts.slice(0, 2).map(actionRow).join("");
      } else {
        $("#cc-h-progtext").textContent = acts.length ? acts.length + " open" : "Nothing open right now";
        $("#cc-h-open").hidden = true;
        $("#cc-h-due").innerHTML = acts.slice(0, 3).map(actionRow).join("");
      }
      $("#cc-h-all").setAttribute("href", asLink("/portal/plan/"));
      bindTicks($("#cc-h-due"), cl, d, function (nd) { draw(nd, week, { client: cl, name: name }); });
      // Latest from Justin: his updates, things he posted later, his replies and call review returns. The newest two.
      var news = [];
      (cl && cl.updates || []).forEach(function (u) { var later = u.until && todayET() > u.until; news.push({ at: Date.parse(u.at), title: later ? u.laterTitle : u.title, text: later ? u.laterText : u.text, href: u.href }); });
      allDocs(cl, d).filter(function (x) { return x.kind === "room"; }).forEach(function (x) { news.push({ at: x.at, title: x.title, text: x.text, href: x.href || ("/portal/" + ({ plan: "plan", offer: "offer", docs: "documents", calls: "calls" }[x.tab] || "documents") + "/") }); });
      d.room.forEach(function (x) { (x.replies || []).filter(function (rr) { return rr.from === "coach"; }).forEach(function (rr) { news.push({ at: rr.at, title: "Justin replied on " + x.title, text: rr.text, href: rr.link || (isPortalLink(x.link) ? x.link : "/portal/documents/") }); }); });
      d.calls.filter(function (c) { return c.review; }).forEach(function (c) { news.push({ at: c.review.at, title: "Your review is back: " + c.title, text: c.review.text.split("\n")[0], href: "/portal/calls/" }); });
      news.sort(function (a, b) { return b.at - a.at; });
      news = news.slice(0, 2);
      $("#cc-h-new").hidden = !news.length;
      $("#cc-h-newbody").innerHTML = news.map(function (n) {
        return '<a class="newrow" href="' + esc(linkTo(n.href || "/portal/", cl, n.title)) + '"><span class="nt"><span class="nd">' + esc(day(n.at)) + "</span><b>" + esc(n.title) + "</b>" + (n.text ? "<span>" + esc(n.text.length > 150 ? n.text.slice(0, 147) + "..." : n.text) + "</span>" : "") + "</span>" + ARROW + "</a>";
      }).join("");
    });
  }

  // On the day of a session, that session's page gets its own label right under Start Here.
  function planPages(docs, cl, d) {
    var s = sessionToday(cl), isStart = function (x) { return x.id === "start-here"; }, isToday = function (x) { return !!s && s.docs.indexOf(x.id) >= 0; };
    var today = docs.filter(isToday), rest = docs.filter(function (x) { return !isToday(x) && !isStart(x); });
    if (!today.length) return grid(docs, cl, d);
    return grid(docs.filter(isStart), cl, d, true) + '<h3 class="plan-label">For today\'s session</h3>' + grid(today, cl, d, today.length < 2) +
      (rest.length ? '<h3 class="plan-label">Your coaching pages</h3>' + grid(rest, cl, d) : "");
  }

  if (type === "plan") {
    client(function draw(d, week, r) {
      var cl = r && r.client || draw.cl; draw.cl = cl;
      var box = $("#cc-plan");
      var acts = d.actions;
      if (!cl) { box.innerHTML = (acts.length ? '<section class="card"><p class="eyebrow">Action items</p>' + acts.map(actionRow).join("") + "</section>" : "") + grid(allDocs(null, d).filter(function (x) { return x.tab === "plan"; }), null, d); bindTicks(box, null, d, function (nd) { draw(nd, week, {}); }); return; }
      var p = shProgress(cl, d);
      var planDocs = allDocs(cl, d).filter(function (x) { return x.tab === "plan"; });
      // weekly roadmap: Start Here items by the week they're due
      var weeks = {}, order = [];
      cl.checklist.forEach(function (it, i) {
        var k = "later", label = "No set date";
        if (it.due) { var dt = new Date(it.due + "T12:00:00Z"), dow = (dt.getUTCDay() + 6) % 7; var mon = new Date(dt.getTime() - dow * 86400000); k = mon.toISOString().slice(0, 10); label = "Week of " + mon.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }); }
        if (!weeks[k]) { weeks[k] = { label: label, items: [] }; order.push(k); }
        weeks[k].items.push({ it: it, i: i });
      });
      order.sort();
      var thisMon = (function () { var t = new Date(todayET() + "T12:00:00Z"), dow = (t.getUTCDay() + 6) % 7; return new Date(t.getTime() - dow * 86400000).toISOString().slice(0, 10); })();
      var roadmap = order.map(function (k) {
        var w = weeks[k], n = w.items.filter(function (x) { return isDone(x.it, d); }).length, t = w.items.length, pct = Math.round((n / t) * 100);
        var tag = k === thisMon ? '<span class="chip due">This week</span>' : k < thisMon && k !== "later" ? '<span class="chip">Past</span>' : "";
        return '<section class="week' + (n === t ? " wdone" : "") + '"><div class="whead"><h3>' + esc(w.label) + " " + tag + '</h3><span class="wcount">' + n + " of " + t + ' done</span></div><div class="bar"><i style="width:' + pct + '%"></i></div>' +
          w.items.map(function (x) { return dueRow(x.it, x.i + 1, cl, d, { what: true, all: true }); }).join("") + "</section>";
      }).join("");
      box.innerHTML = '<section class="card hero-card"><div class="hero-top"><div><p class="eyebrow">Start Here</p><p class="big">' + p.n + " of " + p.t + ' done</p></div><a class="btn" href="' + esc(asLink(startHref(cl))) + '">Open Start Here ' + ARROW + '</a></div><div class="bar bar-lg"><i style="width:' + p.pct + '%"></i></div></section>' +
        '<h2 class="sect">Your plan pages</h2>' + planPages(planDocs, cl, d) +
        '<h2 class="sect">Your action items, week by week</h2><div class="card roadmap">' + roadmap + "</div>" +
        (acts.length ? '<h2 class="sect">Also from Justin</h2><div class="card">' + acts.map(actionRow).join("") + "</div>" : "");
      bindTicks(box, cl, d, function (nd) { draw(nd, week, { client: cl }); });
    });
  }

  // Offer: the client's own headings when they're set, then anything Justin posted that isn't under one.
  function offerHtml(list, cl, d) {
    if (!cl || !cl.offerSections) return grid(list, cl, d);
    var used = [], html = cl.offerSections.map(function (s) {
      var items = s.docs.map(function (id) { return list.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
      used = used.concat(items);
      return items.length ? '<section class="docgroup"' + (s.id ? ' id="' + esc(s.id) + '"' : "") + '><h2 class="sect">' + esc(s.title) + "</h2>" + grid(items, cl, d) + "</section>" : "";
    }).join("");
    var rest = list.filter(function (x) { return used.indexOf(x) < 0; });
    return html + (rest.length ? '<section class="docgroup"><h2 class="sect">More for your offer</h2>' + grid(rest, cl, d) + "</section>" : "");
  }

  if (type === "offer") {
    client(function (d, week, r) {
      var cl = r && r.client, list = allDocs(cl, d).filter(function (x) { return x.tab === "offer" || (x.alsoIn || []).indexOf("offer") >= 0; });
      $("#cc-offer").innerHTML = list.length ? offerHtml(list, cl, d) : '<p class="muted">Your offer documents show up here as I add them.</p>';
      // The headings load after the page does, so a link to one (like #sales-scripts) scrolls here.
      var at = /^#[a-z0-9-]+$/.test(location.hash) ? document.getElementById(location.hash.slice(1)) : null, top = $(".ccs-head");
      if (at) { at.style.scrollMarginTop = ((top ? top.offsetHeight : 0) + 16) + "px"; at.scrollIntoView(); }
    });
  }

  if (type === "documents") {
    client(function (d, week, r) {
      var cl = r && r.client, all = allDocs(cl, d), list = all.filter(function (x) { return x.tab === "docs"; }), box = $("#cc-docs");
      var groups = [];
      list.forEach(function (x) { var g = x.group || "Files"; if (groups.indexOf(g) < 0) groups.push(g); });
      var html = groups.map(function (g) {
        var items = list.filter(function (x) { return (x.group || "Files") === g; });
        return '<section class="docgroup"><h2 class="sect">' + esc(g) + ' <span class="count">' + items.length + "</span></h2>" + grid(items, cl, d) + "</section>";
      }).join("");
      // Quick index of every document in the portal, so anything opens from here without hunting through tabs.
      var idx = cl && cl.hideIndex ? "" : ["plan", "offer", "calls"].map(function (t) {
        var items = all.filter(function (x) { return x.tab === t; });
        if (!items.length) return "";
        return '<div class="idxcol"><p class="eyebrow">' + esc(TAB_LABEL[t]) + "</p><ul>" + items.map(function (x) {
          var href = x.kind === "file" ? x.pdf : x.href;
          return href ? '<li><a class="textlink" href="' + esc(linkTo(href, cl, x.title)) + '">' + esc(x.title) + "</a></li>" : "";
        }).join("") + "</ul></div>";
      }).join("");
      box.innerHTML = (html || '<p class="muted">Your documents show up here as I add them.</p>') + (idx ? '<section class="card idx"><p class="eyebrow">Everything else in your portal</p><div class="idxgrid">' + idx + "</div></section>" : "");
    });
  }

  if (type === "view") {
    (function () {
      var q = new URLSearchParams(location.search), f = q.get("f") || "", t = q.get("t") || "Document", tab = q.get("tab") || "docs";
      var ok = /^\/portal\/docs\/[a-z0-9-]+\/files\/[\w.-]+\.pdf$/.test(f);
      document.title = t + " | Close Culture Coaching";
      $("#cc-v-title").textContent = t;
      var on = document.querySelector('.ccs-tab[data-tab="' + tab + '"]');
      if (on) { on.classList.add("on"); on.setAttribute("aria-current", "page"); }
      var backTo = { plan: "/portal/plan/", offer: "/portal/offer/", docs: "/portal/documents/", calls: "/portal/calls/" }[tab] || "/portal/documents/";
      var back = $("#cc-v-back");
      back.setAttribute("href", asLink(backTo));
      back.addEventListener("click", function (e) { if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); } });
      if (!ok) { $("#cc-v-err").textContent = "That document link doesn't look right. Go back and open it again."; $("#cc-v-frame").hidden = true; return; }
      $("#cc-v-frame").src = f + "#view=FitH";
      client(function (d, week, r) {
        var cl = r && r.client, doc = docFor(cl, f), v = doc && cl.looms ? loomsHtml(cl.looms[doc.id]) : "";
        if (v && !$(".ccs-looms")) $(".viewwrap").insertAdjacentHTML("beforebegin", v);
      });
      $("#cc-v-full").href = f; $("#cc-v-dl").href = f;
    })();
  }

  if (type === "section") {
    client(function drawSec(d) {
      var box = $("#cc-sec-items"), sec = box.getAttribute("data-section"), l = itemsIn(d, sec);
      box.innerHTML = l.length ? l.map(function (x) { return roomItemHtml(x, false); }).join("") : '<p class="muted">Nothing here yet.</p>';
    });
  }

  if ($("#cc-ci-form")) {
    var drawCi = function (d, week) {
      var done = d.checkins.some(function (c) { return c.week === week; });
      $("#cc-ci-status").textContent = done ? "You've sent a check-in this week. You can send another if something changed." : "";
      $("#cc-ci-list").innerHTML = d.checkins.length ? '<h3 class="subhead">Past check-ins</h3>' + d.checkins.slice(0, 6).map(checkinHtml).join("") : "";
    };
    $("#cc-ci-form").addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target, b = formData(f); b.action = "checkin"; busy(f, true); $("#cc-ci-err").textContent = "";
      api("/api/portal/data", b).then(function (r) {
        busy(f, false);
        if (!r.ok) { $("#cc-ci-err").textContent = r.message || "Couldn't send it. Try again."; return; }
        f.reset(); drawCi(r.data, r.week);
        $("#cc-ci-status").textContent = "Got it. I'll go over it before our call.";
      });
    });
  }
  if ($("#cc-num-form")) {
    var sel = $("#cc-num-week"), f2 = $("#cc-num-form"), D = null;
    var fillForm = function () {
      var row = (D && D.numbers[sel.value]) || {};
      ["conversations", "booked", "shows", "closes", "cash"].forEach(function (k) { f2.elements[k].value = row[k] != null ? row[k] : ""; });
    };
    var drawNum = function (d, week) {
      D = d;
      if (!sel.options.length) {
        var p = week.split("-"), base = Date.UTC(+p[0], +p[1] - 1, +p[2]);
        for (var i = 0; i < 12; i++) { var w = new Date(base - i * 7 * 86400000).toISOString().slice(0, 10); var o = document.createElement("option"); o.value = w; o.textContent = wk(w) + (i === 0 ? " (this week)" : ""); sel.appendChild(o); }
        sel.addEventListener("change", fillForm);
      }
      fillForm();
      var ws = Object.keys(d.numbers).sort().reverse();
      $("#cc-num-history").hidden = !ws.length;
      $("#cc-num-rows").innerHTML = ws.map(function (w) { var n = d.numbers[w]; return "<tr><td>" + wk(w) + "</td><td>" + val(n.conversations) + "</td><td>" + val(n.booked) + "</td><td>" + val(n.shows) + "</td><td>" + rate(n.shows, n.booked) + "</td><td>" + val(n.closes) + "</td><td>" + rate(n.closes, n.shows) + "</td><td>" + money(n.cash) + "</td></tr>"; }).join("");
      chart($("#cc-num-chart"), d.numbers);
    };
    f2.addEventListener("submit", function (e) {
      e.preventDefault(); var b = formData(f2); b.action = "numbers"; busy(f2, true); $("#cc-num-err").textContent = "";
      api("/api/portal/data", b).then(function (r) {
        busy(f2, false);
        if (!r.ok) { $("#cc-num-err").textContent = r.message || "Couldn't save. Try again."; return; }
        drawNum(r.data, r.week); flash($("#cc-num-status"), "Saved");
      });
    });
  }
  if (type === "checkin") client(function (d, week) { if (typeof drawCi === "function") drawCi(d, week); if (typeof drawNum === "function") drawNum(d, week); });

  if (type === "calls") {
    var drawCalls = function (d, week, r) {
      var cl = r && r.client || drawCalls.cl; drawCalls.cl = cl;
      var all = allDocs(cl, d).filter(function (x) { return x.tab === "calls"; });
      var list = all.filter(function (x) { return !x.sent; }), sent = all.filter(function (x) { return x.sent; });
      var reviewed = d.calls.filter(function (c) { return c.review; });
      $("#cc-reviews").innerHTML = (list.length || reviewed.length) ? '<h2 class="sect">Reviews from Justin</h2><div class="docgrid one">' + list.map(function (x) { return docCard(x, cl, d); }).join("") + reviewed.map(function (c) { return callHtml(c, false); }).join("") + "</div>" : "";
      var waiting = d.calls.filter(function (c) { return !c.review; });
      $("#cc-call-sent").innerHTML = (waiting.length ? '<h2 class="sect">Waiting for review</h2>' + waiting.map(function (c) { return callHtml(c, false); }).join("") : "") +
        (sent.length ? '<h2 class="sect">Calls you sent</h2>' + grid(sent, cl, d, true) : "");
    };
    client(drawCalls);
    $("#cc-call-form").addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target, b = formData(f); b.action = "call"; busy(f, true); $("#cc-call-err").textContent = "";
      api("/api/portal/data", b).then(function (r) {
        busy(f, false);
        if (!r.ok) { $("#cc-call-err").textContent = r.message || "Couldn't send it. Try again."; return; }
        f.reset(); drawCalls(r.data); flash($("#cc-call-status"), "Sent for review");
      });
    });
  }

  // ---------- admin list ----------
  if (type === "admin") {
    api("/api/portal/admin").then(function (d) {
      var tb = $("#cc-admin-rows");
      var sc = $("#cc-script-check");
      if (sc && d && d.ok && d.scriptReport) {
        var R = d.scriptReport, li = function (a) { return "<ul>" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; };
        sc.innerHTML = '<p class="eyebrow">Script check from the last build</p>' +
          (R.issues.length ? "<p><b>" + R.issues.length + " thing" + (R.issues.length > 1 ? "s" : "") + " to look at:</b></p>" + li(R.issues) : "<p>No problems found in the script text.</p>") +
          (R.flags && R.flags.length ? "<details><summary>Words to check (" + R.flags.length + ")</summary>" + li(R.flags) + "</details>" : "") +
          "<details><summary>What was hidden or renamed (" + R.notes.length + ")</summary>" + li(R.notes) + "</details>";
      }
      if (!d || !d.ok) { tb.innerHTML = '<tr><td colspan="8">Couldn\'t load clients. Sign in with your admin email.</td></tr>'; return; }
      if (!d.clients.length) { tb.innerHTML = '<tr><td colspan="8">No clients have signed in yet.</td></tr>'; return; }
      tb.innerHTML = d.clients.map(function (c) {
        var ln = c.lastNumbers ? (c.lastNumbers.cash != null ? money(c.lastNumbers.cash) : val(c.lastNumbers.closes) + " closes") + ' <span class="muted">(' + wk(c.lastNumbers.week) + ")</span>" : '<span class="muted">None</span>';
        return '<tr><td><a class="textlink" href="/portal/admin/client/?e=' + encodeURIComponent(c.email) + '">' + esc(c.name || c.email) + "</a>" + (c.name ? '<br><span class="muted small">' + esc(c.email) + "</span>" : "") + "</td>" +
          "<td>" + esc((c.tracks || ["rep"]).map(function (t) { return TRACK_LABEL[t]; }).join(", ")) + (c.removed ? '<br><span class="muted small">access removed</span>' : "") + "</td>" +
          "<td>" + (c.checkinThisWeek ? '<span class="pill ok">Sent</span>' : '<span class="pill">Not yet</span>') + "</td>" +
          "<td>" + ln + "</td><td>" + (c.callsWaiting ? '<span class="pill warn">' + c.callsWaiting + "</span>" : "0") + "</td><td>" + c.openActions + "</td>" +
          "<td>" + (c.nextCall && c.nextCall.at ? esc(new Date(c.nextCall.at).toLocaleDateString("en-US", { month: "short", day: "numeric" })) : '<span class="muted">Not set</span>') + "</td><td>" + (c.lastSeen ? ago(c.lastSeen) : '<span class="muted">Not signed in yet</span>') + "</td></tr>";
      }).join("");
    });
  }

  // ---------- admin: add a client ----------
  var addForm = $("#cc-add-client");
  if (addForm) addForm.addEventListener("submit", function (e) {
    e.preventDefault(); $("#cc-add-err").textContent = "";
    var b = formData(addForm);
    api("/api/portal/admin?add=1", b).then(function (r) {
      if (!r.ok) { $("#cc-add-err").textContent = r.message || "Couldn't add them. Try again."; return; }
      location.href = "/portal/admin/client/?e=" + encodeURIComponent(r.email);
    });
  });

  // ---------- admin: course videos ----------
  if (type === "adminVideos") {
    var vurl = "/api/portal/admin?videos=1";
    api(vurl).then(function (r) {
      if (!r.ok) { $("#cc-v-err").textContent = "Couldn't load the videos. Sign in with your admin email."; return; }
      Array.prototype.forEach.call(document.querySelectorAll("[data-vlesson]"), function (f) {
        var id = f.getAttribute("data-vlesson");
        f.elements.link.value = r.videos[id] || "";
        f.addEventListener("submit", function (e) {
          e.preventDefault(); $("#cc-v-err").textContent = "";
          api(vurl, { lesson: id, link: f.elements.link.value }).then(function (x) {
            if (!x.ok) { $("#cc-v-err").textContent = x.message || "Couldn't save. Try again."; window.scrollTo({ top: 0, behavior: "smooth" }); return; }
            flash(f.querySelector(".status"), f.elements.link.value ? "Saved" : "Removed");
          });
        });
      });
    });
  }

  // ---------- admin client page ----------
  if (type === "adminClient") {
    var email = new URLSearchParams(location.search).get("e") || "";
    var url = "/api/portal/admin?e=" + encodeURIComponent(email);
    var err = $("#cc-ac-err");
    var draw = function (d, done, lastSeen, tracks) {
      $("#cc-ac-actions").innerHTML = actionsHtml(d.actions, true);
      drawAdminItems(d);
      var ap = $("#cc-ac-prog"), cl = draw.cl;
      if (ap) {
        var docs = d.docs || {}, sub = Object.keys(docs).filter(function (k) { return docs[k].submittedAt; }).sort(function (a, b) { return docs[b].submittedAt - docs[a].submittedAt; });
        var pageName = function (k) { var pg = cl && cl.pages.filter(function (x) { return x.slug === k; })[0]; return pg ? pg.title : k; };
        ap.innerHTML = (cl ? barHtml(shProgress(cl, d), "Start Here") +
          '<ul class="todo shlist">' + cl.checklist.map(function (it, i) { var ok = isDone(it, d); return '<li class="' + (ok ? "isdone" : "") + '"><span>' + (ok ? "Done: " : "") + (i + 1) + ". " + esc(it.title) + ' <span class="muted small">(' + esc(it.dueText) + ")</span></span></li>"; }).join("") + "</ul>" : (d.room.length ? barHtml(progress(d.room), "Overall") : '<p class="muted">Nothing posted yet.</p>')) +
          (sub.length ? '<p class="eyebrow mt">Pages they sent you</p><ul>' + sub.map(function (k) { var x = docs[k]; return "<li>" + esc(pageName(k)) + ", " + esc(day(x.submittedAt)) + (x.submits > 1 ? " (" + x.submits + " times)" : "") + ((x.sent || []).length ? ": " + x.sent.slice(-3).map(function (z) { return z.file ? fileLink(z.file) : safeLink(z.link) ? '<a class="textlink" href="' + safeLink(z.link) + '" target="_blank" rel="noopener">link</a>' : ""; }).join(", ") : "") + "</li>"; }).join("") + "</ul>" : "");
      }
      $("#cc-ac-calls").innerHTML = d.calls.map(function (c) { return callHtml(c, true); }).join("") || '<p class="muted">No calls sent yet.</p>';
      $("#cc-ac-checkins").innerHTML = d.checkins.map(checkinHtml).join("") || '<p class="muted">No check-ins yet.</p>';
      var ws = Object.keys(d.numbers).sort().reverse();
      $("#cc-ac-numbers").innerHTML = ws.map(function (w) { var n = d.numbers[w]; return "<tr><td>" + wk(w) + "</td><td>" + val(n.conversations) + "</td><td>" + val(n.booked) + "</td><td>" + val(n.shows) + "</td><td>" + val(n.closes) + "</td><td>" + money(n.cash) + "</td></tr>"; }).join("") || '<tr><td colspan="6">No weeks logged.</td></tr>';
      var nf = $("#cc-ac-next");
      if (d.nextCall) {
        if (d.nextCall.at) { var t = new Date(d.nextCall.at); nf.elements.at.value = new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 16); }
        nf.elements.link.value = d.nextCall.link || ""; nf.elements.note.value = d.nextCall.note || "";
      }
      if (done) {
        $("#cc-ac-tracks").textContent = "Track: " + (tracks && tracks.length ? tracks : ["rep"]).map(function (t) { return TRACK_LABEL[t]; }).join(", ") + ". Change it with the portal-rep or portal-founder tag in GoHighLevel.";
        $("#cc-ac-sub").textContent = lastSeen ? "Last seen: " + ago(lastSeen) : "Not signed in yet";
        if ($("#cc-ac-email").textContent) $("#cc-ac-sub").textContent = " \u00b7 " + (lastSeen ? "Last seen: " + ago(lastSeen) : "Not signed in yet");
      }
      bindAdmin();
    };
    // Their portal items as a compact list, grouped by tab. Open a row only to reply or change its tab.
    var adminFilter = "all", adminOpen = {};
    var drawAdminItems = function (d) {
      var tabs = [["coaching", "My Plan"], ["offer", "Offer"], ["docs", "My Documents"], ["calls", "Call Reviews"], ["demos", "Demo videos"]];
      var counts = {}; d.room.forEach(function (x) { var k = sectionOf(x); counts[k] = (counts[k] || 0) + 1; });
      var fl = $("#cc-ac-filter");
      if (fl) {
        fl.innerHTML = [["all", "All", d.room.length]].concat(tabs.filter(function (t) { return counts[t[0]]; }).map(function (t) { return [t[0], t[1], counts[t[0]]]; })).map(function (t) {
          return '<button type="button" class="fbtn' + (adminFilter === t[0] ? " on" : "") + '" data-filter="' + t[0] + '">' + esc(t[1]) + " <span>" + t[2] + "</span></button>";
        }).join("");
        Array.prototype.forEach.call(fl.querySelectorAll("[data-filter]"), function (b) { b.onclick = function () { adminFilter = b.getAttribute("data-filter"); drawAdminItems(d); bindAdmin(); }; });
      }
      var html = tabs.filter(function (t) { return (adminFilter === "all" || adminFilter === t[0]) && counts[t[0]]; }).map(function (t) {
        var items = itemsIn(d, t[0]);
        return '<div class="agroup"><p class="agtitle">' + esc(t[1]) + "</p>" + items.map(function (x) {
          var reps = (x.replies || []).length, theirs = (x.replies || []).filter(function (r) { return r.from !== "coach"; }).length;
          return '<details class="arow" data-row="' + esc(x.id) + '"' + (adminOpen[x.id] ? " open" : "") + '><summary><span class="at">' + esc(x.title) + '</span><span class="am">' + esc(LABEL[x.type] || "Note") + " &middot; " + esc(day(x.at)) + "</span>" +
            (x.pin ? '<span class="pill">Pinned</span>' : "") + (x.done ? '<span class="pill ok">Done</span>' : "") + (theirs ? '<span class="pill warn">' + theirs + " from them</span>" : reps ? '<span class="pill">' + reps + " repl" + (reps > 1 ? "ies" : "y") + "</span>" : "") +
            '<span class="aedit">Reply or edit</span></summary><div class="abody">' + roomItemHtml(x, true) + "</div></details>";
        }).join("") + "</div>";
      }).join("");
      $("#cc-ac-roomlist").innerHTML = html || '<p class="muted">Nothing posted yet.</p>';
      Array.prototype.forEach.call(document.querySelectorAll("details.arow"), function (el) { el.addEventListener("toggle", function () { adminOpen[el.getAttribute("data-row")] = el.open; }); });
    };
    var post = function (body, statusEl) {
      err.textContent = "";
      return api(url, body).then(function (r) {
        if (!r.ok) { err.textContent = r.message || "Couldn't save. Try again."; window.scrollTo({ top: 0, behavior: "smooth" }); return null; }
        draw(r.data); if (statusEl) flash(statusEl, "Saved"); return r;
      });
    };
    var bindAdmin = function () {
      Array.prototype.forEach.call(document.querySelectorAll("[data-del-room]"), function (b) { b.onclick = function () { if (confirm("Delete this from their room?")) post({ action: "roomDelete", id: b.getAttribute("data-del-room") }); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-reply]"), function (f) { f.onsubmit = function (e) { e.preventDefault(); post({ action: "itemReply", id: f.getAttribute("data-reply"), text: f.elements.text.value, link: f.elements.link.value }, f.querySelector(".status")); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-sec-room]"), function (el) { el.onchange = function () { post({ action: "roomEdit", id: el.getAttribute("data-sec-room"), section: el.value }); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-pin-room]"), function (el) { el.onchange = function () { post({ action: "roomEdit", id: el.getAttribute("data-pin-room"), pin: el.checked }); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-up-room]"), function (b) { b.onclick = function () { post({ action: "roomEdit", id: b.getAttribute("data-up-room"), up: true }); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-down-room]"), function (b) { b.onclick = function () { post({ action: "roomEdit", id: b.getAttribute("data-down-room"), down: true }); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-del-act]"), function (b) { b.onclick = function () { post({ action: "actionDelete", id: b.getAttribute("data-del-act") }); }; });
      Array.prototype.forEach.call(document.querySelectorAll("[data-review]"), function (f) { f.onsubmit = function (e) { e.preventDefault(); post({ action: "review", id: f.getAttribute("data-review"), text: f.elements.text.value }, f.querySelector(".status")); }; });
    };
    $("#cc-ac-name").textContent = email || "Client";
    var va = $("#cc-ac-viewas"); if (va) va.href = "/portal/?as=" + encodeURIComponent(email);
    var showName = function (name) {
      $("#cc-ac-name").textContent = name || email;
      $("#cc-ac-email").textContent = name ? email : "";
      $("#cc-ac-nameform").elements.name.value = name || "";
    };
    api(url).then(function (r) { if (!r.ok) { err.textContent = r.message || "Couldn't load this client."; $("#cc-ac-sub").textContent = ""; return; } draw.cl = r.client; showName(r.name); draw(r.data, r.done, r.lastSeen, r.tracks); });
    $("#cc-ac-nameform").addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target;
      api(url, { action: "setName", name: f.elements.name.value }).then(function (r) { if (r.ok) { showName(r.name); flash(f.querySelector(".status"), "Saved"); } });
    });
    $("#cc-ac-next").addEventListener("submit", function (e) { e.preventDefault(); var f = e.target, b = formData(f); b.action = "nextCall"; if (b.at) b.at = new Date(b.at).toISOString(); post(b, f.querySelector(".status")); });
    $("#cc-ac-action").addEventListener("submit", function (e) { e.preventDefault(); var f = e.target; post({ action: "actionAdd", text: f.elements.text.value }).then(function (r) { if (r) f.reset(); }); });
    $("#cc-ac-room").addEventListener("submit", function (e) {
      e.preventDefault();
      var f = e.target, b = formData(f), input = f.elements.file, file = input && input.files && input.files[0];
      delete b.file; b.action = "roomAdd"; b.pin = !!(f.elements.pin && f.elements.pin.checked);
      var go = function () { busy(f, true); post(b, f.querySelector(".status")).then(function (r) { busy(f, false); if (r) f.reset(); }); };
      if (!file) return go();
      if (file.size > 4 * 1024 * 1024) { err.textContent = "That file is over 4 MB. Share it as a Google Drive link instead."; window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      var rd = new FileReader();
      rd.onload = function () { b.file = { name: file.name, type: file.type, data: String(rd.result).split(",")[1] || "" }; go(); };
      rd.onerror = function () { err.textContent = "Couldn't read that file. Try again."; };
      rd.readAsDataURL(file);
    });
  }
  // The slim bar an admin sees while browsing a client's portal.
  function viewAsBar(name) {
    var bar = $("#cc-viewas"); if (!bar || !VIEW_AS) return;
    bar.hidden = false;
    bar.innerHTML = '<div class="ccs-in"><span class="ccs-va-dot"></span><span>Viewing <b>' + esc(name || VIEW_AS) + "</b>'s portal</span><span class=\"ccs-va-note\">Read only. Nothing saves from here.</span><a class=\"ccs-va-btn\" href=\"/portal/admin/client/?e=" + encodeURIComponent(VIEW_AS) + '">Switch to Admin</a></div>';
  }
  if (VIEW_AS) {
    viewAsBar("");
    var fixLinks = function () { Array.prototype.forEach.call(document.querySelectorAll("a[href]"), function (a) { var h = a.getAttribute("href"); var n = asLink(h); if (n !== h) a.setAttribute("href", n); }); };
    fixLinks();
    new MutationObserver(fixLinks).observe(document.body, { childList: true, subtree: true });
    Array.prototype.forEach.call(document.querySelectorAll("form button[type=submit], form input, form textarea, form select"), function (b) { b.disabled = true; });
  }
})();
