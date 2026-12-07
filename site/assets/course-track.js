// Course sign-in helpers: shows who the course is licensed to and sends progress to Close Culture.
(function () {
  var me = document.currentScript;
  var course = me && me.getAttribute("data-course");
  var storeKey = me && me.getAttribute("data-key");
  if (!course || !storeKey) return;

  function send(event) {
    var sent = {};
    try { sent = JSON.parse(localStorage.getItem("cc-sent-" + course) || "{}"); } catch (e) {}
    if (sent[event]) return;
    fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ p: course, event: event }),
      keepalive: true,
      credentials: "same-origin"
    }).then(function (r) {
      if (r.ok) { sent[event] = 1; try { localStorage.setItem("cc-sent-" + course, JSON.stringify(sent)); } catch (e) {} }
    }).catch(function () {});
  }

  function counts() {
    var done = {};
    try { done = JSON.parse(localStorage.getItem(storeKey) || "{}"); } catch (e) {}
    var links = document.querySelectorAll(".side nav a");
    var n = 0;
    for (var i = 0; i < links.length; i++) if (done[links[i].getAttribute("data-id")]) n++;
    return { n: n, total: links.length };
  }

  function check(last) {
    var c = counts();
    if (c.total && c.n >= Math.ceil(c.total / 2)) send("halfway");
    if (last || (c.total && c.n >= c.total)) send("completed");
  }

  fetch("/api/me", { credentials: "same-origin" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (!d || !d.signedIn) return;
    var bar = document.createElement("div");
    bar.style.cssText = "max-width:1100px;margin:24px auto 0;padding:0 24px;font-size:14px;color:#6B6B6B;text-align:center";
    var t = document.createElement("span");
    t.textContent = "Licensed to " + d.email + " for personal use. Please don't share. ";
    var a = document.createElement("a");
    a.href = "/api/logout"; a.textContent = "Sign out";
    bar.appendChild(t); bar.appendChild(a);
    var footer = document.querySelector(".site-footer");
    if (footer) footer.parentNode.insertBefore(bar, footer); else document.body.appendChild(bar);
    send("started");
    check(false);
  }).catch(function () {});

  var buttons = document.querySelectorAll("[data-done]");
  var lastId = buttons.length ? buttons[buttons.length - 1].getAttribute("data-done") : "";
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener("click", function (ev) {
      var id = ev.currentTarget.getAttribute("data-done");
      setTimeout(function () { check(id === lastId); }, 0);
    });
  }
})();
