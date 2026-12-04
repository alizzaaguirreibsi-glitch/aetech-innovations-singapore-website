const eventCards = document.querySelectorAll(".event-card");
const dots = document.querySelectorAll(".event-dot");

const prevButton = document.getElementById("eventPrev");
const nextButton = document.getElementById("eventNext");

let currentEvent = 1;

function updateCarousel() {
  eventCards.forEach((card, index) => {
    card.classList.remove("event-left", "event-center", "event-right");

    let position =
      (index - currentEvent + eventCards.length) % eventCards.length;

    if (position === 0) {
      card.classList.add("event-center");
    } else if (position === 1) {
      card.classList.add("event-right");
    } else {
      card.classList.add("event-left");
    }
  });

  dots.forEach((dot, index) => {
    dot.classList.toggle("active", index === currentEvent);
  });
}

if (nextButton) {
  nextButton.addEventListener("click", () => {
    currentEvent++;

    if (currentEvent >= eventCards.length) {
      currentEvent = 0;
    }

    updateCarousel();
  });
}

if (prevButton) {
  prevButton.addEventListener("click", () => {
    currentEvent--;

    if (currentEvent < 0) {
      currentEvent = eventCards.length - 1;
    }

    updateCarousel();
  });
}

dots.forEach((dot, index) => {
  dot.addEventListener("click", () => {
    currentEvent = index;
    updateCarousel();
  });
});

updateCarousel();

/* =========================================
   EVENT IMAGE LIGHTBOX
========================================= */

const lightbox = document.getElementById("imageLightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxClose = document.getElementById("lightboxClose");

const eventImages = document.querySelectorAll(".event-image img");

/* OPEN IMAGE */
eventImages.forEach((image) => {
  image.addEventListener("click", (event) => {
    event.stopPropagation();

    lightboxImage.src = image.src;
    lightboxImage.alt = image.alt;

    lightbox.classList.add("active");

    document.body.style.overflow = "hidden";
  });
});

/* CLOSE LIGHTBOX */
function closeLightbox() {
  lightbox.classList.remove("active");

  document.body.style.overflow = "";
}

/* CLOSE BUTTON */
lightboxClose.addEventListener("click", (event) => {
  event.stopPropagation();

  closeLightbox();
});

/* CLICK OUTSIDE IMAGE */
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) {
    closeLightbox();
  }
});

/* ESC KEY */
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && lightbox.classList.contains("active")) {
    closeLightbox();
  }
});

/* Mobile menu, topbar and footer are handled by /js/layout.js */

/* ========================================
   SCROLL REVEAL ANIMATION
======================================== */

document.addEventListener("DOMContentLoaded", () => {
  const revealElements = document.querySelectorAll("[data-reveal]");

  // Show everything immediately if reduced motion is preferred
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealElements.forEach((element) => {
      element.classList.add("is-visible");
    });
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.12,
      rootMargin: "0px 0px -40px 0px",
    },
  );

  revealElements.forEach((element) => {
    revealObserver.observe(element);
  });
});

/* =========================================
   HERO VIDEO: force autoplay on mobile
========================================= */
(function () {
  const heroVideo = document.querySelector(".hero-video");
  if (!heroVideo) return;

  // Set as properties too: some mobile browsers ignore the HTML attributes
  heroVideo.muted = true;
  heroVideo.defaultMuted = true;
  heroVideo.loop = true;
  heroVideo.playsInline = true;
  heroVideo.setAttribute("webkit-playsinline", "");

  const tryPlay = () => {
    const p = heroVideo.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {
        // Autoplay blocked: retry on the first user interaction
        const resume = () => {
          heroVideo.play().catch(() => {});
          ["touchstart", "click", "scroll"].forEach((evt) =>
            window.removeEventListener(evt, resume),
          );
        };
        ["touchstart", "click", "scroll"].forEach((evt) =>
          window.addEventListener(evt, resume, { once: true, passive: true }),
        );
      });
    }
  };

  if (heroVideo.readyState >= 2) tryPlay();
  else heroVideo.addEventListener("loadeddata", tryPlay, { once: true });

  // Resume when the tab/app comes back or the video scrolls into view
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && heroVideo.paused) tryPlay();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting && heroVideo.paused) tryPlay();
      });
    }).observe(heroVideo);
  }
})();

/* =====================================================================
   FEATURED EVENT PHOTO STRIP

   Endless strip that glides left at a constant speed, pauses on hover and
   keyboard focus, has arrow buttons, and opens a photo viewer on click.
   Needs: #gallery-widget (the strip) and #gal-lightbox (the <dialog> viewer).
   Styles: css/index.css (bottom)
   ===================================================================== */
(function () {
  "use strict";

  var SPEED = 40; /* pixels per second: higher is faster */
  var ARROW_MS = 650; /* how long an arrow press takes to glide one photo */

  /* true = the strip stays still for people whose device asks for reduced
     motion (they can still use the arrows and the viewer). */
  var RESPECT_REDUCED_MOTION = true;

  var root = document.getElementById("gallery-widget");
  var lb = document.getElementById("gal-lightbox");
  if (root && lb && typeof lb.showModal === "function") initGallery(root, lb);

  function initGallery(root, lb) {
    var viewport = root.querySelector(".gal-viewport");
    var track = root.querySelector(".gal-track");
    var group = track.querySelector(".gal-group");
    var cards = Array.prototype.slice.call(group.children);

    /* 1. Read the photos once, before any cloning */
    var photos = cards.map(function (li, i) {
      var img = li.querySelector("img");
      li.setAttribute("data-i", i);
      li.querySelector(".gal-open").setAttribute(
        "aria-label",
        "Enlarge photo: " + img.alt,
      );
      return { src: img.getAttribute("src"), alt: img.alt };
    });

    /* 2. Build the loop: enough cards to cover the screen, then an identical
       twin set. The strip moves exactly one set's width, then wraps invisibly. */
    function hideFromAssistiveTech(el) {
      el.setAttribute("aria-hidden", "true");
      Array.prototype.forEach.call(el.querySelectorAll("button"), function (b) {
        b.tabIndex = -1;
      });
    }
    var step = 0; /* distance from one card to the next */
    var loopWidth = 0; /* width of one set */

    function measure() {
      loopWidth = group.offsetWidth;
      step =
        cards.length > 1
          ? cards[1].offsetLeft - cards[0].offsetLeft
          : loopWidth;
    }
    measure();
    var minWidth = Math.max(window.screen.width, window.innerWidth) + step;
    while (group.offsetWidth < minWidth) {
      cards.forEach(function (c) {
        var copy = c.cloneNode(true);
        hideFromAssistiveTech(copy);
        group.appendChild(copy);
      });
    }
    var twin = group.cloneNode(true);
    hideFromAssistiveTech(twin);
    track.appendChild(twin);
    measure();

    /* 3. Motion */
    var x = 0; /* distance travelled; the strip shows x modulo loopWidth */
    var tween = null; /* an arrow glide in progress */
    var last = null;
    var hovering = false;
    var focused = false; /* keyboard focus inside the strip */
    var viewing = false; /* photo viewer open */
    var onScreen = false; /* set by the observer below */
    var reduceMotion =
      RESPECT_REDUCED_MOTION &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function render() {
      var shift = ((x % loopWidth) + loopWidth) % loopWidth;
      track.style.transform = "translate3d(" + -shift + "px,0,0)";
    }

    function frame(now) {
      if (last !== null) {
        var dt = Math.min(
          (now - last) / 1000,
          0.05,
        ); /* ignore long pauses (background tab) */
        if (tween) {
          var p = Math.min((now - tween.t0) / ARROW_MS, 1);
          x = tween.from + (tween.to - tween.from) * (1 - Math.pow(1 - p, 3));
          if (p === 1) tween = null;
          render();
        } else if (
          !hovering &&
          !focused &&
          !viewing &&
          onScreen &&
          !reduceMotion
        ) {
          x += SPEED * dt;
          render();
        }
      }
      last = now;
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);

    function nudge(dir) {
      var target = tween ? tween.to : x; /* repeated presses queue up */
      tween = { from: x, to: target + dir * step, t0: performance.now() };
    }
    root.querySelector(".gal-prev").addEventListener("click", function () {
      nudge(-1);
    });
    root.querySelector(".gal-next").addEventListener("click", function () {
      nudge(1);
    });

    /* pause while the mouse is over the strip or keyboard focus is inside it */
    viewport.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "mouse") hovering = true;
    });
    viewport.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") hovering = false;
    });
    root.addEventListener("focusin", function (e) {
      focused = !!(e.target.matches && e.target.matches(":focus-visible"));
    });
    root.addEventListener("focusout", function () {
      focused = false;
    });

    /* no point animating while scrolled out of view (the strip sits below
       the hero, so it only starts moving once it comes into view) */
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
      }).observe(root);
    } else {
      onScreen = true;
    }

    var resizeTimer;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(measure, 150);
    });

    /* 4. Photo viewer */
    var img = lb.querySelector(".lb-img");
    var frameEl = lb.querySelector(".lb-frame");
    var count = lb.querySelector(".lb-count");
    var text = lb.querySelector(".lb-text");
    var current = 0;
    var opener = null;
    var zoomed = false;
    var swipeStart = null;
    var swiped = false;

    function setZoom(on, e) {
      zoomed = on;
      lb.classList.toggle("is-zoomed", on);
      if (on && e) moveZoom(e);
    }
    function moveZoom(e) {
      var r = frameEl.getBoundingClientRect();
      img.style.setProperty(
        "--ox",
        ((e.clientX - r.left) / r.width) * 100 + "%",
      );
      img.style.setProperty(
        "--oy",
        ((e.clientY - r.top) / r.height) * 100 + "%",
      );
    }

    function show(i) {
      var n = photos.length;
      current = ((i % n) + n) % n;
      img.src = photos[current].src;
      img.alt = photos[current].alt;
      count.textContent = current + 1 + " / " + n;
      text.textContent = photos[current].alt;
      setZoom(false);
      /* warm the cache for the neighbours */
      [current - 1, current + 1].forEach(function (k) {
        new Image().src = photos[((k % n) + n) % n].src;
      });
    }

    function openViewer(i, from) {
      opener = from;
      show(i);
      lb.showModal();
      document.documentElement.classList.add("is-locked");
      viewing = true;
    }

    lb.addEventListener("close", function () {
      document.documentElement.classList.remove("is-locked");
      viewing = false;
      setZoom(false);
      if (opener) opener.focus({ preventScroll: true });
    });

    viewport.addEventListener("click", function (e) {
      var card = e.target.closest(".gal-card");
      if (card) {
        openViewer(
          +card.getAttribute("data-i"),
          card.querySelector(".gal-open"),
        );
      }
    });

    lb.querySelector(".lb-close").addEventListener("click", function () {
      lb.close();
    });
    lb.querySelector(".lb-prev").addEventListener("click", function () {
      show(current - 1);
    });
    lb.querySelector(".lb-next").addEventListener("click", function () {
      show(current + 1);
    });

    /* click the photo to zoom in; move the pointer to look around; click again to zoom out */
    img.addEventListener("click", function (e) {
      if (swiped) return;
      setZoom(!zoomed, e);
    });
    img.addEventListener("pointermove", function (e) {
      if (zoomed) moveZoom(e);
    });

    /* swipe to change photo (when not zoomed) */
    frameEl.addEventListener("pointerdown", function (e) {
      swipeStart = e.clientX;
      swiped = false;
    });
    frameEl.addEventListener("pointerup", function (e) {
      if (swipeStart === null || zoomed) {
        swipeStart = null;
        return;
      }
      var dx = e.clientX - swipeStart;
      swipeStart = null;
      if (Math.abs(dx) > 60) {
        swiped = true;
        show(current + (dx < 0 ? 1 : -1));
      }
    });
    frameEl.addEventListener("pointercancel", function () {
      swipeStart = null;
    });

    /* click the dark area around the photo to close */
    lb.addEventListener("click", function (e) {
      if (e.target === lb) lb.close();
    });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });
  }
})();

/* =========================================
   EVENTS TIMELINE: line + dots follow the scroll
   Fills the orange line down to where the visitor is reading and
   lights each dot as the line reaches it.
========================================= */
(() => {
  const init = () => {
    const list = document.querySelector(".events-list");
    if (!list) return;

    const rows = [...list.querySelectorAll(".event-row")];
    if (!rows.length) return;

    const hasUpcoming = rows[0].classList.contains("event-row-upcoming");
    const dotRows = rows.filter(
      (row) => !row.classList.contains("event-row-upcoming"),
    );
    const dots = dotRows.map((row) => row.querySelector(".event-node"));
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const READ_LINE = 0.6; // 0.6 = the line fills to 60% down the screen
    const EASE = 0.12; // lower = smoother and slower, higher = snappier

    let startY = 0;
    let total = 1;
    let dotY = [];
    let target = 0;
    let current = 0;
    let markerY = 0;
    let frame = 0;

    const centerOf = (row) => {
      const dot = row.querySelector(".event-node");
      return row.offsetTop + dot.offsetTop + dot.offsetHeight / 2;
    };

    // Measure where the line starts/ends (re-run on resize / image load)
    const measure = () => {
      // The dashed "upcoming" part stays static; the fill starts below it
      startY = hasUpcoming && rows[1] ? rows[1].offsetTop : centerOf(rows[0]);
      total = Math.max(centerOf(rows[rows.length - 1]) - startY, 1);
      dotY = dotRows.map(centerOf);

      list.style.setProperty("--tl-start", startY + "px");
      list.style.setProperty("--tl-total", total + "px");
      readTarget();
      if (reduceMotion) current = target;
      paint();
    };

    const readTarget = () => {
      markerY =
        window.innerHeight * READ_LINE - list.getBoundingClientRect().top;
      target = Math.min(Math.max(markerY - startY, 0), total);
    };

    const paint = () => {
      list.style.setProperty("--tl-fill", (current / total).toFixed(4));
      list.style.setProperty("--tl-y", current.toFixed(1) + "px");
      list.style.setProperty(
        "--tl-head",
        current > 2 && current < total - 2 ? 1 : 0,
      );
      dots.forEach((dot, i) => {
        dot.classList.toggle(
          "is-reached",
          markerY >= dotY[i] && startY + current >= dotY[i] - 1,
        );
      });
    };

    const tick = () => {
      current += (target - current) * EASE;
      if (Math.abs(target - current) < 0.4) current = target;
      paint();
      frame = current !== target ? requestAnimationFrame(tick) : 0;
    };

    const onScroll = () => {
      readTarget();
      if (reduceMotion) {
        current = target;
        paint();
      } else if (!frame) {
        frame = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    if ("ResizeObserver" in window) new ResizeObserver(measure).observe(list);
    measure();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
