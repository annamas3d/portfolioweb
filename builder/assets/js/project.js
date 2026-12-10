// Project page: on wide screens the text beside the visuals stays in view while they scroll,
// as long as it fits on the screen. Longer text scrolls with the page, so none of it is cut off.
(function () {
  var info = document.querySelector('.project-info');
  if (!info) return;
  function fit() { info.classList.toggle('stick', info.offsetHeight + 64 <= window.innerHeight); }
  if ('ResizeObserver' in window) new ResizeObserver(fit).observe(info);
  window.addEventListener('resize', fit);
  fit();
})();
