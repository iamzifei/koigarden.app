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

  // Every video (hero and the device demos) plays muted only while in view.
  var videos = document.querySelectorAll("video");
  videos.forEach(function (video) {
    if (reduce) { video.removeAttribute("autoplay"); video.pause(); return; }
    if (!io) { video.play().catch(function () {}); return; }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) video.play().catch(function () {}); else video.pause();
      });
    }, { threshold: 0.2 }).observe(video);
  });
})();
