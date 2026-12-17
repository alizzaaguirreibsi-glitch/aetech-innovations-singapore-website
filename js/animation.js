/* =========================================================
   AETECH: SCROLL ANIMATIONS (pairs with css/animations.css)

   Adds/removes the class "is-visible" on every [data-reveal]
   element as it enters/leaves the screen, so the animation
   replays when scrolling down AND back up.

   Also builds [data-reveal-stagger] groups: each direct child
   gets data-reveal and a growing delay.
========================================================= */
(function () {
  "use strict";

  var DEFAULT_STEP = 120; // ms between children in a stagger group
  var SHOW_AT = 0.12; // share of the element that must be on screen

  var reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  var observed = new WeakSet();
  var observer = null;

  if (!reduceMotion && "IntersectionObserver" in window) {
    observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.intersectionRatio >= SHOW_AT) {
            entry.target.classList.add("is-visible");
          } else if (entry.intersectionRatio === 0) {
            // fully off screen: reset, so it plays again next time
            entry.target.classList.remove("is-visible");
          }
        });
      },
      { threshold: [0, SHOW_AT] },
    );
  }

    // Sections animated without touching the HTML.
  // reveal: "" (fade up) | "left" | "right" | "zoom" | "fade"
  // stagger: ms between children (the element's children appear one by one)
  var AUTO = [
    // Collaboration
    { selector: ".collaboration-heading", reveal: "" },
    { selector: ".partner-tabs", reveal: "fade", delay: "120ms" },
    { selector: ".industry-partners", stagger: "150" },
    { selector: ".local-partners-grid", stagger: "150" },

    // Footer (label, heading, text and form appear one after another)
    { selector: ".footer-newsletter-inner", stagger: "120" },
    { selector: ".footer-grid", stagger: "150" },
    { selector: ".footer-bottom p", reveal: "fade" },
  ];

  function applyAuto() {
    AUTO.forEach(function (rule) {
      document.querySelectorAll(rule.selector).forEach(function (el) {
        if (el.hasAttribute("data-reveal") ||
            el.hasAttribute("data-reveal-stagger")) return;
        if (rule.stagger) {
          el.setAttribute("data-reveal-stagger", rule.stagger);
        } else {
          el.setAttribute("data-reveal", rule.reveal || "");
          if (rule.delay) el.style.setProperty("--reveal-delay", rule.delay);
        }
      });
    });
  }

  function prepareGroups() {
    document
      .querySelectorAll("[data-reveal-stagger]")
      .forEach(function (group) {
        if (group.dataset.staggerDone) return;
        group.dataset.staggerDone = "1";

        var step =
          parseInt(group.getAttribute("data-reveal-stagger"), 10) ||
          DEFAULT_STEP;

        Array.prototype.forEach.call(group.children, function (child, i) {
          if (child.hasAttribute("data-reveal")) return; // keep its own settings
          child.setAttribute("data-reveal", "");
          child.style.setProperty("--reveal-delay", i * step + "ms");
        });
      });
  }

  function scan() {
    applyAuto();
    prepareGroups();
    document.querySelectorAll("[data-reveal]").forEach(function (el) {
      if (observed.has(el)) return;
      observed.add(el);
      if (observer) observer.observe(el);
      else el.classList.add("is-visible"); // reduced motion / old browsers
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", scan);
  } else {
    scan();
  }

  // The topbar/footer are loaded later by layout.js; pick up anything new in them
  document.addEventListener("layout:ready", scan);
})();