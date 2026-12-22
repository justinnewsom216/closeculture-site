// Client pages under /portal/docs/: ticks and answers save to the client's account (not just this browser),
// one Submit sends the page to Justin, and admins can look at the page as the client sees it (?as=email, read only).
(function () {
  var DOC = window.CC_DOC || {};
  var slug = DOC.slug || "";
  var params = new URLSearchParams(location.search);
  var AS = params.get("as") || "";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var root = $(".doc") || document.body;
  var checks = $$("input[type=checkbox][data-check]", root);
  var boxes = $$("textarea[data-box]", root);
  var title = (document.title || "").split("|")[0].trim();
  var loaded = false, timer = null, saving = null;
  var oldPrefix = "cc-doc:" + (document.body.getAttribute("data-page") || "") + ":";

  function viewAsBar(name) {
    var bar = $("#cc-viewas"); if (!bar) return;
    bar.hidden = false;
    bar.innerHTML = '<div class="ccs-in"><span class="ccs-va-dot"></span><span>Viewing <b>' + esc(name || AS) + "</b>'s portal</span><span class=\"ccs-va-note\">Read only. Nothing saves from here.</span><a class=\"ccs-va-btn\" href=\"/portal/admin/client/?e=" + encodeURIComponent(AS) + '">Switch to Admin</a></div>';
  }
  // ---------- admin "See their portal": keep them inside the client's view ----------
  function withAs(href) {
    if (!AS || !href) return href;
    var u; try { u = new URL(href, location.href); } catch (e) { return href; }
    if (u.origin !== location.origin || !/^\/portal\//.test(u.pathname) || /^\/portal\/admin/.test(u.pathname) || /\.(pdf|docx?)$/i.test(u.pathname)) return href;
    if (!u.searchParams.get("as")) u.searchParams.set("as", AS);
    return u.pathname + u.search + u.hash;
  }
  if (AS) {
    $$("a[href]").forEach(function (a) { a.setAttribute("href", withAs(a.getAttribute("href"))); });
    viewAsBar("");
    // Admins get their Admin tab on client pages too.
    var tabs = $(".ccs-tabs .ccs-in");
    if (tabs && !tabs.querySelector(".ccs-admin")) {
      var at = document.createElement("a");
      at.href = "/portal/admin/"; at.className = "ccs-tab ccs-admin";
      at.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></svg><span class="ccs-full">Admin</span><span class="ccs-short">Admin</span>';
      tabs.appendChild(at); tabs.style.setProperty("--ccs-n", tabs.children.length);
    }
    checks.concat(boxes).concat($$("[data-attach-link],[data-attach-file]")).forEach(function (el) { el.disabled = true; });
    $$("[data-submit]").forEach(function (b) { b.disabled = true; });
  }

  // ---------- read and write the page's state ----------
  function stateNow() {
    var c = {}, a = {};
    checks.forEach(function (el) { c[el.getAttribute("data-check")] = el.checked; });
    boxes.forEach(function (el) { if (el.value.trim()) a[el.getAttribute("data-box")] = el.value; });
    return { checks: c, answers: a };
  }
  function apply(st) {
    st = st || {};
    var c = st.checks || {}, a = st.answers || {};
    checks.forEach(function (el) { var k = el.getAttribute("data-check"); if (k in c) el.checked = !!c[k]; });
    boxes.forEach(function (el) { var k = el.getAttribute("data-box"); el.value = a[k] || ""; });
  }
  function fromThisDevice() {
    var st = { checks: {}, answers: {} }, any = false;
    try {
      checks.forEach(function (el) { var v = localStorage.getItem(oldPrefix + "check:" + el.getAttribute("data-check")); if (v === "1" || v === "0") { st.checks[el.getAttribute("data-check")] = v === "1"; any = true; } });
      boxes.forEach(function (el) { var v = localStorage.getItem(oldPrefix + el.getAttribute("data-box")); if (v) { st.answers[el.getAttribute("data-box")] = v; any = true; } });
    } catch (e) {}
    return any ? st : null;
  }
  function status(text, bad) {
    var s = $("#cc-doc-status");
    if (s) { s.textContent = text; s.className = "doc-status" + (bad ? " bad" : ""); }
  }
  function boxStatus(el, text) { var s = el.parentNode.querySelector(".saved"); if (s) s.textContent = text; }
  function post(body) {
    return fetch("/api/portal/data", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .catch(function () { return { ok: false, message: "Couldn't connect. Check your internet and try again." }; });
  }
  function save(changedBox) {
    if (!loaded || AS) return;
    clearTimeout(timer);
    status("Saving...");
    timer = setTimeout(function () {
      var st = stateNow();
      saving = post({ action: "docSave", page: slug, checks: st.checks, answers: st.answers }).then(function (r) {
        var t = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        if (r.ok) { status("Saved to your account at " + t); if (changedBox) boxStatus(changedBox, "Saved to your account"); }
        else status(r.message || "Couldn't save just now. Keep this page open and try again.", true);
        return r;
      });
    }, 700);
  }
  function paintProgress() {
    var p = $("[data-progress]");
    checks.forEach(function (el) {
      var card = el.closest("[data-card]");
      if (card) {
        var dd = card.querySelector("[data-date]");
        if (dd) { var late = dd.getAttribute("data-date") < new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }); dd.classList.toggle("late", late); dd.textContent = (late ? "Overdue, was due " : "Due ") + dd.getAttribute("data-text"); }
        card.classList.toggle("is-done", el.checked); var pill = card.querySelector("[data-pill]"); if (pill) pill.hidden = !el.checked; var due = card.querySelector("[data-due]"); if (due) due.hidden = el.checked; }
    });
    if (!p || !checks.length) return;
    var n = checks.filter(function (c) { return c.checked; }).length, pct = Math.round((n / checks.length) * 100);
    var t = p.querySelector("[data-progress-text]"); if (t) t.textContent = n + " of " + checks.length + " done";
    var b = p.querySelector("i"); if (b) b.style.width = pct + "%";
  }

  // Start Here, for clients with it turned on: this week's items first, then what's still open from before, then later, then done.
  // Runs when the page loads, so a card never moves while it's being ticked.
  function groupPastDue() {
    var list = $("[data-group-past]"); if (!list) return;
    var t = new Date(new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" }) + "T12:00:00Z");
    var mon = t.getTime() - ((t.getUTCDay() + 6) % 7) * 86400000, iso = function (ms) { return new Date(ms).toISOString().slice(0, 10); };
    var g = { top: [], now: [], past: [], later: [], done: [] }, older = false;
    $$("[data-card]", list).forEach(function (card) {
      var c = card.querySelector("[data-check]"), dd = card.querySelector("[data-date]"), due = dd ? dd.getAttribute("data-date") : "";
      if (c.getAttribute("data-default") === "1") return g.top.push(card);
      if (due && due < iso(mon)) { if (c.checked) return g.done.push(card); if (due < iso(mon - 7 * 86400000)) older = true; return g.past.push(card); }
      (due && due < iso(mon + 7 * 86400000) ? g.now : g.later).push(card);
    });
    $$(".sh-group", list).forEach(function (h) { h.parentNode.removeChild(h); });
    [["top", ""], ["now", "This week"], ["past", older ? "Still open from earlier" : "Still open from last week"], ["later", "Coming up"], ["done", "Done"]].forEach(function (x) {
      if (!g[x[0]].length) return;
      if (x[1]) { var h = document.createElement("h3"); h.className = "sh-group"; h.textContent = x[1]; list.appendChild(h); }
      g[x[0]].forEach(function (card) { list.appendChild(card); });
    });
  }

  checks.forEach(function (el) { el.addEventListener("change", function () { paintProgress(); save(); }); });
  boxes.forEach(function (el) { el.addEventListener("input", function () { boxStatus(el, ""); save(el); }); });

  // ---------- one Submit: saves to the account and emails Justin ----------
  $$("[data-submit]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (AS) return;
      var msg = $("#submit-msg");
      var st = stateNow();
      var lines = [];
      boxes.forEach(function (el) { lines.push((el.getAttribute("data-label") || el.getAttribute("data-box")) + ":\n" + (el.value.trim() || "(left blank)")); });
      if (checks.length) lines.push("Checklist:\n" + checks.map(function (c) { return (c.checked ? "[x] " : "[ ] ") + (c.getAttribute("data-label") || c.getAttribute("data-check")); }).join("\n"));
      var linkEl = $("[data-attach-link]"), fileEl = $("[data-attach-file]");
      var link = linkEl ? linkEl.value.trim() : "", file = fileEl && fileEl.files && fileEl.files[0];
      var filled = Object.keys(st.answers).length, ticked = checks.filter(function (c) { return c.checked && c.getAttribute("data-default") !== "1"; }).length;
      if (!filled && !ticked && !link && !file) { msg.className = "submit-msg bad"; msg.textContent = "There's nothing written, ticked or attached yet. Add something, then press Submit."; return; }
      if (link && !/^https:\/\//.test(link)) { msg.className = "submit-msg bad"; msg.textContent = "Links need to start with https://"; return; }
      if (file && file.size > 4 * 1024 * 1024) { msg.className = "submit-msg bad"; msg.textContent = "That file is over 4 MB. Share it as a Google Drive link instead."; return; }
      var body = { action: "docSubmit", page: slug, title: title, checks: st.checks, answers: st.answers, summary: lines.join("\n\n"), link: link };
      var send = function () {
        btn.disabled = true; msg.className = "submit-msg"; msg.textContent = "Sending...";
        post(body).then(function (r) {
          btn.disabled = false;
          if (r.ok) {
            msg.className = "submit-msg ok"; msg.textContent = "Sent to Justin. Your answers stay saved here, so you can add more and send again."; status("Saved to your account");
            if (linkEl) linkEl.value = ""; if (fileEl) fileEl.value = "";
          } else { msg.className = "submit-msg bad"; msg.textContent = r.message || "That didn't send. Your answers are saved. Try again in a minute."; }
        });
      };
      if (!file) return send();
      var rd = new FileReader();
      rd.onload = function () { body.file = { name: file.name, type: file.type, data: String(rd.result).split(",")[1] || "" }; send(); };
      rd.onerror = function () { msg.className = "submit-msg bad"; msg.textContent = "Couldn't read that file. Try again."; };
      rd.readAsDataURL(file);
    });
  });

  // ---------- load ----------
  fetch("/api/portal/data" + (AS ? "?as=" + encodeURIComponent(AS) : ""), { credentials: "same-origin" })
    .then(function (r) { return r.json().catch(function () { return null; }); })
    .then(function (r) {
      if (!r || !r.ok) { status(AS ? "Couldn't load their answers." : "Couldn't load your saved answers. Refresh to try again.", true); return; }
      if (AS && r.name) viewAsBar(r.name);
      var st = r.data && r.data.docs && r.data.docs[slug];
      if (st) { apply(st); if (st.submittedAt) { var m = $("#submit-msg"); if (m && !AS) { m.className = "submit-msg ok"; m.textContent = "Last sent to Justin " + new Date(st.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) + "."; } } }
      loaded = true;
      paintProgress();
      if (!st && !AS) {
        var old = fromThisDevice();
        if (old) { apply({ checks: Object.assign(stateNow().checks, old.checks), answers: Object.assign(stateNow().answers, old.answers) }); paintProgress(); save(); }
        else status("Your ticks and answers save to your account as you go.");
      } else if (!AS) status("Your ticks and answers save to your account as you go.");
      else status("Showing their saved ticks and answers.");
      groupPastDue();
      if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
    });
  paintProgress();
})();
