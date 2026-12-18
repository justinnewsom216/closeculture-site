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
  var SECTION_LABEL = { coaching: "Coaching room", offer: "Offer", calls: "Call reviews", demos: "Demo videos" };
  var sectionOf = function (x) { return SECTION_LABEL[x.section] ? x.section : "coaching"; };
  var itemsIn = function (d, sec) { var l = d.room.filter(function (x) { return sectionOf(x) === sec; }); return l.filter(function (x) { return x.pin; }).concat(l.filter(function (x) { return !x.pin; })); };
  var isPortalLink = function (u) { return /^https:\/\/(www\.)?closeculture\.io\/portal\//.test(u || ""); };
  // Admin "See their portal": ?as=email shows that client's portal, read only.
  var VIEW_AS = (CC.page && /^(dashboard|section|calls|room|checkin|numbers)$/.test(type)) ? (new URLSearchParams(location.search).get("as") || "") : "";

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
    if (inPortal && VIEW_AS) href = "";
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
  function client(render) { api("/api/portal/data").then(function (r) { if (r.ok) render(r.data, r.week, r); }); }

  if (type === "dashboard") {
    client(function draw(d, week, r) {
      if (VIEW_AS && r && r.name) { var h = $("#cc-hello"); if (h) h.textContent = "Welcome back, " + r.name.split(" ")[0]; }
      $("#cc-t-next").innerHTML = nextCallHtml(d.nextCall);
      var pin = d.room.filter(function (x) { return x.pin; })[0], pb = $("#cc-pinned");
      if (pin && pb) { pb.hidden = false; pb.href = isPortalLink(pin.link) ? pin.link : "/portal/" + (sectionOf(pin) === "coaching" ? "room" : sectionOf(pin)) + "/"; pb.firstChild.textContent = (/^start here$/i.test(pin.title) ? "Open Start Here" : "Start here: " + pin.title) + " "; if (VIEW_AS && !isPortalLink(pin.link)) pb.href += "?as=" + encodeURIComponent(VIEW_AS); }
      var latest = function (sec, empty) {
        var l = itemsIn(d, sec);
        if (!l.length) return '<p class="big">Nothing yet</p><p class="muted">' + empty + "</p>";
        var p = progress(l);
        return '<p class="big">' + p.n + " of " + p.t + ' done</p><div class="bar"><i style="width:' + p.pct + '%"></i></div>';
      };
      var all = progress(d.room), ov = $("#cc-overall");
      if (ov) ov.innerHTML = d.room.length ? barHtml(all, "Your progress") : "";
      $("#cc-t-offer").innerHTML = latest("offer", "Your offer work shows up here.");
      $("#cc-t-room").innerHTML = latest("coaching", "Recaps and coaching docs show up here.");
      $("#cc-t-demos").innerHTML = latest("demos", "Demo videos show up here as I record them.");
      var rv = itemsIn(d, "calls").length + d.calls.filter(function (c) { return c.review; }).length, waiting = d.calls.filter(function (c) { return !c.review; }).length;
      $("#cc-t-calls").innerHTML = rv || waiting ? '<p class="big">' + rv + (rv === 1 ? " review" : " reviews") + '</p><p class="muted">' + (waiting ? waiting + " waiting for review" : "Open them and work through the fixes.") + "</p>" : '<p class="big">None yet</p><p class="muted">Send a call for review.</p>';
      var ci = d.checkins.filter(function (c) { return c.week === week; })[0];
      $("#cc-t-checkin").innerHTML = ci ? '<p class="big ok">Sent</p><p class="muted">Got it. I\'ll go over it before our call.</p>' : '<p class="big">Not sent yet</p><p class="muted">It\'s quick. Send it the day before our call.</p>';
      var ws = Object.keys(d.numbers).sort(), last = ws.length ? d.numbers[ws[ws.length - 1]] : null;
      $("#cc-t-numbers").innerHTML = last ? '<p class="big">' + (last.cash != null ? money(last.cash) : val(last.closes) + " closes") + '</p><p class="muted">Week of ' + wk(ws[ws.length - 1]) + (last.closes != null && last.cash != null ? ", " + val(last.closes) + " closes" : "") + "</p>" : '<p class="big">No weeks logged</p><p class="muted">Log your first week.</p>';
      $("#cc-t-actions").innerHTML = actionsHtml(d.actions.filter(function (a) { return !a.done; }).slice(0, 5), !!VIEW_AS);
      bindToggles($("#cc-t-actions"), function (nd) { draw(nd, week); });
    });
  }

  if (type === "section") {
    client(function drawSec(d) {
      var box = $("#cc-sec-items"), sec = box.getAttribute("data-section"), l = itemsIn(d, sec);
      var pg = $("#cc-sec-prog"); if (pg) pg.innerHTML = l.length ? barHtml(progress(l)) : "";
      box.innerHTML = l.length ? l.map(function (x) { return roomItemHtml(x, false); }).join("") : '<p class="muted">' + (sec === "demos" ? "Demo videos show up here as I record them." : "Nothing here yet. I'll add it as we go.") + "</p>";
      bindWork(box, drawSec);
    });
  }

  if (type === "checkin") {
    var drawCi = function (d, week) {
      var done = d.checkins.some(function (c) { return c.week === week; });
      $("#cc-ci-status").textContent = done ? "You've sent a check-in this week. You can send another if something changed." : "";
      $("#cc-ci-list").innerHTML = d.checkins.length ? d.checkins.map(checkinHtml).join("") : '<p class="muted">Your check-ins will show up here.</p>';
    };
    client(drawCi);
    $("#cc-ci-form").addEventListener("submit", function (e) {
      e.preventDefault(); var f = e.target, b = formData(f); b.action = "checkin"; busy(f, true); $("#cc-ci-err").textContent = "";
      api("/api/portal/data", b).then(function (r) {
        busy(f, false);
        if (!r.ok) { $("#cc-ci-err").textContent = r.message || "Couldn't send it. Try again."; return; }
        f.reset(); drawCi(r.data, r.week); window.scrollTo({ top: 0, behavior: "smooth" });
        $("#cc-ci-status").textContent = "Got it. I'll go over it before our call.";
      });
    });
  }

  if (type === "numbers") {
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
      $("#cc-num-rows").innerHTML = ws.length ? ws.map(function (w) { var n = d.numbers[w]; return "<tr><td>" + wk(w) + "</td><td>" + val(n.conversations) + "</td><td>" + val(n.booked) + "</td><td>" + val(n.shows) + "</td><td>" + rate(n.shows, n.booked) + "</td><td>" + val(n.closes) + "</td><td>" + rate(n.closes, n.shows) + "</td><td>" + money(n.cash) + "</td></tr>"; }).join("") : '<tr><td colspan="8">No weeks logged yet.</td></tr>';
      chart($("#cc-num-chart"), d.numbers);
    };
    client(drawNum);
    f2.addEventListener("submit", function (e) {
      e.preventDefault(); var b = formData(f2); b.action = "numbers"; busy(f2, true); $("#cc-num-err").textContent = "";
      api("/api/portal/data", b).then(function (r) {
        busy(f2, false);
        if (!r.ok) { $("#cc-num-err").textContent = r.message || "Couldn't save. Try again."; return; }
        drawNum(r.data, r.week); flash($("#cc-num-status"), "Saved");
      });
    });
  }

  if (type === "calls") {
    var drawCalls = function (d) {
      var rb = $("#cc-sec-items"), rl = itemsIn(d, "calls");
      if (rb) { rb.innerHTML = rl.length ? rl.map(function (x) { return roomItemHtml(x, false); }).join("") : '<p class="muted">My reviews of your calls show up here.</p>'; bindWork(rb, drawCalls); }
      $("#cc-call-list").innerHTML = d.calls.length ? d.calls.map(function (c) { return callHtml(c, false); }).join("") : '<p class="muted">Calls you send will show up here. My notes go under each one.</p>';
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

  if (type === "room") {
    client(function drawRoom(d) {
      $("#cc-room-next").innerHTML = nextCallHtml(d.nextCall);
      $("#cc-room-actions").innerHTML = actionsHtml(d.actions, !!VIEW_AS);
      bindToggles($("#cc-room-actions"), drawRoom);
      var cl = itemsIn(d, "coaching");
      $("#cc-room-items").innerHTML = cl.length ? cl.map(function (x) { return roomItemHtml(x, false); }).join("") : '<p class="muted">After each session, I\'ll post the recap and any videos or docs here.</p>';
      bindWork($("#cc-room-items"), drawRoom);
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
      $("#cc-ac-roomlist").innerHTML = d.room.map(function (x) { return roomItemHtml(x, true); }).join("") || '<p class="muted">Nothing posted yet.</p>';
      var ap = $("#cc-ac-prog"); if (ap) ap.innerHTML = d.room.length ? barHtml(progress(d.room), "Overall") + ["offer", "coaching", "calls", "demos"].map(function (k) { var l = itemsIn(d, k); return l.length ? barHtml(progress(l), SECTION_LABEL[k]) : ""; }).join("") : '<p class="muted">Nothing posted yet.</p>';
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
    api(url).then(function (r) { if (!r.ok) { err.textContent = r.message || "Couldn't load this client."; $("#cc-ac-sub").textContent = ""; return; } showName(r.name); draw(r.data, r.done, r.lastSeen, r.tracks); });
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
  if (VIEW_AS) {
    var bar = $("#cc-viewas");
    if (bar) { bar.hidden = false; bar.innerHTML = '<div class="wrap">You\'re seeing <b>' + esc(VIEW_AS) + "</b>'s portal, read only. Buttons and forms don't save from here. <a href=\"/portal/admin/client/?e=" + encodeURIComponent(VIEW_AS) + '">Back to admin</a></div>'; }
    Array.prototype.forEach.call(document.querySelectorAll(".tabs a, a.tile, .more0 a, #cc-pinned"), function (a) {
      var h = a.getAttribute("href") || "";
      if (/^\/portal\/(?!admin)/.test(h) && h.indexOf("as=") < 0) a.setAttribute("href", h + (h.indexOf("?") < 0 ? "?" : "&") + "as=" + encodeURIComponent(VIEW_AS));
    });
    Array.prototype.forEach.call(document.querySelectorAll("form button[type=submit]"), function (b) { b.disabled = true; });
  }
})();
