// Coaching portal: progress, dashboard and admin table.
(function () {
  var C = window.CC_COURSE || { lessons: [], modules: [], page: {} };
  var KEY = "cc-portal-done";
  var done = {};
  try { done = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  function save() { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) {} }
  function count(list) { return list.filter(function (l) { return done[l.id]; }).length; }
  function nextLesson() { for (var i = 0; i < C.lessons.length; i++) if (!done[C.lessons[i].id]) return C.lessons[i]; return null; }
  function post(url, body) {
    return fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body), keepalive: true })
      .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
  }

  function paint() {
    var n = count(C.lessons), total = C.lessons.length, pct = total ? Math.round((n / total) * 100) : 0;
    $$("[data-lesson]").forEach(function (a) { a.classList.toggle("done", !!done[a.getAttribute("data-lesson")]); });
    var t = $("#cc-prog-text"); if (t) t.textContent = n + " of " + total + " done";
    var b = $("#cc-prog-bar"); if (b) b.style.width = pct + "%";
    var ring = $("#cc-ring"); if (ring) ring.style.strokeDashoffset = String(326.7 * (1 - pct / 100));
    var p = $("#cc-pct"); if (p) p.textContent = pct + "%";
    C.modules.forEach(function (m, mi) {
      var ls = C.lessons.filter(function (l) { return l.mi === mi; }), k = count(ls);
      var c = $('[data-mcount="' + mi + '"]'); if (c) c.textContent = k;
      var mb = $('[data-mbar="' + mi + '"]'); if (mb) mb.style.width = (ls.length ? (k / ls.length) * 100 : 0) + "%";
      var card = $('[data-module="' + mi + '"]');
      if (card) {
        card.classList.toggle("complete", k === ls.length);
        var nx = ls.filter(function (l) { return !done[l.id]; })[0];
        card.href = (nx || ls[0]).url;
      }
    });
    var cont = $("#cc-continue"), nl = nextLesson(), line = $("#cc-next-line");
    if (cont) {
      if (!n) { cont.href = C.lessons[0].url; cont.firstChild.nodeValue = "Start the course "; }
      else if (nl) { cont.href = nl.url; cont.firstChild.nodeValue = "Continue where you left off "; }
      else { cont.href = "/portal/" + C.slug + "/"; cont.firstChild.nodeValue = "Review the course "; }
    }
    if (line) line.textContent = !n ? "Start with Start Here. It shows you the whole call on one page." : nl ? "Next up: " + nl.title + "." : "You've finished every lesson. Go back to the part you scored lowest on and drill it.";
    var undo = $("[data-undo]");
    if (undo) undo.hidden = !done[undo.getAttribute("data-undo")];
  }

  function setDone(id, val) {
    if (val) done[id] = Date.now(); else delete done[id];
    save(); paint();
    return post("/api/portal/progress", { lesson: id, done: !!val });
  }

  $$("[data-done]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var href = a.getAttribute("href");
      var go = function () { location.href = href; };
      setDone(a.getAttribute("data-done"), true).then(go, go);
      setTimeout(go, 1500);
    });
  });
  var undo = $("[data-undo]");
  if (undo) undo.addEventListener("click", function () { setDone(undo.getAttribute("data-undo"), false); });

  paint();

  fetch("/api/portal/state", { credentials: "same-origin" })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (s) {
      if (!s || !s.ok) return;
      var server = s.done || {};
      var merged = {}, changed = [];
      Object.keys(server).forEach(function (k) { merged[k] = server[k]; });
      Object.keys(done).forEach(function (k) { if (!merged[k]) { merged[k] = done[k]; changed.push(k); } });
      done = merged; save(); paint();
      changed.forEach(function (k) { post("/api/portal/progress", { lesson: k, done: true }); });
      var hello = $("#cc-hello");
      if (hello) hello.textContent = s.name ? "Welcome back, " + s.name.split(" ")[0] : "Welcome back";
      var lic = $("#cc-licensed");
      if (lic && s.email) lic.textContent = "Private coaching portal. Signed in as " + (s.name || s.email) + ". Please don't share your access.";
    });

})();
