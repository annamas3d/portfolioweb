// Category filter on the Projects page. The choice lives in the address (#lighting),
// so it survives the back button and can be shared as a link.
(function () {
  var nav = document.querySelector('.filter');
  if (!nav) return;
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  var tiles = Array.prototype.slice.call(document.querySelectorAll('.tile'));
  var ids = links.map(function (a) { return a.hash.slice(1); });

  function apply() {
    var wanted = location.hash.slice(1);
    var id = ids.indexOf(wanted) >= 0 ? wanted : 'all';
    tiles.forEach(function (t) {
      t.hidden = id !== 'all' && (t.getAttribute('data-categories') || '').split(' ').indexOf(id) < 0;
    });
    links.forEach(function (a) {
      if (a.hash.slice(1) === id) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  window.addEventListener('hashchange', apply);
  apply();
})();
