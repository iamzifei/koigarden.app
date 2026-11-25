// Koi Garden website: scroll reveals and the hero video.
// Sections fade up as they enter (and fade back when scrolled away, so it
// reverses); the hero video plays muted only while in view, and not at all
// with Reduce Motion (it stays on its poster frame).
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var io = "IntersectionObserver" in window;

  var items = document.querySelectorAll(".reveal");
  if (!io) { items.forEach(function (el) { el.classList.add("in"); }); }
  else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("in", e.isIntersecting); });
    }, { threshold: 0.15 });
    items.forEach(function (el) { ro.observe(el); });
  }

  // Videos never load with the page. A video gets its source the first time it
  // scrolls into view and plays only while visible; the hero video waits until
  // the page has finished loading (its poster image is the first paint). With
  // Reduce Motion or Save-Data the posters stay and no video is fetched.
  var saveData = navigator.connection && navigator.connection.saveData;
  var videos = document.querySelectorAll("video[data-src]");
  if (reduce || saveData || !io) return;
  function start(video) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          if (!video.src) {
            // Large file (data-src-hd) only when the video is drawn wider than the
            // small one by 1.25x (CSS width x DPR, capped at 2); see home.js.
            var d = video.dataset, c = navigator.connection;
            var phone = window.matchMedia && matchMedia("(pointer: coarse)").matches &&
              Math.min(screen.width, screen.height) < 600;
            var hd = d.srcHd && !phone && !(c && /(^|-)2g|3g/.test(c.effectiveType || "")) &&
              video.clientWidth * Math.min(window.devicePixelRatio || 1, 2) > +d.sd * 1.25;
            if (hd && d.posterHd) video.poster = d.posterHd;
            video.src = hd ? d.srcHd : d.src;
          }
          video.play().catch(function () {});
        } else if (video.src) {
          video.pause();
        }
      });
    }, { threshold: 0.2, rootMargin: "200px 0px" }).observe(video);
  }
  videos.forEach(function (video) {
    if (video.hasAttribute("data-hero")) {
      var go = function () { start(video); };
      if (document.readyState === "complete") go(); else window.addEventListener("load", go);
    } else {
      start(video);
    }
  });
})();
