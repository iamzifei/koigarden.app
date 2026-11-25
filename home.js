// Koi Garden home page (v2) motion. Every move follows the scroll and runs
// backwards when you scroll back (design canvas, "v2 · Tokens" › Motion):
//  - hero: the words lift and fade, the garden video dims to black
//  - statement: each word lights up as it crosses the middle of the screen
//  - iPhone Duo: the desk render grows from 86 % to full size
//  - .rise blocks fade up when they enter and fade back when they leave
//  - numbers count up the first time they are seen
// Videos load only when near the screen and play only while visible. With
// Reduce Motion (or Save-Data) no video plays, the words are simply lit and
// only the fades remain.
(function () {
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var saveData = navigator.connection && navigator.connection.saveData;
  var io = "IntersectionObserver" in window;
  var vh = function () { return window.innerHeight || document.documentElement.clientHeight; };

  // Fade-ups.
  var rises = document.querySelectorAll(".rise");
  if (!io) { rises.forEach(function (el) { el.classList.add("in"); }); }
  else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { e.target.classList.toggle("in", e.isIntersecting); });
    }, { threshold: 0.12 });
    rises.forEach(function (el) { ro.observe(el); });
  }

  // Statement: wrap each word (Latin) or each character run (Chinese) once.
  var statement = document.querySelector("[data-words]");
  var words = [];
  if (statement) {
    var cjk = /[㐀-鿿]/;
    var parts = [];
    statement.childNodes.forEach(function (node) {
      var text = node.textContent;
      var pieces = cjk.test(text) ? text.match(/[^，。、；：！？]*[，。、；：！？]?/g) : text.split(/(\s+)/);
      pieces.forEach(function (p) { if (p) parts.push(p); });
    });
    statement.textContent = "";
    parts.forEach(function (p) {
      if (/^\s+$/.test(p)) { statement.appendChild(document.createTextNode(p)); return; }
      var s = document.createElement("span");
      s.className = "w";
      s.textContent = p;
      statement.appendChild(s);
      words.push(s);
    });
    if (reduce) words.forEach(function (w) { w.classList.add("lit"); });
  }

  var hero = document.querySelector(".hero");
  var heroCopy = hero && hero.querySelector(".copy");
  var heroDim = hero && hero.querySelector(".dim");
  var stage = document.querySelector(".duo .stage");

  function frame() {
    ticking = false;
    var h = vh();
    if (hero && !reduce) {
      var p = Math.min(Math.max(window.scrollY / hero.offsetHeight, 0), 1);
      heroCopy.style.transform = "translateY(" + (-p * 120).toFixed(1) + "px)";
      heroCopy.style.opacity = (1 - p * 1.6).toFixed(3);
      heroDim.style.opacity = (p * 0.85).toFixed(3);
    }
    if (words.length && !reduce) {
      var line = h * 0.62;
      for (var i = 0; i < words.length; i++) {
        words[i].classList.toggle("lit", words[i].getBoundingClientRect().top < line);
      }
    }
    if (stage && !reduce) {
      var r = stage.getBoundingClientRect();
      // 0 when its top reaches the bottom of the screen, 1 when its middle is mid-screen.
      var q = Math.min(Math.max((h - r.top) / (h * 0.5 + r.height * 0.5), 0), 1);
      var eased = 1 - Math.pow(1 - q, 3);
      stage.style.transform = "scale(" + (0.86 + 0.14 * eased).toFixed(4) + ")";
    }
  }
  var ticking = false;
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  frame();

  // Numbers count up once.
  var nums = document.querySelectorAll("[data-count]");
  function count(el) {
    var to = +el.getAttribute("data-count");
    if (reduce || to === 0) { el.textContent = String(to); return; }
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var k = Math.min((t - t0) / 900, 1);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if (!io) nums.forEach(count);
  else {
    var no = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { count(e.target); no.unobserve(e.target); } });
    }, { threshold: 0.6 });
    nums.forEach(function (el) { el.textContent = "0"; no.observe(el); });
  }

  // Videos: source on first approach, play only in view; the hero waits for load.
  if (reduce || saveData || !io) return;
  // Each video has a small file (data-src, data-sd px wide) and a large one
  // (data-src-hd). The large one is used only when the pixels the video is drawn
  // at (CSS width x devicePixelRatio, capped at 2) exceed 1.25x the small file's
  // width and the connection is not reported as slow. Phones stay on the small
  // files. Portrait screens get the hero's 9:16 crop.
  var conn = navigator.connection;
  var slow = conn && /(^|-)2g|3g/.test(conn.effectiveType || "");
  // Phones (touch, short screen edge under 600 px, in either orientation) always
  // take the small files: they look sharp there and save mobile data.
  var phone = window.matchMedia && matchMedia("(pointer: coarse)").matches &&
    Math.min(screen.width, screen.height) < 600;
  function pick(video) {
    var d = video.dataset;
    // Same test as the hero <picture>'s max-aspect-ratio: 3/4 (inclusive).
    if (d.srcPortrait && window.innerWidth / vh() <= 0.75) return d.srcPortrait;
    if (!d.srcHd || slow || phone) return d.src;
    var w = video.clientWidth;
    // object-fit: cover on the hero draws it wider than its box on tall windows.
    if (d.aspect) w = Math.max(w, video.clientHeight * +d.aspect);
    return w * Math.min(window.devicePixelRatio || 1, 2) > +d.sd * 1.25 ? d.srcHd : d.src;
  }
  function watch(video) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          if (!video.src) {
            var src = pick(video);
            if (src === video.dataset.srcHd && video.dataset.posterHd) video.poster = video.dataset.posterHd;
            video.src = src;
          }
          var play = video.play();
          if (play && play.catch) play.catch(function () {});
        } else if (video.src) {
          video.pause();
        }
      });
    }, { threshold: 0.2, rootMargin: "200px 0px" }).observe(video);
  }
  document.querySelectorAll("video[data-src]").forEach(function (video) {
    if (video.hasAttribute("data-hero")) {
      var go = function () { watch(video); };
      if (document.readyState === "complete") go(); else window.addEventListener("load", go);
    } else {
      watch(video);
    }
  });
})();
