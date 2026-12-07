/* Mobile menu, topbar and footer are handled by /js/layout.js */

/* =========================================================
   COMPANY INTRODUCTION VIDEO (hero card)
   - Card shows a cover image with a play button
   - Click: plays the video with sound and shows the controls
   - Pause / finish: the cover and play button come back
========================================================= */

const aboutVideo = document.getElementById("aboutCompanyVideo");
const aboutVideoCard = document.getElementById("aboutVideoCard");

if (aboutVideo && aboutVideoCard) {
  /* ---------- click the card to play ---------- */
  // (while playing, the browser's own controls handle pause / volume)

  aboutVideoCard.addEventListener("click", function () {
    if (aboutVideo.paused) {
      aboutVideo.play().catch(function () {});
    }
  });

  /* ---------- keep the card in sync with the video ---------- */

  aboutVideo.addEventListener("play", function () {
    aboutVideoCard.classList.add("is-playing");
    aboutVideo.controls = true;
  });

  aboutVideo.addEventListener("pause", function () {
    aboutVideoCard.classList.remove("is-playing");
    aboutVideo.controls = false;
  });

  /* ---------- when the video ends, go back to the cover ---------- */

  aboutVideo.addEventListener("ended", function () {
    aboutVideo.currentTime = 0;
    aboutVideo.load(); // shows the cover image again
    aboutVideoCard.classList.remove("is-playing");
    aboutVideo.controls = false;
  });

  /* ---------- pause when the hero scrolls out of view ---------- */

  const aboutHero = document.querySelector(".about-hero");

  if (aboutHero && "IntersectionObserver" in window) {
    const heroObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting && !aboutVideo.paused) {
            aboutVideo.pause();
          }
        });
      },
      { threshold: 0.2 },
    );

    heroObserver.observe(aboutHero);
  }
}