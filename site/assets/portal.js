// Coaching portal: course progress, which courses a client can see, and sign-in state.
(function () {
  var CC = window.CC || { courses: [], page: {} };
  var page = CC.page || {};
  var done = {};
  var tracks = null; // unknown until the server answers
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var arrow = '<svg class="arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function byslug(s) { return CC.courses.filter(function (c) { return c.slug === s; })[0]; }
  function visible() {
    if (!tracks) return [];
    return CC.courses.filter(function (c) { return c.tracks.some(function (t) { return tracks.indexOf(t) >= 0; }); });
  }
  function count(list) { return list.filter(function (l) { return done[l.id]; }).length; }
  function nextIn(c) { for (var i = 0; i < c.lessons.length; i++) if (!done[c.lessons[i].id]) return c.lessons[i]; return null; }
  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body), keepalive: true })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }
  function setBtn(a, href, text) { if (!a) return; a.href = href; a.innerHTML = esc(text) + " " + arrow; a.hidden = false; }

  // Lesson and course overview pages: one course
  function paintCourse(c) {
    var n = count(c.lessons), total = c.lessons.length, pct = total ? Math.round((n / total) * 100) : 0;
    var t = $("#cc-prog-text"); if (t) t.textContent = n + " of " + total + " done";
    var b = $("#cc-prog-bar"); if (b) b.style.width = pct + "%";
    if (page.type === "overview") {
      var nl = nextIn(c);
      setBtn($("#cc-continue"), !n ? c.lessons[0].url : nl ? nl.url : c.lessons[0].url, !n ? "Start the course" : nl ? "Continue where you left off" : "Review the course");
    }
  }

  function paintDashboard() {
    return; // Courses are off the dashboard. The dashboard is drawn by portal-tools.js.
    var vis = visible();
    var all = vis.reduce(function (a, c) { return a.concat(c.lessons); }, []);
    var n = count(all), pct = all.length ? Math.round((n / all.length) * 100) : 0;
    var ringWrap = $("#cc-ring-wrap"), cont = $("#cc-continue"), line = $("#cc-next-line");
    if (!vis.length) {
      if (ringWrap) ringWrap.hidden = true;
      if (cont) cont.hidden = true;
      if (line && tracks) line.textContent = "Your courses will show up here once they're ready. For now, use your coaching room and check-in.";
    } else {
      if (ringWrap) ringWrap.hidden = false;
      var ring = $("#cc-ring"); if (ring) ring.style.strokeDashoffset = String(326.7 * (1 - pct / 100));
      var p = $("#cc-pct"); if (p) p.textContent = pct + "%";
      var first = vis[0], started = vis.filter(function (c) { return count(c.lessons) > 0 && nextIn(c); })[0];
      var target = started || vis.filter(function (c) { return nextIn(c); })[0];
      if (!n) { setBtn(cont, first.lessons[0].url, "Start " + (vis.length > 1 ? "your first course" : "the course")); if (line) line.textContent = "Start with the first lesson. It shows you the whole call on one page."; }
      else if (target) { var nl = nextIn(target); setBtn(cont, nl.url, "Continue where you left off"); if (line) line.textContent = "Next up: " + nl.title + "."; }
      else { setBtn(cont, "/portal/courses/", "Review your courses"); if (line) line.textContent = "You've finished every lesson. Go back to the part you scored lowest on and drill it."; }
    }
    var box = $("#cc-dash-courses");
    if (box) {
      box.innerHTML = vis.map(function (c) {
        var cards = c.modules.map(function (m, mi) {
          var ls = c.lessons.filter(function (l) { return l.mi === mi; }); if (!ls.length) return "";
          var k = count(ls), nx = ls.filter(function (l) { return !done[l.id]; })[0] || ls[0];
          var parts = m.title.split(":"), label = parts.length > 1 ? parts[0] : "", name = parts.length > 1 ? parts.slice(1).join(":").trim() : m.title;
          return '<a class="mcard' + (k === ls.length ? " complete" : "") + '" href="' + esc(nx.url) + '">' + (label ? '<p class="eyebrow">' + esc(label) + "</p>" : "") + '<p class="mname">' + esc(name) + '</p><p class="mcount">' + k + " of " + ls.length + ' done</p><div class="bar"><i style="width:' + (k / ls.length) * 100 + '%"></i></div></a>';
        }).join("");
        return '<h2 class="sect">' + esc(c.title) + '</h2><div class="mgrid">' + cards + '</div><p class="more"><a class="textlink" href="/portal/' + esc(c.slug) + '/">See all ' + c.lessons.length + " lessons</a></p>";
      }).join("");
    }
  }

  function paintCourses() {
    var vis = visible();
    $$("[data-course]").forEach(function (el) {
      var c = byslug(el.getAttribute("data-course"));
      el.hidden = vis.indexOf(c) < 0;
      var k = count(c.lessons);
      var cn = el.querySelector("[data-ccount]"); if (cn) cn.textContent = k;
      var cb = el.querySelector("[data-cbar]"); if (cb) cb.style.width = (k / c.lessons.length) * 100 + "%";
    });
    var none = $("#cc-no-courses"); if (none) none.hidden = !(tracks && !vis.length);
  }

  function paint() {
    $$("[data-lesson]").forEach(function (a) { a.classList.toggle("done", !!done[a.getAttribute("data-lesson")]); });
    if (page.course) paintCourse(byslug(page.course));
    if (page.type === "dashboard") paintDashboard();
    if (page.type === "courses") paintCourses();
    var undo = $("[data-undo]");
    if (undo) undo.hidden = !done[undo.getAttribute("data-undo")];
  }

  function setDone(id, val) {
    if (val) done[id] = Date.now(); else delete done[id];
    paint();
    return post("/api/portal/progress", { lesson: id, done: !!val });
  }

  $$("[data-done]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var href = a.getAttribute("href"), gone = false;
      var go = function () { if (!gone) { gone = true; location.href = href; } };
      setDone(a.getAttribute("data-done"), true).then(go, go);
      setTimeout(go, 1500);
    });
  });
  var undoBtn = $("[data-undo]");
  if (undoBtn) undoBtn.addEventListener("click", function () { setDone(undoBtn.getAttribute("data-undo"), false); });

  paint();

  // Lesson videos added from the admin page (no deploy needed)
  var slot = $("[data-video-slot]");
  if (slot) {
    fetch("/api/portal/videos", { credentials: "same-origin" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var u = d && d.videos && d.videos[slot.getAttribute("data-video-slot")];
        if (!u || !/^https:\/\//.test(u)) return;
        var m, src = null;
        if ((m = u.match(/youtu\.be\/([\w-]+)/)) || (m = u.match(/youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)([\w-]+)/))) src = "https://www.youtube-nocookie.com/embed/" + m[1];
        else if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/))) src = "https://player.vimeo.com/video/" + m[1] + (m[2] ? "?h=" + m[2] : "");
        else if ((m = u.match(/loom\.com\/(?:share|embed)\/(\w+)/))) src = "https://www.loom.com/embed/" + m[1];
        slot.classList.remove("empty");
        if (/\.mp4(\?|$)/i.test(u)) slot.innerHTML = '<video controls preload="metadata" src="' + esc(u) + '"></video>';
        else if (src) slot.innerHTML = '<iframe src="' + esc(src) + '" title="Lesson video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
        else slot.innerHTML = '<div class="vlink"><a class="btn" href="' + esc(u) + '" target="_blank" rel="noopener">Watch the video</a></div>';
      });
  }

  fetch("/api/portal/state", { credentials: "same-origin" })
    .then(function (r) { return r.json().catch(function () { return null; }); })
    .then(function (s) {
      if (s && s.removed) { location.href = "/login/?p=cp"; return; }
      if (!s || !s.ok) return;
      done = s.done || {};
      tracks = s.tracks || ["rep"];
      window.CC_STATE = s;
      if (s.admin) {
        var tabs = $(".ccs-tabs .ccs-in");
        if (tabs && !tabs.querySelector(".ccs-admin")) {
          var a = document.createElement("a");
          var on = location.pathname.indexOf("/portal/admin") === 0;
          a.href = "/portal/admin/"; a.className = "ccs-tab ccs-admin" + (on ? " on" : "");
          a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg><span class="ccs-full">Admin</span><span class="ccs-short">Admin</span>';
          tabs.appendChild(a);
          tabs.style.setProperty("--ccs-n", tabs.children.length);
        }
      }
      paint();
      var hello = $("#cc-hello");
      if (hello && !/[?&]as=/.test(location.search)) hello.textContent = s.name ? "Welcome back, " + s.name.split(" ")[0] : "Welcome back";
      var lic = $("#cc-licensed");
      if (lic && s.email) lic.textContent = "Private coaching portal. Signed in as " + s.email + ". Please don't share your login.";
    });
})();
