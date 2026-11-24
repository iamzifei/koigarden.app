// Shared by every breathing page: the rhythm whose button starts pressed is the
// default. Guided breathing: the same rhythms and easing as the app (App/Scene/Breath.swift).
(function () {
  var PATTERNS = {
    "478": { rounds: 4, steps: [["in", 4], ["hold", 7], ["out", 8]] },
    "box": { rounds: 4, steps: [["in", 4], ["hold", 4], ["out", 4], ["rest", 4]] },
    "calm": { rounds: 6, steps: [["in", 4], ["out", 6]] }
  };
  var LABEL = { "in": "Breathe in", "hold": "Hold", "out": "Breathe out", "rest": "Hold" };
  var ring = document.getElementById("ring"), phase = document.getElementById("phase"),
      count = document.getElementById("count"), start = document.getElementById("start"),
      chime = document.getElementById("chime");
  var current = (document.querySelector("[data-pattern][aria-pressed=\"true\"]") || {getAttribute: function () { return "478"; }}).getAttribute("data-pattern"), running = false, t0 = 0, raf = 0, lastKey = "", audio = null;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function cycleLength(p) { return p.steps.reduce(function (s, x) { return s + x[1]; }, 0); }

  function stateAt(p, t) {
    var local = t % cycleLength(p);
    for (var i = 0; i < p.steps.length; i++) {
      var kind = p.steps[i][0], len = p.steps[i][1];
      if (local < len) {
        var k = local / len, eased = 0.5 - 0.5 * Math.cos(Math.PI * k);
        var size = kind === "in" ? eased : kind === "hold" ? 1 : kind === "out" ? 1 - eased : 0;
        return { kind: kind, step: i, size: size, left: Math.ceil(len - local) };
      }
      local -= len;
    }
  }

  function tone() {
    if (!chime.checked) return;
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      var o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 528; o.type = "sine";
      g.gain.setValueAtTime(0.0001, audio.currentTime);
      g.gain.exponentialRampToValueAtTime(0.12, audio.currentTime + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.9);
      o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + 1);
    } catch (e) {}
  }

  function paint(size) {
    var s = 1 + size * 1.4;
    ring.style.transform = reduce ? "none" : "scale(" + s + ")";
    ring.style.opacity = reduce ? String(0.5 + size * 0.5) : "1";
  }

  function frame(now) {
    var p = PATTERNS[current], t = (now - t0) / 1000, total = p.rounds * cycleLength(p);
    if (t >= total) { stop("Well done"); count.textContent = p.rounds + " rounds complete"; return; }
    var s = stateAt(p, t), round = Math.floor(t / cycleLength(p)) + 1, key = round + ":" + s.step;
    if (key !== lastKey) { lastKey = key; phase.textContent = LABEL[s.kind]; tone(); }
    count.textContent = s.left + " · round " + round + " of " + p.rounds;
    paint(s.size);
    raf = requestAnimationFrame(frame);
  }

  function stop(label) {
    running = false; cancelAnimationFrame(raf); lastKey = "";
    start.textContent = "Start"; phase.textContent = label || "Ready"; paint(0);
    count.textContent = PATTERNS[current].rounds + " rounds";
  }

  start.addEventListener("click", function () {
    if (running) { stop("Stopped"); return; }
    if (chime.checked) {
      // iOS only lets audio start inside a user gesture: make the context here.
      try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {}
    }
    running = true; start.textContent = "Stop"; t0 = performance.now();
    raf = requestAnimationFrame(frame);
  });
  document.querySelectorAll("[data-pattern]").forEach(function (b) {
    b.addEventListener("click", function () {
      current = b.getAttribute("data-pattern");
      document.querySelectorAll("[data-pattern]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      stop();
    });
  });
  document.addEventListener("visibilitychange", function () { if (document.hidden && running) stop("Paused"); });
  // Ticking the tone box is also a user gesture: unlock audio for iOS there too.
  chime.addEventListener("change", function () {
    if (!chime.checked) return;
    try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {}
  });
  paint(0);
})();
