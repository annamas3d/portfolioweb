// The email icon (Contact page and footer). The address is not in the page, so bots that collect
// addresses find nothing (Anna, 2026-12-11). The link carries it reversed; pointing at the icon
// makes it a normal mailto link, and a click also copies the address and says so, for people
// whose computer has no mail app set up.
(() => {
  const links = document.querySelectorAll('a[data-mail]');
  if (!links.length) return;
  const note = document.createElement('div');
  note.className = 'mail-note';
  note.setAttribute('role', 'status');
  document.body.append(note);
  let timer;
  const show = (text) => {
    note.textContent = text;
    note.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => note.classList.remove('on'), 5000);
  };
  for (const a of links) {
    const address = [...a.dataset.mail].reverse().join('');
    const arm = () => { a.href = `mailto:${address}`; };
    a.addEventListener('pointerenter', arm);
    a.addEventListener('focus', arm);
    a.addEventListener('click', () => {
      arm(); // before the browser follows the link
      navigator.clipboard?.writeText(address)
        .then(() => show(`Email copied: ${address}`), () => show(address))
        ?? show(address);
    });
  }
})();
