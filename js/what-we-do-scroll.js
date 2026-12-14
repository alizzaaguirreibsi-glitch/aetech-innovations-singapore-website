// What We Do: images follow the scroll position continuously.
(function () {
  const track = document.getElementById("wwd-track");
  if (!track) return;

  const sticky = track.querySelector(".wwd-sticky");
  const cards = Array.from(track.querySelectorAll(".wwd-card"));
  const details = Array.from(track.querySelectorAll(".wwd-detail"));
  const dots = Array.from(track.querySelectorAll(".wwd-progress span"));

  let currentText = -1;
  let ticking = false;

  function setText(index) {
    if (index === currentText) return;
    currentText = index;
    details.forEach(function (el, i) {
      el.classList.toggle("is-active", i === index);
    });
    dots.forEach(function (dot, i) {
      dot.classList.toggle("is-active", i === index);
    });
  }

  function update() {
    ticking = false;

    const stickyTop = parseFloat(getComputedStyle(sticky).top) || 0;
    const range = track.offsetHeight - sticky.offsetHeight;
    if (range <= 0) return;

    const scrolled = stickyTop - track.getBoundingClientRect().top;
    const last = cards.length - 1;
    const p = Math.min(last, Math.max(0, (scrolled / range) * last)); // 0 .. 2

    cards.forEach(function (card, i) {
      const d = i - p; // negative = above, positive = below
      const a = Math.abs(d);

      const scale = 1 - Math.min(a, 1) * 0.08;
      const opacity = a <= 1 ? 1 - a * 0.25 : Math.max(0, 0.75 - (a - 1) * 0.75);

      card.style.transform =
        "translateY(calc(-50% + " + d * 106 + "%)) scale(" + scale + ")";
      card.style.opacity = opacity;
      card.style.zIndex = 10 - Math.round(a * 3);
      card.style.setProperty("--on", Math.max(0, 1 - a * 1.6));
    });

    setText(Math.round(p));
  }

  function onScroll() {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  update();
})();