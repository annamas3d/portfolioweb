// Home page: one screen, one project at a time. Each clip plays for 8 s (a still stays 6 s),
// then fades into the next project's. The numbers jump to a project, Pause stops it.
// Visitors who ask for reduced motion get the still frames and no autoplay.
(function () {
  var HOLD = 8, STILL = 6;
  var frame = document.querySelector('.stage-frame');
  if (!frame) return;
  var root = document.documentElement;
  var header = document.querySelector('.site-header');
  var layers = Array.prototype.slice.call(frame.querySelectorAll('.layer'));
  var title = document.querySelector('.stage-title');
  var cats = document.querySelector('.stage-cats');
  var dots = Array.prototype.slice.call(document.querySelectorAll('.stage-index button'));
  var pauseBtn = document.querySelector('.stage-pause');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // A phone needs the smaller copy; a wide or sharp screen the bigger one.
  var small = window.innerWidth * (window.devicePixelRatio || 1) <= 1280;

  var cur = 0, paused = reduce, stillTime = 0, last = 0;

  function vid(i) { return layers[i].querySelector('video'); }
  function length(i) {
    var v = vid(i);
    return v ? Math.min(v.duration || HOLD, HOLD) : STILL;
  }
  function elapsed(i) {
    var v = vid(i);
    return v ? v.currentTime : stillTime;
  }
  function play(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  // Load a clip so it is ready to play; until then its poster shows.
  function prime(i) {
    var v = vid(i);
    if (!v || v.getAttribute('src')) return;
    v.preload = 'auto';
    v.src = (small && v.getAttribute('data-src-small')) || v.getAttribute('data-src');
  }

  // A clip with bars baked in (data-content = the picture's real shape) is zoomed just enough to hide them.
  function measure() {
    root.style.setProperty('--head', header.offsetHeight + 'px');
    layers.forEach(function (l) {
      var v = l.querySelector('video[data-content]');
      if (!v) return;
      var w = frame.clientWidth, h = frame.clientHeight, vw = v.videoWidth || 16, vh = v.videoHeight || 9;
      var shown = Math.max(w / vw, h / vh) * vh;
      var picture = Math.min(shown, (shown / vh * vw) / +v.getAttribute('data-content'));
      v.style.setProperty('--zoom', Math.max(1, h / picture).toFixed(3));
    });
  }

  function show(i) {
    var prev = cur;
    cur = i;
    var l = layers[i];
    layers.forEach(function (x, k) { x.classList.toggle('on', k === i); });
    frame.href = title.href = l.getAttribute('data-href');
    title.textContent = l.getAttribute('data-title');
    cats.textContent = l.getAttribute('data-cats');
    dots.forEach(function (b, k) {
      if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      b.style.setProperty('--p', 0);
    });
    stillTime = 0;
    var v = vid(i);
    if (v) {
      prime(i);
      if (v.readyState >= 1) v.currentTime = 0;
      if (!paused) play(v);
    }
    var pv = prev !== i && vid(prev);
    if (pv) setTimeout(function () { if (cur !== prev) pv.pause(); }, 900); // after the fade
  }

  function tick(now) {
    var dt = last ? Math.min((now - last) / 1000, 0.25) : 0;
    last = now;
    if (!paused && !vid(cur)) stillTime += dt;
    var v = vid(cur);
    var done = v && v.ended ? 1 : elapsed(cur) / length(cur);
    dots[cur].style.setProperty('--p', Math.min(1, done).toFixed(3));
    var next = (cur + 1) % layers.length;
    if (!paused && done > 0.6) prime(next); // load the next one while this one plays
    if (!paused && done >= 1) show(next);
    window.requestAnimationFrame(tick);
  }

  dots.forEach(function (b, k) { b.addEventListener('click', function () { show(k); }); });
  pauseBtn.addEventListener('click', function () {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Play' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(paused));
    var v = vid(cur);
    if (v) { if (paused) v.pause(); else { prime(cur); play(v); } }
  });
  if (reduce) { pauseBtn.textContent = 'Play'; pauseBtn.setAttribute('aria-pressed', 'true'); }

  // A hidden tab stops the clip; coming back carries on where it was.
  document.addEventListener('visibilitychange', function () {
    var v = vid(cur);
    if (!v) return;
    if (document.hidden) v.pause(); else if (!paused) play(v);
  });

  layers.forEach(function (l) { var v = l.querySelector('video'); if (v) v.addEventListener('loadedmetadata', measure); });
  window.addEventListener('resize', measure);
  measure();
  show(0);
  window.requestAnimationFrame(tick);
})();
