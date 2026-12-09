// Full-size image viewer on project pages. Without JavaScript the links simply open the image.
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('a.zoom'));
  if (!links.length) return;

  var icon = function (d) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + d + '"/></svg>';
  };
  var dlg = document.createElement('dialog');
  dlg.className = 'lightbox' + (links.length === 1 ? ' single' : '');
  dlg.setAttribute('aria-label', 'Image viewer');
  dlg.innerHTML = '<img alt="">'
    + '<p class="lb-count" aria-live="polite"></p>'
    + '<button type="button" class="lb-close" aria-label="Close">' + icon('M6 6l12 12M18 6L6 18') + '</button>'
    + '<button type="button" class="lb-prev" aria-label="Previous image">' + icon('M15 5l-7 7 7 7') + '</button>'
    + '<button type="button" class="lb-next" aria-label="Next image">' + icon('M9 5l7 7-7 7') + '</button>';
  document.body.appendChild(dlg);

  var img = dlg.querySelector('img');
  var count = dlg.querySelector('.lb-count');
  var index = 0;
  var opener = null;

  function show(n) {
    index = (n + links.length) % links.length;
    var a = links[index];
    var small = a.querySelector('img');
    // Show the already-loaded page image at once, then swap in the full-size file.
    img.src = (small && small.currentSrc) || a.href;
    img.alt = small ? small.alt : '';
    var full = new Image();
    var want = index;
    full.onload = function () { if (want === index) img.src = a.href; };
    full.src = a.href;
    count.textContent = (index + 1) + ' / ' + links.length;
  }

  links.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !dlg.showModal) return;
      e.preventDefault();
      opener = a;
      show(n);
      dlg.showModal();
    });
  });

  dlg.querySelector('.lb-close').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('.lb-prev').addEventListener('click', function () { show(index - 1); });
  dlg.querySelector('.lb-next').addEventListener('click', function () { show(index + 1); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); show(index - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); show(index + 1); }
  });
  dlg.addEventListener('close', function () {
    img.removeAttribute('src');
    if (opener) opener.focus();
  });
})();
