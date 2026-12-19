/*
  Close Culture: every outside link on the site lives here.
  Paste each link between the quotes. Leave it empty until it exists.
  An empty checkout link shows the button as "Coming soon" instead of a broken link.
*/
window.CC_LINKS = {
  // Stripe Payment Links
  oaCheckout: "https://buy.stripe.com/aFabJ25HZeNW9FSf2DefC01",   // Offer Activation, $27
  ptpCheckout: "https://buy.stripe.com/aFa6oI5HZfS0dW87AbefC07",   // Pitch to Paid, $27
  iimCheckout: "https://buy.stripe.com/cNi8wQ3zR9tC4ly6w7efC04",   // Is It Me or the Offer?, $27
  stcCheckout: "https://buy.stripe.com/aFa14oeev9tC4lyaMnefC05",   // Think Like an Operator (was Setter to Closer), $27
  lrrCheckout: "https://buy.stripe.com/aFa7sMeevaxGf0caMnefC03",   // Land the Right Role, $27
  fuCheckout: "https://buy.stripe.com/5kQ7sM3zR5dmaJWcUvefC02",   // Follow-Up and Recovery, $27

  // Community and calls
  skool: "https://www.skool.com/justsales-4141/about",   // Free Skool group join page
  booking: "https://calendar.app.google/dSfgm1MsaVsfuXSH6",   // Google Calendar booking page
  cohortApply: "",       // Cohort application form (leave empty until it exists)

  // Video: a YouTube, Vimeo or Loom EMBED link (not the normal share link), or a video file on this site (.mp4)
  vsl: "/media/close-culture-vsl.mp4",
  vslPoster: "/media/close-culture-vsl-poster.jpg",

  // Contact
  email: "justin@closeculture.io",

  // Social links for the link page (closeculture.io/links). Leave empty to hide the icon.
  social: {
    instagram: "",
    youtube: "",
    linkedin: "",
    tiktok: ""
  }
};

(function () {
  var L = window.CC_LINKS;
  var fallbacks = { skool: "/#community-home", booking: "/contact/", cohortApply: "/contact/" };
  document.querySelectorAll("[data-link]").forEach(function (a) {
    var key = a.getAttribute("data-link");
    var url = L[key];
    if (url) {
      a.setAttribute("href", url);
    } else if (fallbacks[key]) {
      a.setAttribute("href", fallbacks[key]);
    } else {
      a.setAttribute("href", "#");
      a.setAttribute("aria-disabled", "true");
      if (a.hasAttribute("data-soon")) a.innerHTML = a.getAttribute("data-soon");
    }
  });
  document.querySelectorAll("[data-email]").forEach(function (a) {
    a.setAttribute("href", "mailto:" + L.email + (a.dataset.subject ? "?subject=" + encodeURIComponent(a.dataset.subject) : ""));
    if (!a.textContent.trim()) a.textContent = L.email;
  });
  var v = document.querySelector("[data-vsl]");
  if (v && L.vsl) {
    v.innerHTML = /\.mp4($|\?)/.test(L.vsl)
      ? '<video src="' + L.vsl + '"' + (L.vslPoster ? ' poster="' + L.vslPoster + '"' : "") + ' controls playsinline preload="metadata" title="Close Culture video"></video>'
      : '<iframe src="' + L.vsl + '" title="Close Culture video" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    v.style.padding = "0";
  }
  var S = L.social || {};
  document.querySelectorAll("[data-social]").forEach(function (a) {
    var u = S[a.getAttribute("data-social")];
    if (u) { a.href = u; a.hidden = false; a.target = "_blank"; a.rel = "noopener"; }
  });
  var y = document.querySelectorAll("[data-year]");
  y.forEach(function (e) { e.textContent = new Date().getFullYear(); });
})();
